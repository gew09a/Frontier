import { WORLD_ABILITIES, type AbilityDef, type FrontClientMsg, type InteractMeta } from '@frontier/shared';
import { MATERIALS } from '@frontier/shared/crafts';
import { BUILD_MS, WAR, asGood, enginesFor, roomAt, whyNotCamp, hoursIn, isOurs, nextPlot, nodeOf, total, whyNotPlant, oursBeside, siegeHands, siegeSpot, type NodeId, type PlotKind } from '@frontier/shared/frontline';
import { sendInventory } from '../../../sim/combat/loot.ts';
import { startWork } from '../../../sim/combat/playerCasts.ts';
import type { NpcEntity, PlayerEntity } from '../../../sim/entities.ts';
import { emitAt, type Zone } from '../../../sim/zone.ts';
import { changePurse } from '../../purse.ts';
import { inReach } from '../../questGiver.ts';
import { takeSpare } from '../gear/spare.ts';
import { dressSoldiers } from './barracks.ts';
import { campSpot } from './before.ts';
import { blowHorn } from './horn.ts';
import { picketWhy } from './pickets.ts';
import { ON_DEED, act, share, type FrontDeed } from './run.ts';
import { SOLDIERS_SAY } from './sayings.ts';
import { getUp } from './soldiers.ts';
import { seeTo, thingOf } from './streets.ts';
import { salvage } from './wreck.ts';
import { lendHand, roleOf, together, warIn, type FrontWar, type Role } from './state.ts';

/** What F does in this war: plant a banner, load and build by hand, get a soldier on his feet, bring something for the stores and the soldiers, hear what somebody thinks of it all. */
const refuse = (p: PlayerEntity, text: string): void => { p.outbox.push({ t: 'notice', text, kind: 'error' }); };
/** Something is being loaded in this yard. */
const loadsHere = (f: FrontWar, node: Role['node']): boolean => Object.values(f.war.nodes).some((n) => n.loading?.from === node && n.loading.convoy === null);
/** The place of theirs for which rams are made in this yard, and there is wood and iron for them; null: none. */
const ramsFor = (f: FrontWar, node: Role['node']): NodeId | null => { const at = f.war.nodes[node]; if ((at.plots.workshop ?? 0) < 1 || total(at.goods) < 2) return null; for (const [id, n] of Object.entries(f.war.nodes) as [NodeId, (typeof f.war.nodes)[NodeId]][]) if (n.phase === 'enemy' && n.before?.from === node && n.before.built >= 1 && n.before.engines + n.before.rolling < enginesFor(f.plan, id)) return id; return null; };

/** What F would begin here: the work, or why not. Null: nothing to work at. */
function workAt(f: FrontWar, e: NpcEntity, r: Role): { why: string | null; def: AbilityDef; prompt: string } | null {
  const n = f.war.nodes[r.node];
  switch (r.job) {
    case 'banner': return { why: whyNotPlant(f.plan, f.war, r.node), def: WORLD_ABILITIES.use_front_banner, prompt: 'Plant the banner' };
    case 'stores': case 'yard': return loadsHere(f, r.node) ? { why: null, def: WORLD_ABILITIES.use_front_load, prompt: 'Load the wagons' } : ramsFor(f, r.node) ? { why: null, def: WORLD_ABILITIES.use_front_build, prompt: 'Lend a hand with the rams' } : null;
    case 'plot': { const k = nextPlot(n.plots); return { why: k === null ? 'Everything stands already.' : WAR.plots[k].goods > 0 && total(n.goods) < 1 ? 'There is nothing left to build with. Bring something, or wait for a wagon.' : null, def: WORLD_ABILITIES.use_front_build, prompt: k ? `Lend a hand with ${PLOT_WORDS[k]}` : '' }; }
    case 'soldier': return e.state === 'dead' ? { why: null, def: WORLD_ABILITIES.use_front_help, prompt: 'Get him on his feet' } : null;
    case 'street': { const t = thingOf(f, r.node, r.key); return t ? { why: null, def: WORLD_ABILITIES[THING_WORK[t.key]], prompt: t.prompt } : null; }
    // A picket that has fallen: some of ours stay. The ground before a place of theirs, and our camp there.
    case 'picket': return { why: picketWhy(f, r.key), def: WORLD_ABILITIES.use_front_banner, prompt: 'Leave four of ours here' };
    case 'siege': { const b = n.before; return !b ? { why: whyNotCamp(f.plan, f.war, r.node), def: WORLD_ABILITIES.use_front_build, prompt: 'Mark out our siege camp' } : b.built < 1 && b.given / b.need > b.built + 1e-6 ? { why: null, def: WORLD_ABILITIES.use_front_build, prompt: 'Lend a hand with the siege camp' } : null; }
    case 'wreck': return { why: (f.wrecks.get(e.id)?.n ?? 0) > 0 ? null : 'There is nothing left in it.', def: WORLD_ABILITIES.use_front_load, prompt: 'Save what is left' };
    default: return null;
  }
}
const THING_WORK = { pitch: 'use_front_tip', beacon: 'use_host_fire', bell: 'use_front_cut', store: 'use_front_burn' } as const;
/** Whom one brings things to: the yard master, the stores and the barracks of a place of ours that nobody is fighting for. */
const takesThings = (f: FrontWar, r: Role): boolean => { const n = f.war.nodes[r.node]; return r.job === 'siege' ? n.before !== undefined && n.before.given < n.before.need : (r.job === 'yard' || r.job === 'stores' || r.job === 'barracks') && isOurs(n) && n.phase !== 'contested'; };

export function useFrontThing(zone: Zone, p: PlayerEntity, e: NpcEntity, at: number): boolean {
  const f = warIn(zone), r = roleOf(e);
  if (!f || !r) return false;
  // The yard master listens; whoever wants to load goes to the stores.
  const work = r.job === 'yard' ? null : workAt(f, e, r);
  if (work) {
    if (work.why) { refuse(p, work.why); return true; }
    if (p.casting || p.mods.stunned) return true;
    if (p.control.moving) emitAt(zone, { e: 'castStop', src: p.id, abil: work.def.id, reason: 'moved' }, p.move.x, p.move.z, p.id); else startWork(zone, p, work.def, e.id, at);
    return true;
  }
  if (takesThings(f, r)) { if (e.kind === 'npc') e.move.yaw = Math.atan2(p.move.x - e.move.x, p.move.z - e.move.z); p.outbox.push({ t: 'depot', npc: e.id, node: r.node }); return true; }
  if (e.kind === 'npc') { if (e.state === 'dead') return true; e.move.yaw = Math.atan2(p.move.x - e.move.x, p.move.z - e.move.z); const l = LINES[r.job] ?? LINES.folk!; emitAt(zone, { e: 'say', id: e.id, text: l[(e.id + Math.floor(zone.now / 5000)) % l.length]! }, e.move.x, e.move.z, p.id); }
  return true;
}
/** Whoever counts what people do hears of a hand somebody has lent (gear/doing.ts, tales/part.ts). */
function thank(f: FrontWar, p: PlayerEntity, what: FrontDeed, node: NodeId): void { for (const tell of ON_DEED) tell(f.zone, p, what, node); }
export function finishFrontWork(zone: Zone, p: PlayerEntity, e: NpcEntity): boolean | null {
  const f = warIn(zone), r = roleOf(e);
  if (!f || !r) return null;
  const work = r.job === 'yard' ? null : workAt(f, e, r);
  if (!work) return r.job === 'stores' || r.job === 'soldier' ? false : null;
  if (work.why !== null) return false;
  switch (r.job) {
    case 'banner': lendHand(f, r.node, [p]); act(f, { t: 'plant', node: r.node }); return true;
    case 'stores': { const to = loadsHere(f, r.node) ? null : ramsFor(f, r.node); if (to) { act(f, { t: 'forge', node: to, ms: BUILD_MS * 2 }); share(f, to, [p], 1); thank(f, p, 'build', r.node); break; } } lendHand(f, `yard:${r.node}`, [p]); act(f, { t: 'load', node: r.node, n: 1 }); thank(f, p, 'load', r.node); break;
    case 'plot': lendHand(f, `plot:${r.node}`, [p]); act(f, { t: 'build', node: r.node, ms: BUILD_MS }); thank(f, p, 'build', r.node); break;
    case 'picket': act(f, { t: 'man', picket: r.key }); return true;
    case 'siege': if (!f.war.nodes[r.node].before) { act(f, { t: 'dig', node: r.node }); return true; } act(f, { t: 'raise', node: r.node, ms: BUILD_MS * 2 }); share(f, r.node, [p], 1); break;
    case 'wreck': if (!salvage(f, p, e)) return false; break;
    case 'street': { const t = thingOf(f, r.node, r.key); if (!t) return false; seeTo(f, r.node, t.key, p); thank(f, p, 'help', r.node); return true; }
    case 'soldier': if (!getUp(f, e)) return false; thank(f, p, 'help', r.node); return true;
    default: return null;
  }
  f.busy.set(p.id, e.id);
  return true;
}
/** Every tick: whoever has begun to load or to build goes on with it until he moves, or there is nothing left to do. */
export function goOnWorking(f: FrontWar): void {
  for (const [id, at] of f.busy) {
    f.busy.delete(id);
    const p = f.zone.players.get(id), e = f.zone.npcs.get(at), r = e && roleOf(e);
    if (!p || !e || !r || p.casting || p.queued || p.state === 'dead' || p.control.moving || p.self.combat) continue;
    const work = workAt(f, e, r);
    if (work && work.why === null) startWork(f.zone, p, work.def, e.id, f.zone.now); else if (work?.why && r.job === 'plot') refuse(p, work.why);
  }
}

// ── Things people bring ─────────────────────────────────────────────────────────

const HOURS = (h: number): string => (h < 0.75 ? 'half an hour' : h < 1.5 ? 'an hour' : `${Math.round(h)} hours`);
/** Somebody blows the horn, or has brought something: material for the stores, a piece of gear for the soldiers. */
export function askedOf(zone: Zone, p: PlayerEntity, msg: FrontClientMsg): boolean {
  const f = warIn(zone);
  if (!f) return false;
  if (msg.do === 'horn') { blowHorn(f, p); return true; }
  const e = zone.npcs.get(msg.npc), r = e && roleOf(e);
  if (!e || !r || p.state === 'dead') return true;
  if (!inReach(p, e)) { refuse(p, 'Too far away.'); return true; }
  if (!takesThings(f, r)) { refuse(p, 'Not while they are fighting over it.'); return true; }
  const n = f.war.nodes[r.node], { name } = nodeOf(f.plan, r.node);
  if (msg.do === 'spare') {
    const got = takeSpare(p, msg.uid);
    if (!got.item) { refuse(p, got.why); return true; }
    const h = hoursIn(got.item);
    act(f, { t: 'spare', node: r.node, item: got.item }); together(f, [p]); dressSoldiers(f, r.node);
    p.outbox.push({ t: 'notice', kind: 'info', text: `${got.item.name}: somebody at ${name} will fight in it for ${HOURS(h)}.` });
    thank(f, p, 'spare', r.node);
    return true;
  }
  const as = asGood(msg.id, MATERIALS[msg.id]), have = p.inv.goods[msg.id] ?? 0, camp = r.job === 'siege' ? n.before : undefined, room = !as ? 0 : r.job === 'siege' ? Math.ceil((camp?.need ?? 0) - (camp?.given ?? 0)) : Math.floor(roomAt(f.plan, n, r.node) * 1.25 - total(n.goods)), units = as ? Math.min(Math.floor(Math.min(msg.n, have) / as.pieces), room) : 0;
  if (!as) { refuse(p, 'Nobody here knows what to do with that.'); return true; }
  if (units < 1) { refuse(p, room < 1 ? `They have more ${as.good} here than they can stack.` : `It takes ${as.pieces} of those to be worth carrying in.`); return true; }
  p.inv = changePurse(p.inv, 0, { [msg.id]: -units * as.pieces }); sendInventory(p);
  lendHand(f, `yard:${r.node}`, [p]); if (r.job === 'siege') { act(f, { t: 'bring', node: r.node, n: units }); share(f, r.node, [p], units); } else act(f, { t: 'give', node: r.node, good: as.good, n: units }); together(f, [p]);
  p.outbox.push({ t: 'notice', kind: 'info', text: r.job === 'siege' ? `The siege camp before ${name} has ${units} more ${as.good}.` : `${name} has ${units} more ${as.good}.` });
  thank(f, p, 'give', r.node);
  return true;
}
type Meta = Record<string, string | number | boolean | null>;
const metas = new Map<string, Meta>();
export function frontThingMeta(zone: Zone, _p: PlayerEntity, e: NpcEntity): Meta | null {
  const f = warIn(zone), r = roleOf(e);
  if (!f || !r) return null;
  // Whoever marches with somebody walks at his elbow the whole time, and whoever is on watch stands where one fights: F is for what they have come for. What they have to say they say by themselves (soldiers.ts).
  const work = r.job === 'yard' ? null : workAt(f, e, r), does = work && work.why === null, takes = !does && takesThings(f, r), talk = e.kind === 'npc' && e.state !== 'dead' && r.job !== 'soldier', key = `${r.job}|${does ? work.prompt : ''}|${takes}|${talk}|${e.kind}`;
  let m = metas.get(key);
  if (!m) {
    const use: InteractMeta['use'] = does ? 'work' : takes || talk ? 'talk' : null, meta: InteractMeta = { use, usable: use !== null, ms: does ? work.def.castMs : 0, quest: null, mark: null, ...(does ? { prompt: work.prompt } : takes ? { prompt: BRING[r.job] ?? 'Hand something in' } : {}), ...(e.kind === 'npc' ? { title: TITLES[r.job] ?? '' } : {}) };
    // What one sees there belongs to the layout; this is only something to press F on.
    metas.set(key, m = { ...meta, ...(e.kind === 'object' && r.job !== 'wagon' && r.job !== 'wreck' ? { ghost: true } : {}) });
  }
  return m;
}
const BRING: Readonly<Partial<Record<Role['job'], string>>> = { barracks: 'Hand in spare gear', stores: 'Bring something to the stores', yard: 'Bring something to the yard master', siege: 'Bring something for the siege camp' };
const PLOT_WORDS: Readonly<Record<PlotKind, string>> = { palisade: 'the palisade', barracks: 'the barracks', workshop: 'the workshop', shrine: 'the shrine', board: 'the war board' };
const TITLES: Readonly<Partial<Record<Role['job'], string>>> = { soldier: 'Soldier of the Crossing', yard: 'Yard Master' };
const LINES: Readonly<Partial<Record<Role['job'], readonly string[]>>> = {
  soldier: SOLDIERS_SAY,
  yard: ['Three wagons, six oxen, and every one of them has an opinion. The wagons too.', 'If it is not tied down, it is a present for them.', 'Lend a hand or stand out of the way. Both help.'],
  folk: ['We had a house. Now we have a crate. It is a good crate.', 'My girl asks when we are going home. I say: look, a new kind of bird.', 'Do not look into it too long. It looks the same from both sides, and one of them is worse.', 'They want it back, of course. I would want it back.', 'I sleep in my boots. Everybody does. You should smell it.'],
};
/** Where somebody of ours wakes up: the nearest place that is not being fought over and has a shrine, else where we came ashore. */
export function wakeAt(zone: Zone, x: number, z: number): { x: number; z: number; yaw: number } | null {
  const f = warIn(zone);
  if (!f) return null;
  // In a town of theirs one street behind the last that is ours, never beside those who hold the next one: whoever falls has a way to come back, and comes back with the others.
  for (const s of f.sites.values()) { const { siege: q } = f.war.nodes[s.id], n = nodeOf(f.plan, s.id), at = q && q.won > 1 ? s.layout?.stages[q.won - 2] : undefined; if (at && f.war.nodes[s.id].phase === 'enemy' && Math.hypot(n.x - x, n.z - z) < n.r + 40) return { x: at.x, z: at.z, yaw: at.yaw }; }
  let best: { x: number; z: number; yaw: number } | null = null, d = Infinity;
  // Our siege camp before a place, as soon as it stands: whoever falls in the assault wakes up there.
  for (const n of f.plan.nodes) { const at = (f.war.nodes[n.id].before?.built ?? 0) >= 1 && !isOurs(f.war.nodes[n.id]) ? campSpot(f, n.id) : null, q = at ? Math.hypot(n.x - x, n.z - z) : Infinity; if (at && q < Math.min(d, n.r + 260)) { best = { x: at.x, z: at.z, yaw: at.yaw }; d = 0; } }
  // Whoever falls for a place of ours that they have come for: down our road, out of their sight, and not a kilometre off at the next one.
  if (!best) for (const n of f.plan.nodes) { const s = f.war.nodes[n.id], by = s.contest?.why === 'keeping' && Math.hypot(n.x - x, n.z - z) < n.r + 60 ? oursBeside(f.plan, f.war, n.id)[0]?.to : undefined, at = by && siegeSpot(f.plan, n.id, by); if (at) { best = siegeHands(at); d = 0; } }
  for (const n of f.plan.nodes) {
    const s = f.war.nodes[n.id], q = Math.hypot(n.x - x, n.z - z);
    if (!isOurs(s) || s.phase === 'contested' || (n.ring > 0 && (s.plots.shrine ?? 0) < 1) || q >= d) continue;
    const p = n.plots.find((o) => o.kind === 'shrine') ?? n.banner; best = { x: p.x + Math.sin(p.yaw) * 5, z: p.z + Math.cos(p.yaw) * 5, yaw: p.yaw }; d = q;
  }
  return best ?? { ...f.plan.start };
}
