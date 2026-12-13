import { stageShot } from '../game/src/shots.js';

const app = stageShot('cover', 1);
const run = app.run;
console.log('screen', run.screen, 'floors', run.floors, 'energy', run.combat.energy, 'max', run.combat.maxEnergy);
console.log('player', run.combat.player.hp, '/', run.combat.player.maxHp, 'block', run.combat.player.block);
console.log('hand', run.combat.hand.map((c) => c.def.name).join(', '));
for (const f of run.combat.foes) {
  console.log('foe', f.name, 'hp', f.hp, '/', f.maxHp, 'dead', f.dead, 'intent', f.intent && f.intent.name, 'spore', f.status.spore, 'rot', f.status.rot);
}
console.log('incoming', run.incomingDamage());
console.log('relics', run.relics.join(', '));
