import {
  ABILITIES, NODES, INVENTORY_SIZE, compare, wearProblem, frontierSpawns, initialNodeStates, insideShape, lineOfSightBlocked,
  type ClassId, type EntityFull, type GameEvent, type InventoryState, type NodeId, type NodeSpawn, type QuestOffer, type ServerMsg, type WireQuest,
} from '@frontier/shared';
import type { Bot } from './client.ts';
import { Walker, nearestNode, type Spot } from './nav.ts';

/**
 * Someone who plays: takes work from an elder, walks there, fights with everything their class has,
 * helps others, dies, gets up again, and hands the work in. Knows only what a client knows and does
 * only what a client can do.
 */
export type Calling = 'errands' | 'siege' | 'raid';
export interface Tally { quests: number; kills: number; deaths: number; respawns: number; casts: number; healsOnOthers: number; interrupts: number; loots: number; metres: number; dodges: number; banked: number }

type Tele = Extract<GameEvent, { e: 'tele' }>;
const HURT = 0.65, REST_BELOW = 0.45, RESTED = 0.85, HUNT_M = 52;
const gap = (a: Spot, b: Spot): number => Math.hypot(a.x - b.x, a.z - b.z);
const camps = frontierSpawns(initialNodeStates());

export class Player {
  bot!: Bot;
  readonly tally: Tally = { quests: 0, kills: 0, deaths: 0, respawns: 0, casts: 0, healsOnOthers: 0, interrupts: 0, loots: 0, metres: 0, dodges: 0, banked: 0 };
  /** For the report: what it is up to. */
  doing = 'arriving';
  readonly classId: ClassId;
  readonly calling: Calling;
  private readonly walker = new Walker();
  private readonly rng: () => number;
  private home: NodeId;
  private inv: InventoryState | null = null;
  private teles: Tele[] = [];
  private camp: NodeSpawn | null = null;
  private last: Spot | null = null;
  private dead = false;
  private resting = false;
  private askedAt = 0; private pressedAt = 0; private diedAt = 0; private usedAt = 0; private campSince = 0; private offersAt = 0;
  private offers: readonly QuestOffer[] | null = null;
  private bankOpen = false;
  private preference: number;

  constructor(classId: ClassId, calling: Calling, index: number, rng: () => number) {
    this.classId = classId;
    this.calling = calling;
    this.rng = rng;
    this.preference = index;
    this.home = 'dawnhold';
  }

  /** A new connection for the same character. What was seen before no longer counts. */
  connect(bot: Bot): void {
    this.bot = bot;
    this.walker.reset();
    this.teles = [];
    this.offers = null;
    this.bankOpen = false;
    this.last = null;
    this.inv = bot.messages.findLast((m) => m.t === 'welcome')?.inv ?? null;
    this.home = this.home === 'dawnhold' ? nearestNode(bot.predicted) : this.home;
  }

  onMessage(m: ServerMsg): void {
    if (m.t === 'inv') this.inv = m.inv;
    else if (m.t === 'offers') { this.offers = m.quests; this.offersAt = performance.now(); }
    else if (m.t === 'bank') this.bankOpen = m.items !== null && m.items.length < m.size;
    else if (m.t === 'zone') { this.walker.reset(); this.last = null; }
  }

  onEvent(e: GameEvent): void {
    const { id } = this.bot;
    if (e.e === 'tele') this.teles.push(e);
    else if (e.e === 'teleStop') this.teles = this.teles.filter((t) => t.id !== e.id);
    else if (e.e === 'xp') { if (e.reason === 'quest') this.tally.quests++; else if (e.reason === 'kill') this.tally.kills++; }
    else if (e.e === 'heal' && e.src === id && e.dst !== id) this.tally.healsOnOthers++;
    else if (e.e === 'castStop' && e.reason === 'interrupted' && e.by === id) this.tally.interrupts++;
    else if (e.e === 'loot') this.tally.loots++;
    else if (e.e === 'fire' && e.src === id && e.abil) this.tally.casts++;
    else if (e.e === 'death' && e.id === id) this.tally.deaths++;
    else if (e.e === 'respawn' && e.id === id) this.tally.respawns++;
  }

  /** Ten times a second. */
  think(): void {
    const { bot } = this, now = performance.now(), me = bot.me;
    if (this.last) { const d = gap(this.last, bot.predicted); if (d < 3) this.tally.metres += d; }
    this.last = { x: bot.predicted.x, z: bot.predicted.z };
    if (me.st === 'dead') {
      bot.stop();
      this.doing = 'dead';
      if (!this.dead) { this.dead = true; this.diedAt = now + 1000 + this.rng() * 2500; this.walker.reset(); }
      if (now > this.diedAt) { bot.send({ t: 'respawn' }); this.diedAt = now + 1500; }
      return;
    }
    this.dead = false;
    if (this.dodge()) return;
    const foe = this.pickFoe();
    if (foe) { this.resting = false; this.doing = `fighting ${foe.n}`; this.fight(foe); return; }
    if (this.heal()) return;
    if (this.rest(me)) return;
    if (this.collect()) return;
    this.work();
  }

  // ── Fighting ────────────────────────────────────────────────────────────────

  private enemies(): EntityFull[] { return [...this.bot.entities.values()].filter((e) => e.k === 'enemy' && e.st !== 'dead' && e.st !== 'evade'); }
  private sees(e: Spot): boolean { const p = this.bot.predicted; return !lineOfSightBlocked(this.bot.world, p.x, p.z, e.x, e.z); }

  /** Whoever is after me, whoever is after somebody next to me, and on a hunt whoever is near. */
  private pickFoe(): EntityFull | null {
    const { bot } = this, p = bot.predicted, hunting = this.hunting(), carrying = bot.carrying !== null;
    let best: EntityFull | null = null, score = Infinity;
    for (const e of this.enemies()) {
      const d = gap(e, p), mine = e.tgt === bot.id;
      // With a crate on the back one keeps going until it hurts.
      if (carrying && !(mine && d < 6 && bot.me.hp < bot.me.mhp * 0.6)) continue;
      if (!mine && !(e.st === 'combat' && e.tgt !== null && d < 20) && !(hunting && d < 26)) continue;
      if (d > 34) continue;
      const s = d - (mine ? 15 : 0) - (e.id === bot.me.tgt ? 6 : 0);
      if (s < score) { best = e; score = s; }
    }
    return best;
  }

  private ready(id: string): boolean {
    const { self, me } = this.bot, a = ABILITIES[id]!, at = this.bot.serverNow();
    return me.lvl >= a.levelReq && self.res >= a.cost && (self.cds[id] ?? 0) <= at && (!a.gcd || self.gcdEnd <= at + 150);
  }
  /** Until when the spell pressed last takes, as far as this side knows. */
  private busyUntil = 0;
  private press(id: string, target: number | null): boolean {
    const now = performance.now();
    if (now - this.pressedAt < 220 || !this.ready(id)) return false;
    const cast = this.bot.me.cast;
    if (cast && cast.end > this.bot.serverNow() + 150 && ABILITIES[id]!.gcd) return false;
    // Off the global cooldown, but not in the middle of a spell, not even one the server has not answered yet.
    if (!ABILITIES[id]!.gcd && now < this.busyUntil) return false;
    if (ABILITIES[id]!.castMs > 0) this.busyUntil = now + ABILITIES[id]!.castMs + 300;
    this.pressedAt = now;
    if (ABILITIES[id]!.castMs > 0) this.bot.stop();
    this.bot.cast(id, target);
    return true;
  }

  private fight(foe: EntityFull): void {
    const { bot } = this, p = bot.predicted, d = gap(foe, p), busy = bot.me.cast !== null && bot.me.cast.end > bot.serverNow() + 60;
    const melee = this.classId === 'warrior', reach = melee ? 2.6 : 21;
    bot.input.yaw = Math.atan2(foe.x - p.x, foe.z - p.z);
    if (bot.me.tgt !== foe.id && performance.now() - this.askedAt > 250) { this.askedAt = performance.now(); bot.send({ t: 'target', id: foe.id }); bot.send({ t: 'auto', on: true }); }
    if (busy) { bot.stop(); return; }
    if (d > reach || !this.sees(foe)) { this.walker.step(bot, foe, melee ? 2.2 : 6); if (d > 26) return; } else bot.stop();
    if (melee) {
      if (foe.cast?.interruptible && d < 3.8 && this.press('shield_bash', foe.id)) return;
      if (foe.tgt !== null && foe.tgt !== bot.id && d < 18 && this.press('taunt', foe.id)) return;
      if (bot.me.lvl >= 2 && !bot.me.auras.some((a) => a.id === 'defensive_stance') && this.press('defensive_stance', null)) return;
      if (d < 3.8 && (this.press('savage_strike', foe.id) || this.press('shield_slam', foe.id))) return;
      if (d < 4.2) this.press('cleave', null);
      return;
    }
    if (!this.sees(foe) || d > 25) return;
    if (this.classId === 'mage') {
      if (this.heal()) return;
      // Runs from what has caught them; blink goes where the feet go.
      if (d < 3 && foe.tgt === bot.id && !this.ready('frost_nova') && this.ready('blink')) { bot.moveToward(p.x * 2 - foe.x, p.z * 2 - foe.z); this.press('blink', null); return; }
      if (d < 6 && this.press('frost_nova', null)) return;
      if (this.press('arcane_blast', foe.id) || (d > 9 && this.press('meteor', foe.id))) return;
      this.press('firebolt', foe.id);
      return;
    }
    if (d < 4 && foe.tgt === bot.id && this.press('disengage', null)) return;
    if (this.press('poison_arrow', foe.id) || this.press('volley', foe.id) || this.press('aimed_shot', foe.id)) return;
    this.press('quick_shot', foe.id);
  }

  /** Mages look after everybody in reach, themselves included. */
  private heal(): boolean {
    if (this.classId !== 'mage') return false;
    const { bot } = this, p = bot.predicted, all = [...bot.entities.values()].filter((e) => e.k === 'player' && e.st !== 'dead' && e.hp < e.mhp * 0.85 && gap(e, p) < 25 && this.sees(e));
    if (all.length === 0) return false;
    const worst = all.reduce((a, b) => (b.hp / b.mhp < a.hp / a.mhp ? b : a));
    return worst.hp < worst.mhp * HURT && this.press('arcane_mend', worst.id);
  }

  /** Out of the drawn warnings, by the shortest way. */
  private dodge(): boolean {
    const { bot } = this, at = bot.serverNow(), p = bot.predicted;
    this.teles = this.teles.filter((t) => t.end > at - 50);
    const hot = (x: number, z: number): boolean => this.teles.some((t) => insideShape(t.shape, t.x, t.z, t.yaw, x, z, 0.7));
    if (!hot(p.x, p.z)) return false;
    for (let d = 0.8; d < 11; d += 0.8) for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + d, x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d;
      if (hot(x, z)) continue;
      if (this.doing !== 'dodging') this.tally.dodges++;
      this.doing = 'dodging';
      bot.moveToward(x, z);
      return true;
    }
    return false;
  }

  private rest(me: EntityFull): boolean {
    const share = me.hp / me.mhp;
    if (this.bot.carrying !== null || share >= RESTED) this.resting = false; else if (share < REST_BELOW) this.resting = true;
    if (this.resting) { this.doing = 'resting'; this.bot.stop(); }
    return this.resting;
  }

  // ── Everything else ─────────────────────────────────────────────────────────

  private use(id: number, everyMs = 700): void {
    const now = performance.now();
    this.bot.stop();
    if (now - this.usedAt > everyMs) { this.usedAt = now; this.bot.send({ t: 'interact', id }); }
  }

  /** Loot what lies near, and wear what is better. */
  private collect(): boolean {
    const { bot } = this, now = performance.now();
    if (this.inv && now - this.usedAt > 700) {
      const better = this.inv.bag.find((i) => wearProblem(i, this.classId, bot.me.lvl) === null && compare(this.inv!.gear, i, this.classId).verdict === 'better');
      if (better) { this.usedAt = now; bot.send({ t: 'equip', uid: better.uid }); return false; }
      const junk = this.inv.bag.length > 30 ? this.inv.bag.find((i) => i.rarity === 'common') ?? this.inv.bag[0] : undefined;
      if (junk) { this.usedAt = now; bot.send({ t: 'destroyItem', uid: junk.uid }); }
    }
    if (bot.carrying !== null || (this.inv?.bag.length ?? 0) >= INVENTORY_SIZE) return false;
    const corpse = [...bot.entities.values()].find((e) => e.loot === true && gap(e, bot.predicted) < 18);
    if (!corpse) return false;
    this.doing = 'looting';
    if (this.walker.step(bot, corpse, 3) && now - this.usedAt > 500) { this.usedAt = now; bot.send({ t: 'loot', id: corpse.id }); }
    return true;
  }

  private find(def: string, near: Spot, r = 6): EntityFull | undefined {
    return [...this.bot.entities.values()].filter((e) => e.d === def && gap(e, near) < r && e.st !== 'dead').sort((a, b) => gap(a, near) - gap(b, near))[0];
  }

  private quest(): WireQuest | undefined { return this.bot.questLog.find((q) => q.status === 'ready') ?? this.bot.questLog[0]; }
  private hunting(): boolean {
    if (this.bot.carrying !== null || this.resting) return false;
    const q = this.quest(), here = nearestNode(this.bot.predicted);
    return q?.status === 'active' && q.def.objective.t === 'kill' ? here === q.def.node : this.calling === 'raid' && here === 'broken_spire';
  }

  private work(): void {
    const q = this.quest();
    // The first errand takes everyone to the next town. After that each goes where the calling is.
    if (this.tally.quests > 0 && !q) {
      if (this.calling === 'raid') return this.hunt('broken_spire');
      if (this.calling === 'siege') this.home = 'amberfield';
    }
    if (!q) return this.askForWork();
    if (q.status === 'ready') return this.handIn(q);
    const o = q.def.objective;
    if (o.t === 'kill') return this.hunt(q.def.node);
    const goal = q.goal;
    if (!goal) return this.hunt(q.def.node);
    if (o.t === 'interact') {
      this.doing = 'to burn an engine';
      const engine = this.find('siege_engine', goal);
      if (this.walker.step(this.bot, goal, 3.2) && engine && !this.bot.me.cast) this.use(engine.id, 900);
      return;
    }
    const carrying = this.bot.carrying === q.def.id;
    this.doing = carrying ? `carrying a crate to ${NODES[o.to].name}` : 'fetching a crate';
    if (this.walker.step(this.bot, goal, 2.6) && !this.bot.me.cast) {
      const thing = this.find(carrying ? 'storehouse_chest' : 'supply_crate', goal);
      if (thing) this.use(thing.id, 900);
      // Where the work ends, the next begins.
      if (carrying) this.home = o.to;
    }
  }

  private elder(node: NodeId, act: (e: EntityFull) => void): void {
    const spot = { x: NODES[node].x + 3.4, z: NODES[node].z - 2.6 }, e = this.find('elder', spot);
    if (this.walker.step(this.bot, e ?? spot, 2.8) && e) act(e);
  }

  private handIn(q: WireQuest): void {
    this.doing = `handing in "${q.def.name}"`;
    this.elder(q.def.giver, () => {
      const now = performance.now();
      this.bot.stop();
      if (now - this.usedAt > 900) { this.usedAt = now; this.bot.send({ t: 'quest', action: 'turnin', questId: q.def.id }); this.offers = null; }
    });
  }

  /** Things worth keeping go to the storehouse, a few at a time, whenever there is one on the way. */
  private store(): boolean {
    const { bot } = this, node = bot.nodes.get(this.home), bag = this.inv?.bag ?? [];
    if (bag.length < (this.bankOpen ? 2 : 4) || node?.owner !== 'player' || node.tier < 1) return false;
    const chest = this.find('storehouse_chest', NODES[this.home], 14);
    if (!chest) return false;
    this.doing = 'storing things';
    if (!this.walker.step(bot, chest, 2.6)) return true;
    if (!this.bankOpen) this.use(chest.id, 900);
    else if (performance.now() - this.usedAt > 450) { this.usedAt = performance.now(); this.tally.banked++; bot.stop(); bot.send({ t: 'bank', action: 'deposit', uid: bag[0]!.uid }); }
    return true;
  }

  private askForWork(): void {
    if (this.store()) return;
    this.doing = `asking for work in ${NODES[this.home].name}`;
    this.elder(this.home, (e) => {
      const fresh = this.offers && performance.now() - this.offersAt < 2500;
      if (!fresh) return this.use(e.id, 1200);
      const open = this.offers!.filter((o) => o.status === 'available' && (o.def.siegeId === undefined || this.calling === 'siege') && o.def.kind !== 'raid');
      // Not everybody wants the same: the first errands differ, and so do the ones after them.
      const wanted = open.length > 0 ? open[(this.preference + this.tally.quests) % open.length]! : null;
      this.offers = null;
      if (wanted) { this.usedAt = performance.now(); this.bot.send({ t: 'quest', action: 'accept', questId: wanted.def.id }); return; }
      // Nothing left to do here for now. On to the next town.
      const next: Partial<Record<NodeId, NodeId>> = { dawnhold: this.rng() < 0.5 ? 'millbrook' : 'amberfield', millbrook: 'dawnhold', amberfield: 'dawnhold' };
      if (this.calling !== 'siege') this.home = next[this.home] ?? 'dawnhold';
      else this.hunt(this.home);
    });
  }

  /** From camp to camp around a node until there is someone to fight; `pickFoe` does the rest. */
  private hunt(node: NodeId): void {
    this.doing = `hunting near ${NODES[node].name}`;
    const now = performance.now(), p = this.bot.predicted;
    const foe = this.enemies().filter((e) => gap(e, NODES[node]) < HUNT_M + 8 && gap(e, p) < 60 && e.d !== 'worldboss' && (e.lvl <= this.bot.me.lvl + 4)).sort((a, b) => gap(a, p) - gap(b, p))[0];
    if (foe) { this.walker.step(this.bot, foe, 12); return; }
    if (!this.camp || this.camp.node !== node || now - this.campSince > 25_000) {
      const list = camps.filter((s) => s.node === node && (node === 'broken_spire' ? s.role !== 'commander' : s.role === 'raider'));
      this.camp = list[Math.floor(this.rng() * list.length)] ?? null;
      this.campSince = now;
    }
    if (this.camp && this.walker.step(this.bot, this.camp, 8)) this.campSince -= 6000;
  }
}
