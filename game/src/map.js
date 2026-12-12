// The hollow's map: 7 rows from the entrance to ROTMOTHER's lair, each with 2-5 rooms.
// The first row is all fights, the last is the boss; row 6 holds a rest before the final gate.
// Paths fork and rejoin, and the boss room ends the run (win or lose).
import { Rng } from './rng.js';

export const MAP_ROWS = 7;
export const ROWS = ['ENTRANCE', 'SHALLOWS', 'TANGLE', 'MIDDLE', 'DEEP', 'GATE', 'HEART'];

const WEIGHTS = [
  { type: 'fight', weight: 46 },
  { type: 'event', weight: 20 },
  { type: 'elite', weight: 16 },
  { type: 'rest', weight: 12 },
  { type: 'treasure', weight: 6 },
];

/**
 * Build a map for `seed`: rows[i][j] = { row, col, type, next: [columns in row+1], visited }.
 * Every room links forward to 1-2 neighbours; the last row is the single boss room.
 */
export function buildMap(seed) {
  const rng = new Rng(`map:${seed}`);
  const rows = [];
  for (let r = 0; r < MAP_ROWS; r += 1) {
    const count = r === 0 ? 3 : r === MAP_ROWS - 1 ? 1 : rng.int(2, 4);
    const row = [];
    for (let c = 0; c < count; c += 1) {
      let type;
      if (r === 0) type = 'fight';
      else if (r === MAP_ROWS - 1) type = 'boss';
      else if (r === MAP_ROWS - 2) type = c % 2 === 0 ? 'rest' : 'fight';
      else type = rng.weighted(WEIGHTS).type;
      row.push({ row: r, col: c, type, next: [], visited: false, taken: false });
    }
    rows.push(row);
  }
  for (let r = 0; r < MAP_ROWS - 1; r += 1) {
    const here = rows[r];
    const below = rows[r + 1];
    for (const room of here) {
      const target = Math.min(below.length - 1, Math.round((room.col / Math.max(1, here.length - 1)) * (below.length - 1)));
      const links = new Set([target]);
      if (below.length > 1 && rng.chance(0.45)) links.add(Math.min(below.length - 1, target + (rng.chance(0.5) ? 1 : -1)));
      room.next = [...links].sort((a, b) => a - b);
    }
    // Every room below is reachable from somewhere above.
    for (let c = 0; c < below.length; c += 1) {
      if (!here.some((room) => room.next.includes(c))) {
        const nearest = here.reduce((best, room) => (Math.abs(room.col / Math.max(1, here.length - 1) * (below.length - 1) - c) < Math.abs(best.col / Math.max(1, here.length - 1) * (below.length - 1) - c) ? room : best));
        nearest.next = [...nearest.next, c].sort((a, b) => a - b);
      }
    }
  }
  return { rows, seed };
}

export function mapRooms(map) {
  return map.rows.flat();
}

/** The rooms the player may enter next, given the last room they took. */
export function availableRooms(map, current) {
  if (!current) return map.rows[0];
  const row = map.rows[current.row];
  const room = row.find((r) => r.col === current.col);
  if (!room) return [];
  return room.next.map((c) => map.rows[current.row + 1][c]).filter(Boolean);
}

export function roomAt(map, row, col) {
  return (map.rows[row] ?? [])[col] ?? null;
}

export const ROOM_STYLE = {
  fight: { label: 'FIGHT', color: '#ff9a3c', icon: 'sword' },
  elite: { label: 'ELITE', color: '#ff5d5d', icon: 'skull' },
  event: { label: 'EVENT', color: '#f4e04d', icon: 'question' },
  rest: { label: 'REST', color: '#6fe3c1', icon: 'fire' },
  treasure: { label: 'TREASURE', color: '#ffd76a', icon: 'chest' },
  boss: { label: 'ROTMOTHER', color: '#ff7fb0', icon: 'boss' },
};
