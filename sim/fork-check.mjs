// Reconciles the fork's printed prices with what the rules actually pay: for many seeds and
// many states, take each branch and compare the result with reward.prices, the numbers the
// frame shows. Any mismatch is a lying frame.
import { Run } from '../game/src/run.js';

let bad = 0;
let n = 0;
const fail = (msg) => { bad += 1; if (bad <= 12) console.log('MISMATCH', msg); };

for (let s = 1; s <= 400; s += 1) {
  const hp = 20 + (s * 7) % 61;
  const floors = 1 + (s % 7);
  const kind = s % 3 === 0 ? 'elite' : 'fight';
  const mk = () => {
    const r = new Run(s);
    r.hp = hp;
    r.floors = floors;
    // A mid-run deck, so pruning is possible and the counts are not the starter's.
    if (s % 2) r.deck.push(...r.deck.slice(0, 3));
    r.offerRewards(kind);
    return r;
  };

  const a = mk();
  const p = a.reward.prices;
  if (!p) { fail(`seed ${s}: no prices frozen at offer`); continue; }
  if (p.boss !== 200) fail(`seed ${s}: boss ${p.boss}`);
  if (p.ghost.deck !== 18 + 2 * floors || p.ghost.hp !== Math.max(1, 80 - 9 * floors)) fail(`seed ${s}: ghost off-profile`);

  // GRAFT: take every offered card; the deck must land on the printed number.
  const rewardA = a.reward;
  for (let i = 0; i < p.grafts; i += 1) a.takeReward(0);
  if (a.deck.length !== p.graft.deck) fail(`seed ${s}: graft deck ${a.deck.length} != ${p.graft.deck}`);
  if (rewardA.path !== 'graft') fail(`seed ${s}: graft path ${rewardA.path}`);

  // COMPOST: heal; hp must land on the printed number (capped at max).
  const b = mk();
  const rewardB = b.reward;
  b.compostReward();
  if (b.hp !== p.compost.hp) fail(`seed ${s}: compost hp ${b.hp} != ${p.compost.hp}`);
  if (b.deck.length !== p.compost.deck) fail(`seed ${s}: compost deck ${b.deck.length} != ${p.compost.deck}`);
  if (rewardB.path !== 'compost') fail(`seed ${s}: compost path ${rewardB.path}`);

  // PRUNE: one card gone; the deck must land on the printed number.
  const c = mk();
  const rewardC = c.reward;
  if (p.prune) {
    // Prune opens the select screen; picking the first card is the player's choice.
    c.pruneReward();
    c.selectCard(c.deck[0].uid);
    if (c.deck.length !== p.prune.deck) fail(`seed ${s}: prune deck ${c.deck.length} != ${p.prune.deck}`);
    if (c.hp !== p.prune.hp) fail(`seed ${s}: prune hp ${c.hp} != ${p.prune.hp}`);
    if (rewardC.path !== 'prune') fail(`seed ${s}: prune path ${rewardC.path}`);
  }
  n += 1;
}
console.log({ states: n, mismatches: bad });
process.exit(bad ? 1 : 0);
