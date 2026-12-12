// The 36 relics of SPOREHOLLOW. Each is a small, permanent rule change checked by combat.js at
// the hook named in its text. Rarity: C common, U uncommon, R rare.
export const RELICS = [
  { name: 'Spore Sack', rarity: 'C', text: 'At the start of each combat, gain 4 SHELL.', art: 'sack' },
  { name: 'Bent Fork', rarity: 'C', text: 'At the start of each combat, apply 1 SPORE to ALL enemies.', art: 'fork' },
  { name: 'Damp Moss', rarity: 'C', text: 'At the start of each combat, gain 2 REGROWTH.', art: 'moss' },
  { name: 'Chitin Chip', rarity: 'C', text: 'At the start of each combat, gain 2 THORNS.', art: 'chip' },
  { name: 'Small Lantern', rarity: 'C', text: 'At the start of each combat, draw 1 extra card.', art: 'lantern' },
  { name: 'Root Ring', rarity: 'C', text: 'Whenever you gain SHELL, gain 1 more.', art: 'ring' },
  { name: 'Sour Cap', rarity: 'C', text: 'Attacks deal 1 more damage.', art: 'cap' },
  { name: 'Bog Pearl', rarity: 'C', text: 'At the end of each combat, heal 3.', art: 'pearl' },
  { name: 'Gill Comb', rarity: 'C', text: 'At the end of each turn, gain 2 SHELL.', art: 'comb' },
  { name: 'Tiny Bell', rarity: 'C', text: 'Gain 1 extra SAP on the first turn of each combat.', art: 'bell' },
  { name: 'Twisted Stalk', rarity: 'U', text: 'At the start of each combat, gain 1 BLOOM.', art: 'stalk' },
  { name: 'Wet Bark', rarity: 'U', text: 'At the start of each combat, gain 8 SHELL.', art: 'bark' },
  { name: 'Spore Prism', rarity: 'U', text: 'SPORE deals 1 more damage when it triggers.', art: 'prism' },
  { name: 'Rot Bottle', rarity: 'U', text: 'Whenever you apply ROT, apply 1 more.', art: 'bottle' },
  { name: 'Bloom Jar', rarity: 'U', text: 'Whenever you gain BLOOM, gain 1 more.', art: 'jar' },
  { name: 'Hollow Needle', rarity: 'U', text: 'The first card you play each turn costs 1 less energy (min 0).', art: 'needle' },
  { name: 'Marrow Spool', rarity: 'U', text: 'At the start of each turn, draw 1 extra card.', art: 'spool' },
  { name: 'Beetle Shell', rarity: 'U', text: 'At the end of each turn, keep 3 of your SHELL.', art: 'shell' },
  { name: 'Fungal Clock', rarity: 'U', text: 'Every 3rd turn, gain 2 extra SAP.', art: 'clock' },
  { name: 'Wither Fang', rarity: 'U', text: 'Enemies start each combat with 1 WITHER.', art: 'fang' },
  { name: 'Mycelium Map', rarity: 'U', text: 'Elite rooms heal you 5 more after the fight.', art: 'map' },
  { name: 'Compost Bin', rarity: 'U', text: 'Whenever a card is exhausted, gain 2 SHELL.', art: 'bin' },
  { name: 'Dew Drop', rarity: 'U', text: 'Healing you gain is 2 more.', art: 'dew' },
  { name: 'Thorn Crown', rarity: 'U', text: 'THORNS deal 2 more damage.', art: 'crown' },
  { name: 'Rotmother Idol', rarity: 'R', text: 'At the start of each combat, apply 3 ROT to ALL enemies.', art: 'idol' },
  { name: 'Hollow Crown', rarity: 'R', text: 'At the start of each combat, gain 2 SAP on your first turn.', art: 'hcrown' },
  { name: 'Spore Heart', rarity: 'R', text: 'Each turn, gain 1 SPORE on ALL enemies at the start.', art: 'heart' },
  { name: 'Ancient Gill', rarity: 'R', text: 'At the start of each combat, gain 2 HASTE.', art: 'gill' },
  { name: 'Rot Conduit', rarity: 'R', text: 'ROT makes enemies take 100% more damage instead of 50%.', art: 'conduit' },
  { name: 'Bloom Engine', rarity: 'R', text: 'At the start of each turn, gain 1 BLOOM.', art: 'engine' },
  { name: 'Hollow Lantern', rarity: 'R', text: 'Draw 2 extra cards on the first turn of each combat.', art: 'hlantern' },
  { name: 'Fungal Godmoss', rarity: 'R', text: 'At the start of each combat, gain 10 SHELL.', art: 'godmoss' },
  { name: 'Sporeburst', rarity: 'R', text: 'Whenever an enemy dies, deal 6 damage to ALL enemies.', art: 'burst' },
  { name: 'Chitin Heart', rarity: 'R', text: 'At the end of each turn, gain SHELL equal to your THORNS.', art: 'cheart' },
  { name: 'Rot Seal', rarity: 'R', text: 'Elites and the boss start with 2 WITHER.', art: 'seal' },
  { name: 'Eternal Cap', rarity: 'R', text: 'At the start of each combat, gain 1 of each status: SHELL 6, BLOOM 1, REGROWTH 2.', art: 'ecap' },
];

export function relicByName(name) {
  return RELICS.find((r) => r.name === name) ?? null;
}
