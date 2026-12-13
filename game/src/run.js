// One run of SPOREHOLLOW: the map, the deck, the relics, hp and every screen between fights.
// The game state machine lives here (title -> map -> fight/event/rest/treasure -> reward -> map,
// ending at ROTMOTHER), so the renderer only draws and main.js only sends input.
import { Rng } from './rng.js';
import { buildMap, availableRooms, MAP_ROWS, ROOM_STYLE } from './map.js';
// Re-exported so screens read the road's scale from the run module too.
export { MAP_ROWS };
import { CARDS, upgraded } from './cards.js';
import { RELICS } from './relics.js';
import { FOES, BOSS } from './foes.js';
import { EVENTS } from './events.js';
import * as C from './combat.js';

export const START_DECK = [
  'Mycelial Jab', 'Mycelial Jab', 'Mycelial Jab', 'Mycelial Jab',
  'Chitin Ward', 'Chitin Ward', 'Chitin Ward', 'Chitin Ward',
  'Grub Feast',
];
export const START_HP = 80;
export const START_ENERGY = 3;
export const HAND_SIZE = 5;
export const MAX_HAND = 10;

// The rival this hollow races: a ghost with a fixed profile on the same road. Its numbers are
// a plain function of the floor (documented here, not drawn from thin air): it grafts its
// starting deck twice a floor and loses 9 hp a floor to the hollow, so at any floor both
// runners can be compared on the same two numbers: hp and deck.
const GHOST_START_DECK = 18;
const GHOST_GRAFT_PER_FLOOR = 2;
const GHOST_HP_START = 80;
const GHOST_HP_LOSS_PER_FLOOR = 9;

export const RIVALS = ['HEDGEWRIGHT', 'KILNBOUND', 'MIRRORFALL', 'SKYPOST'];

export function rivalFor(seed) {
  const n = Math.abs(Math.round(Number(seed) || 0));
  return RIVALS[n % RIVALS.length];
}

/** The ghost's state on floor `floors`: same road, exact hp and deck, and the margin to you. */
export function ghostState(floors, rival) {
  const f = Math.max(0, Math.min(MAP_ROWS, floors));
  return {
    name: rival,
    floors: f,
    row: Math.max(0, Math.min(MAP_ROWS - 1, f - 1)),
    hp: Math.max(1, GHOST_HP_START - GHOST_HP_LOSS_PER_FLOOR * f),
    deck: GHOST_START_DECK + GHOST_GRAFT_PER_FLOOR * f,
  };
}

let uidCounter = 1;

function makeCard(name, up = false) {
  const base = CARDS.find((c) => c.name === name && c.rarity !== 'T') ?? CARDS.find((c) => c.name === name);
  if (!base) throw new Error(`unknown card ${name}`);
  return { uid: uidCounter++, def: up ? upgraded(base) : base };
}

function scaleMove(move, row) {
  const factor = 1 + row * 0.06;
  const m = { ...move };
  if (m.dmg) m.dmg = Math.round(m.dmg * factor);
  if (m.block) m.block = Math.round(m.block * (1 + row * 0.12));
  if (m.heal) m.heal = Math.round(m.heal * (1 + row * 0.1));
  return m;
}

// ROTMOTHER's three phases: at each hp threshold she keeps one extra move and grows angrier.
// The pips in her title band read the same 2/3 and 1/3 split, so the fight explains itself.
function bossMoves(spec) {
  if (!spec.final) return spec.moves;
  return [...spec.moves, { name: 'Hollow Wrath', dmg: 11, rot: 1, enrage: true }];
}

function scaleHp(range, row, tier) {
  const base = range[0] + (range[1] - range[0]) * 0.5;
  const rowFactor = tier === 'boss' ? 1 + row * 0.04 : tier === 'elite' ? 1 + row * 0.08 : 1 + row * 0.1;
  return Math.round(base * rowFactor);
}

export class Run {
  constructor(seed) {
    this.seed = seed;
    this.rng = new Rng(`run:${seed}`);
    this.screen = 'map';
    this.map = buildMap(seed);
    this.deck = START_DECK.map((name) => makeCard(name));
    this.relics = [];
    this.hp = START_HP;
    this.maxHp = START_HP;
    this.gold = 0;
    this.current = null;
    this.combat = null;
    this.reward = null;
    this.event = null;
    this.pendingSelect = null;
    this.message = '';
    this.floors = 0;
    this.seenEvents = new Set();
    this.stats = { fights: 0, elites: 0, cardsPlayed: 0, damage: 0 };
    this.kills = 0;
    this.finished = null;
    this.rival = rivalFor(seed);
    this.forkLedger = null;
    this.gateWoken = false;
  }

  /** The rival's state this run is racing, on this run's floor. */
  ghost() {
    return ghostState(this.floors, this.rival);
  }

  /**
   * The gate the rival holds: the GATE row is its ground, and it enters that row at the ghost's
   * exact profile there (hp 80 - 9 x floor, deck 18 + 2 x floor). Arrive behind it and the wrong
   * turn wakes it: the toll is exactly the hp you trail by, capped so it never kills (hp >= 1).
   * One wake a run. The cover, the plan line and the map all read this one function.
   */
  gateState() {
    const row = MAP_ROWS - 2;
    const ghost = ghostState(row + 1, this.rival);
    const wake = Math.max(0, ghost.hp - this.hp);
    const at = this.current ? this.current.row : -1;
    return {
      row,
      ghost,
      ahead: this.hp - ghost.hp,
      toll: wake,
      behind: wake > 0,
      atGate: at >= row,
      awake: this.gateWoken,
    };
  }

  /** A wrong turn into the rival's gate row: pay the hp you trail it by, once a run, never dead. */
  wakeGate() {
    if (this.gateWoken) return 0;
    const gate = this.gateState();
    this.gateWoken = true;
    if (gate.toll <= 0) return 0;
    this.hp = Math.max(1, this.hp - gate.toll);
    this.message = `THE GHOST WOKE AT THE GATE: -${gate.toll} HP`;
    return gate.toll;
  }

  /**
   * Price both branches of the fork waiting after this fight, with the same numbers the reward
   * screen pays: GRAFT adds its cards (and an elite's relic), COMPOST heals or prunes. Each
   * branch's BOSS state is what choosing it leaves for the heart: the deck it carries and the
   * hp it enters the last room with. The branch not chosen is deleted, so this is the whole
   * choice, not a hint. Frozen at offer time in reward.prices, before any pick moves the deck.
   */
  priceFork() {
    const reward = this.reward;
    const elite = reward ? reward.kind === 'elite' : !!this.combat?.isElite;
    const heal = (elite ? 12 : 6) + (this.hasRelic('Dew Drop') ? 2 : 0);
    const canPrune = this.deck.length > 5;
    const grafts = reward?.grafts ?? 2;
    // mid-fight the HP that matters is the fight's, not the last synced run value:
    // the plan strip must not promise 84 HP while the player's bar reads 57.
    const liveHp = this.combat && this.screen === 'combat' ? Math.max(0, this.combat.player.hp) : this.hp;
    return {
      elite,
      heal,
      canPrune,
      grafts,
      graft: { deck: this.deck.length + grafts, hp: Math.max(1, liveHp), relic: elite },
      compost: { deck: this.deck.length, hp: Math.min(this.maxHp, liveHp + heal), relic: elite },
      prune: canPrune ? { deck: this.deck.length - 1, hp: liveHp } : null,
      boss: BOSS.hp[0],
      ghost: this.ghost(),
      player: { hp: liveHp, maxHp: this.maxHp, deck: this.deck.length },
    };
  }

  /** Which branch of the offered fork the run took: 'graft' | 'compost' | 'prune' | null. */
  forkPath() {
    return this.reward?.path ?? null;
  }

  /**
   * The line under a decided fork: what the chosen branch paid and what the other branch
   * would have been, so the frame shows the deletion and not only the choice.
   */
  forkDecision(picked) {
    const reward = this.reward;
    const prices = reward?.prices;
    const path = this.forkPath();
    if (!reward || !path || !prices) return null;
    const taken = path === 'graft' ? 'graft' : 'compost';
    const other = taken === 'graft' ? 'compost' : 'graft';
    const name = path === 'graft' ? 'GRAFT' : path === 'prune' ? 'PRUNE' : 'COMPOST';
    const otherName = other === 'graft' ? 'GRAFT' : 'COMPOST';
    const line = (b) => `${b.deck} DECK · ${b.hp} HP AT HEART`;
    return { path, name, paid: line(prices[taken]), otherName, deleted: line(prices[other]), picked: picked ?? null, prices };
  }

  // ---- navigation ----

  availableRooms() {
    return availableRooms(this.map, this.current);
  }

  canEnter(room) {
    if (!room) return false;
    if (!this.current) return room.row === 0;
    return this.availableRooms().some((r) => r.row === room.row && r.col === room.col);
  }

  enterRoom(room) {
    if (!this.canEnter(room)) return;
    room.taken = true;
    this.current = { row: room.row, col: room.col };
    this.floors += 1;
    // The GATE row is the rival's ground: a wrong turn into it behind the ghost wakes it once.
    if (room.row === MAP_ROWS - 2) this.wakeGate();
    if (room.type === 'fight' || room.type === 'elite' || room.type === 'boss') this.startFight(room);
    else if (room.type === 'event') this.startEvent();
    else if (room.type === 'rest') this.screen = 'rest';
    else if (room.type === 'treasure') this.startTreasure();
  }

  // ---- fights ----

  pickFoes(room) {
    const row = room.row;
    if (room.type === 'boss') return [{ ...BOSS }];
    if (room.type === 'elite') {
      const pool = FOES.filter((f) => f.tier === 'elite');
      const foe = this.rng.pick(pool);
      const group = [{ ...foe }];
      if (row >= 5 && this.rng.chance(0.5)) {
        const minions = FOES.filter((f) => f.tier === 'minion');
        group.push({ ...this.rng.pick(minions) });
      }
      return group;
    }
    const minions = FOES.filter((f) => f.tier === 'minion');
    const count = row <= 1 ? this.rng.int(1, 2) : row <= 3 ? 2 : this.rng.int(2, 3);
    const picked = [];
    for (let i = 0; i < count; i += 1) picked.push({ ...this.rng.pick(minions) });
    return picked;
  }

  startFight(room) {
    const row = room.row;
    const combatLog = [];
    const specs = this.pickFoes(room);
    const foes = specs.map((spec) => {
      const hp = spec.final ? spec.hp[0] : scaleHp(spec.hp, row, spec.tier);
      const foe = C.makeCombatant({ name: spec.name, hp, maxHp: hp, art: spec.art, moves: bossMoves(spec).map((m) => scaleMove(m, row)), tier: spec.tier });
      foe.final = !!spec.final;
      foe.gateway = !!spec.gateway;
      foe.phase = 1;
      return foe;
    });
    const player = C.makeCombatant({ name: 'The Hollow One', hp: this.hp, maxHp: this.maxHp, isPlayer: true });
    if (this.nextShell) {
      C.gainBlock(combatLog, player, this.nextShell);
      this.nextShell = 0;
    }
    this.combat = {
      player,
      foes,
      row,
      isElite: room.type === 'elite',
      isBoss: room.type === 'boss',
      turn: 0,
      drawPile: [],
      hand: [],
      discardPile: [],
      exhaustPile: [],
      energy: 0,
      maxEnergy: START_ENERGY,
      bonusEnergy: 0,
      drawEndTurn: 0,
      floats: [],
      shake: 0,
      log: [],
      firstCardPlayed: false,
      guide: 0,
      over: false,
      won: false,
    };
    this.shuffleDrawPile();
    for (const foe of foes) C.rollIntent(foe, this.rng);
    this.applyCombatStartRelics();
    this.screen = 'combat';
    this.startPlayerTurn();
  }

  shuffleDrawPile() {
    const combat = this.combat;
    const pile = this.deck.map((entry) => ({ ...entry }));
    combat.drawPile = this.rng.shuffle(pile);
    combat.discardPile = [];
    combat.exhaustPile = [];
    combat.hand = [];
  }

  hasRelic(name) {
    return this.relics.includes(name);
  }

  applyCombatStartRelics() {
    const combat = this.combat;
    const player = combat.player;
    const log = combat.log;
    if (this.hasRelic('Spore Sack')) C.gainBlock(log, player, 4);
    if (this.hasRelic('Wet Bark')) C.gainBlock(log, player, 8);
    if (this.hasRelic('Fungal Godmoss')) C.gainBlock(log, player, 10);
    if (this.hasRelic('Bent Fork')) for (const f of combat.foes) C.addStatus(f, 'spore', 1);
    if (this.hasRelic('Damp Moss')) C.addStatus(player, 'regrowth', 2);
    if (this.hasRelic('Chitin Chip')) C.addStatus(player, 'thorns', 2);
    if (this.hasRelic('Twisted Stalk')) C.addStatus(player, 'bloom', 1);
    if (this.hasRelic('Wither Fang')) for (const f of combat.foes) C.addStatus(f, 'wither', 1);
    if (this.hasRelic('Rotmother Idol')) for (const f of combat.foes) C.addStatus(f, 'rot', 3);
    if (this.hasRelic('Ancient Gill')) C.addStatus(player, 'haste', 2);
    if (this.hasRelic('Eternal Cap')) {
      C.gainBlock(log, player, 6);
      C.addStatus(player, 'bloom', 1);
      C.addStatus(player, 'regrowth', 2);
    }
    if (this.hasRelic('Rot Seal') && (combat.isElite || combat.isBoss)) for (const f of combat.foes) C.addStatus(f, 'wither', 2);
  }

  drawCards(n) {
    const combat = this.combat;
    for (let i = 0; i < n; i += 1) {
      if (combat.hand.length >= MAX_HAND) break;
      if (combat.drawPile.length === 0) {
        if (combat.discardPile.length === 0) break;
        combat.drawPile = this.rng.shuffle(combat.discardPile);
        combat.discardPile = [];
      }
      combat.hand.push(combat.drawPile.pop());
    }
  }

  startPlayerTurn() {
    const combat = this.combat;
    const player = combat.player;
    combat.turn += 1;
    combat.firstCardPlayed = false;
    combat.cardsThisTurn = 0;
    const carry = combat.nextBlock ?? 0;
    combat.nextBlock = 0;
    player.block = (this.hasRelic('Beetle Shell') ? Math.min(player.block, 3) : 0) + carry;
    // WITHER and ROT are debuffs: they fade by one each turn instead of stacking forever.
    player.status.wither = Math.max(0, player.status.wither - 1);
    player.status.rot = Math.max(0, player.status.rot - 1);
    if (player.status.spore > 0) {
      C.hit(combat.log, null, player, player.status.spore);
      player.status.spore -= 1;
    }
    if (player.hp <= 0) {
      player.dead = true;
      combat.over = true;
      combat.won = false;
      this.hp = 0;
      this.screen = 'gameover';
      this.finished = 'dead';
      return;
    }
    // "next turn" SAP is spent once: it joins this turn's energy and is then cleared.
    let energy = combat.maxEnergy + combat.bonusEnergy + (this.maxEnergyBonus ?? 0) + (combat.nextEnergyBonus ?? 0);
    combat.nextEnergyBonus = 0;
    if (this.hasRelic('Tiny Bell') && combat.turn === 1) energy += 1;
    if (this.hasRelic('Hollow Crown') && combat.turn === 1) energy += 2;
    if (this.hasRelic('Fungal Clock') && combat.turn % 3 === 0) energy += 2;
    if (player.status.sap > 0) {
      energy -= player.status.sap;
      player.status.sap = Math.max(0, player.status.sap - 1);
    }
    combat.energy = Math.max(0, energy);
    if (this.hasRelic('Spore Heart')) for (const f of combat.foes) if (!C.isDead(f)) C.addStatus(f, 'spore', 1);
    if (this.hasRelic('Bloom Engine')) C.addStatus(player, 'bloom', 1);
    let draw = HAND_SIZE + (this.hasRelic('Marrow Spool') ? 1 : 0) + (this.hasRelic('Hollow Lantern') && combat.turn === 1 ? 2 : 0) + (this.hasRelic('Small Lantern') && combat.turn === 1 ? 1 : 0);
    if (player.status.haste > 0) {
      draw += player.status.haste;
      player.status.haste -= 1;
    }
    this.drawCards(draw);
  }

  canPlay(card) {
    const combat = this.combat;
    if (!combat || combat.over) return false;
    let cost = card.def.cost;
    if (this.hasRelic('Hollow Needle') && !combat.firstCardPlayed) cost = Math.max(0, cost - 1);
    return cost <= combat.energy;
  }

  costOf(card) {
    let cost = card.def.cost;
    if (this.hasRelic('Hollow Needle') && this.combat && !this.combat.firstCardPlayed) cost = Math.max(0, cost - 1);
    return cost;
  }

  playCard(handIndex, foeIndex = 0) {
    const combat = this.combat;
    if (!combat || combat.over) return;
    const card = combat.hand[handIndex];
    if (!card || !this.canPlay(card)) return;
    const player = combat.player;
    const foes = combat.foes.filter((f) => !C.isDead(f));
    let target = foes[Math.min(foeIndex, foes.length - 1)] ?? null;
    const e = card.def.effect;
    const log = combat.log;
    // Cap Toss draws "that many plus 2", and that many is the hand it discards: count it first.
    const handBefore = combat.hand.length;
    if (e.discardAll) {
      combat.discardPile.push(...combat.hand.splice(0, combat.hand.length));
      // The card being played is not done yet: pull it back out of the discard pile so the
      // draw cannot shuffle it into the new hand and the end of the play files it exactly once.
      const di = combat.discardPile.findIndex((c) => c.uid === card.uid);
      if (di >= 0) combat.discardPile.splice(di, 1);
    }
    const isAttack = card.def.type === 'A';
    const attackBonus = this.hasRelic('Sour Cap') && isAttack ? 1 : 0;
    const rotBonus = this.hasRelic('Rot Bottle') ? 1 : 0;
    const sporeBonus = this.hasRelic('Spore Prism') ? 1 : 0;
    const hitOpts = { rotDouble: this.hasRelic('Rot Conduit'), thornsBonus: this.hasRelic('Thorn Crown') ? 2 : 0 };

    combat.energy -= this.costOf(card);
    combat.firstCardPlayed = true;
    combat.cardsThisTurn = (combat.cardsThisTurn ?? 0) + 1;
    this.stats.cardsPlayed += 1;

    const hits = e.hits ?? 1;
    // dmgFromBlock is a damage source on its own (Chitin Club names no base damage), so it
    // enters the same loop: the preview and the fight then agree on every hit.
    if (e.dmg !== undefined || e.dmgFromBlock !== undefined) {
      for (let i = 0; i < hits; i += 1) {
        if (!target || C.isDead(target)) target = foes.find((f) => !C.isDead(f)) ?? null;
        if (!target) break;
        let dmg = e.dmg ?? 0;
        if (e.execute && target.hp < target.maxHp / 2) dmg = e.execute;
        if (e.bonusIfBlock && player.block > 0) dmg += e.bonusIfBlock;
        if (e.dmgFromBlock) dmg = Math.round(player.block * e.dmgFromBlock);
        C.hit(log, player, target, dmg + attackBonus, { ...hitOpts, pierce: !!e.pierce });
      }
    }
    if (e.splash !== undefined && target) {
      const other = combat.foes.find((f) => !C.isDead(f) && f !== target);
      if (other) C.hit(log, player, other, e.splash + attackBonus, hitOpts);
    }
    if (e.dmgAll !== undefined) {
      for (let i = 0; i < hits; i += 1) {
        for (const f of combat.foes) if (!C.isDead(f)) C.hit(log, player, f, e.dmgAll + attackBonus, { ...hitOpts, pierce: !!e.pierce });
      }
    }
    if (e.dmgAllBloom !== undefined) {
      // BLOOM is added once, by computeDamage inside hit; the card only names its own base.
      for (const f of combat.foes) if (!C.isDead(f)) C.hit(log, player, f, e.dmgAllBloom + attackBonus, hitOpts);
    }
    if (e.dmgAllThorns !== undefined) {
      for (const f of combat.foes) if (!C.isDead(f)) C.hit(log, player, f, player.status.thorns + e.dmgAllThorns + attackBonus, hitOpts);
    }
    if (e.dmgAllSpore !== undefined) {
      for (const f of combat.foes) if (!C.isDead(f)) C.hit(log, player, f, (f.status.spore ?? 0) * e.dmgAllSpore + attackBonus, hitOpts);
    }
    if (e.dmgPerPlay !== undefined && target) {
      C.hit(log, player, target, e.dmgPerPlay * combat.cardsThisTurn + attackBonus, hitOpts);
    }
    if (e.block !== undefined) C.gainBlock(log, player, e.block, this.hasRelic('Root Ring') ? 1 : 0);
    if (e.blockIntent) {
      let incoming = 0;
      for (const f of foes) incoming += C.intentDamage(f, player, this.intentOpts());
      C.gainBlock(log, player, incoming + (e.block ?? 0), this.hasRelic('Root Ring') ? 1 : 0);
    }
    if (e.blockPerHand) C.gainBlock(log, player, e.blockPerHand * combat.hand.length, this.hasRelic('Root Ring') ? 1 : 0);
    if (e.blockBloom !== undefined) C.gainBlock(log, player, e.blockBloom + player.status.bloom, this.hasRelic('Root Ring') ? 1 : 0);
    if (e.blockPerFoe !== undefined) C.gainBlock(log, player, e.blockPerFoe * combat.foes.filter((f) => !C.isDead(f)).length, this.hasRelic('Root Ring') ? 1 : 0);
    if (e.nextBlock) combat.nextBlock = (combat.nextBlock ?? 0) + e.nextBlock;
    if (e.spore && target) C.addStatus(target, 'spore', e.spore + sporeBonus);
    if (e.rot && target) C.addStatus(target, 'rot', e.rot + rotBonus);
    if (e.wither && target) C.addStatus(target, 'wither', e.wither);
    if (e.sap && target) C.addStatus(target, 'sap', e.sap);
    if (e.allSpore) for (const f of combat.foes) if (!C.isDead(f)) C.addStatus(f, 'spore', e.allSpore + sporeBonus);
    if (e.allRot) for (const f of combat.foes) if (!C.isDead(f)) C.addStatus(f, 'rot', e.allRot + rotBonus);
    if (e.allWither) for (const f of combat.foes) if (!C.isDead(f)) C.addStatus(f, 'wither', e.allWither);
    if (e.doubleSpore && target) C.addStatus(target, 'spore', target.status.spore);
    if (e.bloom) C.addStatus(player, 'bloom', e.bloom + (this.hasRelic('Bloom Jar') ? 1 : 0));
    if (e.regrowth) C.addStatus(player, 'regrowth', e.regrowth);
    if (e.thorns) C.addStatus(player, 'thorns', e.thorns);
    if (e.haste) C.addStatus(player, 'haste', e.haste);
    if (e.heal) C.heal(log, player, e.heal + (this.hasRelic('Dew Drop') ? 2 : 0));
    if (e.selfWither) C.addStatus(player, 'wither', e.selfWither);
    if (e.loseBlock) player.block = Math.max(0, player.block - e.loseBlock);
    if (e.cleanseWither) player.status.wither = 0;
    if (e.cleanseRot) player.status.rot = 0;
    if (e.draw) this.drawCards(e.draw);
    if (e.discard && combat.hand.length > 1) {
      const idx = combat.hand.findIndex((c) => c.uid !== card.uid);
      if (idx >= 0) combat.discardPile.push(...combat.hand.splice(idx, 1));
    }
    if (e.gainEnergy) combat.energy += e.gainEnergy;
    if (e.loseEnergy) combat.energy = Math.max(0, combat.energy - e.loseEnergy);
    if (e.nextEnergy) combat.nextEnergyBonus = (combat.nextEnergyBonus ?? 0) + e.nextEnergy;
    if (e.energyOnKill && target && C.isDead(target)) combat.energy += e.energyOnKill;
    if (e.energyIfSpore && target && target.status.spore > 0) combat.energy += e.energyIfSpore;
    if (e.healOnKill && target && C.isDead(target)) C.heal(log, player, e.healOnKill + (this.hasRelic('Dew Drop') ? 2 : 0));
    if (e.drawAfterDiscard) this.drawCards(handBefore + e.drawAfterDiscard);
    if (e.drawOnKill) {
      // If the last hit killed a foe, draw.
      if (target && C.isDead(target)) this.drawCards(e.drawOnKill);
    }
    if (e.energyPerTurn) combat.bonusEnergy += e.energyPerTurn;
    if (e.drawEndTurn) combat.drawEndTurn += e.drawEndTurn;

    if (this.hasRelic('Sporeburst')) {
      for (const f of combat.foes) {
        if (C.isDead(f) && !f.burstDone) {
          f.burstDone = true;
          this.kills += 1;
          for (const other of combat.foes) if (!C.isDead(other)) C.hit(log, player, other, 6);
        }
      }
    }

    const handIdx = combat.hand.indexOf(card);
    if (handIdx >= 0) combat.hand.splice(handIdx, 1);
    if (e.exhaust) {
      combat.exhaustPile.push(card);
      if (this.hasRelic('Compost Bin')) C.gainBlock(log, player, 2);
    } else {
      combat.discardPile.push(card);
    }
    this.resolveFloats();
    this.checkFightEnd();
  }

  /** Spore left on a dead foe bursts into the nearest living one: the chain keeps going. */
  spreadSpore(log) {
    const combat = this.combat;
    if (!combat) return;
    for (const foe of combat.foes) {
      if (!foe.dead || foe.spread || foe.status.spore <= 0) continue;
      foe.spread = true;
      const heir = combat.foes.find((f) => !C.isDead(f));
      if (!heir) continue;
      const carried = Math.ceil(foe.status.spore / 2);
      C.addStatus(heir, 'spore', carried);
      foe.status.spore = 0;
      log.push({ kind: 'buff', target: heir, amount: carried });
    }
  }

  resolveFloats() {
    const combat = this.combat;
    this.spreadSpore(combat.log);
    const log = combat.log;
    combat.floats = log.map((entry) => {
      const t = entry.target;
      return {
        target: t ? t.id : null,
        amount: entry.amount,
        kind: entry.kind === 'hit' ? (entry.spore ? 'spore' : entry.thorns ? 'block' : 'hit') : entry.kind,
        ttl: 1,
      };
    });
    combat.log = [];
    combat.shake = Math.min(12, combat.floats.filter((f) => f.kind === 'hit').length * 3);
  }

  endTurn() {
    const combat = this.combat;
    if (!combat || combat.over) return;
    const player = combat.player;
    combat.discardPile.push(...combat.hand.splice(0, combat.hand.length));
    if (player.status.regrowth > 0) {
      C.heal(combat.log, player, player.status.regrowth + (this.hasRelic('Dew Drop') ? 2 : 0));
      player.status.regrowth -= 1;
    }
    if (this.hasRelic('Gill Comb')) C.gainBlock(combat.log, player, 2);
    if (this.hasRelic('Chitin Heart')) C.gainBlock(combat.log, player, player.status.thorns);
    this.foeTurn();
    if (combat.over) return;
    if (combat.foes.every((f) => C.isDead(f))) {
      this.checkFightEnd();
      return;
    }
    if (combat.drawEndTurn) this.drawCards(combat.drawEndTurn);
    this.resolveFloats();
    this.startPlayerTurn();
  }

  foeTurn() {
    const combat = this.combat;
    const player = combat.player;
    for (const foe of combat.foes) {
      if (C.isDead(foe)) continue;
      foe.block = 0;
      C.tickSpore(combat.log, foe, this.hasRelic('Spore Prism') ? 1 : 0, player, { rotDouble: this.hasRelic('Rot Conduit') });
      if (C.isDead(foe)) continue;
      const move = foe.intent;
      if (move) {
        if (move.dmg) {
          const hits = move.hits ?? 1;
          for (let i = 0; i < hits; i += 1) {
            // A hit that kills the player ends the move, and THORNS can kill the foe between
            // hits: a dead attacker lands nothing more.
            if (player.hp <= 0 || C.isDead(foe)) break;
            C.hit(combat.log, foe, player, C.moveHit(foe, move.dmg), { thornsBonus: this.hasRelic('Thorn Crown') ? 2 : 0 });
          }
        }
        if (move.block) C.gainBlock(combat.log, foe, move.block);
        if (move.spore) C.addStatus(player, 'spore', move.spore);
        if (move.rot) C.addStatus(player, 'rot', move.rot);
        if (move.wither) C.addStatus(player, 'wither', move.wither);
        if (move.thorns) C.addStatus(foe, 'thorns', move.thorns);
        if (move.regrowth) C.addStatus(foe, 'regrowth', move.regrowth);
        if (move.heal) C.heal(combat.log, foe, move.heal);
        if (move.buff) foe.buff += move.buff;
        if (move.bloom) C.addStatus(foe, 'bloom', move.bloom);
        if (move.enrage) C.addStatus(foe, 'bloom', 2);
      }
      if (foe.final) this.bossPhase(foe);
      if (foe.status.sap > 0) foe.status.sap -= 1;
      C.tickRegrowth(combat.log, foe);
      C.rollIntent(foe, this.rng);
    }
    this.spreadSpore(combat.log);
    if (player.hp <= 0) {
      player.dead = true;
      combat.over = true;
      combat.won = false;
      this.hp = 0;
      this.screen = 'gameover';
      this.finished = 'dead';
    }
  }

  bossPhase(foe) {
    const combat = this.combat;
    const log = combat.log;
    const player = combat.player;
    const frac = foe.hp / foe.maxHp;
    const phase = frac > 0.66 ? 1 : frac > 0.33 ? 2 : 3;
    if (phase <= foe.phase) return;
    foe.phase = phase;
    if (phase === 2) {
      foe.buff += 1;
      C.gainBlock(log, foe, 10);
      combat.banner = { text: 'SHE HARDENS', ttl: 2.5 };
    } else {
      foe.buff += 2;
      C.addStatus(player, 'spore', 2);
      combat.banner = { text: 'THE HOLLOW BREAKS OPEN', ttl: 2.5 };
    }
    combat.shake = 10;
  }

  checkFightEnd() {
    const combat = this.combat;
    if (combat.foes.every((f) => C.isDead(f))) {
      combat.over = true;
      combat.won = true;
      this.hp = Math.max(1, combat.player.hp);
      this.stats.fights += combat.isElite ? 0 : 1;
      this.stats.elites += combat.isElite ? 1 : 0;
      // Every heal the player gains passes through Dew Drop, not only card heals.
      const dew = this.hasRelic('Dew Drop') ? 2 : 0;
      if (this.hasRelic('Bog Pearl')) this.hp = Math.min(this.maxHp, this.hp + 3 + dew);
      if (this.hasRelic('Mycelium Map') && combat.isElite) this.hp = Math.min(this.maxHp, this.hp + 5 + dew);
      if (combat.isBoss) {
        this.screen = 'victory';
        this.finished = 'victory';
      } else {
        this.offerRewards(combat.isElite ? 'elite' : 'fight');
      }
    } else if (combat.player.hp <= 0) {
      // The player can die on their own turn (thorns, self-damage).
      combat.player.dead = true;
      combat.over = true;
      combat.won = false;
      this.hp = 0;
      this.screen = 'gameover';
      this.finished = 'dead';
    }
  }

  // ---- rewards: the GRAFT / COMPOST fork ----

  rollCard(rarityWeights) {
    const pool = CARDS.filter((c) => c.rarity !== 'T');
    const roll = this.rng.weighted(rarityWeights);
    const options = pool.filter((c) => c.rarity === roll.rarity);
    return this.rng.pick(options);
  }

  offerRewards(kind) {
    const weights = kind === 'elite'
      ? [{ rarity: 'C', weight: 40 }, { rarity: 'U', weight: 40 }, { rarity: 'R', weight: 17 }, { rarity: 'M', weight: 3 }]
      : [{ rarity: 'C', weight: 62 }, { rarity: 'U', weight: 29 }, { rarity: 'R', weight: 8 }, { rarity: 'M', weight: 1 }];
    const cards = [];
    const seen = new Set();
    while (cards.length < 3) {
      const c = this.rollCard(weights);
      if (seen.has(c.name)) continue;
      seen.add(c.name);
      cards.push(c);
    }
    // The fork has two GRAFT offers and two COMPOST offers. The extra GRAFT is a single
    // unupgraded copy of one of the three cards; the extra COMPOST is a prune (let a card go).
    const cardChoices = [...cards, this.rng.pick(cards)];
    this.reward = { kind, cards, cardChoices, grafts: 2, prunes: 1, relics: [], composted: false, path: null };
    // Both branches are priced once, at the offer, and the frame reads these numbers: choosing
    // one deletes the other's future, so the price must be the state before the choice.
    // The screen flips first, so the price is taken from the run's HP (what compost pays), not
    // from a fight's still-unsynced player HP.
    this.screen = 'reward';
    this.reward.prices = this.priceFork();
  }

  takeReward(index) {
    const reward = this.reward;
    if (!reward || reward.composted) return;
    const card = (reward.cardChoices ?? reward.cards)[index];
    if (!card) return;
    this.deck.push(makeCard(card.name));
    reward.path = 'graft';
    reward.picked = card.name;
    // Which offers were actually taken, by index: the frame marks those rows TAKEN.
    reward.grafted = [...(reward.grafted ?? []), index];
    reward.grafts = (reward.grafts ?? 1) - 1;
    if (reward.grafts > 0) return;
    reward.composted = true;
    if (reward.kind === 'elite') {
      const relic = this.rollRelic();
      if (relic) this.relics.push(relic.name);
    }
    this.toMap();
  }

  compostReward() {
    const reward = this.reward;
    if (!reward || reward.composted) return;
    // The fork is exclusive: once a GRAFT card is taken, the COMPOST branch is gone.
    if (reward.path === 'graft') return;
    reward.composted = true;
    reward.path = 'compost';
    this.hp = Math.min(this.maxHp, this.hp + (reward.kind === 'elite' ? 12 : 6) + (this.hasRelic('Dew Drop') ? 2 : 0));
    this.toMap();
  }

  pruneReward() {
    const reward = this.reward;
    if (!reward || reward.composted) return;
    if (reward.path === 'graft') return;
    if ((reward.prunes ?? 0) <= 0 || this.deck.length <= 5) return;
    this.openSelect('prune', (card) => {
      const idx = this.deck.findIndex((c) => c.uid === card.uid);
      if (idx >= 0) this.deck.splice(idx, 1);
      reward.prunes -= 1;
      reward.path = 'prune';
      if (reward.prunes <= 0) {
        reward.composted = true;
        if (reward.kind === 'elite') {
          const relic = this.rollRelic();
          if (relic) this.relics.push(relic.name);
        }
        this.toMap();
      }
    });
  }

  rollRelic() {
    const pool = RELICS.filter((r) => !this.relics.includes(r.name));
    if (pool.length === 0) return null;
    return this.rng.pick(pool);
  }

  startTreasure() {
    const relic = this.rollRelic();
    this.reward = { kind: 'treasure', cards: [], relics: relic ? [relic] : [], composted: false };
    this.screen = 'treasure';
  }

  takeTreasure() {
    const reward = this.reward;
    if (!reward || reward.composted) return;
    for (const r of reward.relics) this.relics.push(r.name);
    reward.composted = true;
    this.toMap();
  }

  compostTreasure() {
    const reward = this.reward;
    if (!reward || reward.composted) return;
    reward.composted = true;
    this.hp = Math.min(this.maxHp, this.hp + 8);
    this.toMap();
  }

  toMap() {
    this.reward = null;
    this.event = null;
    this.screen = 'map';
  }

  // ---- rest ----

  restCompost() {
    this.hp = Math.min(this.maxHp, this.hp + Math.round(this.maxHp * 0.3) + (this.hasRelic('Dew Drop') ? 2 : 0));
    this.toMap();
  }

  restGraft() {
    this.openSelect('upgrade', (card) => {
      const idx = this.deck.findIndex((c) => c.uid === card.uid);
      if (idx >= 0) this.deck[idx] = makeCard(card.def.name, true);
      this.toMap();
    });
  }

  restPrune() {
    if (this.deck.length <= 5) return;
    this.openSelect('prune', (card) => {
      const idx = this.deck.findIndex((c) => c.uid === card.uid);
      if (idx >= 0) this.deck.splice(idx, 1);
      this.toMap();
    });
  }

  // ---- events ----

  startEvent() {
    const pool = EVENTS.filter((e) => !this.seenEvents.has(e.name));
    const event = this.rng.pick(pool.length > 0 ? pool : EVENTS);
    this.seenEvents.add(event.name);
    this.event = event;
    this.screen = 'event';
  }

  chooseEvent(index) {
    const event = this.event;
    if (!event) return;
    const choice = event.choices[index];
    if (!choice) return;
    if (choice.cost && choice.cost.card) {
      this.pendingSelect = { mode: 'remove', choice, eventName: event.name };
      this.openSelect('remove', (card) => {
        const idx = this.deck.findIndex((c) => c.uid === card.uid);
        if (idx >= 0) this.deck.splice(idx, 1);
        this.applyEventChoice(choice);
      });
      return;
    }
    this.applyEventChoice(choice);
  }

  applyEventChoice(choice) {
    const cost = choice.cost ?? {};
    if (cost.hp) this.hp -= cost.hp;
    if (cost.maxHp) {
      this.maxHp = Math.max(1, this.maxHp - cost.maxHp);
      this.hp = Math.min(this.hp, this.maxHp);
    }
    if (this.hp <= 0) {
      this.hp = 0;
      this.screen = 'gameover';
      this.finished = 'dead';
      return;
    }
    const value = choice.value;
    switch (choice.verb) {
      case 'heal':
        this.hp = Math.min(this.maxHp, this.hp + (value ?? 0) + (this.hasRelic('Dew Drop') ? 2 : 0));
        break;
      case 'maxHp':
        this.maxHp += value ?? 0;
        this.hp = Math.min(this.maxHp, this.hp + (value ?? 0));
        break;
      case 'addRelic': {
        let relic = null;
        if (value === 'random' || value === undefined) relic = this.rollRelic();
        else relic = RELICS.find((r) => r.name === value) ?? this.rollRelic();
        if (relic) this.relics.push(relic.name);
        break;
      }
      case 'addCard': {
        let name = value;
        if (name === 'randomMythic') name = this.rng.pick(CARDS.filter((c) => c.rarity === 'M')).name;
        if (name) this.deck.push(makeCard(name));
        break;
      }
      case 'removeCard':
        break;
      case 'upgradeCard':
        break;
      case 'permanentEnergy':
        this.maxEnergyBonus = (this.maxEnergyBonus ?? 0) + (value ?? 1);
        break;
      case 'nextShell':
        this.nextShell = (this.nextShell ?? 0) + (value ?? 0);
        break;
      case 'gambleRelic': {
        if (this.relics.length > 0 && this.rng.chance(0.5)) {
          this.relics.splice(this.rng.int(0, this.relics.length - 1), 1);
          const relic = this.rollRelic();
          if (relic) this.relics.push(relic.name);
        } else if (this.relics.length > 0) {
          this.hp = Math.min(this.maxHp, this.hp + 10);
        }
        break;
      }
      case 'gambleCard': {
        if (this.rng.chance(0.5) && this.deck.length > 1) {
          const idx = this.rng.int(0, this.deck.length - 1);
          this.deck[idx] = makeCard(this.deck[idx].def.name, true);
        }
        break;
      }
      case 'none':
      default:
        break;
    }
    if (choice.verb === 'removeCard' && !this.pendingSelect) {
      this.openSelect('remove', () => this.toMap());
      return;
    }
    if (choice.verb === 'upgradeCard') {
      this.openSelect('upgrade', () => this.toMap());
      return;
    }
    this.toMap();
  }

  // ---- card select ----

  openSelect(mode, callback) {
    this.select = { mode, callback };
    this.screen = 'select';
  }

  selectCard(uid) {
    if (!this.select) return;
    const card = this.deck.find((c) => c.uid === uid);
    if (!card) return;
    if (this.select.mode === 'upgrade' && card.def.isUpgraded) return;
    const callback = this.select.callback;
    this.select = null;
    callback(card);
  }

  cancelSelect() {
    this.select = null;
    this.toMap();
  }

  // ---- combat helpers for the UI ----

  aliveFoes() {
    return this.combat ? this.combat.foes.filter((f) => !C.isDead(f)) : [];
  }

  incomingDamage() {
    if (!this.combat) return 0;
    return this.aliveFoes().reduce((sum, f) => sum + C.intentDamage(f, this.combat.player, this.intentOpts()), 0);
  }

  /** The SPORE the chain hands on: half of each seeded foe's stacks, rounded up. */
  chainCarry() {
    if (!this.combat) return 0;
    return this.combat.foes
      .filter((f) => !f.dead && f.status.spore > 0)
      .reduce((sum, f) => sum + Math.ceil(f.status.spore / 2), 0);
  }

  /**
   * The preview options the intent math needs to match the fight: Spore Prism and ROT Conduit
   * both change the spore tick a foe takes. ROT Conduit does not change the hit the player
   * takes (intentDamage never passes it to the hit), because it is the player's relic.
   */
  intentOpts() {
    return { rotDouble: this.hasRelic('Rot Conduit'), sporeBonus: this.hasRelic('Spore Prism') ? 1 : 0 };
  }

  /** Autopilot used by the screenshot scenes and by the demo: play greedily, then end. */
  autoPlayTurn(aggressive = true) {
    const combat = this.combat;
    if (!combat || combat.over) return;
    let guard = 0;
    while (guard < 30 && !combat.over) {
      guard += 1;
      const incoming = this.incomingDamage();
      const playable = combat.hand.map((c, i) => ({ c, i })).filter(({ c }) => this.canPlay(c));
      if (playable.length === 0) break;
      let choice = null;
      const attack = playable.find(({ c }) => c.def.type === 'A');
      const defense = playable.find(({ c }) => c.def.type === 'S');
      const ritual = playable.find(({ c }) => c.def.type === 'R');
      if (incoming >= combat.player.hp + combat.player.block && defense) choice = defense;
      else if (aggressive && attack) choice = attack;
      else if (defense && incoming > combat.player.block) choice = defense;
      else choice = ritual ?? attack ?? defense ?? playable[0];
      const foeIndex = this.aliveFoes().findIndex((f) => f.hp === Math.min(...this.aliveFoes().map((x) => x.hp)));
      this.playCard(choice.i, Math.max(0, foeIndex));
      if (combat.over) return;
    }
    if (!combat.over) this.endTurn();
  }
}
