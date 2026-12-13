// Untracked balance tool: score every card's effect on one rough energy scale and list outliers.
// Not part of the entry; it only reads game/src/cards.js.
import { CARDS, upgraded } from '../game/src/cards.js';

const V = {
  dmg: 1, dmgAll: 0.85, splash: 0.8, dmgPerPlay: 0.9, dmgFromBlock: 0.9,
  block: 0.9, blockIntent: 0.9, blockPerHand: 0.9, blockBloom: 0.9, blockPerFoe: 0.9, nextBlock: 1,
  draw: 2.2, drawOnKill: 1.6, drawEndTurn: 1.5, drawAfterDiscard: 1.5,
  gainEnergy: 2.6, nextEnergy: 2.2, energyOnKill: 1.8, energyIfSpore: 1.8, energyPerTurn: 2.5,
  bloom: 1.8, spore: 1.5, allSpore: 1.1, rot: 1.3, allRot: 1.0, wither: 1.2, allWither: 0.9,
  regrowth: 1.0, thorns: 1.1, sap: 1.4, haste: 1.8, heal: 0.9, healOnKill: 0.9,
  doubleSpore: 1.2, dmgAllSpore: 1.1, dmgAllBloom: 0.9, dmgAllThorns: 0.9,
};
const PENALTY = { exhaust: 0.8, selfWither: 1.2, loseBlock: 0.4, loseEnergy: 2.6, discard: 0.6 };

function score(effect) {
  let v = 0;
  for (const [k, per] of Object.entries(V)) {
    if (effect[k] !== undefined) v += effect[k] * per * (k === 'dmg' || k === 'block' ? (effect.hits ?? 1) : 1);
  }
  for (const [k, per] of Object.entries(PENALTY)) if (effect[k]) v -= per;
  if (effect.execute) v += 3;
  if (effect.pierce) v += 2;
  if (effect.bonusIfBlock) v += effect.bonusIfBlock * 0.5;
  return Math.round(v * 10) / 10;
}

const rows = [];
for (const c of CARDS) {
  if (c.rarity === 'T') continue;
  const base = score(c.effect);
  const up = c.upgrade ? score(c.upgrade.effect) : base;
  const cost = c.cost ?? 1;
  const upCost = c.upgrade?.cost ?? cost;
  rows.push({ name: c.name, rarity: c.rarity, cost, base, ratio: base / Math.max(1, cost), up, upCost, upRatio: up / Math.max(1, upCost) });
}

// A fair card is near 4 value per energy; rarity may stretch it (U ~4.6, R ~5.4, M ~6.5).
const target = { C: 4, U: 4.6, R: 5.4, M: 6.5 };
rows.sort((a, b) => (b.ratio - target[b.rarity]) - (a.ratio - target[a.rarity]));
console.log('Most over-priced (value far above rarity target):');
for (const r of rows.slice(0, 12)) console.log(`  ${r.name.padEnd(24)} ${r.rarity} cost ${r.cost}  value ${r.base}  ratio ${r.ratio.toFixed(2)}  (up ${r.up} @${r.upCost})`);
console.log('Most under-priced (value far below target):');
for (const r of rows.slice(-12).reverse()) console.log(`  ${r.name.padEnd(24)} ${r.rarity} cost ${r.cost}  value ${r.base}  ratio ${r.ratio.toFixed(2)}  (up ${r.up} @${r.upCost})`);
console.log(`cards: ${rows.length}`);
