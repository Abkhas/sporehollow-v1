// The 36 foes of SPOREHOLLOW and its final boss, ROTMOTHER. Each foes has an intent table: a
// list of moves cycled (or rolled) each turn, each move showing what it will do next turn, so the
// player plans around it. Fields: name, tier (minion elite boss), hp, moves, art.
// A move: { name, dmg, hits, block, spore, rot, wither, heal, buff, text }.
export const FOES = [
  // ---- MINIONS (1-12) ----
  { name: 'Spore Grub', tier: 'minion', hp: [18, 23], art: 'grub', moves: [
    { name: 'Nibble', dmg: 5 }, { name: 'Nibble', dmg: 5 }, { name: 'Squirm', block: 4, dmg: 3 } ] },
  { name: 'Gill Mite', tier: 'minion', hp: [14, 18], art: 'mite', moves: [
    { name: 'Pinch', dmg: 4, hits: 2 }, { name: 'Burrow', block: 6 } ] },
  { name: 'Cap Crawler', tier: 'minion', hp: [22, 27], art: 'crawler', moves: [
    { name: 'Latch', dmg: 6, wither: 1 }, { name: 'Skitter', block: 5, dmg: 2 } ] },
  { name: 'Bog Leech', tier: 'minion', hp: [20, 25], art: 'leech', moves: [
    { name: 'Drain', dmg: 5, heal: 4 }, { name: 'Coil', block: 4 } ] },
  { name: 'Husk Rat', tier: 'minion', hp: [16, 20], art: 'rat', moves: [
    { name: 'Gnaw', dmg: 3, hits: 3 }, { name: 'Screech', wither: 2 } ] },
  { name: 'Spore Bat', tier: 'minion', hp: [15, 19], art: 'bat', moves: [
    { name: 'Flit', block: 8 }, { name: 'Bite', dmg: 7 } ] },
  { name: 'Mold Slime', tier: 'minion', hp: [26, 32], art: 'slime', moves: [
    { name: 'Ooze', dmg: 8 }, { name: 'Split', block: 6, heal: 3 } ] },
  { name: 'Chitin Beetle', tier: 'minion', hp: [24, 30], art: 'beetle', moves: [
    { name: 'Ram', dmg: 9 }, { name: 'Shell Up', block: 10 } ] },
  { name: 'Glow Worm', tier: 'minion', hp: [13, 17], art: 'worm', moves: [
    { name: 'Flash', spore: 3 }, { name: 'Wriggle', dmg: 4, block: 3 } ] },
  { name: 'Root Knot', tier: 'minion', hp: [28, 34], art: 'knot', moves: [
    { name: 'Constrict', dmg: 4, wither: 1 }, { name: 'Bind', block: 8, dmg: 3 } ] },
  { name: 'Fungal Tick', tier: 'minion', hp: [12, 15], art: 'tick', moves: [
    { name: 'Pierce', dmg: 6, pierce: true }, { name: 'Swell', block: 4 } ] },
  { name: 'Wisp Cap', tier: 'minion', hp: [18, 22], art: 'wisp', moves: [
    { name: 'Hex', rot: 2 }, { name: 'Flicker', dmg: 6 } ] },

  // ---- ELITES (13-28) ----
  // The three elites the deep hollow is known by.
  { name: 'HEDGEWRIGHT', tier: 'elite', hp: [74, 80], art: 'warden', moves: [
    { name: 'Gate Slam', dmg: 16 }, { name: 'Bar the Way', block: 14 }, { name: 'Spore Toll', dmg: 8, spore: 3 } ] },
  { name: 'Rot Priest', tier: 'elite', hp: [68, 74], art: 'priest', moves: [
    { name: 'Rot Sermon', rot: 3 }, { name: 'Censer', dmg: 13 }, { name: 'Chant', block: 10, heal: 5 } ] },
  { name: 'Husk Matron', tier: 'elite', hp: [80, 88], art: 'matron', moves: [
    { name: 'Crush', dmg: 18 }, { name: 'Brood', block: 8, heal: 6 }, { name: 'Screech', wither: 3, dmg: 5 } ] },
  { name: 'Spore Hound', tier: 'elite', hp: [62, 68], art: 'hound', moves: [
    { name: 'Maul', dmg: 7, hits: 2 }, { name: 'Howl', buff: 2 }, { name: 'Pounce', dmg: 14 } ] },
  { name: 'Mire Toad', tier: 'elite', hp: [86, 92], art: 'toad', moves: [
    { name: 'Tongue', dmg: 12 }, { name: 'Croak', block: 12, regrowth: 3 }, { name: 'Swallow', dmg: 20 } ] },
  { name: 'Carrion Mold', tier: 'elite', hp: [70, 76], art: 'carrion', moves: [
    { name: 'Digest', dmg: 10, heal: 6 }, { name: 'Spread', spore: 4 }, { name: 'Harden', block: 16 } ] },
  { name: 'Thorn Sentinel', tier: 'elite', hp: [78, 84], art: 'sentinel', moves: [
    { name: 'Thorn Barrage', dmg: 5, hits: 3 }, { name: 'Brace', block: 18, thorns: 3 }, { name: 'Impale', dmg: 15 } ] },
  { name: 'Bloom Widow', tier: 'elite', hp: [66, 72], art: 'widow', moves: [
    { name: 'Silk', wither: 2, spore: 2 }, { name: 'Venom', dmg: 9, rot: 2 }, { name: 'Skitter', block: 10 } ] },
  { name: 'Bog Colossus', tier: 'elite', hp: [98, 106], art: 'colossus', moves: [
    { name: 'Quake', dmg: 22 }, { name: 'Mud Pit', block: 12, wither: 2 }, { name: 'Sink', dmg: 8, hits: 2 } ] },
  { name: 'Spore Knight', tier: 'elite', hp: [82, 90], art: 'knight', moves: [
    { name: 'Lance', dmg: 17 }, { name: 'Guard', block: 15, dmg: 5 }, { name: 'Charge', dmg: 24 } ] },
  { name: 'Mold Abbot', tier: 'elite', hp: [72, 78], art: 'abbot', moves: [
    { name: 'Benediction', heal: 8, block: 8 }, { name: 'Smite', dmg: 14 }, { name: 'Prayer', buff: 2 } ] },
  { name: 'KILNBOUND', tier: 'elite', hp: [76, 82], art: 'rust', moves: [
    { name: 'Corrode', dmg: 6, wither: 2 }, { name: 'Flake', block: 12 }, { name: 'Oxide', dmg: 16, rot: 1 } ] },
  { name: 'Hollow Stag', tier: 'elite', hp: [84, 92], art: 'stag', moves: [
    { name: 'Antler', dmg: 8, hits: 2 }, { name: 'Stomp', dmg: 18 }, { name: 'Bellow', buff: 3 } ] },
  { name: 'Veil Cap', tier: 'elite', hp: [64, 70], art: 'veil', moves: [
    { name: 'Dazzle', spore: 5 }, { name: 'Slash', dmg: 13 }, { name: 'Fade', block: 14 } ] },
  { name: 'Grub Tyrant', tier: 'elite', hp: [92, 100], art: 'tyrant', moves: [
    { name: 'Devour', dmg: 20 }, { name: 'Regurgitate', heal: 8, spore: 2 }, { name: 'Lash', dmg: 6, hits: 2 } ] },
  { name: 'SKYPOST', tier: 'elite', hp: [60, 66], art: 'oracle', moves: [
    { name: 'Foresee', block: 10, buff: 1 }, { name: 'Doom', dmg: 11, rot: 2 }, { name: 'Riddle', wither: 3 } ] },

  // ---- BOSSES (29-35) ----
  { name: 'The First Cap', tier: 'boss', hp: [120, 120], art: 'firstcap', gateway: true, moves: [
    { name: 'Cap Slam', dmg: 14 }, { name: 'Spore Burst', dmg: 6, hits: 2, spore: 2 }, { name: 'Grow', block: 12, buff: 2 } ] },
  { name: 'Mire Sovereign', tier: 'boss', hp: [140, 140], art: 'sovereign', gateway: true, moves: [
    { name: 'Royal Decay', dmg: 18 }, { name: 'Mire Wave', dmg: 9, wither: 2 }, { name: 'Crown', block: 16, heal: 6 } ] },
  { name: 'Chitin Lord', tier: 'boss', hp: [150, 150], art: 'chitinlord', gateway: true, moves: [
    { name: 'Carapace', block: 20 }, { name: 'Mandible', dmg: 21 }, { name: 'Swarm', dmg: 5, hits: 3 } ] },
  { name: 'Mycelium King', tier: 'boss', hp: [135, 135], art: 'king', gateway: true, moves: [
    { name: 'Court', spore: 4 }, { name: 'Scepter', dmg: 19 }, { name: 'Regrow', heal: 10, block: 10 } ] },
  { name: 'The Hollow Bell', tier: 'boss', hp: [130, 130], art: 'bell', gateway: true, moves: [
    { name: 'Toll', dmg: 10, wither: 2 }, { name: 'Resonance', dmg: 7, hits: 3 }, { name: 'Peal', block: 18 } ] },
  { name: 'Spore Titan', tier: 'boss', hp: [160, 160], art: 'titan', gateway: true, moves: [
    { name: 'Crush', dmg: 24 }, { name: 'Sunder', dmg: 12, rot: 2 }, { name: 'Titan Hide', block: 22 } ] },
  { name: 'Bloom Empress', tier: 'boss', hp: [145, 145], art: 'empress', gateway: true, moves: [
    { name: 'Petal Storm', dmg: 8, hits: 2, bloom: 2 }, { name: 'Command', buff: 3, block: 8 }, { name: 'Wrath', dmg: 25 } ] },

  // ---- FINAL BOSS ----
  { name: 'ROTMOTHER', tier: 'boss', hp: [200, 200], art: 'rotmother', final: true, moves: [
    { name: 'Rot Caress', dmg: 10, rot: 2 }, { name: 'Mother\'s Spores', dmg: 5, hits: 3, spore: 2 }, { name: 'Embrace', dmg: 18 }, { name: 'Regrow the Hollow', block: 14, heal: 8 }, { name: 'Birth', buff: 3, dmg: 8 } ] },
];

export function foesOfTier(tier) {
  return FOES.filter((f) => f.tier === tier);
}

export const BOSS = FOES.find((f) => f.final);
