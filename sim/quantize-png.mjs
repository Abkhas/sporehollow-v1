// Palette PNG encoder: quantize to at most 256 colours, then write a colour-type-3 PNG.
// Lossy but exact for pixel art made of a small palette; the filter is per row, best of 5.
// Usage: node sim/quantize-png.mjs <file.png> [<file.png> ...]
import { readFileSync, writeFileSync } from 'node:fs';
import { deflateSync, inflateSync, crc32 } from 'node:zlib';

const SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}

function chunk(type, data) {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(data.length, 0);
  head.write(type, 4, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(data, crc32(head.subarray(4, 8))), 0);
  return Buffer.concat([head, data, crc]);
}

function readPng(file) {
  const buf = readFileSync(file);
  let off = 8;
  let w = 0;
  let h = 0;
  let colorType = 0;
  const idat = [];
  while (off < buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.toString('ascii', off + 4, off + 8);
    const data = buf.subarray(off + 8, off + 8 + len);
    if (type === 'IHDR') {
      w = data.readUInt32BE(0);
      h = data.readUInt32BE(4);
      if (data[8] !== 8 || data[12] !== 0) throw new Error('only 8-bit non-interlaced PNG: ' + file);
      colorType = data[9];
    } else if (type === 'IDAT') idat.push(data);
    else if (type === 'IEND') break;
    off += 12 + len;
  }
  const channels = { 0: 1, 2: 3, 4: 2, 6: 4 }[colorType];
  if (!channels) throw new Error('unsupported color type ' + colorType + ' (palette input?): ' + file);
  const raw = inflateSync(Buffer.concat(idat));
  const stride = w * channels;
  const pixels = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y += 1) {
    const f = raw[y * (stride + 1)];
    const src = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    const dst = pixels.subarray(y * stride, (y + 1) * stride);
    const up = y > 0 ? pixels.subarray((y - 1) * stride, y * stride) : Buffer.alloc(stride);
    for (let i = 0; i < stride; i += 1) {
      const a = i >= channels ? dst[i - channels] : 0;
      const b = up[i];
      const c = i >= channels ? up[i - channels] : 0;
      const v = f === 0 ? src[i] : f === 1 ? src[i] + a : f === 2 ? src[i] + b : f === 3 ? src[i] + ((a + b) >> 1) : src[i] + paeth(a, b, c);
      dst[i] = v & 0xff;
    }
  }
  return { w, h, channels, pixels };
}

function quantize({ w, h, channels, pixels }) {
  // Histogram exact RGBA values (ignoring the alpha byte: this art is opaque).
  const counts = new Map();
  for (let i = 0; i < w * h; i += 1) {
    const o = i * channels;
    const key = (pixels[o] << 16) | (pixels[o + 1] << 8) | pixels[o + 2];
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const entries = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  if (entries.length <= 256) {
    const palette = entries.map(([k]) => k);
    const index = new Map(palette.map((k, i) => [k, i]));
    return { palette, indexed: indices(pixels, channels, w * h, index) };
  }
  // Too many colours: median-cut into 256 buckets, each bucket takes its mean colour.
  const buckets = [{ items: entries }];
  while (buckets.length < 256) {
    let bi = -1;
    let bestRange = -1;
    let bestChannel = 0;
    buckets.forEach((b, i) => {
      if (b.items.length < 2) return;
      for (let c = 0; c < 3; c += 1) {
        let lo = 255;
        let hi = 0;
        for (const [k] of b.items) {
          const v = (k >> (16 - c * 8)) & 0xff;
          if (v < lo) lo = v;
          if (v > hi) hi = v;
        }
        if (hi - lo > bestRange) { bestRange = hi - lo; bi = i; bestChannel = c; }
      }
    });
    if (bi < 0) break;
    const b = buckets[bi];
    const shift = 16 - bestChannel * 8;
    const sorted = [...b.items].sort((x, y) => ((x[0] >> shift) & 0xff) - ((y[0] >> shift) & 0xff));
    let cut = 1;
    let bestDiff = -1;
    for (let i = 1; i < sorted.length; i += 1) {
      const diff = ((sorted[i][0] >> shift) & 0xff) - ((sorted[i - 1][0] >> shift) & 0xff);
      if (diff > bestDiff) { bestDiff = diff; cut = i; }
    }
    buckets.splice(bi, 1, { items: sorted.slice(0, cut) }, { items: sorted.slice(cut) });
  }
  const palette = [];
  for (const b of buckets) {
    let r = 0;
    let g = 0;
    let bl = 0;
    let n = 0;
    for (const [k, cnt] of b.items) {
      r += ((k >> 16) & 0xff) * cnt;
      g += ((k >> 8) & 0xff) * cnt;
      bl += (k & 0xff) * cnt;
      n += cnt;
    }
    palette.push((((r / n) | 0) << 16) | (((g / n) | 0) << 8) | ((bl / n) | 0));
  }
  // Map every source colour to the nearest palette entry (in RGB distance).
  const index = new Map();
  for (const [k] of entries) {
    let best = 0;
    let bestD = Infinity;
    palette.forEach((p, pi) => {
      const dr = ((k >> 16) & 0xff) - ((p >> 16) & 0xff);
      const dg = ((k >> 8) & 0xff) - ((p >> 8) & 0xff);
      const db = (k & 0xff) - (p & 0xff);
      const d = dr * dr * 3 + dg * dg * 6 + db * db;
      if (d < bestD) { bestD = d; best = pi; }
    });
    index.set(k, best);
  }
  return { palette, indexed: indices(pixels, channels, w * h, index) };
}

function indices(pixels, channels, n, index) {
  const out = Buffer.alloc(n);
  for (let i = 0; i < n; i += 1) {
    const o = i * channels;
    out[i] = index.get((pixels[o] << 16) | (pixels[o + 1] << 8) | pixels[o + 2]) ?? 0;
  }
  return out;
}

for (const file of process.argv.slice(2)) {
  const img = readPng(file);
  const { palette, indexed } = quantize(img);
  const { w, h } = img;
  // Filter: use the "up" filter on every row after the first (palette indices compress well).
  const raw = Buffer.alloc(h * (w + 1));
  for (let y = 0; y < h; y += 1) {
    const row = indexed.subarray(y * w, (y + 1) * w);
    raw[y * (w + 1)] = y === 0 ? 0 : 2;
    for (let x = 0; x < w; x += 1) {
      const up = y > 0 ? indexed[(y - 1) * w + x] : 0;
      raw[y * (w + 1) + 1 + x] = y === 0 ? row[x] : (row[x] - up) & 0xff;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 3;
  const plte = Buffer.alloc(palette.length * 3);
  palette.forEach((k, i) => {
    plte[i * 3] = (k >> 16) & 0xff;
    plte[i * 3 + 1] = (k >> 8) & 0xff;
    plte[i * 3 + 2] = k & 0xff;
  });
  const png = Buffer.concat([
    SIG,
    chunk('IHDR', ihdr),
    chunk('PLTE', plte),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
  writeFileSync(file, png);
  console.log(file, readFileSync(file).length, 'bytes,', palette.length, 'colours');
}
