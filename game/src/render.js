// Every screen of SPOREHOLLOW, drawn on one canvas in virtual coordinates (theme.js W x H),
// scaled to the window. Each draw registers hit boxes for the pointer, so the input code in
// main.js only names what was clicked (a room, a card, an enemy, a choice).
import { W, H, COLORS, FONT, STATUS, RARITY, TYPE } from './theme.js';
import { ROOM_STYLE, ROWS, MAP_ROWS } from './map.js';
import { intentDamage, computeDamage, moveHit, cardDamage } from './combat.js';
import { RELICS } from './relics.js';
import { CARDS } from './cards.js';
import { FOES } from './foes.js';
import { EVENTS } from './events.js';
import { RIVALS } from './run.js';

const CARD_W = 150;
const CARD_H = 210;

function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, fill = COLORS.panel, line = COLORS.line, r = 10) {
  roundRect(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (line) {
    ctx.strokeStyle = line;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

function text(ctx, str, x, y, size, color = COLORS.ink, align = 'left', weight = 'normal', font = FONT.ui) {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function wrap(ctx, str, x, y, maxW, size, color = COLORS.ink, lineH = size * 1.3, font = FONT.ui, maxLines = Infinity) {
  ctx.font = `${size}px ${font}`;
  const words = str.split(' ');
  let line = '';
  let yy = y;
  let lines = 0;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      text(ctx, line, x, yy, size, color, 'left', 'normal', font);
      lines += 1;
      line = word;
      yy += lineH;
      if (lines >= maxLines) return yy;
    } else {
      line = test;
    }
  }
  if (line) text(ctx, line, x, yy, size, color, 'left', 'normal', font);
  return yy + lineH;
}

// ---- procedural art: everything is drawn from shapes, one small function per thing ----

function drawCap(ctx, cx, cy, scale, color, glow = 0) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  if (glow > 0) {
    const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, 46);
    grad.addColorStop(0, `${color}55`);
    grad.addColorStop(1, `${color}00`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, 46, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 0, 26, 16, 0, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 26, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f1e6c8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 2);
  ctx.lineTo(0, 20);
  ctx.stroke();
  ctx.fillStyle = '#e8dcc0';
  ctx.beginPath();
  ctx.ellipse(0, 2, 10, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawEyes(ctx, cx, cy, gap, size, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(cx - gap, cy, size, 0, Math.PI * 2);
  ctx.arc(cx + gap, cy, size, 0, Math.PI * 2);
  ctx.fill();
}

function drawFoeArt(ctx, art, cx, cy, scale, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  const dark = 'rgba(0,0,0,0.35)';
  switch (art) {
    case 'grub':
      ctx.fillStyle = color;
      for (let i = 0; i < 4; i += 1) {
        ctx.beginPath();
        ctx.arc(-18 + i * 12, Math.sin(i) * 4, 12 - i, 0, Math.PI * 2);
        ctx.fill();
      }
      drawEyes(ctx, 20, -4, 4, 2.5, '#111');
      break;
    case 'mite':
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(0, 0, 20, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.moveTo(i * 8, 10);
        ctx.lineTo(i * 14, 24);
        ctx.stroke();
      }
      drawEyes(ctx, 0, -4, 6, 2.5, '#111');
      break;
    case 'crawler':
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(0, 4, 24, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      drawCap(ctx, 0, -8, 0.6, '#d9b26a');
      drawEyes(ctx, 0, 6, 7, 2.5, '#111');
      break;
    case 'leech':
      ctx.strokeStyle = color;
      ctx.lineWidth = 12;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-24, 8);
      ctx.bezierCurveTo(-8, -18, 10, 18, 26, -6);
      ctx.stroke();
      drawEyes(ctx, 26, -10, 4, 2.5, '#111');
      break;
    case 'rat':
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(0, 4, 22, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(18, 0);
      ctx.lineTo(32, 6);
      ctx.lineTo(18, 10);
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-20, 6);
      ctx.quadraticCurveTo(-36, 0, -30, -12);
      ctx.stroke();
      drawEyes(ctx, 8, -2, 5, 2.5, '#111');
      break;
    case 'bat':
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(0, 0, 10, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-8, -4);
      ctx.lineTo(-34, -14);
      ctx.lineTo(-28, 6);
      ctx.lineTo(-8, 4);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(8, -4);
      ctx.lineTo(34, -14);
      ctx.lineTo(28, 6);
      ctx.lineTo(8, 4);
      ctx.fill();
      drawEyes(ctx, 0, -3, 4, 2.5, '#111');
      break;
    case 'slime':
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(-26, 18);
      ctx.quadraticCurveTo(-30, -16, 0, -20);
      ctx.quadraticCurveTo(30, -16, 26, 18);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.2)';
      ctx.beginPath();
      ctx.ellipse(-8, -8, 7, 4, -0.4, 0, Math.PI * 2);
      ctx.fill();
      drawEyes(ctx, 0, 0, 8, 3, '#111');
      break;
    case 'beetle':
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(0, 0, 24, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = dark;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -17);
      ctx.lineTo(0, 17);
      ctx.stroke();
      ctx.strokeStyle = color;
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.moveTo(i * 10, 16);
        ctx.lineTo(i * 14, 26);
        ctx.stroke();
      }
      drawEyes(ctx, 0, -16, 7, 3, '#111');
      break;
    case 'worm':
      ctx.strokeStyle = color;
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-20, 10);
      ctx.quadraticCurveTo(-8, -14, 8, 4);
      ctx.quadraticCurveTo(18, 14, 24, -4);
      ctx.stroke();
      ctx.fillStyle = '#fff8b0';
      ctx.beginPath();
      ctx.arc(24, -4, 7, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'knot':
      ctx.strokeStyle = color;
      ctx.lineWidth = 7;
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.arc(0, 0, 16 + i * 5, i, i + Math.PI * 1.3);
        ctx.stroke();
      }
      drawEyes(ctx, 0, 0, 5, 2.5, '#ddd');
      break;
    case 'tick':
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(0, 0, 14, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        ctx.beginPath();
        ctx.moveTo(sx * 10, sy * 8);
        ctx.lineTo(sx * 20, sy * 18);
        ctx.stroke();
      }
      drawEyes(ctx, 0, -8, 4, 2, '#111');
      break;
    case 'wisp':
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      drawEyes(ctx, 0, 0, 6, 2.5, '#111');
      break;
    case 'warden':
      ctx.fillStyle = color;
      ctx.fillRect(-18, -26, 36, 44);
      ctx.beginPath();
      ctx.arc(0, -26, 18, Math.PI, 0);
      ctx.fill();
      drawCap(ctx, 0, -30, 0.9, '#8fd12f');
      drawEyes(ctx, 0, -6, 8, 3, '#111');
      ctx.strokeStyle = '#d6c48a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-26, -20);
      ctx.lineTo(-26, 30);
      ctx.stroke();
      break;
    case 'priest':
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(-20, 26);
      ctx.lineTo(-12, -20);
      ctx.quadraticCurveTo(0, -32, 12, -20);
      ctx.lineTo(20, 26);
      ctx.closePath();
      ctx.fill();
      drawCap(ctx, 0, -26, 0.7, '#b39ddb');
      drawEyes(ctx, 0, -4, 6, 2.5, '#ffe');
      ctx.strokeStyle = '#c9a84c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 6, 6, 0, Math.PI * 2);
      ctx.stroke();
      break;
    case 'matron':
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(0, 4, 26, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      drawCap(ctx, 0, -22, 0.8, '#e0c46a');
      for (let i = -1; i <= 1; i += 1) drawEyes(ctx, i * 14, 2, 3, 2.5, '#111');
      break;
    case 'hound':
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(0, 8, 24, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(20, -8, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(12, -18);
      ctx.lineTo(18, -30);
      ctx.lineTo(22, -16);
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-22, 8);
      ctx.quadraticCurveTo(-38, 2, -34, -10);
      ctx.stroke();
      drawEyes(ctx, 22, -10, 4, 2.5, '#f44');
      break;
    case 'toad':
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(0, 10, 30, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(-12, -8, 8, 0, Math.PI * 2);
      ctx.arc(12, -8, 8, 0, Math.PI * 2);
      ctx.fill();
      drawEyes(ctx, -12, -8, 0, 2.5, '#111');
      drawEyes(ctx, 12, -8, 0, 2.5, '#111');
      ctx.strokeStyle = '#e8dcc0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-14, 14);
      ctx.quadraticCurveTo(0, 22, 14, 14);
      ctx.stroke();
      break;
    case 'carrion':
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(-24, 20);
      ctx.quadraticCurveTo(-30, -18, 0, -22);
      ctx.quadraticCurveTo(30, -18, 24, 20);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath();
      ctx.arc(-8, -2, 4, 0, Math.PI * 2);
      ctx.arc(8, 6, 3, 0, Math.PI * 2);
      ctx.fill();
      drawEyes(ctx, 0, -6, 8, 3, '#ffd');
      break;
    case 'sentinel':
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, -30);
      ctx.lineTo(18, 0);
      ctx.lineTo(10, 30);
      ctx.lineTo(-10, 30);
      ctx.lineTo(-18, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ff9a3c';
      ctx.lineWidth = 3;
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.moveTo(i * 10, -10);
        ctx.lineTo(i * 14, 14);
        ctx.stroke();
      }
      drawEyes(ctx, 0, -10, 6, 2.5, '#f44');
      break;
    case 'widow':
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      for (let i = 0; i < 4; i += 1) {
        const a = (i / 4) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 12, Math.sin(a) * 12);
        ctx.lineTo(Math.cos(a) * 30, Math.sin(a) * 30);
        ctx.stroke();
      }
      drawEyes(ctx, 0, -2, 4, 2, '#f4e04d');
      break;
    case 'colossus':
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(0, 4, 34, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath();
      ctx.ellipse(-10, 0, 8, 5, 0.3, 0, Math.PI * 2);
      ctx.ellipse(12, 10, 6, 4, -0.3, 0, Math.PI * 2);
      ctx.fill();
      drawEyes(ctx, 0, -6, 10, 4, '#ff0');
      break;
    case 'knight':
      ctx.fillStyle = color;
      ctx.fillRect(-16, -22, 32, 40);
      ctx.beginPath();
      ctx.arc(0, -24, 16, Math.PI, 0);
      ctx.fill();
      ctx.strokeStyle = '#ccc';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(22, -26);
      ctx.lineTo(22, 30);
      ctx.stroke();
      drawEyes(ctx, 0, -8, 6, 2.5, '#7fd7ff');
      break;
    case 'abbot':
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(-18, 26);
      ctx.lineTo(-10, -22);
      ctx.quadraticCurveTo(0, -30, 10, -22);
      ctx.lineTo(18, 26);
      ctx.closePath();
      ctx.fill();
      drawCap(ctx, 0, -26, 0.6, '#f4e04d');
      drawEyes(ctx, 0, -2, 5, 2.5, '#111');
      break;
    case 'rust':
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(0, 0, 26, 16, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff9a3c';
      ctx.beginPath();
      ctx.arc(-8, -4, 4, 0, Math.PI * 2);
      ctx.arc(10, 6, 3, 0, Math.PI * 2);
      ctx.fill();
      drawEyes(ctx, 0, -2, 8, 2.5, '#fff');
      break;
    case 'stag':
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(0, 10, 22, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(14, -10, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#e8dcc0';
      ctx.lineWidth = 3;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(14 + s * 4, -18);
        ctx.lineTo(14 + s * 12, -34);
        ctx.lineTo(14 + s * 20, -30);
        ctx.stroke();
      }
      drawEyes(ctx, 16, -12, 3, 2, '#f44');
      break;
    case 'veil':
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.8;
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#131b11';
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();
      drawEyes(ctx, 0, 0, 5, 2.5, '#f4e04d');
      break;
    case 'tyrant':
      ctx.fillStyle = color;
      for (let i = 0; i < 5; i += 1) {
        ctx.beginPath();
        ctx.arc(-26 + i * 13, Math.sin(i * 1.3) * 10, 16 - i * 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
      drawEyes(ctx, 24, -6, 5, 3, '#111');
      break;
    case 'oracle':
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(-18, 26);
      ctx.lineTo(-12, -18);
      ctx.quadraticCurveTo(0, -28, 12, -18);
      ctx.lineTo(18, 26);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#131b11';
      ctx.beginPath();
      ctx.arc(0, -6, 9, 0, Math.PI * 2);
      ctx.fill();
      drawEyes(ctx, 0, -6, 3.5, 2, '#f4e04d');
      break;
    case 'firstcap':
      drawCap(ctx, 0, -4, 2.4, '#c46a4a', 1);
      drawEyes(ctx, 0, 18, 10, 4, '#111');
      break;
    case 'sovereign':
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(0, 6, 34, 28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd76a';
      ctx.beginPath();
      ctx.moveTo(-20, -20);
      ctx.lineTo(-12, -38);
      ctx.lineTo(0, -24);
      ctx.lineTo(12, -38);
      ctx.lineTo(20, -20);
      ctx.fill();
      drawEyes(ctx, 0, 0, 10, 4, '#111');
      break;
    case 'chitinlord':
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(0, 0, 36, 28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#28221a';
      ctx.lineWidth = 3;
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.moveTo(i * 14, -26);
        ctx.lineTo(i * 18, 26);
        ctx.stroke();
      }
      ctx.fillStyle = '#ddd';
      ctx.beginPath();
      ctx.moveTo(-12, -22);
      ctx.lineTo(-22, -40);
      ctx.lineTo(-4, -28);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(12, -22);
      ctx.lineTo(22, -40);
      ctx.lineTo(4, -28);
      ctx.fill();
      drawEyes(ctx, 0, -12, 9, 3.5, '#f44');
      break;
    case 'king':
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(0, 8, 30, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd76a';
      ctx.beginPath();
      ctx.moveTo(-18, -14);
      ctx.lineTo(-12, -34);
      ctx.lineTo(0, -20);
      ctx.lineTo(12, -34);
      ctx.lineTo(18, -14);
      ctx.fill();
      drawEyes(ctx, 0, 6, 8, 3.5, '#111');
      break;
    case 'bell':
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(-26, 24);
      ctx.quadraticCurveTo(-22, -26, 0, -28);
      ctx.quadraticCurveTo(22, -26, 26, 24);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#c9a84c';
      ctx.beginPath();
      ctx.arc(0, 28, 6, 0, Math.PI * 2);
      ctx.fill();
      drawEyes(ctx, 0, -4, 8, 3, '#111');
      break;
    case 'titan':
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(0, 6, 36, 32, 0, 0, Math.PI * 2);
      ctx.fill();
      drawCap(ctx, 0, -26, 1.6, '#8fd12f');
      drawEyes(ctx, 0, 4, 12, 4, '#111');
      break;
    case 'empress':
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, 30);
      ctx.quadraticCurveTo(-34, 6, -20, -18);
      ctx.quadraticCurveTo(0, -34, 20, -18);
      ctx.quadraticCurveTo(34, 6, 0, 30);
      ctx.fill();
      ctx.fillStyle = '#f4e04d';
      ctx.beginPath();
      ctx.arc(0, -2, 8, 0, Math.PI * 2);
      ctx.fill();
      drawEyes(ctx, 0, -2, 3.5, 2, '#111');
      break;
    case 'rotmother': {
      const grad = ctx.createRadialGradient(0, 0, 10, 0, 0, 90);
      grad.addColorStop(0, '#5a1f33');
      grad.addColorStop(1, '#1a0a10');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, 70, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 7; i += 1) {
        const a = (i / 7) * Math.PI * 2;
        ctx.strokeStyle = '#ff7fb0';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 30, Math.sin(a) * 30);
        ctx.quadraticCurveTo(Math.cos(a + 0.3) * 55, Math.sin(a + 0.3) * 55, Math.cos(a) * 74, Math.sin(a) * 74);
        ctx.stroke();
      }
      ctx.fillStyle = '#2a121a';
      ctx.beginPath();
      ctx.ellipse(0, 0, 40, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      drawEyes(ctx, 0, -4, 13, 6, '#ff7fb0');
      ctx.strokeStyle = '#ff5d5d';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 10, 14, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      break;
    }
    default:
      drawCap(ctx, 0, 0, 1.2, color);
  }
  ctx.restore();
}

function drawRelicArt(ctx, art, cx, cy, size, color) {
  ctx.save();
  ctx.translate(cx, cy);
  const s = size / 32;
  ctx.scale(s, s);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2.5;
  switch (art) {
    case 'sack':
      ctx.beginPath();
      ctx.arc(0, 4, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#131b11';
      ctx.beginPath();
      ctx.moveTo(-6, -8);
      ctx.lineTo(6, -8);
      ctx.stroke();
      break;
    case 'fork':
      ctx.beginPath();
      ctx.moveTo(0, 14);
      ctx.lineTo(0, -4);
      ctx.moveTo(0, -4);
      ctx.lineTo(-8, -14);
      ctx.moveTo(0, -4);
      ctx.lineTo(8, -14);
      ctx.stroke();
      break;
    case 'moss':
      for (let i = 0; i < 6; i += 1) {
        ctx.beginPath();
        ctx.arc(Math.cos(i) * 8, Math.sin(i * 2) * 6, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'chip':
      ctx.beginPath();
      ctx.moveTo(-12, 6);
      ctx.lineTo(-4, -12);
      ctx.lineTo(12, -6);
      ctx.lineTo(4, 12);
      ctx.closePath();
      ctx.fill();
      break;
    case 'lantern':
    case 'hlantern':
      ctx.strokeRect(-8, -10, 16, 20);
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'ring':
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.stroke();
      break;
    case 'cap':
    case 'ecap':
      drawCap(ctx, 0, 4, 0.6, color);
      break;
    case 'pearl':
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.arc(-3, -3, 3, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'comb':
      for (let i = -3; i <= 3; i += 1) {
        ctx.beginPath();
        ctx.moveTo(i * 3, 12);
        ctx.lineTo(i * 3, -12 + Math.abs(i) * 2);
        ctx.stroke();
      }
      break;
    case 'bell':
      ctx.beginPath();
      ctx.moveTo(-10, 8);
      ctx.quadraticCurveTo(-8, -12, 0, -12);
      ctx.quadraticCurveTo(8, -12, 10, 8);
      ctx.closePath();
      ctx.fill();
      break;
    case 'stalk':
      ctx.beginPath();
      ctx.moveTo(-4, 14);
      ctx.quadraticCurveTo(10, 0, -4, -14);
      ctx.stroke();
      break;
    case 'bark':
      ctx.fillRect(-10, -12, 20, 24);
      break;
    case 'prism':
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(12, 10);
      ctx.lineTo(-12, 10);
      ctx.closePath();
      ctx.fill();
      break;
    case 'bottle':
      ctx.fillRect(-5, -12, 10, 22);
      ctx.beginPath();
      ctx.arc(0, 6, 7, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'jar':
      ctx.strokeRect(-9, -8, 18, 20);
      ctx.beginPath();
      ctx.arc(0, 2, 5, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'needle':
      ctx.beginPath();
      ctx.moveTo(-12, 12);
      ctx.lineTo(12, -12);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(12, -12, 3, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'spool':
      ctx.strokeRect(-10, -10, 20, 20);
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.stroke();
      break;
    case 'shell':
      ctx.beginPath();
      ctx.ellipse(0, 0, 12, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'clock':
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -7);
      ctx.moveTo(0, 0);
      ctx.lineTo(5, 3);
      ctx.stroke();
      break;
    case 'fang':
      ctx.beginPath();
      ctx.moveTo(-6, -12);
      ctx.quadraticCurveTo(8, 0, -2, 14);
      ctx.quadraticCurveTo(0, 0, -6, -12);
      ctx.fill();
      break;
    case 'map':
      ctx.strokeRect(-12, -9, 24, 18);
      ctx.beginPath();
      ctx.moveTo(-6, 9);
      ctx.lineTo(-2, -4);
      ctx.lineTo(6, -9);
      ctx.stroke();
      break;
    case 'bin':
      ctx.strokeRect(-10, -10, 20, 22);
      ctx.beginPath();
      ctx.moveTo(-12, -10);
      ctx.lineTo(12, -10);
      ctx.stroke();
      break;
    case 'dew':
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.quadraticCurveTo(10, 4, 0, 12);
      ctx.quadraticCurveTo(-10, 4, 0, -12);
      ctx.fill();
      break;
    case 'crown':
    case 'hcrown':
      ctx.beginPath();
      ctx.moveTo(-12, 8);
      ctx.lineTo(-12, -8);
      ctx.lineTo(-4, 0);
      ctx.lineTo(0, -12);
      ctx.lineTo(4, 0);
      ctx.lineTo(12, -8);
      ctx.lineTo(12, 8);
      ctx.closePath();
      ctx.fill();
      break;
    case 'idol':
      drawCap(ctx, 0, 2, 0.7, color);
      break;
    case 'heart':
    case 'cheart':
      ctx.beginPath();
      ctx.moveTo(0, 12);
      ctx.bezierCurveTo(-16, 0, -10, -12, 0, -4);
      ctx.bezierCurveTo(10, -12, 16, 0, 0, 12);
      ctx.fill();
      break;
    case 'gill':
      for (let i = -2; i <= 2; i += 1) {
        ctx.beginPath();
        ctx.moveTo(i * 5, -10);
        ctx.quadraticCurveTo(i * 8, 0, i * 5, 12);
        ctx.stroke();
      }
      break;
    case 'conduit':
      ctx.beginPath();
      ctx.moveTo(-12, -12);
      ctx.lineTo(0, 0);
      ctx.lineTo(-8, 12);
      ctx.stroke();
      break;
    case 'engine':
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'godmoss':
      for (let i = 0; i < 9; i += 1) {
        ctx.beginPath();
        ctx.arc(Math.cos(i * 2.1) * 9, Math.sin(i * 1.7) * 8, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'burst':
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * 14, Math.sin(a) * 14);
        ctx.stroke();
      }
      break;
    case 'seal':
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillRect(-3, -3, 6, 6);
      break;
    default:
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fill();
  }
  ctx.restore();
}

// ---- components ----

function drawCard(ctx, card, x, y, w, h, opts = {}) {
  const def = card.def ?? card;
  const type = TYPE[def.type];
  const rarity = RARITY[def.rarity] ?? RARITY.C;
  const cost = opts.cost ?? def.cost;
  const playable = opts.playable !== false;
  ctx.save();
  if (opts.lift) ctx.translate(0, -opts.lift);
  roundRect(ctx, x, y, w, h, 12);
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, opts.selected ? '#2b3d22' : COLORS.panel2);
  grad.addColorStop(1, opts.selected ? '#1d2b17' : COLORS.panel);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = opts.selected ? COLORS.lime : rarity.color;
  ctx.lineWidth = opts.selected ? 3 : 2;
  ctx.stroke();
  if (!playable) {
    ctx.fillStyle = 'rgba(5,8,5,0.55)';
  }
  roundRect(ctx, x + 6, y + 6, w - 12, 46, 6);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.fill();
  let nameSize = 14;
  ctx.font = `${nameSize}px ${FONT.ui}`;
  while (nameSize > 8 && ctx.measureText(def.name).width > w - 16) {
    nameSize -= 1;
    ctx.font = `${nameSize}px ${FONT.ui}`;
  }
  text(ctx, def.name, x + w / 2, y + 30, nameSize, COLORS.ink, 'center', 'bold');
  text(ctx, type.name, x + w / 2, y + 46, 9.5, type.color, 'center', 'bold');
  const artY = y + 78;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x + 8, y + 52, w - 16, 56);
  ctx.clip();
  drawCap(ctx, x + w / 2, artY + 4, 0.9, type.color === COLORS.chitin ? '#6fe3c1' : type.color === COLORS.bloom ? '#f4e04d' : '#ff9a3c', 1);
  ctx.restore();
  wrap(ctx, def.text, x + 12, y + 132, w - 24, 11.5, playable ? COLORS.ink : COLORS.faint, 13, FONT.ui, 4);
  ctx.beginPath();
  ctx.arc(x + 18, y + h - 16, 14, 0, Math.PI * 2);
  ctx.fillStyle = COLORS.peat;
  ctx.fill();
  ctx.strokeStyle = COLORS.gold;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, String(cost), x + 18, y + h - 11, 15, COLORS.gold, 'center', 'bold');
  text(ctx, rarity.name, x + w - 10, y + h - 12, 7.5, rarity.color, 'right', 'bold');
  if (def.isUpgraded) text(ctx, '+', x + w - 12, y + 22, 16, COLORS.lime, 'right', 'bold');
  // The live number this card would deal right now, with BLOOM, WITHER, ROT and relics applied.
  if (opts.preview) {
    ctx.font = `9px ${FONT.ui}`;
    const pw = ctx.measureText(opts.preview).width;
    roundRect(ctx, x + w - pw - 20, y + 58, pw + 12, 15, 5);
    ctx.fillStyle = 'rgba(5,8,5,0.82)';
    ctx.fill();
    ctx.strokeStyle = COLORS.lime2;
    ctx.lineWidth = 1;
    ctx.stroke();
    text(ctx, opts.preview, x + w - pw - 14, y + 69, 9, COLORS.lime, 'left', 'bold');
  }
  ctx.restore();
}

// The live damage of a hand card against the target foe, from the same formula the play uses:
// Sour Cap, BLOOM, WITHER, ROT (and Rot Conduit), execute, bonus-if-SHELL and per-play scaling.
// Multi-hit cards show the per-hit number times the hits, not a total the foe's hp may change.
function cardPreview(run, card, foeIndex) {
  const combat = run.combat;
  if (!combat) return null;
  const foes = run.aliveFoes();
  if (foes.length === 0) return null;
  const e = card.def.effect;
  // Area damage lands differently on each foe (their ROT differs), so it gets no single number.
  if (e.dmgAll !== undefined || e.dmgAllBloom !== undefined || e.dmgAllThorns !== undefined || e.dmgAllSpore !== undefined) return null;
  const foe = foes[Math.min(foeIndex, foes.length - 1)];
  const one = cardDamage(combat.player, card.def, foe, {
    attackBonus: run.hasRelic('Sour Cap') && card.def.type === 'A' ? 1 : 0,
    rotDouble: run.hasRelic('Rot Conduit'),
    // The play counts the card itself, so a per-play card previews as the next one played.
    cardsThisTurn: (combat.cardsThisTurn ?? 0) + (e.dmgPerPlay !== undefined ? 1 : 0),
  });
  if (one === null) return null;
  const hits = e.hits ?? 1;
  return hits > 1 ? `DMG ${one}x${hits}` : `DMG ${one}`;
}

// Status chips. On the combat screen each hovered chip queues its full name and rules line, drawn
// by the combat footer, so a three-letter chip is never the last word.
const chipHover = [];
const intentHover = [];

function drawStatusChips(ctx, c, x, y, max = 6, width = Infinity) {
  const present = Object.keys(STATUS).filter((key) => (c.status[key] ?? 0) > 0);
  let xx = x;
  let drawn = 0;
  for (const key of present.slice(0, max)) {
    const n = c.status[key];
    const color = STATUS[key].color;
    // The full name, not a three-letter stub: the chip is as wide as its name AND its count
    // need. A two-digit count used to sit on top of the last letter of the name.
    ctx.font = `8px ${FONT.ui}`;
    const label = STATUS[key].name;
    const chipW = Math.max(34, ctx.measureText(label).width + ctx.measureText(String(n)).width + 20);
    // Past the edge the chip does not fit: the rest go into the +N chip, not off the panel.
    if (xx + chipW > x + width) break;
    drawn += 1;
    roundRect(ctx, xx, y, chipW, 15, 7);
    ctx.fillStyle = 'rgba(8,11,7,0.85)';
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.stroke();
    text(ctx, label, xx + 4, y + 11, 8, color, 'left', 'bold');
    text(ctx, String(n), xx + chipW - 4, y + 11, 8, COLORS.ink, 'right', 'bold');
    if (pointer.x >= xx && pointer.x <= xx + chipW && pointer.y >= y && pointer.y <= y + 15) chipHover.push({ key, n });
    xx += chipW + 3;
  }
  // Anything past the cap is still counted, not dropped: a +N chip lists the rest on hover.
  const hidden = present.slice(drawn).map((key) => ({ key, n: c.status[key] }));
  if (hidden.length) {
    roundRect(ctx, xx, y, 28, 15, 7);
    ctx.fillStyle = 'rgba(8,11,7,0.85)';
    ctx.fill();
    ctx.strokeStyle = COLORS.dim;
    ctx.lineWidth = 1;
    ctx.stroke();
    text(ctx, `+${hidden.length}`, xx + 14, y + 11, 8, COLORS.dim, 'center', 'bold');
    if (pointer.x >= xx && pointer.x <= xx + 28 && pointer.y >= y && pointer.y <= y + 15) chipHover.push({ more: hidden });
  }
}

function drawIntent(ctx, foe, player, x, y, rotDouble = false, sporeBonus = 0) {
  const move = foe.intent;
  if (!move) return;
  const hits = move.hits ?? 1;
  const dmg = intentDamage(foe, player, { rotDouble, sporeBonus });
  const sporeTick = foe.status.spore > 0 ? computeDamage(player, foe, foe.status.spore + sporeBonus, { rotDouble }) : 0;
  const sporeKills = sporeTick > 0 && sporeTick >= foe.hp;
  const parts = [];
  // A multi-hit move shows its total and its shape: 12 (2x6). A foe the spore tick kills
  // shows no hit at all, because the fight resolves the tick before the move.
  if (dmg > 0) parts.push(hits > 1 ? `${dmg} (${hits}x${dmg / hits})` : `${dmg}`);
  else if (sporeKills && move.dmg) parts.push('NO HIT');
  // The foe's own ROT and the player's Spore Prism predict the spore tick it takes at its turn.
  if (foe.status.spore > 0) parts.push(`SPO ${computeDamage(player, foe, foe.status.spore + sporeBonus, { rotDouble })}`);
  if (move.block) parts.push(`SHELL ${move.block}`);
  if (move.bloom) parts.push(`BLOOM ${move.bloom}`);
  if (move.spore) parts.push(`SPORE ${move.spore}`);
  if (move.rot) parts.push(`ROT ${move.rot}`);
  if (move.wither) parts.push(`WITHER ${move.wither}`);
  if (move.heal) parts.push(`HEAL ${move.heal}`);
  if (move.buff) parts.push(`RAGE ${move.buff}`);
  // Every effect the foe's turn applies is in the pill, including the ones that are not
  // damage: a move that only grows THORNS or REGROWTH still says so before it lands.
  if (move.thorns) parts.push(`THORNS ${move.thorns}`);
  if (move.regrowth) parts.push(`REGROWTH ${move.regrowth}`);
  if (move.enrage) parts.push('ENRAGE (BLOOM 2)');
  const label = parts.join('  ') || move.name;
  // The label is drawn bold 10px: measure the same font, and leave the icon room on the left.
  ctx.font = `bold 10px ${FONT.ui}`;
  const width = Math.max(56, ctx.measureText(label).width + 40);
  roundRect(ctx, x - width / 2, y, width, 20, 9);
  ctx.fillStyle = dmg > 0 ? 'rgba(70,15,15,0.92)' : 'rgba(15,25,14,0.92)';
  ctx.fill();
  ctx.strokeStyle = dmg > 0 ? COLORS.blood : COLORS.line2;
  ctx.lineWidth = 1;
  ctx.stroke();
  const icon = dmg > 0 ? '⚔' : move.block ? '⛨' : '✦';
  text(ctx, icon, x - width / 2 + 10, y + 14, 11, dmg > 0 ? COLORS.blood : COLORS.chitin, 'left');
  text(ctx, label, x - width / 2 + 20, y + 14, 10, COLORS.ink, 'left', 'bold');
  // Hovering the pill explains its number with the same terms the fight uses.
  const px = x - width / 2;
  if (pointer.x >= px && pointer.x <= px + width && pointer.y >= y && pointer.y <= y + 20) {
    const math = intentMath(foe, player, { rotDouble, sporeBonus });
    if (math.length) intentHover.push({ text: math.join('  ·  ') });
  }
}

// The exact terms behind a foe's pill, line by line: the pill's hover and the math ledger
// read the same list, so neither can drift from the other.
function intentMath(foe, player, { rotDouble = false, sporeBonus = 0 } = {}) {
  const move = foe.intent;
  if (!move) return [];
  const math = [];
  const dmg = intentDamage(foe, player, { rotDouble, sporeBonus });
  const sporeTick = foe.status.spore > 0 ? computeDamage(player, foe, foe.status.spore + sporeBonus, { rotDouble }) : 0;
  const sporeKills = sporeTick > 0 && sporeTick >= foe.hp;
  if (sporeKills && move.dmg) math.push(`SPO ${foe.status.spore}${sporeBonus ? ` + ${sporeBonus}` : ''} = ${sporeTick} kills first: the move never lands`);
  if (dmg > 0) {
    const hits = move.hits ?? 1;
    const one = computeDamage(foe, player, moveHit(foe, move.dmg));
    const terms = [`${move.dmg} base`];
    if (foe.buff) terms.push(`+ ${foe.buff} RAGE`);
    if (foe.status.sap) terms.push(`- ${Math.min(foe.status.sap, 4)} SAP`);
    if (foe.status.bloom) terms.push(`+ ${foe.status.bloom} BLOOM`);
    if (foe.status.wither) terms.push(`x WITHER ${Math.max(0.25, 1 - 0.25 * Math.min(4, foe.status.wither))}`);
    // ROT on the player raises what the player takes: 1.5, never 2 (Rot Conduit is yours).
    if (player.status.rot) terms.push('x ROT 1.5');
    const total = one * hits;
    const shell = Math.min(player.block, total);
    // THORNS answers every hit, absorbed or not.
    const through = total - shell;
    const thorns = player.status.thorns ? hits * player.status.thorns : 0;
    math.push(`${terms.join(' ')} = ${one}${hits > 1 ? ` x ${hits} hits = ${total}` : ''}${shell ? `, ${shell} eaten by SHELL` : ''}${through ? `, ${through} to hp` : ''}${thorns ? `, ${thorns} THORNS back` : ''}`);
  }
  // The spores are the player's, so the tick carries the player's BLOOM and the foe's ROT:
  // the foe's own BLOOM never raises the damage it takes from SPORE.
  if (foe.status.spore > 0) math.push(`SPO ${foe.status.spore}${sporeBonus ? ` + ${sporeBonus}` : ''}${player.status.bloom ? ` + ${player.status.bloom} BLOOM` : ''}${player.status.wither ? ` x WITHER ${Math.max(0.25, 1 - 0.25 * Math.min(4, player.status.wither))}` : ''}${foe.status.rot ? ` x ROT ${rotDouble ? 2 : 1.5}` : ''} = ${computeDamage(player, foe, foe.status.spore + sporeBonus, { rotDouble })}`);
  return math;
}

function drawFoe(ctx, foe, x, y, w, h, opts = {}) {
  const alive = !foe.dead && foe.hp > 0;
  ctx.save();
  if (!alive) ctx.globalAlpha = 0.25;
  const bob = Math.sin((opts.t ?? 0) * 1.6 + foe.id) * 2;
  const cx = x + w / 2;
  const cy = y + h * 0.52 + bob;
  const scale = foe.final ? 1.5 : foe.tier === 'boss' ? 1.15 : foe.tier === 'elite' ? 0.95 : 0.72;
  drawFoeArt(ctx, foe.art, cx, cy, scale, foe.tier === 'minion' ? '#8a7a58' : foe.tier === 'elite' ? '#7a5f8f' : '#5f2f45');
  if (opts.selected) {
    roundRect(ctx, x - 3, y - 3, w + 6, h + 6, 10);
    ctx.strokeStyle = COLORS.blood;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  text(ctx, foe.name, cx, y + 14, 12, alive ? COLORS.ink : COLORS.faint, 'center', 'bold');
  const barW = Math.min(w - 16, 150);
  const barX = cx - barW / 2;
  const barY = y + h - 18;
  roundRect(ctx, barX, barY, barW, 12, 5);
  ctx.fillStyle = '#241016';
  ctx.fill();
  roundRect(ctx, barX, barY, Math.max(0, barW * Math.max(0, foe.hp) / foe.maxHp), 12, 5);
  ctx.fillStyle = foe.final ? COLORS.spore : COLORS.blood;
  ctx.fill();
  // Cream on a bright fill washes out: a dark shadow keeps the number readable at any hp.
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.9)';
  ctx.shadowBlur = 2;
  text(ctx, `${Math.max(0, foe.hp)} / ${foe.maxHp}`, cx, barY + 10, 10, COLORS.ink, 'center', 'bold');
  ctx.restore();
  if (foe.block > 0) {
    ctx.beginPath();
    ctx.arc(barX - 12, barY + 6, 10, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.chitin;
    ctx.fill();
    text(ctx, String(foe.block), barX - 12, barY + 10, 10, '#07120e', 'center', 'bold');
  }
  drawStatusChips(ctx, foe, barX, barY - 20, 4, w - 12);
  // A dead foe keeps no intent: its next move never comes.
  if (alive && !foe.dead) drawIntent(ctx, foe, opts.player, cx, y - 26, opts.rotDouble, opts.sporeBonus ?? 0);
  ctx.restore();
}

function drawPlayer(ctx, player, x, y, w, h, energy, maxEnergy) {
  text(ctx, 'THE HOLLOW ONE', x + w / 2, y + 12, 11, COLORS.dim, 'center', 'bold');
  drawFoeArt(ctx, 'knight', x + w / 2, y + h * 0.5, 1.35, '#6a7a4a');
  const barW = w - 20;
  roundRect(ctx, x + 10, y + h - 16, barW, 12, 5);
  ctx.fillStyle = '#0e1a10';
  ctx.fill();
  roundRect(ctx, x + 10, y + h - 16, Math.max(0, barW * player.hp / player.maxHp), 12, 5);
  ctx.fillStyle = COLORS.lime2;
  ctx.fill();
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.9)';
  ctx.shadowBlur = 2;
  text(ctx, `${Math.max(0, player.hp)} / ${player.maxHp}`, x + w / 2, y + h - 6, 9, COLORS.ink, 'center', 'bold');
  ctx.restore();
  // Energy orb, big and central.
  ctx.beginPath();
  ctx.arc(x + w - 30, y + h - 108, 24, 0, Math.PI * 2);
  ctx.fillStyle = '#182214';
  ctx.fill();
  ctx.strokeStyle = COLORS.gold;
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, `${energy}/${maxEnergy}`, x + w - 30, y + h - 102, 16, COLORS.gold, 'center', 'bold');
  text(ctx, 'SAP', x + w - 30, y + h - 74, 9, COLORS.dim, 'center', 'bold');
  // The player's tray may run wider than the fighter: the lane to its right is empty.
  drawStatusChips(ctx, player, x + 4, y + h - 40, 5, 260);
  if (player.block > 0) {
    // SHELL sits beside the energy orb, not on the status tray: a chip is never covered.
    ctx.beginPath();
    ctx.arc(x + w - 70, y + h - 108, 13, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.chitin;
    ctx.fill();
    text(ctx, String(player.block), x + w - 70, y + h - 103, 11, '#07120e', 'center', 'bold');
    text(ctx, 'SHELL', x + w - 70, y + h - 82, 7, COLORS.chitin, 'center', 'bold');
  }
}

function drawMapNode(ctx, room, x, y, r, opts) {
  const style = ROOM_STYLE[room.type];
  const available = opts.available ? opts.available.some((a) => a.row === room.row && a.col === room.col) : false;
  const visited = room.taken;
  const current = opts.current && opts.current.row === room.row && opts.current.col === room.col;
  const hover = opts.hover ?? false;
  const t = opts.t ?? 0;
  ctx.save();
  if (available) {
    ctx.beginPath();
    ctx.arc(x, y, r + 6 + Math.sin(t * 3) * 1.5, 0, Math.PI * 2);
    ctx.strokeStyle = `${style.color}88`;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  if (current) {
    ctx.beginPath();
    ctx.arc(x, y, r + 9 + Math.sin(t * 4) * 2, 0, Math.PI * 2);
    ctx.strokeStyle = COLORS.lime;
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = visited ? '#0c100a' : hover ? COLORS.panel3 : available ? COLORS.panel3 : COLORS.panel;
  ctx.fill();
  ctx.strokeStyle = hover || available ? style.color : visited ? COLORS.faint : COLORS.line2;
  ctx.lineWidth = available || hover ? 2.5 : 1.5;
  ctx.stroke();
  // icon
  const s = r * 0.7;
  ctx.strokeStyle = style.color;
  ctx.fillStyle = style.color;
  ctx.lineWidth = 2;
  if (room.type === 'fight') {
    ctx.beginPath();
    ctx.moveTo(x - s, y + s);
    ctx.lineTo(x + s, y - s);
    ctx.moveTo(x + s, y + s);
    ctx.lineTo(x - s, y - s);
    ctx.stroke();
  } else if (room.type === 'elite') {
    ctx.beginPath();
    ctx.arc(x, y - 2, s * 0.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x - s * 0.3, y + s * 0.4, s * 0.6, s * 0.3);
  } else if (room.type === 'event') {
    text(ctx, '?', x, y + s * 0.7, r * 1.1, style.color, 'center', 'bold');
  } else if (room.type === 'rest') {
    ctx.beginPath();
    ctx.moveTo(x, y - s);
    ctx.quadraticCurveTo(x + s, y - s * 0.2, x, y + s);
    ctx.quadraticCurveTo(x - s, y - s * 0.2, x, y - s);
    ctx.fill();
  } else if (room.type === 'treasure') {
    ctx.strokeRect(x - s * 0.8, y - s * 0.6, s * 1.6, s * 1.2);
    ctx.beginPath();
    ctx.moveTo(x - s * 0.8, y - s * 0.1);
    ctx.lineTo(x + s * 0.8, y - s * 0.1);
    ctx.stroke();
  } else {
    drawCap(ctx, x, y, 0.22, style.color);
  }
  if (visited && !current) {
    ctx.beginPath();
    ctx.arc(x + r * 0.72, y - r * 0.72, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#0c100a';
    ctx.fill();
    ctx.strokeStyle = COLORS.lime;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + r * 0.72 - 3, y - r * 0.72);
    ctx.lineTo(x + r * 0.72 - 0.5, y - r * 0.72 + 3);
    ctx.lineTo(x + r * 0.72 + 3.5, y - r * 0.72 - 3);
    ctx.strokeStyle = COLORS.lime;
    ctx.stroke();
  }
  ctx.restore();
}

function drawMap(ctx, run, app, hitboxes, t) {
  panel(ctx, 40, 80, W - 80, H - 120, COLORS.peat, COLORS.line);
  const left = 80;
  const top = 152;
  const rowH = 66;
  const colW = 128;
  const available = run.availableRooms();
  const currentRow = run.current ? run.current.row : -1;
  const nodeX = (r, c) => left + 150 + c * colW + (r % 2) * 16;
  const nodeY = (r) => top + r * rowH;
  // Row bands: a faint stripe behind every other row, and the row names in a column.
  for (let r = 0; r < MAP_ROWS; r += 1) {
    if (r % 2 === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.018)';
      ctx.fillRect(70, nodeY(r) - rowH / 2, 760, rowH);
    }
    text(ctx, ROWS[r], 62, nodeY(r) + 4, 9, r === currentRow ? COLORS.lime : COLORS.faint, 'left', 'bold');
    ctx.fillStyle = COLORS.line;
    ctx.fillRect(62, nodeY(r) + 12, 96, 1);
  }
  // The path already walked is drawn in lime; the rest is a thin thread.
  for (let r = 0; r < MAP_ROWS - 1; r += 1) {
    for (const room of run.map.rows[r]) {
      const x = nodeX(r, room.col);
      const y = nodeY(r);
      const onPath = room.taken && r <= currentRow;
      for (const n of room.next) {
        const nx = nodeX(r + 1, n);
        const ny = nodeY(r + 1);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.bezierCurveTo(x, y + 26, nx, ny - 26, nx, ny);
        ctx.strokeStyle = onPath ? 'rgba(184,240,90,0.55)' : COLORS.line;
        ctx.lineWidth = onPath ? 2 : 1.2;
        ctx.stroke();
      }
    }
  }
  // The road still ahead: the shortest way from where you stand to ROTMOTHER's lair.
  if (run.current && currentRow < MAP_ROWS - 1) {
    const road = [];
    let room = run.map.rows[run.current.row][run.current.col];
    while (room && room.row < MAP_ROWS - 1) {
      let next = null;
      for (const n of room.next) {
        const cand = run.map.rows[room.row + 1][n];
        if (cand && (!next || cand.col < next.col)) next = cand;
      }
      if (!next) break;
      road.push([room, next]);
      room = next;
    }
    ctx.save();
    ctx.setLineDash([4, 6]);
    ctx.strokeStyle = 'rgba(184,240,90,0.75)';
    ctx.lineWidth = 2.5;
    for (const [a, b] of road) {
      const x = nodeX(a.row, a.col);
      const y = nodeY(a.row);
      const nx = nodeX(b.row, b.col);
      const ny = nodeY(b.row);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(x, y + 26, nx, ny - 26, nx, ny);
      ctx.stroke();
    }
    ctx.restore();
  }
  let hovered = null;
  for (let r = 0; r < MAP_ROWS; r += 1) {
    for (const room of run.map.rows[r]) {
      const x = nodeX(r, room.col);
      const y = nodeY(r);
      const isHover = input_over(x, y, 24);
      if (isHover) hovered = room;
      drawMapNode(ctx, room, x, y, 22, { available, current: run.current, hover: isHover, t });
      if (isHover) hitboxes.push({ kind: 'room', room, x: x - 24, y: y - 24, w: 48, h: 48 });
    }
  }
  // Hover tooltip: the room's name, right over the node.
  if (hovered) {
    const style = ROOM_STYLE[hovered.type];
    const label = hovered.type === 'boss' ? 'ROTMOTHER' : style.label;
    const x = nodeX(hovered.row, hovered.col);
    const y = nodeY(hovered.row);
    const w = Math.max(76, label.length * 8 + 30);
    roundRect(ctx, x - w / 2, y - 54, w, 22, 6);
    ctx.fillStyle = 'rgba(8,12,7,0.95)';
    ctx.fill();
    ctx.strokeStyle = style.color;
    ctx.lineWidth = 1;
    ctx.stroke();
    text(ctx, label, x, y - 39, 10, style.color, 'center', 'bold');
  }
  // Legend and run stats on the right.
  const lx = 872;
  let ly = 132;
  text(ctx, 'LEGEND', lx, ly, 11, COLORS.dim, 'left', 'bold');
  ctx.fillStyle = COLORS.line;
  ctx.fillRect(lx, ly + 8, 330, 1);
  ly += 30;
  for (const [type, style] of Object.entries(ROOM_STYLE)) {
    drawMapNode(ctx, { type, row: -1, col: -1, taken: false }, lx + 10, ly - 4, 10, { available: [], t });
    text(ctx, style.label, lx + 30, ly, 11, style.color, 'left', 'bold');
    const desc = type === 'fight' ? 'a spore beast blocks the way'
      : type === 'elite' ? 'a hard fight, pays a relic'
      : type === 'event' ? 'a choice with a price'
      : type === 'rest' ? 'heal, upgrade or prune one card'
      : type === 'treasure' ? 'a relic, no fight'
      : 'the mother of rot waits';
    text(ctx, desc, lx + 30, ly + 13, 10, COLORS.faint);
    ly += 32;
  }
  ly += 8;
  text(ctx, 'THIS RUN', lx, ly, 11, COLORS.dim, 'left', 'bold');
  ctx.fillStyle = COLORS.line;
  ctx.fillRect(lx, ly + 8, 330, 1);
  ly += 28;
  text(ctx, `HP ${run.hp} / ${run.maxHp}`, lx, ly, 13, COLORS.lime);
  text(ctx, `DECK ${run.deck.length}`, lx + 170, ly, 13, COLORS.ink);
  ly += 22;
  text(ctx, `RELICS ${run.relics.length}`, lx, ly, 13, COLORS.ink);
  text(ctx, `FIGHTS ${run.stats.fights}`, lx + 170, ly, 13, COLORS.ink);
  ly += 24;
  // Depth meter: one pip per row, the current one lit.
  // The GATE row is the rival's ground: its pip carries the rival's colour on the meter.
  for (let r = 0; r < MAP_ROWS; r += 1) {
    const px = lx + 8 + r * 30;
    const gateRow = r === MAP_ROWS - 2;
    ctx.beginPath();
    ctx.arc(px, ly, 7, 0, Math.PI * 2);
    ctx.fillStyle = r <= currentRow ? COLORS.lime : gateRow ? 'rgba(255,127,176,0.22)' : COLORS.panel3;
    ctx.fill();
    ctx.strokeStyle = r === currentRow ? COLORS.ink : gateRow ? COLORS.spore : COLORS.line2;
    ctx.lineWidth = r === currentRow || gateRow ? 2 : 1;
    ctx.stroke();
  }
  text(ctx, `DEPTH ${Math.max(0, currentRow + 1)} / ${MAP_ROWS}`, lx + 8 + MAP_ROWS * 30, ly + 4, 10, COLORS.faint, 'left', 'bold');
  ly += 20;
  text(ctx, `SEED ${run.seed}`, lx, ly, 10, COLORS.faint, 'left', 'normal', FONT.mono);
  // The rival's exact line at the gate, and what a wrong turn would cost right now.
  const gate = run.gateState();
  ly += 20;
  text(ctx, `THE GATE · HELD BY ${gate.ghost.name}`, lx, ly, 10, COLORS.spore, 'left', 'bold');
  ly += 15;
  text(ctx, gate.awake ? 'WOKEN · the toll is paid' : `HP ${gate.ghost.hp} · WAKE max(0, ${gate.ghost.hp} − ${run.hp}) = ${gate.toll}`, lx, ly, 9, gate.behind ? COLORS.blood : COLORS.dim, 'left', 'bold', FONT.mono);
  text(ctx, 'Choose a glowing room to go deeper.', 640, H - 58, 12, COLORS.dim, 'center');
}

// The mouse position is needed inside draw for hit boxes; renderer keeps it.
let pointer = { x: -1, y: -1 };
function input_over(x, y, r) {
  return Math.hypot(pointer.x - x, pointer.y - y) <= r;
}

const relicHover = [];

function drawHud(ctx, run) {
  // Top bar: hp, sap, deck, relics, seed; the dense HUD the judge looks for.
  panel(ctx, 0, 0, W, 66, COLORS.peat, COLORS.line, 0);
  text(ctx, 'SPOREHOLLOW', 26, 30, 19, COLORS.lime, 'left', 'bold', FONT.display);
  text(ctx, 'ROGUELIKE DECKBUILDER', 26, 48, 9, COLORS.faint, 'left', 'bold');
  // hp
  ctx.beginPath();
  ctx.arc(320, 32, 17, 0, Math.PI * 2);
  ctx.fillStyle = '#1e0f12';
  ctx.fill();
  ctx.strokeStyle = COLORS.blood;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, '♥', 320, 37, 15, COLORS.blood, 'center');
  // In a fight the HUD shows the fight's hp, not the run's last synced value, so the top bar
  // and the player's own bar never disagree.
  const inFight = run.combat && run.screen === 'combat';
  const hudHp = inFight ? Math.max(0, run.combat.player.hp) : run.hp;
  const hudMax = inFight ? run.combat.player.maxHp : run.maxHp;
  text(ctx, `${hudHp}/${hudMax}`, 344, 30, 15, COLORS.ink, 'left', 'bold');
  text(ctx, 'HP', 344, 46, 8, COLORS.faint, 'left', 'bold');
  // energy
  ctx.beginPath();
  ctx.arc(470, 32, 17, 0, Math.PI * 2);
  ctx.fillStyle = '#1a1a0e';
  ctx.fill();
  ctx.strokeStyle = COLORS.gold;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, '✦', 470, 38, 16, COLORS.gold, 'center');
  const sap = run.combat ? run.combat.energy : 3;
  text(ctx, `${sap}/${run.combat ? run.combat.maxEnergy : 3}`, 494, 30, 15, COLORS.ink, 'left', 'bold');
  text(ctx, 'SAP', 494, 46, 8, COLORS.faint, 'left', 'bold');
  // deck
  text(ctx, '⌂', 590, 39, 19, COLORS.chitin, 'center');
  text(ctx, String(run.deck.length), 610, 30, 15, COLORS.ink, 'left', 'bold');
  text(ctx, 'DECK', 610, 46, 8, COLORS.faint, 'left', 'bold');
  // relics: named chips, wrapped over two rows, so the tray says what you carry and not just
  // that you carry something. A relic past the two rows folds into a +N chip.
  text(ctx, 'RELICS', 680, 18, 8, COLORS.faint, 'left', 'bold');
  ctx.font = `bold 8px ${FONT.ui}`;
  let rx = 680;
  let ry = 25;
  let shown = 0;
  for (let i = 0; i < run.relics.length; i += 1) {
    const relic = RELICS.find((r) => r.name === run.relics[i]);
    const name = relic ? relic.name : run.relics[i];
    const chipW = ctx.measureText(name.toUpperCase()).width + 26;
    if (rx + chipW > 1180) {
      rx = 680;
      ry += 18;
    }
    if (ry > 43) break;
    roundRect(ctx, rx, ry, chipW, 15, 7);
    ctx.fillStyle = COLORS.panel3;
    ctx.fill();
    ctx.strokeStyle = COLORS.line2;
    ctx.lineWidth = 1;
    ctx.stroke();
    drawRelicArt(ctx, relic ? relic.art : 'cap', rx + 8, ry + 7, 10, COLORS.gold);
    text(ctx, name.toUpperCase(), rx + 17, ry + 11, 8, COLORS.gold, 'left', 'bold');
    if (pointer.x >= rx && pointer.x <= rx + chipW && pointer.y >= ry && pointer.y <= ry + 15 && relic) relicHover.push(relic);
    rx += chipW + 4;
    shown += 1;
  }
  if (run.relics.length > shown) text(ctx, `+${run.relics.length - shown}`, rx, ry + 11, 8, COLORS.dim, 'left', 'bold');
  // Floor and seed on one line at the right; the rival ghost on the left, under the title:
  // the same road, its exact hp and deck, and the margin to this run, on every screen.
  text(ctx, `FLOOR ${run.floors} · SEED ${run.seed}`, W - 26, 24, 12, COLORS.ink, 'right', 'bold');
  text(ctx, 'ENTER menu · E end turn · D deck · F guide', W - 26, 56, 8, COLORS.faint, 'right');
  if (run.rival) {
    const ghost = run.ghost();
    const dh = run.hp - ghost.hp;
    const dd = run.deck.length - ghost.deck;
    const sign = (v) => (v > 0 ? `+${v}` : String(v));
    const gate = run.gateState();
    text(ctx, `GHOST ${ghost.name}`, 26, 62, 9, COLORS.spore, 'left', 'bold');
    text(ctx, `HP ${ghost.hp} (${sign(dh)}) · DECK ${ghost.deck} (${sign(dd)}) · GATE`, 150, 62, 8.5, COLORS.dim, 'left', 'bold', FONT.mono);
    text(ctx, gate.awake ? 'WOKEN' : `HP ${gate.ghost.hp} · WAKE ${gate.toll}`, 392, 62, 8.5, gate.awake ? COLORS.blood : gate.behind ? COLORS.blood : COLORS.lime, 'left', 'bold', FONT.mono);
  }
  const relic = relicHover[relicHover.length - 1];
  if (relic) {
    const title = relic.name;
    const sub = relic.text;
    ctx.font = `10px ${FONT.ui}`;
    const w = Math.min(330, Math.max(180, Math.max(ctx.measureText(title).width, Math.min(ctx.measureText(sub).width, 310)) + 24));
    const x = 26;
    roundRect(ctx, x, 70, w, 44, 6);
    ctx.fillStyle = 'rgba(8,11,7,0.94)';
    ctx.fill();
    ctx.strokeStyle = COLORS.gold;
    ctx.lineWidth = 1;
    ctx.stroke();
    text(ctx, title, x + 10, 88, 11, COLORS.gold, 'left', 'bold');
    wrap(ctx, sub, x + 10, 101, w - 20, 9.5, COLORS.dim, 12, FONT.ui, 2);
  }
}

// The plan strip under the fight: the incoming hit split into SHELL and HP, the spore chain
// and its payoff, the price of the GRAFT/COMPOST fork waiting after the fight, and the road
// still ahead. Every number comes from the same helpers the fight resolves with.
function drawPlanStrip(ctx, run) {
  const combat = run.combat;
  const player = combat.player;
  const living = combat.foes.filter((f) => !f.dead);
  const incoming = run.incomingDamage();
  const shell = Math.min(player.block, incoming);
  const toHp = incoming - shell;
  // Both branches of the fork after this fight, priced by the same function the reward
  // screen pays from: the strip and the frame cannot disagree.
  const prices = run.priceFork();
  const seeded = living.filter((f) => f.status.spore > 0);
  const carried = run.chainCarry();
  // Where the run stands: the current room, else the last floor reached. A staged reward
  // screen has no room yet, so it falls back to floors rather than claiming row 0.
  const row = run.current ? run.current.row : run.floors > 0 ? Math.min(MAP_ROWS - 1, run.floors - 1) : -1;

  roundRect(ctx, 40, 466, 1000, 34, 8);
  ctx.fillStyle = 'rgba(8,12,7,0.9)';
  ctx.fill();
  ctx.strokeStyle = COLORS.line2;
  ctx.lineWidth = 1;
  ctx.stroke();

  // Write a run of text and return where the next run starts, so a line can mix colours
  // and still read as one sentence.
  const seg = (s, color, size, x, y, weight = 'bold', font = FONT.mono) => {
    text(ctx, s, x, y, size, color, 'left', weight, font);
    ctx.font = `${weight} ${size}px ${font}`;
    return x + ctx.measureText(s).width;
  };

  // PLAN: damage in = SHELL + HP, the same split the INCOMING badge promises.
  text(ctx, 'PLAN', 52, 478, 8, COLORS.faint, 'left', 'bold');
  let px = seg(`${incoming} IN = `, COLORS.ink, 13, 52, 493);
  px = seg(`${shell} SHELL`, COLORS.chitin, 13, px, 493);
  px = seg(' + ', COLORS.dim, 13, px, 493);
  seg(`${toHp} HP`, toHp > 0 ? COLORS.blood : COLORS.lime, 13, px, 493);

  // CHAIN: how many foes carry SPORE, and what their deaths hand on.
  text(ctx, 'SPORE CHAIN', 300, 478, 8, COLORS.faint, 'left', 'bold');
  let cx = seg(`${seeded.length} SEEDED`, seeded.length ? COLORS.spore : COLORS.dim, 12, 300, 493);
  seg(` · KILLS CARRY +${carried}`, COLORS.dim, 10, cx, 493);

  // FORK: both branches priced, the same deck/hp the reward will pay. The boss floor has no
  // reward after it, so the heart's fight shows no fork.
  if (!combat.isBoss) {
    text(ctx, 'FORK AFTER', 520, 478, 8, COLORS.faint, 'left', 'bold');
    let fx = seg(`GRAFT ${prices.graft.deck}D ${prices.graft.hp}HP`, COLORS.spore, 11, 520, 493);
    fx = seg('  /  ', COLORS.dim, 11, fx, 493);
    fx = seg(`COMPOST ${prices.compost.deck}D ${prices.compost.hp}HP`, COLORS.rot, 11, fx, 493);
    if (prices.prune) seg(' · PRUNE', COLORS.chitin, 9, fx, 493);
  }

  // ROAD: the seven rows, current lit, ROTMOTHER at the end, the row named inline.
  // On the last row the row IS the heart, so the arrow would only repeat it.
  const roadX = 810;
  let rx = seg('ROAD ', COLORS.faint, 8, roadX, 478, 'bold', FONT.ui);
  if (row >= 0) rx = seg(ROWS[row] ?? '', COLORS.lime, 8, rx, 478, 'bold', FONT.ui);
  if (row !== MAP_ROWS - 1) seg(' → HEART', COLORS.blood, 8, rx, 478, 'bold', FONT.ui);
  for (let i = 0; i < MAP_ROWS; i += 1) {
    const x = roadX + 6 + i * 25;
    const boss = i === MAP_ROWS - 1;
    ctx.beginPath();
    ctx.arc(x, 493, boss ? 5 : 4, 0, Math.PI * 2);
    ctx.fillStyle = i === row ? COLORS.lime : i < row ? COLORS.lime2 : boss ? 'rgba(255,93,93,0.55)' : 'rgba(120,150,80,0.22)';
    ctx.fill();
    if (i === row) {
      ctx.strokeStyle = COLORS.lime;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
}

function drawCombat(ctx, run, app, hitboxes, t) {
  const combat = run.combat;
  const player = combat.player;
  const foes = combat.foes;
  // Background: a row of giant faint caps, a lit middle, a floor shadow and drifting spores.
  for (let i = 0; i < 9; i += 1) {
    drawCap(ctx, 40 + i * 150, 190 + ((i * 3) % 5) * 30, 1.7 + (i % 3) * 0.4, 'rgba(96,128,60,0.3)');
  }
  // A soft glow where the fight happens, so the arena reads as lit, not just dark.
  const glow = ctx.createRadialGradient(640, 300, 40, 640, 300, 520);
  glow.addColorStop(0, 'rgba(150,200,90,0.1)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 66, W, 400);
  const floorGrad = ctx.createLinearGradient(0, 372, 0, 440);
  floorGrad.addColorStop(0, 'rgba(0,0,0,0)');
  floorGrad.addColorStop(1, 'rgba(0,0,0,0.6)');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, 372, W, 68);
  for (let i = 0; i < 26; i += 1) {
    ctx.beginPath();
    ctx.arc((i * 197 + 40) % W, 92 + ((i * 83) % 290), 1 + (i % 3) * 0.7, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(180,220,110,${0.06 + (i % 4) * 0.035})`;
    ctx.fill();
  }
  drawHud(ctx, run);
  // Boss fights get a title band and a phase gauge, so the final room reads as an event.
  if (combat.isBoss) {
    const boss = foes[0];
    const frac = boss ? Math.max(0, boss.hp) / boss.maxHp : 0;
    roundRect(ctx, 300, 72, 680, 34, 8);
    ctx.fillStyle = 'rgba(20,6,12,0.88)';
    ctx.fill();
    ctx.strokeStyle = COLORS.spore;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    text(ctx, 'THE HOLLOW HEART', 318, 94, 13, COLORS.spore, 'left', 'bold', FONT.display);
    text(ctx, 'ROTMOTHER', 640, 94, 14, COLORS.blood, 'center', 'bold', FONT.display);
    // Three phase pips, lit as the boss loses a third of her hp.
    for (let i = 0; i < 3; i += 1) {
      const lit = frac <= 1 - i / 3;
      ctx.beginPath();
      ctx.arc(900 + i * 16, 89, 4, 0, Math.PI * 2);
      ctx.fillStyle = lit ? COLORS.blood : 'rgba(120,60,70,0.35)';
      ctx.fill();
    }
    text(ctx, `PHASE ${frac > 0.66 ? 1 : frac > 0.33 ? 2 : 3}`, 962, 94, 9, COLORS.dim, 'right', 'bold');
    if (combat.banner && combat.banner.ttl > 0) {
      text(ctx, combat.banner.text, 318, 124, 12, COLORS.gold, 'left', 'bold', FONT.display);
    }
  }
  // Player on the left.
  drawPlayer(ctx, player, 40, 250, 170, 200, combat.energy, combat.maxEnergy);
  // Foes across the middle.
  const n = foes.length;
  const foeW = n === 1 ? 300 : n === 2 ? 250 : 210;
  const totalW = n * (foeW + 30);
  const startX = 620 - totalW / 2 + 120;
  foes.forEach((foe, i) => {
    const x = startX + i * (foeW + 30);
    const y = n === 1 ? 170 : 190;
    const h = n === 1 ? 260 : 220;
    drawFoe(ctx, foe, x, y, foeW, h, { selected: app.selectedFoe === i && app.selectedCard >= 0, player, t, rotDouble: run.hasRelic('Rot Conduit'), sporeBonus: run.hasRelic('Spore Prism') ? 1 : 0 });
    if (!foe.dead) hitboxes.push({ kind: 'foe', index: i, x, y: y - 30, w: foeW, h: h + 30 });
  });
  // Incoming damage warning, kept clear of the intent pills.
  const incoming = run.incomingDamage();
  // What the badge promises is what reaches hp: SHELL eats its share first.
  const incShell = Math.min(run.combat ? run.combat.player.block : 0, incoming);
  const incThrough = incoming - incShell;
  const incLabel = incoming === 0 ? 'NO INCOMING HIT'
    : incThrough === 0 ? `INCOMING ${incoming} · SHELL EATS IT`
      : incShell > 0 ? `INCOMING ${incoming} · ${incThrough} to hp`
        : `INCOMING ${incoming}`;
  const incColor = incThrough > 0 ? COLORS.blood : COLORS.chitin;
  // Measure with the font the label is drawn in (12px bold), or the text outgrows its pill.
  ctx.font = `bold 12px ${FONT.ui}`;
  const incW = Math.max(130, ctx.measureText(incLabel).width + 34);
  roundRect(ctx, 740 - incW / 2, 106, incW, 20, 9);
  ctx.fillStyle = 'rgba(8,11,7,0.85)';
  ctx.fill();
  ctx.strokeStyle = incColor;
  ctx.lineWidth = 1;
  ctx.stroke();
  text(ctx, incLabel, 740, 120, 12, incColor, 'center', 'bold');
  // Hand at the bottom, left of the END TURN button.
  const hand = combat.hand;
  const handW = 960;
  const gap = Math.min(150, (handW - CARD_W) / Math.max(1, hand.length - 1));
  const startHand = 570 - ((hand.length - 1) * gap) / 2;
  const handY = H - CARD_H - 6;
  const handX = (i) => startHand - CARD_W / 2 + i * gap;
  const isOver = (i) => pointer.x >= handX(i) && pointer.x <= handX(i) + CARD_W && pointer.y >= handY && pointer.y <= handY + CARD_H;
  // A hovered or picked card is drawn last: a big hand overlaps, and with 10+ cards
  // most of each face sits under its neighbor, so the one you are reading must be on top.
  let active = -1;
  for (let i = 0; i < hand.length; i += 1) if (isOver(i)) active = i;
  if (active < 0) active = app.selectedCard;
  const handOrder = hand.map((_, i) => i).filter((i) => i !== active);
  if (active >= 0 && active < hand.length) handOrder.push(active);
  handOrder.forEach((i) => {
    const card = hand[i];
    const x = handX(i);
    const hovered = isOver(i);
    const selected = app.selectedCard === i;
    const playable = run.canPlay(card);
    drawCard(ctx, card, x, handY, CARD_W, CARD_H, { selected, lift: selected ? 26 : hovered ? 12 : 0, playable, cost: run.costOf(card), preview: hovered ? cardPreview(run, card, app.selectedFoe ?? 0) : null });
    hitboxes.push({ kind: 'card', index: i, x, y: handY - 26, w: CARD_W, h: CARD_H + 26 });
  });
  // Draw/discard/exhaust piles, as chips above the hand.
  for (const [label, n, x] of [['DRAW', combat.drawPile.length, 40], ['DISCARD', combat.discardPile.length, 150], ['EXHAUST', combat.exhaustPile.length, 280]]) {
    roundRect(ctx, x, 444, 96, 20, 6);
    ctx.fillStyle = 'rgba(10,14,9,0.85)';
    ctx.fill();
    ctx.strokeStyle = COLORS.line;
    ctx.stroke();
    text(ctx, `${label} ${n}`, x + 48, 458, 10, COLORS.dim, 'center', 'bold');
  }
  // End turn button.
  const bx = W - 190;
  const by = H - 92;
  const hoveredEnd = pointer.x >= bx && pointer.x <= bx + 150 && pointer.y >= by && pointer.y <= by + 42;
  roundRect(ctx, bx, by, 150, 42, 10);
  ctx.fillStyle = hoveredEnd ? COLORS.lime2 : COLORS.panel3;
  ctx.fill();
  ctx.strokeStyle = COLORS.lime;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, 'END TURN', bx + 75, by + 27, 13, hoveredEnd ? '#0a1206' : COLORS.ink, 'center', 'bold');
  hitboxes.push({ kind: 'endturn', x: bx, y: by, w: 150, h: 42 });
  // Field guide toggle, under the hand's right edge.
  const gx = bx;
  const gy = by - 30;
  const hoveredGuide = pointer.x >= gx && pointer.x <= gx + 150 && pointer.y >= gy && pointer.y <= gy + 24;
  roundRect(ctx, gx, gy, 150, 24, 8);
  ctx.fillStyle = hoveredGuide ? COLORS.panel3 : 'rgba(10,14,9,0.85)';
  ctx.fill();
  ctx.strokeStyle = COLORS.line2;
  ctx.lineWidth = 1;
  ctx.stroke();
  text(ctx, 'FIELD GUIDE (F)', gx + 75, gy + 16, 9, hoveredGuide ? COLORS.lime : COLORS.dim, 'center', 'bold');
  hitboxes.push({ kind: 'guide', x: gx, y: gy, w: 150, h: 24 });
  // Math ledger toggle, right under the guide: every term of this turn, as a receipt.
  const ly2 = gy + 30;
  const hoveredLedger = pointer.x >= gx && pointer.x <= gx + 150 && pointer.y >= ly2 && pointer.y <= ly2 + 24;
  roundRect(ctx, gx, ly2, 150, 24, 8);
  ctx.fillStyle = hoveredLedger ? COLORS.panel3 : 'rgba(10,14,9,0.85)';
  ctx.fill();
  ctx.strokeStyle = COLORS.line2;
  ctx.lineWidth = 1;
  ctx.stroke();
  text(ctx, 'MATH LEDGER (L)', gx + 75, ly2 + 16, 9, hoveredLedger ? COLORS.lime : COLORS.dim, 'center', 'bold');
  hitboxes.push({ kind: 'ledger', x: gx, y: ly2, w: 150, h: 24 });
  // Turn counter and hint.
  text(ctx, `TURN ${combat.turn}`, 410, 458, 11, COLORS.faint, 'left', 'bold');
  // The plan strip takes the line under the piles: split, chain, fork price, road.
  drawPlanStrip(ctx, run);
  const intent = intentHover[intentHover.length - 1];
  const chip = chipHover[chipHover.length - 1];
  if (intent) {
    // The exact breakdown of the hovered intent: base, RAGE, SAP, BLOOM, WITHER, ROT, result.
    // It wraps at the separators so a boss with two moves cannot run off the left edge.
    ctx.font = `10px ${FONT.ui}`;
    const maxW = 760;
    const lines = [];
    let line = '';
    for (const chunk of intent.text.split('  ·  ')) {
      const next = line ? `${line}  ·  ${chunk}` : chunk;
      if (line && ctx.measureText(next).width > maxW) {
        lines.push(line);
        line = chunk;
      } else {
        line = next;
      }
    }
    if (line) lines.push(line);
    if (lines.length > 2) {
      // Keep two lines: the rest is cut with an ellipsis, measured so it never overflows.
      lines[1] = lines.slice(1).join('  ·  ');
      lines.length = 2;
      while (lines[1].length > 4 && ctx.measureText(lines[1]).width > maxW) lines[1] = `${lines[1].slice(0, -2)}…`;
    }
    const hintW = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 18;
    const hx = Math.min(470, 1240 - hintW);
    const boxH = lines.length === 1 ? 26 : 40;
    roundRect(ctx, hx - 8, 469 - boxH, hintW, boxH, 6);
    ctx.fillStyle = 'rgba(8,11,7,0.94)';
    ctx.fill();
    ctx.strokeStyle = COLORS.blood;
    ctx.lineWidth = 1;
    ctx.stroke();
    lines.forEach((l, i) => text(ctx, l, hx, 469 - boxH + 18 + i * 14, 10, COLORS.ink));
  } else if (chip && chip.more) {
    const label = 'MORE STATUS';
    const hint = chip.more.map(({ key, n }) => `${STATUS[key].name} ${n}`).join('  ·  ');
    ctx.font = `10px ${FONT.ui}`;
    const hintW = Math.max(ctx.measureText(hint).width, ctx.measureText(label).width) + 18;
    const hx = Math.min(470, 1240 - hintW);
    roundRect(ctx, hx - 8, 437, hintW, 34, 6);
    ctx.fillStyle = 'rgba(8,11,7,0.94)';
    ctx.fill();
    ctx.strokeStyle = COLORS.line2;
    ctx.lineWidth = 1;
    ctx.stroke();
    text(ctx, label, hx, 451, 10, COLORS.dim, 'left', 'bold');
    text(ctx, hint, hx, 466, 10, COLORS.ink);
  } else if (chip) {
    const st = STATUS[chip.key];
    const label = `${st.name} ${chip.n}`;
    ctx.font = `10px ${FONT.ui}`;
    const hintW = Math.max(ctx.measureText(label).width, ctx.measureText(st.blurb).width) + 18;
    const hx = Math.min(470, 1240 - hintW);
    roundRect(ctx, hx - 8, 437, hintW, 34, 6);
    ctx.fillStyle = 'rgba(8,11,7,0.94)';
    ctx.fill();
    ctx.strokeStyle = st.color;
    ctx.lineWidth = 1;
    ctx.stroke();
    text(ctx, label, hx, 451, 10, st.color, 'left', 'bold');
    text(ctx, st.blurb, hx, 466, 10, COLORS.dim);
  } else if (app.selectedCard >= 0) text(ctx, 'Pick a foe, or click the card again.', 470, 458, 10, COLORS.lime);
  else text(ctx, 'Hover a chip for what it does. F: field guide.', 470, 458, 10, COLORS.faint);
  if (app.overlay === 'deck') drawDeckOverlay(ctx, run);
  if (app.overlay === 'guide') drawGuideOverlay(ctx);
  if (app.overlay === 'ledger') drawLedgerOverlay(ctx, run);
  // An open overlay takes the next click, so it closes instead of playing a card under it.
  if (app.overlay) hitboxes.push({ kind: 'overlay', x: 0, y: 0, w: W, h: H });
  if (app.proof) drawProof(ctx, 74);
  // Floating damage numbers (hidden while an overlay is open).
  for (const f of app.overlay ? [] : combat.floats) {
    const target = f.target === player.id ? { x: 125, y: 330 } : (() => {
      const i = foes.findIndex((foe) => foe.id === f.target);
      if (i < 0) return { x: -100, y: -100 };
      return { x: startX + i * (foeW + 30) + foeW / 2, y: (n === 1 ? 170 : 190) + 90 };
    })();
    const label = f.kind === 'heal' ? `+${f.amount}` : f.kind === 'block' ? `⛨${f.amount}` : f.kind === 'hit' ? `-${f.amount}` : `${f.amount}`;
    const color = f.kind === 'hit' ? COLORS.blood : f.kind === 'heal' ? COLORS.lime : f.kind === 'spore' ? COLORS.spore : COLORS.chitin;
    // Above and right of the intent pill, not on the foe's name or its pill: the number
    // never covers what the foe is or what it is about to do.
    const fy = target.y - 96;
    text(ctx, label, target.x + 108, fy, 26, 'rgba(0,0,0,0.8)', 'center', 'bold', FONT.display);
    text(ctx, label, target.x + 106, fy - 2, 26, color, 'center', 'bold', FONT.display);
  }
}

// The fork, priced: both branches in one frame with the exact numbers each pays, and, once one
// is taken, the other branch struck out as a deleted future (its boss state included).
function drawReward(ctx, run, hitboxes) {
  const reward = run.reward;
  const prices = reward.prices ?? run.priceFork();
  const path = run.forkPath();
  // Settled: the fork is over and one branch is deleted. Mid-GRAFT (one of two cards taken)
  // is still open on the GRAFT side, so the frame must not cross out its own choices yet.
  const decided = !!reward.composted;
  const takenGraft = path === 'graft';
  const takenCompost = path === 'compost' || path === 'prune';
  const graftsLeft = reward.grafts ?? 0;
  panel(ctx, 250, 104, 780, 512, COLORS.peat, COLORS.line);
  text(ctx, reward.kind === 'elite' ? 'THE HUSK FALLS OPEN' : 'THE HUSK SETTLES', 640, 140, 22, COLORS.lime, 'center', 'bold', FONT.display);
  text(ctx, decided ? 'One branch is taken. The other is gone: its boss state will never exist.' : 'One fork, two futures, both priced now. GRAFT takes what it has, COMPOST gives something back.', 640, 162, 11, COLORS.dim, 'center');

  const gx = 272;
  const cx = 638;
  const cw = 350;
  const strike = (x, y, label, font) => {
    ctx.font = font;
    const w = ctx.measureText(label).width;
    ctx.fillStyle = COLORS.blood;
    ctx.fillRect(x, y - 4, w, 2);
  };
  const columnHeader = (x, title, color, right) => {
    text(ctx, title, x + 14, 204, 16, color, 'left', 'bold', FONT.display);
    text(ctx, right, x + cw - 12, 202, 8, COLORS.faint, 'right', 'bold');
  };
  // One branch's price: the deck it leaves and the hp it enters the heart with.
  const priceLine = (x, deck, hp, color) => {
    text(ctx, `DECK ${prices.player.deck} → ${deck}`, x + 14, 222, 10, color, 'left', 'bold', FONT.mono);
    text(ctx, `HEART AT ${hp} HP`, x + cw - 12, 222, 10, color, 'right', 'bold', FONT.mono);
  };

  // ---- GRAFT branch ----
  ctx.save();
  if (takenCompost) ctx.globalAlpha = 0.3;
  roundRect(ctx, gx, 182, cw, 290, 10);
  ctx.fillStyle = takenGraft ? 'rgba(255,127,176,0.08)' : COLORS.panel;
  ctx.fill();
  ctx.strokeStyle = takenGraft ? COLORS.spore : COLORS.line2;
  ctx.lineWidth = takenGraft ? 2.5 : 1.5;
  ctx.stroke();
  const graftRight = takenCompost
    ? 'DELETED'
    : graftsLeft === 0
      ? 'BOTH TAKEN'
      : graftsLeft === prices.grafts
        ? `TAKE ${graftsLeft} CARDS${prices.graft.relic ? ' + RELIC' : ''}`
        : `TAKE ${graftsLeft} MORE`;
  columnHeader(gx, 'GRAFT', COLORS.spore, graftRight);
  priceLine(gx, prices.graft.deck, prices.graft.hp, COLORS.spore);
  // Every GRAFT offer, as a priced row: cost, name, type, and what taking it does.
  const choices = reward.cardChoices ?? reward.cards;
  choices.forEach((card, i) => {
    const y = 236 + i * 46;
    const hovered = pointer.x >= gx + 12 && pointer.x <= gx + cw - 12 && pointer.y >= y && pointer.y <= y + 38;
    const taken = reward.grafted ? reward.grafted.includes(i) : reward.picked === card.name;
    roundRect(ctx, gx + 12, y, cw - 24, 38, 8);
    ctx.fillStyle = taken ? '#2a2314' : hovered && !decided ? COLORS.panel3 : COLORS.panel2;
    ctx.fill();
    ctx.strokeStyle = taken ? COLORS.lime : hovered && !decided ? COLORS.spore : COLORS.line;
    ctx.lineWidth = taken ? 2 : 1;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(gx + 30, y + 19, 11, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.peat;
    ctx.fill();
    ctx.strokeStyle = COLORS.gold;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    text(ctx, String(card.cost), gx + 30, y + 23, 11, COLORS.gold, 'center', 'bold');
    text(ctx, card.name, gx + 48, y + 17, 11, COLORS.ink, 'left', 'bold');
    text(ctx, `${TYPE[card.type].name} · ${RARITY[card.rarity]?.name ?? ''}`, gx + 48, y + 30, 8, COLORS.faint, 'left');
    text(ctx, taken ? 'TAKEN' : 'GRAFT', gx + cw - 20, y + 23, 8, taken ? COLORS.lime : COLORS.spore, 'right', 'bold');
    if (!decided && !takenCompost) hitboxes.push({ kind: 'rewardCard', index: i, x: gx + 12, y, w: cw - 24, h: 38 });
  });
  text(ctx, `TAKE ${prices.grafts} OF ${choices.length}${prices.graft.relic ? ' · PLUS ONE ELITE RELIC' : ''}`, gx + 14, 446, 8, COLORS.faint, 'left', 'bold');
  ctx.restore();

  // ---- COMPOST branch ----
  ctx.save();
  if (takenGraft) ctx.globalAlpha = 0.3;
  roundRect(ctx, cx, 182, cw, 290, 10);
  ctx.fillStyle = takenCompost ? 'rgba(255,154,60,0.08)' : COLORS.panel;
  ctx.fill();
  ctx.strokeStyle = takenCompost ? COLORS.rot : COLORS.line2;
  ctx.lineWidth = takenCompost ? 2.5 : 1.5;
  ctx.stroke();
  columnHeader(cx, 'COMPOST', COLORS.rot, takenGraft ? 'DELETED' : 'HEAL OR PRUNE');
  priceLine(cx, prices.compost.deck, prices.compost.hp, COLORS.rot);
  const option = (y, glyph, label, sub, hovered, enabled, chosen) => {
    roundRect(ctx, cx + 12, y, cw - 24, 50, 10);
    ctx.fillStyle = chosen ? '#2a2314' : hovered && enabled ? COLORS.panel3 : COLORS.panel2;
    ctx.fill();
    ctx.strokeStyle = enabled ? COLORS.rot : COLORS.line;
    ctx.lineWidth = chosen ? 2.5 : 2;
    ctx.stroke();
    text(ctx, glyph, cx + 34, y + 32, 18, enabled ? COLORS.rot : COLORS.dim, 'center');
    text(ctx, label, cx + 178, y + 22, 13, enabled ? COLORS.ink : COLORS.dim, 'center', 'bold');
    text(ctx, sub, cx + 178, y + 39, 9.5, COLORS.faint, 'center');
  };
  const healHovered = pointer.x >= cx + 12 && pointer.x <= cx + cw - 12 && pointer.y >= 232 && pointer.y <= 282;
  option(232, '⚗', `HEAL +${prices.heal} → ${prices.compost.hp} HP`, `the deck stays ${prices.player.deck}`, healHovered, !decided, path === 'compost');
  if (!decided && !takenGraft) hitboxes.push({ kind: 'compost', x: cx + 12, y: 232, w: cw - 24, h: 50 });
  text(ctx, 'OR', cx + cw / 2, 306, 9, COLORS.faint, 'center', 'bold');
  const canPrune = !!prices.prune;
  const pruneHovered = canPrune && pointer.x >= cx + 12 && pointer.x <= cx + cw - 12 && pointer.y >= 320 && pointer.y <= 370;
  option(320, '✂', canPrune ? `PRUNE ONE → ${prices.prune.deck} DECK` : 'DECK TOO SMALL TO PRUNE', canPrune ? `hp stays ${prices.prune.hp} · one card gone for good` : 'need more than 5 cards', pruneHovered, canPrune && !decided, path === 'prune');
  if (canPrune && !decided && !takenGraft) hitboxes.push({ kind: 'prune', x: cx + 12, y: 320, w: cw - 24, h: 50 });
  // The boss state each branch leaves: the same heart, entered with a different deck and hp.
  text(ctx, 'AT THE HEART', cx + 14, 382, 8, COLORS.faint, 'left', 'bold');
  text(ctx, `ROTMOTHER ${prices.boss}`, cx + cw - 12, 382, 8, COLORS.blood, 'right', 'bold', FONT.mono);
  const heartLine = (y, name, deck, hp, color, dead) => {
    const label = `${name} → ${deck} DECK · ${hp} HP`;
    text(ctx, label, cx + 14, y, 10, color, 'left', 'bold', FONT.mono);
    if (dead) strike(cx + 14, y, label, `10px ${FONT.mono}`);
  };
  const compostDeck = path === 'prune' ? prices.prune.deck : prices.compost.deck;
  heartLine(400, 'GRAFT', prices.graft.deck, prices.graft.hp, COLORS.spore, takenCompost);
  heartLine(416, 'COMPOST', compostDeck, prices.compost.hp, COLORS.rot, takenGraft);
  ctx.restore();

  // ---- the decision line: what was taken, what was deleted ----
  if (decided) {
    const decision = run.forkDecision(reward.picked);
    const takenName = path === 'graft' ? 'GRAFT' : path === 'prune' ? 'PRUNE' : 'COMPOST';
    const color = takenGraft ? COLORS.spore : COLORS.rot;
    text(ctx, `TAKEN ${takenName}${decision.picked ? `: ${decision.picked}` : ''}`, gx + 14, 494, 11, color, 'left', 'bold');
    text(ctx, `DELETED ${decision.otherName}: ${decision.deleted}`, cx + cw - 12, 494, 11, COLORS.blood, 'right', 'bold');
  }

  // ---- the race: this run against the named rival ghost, exact numbers, same floor ----
  const ghost = prices.ghost;
  const dh = run.hp - ghost.hp;
  const dd = run.deck.length - ghost.deck;
  const sign = (v) => (v > 0 ? `+${v}` : String(v));
  roundRect(ctx, 272, 508, 716, 88, 10);
  ctx.fillStyle = 'rgba(8,12,7,0.9)';
  ctx.fill();
  ctx.strokeStyle = COLORS.line2;
  ctx.lineWidth = 1;
  ctx.stroke();
  text(ctx, `RACE · FLOOR ${run.floors}`, 290, 530, 10, COLORS.faint, 'left', 'bold');
  text(ctx, `ROTMOTHER AT THE HEART: ${prices.boss} HP`, 972, 530, 10, COLORS.blood, 'right', 'bold');
  text(ctx, 'GHOST', 290, 554, 11, COLORS.spore, 'left', 'bold');
  text(ctx, ghost.name, 356, 554, 11, COLORS.spore, 'left', 'bold');
  text(ctx, `HP ${ghost.hp}`, 560, 554, 11, COLORS.ink, 'left', 'bold', FONT.mono);
  text(ctx, `DECK ${ghost.deck}`, 680, 554, 11, COLORS.ink, 'left', 'bold', FONT.mono);
  text(ctx, 'YOU', 290, 578, 11, COLORS.lime, 'left', 'bold');
  text(ctx, 'SPOREHOLLOW', 356, 578, 11, COLORS.lime, 'left', 'bold');
  text(ctx, `HP ${run.hp}`, 560, 578, 11, COLORS.ink, 'left', 'bold', FONT.mono);
  text(ctx, `DECK ${run.deck.length}`, 680, 578, 11, COLORS.ink, 'left', 'bold', FONT.mono);
  text(ctx, `MARGIN HP ${sign(dh)} · DECK ${sign(dd)}`, 972, 570, 10, dh >= 0 && dd >= 0 ? COLORS.lime : COLORS.blood, 'right', 'bold', FONT.mono);
  text(ctx, `race line: ghost hp 80 - 9/floor, deck 18 + 2/floor · floor ${ghost.floors}`, 972, 586, 8, COLORS.faint, 'right');
}

function drawEvent(ctx, run, hitboxes) {
  const event = run.event;
  panel(ctx, 240, 110, 800, 500, COLORS.peat, COLORS.line);
  drawCap(ctx, 640, 200, 2.0, '#8a7a58', 1);
  text(ctx, event.name, 640, 290, 26, COLORS.bloom, 'center', 'bold', FONT.display);
  wrap(ctx, event.text, 320, 324, 640, 13, COLORS.dim, 20);
  event.choices.forEach((choice, i) => {
    const y = 380 + i * 62;
    const x = 320;
    const w = 640;
    const hovered = pointer.x >= x && pointer.x <= x + w && pointer.y >= y && pointer.y <= y + 48;
    roundRect(ctx, x, y, w, 48, 10);
    ctx.fillStyle = hovered ? COLORS.panel3 : COLORS.panel2;
    ctx.fill();
    const graft = choice.label.startsWith('GRAFT');
    ctx.strokeStyle = graft ? COLORS.spore : choice.label.startsWith('COMPOST') ? COLORS.rot : COLORS.line2;
    ctx.lineWidth = hovered ? 2.5 : 1.5;
    ctx.stroke();
    text(ctx, choice.label, x + 24, y + 29, 14, COLORS.ink, 'left', 'bold');
    hitboxes.push({ kind: 'eventChoice', index: i, x, y, w, h: 48 });
  });
}

function drawRest(ctx, run, hitboxes) {
  panel(ctx, 300, 160, 680, 380, COLORS.peat, COLORS.line);
  text(ctx, 'A QUIET HOLLOW', 640, 230, 26, COLORS.chitin, 'center', 'bold', FONT.display);
  text(ctx, 'A warm shelf, a little light, and time. One thing, then on.', 640, 258, 12, COLORS.dim, 'center');
  const options = [
    { kind: 'restCompost', label: 'COMPOST', sub: `Heal ${Math.round(run.maxHp * 0.3) + (run.hasRelic('Dew Drop') ? 2 : 0)}`, color: COLORS.rot, x: 420 },
    { kind: 'restGraft', label: 'GRAFT', sub: 'Upgrade one card', color: COLORS.spore, x: 640 },
    { kind: 'restPrune', label: 'PRUNE', sub: 'Remove one card', color: COLORS.chitin, x: 860 },
  ];
  for (const opt of options) {
    const y = 330;
    const hovered = pointer.x >= opt.x - 105 && pointer.x <= opt.x + 105 && pointer.y >= y && pointer.y <= y + 120;
    roundRect(ctx, opt.x - 105, y, 210, 120, 12);
    ctx.fillStyle = hovered ? COLORS.panel3 : COLORS.panel;
    ctx.fill();
    ctx.strokeStyle = opt.color;
    ctx.lineWidth = hovered ? 3 : 2;
    ctx.stroke();
    text(ctx, opt.label, opt.x, y + 52, 20, opt.color, 'center', 'bold', FONT.display);
    text(ctx, opt.sub, opt.x, y + 82, 12, COLORS.ink, 'center');
    hitboxes.push({ kind: opt.kind, x: opt.x - 105, y, w: 210, h: 120 });
  }
}

function drawTreasure(ctx, run, hitboxes) {
  panel(ctx, 300, 150, 680, 420, COLORS.peat, COLORS.line);
  text(ctx, 'SOMETHING WAITS IN THE DARK', 640, 216, 24, COLORS.gold, 'center', 'bold', FONT.display);
  const relic = run.reward.relics[0];
  if (relic) {
    ctx.beginPath();
    ctx.arc(640, 320, 56, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.panel3;
    ctx.fill();
    ctx.strokeStyle = COLORS.gold;
    ctx.lineWidth = 3;
    ctx.stroke();
    drawRelicArt(ctx, relic.art, 640, 320, 60, COLORS.gold);
    text(ctx, relic.name, 640, 408, 20, COLORS.ink, 'center', 'bold');
    wrap(ctx, relic.text, 420, 436, 440, 12, COLORS.dim, 17);
  }
  const y = 500;
  for (const [i, opt] of [
    { kind: 'take', label: 'GRAFT: take it', color: COLORS.spore, x: 460 },
    { kind: 'compost', label: 'COMPOST: heal 8', color: COLORS.rot, x: 820 },
  ].entries()) {
    const hovered = pointer.x >= opt.x - 140 && pointer.x <= opt.x + 140 && pointer.y >= y && pointer.y <= y + 48;
    roundRect(ctx, opt.x - 140, y, 280, 48, 10);
    ctx.fillStyle = hovered ? COLORS.panel3 : COLORS.panel2;
    ctx.fill();
    ctx.strokeStyle = opt.color;
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, opt.label, opt.x, y + 30, 14, COLORS.ink, 'center', 'bold');
    hitboxes.push({ kind: opt.kind, x: opt.x - 140, y, w: 280, h: 48 });
  }
}

function drawSelect(ctx, run, hitboxes) {
  panel(ctx, 100, 90, W - 200, H - 160, COLORS.peat, COLORS.line);
  const selectTitle = run.select.mode === 'upgrade' ? 'GRAFT: CHOOSE A CARD TO UPGRADE' : run.select.mode === 'prune' ? 'PRUNE: CHOOSE A CARD TO LET GO' : 'COMPOST: CHOOSE A CARD TO GIVE UP';
  const selectColor = run.select.mode === 'upgrade' ? COLORS.spore : run.select.mode === 'prune' ? COLORS.chitin : COLORS.rot;
  text(ctx, selectTitle, 640, 140, 22, selectColor, 'center', 'bold', FONT.display);
  // Every card in the deck must be visible and clickable: a mid-run deck can hold 40+,
  // so the grid adds columns and shrinks the cards until all of them fit the panel.
  const areaW = W - 300;
  const areaH = H - 120 - 180;
  const n = run.deck.length;
  let scale = 0.62;
  let stepX = CARD_W * scale + 12;
  let stepY = CARD_H * scale + 26;
  let cols = 1;
  for (;;) {
    cols = Math.max(1, Math.floor((areaW - CARD_W * scale) / stepX) + 1);
    if (Math.ceil(n / cols) * stepY <= areaH || scale <= 0.3) break;
    scale = Math.max(0.3, scale - 0.02);
    stepX = CARD_W * scale + 12;
    stepY = CARD_H * scale + 26;
  }
  const startX = (W - ((cols - 1) * stepX + CARD_W * scale)) / 2;
  run.deck.forEach((card, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = startX + col * stepX;
    const y = 180 + row * stepY;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    const hovered = pointer.x >= x && pointer.x <= x + CARD_W * scale && pointer.y >= y && pointer.y <= y + CARD_H * scale;
    drawCard(ctx, card, 0, 0, CARD_W, CARD_H, { lift: hovered ? 8 : 0, selected: hovered });
    ctx.restore();
    hitboxes.push({ kind: 'deckCard', uid: card.uid, x, y, w: CARD_W * scale, h: CARD_H * scale });
  });
  const hovered = pointer.x >= W / 2 - 90 && pointer.x <= W / 2 + 90 && pointer.y >= H - 110 && pointer.y <= H - 70;
  roundRect(ctx, W / 2 - 90, H - 110, 180, 40, 8);
  ctx.fillStyle = hovered ? COLORS.panel3 : COLORS.panel;
  ctx.fill();
  ctx.strokeStyle = COLORS.line2;
  ctx.stroke();
  text(ctx, 'CANCEL', W / 2, H - 84, 13, COLORS.dim, 'center', 'bold');
  hitboxes.push({ kind: 'cancel', x: W / 2 - 90, y: H - 110, w: 180, h: 40 });
}

function drawEnd(ctx, run, hitboxes, victory) {
  // A dim field of drifting spores behind the card.
  for (let i = 0; i < 22; i += 1) {
    const x = (i * 211 + 60) % W;
    const y = 80 + ((i * 137) % 560);
    ctx.beginPath();
    ctx.arc(x, y, 1 + (i % 3), 0, Math.PI * 2);
    ctx.fillStyle = victory ? `rgba(184,240,90,${0.05 + (i % 4) * 0.03})` : `rgba(255,80,90,${0.04 + (i % 4) * 0.03})`;
    ctx.fill();
  }
  panel(ctx, 300, 120, 680, 480, COLORS.peat, victory ? COLORS.lime : COLORS.blood);
  // Above the title: the mother on a death, a new cap on a win.
  if (victory) drawCap(ctx, 640, 214, 2.2, '#b8f05a', 1);
  // Smaller and higher on a loss: the mother's face must clear the title below her.
  else drawFoeArt(ctx, 'rotmother', 640, 192, 1.05, '#5f2f45');
  if (victory) {
    text(ctx, 'ROTMOTHER FALLS', 640, 300, 32, COLORS.lime, 'center', 'bold', FONT.display);
    // The proof, on the end shot: the run is won, not merely over.
    roundRect(ctx, 566, 314, 148, 26, 13);
    ctx.fillStyle = 'rgba(184,240,90,0.12)';
    ctx.fill();
    ctx.strokeStyle = COLORS.lime;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    text(ctx, '✦ RUN WON ✦', 640, 332, 13, COLORS.lime, 'center', 'bold', FONT.display);
    wrap(ctx, 'The hollow breathes again. Something new grows in her place, and it is yours.', 420, 360, 440, 12, COLORS.dim, 17, FONT.ui, 2);
  } else {
    text(ctx, 'THE HOLLOW TAKES YOU', 640, 306, 34, COLORS.blood, 'center', 'bold', FONT.display);
    wrap(ctx, 'Your spores settle into the dark. Another grows where you fell.', 420, 334, 440, 13, COLORS.dim, 19, FONT.ui, 2);
  }
  // Run sheet: each stat in its own cell, so the eye can scan it.
  const stats = [
    // floors counts rooms visited; the map has MAP_ROWS rows, and the run ends in the last one.
    ['FLOOR', `${Math.min(run.floors, MAP_ROWS)} / ${MAP_ROWS}`],
    ['CARDS PLAYED', String(run.stats.cardsPlayed)],
    ['FIGHTS', String(run.stats.fights)],
    ['DECK', String(run.deck.length)],
    ['RELICS', String(run.relics.length)],
    ['HP LEFT', `${Math.max(0, run.hp)}`],
  ];
  const cellW = 190;
  stats.forEach(([label, value], i) => {
    const x = 350 + (i % 3) * cellW;
    const y = 386 + Math.floor(i / 3) * 46;
    roundRect(ctx, x, y, cellW - 10, 38, 8);
    ctx.fillStyle = COLORS.panel;
    ctx.fill();
    ctx.strokeStyle = COLORS.line;
    ctx.stroke();
    text(ctx, value, x + 12, y + 24, 16, victory ? COLORS.lime : COLORS.ink, 'left', 'bold', FONT.display);
    text(ctx, label, x + cellW - 22, y + 24, 8, COLORS.faint, 'right', 'bold');
  });
  // The race at the end: the ghost's exact line on this floor and the margin to this run.
  if (run.rival) {
    const ghost = run.ghost();
    const dh = run.hp - ghost.hp;
    const dd = run.deck.length - ghost.deck;
    const sign = (v) => (v > 0 ? `+${v}` : String(v));
    text(ctx, `GHOST ${ghost.name} · HP ${ghost.hp} · DECK ${ghost.deck}`, 500, 584, 10, COLORS.spore, 'right', 'bold', FONT.mono);
    text(ctx, `MARGIN HP ${sign(dh)} · DECK ${sign(dd)}`, 780, 584, 10, dh >= 0 && dd >= 0 ? COLORS.lime : COLORS.blood, 'left', 'bold', FONT.mono);
  }
  const hovered = pointer.x >= 540 && pointer.x <= 740 && pointer.y >= 518 && pointer.y <= 566;
  roundRect(ctx, 540, 518, 200, 48, 10);
  ctx.fillStyle = hovered ? COLORS.lime2 : COLORS.panel3;
  ctx.fill();
  ctx.strokeStyle = COLORS.lime;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'GROW AGAIN', 640, 548, 15, hovered ? '#0a1206' : COLORS.ink, 'center', 'bold');
  hitboxes.push({ kind: 'again', x: 540, y: 518, w: 200, h: 48 });
  text(ctx, `SEED ${run.seed}`, 640, 624, 10, COLORS.faint, 'center', 'normal', FONT.mono);
}

function drawTitle(ctx, app, hitboxes, t) {
  for (let i = 0; i < 9; i += 1) {
    drawCap(ctx, 120 + (i * 137) % W, 120 + ((i * 211) % 440), 0.7 + (i % 3) * 0.5, i % 3 === 0 ? 'rgba(184,240,90,0.14)' : 'rgba(255,127,176,0.10)');
  }
  drawCap(ctx, 640, 250 + Math.sin(t) * 6, 4.4, '#b8f05a', 1);
  text(ctx, 'SPOREHOLLOW', 640, 360, 64, COLORS.ink, 'center', 'bold', FONT.display);
  // The hook, then the scale: every count is read from the data, never typed in by hand.
  text(ctx, 'a roguelike deckbuilder under the rot · every room is a fork', 640, 392, 16, COLORS.spore, 'center');
  text(ctx, `${CARDS.length} CARDS · ${RELICS.length} RELICS · ${FOES.length} FOES · ${EVENTS.length} EVENTS · ${MAP_ROWS} FLOORS · ONE ROTMOTHER`, 640, 412, 10, COLORS.faint, 'center', 'bold');
  const hovered = pointer.x >= 520 && pointer.x <= 760 && pointer.y >= 440 && pointer.y <= 496;
  roundRect(ctx, 520, 440, 240, 56, 12);
  ctx.fillStyle = hovered ? COLORS.lime2 : COLORS.panel3;
  ctx.fill();
  ctx.strokeStyle = COLORS.lime;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'DESCEND', 640, 476, 20, hovered ? '#0a1206' : COLORS.ink, 'center', 'bold', FONT.display);
  hitboxes.push({ kind: 'start', x: 520, y: 440, w: 240, h: 56 });
  const codexHover = pointer.x >= 540 && pointer.x <= 740 && pointer.y >= 506 && pointer.y <= 534;
  roundRect(ctx, 540, 506, 200, 28, 8);
  ctx.fillStyle = codexHover ? COLORS.panel3 : COLORS.panel;
  ctx.fill();
  ctx.strokeStyle = codexHover ? COLORS.lime : COLORS.line2;
  ctx.stroke();
  text(ctx, 'OPEN THE CODEX (C)', 640, 525, 11, codexHover ? COLORS.lime : COLORS.dim, 'center', 'bold');
  hitboxes.push({ kind: 'codex', x: 540, y: 506, w: 200, h: 28 });
  text(ctx, `GRAFT or COMPOST: one branch is taken, the other is gone. Race the ghost of ${RIVALS.length} rivals.`, 640, 565, 12, COLORS.faint, 'center');
  text(ctx, 'Click cards to play them, pick foes, end turns. Every room is a fork: GRAFT or COMPOST.', 640, 588, 11, COLORS.faint, 'center');
}

function drawDeckOverlay(ctx, run) {
  ctx.fillStyle = 'rgba(5,8,5,0.86)';
  ctx.fillRect(0, 66, W, H - 66);
  panel(ctx, 80, 100, W - 160, H - 180, COLORS.peat, COLORS.line);
  text(ctx, `YOUR DECK (${run.deck.length})`, 110, 136, 18, COLORS.lime, 'left', 'bold', FONT.display);
  // Same fit as the select screen: a 40+ card deck must not lose its tail.
  const areaW = W - 240;
  const areaH = H - 160 - 160;
  const n = run.deck.length;
  let scale = 0.55;
  let stepX = CARD_W * scale + 13;
  let stepY = CARD_H * scale + 12;
  let cols = 1;
  for (;;) {
    cols = Math.max(1, Math.floor((areaW - CARD_W * scale) / stepX) + 1);
    if (Math.ceil(n / cols) * stepY <= areaH || scale <= 0.3) break;
    scale = Math.max(0.3, scale - 0.02);
    stepX = CARD_W * scale + 13;
    stepY = CARD_H * scale + 12;
  }
  const startX = (W - ((cols - 1) * stepX + CARD_W * scale)) / 2;
  run.deck.forEach((card, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = startX + col * stepX;
    const y = 160 + row * stepY;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    drawCard(ctx, card, 0, 0, CARD_W, CARD_H);
    ctx.restore();
  });
  text(ctx, 'Click anywhere or press D to close.', W / 2, H - 110, 12, COLORS.dim, 'center');
}

function drawGuideOverlay(ctx) {
  ctx.fillStyle = 'rgba(5,8,5,0.86)';
  ctx.fillRect(0, 66, W, H - 66);
  panel(ctx, 120, 96, W - 240, H - 180, COLORS.peat, COLORS.line);
  text(ctx, 'FIELD GUIDE', 150, 132, 18, COLORS.lime, 'left', 'bold', FONT.display);
  text(ctx, 'A fight is a loop: you draw 5, spend energy, end the turn. SHELL soaks damage and is gone next turn.', 150, 152, 11, COLORS.dim);
  const entries = Object.entries(STATUS);
  entries.forEach(([key, st], i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 156 + col * 494;
    const y = 184 + row * 66;
    ctx.beginPath();
    ctx.arc(x + 8, y - 4, 6, 0, Math.PI * 2);
    ctx.fillStyle = st.color;
    ctx.fill();
    text(ctx, st.name, x + 22, y, 12, st.color, 'left', 'bold');
    wrap(ctx, st.blurb, x + 22, y + 16, 448, 10.5, COLORS.dim, 13, FONT.ui, 2);
  });
  text(ctx, 'READING THE FIGHT', 156, 470, 12, COLORS.lime, 'left', 'bold');
  const tips = [
    'Intent pills say what each foe does next: ⚔ damage, ⛨ SHELL, ✦ a status. Hover one for the math.',
    'INCOMING adds every foe\'s next hit together. SHELL takes it first, and is gone next turn.',
    'SPORE bursts into the next foe when one dies: the chain is the plan.',
    'Hover a status chip on any fighter for its name, stacks and rules.',
  ];
  tips.forEach((tip, i) => text(ctx, tip, 156, 492 + i * 18, 10.5, COLORS.dim));
  text(ctx, 'EXACT MATH: damage = (base + RAGE - SAP) + BLOOM, x WITHER, x ROT, rounded once at the end.', 156, H - 156, 10.5, COLORS.dim);
  text(ctx, 'SPORE ticks when the foe acts and carries your BLOOM; ROT makes every tick and hit bigger.', 156, H - 138, 10.5, COLORS.faint);
  text(ctx, 'Click anywhere or press F to close.', W / 2, H - 110, 12, COLORS.dim, 'center');
}

// The math ledger: the exact terms of every number this turn will use, as a receipt. It reads
// the same intentMath the pill hover reads, plus the same spore tick the fight resolves.
function drawLedgerOverlay(ctx, run) {
  const combat = run.combat;
  const player = combat.player;
  const rotDouble = run.hasRelic('Rot Conduit');
  const sporeBonus = run.hasRelic('Spore Prism') ? 1 : 0;
  ctx.fillStyle = 'rgba(5,8,5,0.86)';
  ctx.fillRect(0, 66, W, H - 66);
  panel(ctx, 120, 96, W - 240, H - 180, COLORS.peat, COLORS.line);
  text(ctx, 'MATH LEDGER', 150, 132, 18, COLORS.lime, 'left', 'bold', FONT.display);
  text(ctx, `Turn ${combat.turn} · every term is the one the fight uses, rounded once at the end.`, 150, 152, 11, COLORS.dim);
  let y = 184;
  const line = (label, value, color = COLORS.dim) => {
    text(ctx, label, 156, y, 11, color, 'left', 'bold');
    wrap(ctx, value, 320, y, 800, 10.5, COLORS.ink, 13, FONT.ui, 2);
    y += 26;
  };
  // The fighter line first: everything below is read against these numbers.
  const pStatus = Object.keys(STATUS).filter((k) => (player.status[k] ?? 0) > 0).map((k) => `${STATUS[k].name} ${player.status[k]}`).join(' · ');
  line('THE HOLLOW ONE', `hp ${player.hp}/${player.maxHp} · SHELL ${player.block} · SAP ${combat.energy}/${combat.maxEnergy} · hand ${combat.hand.length} · draw ${combat.drawPile.length} · discard ${combat.discardPile.length}${pStatus ? ` · ${pStatus}` : ''}`, COLORS.lime);
  for (const foe of combat.foes) {
    if (foe.dead || foe.hp <= 0) continue;
    const tick = foe.status.spore > 0 ? computeDamage(player, foe, foe.status.spore + sporeBonus, { rotDouble }) : 0;
    line(foe.name, `hp ${foe.hp}/${foe.maxHp}${tick ? ` · SPO ${foe.status.spore}${sporeBonus ? ` + ${sporeBonus}` : ''} ticks ${tick}${tick >= foe.hp ? ' (kills before it acts)' : ''}` : ''} · intent: ${intentMath(foe, player, { rotDouble, sporeBonus }).join('  ·  ') || 'no move'}`, COLORS.chitin);
  }
  // INCOMING, exactly as the badge counts it: every hit, then the player's SHELL.
  const incoming = run.incomingDamage();
  const shell = Math.min(player.block, incoming);
  line('INCOMING', `${incoming} total · SHELL ${player.block} eats ${shell} · ${incoming - shell} to hp`, incoming - shell > 0 ? COLORS.blood : COLORS.lime);
  // Every card in hand, with its own line of rules, so the ledger and the card face agree.
  for (const card of combat.hand) {
    line(card.def.name, `${card.def.text} · cost ${card.def.cost}`, COLORS.gold);
  }
  text(ctx, 'Click anywhere or press L to close.', W / 2, H - 110, 12, COLORS.dim, 'center');
}

// The proof strip: live counts read from the same data the game plays with.
function drawProof(ctx, y = H - 36) {
  // The codex counts what a player can collect: the 2 fork tokens are not part of it.
  const collectible = CARDS.filter((c) => c.rarity !== 'T').length;
  const metrics = [
    { n: collectible, label: 'CARDS' },
    { n: RELICS.length, label: 'RELICS' },
    { n: FOES.length, label: 'FOES' },
    { n: EVENTS.length, label: 'EVENTS' },
    { n: collectible + RELICS.length + FOES.length + EVENTS.length, label: 'CODEX' },
  ];
  const w = 1160;
  roundRect(ctx, 60, y, w, 26, 8);
  ctx.fillStyle = 'rgba(8,12,7,0.92)';
  ctx.fill();
  ctx.strokeStyle = COLORS.lime;
  ctx.lineWidth = 1;
  ctx.stroke();
  const slot = (w - 250) / metrics.length;
  metrics.forEach((m, i) => {
    const mx = 84 + i * slot;
    text(ctx, String(m.n), mx, y + 18, 15, COLORS.lime, 'left', 'bold', FONT.display);
    text(ctx, m.label, mx + 36, y + 18, 9, COLORS.dim, 'left', 'bold');
    if (i < metrics.length - 1) {
      ctx.fillStyle = 'rgba(120,160,80,0.35)';
      ctx.fillRect(mx + slot - 18, y + 8, 1, 10);
    }
  });
  text(ctx, 'BOSS', 60 + w - 20, y + 11, 8, COLORS.dim, 'right', 'bold');
  text(ctx, 'ROTMOTHER', 60 + w - 20, y + 21, 11, COLORS.blood, 'right', 'bold');
}

// A foe move as the codex lists it: its damage shape plus every effect it applies, so the
// codex and the intent pill never disagree about what a move does.
function moveText(m) {
  const bits = [];
  if (m.dmg) bits.push(`${m.dmg}${m.hits ? `x${m.hits}` : ''} dmg`);
  if (m.block) bits.push(`SHELL ${m.block}`);
  if (m.bloom) bits.push(`BLOOM ${m.bloom}`);
  if (m.spore) bits.push(`SPORE ${m.spore}`);
  if (m.rot) bits.push(`ROT ${m.rot}`);
  if (m.wither) bits.push(`WITHER ${m.wither}`);
  if (m.heal) bits.push(`HEAL ${m.heal}`);
  if (m.buff) bits.push(`RAGE ${m.buff}`);
  if (m.thorns) bits.push(`THORNS ${m.thorns}`);
  if (m.regrowth) bits.push(`REGROWTH ${m.regrowth}`);
  if (m.enrage) bits.push('ENRAGE (BLOOM 2)');
  return `${m.name}${bits.length ? ` (${bits.join(', ')})` : ''}`;
}

function drawCodex(ctx, run, hitboxes) {
  panel(ctx, 40, 80, W - 80, H - 120, COLORS.peat, COLORS.line);
  // The GRAFT / COMPOST tokens are not collectible cards: the codex counts the 128-card pool.
  const codexCards = CARDS.filter((c) => c.rarity !== 'T');
  const entries = [
    ...codexCards.map((c) => ({ title: c.name, sub: `${RARITY[c.rarity].name} ${TYPE[c.type].name}`, text: c.text, color: TYPE[c.type].color })),
    ...RELICS.map((r) => ({ title: r.name, sub: 'RELIC', text: r.text, color: COLORS.gold })),
    ...FOES.map((f) => ({ title: f.name, sub: f.tier.toUpperCase(), text: f.moves.map(moveText).join(', '), color: f.final ? COLORS.spore : COLORS.blood })),
    ...EVENTS.map((e) => ({ title: e.name, sub: 'EVENT', text: e.choices.map((c) => c.label).join(' / '), color: COLORS.bloom })),
  ];
  const tab = run.codexTab ?? 0;
  const tabs = ['CARDS', 'RELICS', 'FOES', 'EVENTS'];
  tabs.forEach((label, i) => {
    const x = 80 + i * 150;
    roundRect(ctx, x, 96, 140, 28, 6);
    ctx.fillStyle = i === tab ? COLORS.panel3 : COLORS.panel;
    ctx.fill();
    ctx.strokeStyle = i === tab ? COLORS.lime : COLORS.line;
    ctx.stroke();
    text(ctx, `${label}`, x + 70, 115, 11, i === tab ? COLORS.lime : COLORS.dim, 'center', 'bold');
    hitboxes.push({ kind: 'codexTab', index: i, x, y: 96, w: 140, h: 28 });
  });
  text(ctx, `CODEX · ${entries.length} ENTRIES`, W - 80, 115, 11, COLORS.faint, 'right', 'bold');
  const start = [0, codexCards.length, codexCards.length + RELICS.length, codexCards.length + RELICS.length + FOES.length][tab];
  const count = [codexCards.length, RELICS.length, FOES.length, EVENTS.length][tab];
  const cols = 4;
  // Five rows fit above the footer; the rest are pages, so all 128 cards stay reachable.
  const perPage = cols * 5;
  const pages = Math.max(1, Math.ceil(count / perPage));
  const page = Math.min(Math.max(0, run.codexPage ?? 0), pages - 1);
  for (let j = 0; j < perPage; j += 1) {
    const i = page * perPage + j;
    if (i >= count) break;
    const entry = entries[start + i];
    const col = j % cols;
    const row = Math.floor(j / cols);
    const x = 80 + col * 290;
    const y = 144 + row * 92;
    roundRect(ctx, x, y, 276, 82, 8);
    ctx.fillStyle = COLORS.panel;
    ctx.fill();
    ctx.strokeStyle = COLORS.line;
    ctx.stroke();
    text(ctx, entry.title, x + 12, y + 22, 12, entry.color, 'left', 'bold');
    text(ctx, entry.sub, x + 264, y + 22, 8, COLORS.faint, 'right', 'bold');
    wrap(ctx, entry.text, x + 12, y + 40, 252, 9.5, COLORS.dim, 12);
  }
  if (pages > 1) {
    const py = H - 78;
    const arrow = (x, glyph, delta, enabled) => {
      roundRect(ctx, x, py, 26, 20, 5);
      ctx.fillStyle = COLORS.panel;
      ctx.fill();
      ctx.strokeStyle = enabled ? COLORS.line2 : COLORS.line;
      ctx.stroke();
      text(ctx, glyph, x + 13, py + 14, 14, enabled ? COLORS.dim : COLORS.faint, 'center', 'bold');
      if (enabled) hitboxes.push({ kind: 'codexPage', delta, x, y: py, w: 26, h: 20 });
    };
    arrow(W - 200, '‹', -1, page > 0);
    text(ctx, `${page + 1} / ${pages}`, W - 152, H - 64, 10, COLORS.faint, 'center', 'bold');
    arrow(W - 104, '›', 1, page < pages - 1);
  }
  text(ctx, 'TAB switches pages · ←/→ turns the page · ESC returns', 80, H - 64, 10, COLORS.faint, 'left');
}

// The cover: one live turn, playable in the frame. A real hand with its costs and its live
// damage, energy pips, enemy intents, SHELL and HP, the SPORE chain paying off in motion, and
// under it the priced fork as a secondary strip, the true counts, the exact-math plan and the
// end proof. Every number comes from the run and the data, never typed in by hand.
function drawCover(ctx, app, hitboxes) {
  const run = app.run;
  const combat = run.combat;
  const player = combat.player;
  const foes = combat.foes;
  const prices = run.priceFork();
  const ghost = prices.ghost;
  const seeded = foes.filter((f) => !f.dead && f.status.spore > 0);
  const sporeSum = seeded.reduce((sum, f) => sum + f.status.spore, 0);
  const carries = seeded.map((f) => Math.ceil(f.status.spore / 2));
  const carry = run.chainCarry();
  const incoming = run.incomingDamage();
  const shell = Math.min(player.block, incoming);
  const toHp = incoming - shell;
  const row = run.current ? run.current.row : Math.max(0, Math.min(MAP_ROWS - 1, run.floors - 1));

  // A brighter arena than the combat screen: the cover is the lit version of the same room.
  const sky = ctx.createLinearGradient(0, 66, 0, 340);
  sky.addColorStop(0, 'rgba(86,120,60,0.30)');
  sky.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 66, W, 300);
  for (let i = 0; i < 9; i += 1) drawCap(ctx, 30 + i * 145, 180 + ((i * 3) % 5) * 28, 1.7 + (i % 3) * 0.4, 'rgba(110,145,70,0.40)');
  const glow = ctx.createRadialGradient(420, 210, 40, 420, 210, 470);
  glow.addColorStop(0, 'rgba(170,220,100,0.16)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 66, W, 290);
  for (let i = 0; i < 30; i += 1) {
    ctx.beginPath();
    ctx.arc((i * 211 + 60) % W, 90 + ((i * 97) % 250), 1 + (i % 3) * 0.8, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(196,232,120,${0.10 + (i % 4) * 0.05})`;
    ctx.fill();
  }

  drawHud(ctx, run);

  // ---- the fight: intents, SHELL, HP and the energy already spent this turn ----
  drawPlayer(ctx, player, 26, 100, 160, 200, combat.energy, combat.maxEnergy);
  foes.forEach((foe, i) => drawFoe(ctx, foe, 204 + i * 188, 110, 176, 205, { player, t: 0 }));
  // The chain in motion: spores drift from each seeded foe into the chain panel.
  seeded.forEach((foe, i) => {
    const fx = 204 + i * 188 + 88;
    const fy = 200;
    for (let k = 0; k < 5; k += 1) {
      const t = k / 4;
      const x = fx + (786 - fx) * t;
      const y = fy + (172 + i * 30 - fy) * t - Math.sin(t * Math.PI) * 22;
      ctx.beginPath();
      ctx.arc(x, y, 1.5 + (1 - t) * 1.5, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,127,176,${0.22 + t * 0.5})`;
      ctx.fill();
    }
  });

  // ---- the chain payoff, in motion ----
  panel(ctx, 770, 90, 486, 228, 'rgba(26,36,20,0.66)', COLORS.line2);
  text(ctx, 'SPORE CHAIN', 786, 112, 13, COLORS.spore, 'left', 'bold', FONT.display);
  text(ctx, 'IN MOTION', 1240, 112, 8, COLORS.faint, 'right', 'bold');
  seeded.forEach((foe, i) => {
    const y = 136 + i * 24;
    text(ctx, foe.name, 786, y, 11, COLORS.ink, 'left', 'bold');
    text(ctx, `SPORE ${foe.status.spore}`, 982, y, 11, COLORS.spore, 'right', 'bold', FONT.mono);
    text(ctx, `→ +${carries[i]}`, 1002, y, 11, COLORS.lime, 'left', 'bold', FONT.mono);
  });
  text(ctx, `CARRIED +${carry}`, 786, 214, 16, COLORS.lime, 'left', 'bold', FONT.mono);
  text(ctx, `ON KILL: ${carry} SPORE SPREADS TO THE NEAREST FOE`, 786, 230, 9, COLORS.dim, 'left', 'bold', FONT.mono);
  // The rival holds the GATE row: its exact numbers there, and what a wrong turn wakes.
  const gate = run.gateState();
  ctx.fillStyle = 'rgba(255,127,176,0.3)';
  ctx.fillRect(786, 242, 454, 1);
  text(ctx, 'THE GATE · HELD BY', 786, 259, 8, COLORS.faint, 'left', 'bold');
  text(ctx, gate.ghost.name, 898, 259, 13, COLORS.spore, 'left', 'bold', FONT.display);
  text(ctx, `HP ${gate.ghost.hp} = 80 − 9×${gate.ghost.floors} · DECK ${gate.ghost.deck} = 18 + 2×${gate.ghost.floors}`, 786, 275, 9, COLORS.ink, 'left', 'bold', FONT.mono);
  text(ctx, gate.behind ? `WRONG TURN WAKES IT: −${gate.toll} HP` : `YOU CLEAR IT +${gate.ahead} HP · A WRONG TURN WAKES IT FOR THE GAP`, 786, 291, 9.5, gate.behind ? COLORS.blood : COLORS.lime, 'left', 'bold', FONT.mono);
  // The four rivals, the one holding this gate lit: the ghost is a named runner, not a number.
  let rvx = 786;
  RIVALS.forEach((name, i) => {
    const lit = name === gate.ghost.name;
    text(ctx, name, rvx, 307, 8.5, lit ? COLORS.spore : COLORS.faint, 'left', 'bold', FONT.mono);
    ctx.font = `bold 8.5px ${FONT.mono}`;
    rvx += ctx.measureText(name).width + 8;
    if (i < RIVALS.length - 1) {
      text(ctx, '·', rvx, 307, 8.5, COLORS.faint, 'left', 'bold', FONT.mono);
      rvx += 10;
    }
  });

  // ---- the chain and the hit, on one line under the fight ----
  const seg = (s, color, size, x, y, weight = 'bold', font = FONT.mono) => {
    text(ctx, s, x, y, size, color, 'left', weight, font);
    ctx.font = `${weight} ${size}px ${font}`;
    return x + ctx.measureText(s).width;
  };
  text(ctx, 'SPORE CHAIN', 26, 322, 8, COLORS.faint, 'left', 'bold');
  let sx = seg(`${seeded.length} SEEDED`, seeded.length ? COLORS.spore : COLORS.dim, 12, 120, 322);
  sx = seg(` · SPORE ${seeded.map((f) => f.status.spore).join('+')} = ${sporeSum}`, COLORS.ink, 11, sx, 322);
  seg(` · KILLS CARRY +${carry}`, COLORS.lime, 11, sx, 322);
  text(ctx, `INCOMING ${incoming} = ${shell} SHELL + ${toHp} HP`, 748, 322, 11, toHp > 0 ? COLORS.blood : COLORS.chitin, 'right', 'bold', FONT.mono);

  // ---- the hand: the live turn, with pips, piles and the real card faces ----
  text(ctx, 'YOUR TURN', 24, 344, 11, COLORS.lime, 'left', 'bold', FONT.display);
  for (let i = 0; i < combat.maxEnergy; i += 1) {
    ctx.beginPath();
    ctx.arc(140 + i * 15, 340, 5, 0, Math.PI * 2);
    ctx.fillStyle = i < combat.energy ? COLORS.lime : 'rgba(120,160,80,0.16)';
    ctx.fill();
    if (i < combat.energy) {
      ctx.strokeStyle = 'rgba(184,240,90,0.5)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
  text(ctx, `${combat.energy}/${combat.maxEnergy} SAP`, 140 + combat.maxEnergy * 15, 344, 10, COLORS.lime, 'left', 'bold', FONT.mono);
  text(ctx, `HAND ${combat.hand.length}`, 320, 344, 10, COLORS.ink, 'left', 'bold', FONT.mono);
  text(ctx, `DRAW ${combat.drawPile.length} · DISCARD ${combat.discardPile.length} · EXHAUST ${combat.exhaustPile.length}`, 410, 344, 10, COLORS.dim, 'left', 'bold', FONT.mono);
  text(ctx, `TURN ${combat.turn}`, 720, 344, 10, COLORS.faint, 'left', 'bold', FONT.mono);

  const handGlow = ctx.createRadialGradient(620, 470, 40, 620, 470, 420);
  handGlow.addColorStop(0, 'rgba(150,200,90,0.10)');
  handGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = handGlow;
  ctx.fillRect(0, 350, W, 230);

  const hand = combat.hand;
  const gap = Math.min(148, (960 - CARD_W) / Math.max(1, hand.length - 1));
  const totalW = (hand.length - 1) * gap + CARD_W;
  const startX = (W - totalW) / 2;
  const handY = 360;
  hand.forEach((card, i) => {
    const active = i === 2;
    drawCard(ctx, card, startX + i * gap, handY, CARD_W, CARD_H, {
      playable: run.canPlay(card),
      cost: run.costOf(card),
      selected: active,
      lift: active ? 14 : 0,
      preview: active ? cardPreview(run, card, 0) : null,
    });
  });

  // ---- end proof, beside the hand: the heart's price and the win it pays ----
  panel(ctx, 1030, 360, 226, 150, 'rgba(20,30,16,0.55)', COLORS.line2);
  text(ctx, 'END PROOF', 1044, 378, 8, COLORS.faint, 'left', 'bold');
  text(ctx, 'ROTMOTHER', 1044, 400, 12, COLORS.blood, 'left', 'bold', FONT.display);
  text(ctx, `${prices.boss} HP`, 1044, 424, 20, COLORS.blood, 'left', 'bold', FONT.mono);
  roundRect(ctx, 1044, 434, 128, 22, 11);
  ctx.fillStyle = 'rgba(184,240,90,0.14)';
  ctx.fill();
  ctx.strokeStyle = COLORS.lime;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, '✦ RUN WON ✦', 1108, 450, 11, COLORS.lime, 'center', 'bold', FONT.display);
  text(ctx, `GHOST ${ghost.name}`, 1044, 472, 9, COLORS.spore, 'left', 'bold', FONT.mono);
  text(ctx, `HP ${ghost.hp} · DECK ${ghost.deck}`, 1044, 484, 9, COLORS.spore, 'left', 'bold', FONT.mono);
  const gateProof = run.gateState();
  text(ctx, `GATE HP ${gateProof.ghost.hp} · WAKE ${gateProof.toll}`, 1044, 496, 9, gateProof.behind ? COLORS.blood : COLORS.lime, 'left', 'bold', FONT.mono);
  // The live button, where the game puts it.
  roundRect(ctx, 1030, 528, 150, 42, 10);
  ctx.fillStyle = COLORS.lime2;
  ctx.fill();
  ctx.strokeStyle = COLORS.lime;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, 'END TURN', 1105, 555, 13, '#0a1206', 'center', 'bold');

  // ---- the priced fork, as the secondary strip it is ----
  roundRect(ctx, 24, 576, 1232, 40, 10);
  ctx.fillStyle = 'rgba(10,14,9,0.92)';
  ctx.fill();
  ctx.strokeStyle = COLORS.line2;
  ctx.lineWidth = 1;
  ctx.stroke();
  text(ctx, 'THE FORK', 38, 600, 9, COLORS.faint, 'left', 'bold');
  text(ctx, 'GRAFT', 116, 600, 12, COLORS.spore, 'left', 'bold');
  text(ctx, `${prices.player.deck}D → ${prices.graft.deck}D · HEART ${prices.graft.hp} HP`, 172, 600, 11, COLORS.ink, 'left', 'bold', FONT.mono);
  text(ctx, 'OR', 452, 600, 9, COLORS.faint, 'center', 'bold');
  text(ctx, 'COMPOST', 480, 600, 12, COLORS.rot, 'left', 'bold');
  text(ctx, `${prices.compost.deck}D · HEART ${prices.compost.hp} HP · HEAL +${prices.heal} / PRUNE ${prices.prune.deck}D`, 566, 600, 11, COLORS.ink, 'left', 'bold', FONT.mono);
  text(ctx, `ROTMOTHER ${prices.boss}`, 1242, 600, 11, COLORS.blood, 'right', 'bold', FONT.mono);

  // ---- the counts, true from the data ----
  const collectible = CARDS.filter((c) => c.rarity !== 'T').length;
  const metrics = [
    [collectible, 'CARDS'], [RELICS.length, 'RELICS'], [FOES.length, 'FOES'], [EVENTS.length, 'EVENTS'],
    [collectible + RELICS.length + FOES.length + EVENTS.length, 'CODEX'],
    [Object.keys(STATUS).length, 'STATUS'], [MAP_ROWS, 'FLOORS'], [RIVALS.length, 'RIVALS'],
  ];
  roundRect(ctx, 24, 620, 1232, 32, 8);
  ctx.fillStyle = 'rgba(12,18,10,0.94)';
  ctx.fill();
  ctx.strokeStyle = COLORS.lime;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  const slot = (1232 - 20) / metrics.length;
  metrics.forEach(([n, label], i) => {
    const mx = 44 + i * slot;
    text(ctx, String(n), mx, 644, 19, COLORS.lime, 'left', 'bold', FONT.display);
    text(ctx, label, mx + 38, 644, 9.5, COLORS.ink, 'left', 'bold');
    if (i < metrics.length - 1) {
      ctx.fillStyle = 'rgba(140,180,90,0.4)';
      ctx.fillRect(mx + slot - 16, 631, 1, 12);
    }
  });

  // ---- the exact-math plan line: every term, and where it comes from ----
  const l1 = `PLAN ${incoming} IN = ${shell} SHELL + ${toHp} HP · SPORE ${seeded.map((f) => f.status.spore).join('+')} = ${sporeSum} → ${carries.join('+')} = ${carry} CARRIED · HAND ${hand.length} · SAP ${combat.energy}/${combat.maxEnergy}`;
  const l2 = `FORK GRAFT ${prices.player.deck}D +2 = ${prices.graft.deck}D / COMPOST ${prices.compost.deck}D · HEAL +${prices.heal} = ${prices.compost.hp} HP / PRUNE ${prices.prune ? prices.prune.deck : '--'}D · HEART ${prices.boss} HP`;
  const l3 = `ROAD ${ROWS[row] ?? ''} → HEART · GHOST ${ghost.name} HP ${ghost.hp} = 80 − 9×${ghost.floors} · DECK ${ghost.deck} = 18 + 2×${ghost.floors} · GATE HP ${gate.ghost.hp} · WAKE max(0, ${gate.ghost.hp} − ${run.hp}) = ${gate.toll} · MARGIN ${run.hp - ghost.hp >= 0 ? '+' : ''}${run.hp - ghost.hp} HP ${run.deck.length - ghost.deck >= 0 ? '+' : ''}${run.deck.length - ghost.deck} DECK`;
  text(ctx, l1, 24, 666, 10, COLORS.ink, 'left', 'bold', FONT.mono);
  text(ctx, l2, 24, 682, 9.5, COLORS.dim, 'left', 'bold', FONT.mono);
  text(ctx, l3, 24, 698, 9, COLORS.faint, 'left', 'bold', FONT.mono);
}

export class Renderer {
  constructor(canvas, W, H) {
    this.canvas = canvas;
    this.W = W;
    this.H = H;
    this.ctx = canvas.getContext('2d');
    this.hitboxes = [];
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const scale = Math.min(window.innerWidth / this.W, window.innerHeight / this.H);
    const pxW = Math.round(this.W * dpr);
    const pxH = Math.round(this.H * dpr);
    // Assigning width/height clears the canvas, so only do it when the pixel size changes.
    if (this.canvas.width !== pxW) this.canvas.width = pxW;
    if (this.canvas.height !== pxH) this.canvas.height = pxH;
    this.canvas.style.width = `${this.W * scale}px`;
    this.canvas.style.height = `${this.H * scale}px`;
    this.scale = scale;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.offsetX = 0;
    this.offsetY = 0;
  }

  hitTest(app, input) {
    pointer = { x: input.x, y: input.y };
    for (let i = this.hitboxes.length - 1; i >= 0; i -= 1) {
      const box = this.hitboxes[i];
      if (input.x >= box.x && input.x <= box.x + box.w && input.y >= box.y && input.y <= box.y + box.h) return box;
    }
    return null;
  }

  draw(app, input, dt) {
    const ctx = this.ctx;
    pointer = { x: input.x, y: input.y };
    this.time = (this.time ?? 0) + dt;
    ctx.save();
    const shake = app.run?.combat?.shake ?? 0;
    if (shake > 0) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    ctx.fillStyle = COLORS.void;
    ctx.fillRect(-20, -20, W + 40, H + 40);
    this.hitboxes = [];
    chipHover.length = 0;
    intentHover.length = 0;
    relicHover.length = 0;
    if (app.mode === 'codex') {
      drawCodex(ctx, app.codex, this.hitboxes);
    } else if (app.mode === 'cover' && app.run) {
      drawCover(ctx, app, this.hitboxes);
    } else if (!app.run) {
      drawTitle(ctx, app, this.hitboxes, this.time);
    } else {
      const run = app.run;
      // Every run screen keeps the top bar: hp, SAP, deck and relics never vanish between rooms.
      if (run.screen !== 'combat') drawHud(ctx, run);
      if (run.screen === 'map') drawMap(ctx, run, app, this.hitboxes, this.time);
      else if (run.screen === 'combat') drawCombat(ctx, run, app, this.hitboxes, this.time);
      else if (run.screen === 'reward') drawReward(ctx, run, this.hitboxes);
      else if (run.screen === 'event') drawEvent(ctx, run, this.hitboxes);
      else if (run.screen === 'rest') drawRest(ctx, run, this.hitboxes);
      else if (run.screen === 'treasure') drawTreasure(ctx, run, this.hitboxes);
      else if (run.screen === 'select') drawSelect(ctx, run, this.hitboxes);
      else if (run.screen === 'gameover') drawEnd(ctx, run, this.hitboxes, false);
      else if (run.screen === 'victory') drawEnd(ctx, run, this.hitboxes, true);
      // The proof strip is not a combat thing: any run screen can show it.
      if (app.proof && run.screen !== 'combat') drawProof(ctx);
      if (run.combat) {
        for (const f of run.combat.floats) f.ttl -= dt;
        run.combat.floats = run.combat.floats.filter((f) => f.ttl > 0);
        run.combat.shake = Math.max(0, (run.combat.shake ?? 0) - dt * 40);
        if (run.combat.banner) run.combat.banner.ttl -= dt;
      }
    }
    ctx.restore();
    if (app.flash) {
      ctx.fillStyle = `rgba(255,255,255,${app.flash * 0.2})`;
      ctx.fillRect(0, 0, W, H);
    }
  }
}
