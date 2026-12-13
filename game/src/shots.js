// The screenshot scenes behind ?shot=cover|map|boss|fork. Each one builds a real Run and moves it
// through the real rules (startFight, playCard, offerRewards, the map), so the frame is what the
// game itself renders, and the same seed always gives the same frame.
import { Run } from './run.js';
import { CARDS } from './cards.js';
import { RELICS } from './relics.js';
import { EVENTS } from './events.js';
import { cardDamage, makeCombatant, rollIntent } from './combat.js';
import { FOES } from './foes.js';
import { Rng } from './rng.js';

function baseApp(run) {
  return { mode: 'run', run, hover: -1, selectedCard: -1, selectedFoe: 0, toast: '', overlay: null, proof: false };
}

function giveRelics(run, names) {
  for (const name of names) if (!run.relics.includes(name)) run.relics.push(name);
}

let extraUid = 9000;
function addCard(run, name) {
  const def = CARDS.find((c) => c.name === name);
  if (def) run.deck.push({ uid: extraUid++, def });
}

function floatOn(run, target, amount, kind, ttl = 6) {
  run.combat.floats.push({ target: target ? target.id : null, amount, kind, ttl });
}

/**
 * Build the app state for a named scene and return it. Unknown names fall back to the cover.
 */
export function stageShot(name, seed) {
  if (name === 'title') {
    return { mode: 'title', run: null, hover: -1, selectedCard: -1, selectedFoe: 0, toast: '', overlay: null, proof: false };
  }

  if (name === 'event') {
    const run = new Run(seed + 17);
    run.hp = 52;
    run.event = EVENTS[0];
    // A real position: an event is reached from the map, never from floor 0.
    run.current = { row: 2, col: 0 };
    run.floors = 3;
    run.screen = 'event';
    return baseApp(run);
  }

  if (name === 'treasure') {
    const run = new Run(seed + 19);
    run.hp = 40;
    // A cache is found on the road, not at the entrance.
    run.current = { row: 3, col: 1 };
    run.floors = 4;
    run.reward = { relics: [RELICS[0]] };
    run.screen = 'treasure';
    return baseApp(run);
  }

  if (name === 'hand') {
    const run = new Run(seed + 23);
    giveRelics(run, ['Hollow Lantern', 'Small Lantern', 'Marrow Spool']);
    // A mid-run fight: the road track and floor count match the row it stands in.
    run.current = { row: 2, col: 0 };
    run.floors = 3;
    run.startFight({ row: 2, type: 'fight' });
    run.combat.hand.length = 0;
    // Six cards: a full table, and no card hides its neighbour's name.
    for (const def of CARDS.filter((c) => c.rarity !== 'T').slice(0, 6)) run.combat.hand.push({ uid: 9000 + run.combat.hand.length, def });
    return baseApp(run);
  }

  if (name === 'map') {
    const run = new Run(seed + 7);
    giveRelics(run, ['Spore Sack', 'Bent Fork', 'Chitin Chip', 'Marrow Spool']);
    for (let r = 0; r < 3; r += 1) {
      const room = run.map.rows[r][0];
      room.taken = true;
      run.current = { row: r, col: 0 };
      run.floors = r + 1;
    }
    run.hp = 51;
    run.screen = 'map';
    return baseApp(run);
  }

  if (name === 'boss') {
    const run = new Run(seed + 3);
    giveRelics(run, ['Hollow Crown', 'Bloom Engine', 'Rotmother Idol', 'Chitin Heart', 'Marrow Spool', 'Rot Conduit']);
    run.maxHp = 84;
    run.hp = 84;
    run.deck.push({ uid: extraUid++, def: CARDS.find((c) => c.name === 'Spore Apocalypse') });
    run.deck.push({ uid: extraUid++, def: CARDS.find((c) => c.name === 'The Hollow Answers') });
    run.startFight({ row: 6, type: 'boss' });
    const boss = run.combat.foes[0];
    boss.hp = Math.round(boss.maxHp * 0.62);
    boss.status.spore = 6;
    run.floors = 7;
    boss.status.wither = 2;
    run.combat.player.hp = 57;
    run.combat.player.block = 24;
    run.combat.player.status.bloom = 3;
    run.combat.player.status.regrowth = 2;
    run.combat.energy = 3;
    run.screen = 'combat';
    floatOn(run, boss, 24, 'hit');
    return baseApp(run);
  }

  if (name === 'end' || name === 'victory') {
    const run = new Run(seed + 9);
    giveRelics(run, ['Spore Sack', 'Bent Fork', 'Chitin Chip', 'Marrow Spool', 'Hollow Crown', 'Bloom Engine']);
    run.floors = 7;
    run.stats.cardsPlayed = 148;
    run.stats.fights = 11;
    run.hp = name === 'victory' ? 23 : 0;
    for (const card of ['Spore Apocalypse', 'The Hollow Answers', 'Rot Kiss', 'Shelf Stack', 'Hollow Puncture', 'Spore Storm']) {
      run.deck.push({ uid: extraUid++, def: CARDS.find((c) => c.name === card) });
    }
    run.screen = name === 'victory' ? 'victory' : 'gameover';
    run.finished = run.screen;
    const app = baseApp(run);
    // The end proof carries the spec strip too: the counts are what the run was made of.
    app.proof = true;
    return app;
  }

  if (name === 'rest') {
    const run = new Run(seed + 11);
    giveRelics(run, ['Spore Sack', 'Bent Fork']);
    run.hp = 46;
    run.current = { row: 5, col: 0 };
    run.floors = 6;
    run.screen = 'rest';
    return baseApp(run);
  }

  if (name === 'prune') {
    const run = new Run(seed + 13);
    run.hp = 46;
    // A mid-run deck: big enough that a fixed grid would hide cards.
    for (const def of CARDS.filter((c) => c.rarity !== 'T').slice(0, 34)) addCard(run, def.name);
    // A real position, so the HUD floor reads where this run actually stands.
    run.current = { row: 3, col: 0 };
    run.floors = 4;
    run.restPrune();
    return baseApp(run);
  }

  if (name === 'fork' || name === 'fork-open') {
    const run = new Run(seed + 5);
    giveRelics(run, ['Spore Sack', 'Sour Cap', 'Bloom Jar', 'Wet Bark']);
    run.hp = 44;
    run.current = { row: 4, col: 0 };
    run.floors = 5;
    run.offerRewards('elite');
    // fork-open keeps the undecided frame, to check the live fork before any pick.
    if (name === 'fork-open') return baseApp(run);
    // Stage the decision itself, through the real rules: take both GRAFT cards (which settles
    // the branch and ends the reward), then hold the frame on that same settled fork so the
    // deleted COMPOST future is visible next to the branch that was taken.
    const fork = run.reward;
    run.takeReward(0);
    run.takeReward(1);
    run.reward = fork;
    run.screen = 'reward';
    return baseApp(run);
  }

  // cover: the whole loop in one frame. A real mid-run elite fight, then the fork it leads to
  // priced at offer time and settled by taking both GRAFT cards through the real rules, so the
  // deleted COMPOST future is the game's own state, not a drawing.
  const run = new Run(seed);
  giveRelics(run, ['Spore Sack', 'Bent Fork', 'Chitin Chip', 'Bloom Jar', 'Marrow Spool', 'Rot Bottle']);
  addCard(run, 'Spore Storm');
  addCard(run, 'Rot Kiss');
  // The road track lights rows up to the one the run stands in: floor 5 is row 4.
  run.current = { row: 4, col: 0 };
  // A wounded mid-run: the fork's two branches must price differently on the cover.
  run.hp = 57;
  run.startFight({ row: 4, type: 'elite' });
  run.floors = 5;
  run.combat.maxEnergy = 4;
  // A full crowd: the elite the row rolled plus minions up to three foes.
  const minions = FOES.filter((f) => f.tier === 'minion');
  const rng2 = new Rng(`cover:${seed}`);
  while (run.combat.foes.length < 3) {
    const taken = new Set(run.combat.foes.map((f) => f.name));
    const free = minions.filter((f) => !taken.has(f.name));
    const spec = free[rng2.int(0, free.length - 1)];
    const hp = Math.round(spec.hp[0] * 1.4);
    const foe = makeCombatant({ name: spec.name, hp, maxHp: hp, art: spec.art, moves: spec.moves.map((m) => ({ ...m })), tier: spec.tier });
    rollIntent(foe, rng2);
    run.combat.foes.push(foe);
  }
  const playable = run.combat.hand.map((c, i) => ({ c, i })).filter(({ c }) => run.canPlay(c));
  const attack = playable.find(({ c }) => c.def.type === 'A') ?? playable[0];
  if (attack) run.playCard(attack.i, 0);
  const next = run.combat.hand.map((c, i) => ({ c, i })).find(({ c }) => run.canPlay(c));
  if (next) run.playCard(next.i, 0);
  run.combat.energy = 2;
  run.combat.player.block = Math.max(run.combat.player.block, 9);
  run.combat.player.status.bloom = 2;
  run.combat.player.status.thorns = 2;
  run.combat.foes.forEach((foe, i) => {
    foe.status.spore = 3 + i;
    if (i === 1) foe.status.rot = 2;
    if (i === 2) foe.status.wither = 1;
  });
  // A two-digit count on a long name: the chip must fit "REGROWTH 12", not overlap it.
  run.combat.player.status.regrowth = 12;
  // The floating hit is the real number the hand's first attack would deal, not a decoration.
  const attackCard = run.combat.hand.find((c) => c.def.type === 'A');
  const amount = attackCard
    ? cardDamage(run.combat.player, attackCard.def, run.combat.foes[0], { attackBonus: run.hasRelic('Sour Cap') ? 1 : 0, rotDouble: run.hasRelic('Rot Conduit') })
    : null;
  if (amount) floatOn(run, run.combat.foes[0], amount, 'hit');
  if (run.combat.foes[1]) floatOn(run, run.combat.foes[1], 5, 'block');
  // The fork: priced once at the offer (from the hp this fight leaves), then settled by taking
  // both GRAFT cards. The reward object goes back so the frame keeps the frozen prices, the
  // TAKEN rows and the struck COMPOST future while the fight stays on screen.
  run.hp = Math.max(1, run.combat.player.hp);
  run.offerRewards('elite');
  const fork = run.reward;
  run.takeReward(0);
  run.takeReward(1);
  run.reward = fork;
  run.screen = 'reward';
  const app = baseApp(run);
  app.mode = 'cover';
  if (name === 'guide') app.overlay = 'guide';
  if (name === 'ledger') app.overlay = 'ledger';
  // The deck overlay with a mid-run deck, to check it shows every card.
  if (name === 'deck') {
    for (const def of CARDS.filter((c) => c.rarity !== 'T').slice(0, 34)) addCard(run, def.name);
    app.overlay = 'deck';
  }
  return app;
}
