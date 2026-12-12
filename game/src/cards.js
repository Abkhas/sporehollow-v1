// Every card of SPOREHOLLOW, 128 in all (plus the 2 tokens GRAFT and COMPOST the reward fork
// makes). A card's id is its name in lower case; upgrades carry a '+' and a second cost/effect.
// Fields: name, type (A strike, S shell, R ritual), rarity (C U R M T), cost, text, effect
// (see combat.js), target ('enemy' | 'all' | 'self' | 'none'), up (the upgraded cost and effect),
// and art (render.js draws it by type).

const A = 'enemy';
const ALL = 'all';
const SELF = 'self';
const NONE = 'none';

function card(name, type, rarity, cost, text, effect, target = NONE, up = null, art = null) {
  return { name, type, rarity, cost, text, effect, target, up, art };
}

export const CARDS = [
  // ---- STARTING DECK ----
  card('Mycelial Jab', 'A', 'C', 1, 'Deal 7 damage.', { dmg: 7 }, A, { cost: 1, effect: { dmg: 10 }, text: 'Deal 10 damage.' }),
  card('Amanita Dart', 'A', 'C', 1, 'Deal 4 damage. Apply 1 ROT.', { dmg: 4, rot: 1 }, A, { cost: 1, effect: { dmg: 6, rot: 2 }, text: 'Deal 6 damage. Apply 2 ROT.' }),
  card('Ghost Cap', 'A', 'C', 1, 'Deal 5 damage. Gain 2 SHELL.', { dmg: 5, block: 2 }, A, { cost: 1, effect: { dmg: 7, block: 3 }, text: 'Deal 7 damage. Gain 3 SHELL.' }),
  card('Ink Spore', 'R', 'C', 1, 'Apply 3 SPORE. Draw 1.', { spore: 3, draw: 1 }, A, { cost: 1, effect: { spore: 4, draw: 1 }, text: 'Apply 4 SPORE. Draw 1.' }),
  card('Chitin Ward', 'S', 'C', 1, 'Gain 5 SHELL.', { block: 5 }, SELF, { cost: 1, effect: { block: 8 }, text: 'Gain 8 SHELL.' }),
  card('Bell Jar', 'S', 'C', 1, 'Gain 4 SHELL. Draw 1.', { block: 4, draw: 1 }, SELF, { cost: 1, effect: { block: 6, draw: 1 }, text: 'Gain 6 SHELL. Draw 1.' }),
  card('Frayed Veil', 'S', 'C', 1, 'Gain 3 SHELL. Gain 2 THORNS.', { block: 3, thorns: 2 }, SELF, { cost: 1, effect: { block: 5, thorns: 3 }, text: 'Gain 5 SHELL. Gain 3 THORNS.' }),
  card('Corpse Bloom', 'R', 'C', 1, 'Heal 3. Gain 1 REGROWTH.', { heal: 3, regrowth: 1 }, NONE, { cost: 1, effect: { heal: 5, regrowth: 2 }, text: 'Heal 5. Gain 2 REGROWTH.' }),
  card('Grub Feast', 'R', 'C', 0, 'Gain 2 SAP. Draw 1.', { gainEnergy: 2, draw: 1 }, NONE, { cost: 0, effect: { gainEnergy: 1, draw: 2 }, text: 'Gain 1 SAP. Draw 2.' }),

  // ---- COMMON ATTACKS ----
  card('Spore Ping', 'A', 'C', 1, 'Deal 3 damage. Apply 2 SPORE.', { dmg: 3, spore: 2 }, A, { cost: 1, effect: { dmg: 5, spore: 3 }, text: 'Deal 5 damage. Apply 3 SPORE.' }),
  card('Puffball', 'A', 'C', 1, 'Deal 4 damage to ALL enemies.', { dmgAll: 4 }, ALL, { cost: 1, effect: { dmgAll: 6 }, text: 'Deal 6 damage to ALL enemies.' }),
  card('Cap Smash', 'A', 'C', 1, 'Deal 8 damage. Gain 1 WITHER.', { dmg: 8, selfWither: 1 }, A, { cost: 1, effect: { dmg: 11, selfWither: 1 }, text: 'Deal 11 damage. Gain 1 WITHER.' }),
  card('Husk Shed', 'S', 'C', 1, 'Gain 4 SHELL. Draw 1.', { block: 4, draw: 1 }, SELF, { cost: 1, effect: { block: 7, draw: 1 }, text: 'Gain 7 SHELL. Draw 1.' }),
  card('Lamella Slice', 'A', 'C', 1, 'Deal 5 damage twice.', { dmg: 5, hits: 2 }, A, { cost: 1, effect: { dmg: 7, hits: 2 }, text: 'Deal 7 damage twice.' }),
  card('Nettle Lash', 'A', 'C', 1, 'Deal 5 damage. Apply 1 ROT.', { dmg: 5, rot: 1 }, A, { cost: 1, effect: { dmg: 7, rot: 1 }, text: 'Deal 7 damage. Apply 1 ROT.' }),
  card('Bog Sip', 'R', 'C', 1, 'Draw 2.', { draw: 2 }, NONE, { cost: 1, effect: { draw: 3 }, text: 'Draw 3.' }),
  card('Gill Guard', 'S', 'C', 1, 'Gain 7 SHELL.', { block: 7 }, SELF, { cost: 1, effect: { block: 10 }, text: 'Gain 10 SHELL.' }),
  card('Dust Kick', 'A', 'C', 0, 'Deal 3 damage.', { dmg: 3 }, A, { cost: 0, effect: { dmg: 5 }, text: 'Deal 5 damage.' }),
  card('Root Snare', 'A', 'C', 1, 'Deal 4 damage. Apply 1 SAP.', { dmg: 4, sap: 1 }, A, { cost: 1, effect: { dmg: 6, sap: 2 }, text: 'Deal 6 damage. Apply 2 SAP.' }),
  card('Moss Patch', 'S', 'C', 1, 'Gain 3 SHELL. Gain 2 REGROWTH.', { block: 3, regrowth: 2 }, SELF, { cost: 1, effect: { block: 6, regrowth: 2 }, text: 'Gain 6 SHELL. Gain 2 REGROWTH.' }),
  card('Brittle Cap', 'A', 'C', 1, 'Deal 9 damage. If this kills, draw 1.', { dmg: 9, drawOnKill: 1 }, A, { cost: 1, effect: { dmg: 12, drawOnKill: 1 }, text: 'Deal 12 damage. If this kills, draw 1.' }),
  card('Sporeling Bite', 'A', 'C', 1, 'Deal 2 damage 3 times.', { dmg: 2, hits: 3 }, A, { cost: 1, effect: { dmg: 3, hits: 3 }, text: 'Deal 3 damage 3 times.' }),
  card('Tangle Wrap', 'S', 'C', 1, 'Gain 6 SHELL. Apply 1 WITHER to ALL enemies.', { block: 6, allWither: 1 }, ALL, { cost: 1, effect: { block: 9, allWither: 1 }, text: 'Gain 9 SHELL. Apply 1 WITHER to ALL enemies.' }),
  card('Twitch', 'A', 'C', 0, 'Deal 2 damage. Draw 1.', { dmg: 2, draw: 1 }, A, { cost: 0, effect: { dmg: 4, draw: 1 }, text: 'Deal 4 damage. Draw 1.' }),
  card('Fungal Nudge', 'A', 'C', 1, 'Deal 4 damage. Gain 3 SHELL.', { dmg: 4, block: 3 }, A, { cost: 1, effect: { dmg: 7, block: 5 }, text: 'Deal 7 damage. Gain 5 SHELL.' }),
  card('Wart Bomb', 'A', 'C', 2, 'Deal 10 damage to ALL enemies. Apply 1 ROT to ALL.', { dmgAll: 10, allRot: 1 }, ALL, { cost: 2, effect: { dmgAll: 14, allRot: 2 }, text: 'Deal 14 damage to ALL enemies. Apply 2 ROT.' }),
  card('Shelf Stack', 'S', 'C', 2, 'Gain 14 SHELL.', { block: 14 }, SELF, { cost: 2, effect: { block: 18 }, text: 'Gain 18 SHELL.' }),
  card('Porous Punch', 'A', 'C', 1, 'Deal 7 damage. If you have SHELL, deal 4 more.', { dmg: 7, bonusIfBlock: 4 }, A, { cost: 1, effect: { dmg: 10, bonusIfBlock: 5 }, text: 'Deal 10 damage. If you have SHELL, deal 5 more.' }),
  card('Mildew Mist', 'R', 'C', 1, 'Apply 2 WITHER to ALL enemies.', { allWither: 2 }, ALL, { cost: 1, effect: { allWither: 3 }, text: 'Apply 3 WITHER to ALL enemies.' }),

  // ---- UNCOMMON ATTACKS ----
  card('Rupture', 'A', 'U', 2, 'Deal 12 damage.', { dmg: 12 }, A, { cost: 2, effect: { dmg: 16 }, text: 'Deal 16 damage.' }),
  card('Sap Shot', 'A', 'U', 1, 'Deal 6 damage. Gain 1 SAP.', { dmg: 6, gainEnergy: 1 }, A, { cost: 0, effect: { dmg: 6, gainEnergy: 1 }, text: 'Deal 6 damage. Gain 1 SAP.' }),
  card('Dark Growth', 'A', 'U', 2, 'Deal 8 damage to ALL enemies. Heal 3.', { dmgAll: 8, heal: 3 }, ALL, { cost: 2, effect: { dmgAll: 11, heal: 4 }, text: 'Deal 11 damage to ALL enemies. Heal 4.' }),
  card('Hollow Puncture', 'A', 'U', 1, 'Deal 4 damage. Ignore SHELL.', { dmg: 4, pierce: true }, A, { cost: 1, effect: { dmg: 7, pierce: true }, text: 'Deal 7 damage. Ignore SHELL.' }),
  card('Twin Caps', 'A', 'U', 1, 'Deal 6 damage. Deal 3 to another enemy.', { dmg: 6, splash: 3 }, A, { cost: 1, effect: { dmg: 9, splash: 4 }, text: 'Deal 9 damage. Deal 4 to another enemy.' }),
  card('Rot Kiss', 'A', 'U', 1, 'Deal 7 damage. Apply 2 ROT.', { dmg: 7, rot: 2 }, A, { cost: 1, effect: { dmg: 10, rot: 3 }, text: 'Deal 10 damage. Apply 3 ROT.' }),
  card('Spore Storm', 'A', 'U', 2, 'Deal 6 damage to ALL enemies. Apply 2 SPORE to ALL.', { dmgAll: 6, allSpore: 2 }, ALL, { cost: 2, effect: { dmgAll: 9, allSpore: 3 }, text: 'Deal 9 damage to ALL enemies. Apply 3 SPORE to ALL.' }),
  card('Leech Bite', 'A', 'U', 2, 'Deal 10 damage. Heal 4.', { dmg: 10, heal: 4 }, A, { cost: 2, effect: { dmg: 14, heal: 6 }, text: 'Deal 14 damage. Heal 6.' }),
  card('Husk Breaker', 'A', 'U', 2, 'Deal 10 damage. Apply 2 WITHER.', { dmg: 10, wither: 2 }, A, { cost: 2, effect: { dmg: 14, wither: 3 }, text: 'Deal 14 damage. Apply 3 WITHER.' }),
  card('Needle Volley', 'A', 'U', 2, 'Deal 4 damage 3 times.', { dmg: 4, hits: 3 }, A, { cost: 2, effect: { dmg: 5, hits: 3 }, text: 'Deal 5 damage 3 times.' }),
  card('Bloom Strike', 'A', 'U', 1, 'Deal 6 damage. Gain 2 BLOOM.', { dmg: 6, bloom: 2 }, A, { cost: 1, effect: { dmg: 9, bloom: 2 }, text: 'Deal 9 damage. Gain 2 BLOOM.' }),
  card('Gutter Cut', 'A', 'U', 1, 'Deal 9 damage. Lose 2 SHELL.', { dmg: 9, loseBlock: 2 }, A, { cost: 1, effect: { dmg: 13, loseBlock: 2 }, text: 'Deal 13 damage. Lose 2 SHELL.' }),
  card('Chitin Club', 'A', 'U', 2, 'Deal damage equal to your SHELL.', { dmgFromBlock: 1 }, A, { cost: 2, effect: { dmgFromBlock: 1.5 }, text: 'Deal damage equal to your SHELL plus half again.' }),
  card('Fragile Bloom', 'A', 'U', 1, 'Deal 14 damage. Gain 1 WITHER.', { dmg: 14, selfWither: 1 }, A, { cost: 1, effect: { dmg: 19, selfWither: 1 }, text: 'Deal 19 damage. Gain 1 WITHER.' }),
  card('Spore Ring', 'A', 'U', 1, 'Deal 3 damage to ALL enemies. Apply 1 SPORE to ALL.', { dmgAll: 3, allSpore: 1 }, ALL, { cost: 1, effect: { dmgAll: 5, allSpore: 2 }, text: 'Deal 5 damage to ALL enemies. Apply 2 SPORE to ALL.' }),
  card('Heavy Cap', 'A', 'U', 2, 'Deal 16 damage.', { dmg: 16, exhaust: false }, A, { cost: 2, effect: { dmg: 22 }, text: 'Deal 22 damage.' }),

  // ---- UNCOMMON SKILLS ----
  card('Spore Shield', 'S', 'U', 1, 'Gain 8 SHELL. Apply 1 SPORE to ALL enemies.', { block: 8, allSpore: 1 }, SELF, { cost: 1, effect: { block: 11, allSpore: 2 }, text: 'Gain 11 SHELL. Apply 2 SPORE to ALL enemies.' }),
  card('Regrow', 'S', 'U', 1, 'Gain 4 REGROWTH.', { regrowth: 4 }, SELF, { cost: 1, effect: { regrowth: 6 }, text: 'Gain 6 REGROWTH.' }),
  card('Thorn Coat', 'S', 'U', 1, 'Gain 3 THORNS.', { thorns: 3 }, SELF, { cost: 1, effect: { thorns: 5 }, text: 'Gain 5 THORNS.' }),
  card('Quick Spores', 'S', 'U', 1, 'Gain 1 HASTE.', { haste: 1 }, SELF, { cost: 0, effect: { haste: 1 }, text: 'Gain 1 HASTE.' }),
  card('Bog Body', 'S', 'U', 2, 'Gain 12 SHELL. Gain 2 REGROWTH.', { block: 12, regrowth: 2 }, SELF, { cost: 2, effect: { block: 16, regrowth: 3 }, text: 'Gain 16 SHELL. Gain 3 REGROWTH.' }),
  card('Snarl', 'S', 'U', 1, 'Apply 2 WITHER and 1 ROT to one enemy.', { wither: 2, rot: 1 }, A, { cost: 1, effect: { wither: 3, rot: 2 }, text: 'Apply 3 WITHER and 2 ROT.' }),
  card('Recycle Spores', 'S', 'U', 1, 'Draw 2. Gain 2 SHELL.', { draw: 2, block: 2 }, NONE, { cost: 1, effect: { draw: 3, block: 3 }, text: 'Draw 3. Gain 3 SHELL.' }),
  card('Puff Up', 'S', 'U', 1, 'Gain 5 SHELL. Gain 3 SHELL next turn.', { block: 5, nextBlock: 3 }, SELF, { cost: 1, effect: { block: 8, nextBlock: 4 }, text: 'Gain 8 SHELL. Gain 4 SHELL next turn.' }),
  card('Creep', 'S', 'U', 0, 'Gain 2 SHELL.', { block: 2 }, SELF, { cost: 0, effect: { block: 4 }, text: 'Gain 4 SHELL.' }),
  card('Molt', 'S', 'U', 1, 'Gain 6 SHELL. Draw 1. Discard 1.', { block: 6, draw: 1, discard: 1 }, SELF, { cost: 1, effect: { block: 9, draw: 2, discard: 1 }, text: 'Gain 9 SHELL. Draw 2. Discard 1.' }),
  card('Wither Ward', 'S', 'U', 1, 'Gain 6 SHELL. Remove WITHER from yourself.', { block: 6, cleanseWither: true }, SELF, { cost: 1, effect: { block: 9, cleanseWither: true }, text: 'Gain 9 SHELL. Remove WITHER from yourself.' }),

  // ---- UNCOMMON RITUALS ----
  card('Fruiting Body', 'R', 'U', 1, 'Exhaust. Gain 3 SAP.', { gainEnergy: 3, exhaust: true }, NONE, { cost: 0, effect: { gainEnergy: 3, exhaust: true }, text: 'Gain 3 SAP.' }),
  card('Spore Cloud', 'R', 'U', 2, 'Apply 3 SPORE to ALL enemies.', { allSpore: 3 }, ALL, { cost: 2, effect: { allSpore: 4 }, text: 'Apply 4 SPORE to ALL enemies.' }),
  card('Bog Gaze', 'R', 'U', 1, 'Draw 3. Discard 1.', { draw: 3, discard: 1 }, NONE, { cost: 1, effect: { draw: 4, discard: 1 }, text: 'Draw 4. Discard 1.' }),
  card('Rite of Bloom', 'R', 'U', 1, 'Gain 3 BLOOM.', { bloom: 3 }, SELF, { cost: 1, effect: { bloom: 4 }, text: 'Gain 4 BLOOM.' }),
  card('Compost Heap', 'R', 'U', 1, 'Exhaust. Heal 6.', { heal: 6, exhaust: true }, NONE, { cost: 0, effect: { heal: 9, exhaust: true }, text: 'Heal 9.' }),
  card('Rot Prayer', 'R', 'U', 1, 'Apply 3 ROT to one enemy.', { rot: 3 }, A, { cost: 1, effect: { rot: 5 }, text: 'Apply 5 ROT.' }),
  card('Mycelium Net', 'R', 'U', 2, 'Gain 2 HASTE.', { haste: 2 }, SELF, { cost: 2, effect: { haste: 3 }, text: 'Gain 3 HASTE.' }),

  // ---- RARE ATTACKS ----
  card('Hollow Bloom', 'A', 'R', 2, 'Deal 10 damage to ALL enemies twice.', { dmgAll: 10, hits: 2 }, ALL, { cost: 2, effect: { dmgAll: 14, hits: 2 }, text: 'Deal 14 damage to ALL enemies twice.' }),
  card('Execrate', 'A', 'R', 1, 'Deal 8 damage. If the enemy is below half health, deal 20 instead.', { dmg: 8, execute: 20 }, A, { cost: 1, effect: { dmg: 12, execute: 26 }, text: 'Deal 12 damage. If the enemy is below half health, deal 26 instead.' }),
  card('Sporocide', 'A', 'R', 3, 'Deal 30 damage.', { dmg: 30 }, A, { cost: 3, effect: { dmg: 40 }, text: 'Deal 40 damage.' }),
  card('Rot Wave', 'A', 'R', 2, 'Deal 12 damage to ALL enemies. Apply 3 ROT to ALL.', { dmgAll: 12, allRot: 3 }, ALL, { cost: 2, effect: { dmgAll: 16, allRot: 4 }, text: 'Deal 16 damage to ALL enemies. Apply 4 ROT to ALL.' }),
  card('Parasite Draw', 'A', 'R', 1, 'Deal 6 damage. Heal 6.', { dmg: 6, heal: 6 }, A, { cost: 1, effect: { dmg: 9, heal: 9 }, text: 'Deal 9 damage. Heal 9.' }),
  card('Shatter Cap', 'A', 'R', 2, 'Deal 8 damage 2 times. Ignore SHELL.', { dmg: 8, hits: 2, pierce: true }, A, { cost: 2, effect: { dmg: 11, hits: 2, pierce: true }, text: 'Deal 11 damage 2 times. Ignore SHELL.' }),
  card('Final Bloom', 'A', 'R', 2, 'Deal damage equal to 6 plus your BLOOM, to ALL enemies.', { dmgAllBloom: 6 }, ALL, { cost: 2, effect: { dmgAllBloom: 10 }, text: 'Deal damage equal to 10 plus your BLOOM, to ALL enemies.' }),
  card('Spore Lance', 'A', 'R', 1, 'Deal 5 damage. Double the enemy\'s SPORE.', { dmg: 5, doubleSpore: true }, A, { cost: 1, effect: { dmg: 8, doubleSpore: true }, text: 'Deal 8 damage. Double the enemy\'s SPORE.' }),
  card('Devour', 'A', 'R', 2, 'Exhaust. Deal 12 damage. Gain 4 REGROWTH.', { dmg: 12, regrowth: 4, exhaust: true }, A, { cost: 2, effect: { dmg: 16, regrowth: 6, exhaust: true }, text: 'Deal 16 damage. Gain 6 REGROWTH.' }),
  card('Thorn Avalanche', 'A', 'R', 2, 'Deal damage to ALL enemies equal to your THORNS plus 3.', { dmgAllThorns: 3 }, ALL, { cost: 2, effect: { dmgAllThorns: 5 }, text: 'Deal damage to ALL enemies equal to your THORNS plus 5.' }),

  // ---- RARE SKILLS ----
  card('Bulwark Cap', 'S', 'R', 2, 'Gain 20 SHELL.', { block: 20 }, SELF, { cost: 2, effect: { block: 28 }, text: 'Gain 28 SHELL.' }),
  card('Mirror Gill', 'S', 'R', 1, 'Gain SHELL equal to all enemies\' intent damage.', { blockIntent: true }, SELF, { cost: 1, effect: { blockIntent: true, block: 4 }, text: 'Gain SHELL equal to all enemies\' intent damage plus 4.' }),
  card('Hibernate', 'S', 'R', 2, 'Gain 10 SHELL. Heal 5.', { block: 10, heal: 5 }, SELF, { cost: 2, effect: { block: 14, heal: 8 }, text: 'Gain 14 SHELL. Heal 8.' }),
  card('Spore Barrier', 'S', 'R', 1, 'Gain 8 SHELL. Apply 2 SPORE to ALL enemies.', { block: 8, allSpore: 2 }, SELF, { cost: 1, effect: { block: 12, allSpore: 3 }, text: 'Gain 12 SHELL. Apply 3 SPORE to ALL enemies.' }),
  card('Root Yourself', 'S', 'R', 1, 'Gain 6 SHELL. Gain 2 THORNS.', { block: 6, thorns: 2 }, SELF, { cost: 1, effect: { block: 9, thorns: 3 }, text: 'Gain 9 SHELL. Gain 3 THORNS.' }),
  card('Adapt', 'S', 'R', 1, 'Exhaust. Gain 2 SHELL for each card in hand.', { blockPerHand: 2, exhaust: true }, SELF, { cost: 1, effect: { blockPerHand: 3, exhaust: true }, text: 'Gain 3 SHELL for each card in hand.' }),
  card('Fear Spores', 'S', 'R', 1, 'Apply 4 WITHER to ALL enemies.', { allWither: 4 }, ALL, { cost: 1, effect: { allWither: 6 }, text: 'Apply 6 WITHER to ALL enemies.' }),

  // ---- RARE RITUALS ----
  card('Deep Roots', 'R', 'R', 2, 'Exhaust. Gain 2 SAP each turn from now on.', { energyPerTurn: 2, exhaust: true }, NONE, { cost: 1, effect: { energyPerTurn: 2, exhaust: true }, text: 'Gain 2 SAP each turn from now on.' }),
  card('Full Bloom', 'R', 'R', 2, 'Gain 6 BLOOM.', { bloom: 6 }, SELF, { cost: 2, effect: { bloom: 9 }, text: 'Gain 9 BLOOM.' }),
  card('Spore Engine', 'R', 'R', 1, 'Exhaust. Draw 2 at the end of each turn.', { drawEndTurn: 2, exhaust: true }, NONE, { cost: 1, effect: { drawEndTurn: 2, exhaust: true }, text: 'Draw 2 at the end of each turn.' }),
  card('Rot Crown', 'R', 'R', 2, 'Apply 5 ROT to ALL enemies.', { allRot: 5 }, ALL, { cost: 2, effect: { allRot: 7 }, text: 'Apply 7 ROT to ALL enemies.' }),
  card('Second Growth', 'R', 'R', 3, 'Heal 12. Gain 8 SHELL.', { heal: 12, block: 8 }, NONE, { cost: 3, effect: { heal: 16, block: 12 }, text: 'Heal 16. Gain 12 SHELL.' }),

  // ---- UNCOMMON RITUALS, SECOND BATCH ----
  card('Mush Muster', 'R', 'U', 1, 'Gain 2 SAP. Draw 1.', { gainEnergy: 2, draw: 1 }, NONE, { cost: 0, effect: { gainEnergy: 2, draw: 2 }, text: 'Gain 2 SAP. Draw 2.' }),
  card('Bracket Bloom', 'R', 'U', 1, 'Gain 2 BLOOM. Draw 1.', { bloom: 2, draw: 1 }, SELF, { cost: 1, effect: { bloom: 3, draw: 1 }, text: 'Gain 3 BLOOM. Draw 1.' }),
  card('Stalk Stare', 'R', 'U', 1, 'Apply 2 WITHER. Draw 1.', { wither: 2, draw: 1 }, A, { cost: 1, effect: { wither: 3, draw: 1 }, text: 'Apply 3 WITHER. Draw 1.' }),
  card('Husk Trade', 'S', 'U', 1, 'Gain 5 SHELL. Gain 1 SAP next turn.', { block: 5, nextEnergy: 1 }, SELF, { cost: 1, effect: { block: 8, nextEnergy: 1 }, text: 'Gain 8 SHELL. Gain 1 SAP next turn.' }),
  card('Rot Tithe', 'R', 'U', 1, 'Apply 2 ROT to ALL enemies.', { allRot: 2 }, ALL, { cost: 1, effect: { allRot: 3 }, text: 'Apply 3 ROT to ALL enemies.' }),

  // ---- COMMON ATTACKS, SECOND BATCH ----
  card('Gnat Swarm', 'A', 'C', 1, 'Deal 1 damage 4 times.', { dmg: 1, hits: 4 }, A, { cost: 1, effect: { dmg: 2, hits: 4 }, text: 'Deal 2 damage 4 times.' }),
  card('Spore Spear', 'A', 'C', 1, 'Deal 6 damage. Apply 1 SPORE.', { dmg: 6, spore: 1 }, A, { cost: 1, effect: { dmg: 8, spore: 2 }, text: 'Deal 8 damage. Apply 2 SPORE.' }),
  card('Crack Cap', 'A', 'C', 1, 'Deal 7 damage. Gain 2 SHELL.', { dmg: 7, block: 2 }, A, { cost: 1, effect: { dmg: 9, block: 4 }, text: 'Deal 9 damage. Gain 4 SHELL.' }),
  card('Worm Turn', 'A', 'C', 0, 'Deal 2 damage. Gain 1 SHELL.', { dmg: 2, block: 1 }, A, { cost: 0, effect: { dmg: 4, block: 2 }, text: 'Deal 4 damage. Gain 2 SHELL.' }),
  card('Ooze Dab', 'S', 'C', 1, 'Gain 3 SHELL. Apply 1 ROT.', { block: 3, rot: 1 }, A, { cost: 1, effect: { block: 5, rot: 2 }, text: 'Gain 5 SHELL. Apply 2 ROT.' }),
  card('Root Bite', 'A', 'C', 1, 'Deal 5 damage. Heal 2.', { dmg: 5, heal: 2 }, A, { cost: 1, effect: { dmg: 7, heal: 3 }, text: 'Deal 7 damage. Heal 3.' }),

  // ---- RARE ATTACKS, SECOND BATCH ----
  card('Capstone Crush', 'A', 'R', 2, 'Deal 18 damage. Apply 2 WITHER.', { dmg: 18, wither: 2 }, A, { cost: 2, effect: { dmg: 24, wither: 3 }, text: 'Deal 24 damage. Apply 3 WITHER.' }),
  card('Spore Bloom Burst', 'A', 'R', 2, 'Deal 4 damage to ALL enemies for each SPORE on them.', { dmgAllSpore: 4 }, ALL, { cost: 2, effect: { dmgAllSpore: 6 }, text: 'Deal 6 damage to ALL enemies for each SPORE on them.' }),
  card('Parasitic Will', 'A', 'R', 1, 'Deal 7 damage. Gain 1 SAP if this kills.', { dmg: 7, energyOnKill: 1 }, A, { cost: 1, effect: { dmg: 10, energyOnKill: 2 }, text: 'Deal 10 damage. Gain 2 SAP if this kills.' }),
  card('Fungal Frenzy', 'A', 'R', 1, 'Deal 3 damage for each card played this turn.', { dmgPerPlay: 3 }, A, { cost: 1, effect: { dmgPerPlay: 5 }, text: 'Deal 5 damage for each card played this turn.' }),

  // ---- RARE SKILLS, SECOND BATCH ----
  card('Mycelium Wall', 'S', 'R', 2, 'Gain 12 SHELL. Gain 4 SHELL next turn.', { block: 12, nextBlock: 4 }, SELF, { cost: 2, effect: { block: 16, nextBlock: 6 }, text: 'Gain 16 SHELL. Gain 6 SHELL next turn.' }),
  card('Spore Sanctuary', 'S', 'R', 2, 'Gain 10 SHELL. Gain 2 REGROWTH. Draw 1.', { block: 10, regrowth: 2, draw: 1 }, SELF, { cost: 2, effect: { block: 14, regrowth: 3, draw: 1 }, text: 'Gain 14 SHELL. Gain 3 REGROWTH. Draw 1.' }),
  card('Cap Toss', 'S', 'R', 1, 'Discard your hand. Draw that many plus 2.', { discardAll: true, drawAfterDiscard: 2 }, NONE, { cost: 0, effect: { discardAll: true, drawAfterDiscard: 3 }, text: 'Discard your hand. Draw that many plus 3.' }),

  // ---- MYTHICS ----
  card('Hollow Heart', 'A', 'M', 3, 'Deal 24 damage. Heal 8. Gain 8 SHELL.', { dmg: 24, heal: 8, block: 8 }, A, { cost: 3, effect: { dmg: 32, heal: 10, block: 10 }, text: 'Deal 32 damage. Heal 10. Gain 10 SHELL.' }),
  card('Eternal Mycelium', 'R', 'M', 2, 'Exhaust. Gain 1 SAP and draw 1 every turn.', { energyPerTurn: 1, drawEndTurn: 1, exhaust: true }, NONE, { cost: 1, effect: { energyPerTurn: 1, drawEndTurn: 1, exhaust: true }, text: 'Gain 1 SAP and draw 1 every turn.' }),
  card('Rotmother\'s Kiss', 'A', 'M', 2, 'Deal 10 damage. Apply 6 ROT.', { dmg: 10, rot: 6 }, A, { cost: 2, effect: { dmg: 14, rot: 8 }, text: 'Deal 14 damage. Apply 8 ROT.' }),
  card('Spore Apocalypse', 'A', 'M', 3, 'Deal 16 damage to ALL enemies. Apply 4 SPORE to ALL.', { dmgAll: 16, allSpore: 4 }, ALL, { cost: 3, effect: { dmgAll: 22, allSpore: 5 }, text: 'Deal 22 damage to ALL enemies. Apply 5 SPORE to ALL.' }),
  card('The Hollow Answers', 'S', 'M', 2, 'Gain 16 SHELL. Gain 4 THORNS. Gain 4 REGROWTH.', { block: 16, thorns: 4, regrowth: 4 }, SELF, { cost: 2, effect: { block: 22, thorns: 6, regrowth: 6 }, text: 'Gain 22 SHELL. Gain 6 THORNS. Gain 6 REGROWTH.' }),

  // ---- MYTHICS, SECOND BATCH ----
  card('Mother Cap', 'S', 'M', 2, 'Gain 8 SHELL for each foe alive.', { blockPerFoe: 8 }, SELF, { cost: 2, effect: { blockPerFoe: 12 }, text: 'Gain 12 SHELL for each foe alive.' }),
  card('Spore Crown', 'R', 'M', 2, 'Apply 3 SPORE and 3 ROT to ALL enemies.', { allSpore: 3, allRot: 3 }, ALL, { cost: 2, effect: { allSpore: 4, allRot: 4 }, text: 'Apply 4 SPORE and 4 ROT to ALL enemies.' }),
  card('Graft Eternal', 'A', 'M', 1, 'Exhaust. Deal 7 damage twice. Gain 7 SHELL.', { dmg: 7, hits: 2, block: 7, exhaust: true }, A, { cost: 1, effect: { dmg: 10, hits: 2, block: 10, exhaust: true }, text: 'Deal 10 damage twice. Gain 10 SHELL.' }),
  card('Compost Crown', 'R', 'M', 1, 'Exhaust. Heal 10. Draw 2.', { heal: 10, draw: 2, exhaust: true }, NONE, { cost: 0, effect: { heal: 14, draw: 3, exhaust: true }, text: 'Heal 14. Draw 3.' }),

  // ---- LATE RARES AND UNCOMMONS ----
  card('Bitter Cap', 'A', 'U', 1, 'Deal 8 damage. Apply 1 ROT.', { dmg: 8, rot: 1 }, A, { cost: 1, effect: { dmg: 11, rot: 2 }, text: 'Deal 11 damage. Apply 2 ROT.' }),
  card('Spore Lattice', 'S', 'U', 1, 'Gain 4 SHELL. Gain 1 THORNS.', { block: 4, thorns: 1 }, SELF, { cost: 1, effect: { block: 7, thorns: 2 }, text: 'Gain 7 SHELL. Gain 2 THORNS.' }),
  card('Fungal Rally', 'R', 'U', 1, 'Draw 1. Gain 1 SAP.', { draw: 1, gainEnergy: 1 }, NONE, { cost: 0, effect: { draw: 2, gainEnergy: 1 }, text: 'Draw 2. Gain 1 SAP.' }),
  card('Night Cap', 'A', 'U', 2, 'Deal 9 damage. Apply 2 WITHER. Draw 1.', { dmg: 9, wither: 2, draw: 1 }, A, { cost: 2, effect: { dmg: 12, wither: 3, draw: 1 }, text: 'Deal 12 damage. Apply 3 WITHER. Draw 1.' }),
  card('Bog Burst', 'A', 'U', 1, 'Deal 5 damage to ALL enemies. Heal 2.', { dmgAll: 5, heal: 2 }, ALL, { cost: 1, effect: { dmgAll: 7, heal: 3 }, text: 'Deal 7 damage to ALL enemies. Heal 3.' }),
  card('Shell Bloom', 'S', 'U', 1, 'Gain SHELL equal to 3 plus your BLOOM.', { blockBloom: 3 }, SELF, { cost: 1, effect: { blockBloom: 5 }, text: 'Gain SHELL equal to 5 plus your BLOOM.' }),
  card('Rust Spore', 'A', 'U', 1, 'Deal 4 damage. Apply 2 ROT. Draw 1.', { dmg: 4, rot: 2, draw: 1 }, A, { cost: 1, effect: { dmg: 6, rot: 3, draw: 1 }, text: 'Deal 6 damage. Apply 3 ROT. Draw 1.' }),
  card('Hunger Root', 'A', 'U', 2, 'Deal 10 damage. Heal 3. Gain 3 SHELL.', { dmg: 10, heal: 3, block: 3 }, A, { cost: 2, effect: { dmg: 13, heal: 4, block: 5 }, text: 'Deal 13 damage. Heal 4. Gain 5 SHELL.' }),
  card('Spore Veil', 'S', 'R', 1, 'Gain 8 SHELL. Gain 2 REGROWTH. Remove ROT from yourself.', { block: 8, regrowth: 2, cleanseRot: true }, SELF, { cost: 1, effect: { block: 12, regrowth: 3, cleanseRot: true }, text: 'Gain 12 SHELL. Gain 3 REGROWTH. Remove ROT from yourself.' }),
  card('Cap Storm', 'A', 'R', 2, 'Deal 6 damage to ALL enemies 3 times.', { dmgAll: 6, hits: 3 }, ALL, { cost: 2, effect: { dmgAll: 8, hits: 3 }, text: 'Deal 8 damage to ALL enemies 3 times.' }),
  card('Rot Ritual', 'R', 'R', 1, 'Apply 4 ROT. Gain 4 SHELL.', { rot: 4, block: 4 }, A, { cost: 1, effect: { rot: 6, block: 6 }, text: 'Apply 6 ROT. Gain 6 SHELL.' }),
  card('Mycelial Might', 'S', 'R', 2, 'Gain 3 SAP next turn. Draw 1.', { nextEnergy: 3, draw: 1 }, NONE, { cost: 1, effect: { nextEnergy: 3, draw: 2 }, text: 'Gain 3 SAP next turn. Draw 2.' }),
  card('Spore Siphon', 'A', 'R', 1, 'Deal 6 damage. Gain 1 SAP if the enemy has SPORE.', { dmg: 6, energyIfSpore: 1 }, A, { cost: 1, effect: { dmg: 9, energyIfSpore: 1 }, text: 'Deal 9 damage. Gain 1 SAP if the enemy has SPORE.' }),
  card('Fungal Fortress', 'S', 'R', 3, 'Gain 24 SHELL. Gain 3 THORNS.', { block: 24, thorns: 3 }, SELF, { cost: 3, effect: { block: 32, thorns: 4 }, text: 'Gain 32 SHELL. Gain 4 THORNS.' }),
  card('Hollow Feast', 'A', 'R', 2, 'Deal 8 damage. If this kills, heal 8.', { dmg: 8, healOnKill: 8 }, A, { cost: 2, effect: { dmg: 11, healOnKill: 12 }, text: 'Deal 11 damage. If this kills, heal 12.' }),
  card('Spore Scribe', 'R', 'R', 1, 'Draw 4. Lose 2 SAP.', { draw: 4, loseEnergy: 2 }, NONE, { cost: 0, effect: { draw: 5, loseEnergy: 1 }, text: 'Draw 5. Lose 1 SAP.' }),

  // ---- TOKENS: the reward fork GRAFT / COMPOST ----
  card('Graft', 'A', 'T', 0, 'Deal 4 damage. Gain 4 SHELL.', { dmg: 4, block: 4 }, A, null, 'graft'),
  card('Compost', 'R', 'T', 0, 'Exhaust. Heal 2. Draw 1.', { heal: 2, draw: 1, exhaust: true }, NONE, null, 'compost'),
];

// Index by id: 'mycelial jab', 'chitin ward+', ...
const BY_ID = new Map();
for (const c of CARDS) {
  const id = c.name.toLowerCase();
  if (!BY_ID.has(id)) BY_ID.set(id, c);
}
export function cardById(id) {
  const base = id.endsWith('+') ? id.slice(0, -1) : id;
  const c = BY_ID.get(base);
  if (!c) throw new Error(`unknown card ${id}`);
  return c;
}
export function cardName(c) {
  return c.name;
}
export function upgraded(c) {
  if (!c.up) return c;
  return { ...c, name: `${c.name}+`, cost: c.up.cost, effect: c.up.effect, text: c.up.text, isUpgraded: true };
}
export function cardPool(rarity) {
  return CARDS.filter((c) => c.rarity === rarity);
}
