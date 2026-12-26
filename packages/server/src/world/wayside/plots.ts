import { AOI_ENTER, ENEMIES, type EnemyId, type WaysideDef, type WaysidePlot } from '@frontier/shared';
import { joinFight } from '../../sim/combat/threat.ts';
import { createEnemy, createNpc, type EnemyEntity, type NpcEntity } from '../../sim/entities.ts';
import { openAir } from '../../sim/openAir.ts';
import { addEntity, emitAt, type Zone } from '../../sim/zone.ts';
import { watch } from '../townsfolk.ts';
import { stepTo } from '../vale/pieces.ts';
import { ahead, homeward, levelFor, nearest, offRoad, openWay, type Spot } from './spots.ts';

/** What the plots of the wayside do (shared/data/wayside.ts). Who they are, what they say and what it is worth is none of their business. */
export interface Happening {
  readonly def: WaysideDef; readonly spot: Spot; readonly began: number; /** Which enemies it is, here. */ readonly who: readonly string[];
  /** The middle of it, which may walk. */ at: { x: number; z: number };
  folk: number[]; foes: number[]; prop: number | null; beasts: number[];
  /** The road before them, the one behind them, and how far along it they are. */ way: { x: number; z: number }[]; back: { x: number; z: number }[]; next: Map<number, number>;
  /** Whoever has lent a hand. */ helpers: Set<number>;
  /** How it will end if nobody does. */ lucky: boolean;
  how: 'on' | 'helped' | 'well' | 'badly'; since: number;
  /** What was said last. */ said: string;
  /** When somebody next opens his mouth, or raises his arm. */ speaks: number; swings: Map<number, number>;
  /** Of a quiet scene: how far they have got, and who has had a word of his own. */ beat: number; met: Set<number>;
}
interface Plot { begin(zone: Zone, h: Happening): void; tick(zone: Zone, h: Happening): 'well' | 'badly' | null; end(zone: Zone, h: Happening): void }

export const folkOf = (zone: Zone, h: Happening): NpcEntity[] => h.folk.map((id) => zone.npcs.get(id)).filter((e): e is NpcEntity => !!e);
export const foesOf = (zone: Zone, h: Happening): EnemyEntity[] => h.foes.map((id) => zone.enemies.get(id)).filter((e): e is EnemyEntity => !!e && e.state !== 'dead');
const engaged = (e: EnemyEntity): boolean => e.threat.entries.size > 0;

/** Sideways and along the road, from the middle of it. */
const place = (h: Happening, dx: number, dz: number): { x: number; z: number } => { const s = Math.sin(h.spot.yaw), c = Math.cos(h.spot.yaw); return { x: h.spot.x + c * dx + s * dz, z: h.spot.z - s * dx + c * dz }; };
function person(zone: Zone, h: Happening, body: string, name: string, dx: number, dz: number, yaw = h.spot.yaw): NpcEntity {
  const at = place(h, dx, dz), p = openAir(zone, at.x, at.z, 0.5), guard = body === 'guard', e = createNpc(zone.nextId(), guard ? 'guard' : 'thing', name, null, p.x, p.z, yaw, zone.collision, guard ? {} : { body });
  // He has his hands full: neither the gate's crossbow nor small talk (world/day/voices.ts).
  e.nextSwingAt = Infinity;
  addEntity(zone, e);
  return e;
}
function foe(zone: Zone, h: Happening, id: string, x: number, z: number, yaw: number): EnemyEntity {
  const def = ENEMIES[id as EnemyId], p = openAir(zone, x, z, def.radius), e = createEnemy(zone.nextId(), def, levelFor(id, h.spot.level), p.x, p.z, yaw, 0, null, zone.collision);
  addEntity(zone, e); h.foes.push(e.id);
  return e;
}
/** On his way along these points, looking neither left nor right. Once there he stands and threatens whoever is before him (sim/ai/march.ts). */
function send(e: EnemyEntity, path: { x: number; z: number }[], run: number, aside = 0): void {
  e.march = { path: [{ x: e.move.x, z: e.move.z }, ...path], next: 1, aside, arrived: path.length === 0, siege: 'wayside', patrol: false, run, gate: 0, yard: null, prowlAt: 0 };
}
/** Before the road ends under their feet they have somewhere else to go: on across country, where it is open, and so on until nobody sees them. Once they stood at the end of it with their weapons drawn, and their farmer beside them. */
function onward(zone: Zone, foes: readonly EnemyEntity[]): void {
  const m = foes[0]?.march, end = m?.path.at(-1), before = m?.path.at(-2);
  if (!m || !end || !before || m.next < m.path.length - 1) return;
  const yaw = Math.atan2(end.x - before.x, end.z - before.z);
  for (const m of [34, 17, 8]) for (const off of [0, 0.4, -0.4, 0.8, -0.8, 1.3, -1.3, 1.9, -1.9, 2.6, -2.6]) {
    const x = end.x + Math.sin(yaw + off) * m, z = end.z + Math.cos(yaw + off) * m;
    if (!openWay(zone, end.x, end.z, x, z)) continue;
    for (const e of foes) if (e.march) { e.march.path = [...e.march.path, { x, z }]; if (e.march.arrived) { e.march.arrived = false; e.state = 'idle'; } }
    return;
  }
  // Hemmed in all round, as at the end of a lane between two walls: back the way they came.
  const back = m.path.slice(Math.max(0, m.path.length - 14), -1).reverse(), long = back.reduce((n, p, i) => n + Math.hypot(p.x - (back[i - 1] ?? end).x, p.z - (back[i - 1] ?? end).z), 0);
  if (long > 25) { for (const e of foes) if (e.march) { e.march.path = [...e.march.path, ...back]; if (e.march.arrived) { e.march.arrived = false; e.state = 'idle'; } } return; }
  // At the edge of the world there is nowhere left to go: they rest, and put their weapons away.
  for (const e of foes) if (e.march?.arrived) { e.march = null; e.state = 'idle'; }
}
/** Off the road and away, as people go who have done what they came for. */
function goAway(zone: Zone, e: EnemyEntity, h: Happening, run: number): void {
  if (engaged(e)) return;
  e.mild = true; e.state = 'idle';
  const dx = e.move.x - h.at.x, dz = e.move.z - h.at.z, a = Math.hypot(dx, dz) > 0.5 ? Math.atan2(dx, dz) : h.spot.yaw + 1.5, to = openAir(zone, e.move.x + Math.sin(a) * 75, e.move.z + Math.cos(a) * 75, 0.8);
  send(e, [to], run);
}
/** Along the road, one after the other, everybody at his own pace. False: at the end of it. */
function goOn(zone: Zone, h: Happening, e: NpcEntity, pace: number, way = h.way): boolean {
  const i = h.next.get(e.id) ?? 1, to = way[i];
  // At the end of it he looks back.
  if (!to) { e.spd = 0; e.doing = 'watch'; return false; }
  e.doing = null;
  // They all want to the same place, and nobody stands on anybody's feet there.
  const last = i === way.length - 1, at = last ? { x: to.x + ((e.id % 3) - 1) * 1.4, z: to.z + (e.id % 2 ? 0.8 : -0.8) } : to;
  if (stepTo(zone, e, at, pace)) h.next.set(e.id, i + 1);
  return true;
}
/** Two of them at a time, never all: whoever helps has somebody beside him. */
function atMostTwo(zone: Zone, foes: readonly EnemyEntity[]): void {
  const busy = foes.filter(engaged), free = foes.find((e) => !engaged(e));
  if (busy.length === 1 && free) { const by = [...busy[0]!.threat.entries.keys()][0]!; joinFight(zone, free, by, 900); }
}

const STAND: Plot = {
  begin(zone, h) {
    const all = h.def.folk.flatMap((c) => Array.from({ length: c.n }, () => c));
    all.forEach((c, i) => { const e = person(zone, h, c.body, c.name, (i - (all.length - 1) / 2) * 1.7, -0.7); e.doing = 'drill'; h.folk.push(e.id); h.swings.set(e.id, zone.now + 900 + i * 800); });
    h.who.forEach((id, i) => { const a = h.spot.yaw + (i - (h.who.length - 1) / 2) * 0.62, e = foe(zone, h, id, h.spot.x + Math.sin(a) * 2.2, h.spot.z + Math.cos(a) * 2.2, a + Math.PI); e.mild = true; send(e, [], 0); });
  },
  tick(zone, h) {
    const foes = foesOf(zone, h), folk = folkOf(zone, h), old = zone.now - h.began > h.def.lasts * 1000;
    if (foes.length === 0) return 'well';
    for (const g of folk) if (zone.now >= (h.swings.get(g.id) ?? 0)) {
      h.swings.set(g.id, zone.now + 1500 + zone.rng() * 900);
      // As hard as it takes: with luck on their side they get through it in the time it lasts, without it they do not, and with somebody beside them they take heart.
      watch(zone, g, 0, h.helpers.size > 0 ? 0.9 : h.lucky ? (old ? 4 : 1) : 0.25); g.nextSwingAt = Infinity; g.doing = 'drill';
    }
    atMostTwo(zone, foes);
    return old && !h.lucky && !foes.some(engaged) ? 'badly' : null;
  },
  end(zone, h) {
    if (h.how === 'badly') { for (const e of folkOf(zone, h)) { e.state = 'dead'; e.doing = null; } for (const e of foesOf(zone, h)) goAway(zone, e, h, 3.2); }
    h.way = ahead(h.spot, 220);
  },
};

/** How near they come in the end, and from how far they start. */
const FIRST_M = 25, LAST_M = 5.5, CREEP_MS = 7000;
const SIEGE: Plot = {
  begin(zone, h) {
    const c = h.def.folk[0]!, man = person(zone, h, c.body, c.name, 1.2, 1.8); man.doing = 'talk'; h.folk.push(man.id);
    const b = h.def.beasts;
    // One stands before the cart; several stand as close to him as they can get.
    if (b) for (let i = 0; i < b.n; i++) { const e = person(zone, h, b.body, b.name, b.n === 1 ? 0 : (i % 2 ? 1.1 : -0.9), b.n === 1 ? 3 : 0.4 + Math.floor(i / 2) * 1.7); e.doing = i % 3 === 1 ? null : 'watch'; h.beasts.push(e.id); }
    if (h.def.prop) { const p = h.def.prop, cart = person(zone, h, p.body, p.name, p.dx, p.dz + 3); h.prop = cart.id; }
    const side = zone.rng() < 0.5 ? 1 : -1, taken: number[] = [];
    h.who.forEach((id, i) => {
      // Out of the grass on one side of the road, from where nothing stands between them and what they want; if need be from nearer, or from the other side.
      let a = h.spot.yaw + side * (1.1 + i * 0.35), d = FIRST_M;
      look: for (const shy of [true, false]) for (const far of [FIRST_M, 18, 12]) for (const s of [side, -side]) for (const off of [1.1 + i * 0.35, 0.8, 1.5, 1.9, 2.2]) {
        const b = h.spot.yaw + s * off, x = h.spot.x + Math.sin(b) * far, z = h.spot.z + Math.cos(b) * far;
        // Not where somebody sees them come out of nothing, if it can be helped.
        if (shy && [...zone.players.values()].some((p) => Math.hypot(p.move.x - x, p.move.z - z) < AOI_ENTER)) continue;
        if (taken.some((t) => Math.abs(t - b) < 0.12) || !offRoad(zone, x, z) || !openWay(zone, x, z, h.spot.x + Math.sin(b) * LAST_M, h.spot.z + Math.cos(b) * LAST_M)) continue;
        a = b; d = far; break look;
      }
      taken.push(a);
      const e = foe(zone, h, id, h.spot.x + Math.sin(a) * d, h.spot.z + Math.cos(a) * d, a + Math.PI); e.mild = true;
      h.swings.set(e.id, zone.now + 4000 + i * 1200); e.ai.errand = { doing: 'watch', until: zone.now + 5000, yaw: a + Math.PI };
    });
  },
  tick(zone, h) {
    const foes = foesOf(zone, h), gone = (zone.now - h.began) / (h.def.lasts * 1000);
    if (foes.length === 0) return 'well';
    // Nearer, a few steps at a time, and then they sit and look.
    for (const e of foes) if (!engaged(e) && zone.now >= (h.swings.get(e.id) ?? 0)) {
      const dx = e.move.x - h.at.x, dz = e.move.z - h.at.z, d = Math.hypot(dx, dz) || 1, want = Math.max(LAST_M, FIRST_M - (FIRST_M - LAST_M) * gone);
      h.swings.set(e.id, zone.now + CREEP_MS + zone.rng() * 2500);
      // A march counts as over two metres before its end, so the end lies that much further in.
      if (d > want + 1) { const to = Math.max(1, want - 1.9); send(e, [openAir(zone, h.at.x + (dx / d) * to, h.at.z + (dz / d) * to, 0.6)], 1.9); }
    }
    return gone >= 1 && !foes.some(engaged) ? (h.lucky ? 'well' : 'badly') : null;
  },
  end(zone, h) {
    h.way = homeward(zone, ahead(h.spot, 260)); h.back = homeward(zone, ahead(behind(h.spot), 260));
    for (const e of foesOf(zone, h)) goAway(zone, e, h, h.how === 'well' ? 4 : 2.5);
  },
};

const DRIVE: Plot = {
  begin(zone, h) {
    h.way = ahead(h.spot, 420);
    const c = h.def.folk[0]!, man = person(zone, h, c.body, c.name, 0, c.behind ? -3.6 : 3.4); h.folk.push(man.id);
    h.who.forEach((id, i) => { const at = place(h, i % 2 ? 0.9 : -0.9, -i * 1.3), e = foe(zone, h, id, at.x, at.z, h.spot.yaw); e.mild = true; send(e, h.way.slice(1), DRIVEN, i % 2 ? 0.9 : -0.9); });
  },
  tick(zone, h) {
    const foes = foesOf(zone, h), [man] = folkOf(zone, h);
    if (foes.length === 0) return 'well';
    if (foes.some(engaged)) { if (man) { man.spd = 0; man.doing = 'watch'; } atMostTwo(zone, foes); return null; }
    onward(zone, foes);
    if (man) {
      // Kept to them and not to the road: on a line of his own he once stuck fast at a gatepost, and they walked off without him.
      const lead = foes[0]!, off = h.def.folk[0]!.behind ? -3.2 : 2.6, to = { x: lead.move.x + Math.sin(lead.move.yaw) * off, z: lead.move.z + Math.cos(lead.move.yaw) * off }, d = Math.hypot(to.x - man.move.x, to.z - man.move.z);
      if (d < 0.7 && lead.spd < 0.4) man.spd = 0; else if (d > 0.15) { man.doing = null; stepTo(zone, man, to, Math.min(3.4, DRIVEN * 0.75 + d * 0.8)); }
      h.at.x = man.move.x; h.at.z = man.move.z;
    }
    return zone.now - h.began > h.def.lasts * 1000 && !foes.some(engaged) ? 'badly' : null;
  },
  end(zone, h) {
    const [man] = folkOf(zone, h);
    if (h.how === 'badly' || !man) return;
    // Home is where they have come from: back to where it began, and on along the road behind it.
    const off = (p: { x: number; z: number }): number => Math.hypot(p.x - man.move.x, p.z - man.move.z), i = h.way.reduce((b, p, k) => (off(p) < off(h.way[b]!) ? k : b), 0);
    h.way = [{ x: man.move.x, z: man.move.z }, ...h.way.slice(0, i).reverse(), ...ahead(behind(h.spot), 260).slice(1)]; h.next.clear();
  },
};
const DRIVEN = 1.55;

const HAUL: Plot = {
  begin(zone, h) {
    h.way = ahead(h.spot, 420);
    h.who.forEach((id, i) => { const at = place(h, 0, -i * 1.9), e = foe(zone, h, id, at.x, at.z, h.spot.yaw); e.mild = true; send(e, h.way.slice(1), 1.7); });
    const p = h.def.prop!, crate = person(zone, h, p.body, p.name, p.dx, p.dz); h.prop = crate.id;
  },
  tick(zone, h) {
    const foes = foesOf(zone, h), crate = h.prop === null ? undefined : zone.npcs.get(h.prop);
    if (foes.length === 0) { if (crate) crate.move.y = zone.collision.height(crate.move.x, crate.move.z); return 'well'; }
    if (foes.some(engaged)) { atMostTwo(zone, foes); if (crate) crate.move.y = zone.collision.height(crate.move.x, crate.move.z); } else if (crate) {
      onward(zone, foes);
      // Between the first two of them, at the height of their arms, and never quite level.
      const [a, b = a] = foes; crate.move.x = (a!.move.x + b!.move.x) / 2; crate.move.z = (a!.move.z + b!.move.z) / 2; crate.move.y = zone.collision.height(crate.move.x, crate.move.z) + 0.75; crate.move.yaw = a!.move.yaw; zone.grid.update(crate);
      h.at.x = crate.move.x; h.at.z = crate.move.z;
    }
    return zone.now - h.began > h.def.lasts * 1000 && !foes.some(engaged) ? 'badly' : null;
  },
  end() {},
};
/** They stand in the road and want something. He talks; in the end he pays or they get tired of it. */
const STOP: Plot = {
  begin(zone, h) {
    const c = h.def.folk[0]!, man = person(zone, h, c.body, c.name, 0, -0.9); man.doing = 'talk'; h.folk.push(man.id);
    h.who.forEach((id, i) => {
      const at = place(h, (i - (h.who.length - 1) / 2) * 1.5, 1.2), e = foe(zone, h, id, at.x, at.z, h.spot.yaw + Math.PI); e.mild = true;
      // Hands in their belts: they have all day, and nothing drawn yet.
      e.ai.doing = i === 0 ? 'talk' : 'watch'; e.ai.until = zone.now + h.def.lasts * 1000; e.ai.lookYaw = h.spot.yaw + Math.PI; e.ai.nextLookAt = Infinity;
    });
  },
  tick(zone, h) {
    const foes = foesOf(zone, h), [man] = folkOf(zone, h), busy = foes.some(engaged);
    if (foes.length === 0) return 'well';
    if (busy) atMostTwo(zone, foes);
    if (man) man.doing = busy ? 'watch' : 'talk';
    return zone.now - h.began > h.def.lasts * 1000 && !busy ? (h.lucky ? 'well' : 'badly') : null;
  },
  end(zone, h) { h.way = ahead(h.spot, 260); for (const e of foesOf(zone, h)) goAway(zone, e, h, 1.7); },
};
/** From how near one hears them; how near one has to come for a word of one's own; and how long they wait for somebody to hear it. */
const EARSHOT_M = 27, GREETS_M = 6.5, GREET_MS = 3800, WAITS_MS = 150_000;
/** Nobody is in trouble. They are at it before anybody comes, and what they have to say to each other begins when somebody can hear it. */
const QUIET: Plot = {
  begin(zone, h) {
    const { folk, beasts: b, prop } = h.def, face = (e: NpcEntity): void => { e.move.yaw = Math.atan2(h.spot.x - e.move.x, h.spot.z - e.move.z); };
    if (prop) h.prop = person(zone, h, prop.body, prop.name, prop.dx, prop.dz).id;
    for (const c of folk) { const e = person(zone, h, c.body, c.name, ...(c.at ?? [0, 0])); face(e); e.doing = c.doing ?? 'talk'; h.folk.push(e.id); }
    if (b) for (let i = 0; i < b.n; i++) { const e = person(zone, h, b.body, b.name, (b.at?.[0] ?? 0) + (i % 2) * 1.3, (b.at?.[1] ?? 0) + Math.floor(i / 2) * 1.4 + (i % 2) * 0.5, h.spot.yaw + 1.9 + i * 2.1); e.doing = b.doing ?? 'watch'; h.beasts.push(e.id); }
  },
  tick(zone, h) {
    const play = h.def.play ?? [], folk = folkOf(zone, h);
    if (zone.now < h.speaks) return null;
    if (h.beat === 0 && nearest(zone, h.at.x, h.at.z) > EARSHOT_M) return zone.now - h.began > WAITS_MS ? 'well' : null;
    // Whoever comes right up to them gets a word in between, once.
    const p = h.beat > 0 && h.def.passer ? [...zone.players.values()].find((q) => !h.met.has(q.id) && Math.hypot(q.move.x - h.at.x, q.move.z - h.at.z) < GREETS_M) : undefined, words = h.def.passer?.filter((t) => t !== h.said);
    if (p && words?.length && folk[0]) { h.met.add(p.id); h.said = words[Math.floor(zone.rng() * words.length)]!; const by = folk[h.met.size % folk.length]!; by.move.yaw = Math.atan2(p.move.x - by.move.x, p.move.z - by.move.z); cry(zone, by, h.said); h.speaks = zone.now + GREET_MS; return null; }
    const b = play[h.beat++], e = b && folk[b.by];
    if (!b) return 'well';
    h.speaks = zone.now + b.ms;
    if (e) { if (b.doing !== undefined) e.doing = b.doing; e.move.yaw = Math.atan2(h.spot.x - e.move.x, h.spot.z - e.move.z); if (b.say) cry(zone, e, b.say); }
    if (b.beasts !== undefined) for (const id of h.beasts) { const a = zone.npcs.get(id); if (a) a.doing = b.beasts; }
    return null;
  },
  end(zone, h) { h.way = homeward(zone, ahead(h.spot, 260)); h.back = homeward(zone, ahead(behind(h.spot), 260)); },
};
export const PLOTS: Readonly<Record<WaysidePlot, Plot>> = { stand: STAND, siege: SIEGE, drive: DRIVE, haul: HAUL, stop: STOP, quiet: QUIET };

const behind = (s: Spot): Spot => ({ ...s, dir: s.dir === 1 ? -1 : 1 });

/** Those of a quiet scene, when it has all been said. Children run, whoever has a beast walks behind it, and a cart comes after whoever pulls it. */
function goHome(zone: Zone, h: Happening, folk: readonly NpcEntity[], cart: NpcEntity | undefined): void {
  const how = h.def.leaves ?? 'on', beasts = h.beasts.map((id) => zone.npcs.get(id)).filter((e): e is NpcEntity => !!e), [first] = beasts;
  if (how === 'stay') return;
  const way = how === 'back' ? h.back : h.way;
  beasts.forEach((e, i) => goOn(zone, h, e, 1.8 - i * 0.05, way));
  if (cart && first && Math.hypot(first.move.x - cart.move.x, first.move.z - cart.move.z) > 5.4) goOn(zone, h, cart, 1.8, way);
  folk.forEach((e, i) => goOn(zone, h, e, h.def.folk[i]?.body === 'folk_child' ? 3.7 - i * 0.3 : 1.75 - i * 0.12, how === 'apart' && i % 2 ? h.back : way));
}
/** Afterwards: everybody goes his way, until nobody sees him any more. */
export function wander(zone: Zone, h: Happening): void {
  const well = h.how !== 'badly', plot = h.def.plot, wait = zone.now - h.since < 4500, man = folkOf(zone, h), cart = (plot === 'siege' || h.def.prop?.goes) && plot !== 'haul' && h.prop !== null ? zone.npcs.get(h.prop) : undefined;
  // Whoever has left goes on leaving, one by one, even if somebody follows him.
  if (plot !== 'drive' && plot !== 'haul') for (const e of foesOf(zone, h)) if (!engaged(e)) onward(zone, [e]);
  if (plot === 'quiet') { if (!wait) goHome(zone, h, man, cart); return; }
  if (plot === 'haul' || (plot === 'stand' && !well)) { if (plot === 'haul' && !well) HAUL.tick(zone, h); return; }
  if (plot === 'drive' && !well) { DRIVE.tick(zone, h); return; }
  if (wait) { for (const e of man) { e.spd = 0; e.doing = well ? 'talk' : null; } return; }
  if (plot !== 'siege') { for (const e of man) goOn(zone, h, e, 1.7); return; }
  const beasts = h.beasts.map((id) => zone.npcs.get(id)).filter((e): e is NpcEntity => !!e), [first] = beasts;
  // The first of them leads, the others come after it, none in step with another; and the cart behind its ram.
  if (well) { beasts.forEach((e, i) => goOn(zone, h, e, 1.9 - i * 0.07)); if (cart && first && Math.hypot(first.move.x - cart.move.x, first.move.z - cart.move.z) > 5.4) goOn(zone, h, cart, 1.9); for (const e of man) goOn(zone, h, e, 2); return; }
  // Every other one this way, the rest that way, and the cart stays where it is.
  beasts.forEach((e, i) => goOn(zone, h, e, 5.6 - i * 0.3, i % 2 ? h.back : h.way)); for (const e of man) goOn(zone, h, e, 4.8, h.back);
}

export const cry = (zone: Zone, e: NpcEntity | EnemyEntity, text: string): void => emitAt(zone, { e: 'say', id: e.id, text, aside: true }, e.move.x, e.move.z);
