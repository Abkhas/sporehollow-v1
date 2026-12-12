// The fight engine: player and foes take turns. Player: start turn (relics, statuses), play
// cards from a hand of 5, end turn; foes: each resolves its shown intent, then statuses tick.
// Damage is (base + BLOOM) * multipliers; SHELL absorbs it; ROT and WITHER are multipliers.
// Every mutation goes through this module so the same code drives the game, the shots and the
// autopilot.
import { COLORS } from './theme.js';

let nextId = 1;

export function makeCombatant(spec) {
  return {
    id: nextId++,
    name: spec.name,
    hp: spec.hp,
    maxHp: spec.maxHp ?? spec.hp,
    block: 0,
    status: { spore: 0, bloom: 0, wither: 0, rot: 0, regrowth: 0, thorns: 0, sap: 0, haste: 0 },
    isPlayer: !!spec.isPlayer,
    art: spec.art ?? null,
    moves: spec.moves ?? [],
    moveIndex: 0,
    intent: null,
    buff: 0,
    tier: spec.tier ?? 'minion',
    dead: false,
  };
}

export function statusOf(c, key) {
  return c.status[key] ?? 0;
}

export function addStatus(c, key, amount) {
  if (!c || c.dead) return;
  c.status[key] = (c.status[key] ?? 0) + amount;
  if (c.status[key] < 0) c.status[key] = 0;
}

export function isDead(c) {
  return c.dead || c.hp <= 0;
}

/**
 * Damage a foe or the player takes, after BLOOM, WITHER and ROT. The whole product is
 * computed exactly and rounded once at the end, so no order of statuses changes the result.
 */
export function computeDamage(source, target, base, opts = {}) {
  let dmg = base;
  if (source && source.status.bloom) dmg += source.status.bloom;
  if (source && source.status.wither) dmg *= Math.max(0.25, 1 - 0.25 * Math.min(4, source.status.wither));
  if (target && target.status.rot) dmg *= opts.rotDouble ? 2 : 1.5;
  return Math.max(0, Math.round(dmg));
}

/** One hit of a foe move before statuses: base + RAGE, reduced by SAP (at most 4). */
export function moveHit(foe, base) {
  const sap = Math.min(foe.status.sap ?? 0, 4);
  return Math.max(0, base + foe.buff - sap);
}

/**
 * The damage a move would deal to the player, for intents and blockIntent cards. It runs the
 * same per-hit formula as the foe's turn (moveHit, then computeDamage with the player's ROT),
 * so the pill never promises a number the fight then breaks. The spore tick lands before the
 * move: a foe the tick would kill never gets to swing, so it counts as 0.
 */
export function intentDamage(foe, player, opts = {}) {
  if (!foe.intent || !foe.intent.dmg) return 0;
  if (foe.status.spore > 0) {
    const tick = computeDamage(player, foe, foe.status.spore + (opts.sporeBonus ?? 0), { rotDouble: opts.rotDouble });
    if (tick >= foe.hp) return 0;
  }
  const hits = foe.intent.hits ?? 1;
  // The player's ROT multiplies each hit, exactly like hit() in the foe's turn. Rot Conduit
  // is the player's relic, so it doubles the spore tick above but never the hit the player takes.
  // The hit ignores SHELL here: the pill is what the move deals, and the player's SHELL absorbs
  // it in the fight, so the hover says how much SHELL would eat.
  const each = computeDamage(foe, player, moveHit(foe, foe.intent.dmg));
  return each * hits;
}

/** Apply damage to a target: SHELL first (unless pierce), then hp. Returns damage dealt. */
export function hit(log, source, target, base, opts = {}) {
  let dmg = computeDamage(source, target, base, opts);
  if (opts.pierce) {
    target.hp -= dmg;
  } else {
    const absorbed = Math.min(target.block, dmg);
    target.block -= absorbed;
    target.hp -= dmg - absorbed;
  }
  log.push({ kind: 'hit', source, target, amount: dmg, pierce: !!opts.pierce });
  if (target.status.thorns && source && source !== target) {
    const back = target.status.thorns + (opts.thornsBonus ?? 0);
    source.hp -= back;
    log.push({ kind: 'hit', source: target, target: source, amount: back, thorns: true });
    // THORNS can kill the attacker: mark it dead now, or it keeps its turn with hp below 0.
    if (source.hp <= 0 && !source.dead) {
      source.dead = true;
      log.push({ kind: 'death', target: source });
    }
  }
  if (target.hp <= 0) {
    target.dead = true;
    log.push({ kind: 'death', target });
  }
  return dmg;
}

export function heal(log, target, amount) {
  const before = target.hp;
  target.hp = Math.min(target.maxHp, target.hp + amount);
  if (target.hp !== before) log.push({ kind: 'heal', target, amount: target.hp - before });
}

export function gainBlock(log, target, amount, relicBonus = 0) {
  const total = amount + relicBonus;
  if (total <= 0) return;
  target.block += total;
  log.push({ kind: 'block', target, amount: total });
}

export function damageAll(log, source, targets, base, opts = {}) {
  for (const t of targets) if (!isDead(t)) hit(log, source, t, base, opts);
}

/**
 * SPORE ticks at the start of a foe's turn: damage, then decrement. The spores are the
 * player's, so the tick carries their BLOOM and the foe's ROT (and ROT Conduit doubles).
 */
export function tickSpore(log, foe, bonus = 0, source = null, opts = {}) {
  if (foe.status.spore > 0) {
    const dmg = computeDamage(source, foe, foe.status.spore + bonus, opts);
    foe.hp -= dmg;
    log.push({ kind: 'hit', source: null, target: foe, amount: dmg, spore: true });
    if (foe.hp <= 0) {
      foe.dead = true;
      log.push({ kind: 'death', target: foe });
    }
    foe.status.spore -= 1;
  }
}

/** REGROWTH ticks at a foe's end: heal, then decrement. */
export function tickRegrowth(log, c, mult = 1) {
  if (c.status.regrowth > 0 && !c.dead) {
    heal(log, c, c.status.regrowth * mult);
    c.status.regrowth -= 1;
  }
}

/**
 * Roll the next intent for a foe from its move list (deterministic: the list is cycled).
 * A boss keeps one more move per phase: phase 1 has the last three moves still hidden, so
 * the phase pips mean something in the fight and not only in the title band.
 */
export function rollIntent(foe, rng) {
  if (foe.moves.length === 0) {
    foe.intent = null;
    return;
  }
  const pool = foe.final ? foe.moves.slice(0, Math.max(1, foe.moves.length - 3 + (foe.phase ?? 1))) : foe.moves;
  const move = pool[foe.moveIndex % pool.length];
  foe.moveIndex += 1;
  foe.intent = move;
}

/**
 * The attack total of one card against one foe, before SHELL, mirroring run.playCard: the
 * card's own formula, plus Sour Cap, then BLOOM/WITHER/ROT through computeDamage. Used to
 * preview cards; a null result means the card has no attack to preview.
 */
export function cardDamage(player, card, foe = null, opts = {}) {
  const e = card.effect;
  let base = null;
  if (e.dmg !== undefined) {
    base = e.dmg;
    if (e.execute && foe && foe.hp < foe.maxHp / 2) base = e.execute;
    if (e.bonusIfBlock && player.block > 0) base += e.bonusIfBlock;
  }
  if (e.dmgFromBlock !== undefined) base = Math.round(player.block * e.dmgFromBlock);
  if (e.dmgAll !== undefined) base = e.dmgAll;
  // BLOOM is added once, by computeDamage: the card names only its own base.
  if (e.dmgAllBloom !== undefined) base = e.dmgAllBloom;
  if (e.dmgAllThorns !== undefined) base = (player.status.thorns ?? 0) + e.dmgAllThorns;
  if (e.dmgAllSpore !== undefined) base = ((foe && foe.status.spore) ?? 0) * e.dmgAllSpore;
  if (e.dmgPerPlay !== undefined) base = e.dmgPerPlay * (opts.cardsThisTurn ?? 0);
  if (base === null) return null;
  return computeDamage(player, foe, base + (opts.attackBonus ?? 0), { rotDouble: opts.rotDouble });
}

export const FLOAT_COLORS = {
  hit: '#ff5d5d',
  spore: COLORS.spore,
  block: COLORS.chitin,
  heal: COLORS.lime,
  buff: COLORS.gold,
};
