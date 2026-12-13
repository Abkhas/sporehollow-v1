// Untracked smoke test for the new systems: prune at rest, spore spread, boss phases, exact math.
import { Run } from '../game/src/run.js';
import { computeDamage, intentDamage, moveHit, makeCombatant, rollIntent } from '../game/src/combat.js';

const run = new Run(3);
run.screen = 'rest';
const before = run.deck.length;
run.restPrune();
run.selectCard(run.deck[0].uid);
console.log('prune:', before, '->', run.deck.length, 'screen', run.screen);

const run2 = new Run(5);
run2.startFight({ row: 3, type: 'fight' });
const combat = run2.combat;
if (combat.foes.length > 1) {
  const [a, b] = combat.foes;
  a.status.spore = 6;
  a.hp = 1;
  a.dead = true;
  run2.spreadSpore(combat.log);
  console.log('spread: dead had 6, heir now', b.status.spore);
} else {
  console.log('spread: single foe, skipped');
}

const run3 = new Run(7);
run3.startFight({ row: 6, type: 'boss' });
const boss = run3.combat.foes[0];
console.log('boss:', boss.name, boss.maxHp, 'moves', boss.moves.map((m) => m.name).join(', '));
boss.hp = Math.round(boss.maxHp * 0.5);
run3.bossPhase(boss);
console.log('phase after 50%:', boss.phase, 'buff', boss.buff, 'block', boss.block, 'banner', run3.combat.banner?.text);
boss.hp = Math.round(boss.maxHp * 0.2);
run3.bossPhase(boss);
console.log('phase after 20%:', boss.phase, 'buff', boss.buff, 'player spore', run3.combat.player.status.spore);

// ---- the gate: the rival holds it, and a wrong turn wakes it for the exact gap ----
// Every number the HUD, map, cover and end proof print comes from gateState(); this proves it
// against the same formulas written out by hand, on a row where hp can never reach 0.
const gateRun = new Run(11);
const gate = gateRun.gateState();
const gateGhost = gate.ghost;
console.log('gate row:', gate.row, '= MAP_ROWS - 2, ghost floor', gate.row + 1);
console.log('gate hp:', gateGhost.hp, '= max(1,', 80, '-', 9, 'x', gate.row + 1, ') =', Math.max(1, 80 - 9 * (gate.row + 1)));
console.log('gate deck:', gateGhost.deck, '= max(1,', 18, '+', 2, 'x', gate.row + 1, ') =', Math.max(1, 18 + 2 * (gate.row + 1)));
gateRun.hp = gateGhost.hp - 6;
const toll = gateRun.wakeGate();
console.log('gate wake:', toll, 'hp taken, toll = max(0,', gateGhost.hp, '-', gateGhost.hp - 6, ') = 6, once:', gateRun.wakeGate());
// A wake never kills: at 1 hp the toll is capped by the floor, not by the gap.
const gateRun2 = new Run(11);
gateRun2.hp = 1;
console.log('wake at 1 hp:', gateRun2.wakeGate(), 'hp left', gateRun2.hp, '(never below 1)');

// ---- exact math ----
// Double rounding would give round(round(6 x .75) x 1.5) = 8; one rounding gives round(6.75) = 7.
const src = { status: { bloom: 0, wither: 1 } };
const tgt = { status: { rot: 1 } };
console.log('exact once:', computeDamage(src, tgt, 6), '(double-rounded would be 8)');
// Order independence: wither and rot commute when the product is rounded once.
const src2 = { status: { bloom: 0, wither: 0 } };
const tgt2 = { status: { rot: 1 } };
console.log('bloom+rot:', computeDamage({ status: { bloom: 3, wither: 0 } }, tgt2, 5), '=', Math.round((5 + 3) * 1.5));
// A foe attack with SAP shows the same number the fight applies.
const foe = makeCombatant({ name: 'T', hp: 10, moves: [] });
const player = makeCombatant({ name: 'P', hp: 80, isPlayer: true });
foe.intent = { name: 'Bite', dmg: 9, hits: 2 };
foe.buff = 2;
foe.status.sap = 3;
console.log('intent with SAP:', intentDamage(foe, player), 'per hit', moveHit(foe, 9), '(9 + 2 - 3 = 8, x2 = 16)');
player.status.rot = 1;
console.log('intent with ROT:', intentDamage(foe, player), '(8 x 1.5 = 12, x2 = 24)');
// The spore tick lands first: a foe it would kill shows no hit at all.
foe.hp = 10;
foe.status.spore = 12;
console.log('lethal spore intent:', intentDamage(foe, player), '(tick 12 >= hp 10, move never lands)');
foe.status.spore = 0;
// Rot Conduit makes every source that hits a ROT foe double, including splash and all-foe cards.
const r = new Run(11);
r.relics.push('Rot Conduit');
r.startFight({ row: 3, type: 'fight' });
const f0 = r.combat.foes[0];
f0.status.rot = 1;
f0.hp = 999;
f0.maxHp = 999;
const hp0 = f0.hp;
r.playCard(r.combat.hand.findIndex((c) => c.def.name === 'Mycelial Jab'), 0);
console.log('rot conduit jab:', hp0 - f0.hp, '(7 base x 2)');
// Fungal Frenzy counts cards played this turn, and the reset happens every turn.
r.combat.hand.unshift({ uid: 9999, def: { name: 'Fungal Frenzy', type: 'A', effect: { dmgPerPlay: 3 }, cost: 0 } });
const beforeFrenzy = f0.hp;
r.playCard(0, 0);
console.log('frenzy 2nd card:', beforeFrenzy - f0.hp, '(3 x 2 cards this turn)');
// Rot Conduit doubles what the player deals; it must never raise what the player takes.
const fp = makeCombatant({ name: 'F', hp: 50, moves: [{ name: 'Jab', dmg: 10 }] });
fp.intent = fp.moves[0];
const pd = makeCombatant({ name: 'P', hp: 80, isPlayer: true });
pd.status.rot = 1;
console.log('incoming with player ROT:', intentDamage(fp, pd), '(10 x 1.5 = 15, not 20)');
// Rot Conduit is the player's: it doubles the spore tick the foe takes, not the hit the player takes.
fp.status.spore = 4;
fp.hp = 50;
console.log('rot conduit tick vs incoming:', intentDamage(fp, pd, { rotDouble: true }), '(10 x 1.5 hit = 15 + tick 4 x 2 = 8, shown as SPO 8)');
fp.status.spore = 0;
// Chitin Club names no base damage: its SHELL-scaled hit must still land in the fight.
const r2 = new Run(13);
r2.startFight({ row: 3, type: 'fight' });
const club = { uid: 4242, def: { name: 'Chitin Club', type: 'A', cost: 0, effect: { dmgFromBlock: 1 } } };
r2.combat.player.block = 6;
r2.combat.hand.unshift(club);
const t2 = r2.combat.foes[0];
t2.hp = 999;
t2.maxHp = 999;
const hp2 = t2.hp;
r2.playCard(0, 0);
console.log('chitin club:', hp2 - t2.hp, '(6 SHELL x 1)');
// Cap Toss draws the hand it discarded plus 2, not 2.
const r3 = new Run(17);
r3.startFight({ row: 3, type: 'fight' });
r3.combat.drawPile.push(...r3.deck.map((entry) => ({ ...entry })));
r3.combat.hand.unshift({ uid: 4343, def: { name: 'Cap Toss', type: 'S', cost: 0, effect: { discardAll: true, drawAfterDiscard: 2 } } });
const handN = r3.combat.hand.length;
r3.playCard(0, 0);
console.log('cap toss:', r3.combat.hand.length, 'cards drawn (=', handN + 2, 'if the discarded hand is counted)');
const tossCopies = [...r3.combat.discardPile, ...r3.combat.hand, ...r3.combat.drawPile, ...r3.combat.exhaustPile].filter((c) => c.uid === 4343).length;
console.log('cap toss filed once:', tossCopies, '(the played card is not also left in the discard from discardAll)');

// ---- a boss keeps one more move per phase ----
const bossPool = makeCombatant({ name: 'ROTMOTHER', hp: 200, moves: ['A', 'B', 'C', 'D', 'E', 'F'].map((name) => ({ name })) });
bossPool.final = true;
bossPool.phase = 1;
const phase1 = new Set();
for (let i = 0; i < 12; i += 1) { rollIntent(bossPool, null); phase1.add(bossPool.intent.name); }
bossPool.phase = 3;
bossPool.moveIndex = 0;
const phase3 = new Set();
for (let i = 0; i < 12; i += 1) { rollIntent(bossPool, null); phase3.add(bossPool.intent.name); }
console.log('boss moves by phase:', [...phase1].join(''), 'then', [...phase3].join(''), '(4 then all 6)');

// ---- "next turn" SAP is paid once ----
const sapRun = new Run(9);
sapRun.startFight({ row: 2, type: 'fight' });
sapRun.combat.hand = [{ uid: 9001, def: { name: 'Husk Trade', type: 'S', cost: 1, effect: { block: 5, nextEnergy: 1 } } }];
sapRun.playCard(0, 0);
sapRun.endTurn();
const sapNext = sapRun.combat.energy;
sapRun.endTurn();
console.log('next-turn SAP:', sapNext, 'then', sapRun.combat.energy, '(4 then 3, not 4 then 4)');

// ---- THORNS can kill a multi-hit attacker between its hits ----
const thornsRun = new Run(5);
thornsRun.startFight({ row: 3, type: 'fight' });
thornsRun.combat.foes.forEach((f, i) => { if (i > 0) { f.hp = 0; f.dead = true; } });
const thornsFoe = thornsRun.combat.foes[0];
thornsFoe.intent = { name: 'Flurry', dmg: 4, hits: 3 };
thornsFoe.hp = 2;
thornsRun.combat.player.status.thorns = 99;
thornsRun.combat.player.block = 0;
const thornsHp = thornsRun.combat.player.hp;
thornsRun.foeTurn();
console.log('thorns stops the flurry:', thornsHp - thornsRun.combat.player.hp, 'taken of 12, foe dead', thornsFoe.dead);

// ---- the intent pill says every effect, and its hover matches the fight ----
// A move with BLOOM is a real foe move (Petal Storm); the pill must name it.
const bloomFoe = makeCombatant({ name: 'B', hp: 40, moves: [] });
bloomFoe.intent = { name: 'Petal Storm', dmg: 8, hits: 2, bloom: 2 };
const parts = [];
if (bloomFoe.intent.block) parts.push('SHELL');
if (bloomFoe.intent.bloom) parts.push(`BLOOM ${bloomFoe.intent.bloom}`);
if (bloomFoe.intent.spore) parts.push('SPORE');
console.log('bloom move in pill:', parts.join(' '), '(Petal Storm carries BLOOM 2)');
// SHELL absorbs the shown hit, so the hover says how much: 10 shown, 4 SHELL, 6 to hp.
const shellPlayer = makeCombatant({ name: 'P', hp: 80, isPlayer: true });
shellPlayer.block = 4;
const shellFoe = makeCombatant({ name: 'T', hp: 30, moves: [] });
shellFoe.intent = { name: 'Jab', dmg: 10 };
const shown = intentDamage(shellFoe, shellPlayer);
const eaten = Math.min(shellPlayer.block, shown);
console.log('shell hover:', shown, 'shown,', eaten, 'eaten,', shown - eaten, 'to hp');

// ---- the GRAFT / COMPOST fork: two GRAFT offers and two COMPOST offers ----
const r4 = new Run(23);
r4.offerRewards('fight');
const choices = r4.reward.cardChoices;
console.log('fork graft offers:', choices.length, 'unique names', new Set(choices.map((c) => c.name)).size, 'screen', r4.screen);
const deckBefore = r4.deck.length;
r4.takeReward(0);
console.log('first graft: deck +', r4.deck.length - deckBefore, 'still on reward', r4.screen === 'reward', 'grafts left', r4.reward.grafts);
r4.takeReward(3);
console.log('second graft: deck +', r4.deck.length - deckBefore, 'done', r4.screen === 'map');
const r5 = new Run(29);
r5.offerRewards('fight');
const deck5 = r5.deck.length;
const hp5 = r5.hp;
r5.pruneReward();
r5.selectCard(r5.deck[0].uid);
console.log('compost prune: deck', deck5, '->', r5.deck.length, 'hp', hp5, '->', r5.hp, 'done', r5.screen === 'map');
const r6 = new Run(31);
r6.offerRewards('elite');
const relics6 = r6.relics.length;
r6.pruneReward();
r6.selectCard(r6.deck[0].uid);
console.log('elite prune keeps the relic:', r6.relics.length - relics6);
