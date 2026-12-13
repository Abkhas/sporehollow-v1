// Headless playtest: drives the real Run through the real rules with a greedy autopilot.
// Usage: node sim/playtest.mjs [runs] [firstSeed]
import { Run } from '../game/src/run.js';
import { MAP_ROWS } from '../game/src/map.js';

// A competent-player policy: block when the incoming hit hurts, set up when it is safe,
// otherwise attack the weakest foe.
function playFight(run) {
  const combat = run.combat;
  let guard = 0;
  while (combat === run.combat && !combat.over && guard < 60) {
    guard += 1;
    const playable = combat.hand.map((c, i) => ({ c, i })).filter(({ c }) => run.canPlay(c));
    if (playable.length === 0) break;
    const incoming = run.incomingDamage();
    const player = combat.player;
    const defense = playable.find(({ c }) => c.def.type === 'S');
    const ritual = playable.find(({ c }) => c.def.type === 'R');
    const attack = playable.find(({ c }) => c.def.type === 'A');
    const lethal = incoming >= player.hp + player.block;
    const pressured = incoming >= player.hp * 0.45;
    let choice = null;
    if (defense && (lethal || (pressured && player.block < incoming))) choice = defense;
    else if (ritual && !pressured) choice = ritual;
    else choice = attack ?? ritual ?? defense ?? playable[0];
    const alive = run.aliveFoes();
    const foeIndex = Math.max(0, alive.findIndex((f) => f.hp === Math.min(...alive.map((x) => x.hp))));
    run.playCard(choice.i, foeIndex);
  }
  if (!combat.over) run.endTurn();
}

function pickUpgradable(run) {
  return run.deck.find((c) => !c.def.isUpgraded) ?? null;
}

function playRun(seed) {
  const run = new Run(seed);
  const stats = { fights: 0, turns: 0, maxTurnFight: 0, cards: 0, relics: 0, events: 0, rests: 0, treasures: 0 };
  let guard = 0;
  while (!run.finished && guard < 4000) {
    guard += 1;
    const screen = run.screen;
    if (screen === 'map') {
      const rooms = run.availableRooms();
      if (rooms.length === 0) throw new Error('no rooms available at floor ' + run.floors);
      // Rest when low, elite when healthy (it pays a relic), treasure, then anything.
      const sorted = [...rooms].sort((a, b) => {
        const score = (r) => (r.type === 'rest' && run.hp < run.maxHp * 0.5 ? 5 : 0)
          + (r.type === 'elite' && run.hp > run.maxHp * 0.7 ? 3 : 0)
          + (r.type === 'treasure' ? 2 : 0)
          + (r.type === 'boss' ? 1 : 0);
        return score(b) - score(a);
      });
      run.enterRoom(sorted[0]);
    } else if (screen === 'combat') {
      const combat = run.combat;
      const before = combat.turn;
      playFight(run);
      stats.turns += run.combat ? run.combat.turn - before : 0;
      if (run.combat) stats.maxTurnFight = Math.max(stats.maxTurnFight, run.combat.turn);
      if (!run.finished && run.screen === 'combat' && run.combat.turn === before) throw new Error('stuck in combat turn ' + before);
      if (run.combat?.turn > 200) throw new Error('combat never ends, turn ' + run.combat.turn);
    } else if (screen === 'reward') {
      // Take both GRAFT cards; COMPOST (heal) only when nearly dead, prune when the deck is fat.
      // The fork is exclusive: after one GRAFT card, COMPOST and PRUNE are refused, so the
      // autopilot must not keep asking for them (it would spin on an unchanged state).
      const grafted = (run.reward.grafted ?? []).length > 0;
      if (run.hp < run.maxHp * 0.35 && !grafted) run.compostReward();
      else if (run.hp > run.maxHp * 0.7 && run.deck.length > 14 && run.reward.prunes > 0 && !grafted) {
        run.pruneReward();
        if (run.screen === 'select') run.selectCard(run.deck[0].uid);
      } else run.takeReward(0);
    } else if (screen === 'treasure') {
      run.takeTreasure();
    } else if (screen === 'rest') {
      // At the last rest before the boss, heal unless nearly full.
      const upgradable = pickUpgradable(run);
      if (run.hp < run.maxHp * 0.7 || !upgradable) run.restCompost();
      else {
        run.restGraft();
        if (run.screen === 'select') run.selectCard(upgradable.uid);
      }
    } else if (screen === 'event') {
      run.chooseEvent(0);
      if (run.screen === 'select') {
        const card = run.select.mode === 'upgrade' ? pickUpgradable(run) : run.deck[0];
        if (card) run.selectCard(card.uid);
        else run.cancelSelect();
      }
    } else if (screen === 'select') {
      const card = run.select.mode === 'upgrade' ? pickUpgradable(run) : run.deck[0];
      if (card) run.selectCard(card.uid);
      else run.cancelSelect();
    } else if (screen === 'gameover' || screen === 'victory') {
      break;
    } else {
      throw new Error('unknown screen ' + screen);
    }
    // Track hp bounds every step (over-heal past max is a bug; an event cost that lowers
    // maxHp below the current hp is a balance issue, counted, not a crash).
    if (run.hp > run.maxHp) stats.overMaxHp = Math.max(stats.overMaxHp ?? 0, run.hp - run.maxHp);
    if (run.hp < 0) throw new Error('hp below zero: ' + run.hp);
  }
  if (guard >= 4000) throw new Error('run did not finish');
  return {
    seed,
    result: run.finished,
    floors: run.floors,
    deck: run.deck.length,
    relics: run.relics.length,
    hp: run.hp,
    cardsPlayed: run.stats.cardsPlayed,
    turns: stats.turns,
    overMaxHp: stats.overMaxHp ?? 0,
  };
}

const runs = Number(process.argv[2] ?? 300);
const first = Number(process.argv[3] ?? 1);
const results = [];
const errors = [];
const t0 = Date.now();
for (let i = 0; i < runs; i += 1) {
  const seed = first + i;
  try {
    results.push(playRun(seed));
  } catch (error) {
    errors.push({ seed, error: String(error) });
  }
}
const wins = results.filter((r) => r.result === 'victory');
const losses = results.filter((r) => r.result === 'dead');
const unreached = results.filter((r) => r.result !== 'victory' && r.result !== 'dead');
const floorHist = {};
for (const r of results) floorHist[r.floors] = (floorHist[r.floors] ?? 0) + 1;
const avg = (xs) => xs.length ? (xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(2) : '0';
console.log(JSON.stringify({
  runs,
  ms: Date.now() - t0,
  errors: errors.length,
  firstErrors: errors.slice(0, 5),
  wins: wins.length,
  losses: losses.length,
  unfinished: unreached.length,
  winRate: (wins.length / Math.max(1, results.length)).toFixed(3),
  avgFloors: avg(results.map((r) => r.floors)),
  avgTurns: avg(results.map((r) => r.turns)),
  avgDeck: avg(results.map((r) => r.deck)),
  avgRelics: avg(results.map((r) => r.relics)),
  runsWithOverMaxHp: results.filter((r) => r.overMaxHp > 0).length,
  floorHist,
  maxFloorsPossible: MAP_ROWS,
}, null, 2));
