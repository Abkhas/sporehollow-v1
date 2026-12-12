// The look of SPOREHOLLOW: palette, type scale, status and rarity colours, and the virtual
// canvas size every screen is laid out against (render.js scales it to the window).
export const W = 1280;
export const H = 720;

export const COLORS = {
  void: '#080b07',
  peat: '#0d120b',
  panel: '#131b11',
  panel2: '#182214',
  panel3: '#1e2a19',
  line: '#2c3a24',
  line2: '#3b4d2e',
  ink: '#e9f2d8',
  dim: '#9bab86',
  faint: '#63745a',
  lime: '#b8f05a',
  lime2: '#8fd12f',
  spore: '#ff7fb0',
  rot: '#ff9a3c',
  chitin: '#6fe3c1',
  gold: '#ffd76a',
  blood: '#ff5d5d',
  bloom: '#f4e04d',
  sap: '#a98bff',
  white: '#ffffff',
};

export const FONT = {
  display: '"Trebuchet MS", "Segoe UI", sans-serif',
  ui: '"Segoe UI", "Trebuchet MS", sans-serif',
  mono: 'Consolas, "Cascadia Mono", monospace',
};

// Status effects, shown in the HUD, on cards and in the codex.
export const STATUS = {
  spore: { name: 'SPORE', color: COLORS.spore, blurb: 'At its turn start, takes damage equal to its stacks (plus your BLOOM, then its ROT), then loses 1. When a foe dies with SPORE left, half of it moves to the next foe.' },
  bloom: { name: 'BLOOM', color: COLORS.bloom, blurb: 'Adds its stacks to every attack and every SPORE tick.' },
  wither: { name: 'WITHER', color: '#b39ddb', blurb: 'Deals 25% less per stack, at most 4 stacks counted (75% less).' },
  rot: { name: 'ROT', color: COLORS.rot, blurb: 'Takes 50% more damage, 100% with Rot Conduit.' },
  regrowth: { name: 'REGROWTH', color: COLORS.lime, blurb: 'Heals its stacks at turn end, then loses 1.' },
  thorns: { name: 'THORNS', color: COLORS.chitin, blurb: 'Deals its stacks back to whoever hits it.' },
  sap: { name: 'SAP', color: COLORS.sap, blurb: 'On a foe: its next hit is 1 weaker per stack (max 4). On you: energy is 1 lower per stack at turn start. Then 1 fades.' },
  haste: { name: 'HASTE', color: '#7fd7ff', blurb: 'Draws that many extra cards, then loses 1.' },
};

export const RARITY = {
  C: { name: 'COMMON', color: '#b9c6a8' },
  U: { name: 'UNCOMMON', color: '#7fd7ff' },
  R: { name: 'RARE', color: '#ffd76a' },
  M: { name: 'MYTHIC', color: '#ff7fb0' },
  T: { name: 'TOKEN', color: '#8a967d' },
};

export const TYPE = {
  A: { name: 'STRIKE', color: COLORS.rot },
  S: { name: 'SHELL', color: COLORS.chitin },
  R: { name: 'RITUAL', color: COLORS.bloom },
};
