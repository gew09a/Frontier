import { playFind } from './findPlay.ts';
import { VALE_STRAW } from '@frontier/shared';
import { GATHER_MS, TRADES, cutsFor, hideOf, materialOf, patternOf } from '@frontier/shared/crafts';
import {
  BRIARVALE, CONTINENT, PEOPLE, TALES, VALE_TALES, valeSpawns, TICK_MS, TOOL, censusOf, bookOf, enderOf, goalOpen, planOf,
  type ClassId, type ClientMsg, type EnemyId, type PersonId, type RealmSpawn, type RegionId, type ServerMsg, type TaleDef, type TaleGoal, type WireTale,
} from '@frontier/shared';
import { die } from '../src/sim/combat/death.ts';
import { setLevel } from '../src/sim/combat/progression.ts';
import { queueAction, type ActionIntent } from '../src/sim/control.ts';
import type { EnemyEntity, NpcEntity, PlayerEntity } from '../src/sim/entities.ts';
import { teleportPlayer } from '../src/sim/teleport.ts';
import { createWorld, spawnPlayer, tickWorld } from '../src/sim/world.ts';
import type { Zone } from '../src/sim/zone.ts';
import { freeHold } from '../src/world/war/war.ts';

/**
 * Somebody who plays a region the way a client does: what they do goes in as messages, and where they go is
 * where the server's arrow points. Two liberties: they do not walk but are there, and what they fight falls at once.
 */
export interface Played {
  readonly zone: Zone; readonly p: PlayerEntity;
  run(ms: number): void;
  go(x: number, z: number): void;
  say(msg: ClientMsg): void;
  /** The last message of this kind. */
  last<T extends ServerMsg['t']>(t: T): Extract<ServerMsg, { t: T }> | undefined;
  readonly notices: string[];
  wire(tale: string): WireTale | undefined;
  person(id: PersonId): NpcEntity | undefined;
  /** Walks up to somebody and says hello. */
  meet(id: PersonId): NpcEntity;
  accept(id: string): void;
  /** Does what the goals ask until it can be handed in. `way`: which of several, where one is enough. Says what went wrong, or null. */
  fulfil(id: string, way?: number): string | null;
  handIn(id: string): void;
}

export function play(region: RegionId | 'briarvale', classId: ClassId, name = 'Una'): Played {
  const vale = region === 'briarvale', world = createWorld([vale ? BRIARVALE : CONTINENT], 11, 0, { start: vale ? 'briarvale' : 'continent' }), zone = world.zones.get(vale ? 'briarvale' : 'continent')!, p = spawnPlayer(zone, name, classId);
  let now = 0;
  p.god = true;
  const heard = new Map<string, ServerMsg>(), notices: string[] = [], byEnemy = new Map<EnemyId, Pick<RealmSpawn, 'x' | 'z'>[]>();
  for (const s of vale ? [...valeSpawns(), ...VALE_STRAW] : censusOf(bookOf(region)!)) { const l = byEnemy.get(s.enemy); if (l) l.push(s); else byEnemy.set(s.enemy, [s]); }
  const listen = (): void => { for (const m of p.outbox) { heard.set(m.t, m); if (m.t === 'notice') notices.push(m.text); } p.outbox.length = 0; };
  const run = (ms: number): void => { for (let t = 0; t < ms; t += TICK_MS) { tickWorld(world, now += TICK_MS); listen(); } };
  const go = (x: number, z: number): void => { teleportPlayer(zone, p, x, z); run(400); };
  const say = (msg: ClientMsg): void => { if (!queueAction(p.control, msg as ActionIntent, now)) throw new Error(`the server did not take ${msg.t}`); run(150); };
  const last = <T extends ServerMsg['t']>(t: T) => heard.get(t) as Extract<ServerMsg, { t: T }> | undefined;
  const wire = (tale: string): WireTale | undefined => last('tales')?.log.find((t) => t.id === tale);
  const person = (id: PersonId): NpcEntity | undefined => [...zone.npcs.values()].find((e) => e.person?.id === id);
  const meet = (id: PersonId): NpcEntity => {
    const d = PEOPLE[id];
    go(d.x + 0.9, d.z + 0.9);
    // On a busy machine the last corner of a town takes a moment longer to come alive.
    for (let t = 0; t < 40 && !person(id); t++) run(250);
    const e = person(id);
    if (!e) throw new Error(`${id} is not at home`);
    say({ t: 'interact', id: e.id });
    return e;
  };
  /** Falls by my hand. */
  const slay = (e: EnemyEntity): void => { e.credit.add(p.id); die(zone, e, p.id); run(TICK_MS * 2); };
  const alive = (foes: readonly EnemyId[]): EnemyEntity[] => [...zone.enemies.values()].filter((e) => e.state !== 'dead' && foes.includes(e.def.id) && Math.hypot(e.move.x - p.move.x, e.move.z - p.move.z) < 60);

  /** Nobody works, or sets out with anybody, while somebody is hitting them. */
  function peace(): void {
    for (let i = 0; i < 60; i++) {
      const foes = [...zone.enemies.values()].filter((e) => e.state !== 'dead' && Math.hypot(e.move.x - p.move.x, e.move.z - p.move.z) < 26);
      if (foes.length === 0 && !p.self.combat) return;
      for (const e of foes) slay(e);
      run(500);
    }
  }

  function hunt(id: string, i: number, foes: readonly EnemyId[], each: (e: EnemyEntity) => void, rounds = 2): string | null {
    const def = TALES[id]!, open = (): boolean => goalOpen(def, wire(id)?.parts ?? [], i), at = wire(id)!.goals[0]!;
    // Where the arrow points first, then ever further from it.
    const spots = foes.flatMap((f) => byEnemy.get(f) ?? []).sort((a, b) => Math.hypot(a.x - at.x, a.z - at.z) - Math.hypot(b.x - at.x, b.z - at.z));
    // Somebody there is only one of may have fallen already, in another quarrel: then one waits for them like everybody else.
    // Once round, and if that was not enough, round again when they have come back, as people do. Where not every one of them has it on him, a few times more.
    for (const [n, s] of Array.from({ length: rounds }, () => spots).flat().entries()) {
      if (!open()) return null;
      if (n > 0 && n % spots.length === 0) run(300_000);
      go(s.x, s.z + 3);
      // A corner of the land takes a moment to come alive, and longer on a busy machine.
      for (let t = 0; t < 8 && alive(foes).length === 0; t++) run(250);
      if (spots.length < 8) for (let t = 0; t < 60 && alive(foes).length === 0; t++) run(6000);
      for (const e of alive(foes)) { if (!open()) return null; go(e.move.x, e.move.z + e.def.radius + 1.2); each(e); }
    }
    run(200);
    return open() ? `goal ${i + 1}: all ${spots.length} of ${foes.join(', ')} have fallen ${rounds} times, and it is still not enough` : null;
  }
  /** Whoever comes in waves falls as they come. */
  function stand(until: () => boolean, mostMs: number, follow?: () => { x: number; z: number } | null): boolean {
    for (let t = 0; t < mostMs && !until(); t += 250) {
      const at = follow?.();
      if (at && Math.hypot(at.x - p.move.x, at.z - p.move.z) > 8) teleportPlayer(zone, p, at.x + 1.5, at.z + 1.5);
      for (const s of zone.realm!.scenes) for (const f of [...s.foes]) { const e = zone.enemies.get(f); if (e && e.state !== 'dead') slay(e); }
      run(250);
    }
    return until();
  }

  function reach(id: string, def: TaleDef, g: TaleGoal, i: number): string | null {
    const open = (): boolean => goalOpen(def, wire(id)?.parts ?? [], i), all = wire(id)?.goals ?? [], at = (g.t === 'defend' || g.t === 'talk' || g.t === 'escort' ? all.find((o) => o.r <= 4) : undefined) ?? all[0];
    if (!at) return `goal ${i + 1}: the arrow points nowhere`;
    switch (g.t) {
      case 'kill': return hunt(id, i, g.enemies, slay);
      case 'collect': return hunt(id, i, g.from, slay, g.chance < 1 ? 6 : 2);
      case 'useOn': return hunt(id, i, g.enemies, (e) => {
        if (g.when === 'dead') { slay(e); say({ t: 'tool', tale: id, target: e.id }); } else { e.credit.add(p.id); e.hp = Math.floor(e.stats.maxHp * (TOOL.weak - 0.05)); say({ t: 'tool', tale: id, target: e.id }); }
        run(900);
      });
      case 'talk': { if (g.who) { /* Two may be waiting to be asked, and the arrow shows the nearer one. */ go(PEOPLE[g.who].x + 0.9, PEOPLE[g.who].z + 0.9); for (let t = 0; t < 40 && !person(g.who); t++) run(250); const e = person(g.who); if (!e) return `goal ${i + 1}: ${g.who} is not there`; say({ t: 'interact', id: e.id }); if (g.say) say({ t: 'answer', npc: e.id, tale: id, goal: i }); } return open() ? `goal ${i + 1}: they had nothing to say` : null; }
      case 'enter': go(at.x, at.z); run(1200); return open() ? `goal ${i + 1}: standing in the middle of it does not count` : null;
      case 'war': return `goal ${i + 1}: that belongs to the second world`;
      case 'hold': { const w = zone.war; if (!w) return `goal ${i + 1}: there is no war here`; freeHold(w, g.id, null); run(1200); return open() ? `goal ${i + 1}: ${g.id} is free, and it does not count` : null; }
      // Two hills may be open at once: whoever is asked to see both goes to both.
      case 'explore': for (const to of wire(id)!.goals) { if (!open()) break; go(to.x, to.z); run(800); } return open() ? `goal ${i + 1}: standing right where the arrow points does not count` : null;
      case 'use': for (let n = 0; n < 40 && open(); n++) {
        const to = wire(id)?.goals.find((o) => o.r < 4);
        if (!to) { run(3000); continue; }
        go(to.x + 0.8, to.z); peace(); go(to.x + 0.8, to.z);
        const e = [...zone.npcs.values()].find((o) => o.thing?.id === g.thing && o.state !== 'dead' && Math.hypot(o.move.x - to.x, o.move.z - to.z) < 1);
        if (!e) { run(1200); continue; }
        say({ t: 'interact', id: e.id }); run(e.thing!.ms + 300);
      } return open() ? `goal ${i + 1}: could not work on ${g.thing}, ${wire(id)?.parts[i]} so far, ${wire(id)?.goals.length} places left, ${p.self.combat ? 'in a fight' : 'left alone'}: ${[...zone.enemies.values()].filter((e) => e.state !== 'dead' && Math.hypot(e.move.x - p.move.x, e.move.z - p.move.z) < 26).map((e) => `${e.def.id} ${e.state}`).join(', ')}` : null;
      case 'find': { const no = playFind({ zone, p, run, go, say, last }, g.id); return no ? `goal ${i + 1}: ${no}` : open() ? `goal ${i + 1}: done all there is to do at ${g.id}, and it does not count` : null; }
      case 'gather': for (let n = 0; n < 40 && open(); n++) {
        const to = wire(id)!.goals.find((o) => o.g === i) ?? at; go(to.x + 1.3, to.z);
        if (g.of.some((m) => m.endsWith('_hide'))) {
          const e = [...zone.enemies.values()].filter((o) => o.state !== 'dead' && g.of.includes(hideOf(o.def, o.level)?.id ?? '')).sort((a, b) => Math.hypot(a.move.x - to.x, a.move.z - to.z) - Math.hypot(b.move.x - to.x, b.move.z - to.z))[0];
          if (!e) { run(6000); continue; }
          go(e.move.x, e.move.z + 1.5); slay(e); peace(); go(e.move.x, e.move.z + 1.5); if (e.loot?.has(p.id)) say({ t: 'loot', id: e.id }); say({ t: 'skin', id: e.id }); run(GATHER_MS + 300); continue;
        }
        peace(); go(to.x + 1.3, to.z); const e = [...zone.npcs.values()].find((o) => o.craft?.node && Math.hypot(o.move.x - to.x, o.move.z - to.z) < 1.5);
        if (!e) return `goal ${i + 1}: the arrow leads to a place where nothing grows`;
        say({ t: 'interact', id: e.id }); run(GATHER_MS + 300);
      } return open() ? `goal ${i + 1}: gathered for a long time, and it is still not enough: ${notices.at(-1)}` : null;
      case 'make': {
        const q = patternOf(g.patterns[0]!)!, e = [...zone.npcs.values()].find((o) => o.craft?.station?.trade === q.trade), to = wire(id)!.goals.find((o) => o.g === i) ?? at;
        if (!e || Math.hypot(e.move.x - to.x, e.move.z - to.z) > 2) return `goal ${i + 1}: the arrow does not lead to where it is made`;
        go(e.move.x + Math.sin(e.move.yaw) * 1.3, e.move.z + Math.cos(e.move.yaw) * 1.3);
        if (!p.crafts.now.includes(q.trade)) say({ t: 'craft', do: 'take', npc: e.id, trade: q.trade });
        const of = Object.keys(p.inv.goods).find((m) => materialOf(m)?.family === q.bill[0]![0]);
        if (!of) return `goal ${i + 1}: nothing to make it of, after all that gathering`;
        say({ t: 'craft', do: 'make', npc: e.id, pattern: q.id, of, cut: cutsFor(q)[0]!.id, tale: id }); run(TRADES[q.trade].ms + 300);
        return open() ? `goal ${i + 1}: made it, and it does not count: ${notices.at(-1)}` : null;
      }
      case 'defend': {
        go(at.x + 0.8, at.z); peace();
        const e = [...zone.npcs.values()].find((o) => o.thing?.id === g.thing);
        if (!e) return `goal ${i + 1}: ${g.thing} is not there`;
        say({ t: 'interact', id: e.id }); run(e.thing!.ms + 300);
        if (zone.realm!.scenes.length === 0) return `goal ${i + 1}: nobody came: ${notices.at(-1)}`;
        return stand(() => !open(), 240_000) ? null : `goal ${i + 1}: held it, and it does not count`;
      }
      case 'escort': {
        go(at.x + 0.9, at.z + 0.9); peace();
        const e = person(g.who);
        if (!e) return `goal ${i + 1}: ${g.who} is not at home`;
        say({ t: 'interact', id: e.id }); say({ t: 'service', npc: e.id, what: 'lead' });
        if (zone.realm!.scenes.length === 0) return `goal ${i + 1}: ${g.who} stays where they are: ${notices.at(-1)}`;
        const ok = stand(() => !open(), 900_000, () => { const w = zone.realm!.scenes[0]?.walker, n = w && zone.npcs.get(w.npc); return n ? n.move : null; });
        if (!ok) { const w = zone.realm!.scenes[0]?.walker; return `goal ${i + 1}: ${g.who} got as far as step ${w?.next} of ${w?.path.length}, ${Math.round(w?.walked ?? 0)} of ${Math.round(w?.length ?? 0)} m`; }
        // Home again before anybody asks for them.
        run(9000); go(PEOPLE[g.who].x + 2, PEOPLE[g.who].z);
        return person(g.who) ? null : `goal ${i + 1}: ${g.who} never came home`;
      }
    }
  }

  return {
    zone, p, run, go, say, last, notices, wire, person, meet,
    accept(id) { say({ t: 'quest', action: 'accept', questId: id }); },
    handIn(id) { say({ t: 'quest', action: 'turnin', questId: id }); },
    fulfil(id, way = 0) {
      const def = TALES[id]!;
      for (let round = 0; round < def.goals.length + 2; round++) {
        if (wire(id)?.status === 'ready') return null;
        const first = def.goals.findIndex((_, k) => goalOpen(def, wire(id)?.parts ?? [], k)), or = def.goals[first]?.or, ways = def.goals.flatMap((g, k) => (or !== undefined && g.or === or ? [k] : [])), i = ways[way % ways.length] ?? first;
        if (i < 0) return 'nothing is open, and it is not ready either';
        const wrong = reach(id, def, def.goals[i]!, i);
        if (wrong) return wrong;
      }
      return wire(id)?.status === 'ready' ? null : 'never became ready';
    },
  };
}
/** In an order in which they can be told. */
export function inOrder(region: RegionId | 'briarvale', classId: ClassId): TaleDef[] {
  const all = (region === 'briarvale' ? VALE_TALES : bookOf(region)!.tales).filter((t) => !t.classId || t.classId === classId), done = new Set<string>(), out: TaleDef[] = [];
  for (let before = -1; before !== out.length;) { before = out.length; for (const t of all) if (!done.has(t.id) && t.after.every((a) => done.has(a) || (region !== 'briarvale' && !a.startsWith(`tale:${region}:`)))) { done.add(t.id); out.push(t); } }
  return out;
}
export { enderOf, planOf, setLevel };
