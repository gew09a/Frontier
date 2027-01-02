import { ENEMIES, WORLD_ABILITIES, contSlope, hashString, mulberry32, regionAt, resolveCollisions, waterAt, type AbilityDef, type EnemyId } from '@frontier/shared';
import type { Station } from '@frontier/shared/crafts';
import { FRONT_MATERIALS, OWN_CAMP, THE_GROUND, WILD_KINDS, campSpots, deepOn, whyNoCamp, wildStrength, type WireOwnCamp } from '@frontier/shared/frontline';
import { sendInventory } from '../../../sim/combat/loot.ts';
import { startWork } from '../../../sim/combat/playerCasts.ts';
import { requestState } from '../../../sim/ai/types.ts';
import { createEnemy, createNpc, type NpcEntity, type PlayerEntity } from '../../../sim/entities.ts';
import { addEntity, emitAt, removeEntity, type Zone } from '../../../sim/zone.ts';
import { ON_PITCH } from '../../pitch.ts';
import { changePurse, spendOn } from '../../purse.ts';
import { isDark } from '../../vale/night.ts';
import { did } from '../gear/did.ts';
import { beyond } from '../deep/front.ts';
import { selfOf, warIn } from '../war/state.ts';

/** Camps of people's own (shared/src/frontline/wild/camp.ts). They are kept in mind only: a server that starts again has forgotten them, and the way to a new one is short. */
interface Camp { owner: string; name: string; x: number; z: number; wake: { x: number; z: number; yaw: number }; fire: number; bed: number; bench: number; until: number; lit: boolean; /** When something large has seen the fire, if it does; null: not tonight. */ seenAt: number | null; night: boolean; guest: number | null }
const camps = new WeakMap<Zone, Camp[]>();
const EVERY_TICKS = 10, CLEAR_MS = 45_000;
const refuse = (p: PlayerEntity, text: string): void => { p.outbox.push({ t: 'notice', text, kind: 'error' }); }, tell = (p: PlayerEntity, text: string): void => { p.outbox.push({ t: 'notice', text, kind: 'info' }); };
const near = (p: PlayerEntity, c: { x: number; z: number }, r: number): boolean => Math.hypot(p.move.x - c.x, p.move.z - c.z) < r;

/** Behind their line, and that counts (deep/): then one is not at home there. */
const isOutThere = (zone: Zone, c: { x: number; z: number }): boolean => { const f = deepOn() ? warIn(zone) : undefined; return f !== undefined && beyond(f, c.x, c.z); };
/** What it would cost him: of each family the plainest he has. Null: he has not got enough. */
function billOf(p: PlayerEntity): Record<string, number> | null {
  const out: Record<string, number> = {};
  for (const [family, n] of Object.entries(OWN_CAMP.bill)) { let left = n!; for (const m of FRONT_MATERIALS.filter((q) => q.family === family).sort((a, b) => a.ilvl - b.ilvl)) { const take = Math.min(left, p.inv.goods[m.id] ?? 0); if (take > 0) { out[m.id] = take; left -= take; } } if (left > 0) return null; }
  return out;
}
const levelHere = (zone: Zone, x: number, z: number, y: number): boolean => { const at = resolveCollisions(zone.collision, x, z, 1); return Math.hypot(at.x - x, at.z - z) < 0.5 && contSlope(x, z) < 0.45 && !waterAt(x, z) && Math.abs(zone.collision.height(x, z) - y) < 1.6; };

export function pitchCamp(zone: Zone, p: PlayerEntity): void {
  const all = camps.get(zone); if (!zone.front || !all) return refuse(p, 'You can\'t set up a camp in here.');
  if (p.self.combat) return refuse(p, 'You can\'t do that in combat.');
  if (p.mount !== null) return refuse(p, 'Dismount first.');
  const { x, y, z } = p.move, mine = selfOf(p), why = whyNoCamp(x, z, all.filter((c) => c.owner !== mine)); if (why) return refuse(p, why);
  const bill = billOf(p); if (!bill) return refuse(p, `You need ${OWN_CAMP.bill.hide} hides and ${OWN_CAMP.bill.timber} timber of any kind.`);
  let at: ReturnType<typeof campSpots> | null = null;
  for (let i = 0; i < 12 && !at; i++) { const q = campSpots(x, z, p.move.yaw + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.52); if ([q.fire, q.bed, q.bench].every((s) => levelHere(zone, s.x, s.z, y))) at = q; }
  if (!at) return refuse(p, 'There isn\'t enough level ground here.');
  p.inv = spendOn(p.inv, 0, bill); sendInventory(p);
  for (const c of all.filter((o) => o.owner === mine)) strike(zone, c);
  const bed = createNpc(zone.nextId(), 'thing', `${p.name}'s Camp`, null, at.bed.x, at.bed.z, at.bed.yaw, zone.collision, { body: 'own_camp' });
  bed.kind = 'object'; bed.wire.k = 'object'; addEntity(zone, bed);
  // Good for what the bench at the portal is good for: whoever has filled his bag out here need not go back for it.
  const station: Station = { id: `camp:${bed.id}`, zone: 'continent', trade: 'smith', name: 'Crafting Bench', verb: 'Craft weapons and armor', ...at.bench, plain: true };
  const bench = createNpc(zone.nextId(), 'station', station.name, null, at.bench.x, at.bench.z, at.bench.yaw, zone.collision, { craft: { station } }); addEntity(zone, bench);
  const c: Camp = { owner: mine, name: p.name, x: at.fire.x, z: at.fire.z, wake: at.wake, fire: 0, bed: bed.id, bench: bench.id, until: zone.now + OWN_CAMP.lastsMs, lit: true, seenAt: null, night: false, guest: null };
  all.push(c); light(zone, c, true); told(zone, p);
  tell(p, isOutThere(zone, c) ? 'Camp set up. You recover faster at the fire, and you can craft at the bench. You can\'t respawn here: this is behind enemy lines.' : 'Camp set up. You recover faster at the fire, you can craft at the bench, and you respawn here if you die nearby.');
  did(zone, p, 'own_camp');
}
ON_PITCH.push(pitchCamp);
/** The fire, burning or out. */
function light(zone: Zone, c: Camp, on: boolean): void {
  if (c.fire) removeEntity(zone, c.fire);
  const e = createNpc(zone.nextId(), 'thing', on ? 'Campfire' : 'Campfire (out)', null, c.x, c.z, 0, zone.collision, { body: on ? 'heath_fire' : 'cook_pot' });
  e.kind = 'object'; e.wire.k = 'object'; addEntity(zone, e); c.fire = e.id; c.lit = on;
}
function strike(zone: Zone, c: Camp): void { for (const id of [c.fire, c.bed, c.bench]) if (zone.npcs.has(id)) removeEntity(zone, id); camps.set(zone, camps.get(zone)!.filter((o) => o !== c)); }

// ── F at the fire and at the bed ────────────────────────────────────────────────

type Does = 'cook' | 'douse' | 'light' | 'pack';
const campOf = (zone: Zone, e: NpcEntity): { c: Camp; fire: boolean } | null => { for (const c of camps.get(zone) ?? []) if (c.fire === e.id || c.bed === e.id) return { c, fire: c.fire === e.id }; return null; };
/** Meat first; then the fire is put out or lit, by whoever sits at it; and only he himself packs it up. */
function doesHere(p: PlayerEntity, c: Camp, fire: boolean): Does | null {
  if (!fire) return c.owner === selfOf(p) ? 'pack' : null;
  return !c.lit ? 'light' : (p.inv.goods.game_meat ?? 0) >= OWN_CAMP.meat ? 'cook' : 'douse';
}
const WORK: Readonly<Record<Does, { def: AbilityDef; prompt: string }>> = { cook: { def: WORLD_ABILITIES.use_camp_cook, prompt: 'Cook meat' }, douse: { def: WORLD_ABILITIES.use_camp_fire, prompt: 'Put the fire out' }, light: { def: WORLD_ABILITIES.use_camp_fire, prompt: 'Light the fire' }, pack: { def: WORLD_ABILITIES.use_camp_pack, prompt: 'Pack up' } };
export function useCamp(zone: Zone, p: PlayerEntity, e: NpcEntity, at: number): boolean {
  const q = campOf(zone, e); if (!q) return false;
  const does = doesHere(p, q.c, q.fire);
  if (!does) { emitAt(zone, { e: 'say', id: e.id, text: `${q.c.name}'s camp.`, aside: true }, e.move.x, e.move.z, p.id); return true; }
  if (p.casting || p.mods.stunned) return true;
  if (p.self.combat) { refuse(p, 'You can\'t do that in combat.'); return true; }
  startWork(zone, p, WORK[does].def, e.id, at); return true;
}
export function finishCamp(zone: Zone, p: PlayerEntity, e: NpcEntity): boolean | null {
  const q = campOf(zone, e); if (!q) return null;
  const { c } = q, does = doesHere(p, c, q.fire); if (!does) return false;
  if (does === 'cook') { const n = Math.floor((p.inv.goods.game_meat ?? 0) / OWN_CAMP.meat); if (n < 1) return false; p.inv = changePurse(p.inv, 0, { game_meat: -n * OWN_CAMP.meat, camp_roast: n }); emitAt(zone, { e: 'loot', items: [], goods: { camp_roast: n }, from: 'corpse' }, p.move.x, p.move.z, p.id); sendInventory(p); return true; }
  if (does === 'pack') {
    // Half of it is still good.
    const back = Object.entries(OWN_CAMP.bill).map(([family, n]) => [FRONT_MATERIALS.filter((m) => m.family === family).sort((a, b) => a.ilvl - b.ilvl)[0]!.id, Math.floor(n! / 2)] as const);
    strike(zone, c); p.inv = changePurse(p.inv, 0, Object.fromEntries(back)); sendInventory(p); told(zone, p); tell(p, 'Camp packed up. You got half of the materials back.'); return true;
  }
  light(zone, c, does === 'light'); c.seenAt = null; for (const o of zone.players.values()) if (selfOf(o) === c.owner) told(zone, o);
  return true;
}
const metas = new Map<string, Record<string, string | number | boolean | null>>();
export function campMeta(zone: Zone, p: PlayerEntity, e: NpcEntity): Record<string, string | number | boolean | null> | null {
  const q = campOf(zone, e); if (!q) return null;
  const does = doesHere(p, q.c, q.fire), key = does ?? '-'; let m = metas.get(key);
  if (!m) metas.set(key, m = { use: does ? 'work' : 'talk', usable: true, ms: does ? WORK[does].def.castMs : 0, quest: null, mark: null, ...(does ? { prompt: WORK[does].prompt } : { prompt: 'Look at the camp' }) });
  return m;
}
/** In his own bed, if it is not too far; the war's own beds are asked first when they are nearer. */
export function campWake(zone: Zone, x: number, z: number, p: PlayerEntity | null): { x: number; z: number; yaw: number } | null {
  const mine = p && camps.get(zone)?.find((c) => c.owner === selfOf(p));
  // Behind their line as well: nothing is to stand in the way of whoever wants to go there (the owner, 30 December). With "behind the lines" on nobody wakes up out there: his notes of the same day say so.
  return mine && Math.hypot(mine.x - x, mine.z - z) < OWN_CAMP.wake && !isOutThere(zone, mine) ? mine.wake : null;
}

// ── What goes on there ──────────────────────────────────────────────────────────

export function settleCamps(zone: Zone): void { camps.set(zone, []); }
const wireOf = (zone: Zone, c: Camp): WireOwnCamp => ({ x: Math.round(c.x), z: Math.round(c.z), ms: Math.max(0, Math.round(c.until - zone.now)), lit: c.lit });
/** He knows where his own is, and nobody else is told. */
export function told(zone: Zone, p: PlayerEntity): void { const c = camps.get(zone)?.find((o) => o.owner === selfOf(p)); p.outbox.push({ t: 'own_camp', camp: c ? wireOf(zone, c) : null }); }
export function runCamps(zone: Zone): void {
  const all = camps.get(zone);
  if (!all?.length || zone.tick % EVERY_TICKS !== 5) return;
  const dark = isDark();
  for (const c of all) {
    const about = [...zone.players.values()].filter((p) => p.state !== 'dead' && near(p, c, OWN_CAMP.light));
    if (zone.now > c.until && about.length === 0) { strike(zone, c); for (const p of zone.players.values()) if (selfOf(p) === c.owner) { told(zone, p); tell(p, 'Your camp has been removed.'); } continue; }
    if (c.guest !== null && !zone.enemies.has(c.guest)) c.guest = null;
    // Held up by a tree on the way it would stand there and rage: once more, from where it is.
    const held = c.guest === null ? undefined : zone.enemies.get(c.guest); if (held?.march?.arrived && held.threat.entries.size === 0 && Math.hypot(held.move.x - c.x, held.move.z - c.z) > 14) { const { x, z } = held.move; held.state = 'idle'; held.march = { ...held.march, path: [{ x, z }, { x: c.x + (x - c.x) * 0.05, z: c.z + (z - c.z) * 0.05 }], next: 1, arrived: false }; }
    if (!c.lit) continue;
    // Whoever has cleared the ground he sleeps on has it cleared for as long as he sits there: nobody comes back beside the fire.
    if (about.length > 0) for (const slot of zone.slots) if (slot.entityId === null && slot.respawnAt < zone.now + CLEAR_MS && Math.hypot(slot.spawn.x - c.x, slot.spawn.z - c.z) < OWN_CAMP.light + 9) slot.respawnAt = zone.now + CLEAR_MS;
    for (const p of about) if (near(p, c, OWN_CAMP.rest) && !p.self.combat && p.hp < p.stats.maxHp) p.hp = Math.min(p.stats.maxHp, p.hp + Math.round(p.stats.maxHp * OWN_CAMP.breath * EVERY_TICKS * 0.05));
    // What is small does not come into the light, unless somebody has begun with it.
    if (about.length > 0) for (const e of zone.awake.values()) if (e.def.small && e.state !== 'dead' && e.state !== 'evade' && e.id !== c.guest && Math.hypot(e.move.x - c.x, e.move.z - c.z) < OWN_CAMP.light && e.hp >= e.stats.maxHp && e.threat.entries.size > 0 && [...e.threat.entries.values()].every((v) => v <= 1)) { e.threat.entries.clear(); e.target = null; requestState(e, 'evade'); }
    nightAt(zone, c, dark, about);
  }
}
/** From out there to the fire on foot, without a rock, a bank or a pond in the way: it walks straight on, and would stand before them all night. */
function straightTo(zone: Zone, c: Camp, a: number, wide: number): boolean {
  for (let d = OWN_CAMP.comes; d > 4; d -= 3) {
    const x = c.x + Math.sin(a) * d, z = c.z + Math.cos(a) * d, at = resolveCollisions(zone.collision, x, z, wide);
    if (contSlope(x, z) > 0.55 || (waterAt(x, z)?.depth ?? 0) > 0.7 || Math.hypot(at.x - x, at.z - z) > 0.5) return false;
  }
  return true;
}
/** Once a night, now and then, something large comes to see whose fire it is. Whoever puts it out in time has not been seen. */
function nightAt(zone: Zone, c: Camp, dark: boolean, about: readonly PlayerEntity[]): void {
  if (dark !== c.night) { c.night = dark; const luck = mulberry32(hashString(`${c.owner} ${Math.floor(Date.now() / 1_000_000)}`)), [a, b] = OWN_CAMP.seenAfterMs; c.seenAt = dark && luck() < OWN_CAMP.seen ? zone.now + a + luck() * (b - a) : null; }
  if (c.seenAt === null || zone.now < c.seenAt || about.length === 0) return;
  c.seenAt = null;
  const nature = THE_GROUND.nature(c.x, c.z), country = regionAt(c.x, c.z), kinds = WILD_KINDS.filter((k) => k.way === 'giant' && nature !== null && k.in.includes(nature)), k = kinds[Math.floor(zone.rng() * kinds.length)]; if (!k || country === null) return;
  for (let i = 0; i < 40; i++) {
    const a = zone.rng() * Math.PI * 2, x = c.x + Math.sin(a) * OWN_CAMP.comes, z = c.z + Math.cos(a) * OWN_CAMP.comes; if (!THE_GROUND.free(x, z, true) || (i < 30 && !straightTo(zone, c, a, ENEMIES[k.enemy as EnemyId].radius + 0.4))) continue;
    const e = createEnemy(zone.nextId(), ENEMIES[k.enemy as EnemyId], wildStrength(c.x, c.z, country) + 0.8, x, z, a + Math.PI, 8, null, zone.collision);
    e.march = { path: [{ x, z }, { x: c.x + Math.sin(a) * 3, z: c.z + Math.cos(a) * 3 }], next: 1, aside: 0, arrived: false, siege: null, patrol: false, run: 2.2, gate: 0, yard: null, prowlAt: 0 };
    requestState(e, 'march'); addEntity(zone, e); c.guest = e.id;
    for (const p of about) p.outbox.push({ t: 'notice', kind: 'siege', text: 'A large beast has noticed your campfire and is coming closer.' });
    return;
  }
}
/** Dev: tonight, and now. */
export function drawGuest(zone: Zone, p: PlayerEntity): boolean { const c = camps.get(zone)?.find((o) => o.owner === selfOf(p)); if (!c) return false; c.night = isDark(); c.seenAt = zone.now; return true; }
