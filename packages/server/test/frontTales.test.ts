import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { TaleDef, TaleGoal, WireTale } from '@frontier/shared';
import type { NodeId } from '@frontier/shared/frontline';
import type { EnemyEntity, NpcEntity, PlayerEntity } from '../src/sim/entities.ts';
import type { World } from '../src/sim/world.ts';
import type { Zone } from '../src/sim/zone.ts';
import type { FrontWar } from '../src/world/frontline/war/state.ts';

/** People and quests of the second world, on the real land: somebody plays every written one, and the war takes none of them away unpaid. */
vi.hoisted(() => { process.env.WORLD = 'frontline'; });
/* The great ones walk their ways by the wall clock (world/frontline/wild/great.ts): in some minutes of the day one of them comes along the road of somebody who is being walked somewhere, and nobody here is there to fight it. */
vi.mock('../src/world/frontline/wild/great.ts', async (real) => ({ ...await real<typeof import('../src/world/frontline/wild/great.ts')>(), runGreat: () => {} }));
const load = async () => ({
  s: await import('@frontier/shared'), stuff: await import('@frontier/shared/crafts'), f: await import('@frontier/shared/frontline'), land: await import('../src/world/land.ts'), world: await import('../src/sim/world.ts'), tele: await import('../src/sim/teleport.ts'), death: await import('../src/sim/combat/death.ts'),
  inter: await import('../src/world/interact.ts'), talk: await import('../src/world/vale/talk.ts'), tales: await import('../src/world/vale/tales.ts'), gather: await import('../src/world/crafts/gather.ts'), halls: await import('../src/world/frontline/halls/state.ts'), part: await import('../src/world/frontline/halls/part.ts'), st: await import('../src/world/frontline/war/state.ts'), run: await import('../src/world/frontline/war/run.ts'), dev: await import('../src/dev/frontCommands.ts'), jobs: await import('../src/world/frontline/jobs/state.ts'), made: await import('../src/world/crafts/make.ts'), did: await import('../src/world/frontline/gear/did.ts'), horn: await import('../src/world/frontline/war/horn.ts'), hands: await import('../src/world/frontline/war/hands.ts'), wild: await import('../src/world/frontline/gear/wild.ts'), caches: await import('../src/world/frontline/incidents/caches.ts'), boxes: await import('../../shared/src/realm/boxes.ts'), trouble: await import('../src/world/frontline/incidents/state.ts'), begin: await import('../src/world/frontline/incidents/run.ts'), ent: await import('../src/sim/entities.ts'), zone: await import('../src/sim/zone.ts'),
});
let m: Awaited<ReturnType<typeof load>>;
beforeAll(async () => { m = await load(); m.land.installRealLand(); }, 120_000);

interface Game { world: World; zone: Zone; f: FrontWar; p: PlayerEntity; step(ms: number): void; until(ok: () => boolean, ms: number): boolean; to(x: number, z: number): void; wire(id: string): WireTale | undefined }
function game(cls: 'warrior' | 'mage' | 'ranger' = 'warrior'): Game {
  const world = m.world.createWorld([m.s.CONTINENT], 3, 0, { start: 'continent' }), zone = world.startZone, f = m.st.warIn(zone)!, p = m.world.spawnPlayer(zone, 'Orla', cls);
  p.god = true;
  let now = 0, log: readonly WireTale[] = [];
  const g: Game = {
    world, zone, f, p,
    step(ms) { for (let t = 0; t < ms; t += 50) { p.lastInputAt = now; m.world.tickWorld(world, now += 50); for (const q of zone.faults.splice(0)) throw new Error(q.what, { cause: q.err }); for (const o of p.outbox.splice(0)) if (o.t === 'tales') log = o.log; } },
    until(ok, ms) { for (let t = 0; t < ms; t += 250) { if (ok()) return true; g.step(250); } return ok(); },
    to(x, z) { m.tele.teleportPlayer(zone, p, x, z); },
    wire: (id) => log.find((t) => t.id === id),
  };
  g.step(1500);
  return g;
}
/** Its camps and every quarter within have fallen, so whoever commands there comes out. */
const within = (g: Game, id: NodeId): void => {
  if (m.f.campNeeds(g.f.plan, id) > 0) g.f.war.nodes[id].before = { from: m.f.linksOf(g.f.plan, id).find((l) => g.f.war.nodes[l.to].phase === 'front')!.to, given: 99, need: 99, built: 1, engines: 9, rolling: 0, making: 0, wagonAt: g.f.war.now + 1e9 };
  m.dev.runFrontCommand(g.world, g.p, { k: 'node', do: 'quarter', id, n: 9 } as never); g.step(1500); };
const node = (g: Game, id: NodeId, what: 'camps' | 'captain' | 'phase', to?: string): void => { m.dev.runFrontCommand(g.world, g.p, { k: 'node', do: what, id, ...(to ? { to } : {}) } as never); g.step(1200); };
/** Whatever stands between the war and this quest is done by somebody else. */
function setStage(g: Game, t: TaleDef): void {
  const { node: id, open, board } = t.front!, nodes = g.f.plan.nodes, d = m.f.nodeOf(g.f.plan, id), want = board?.on ?? id;
  g.f.war.convoys = [];
  // Everything nearer to the portal is ours, and so is wherever whoever asks for it lives; peace takes the whole land.
  const ours = new Set(nodes.filter((o) => o.ring > 0 && (open.includes('peace') && !open.includes('front') || m.f.depthOf(g.f.plan, o.id) < m.f.depthOf(g.f.plan, id) || o.id === want || o.id === board?.to || t.front!.ours?.includes(o.id) || (board?.work === 'walk' && m.f.linksOf(g.f.plan, want).some((l) => l.to === o.id)) || o.id === m.f.homeOfPerson(t.giver))).map((o) => o.id));
  // A place as deep as all round it is reached from one of those.
  const round = m.f.linksOf(g.f.plan, id).map((l) => l.to).sort((a, b) => m.f.depthOf(g.f.plan, a) - m.f.depthOf(g.f.plan, b)); if (d.ring > 0 && !round.some((o) => ours.has(o) || m.f.nodeOf(g.f.plan, o).ring === 0)) ours.add(round[0]!);
  if (open.includes('theirs')) ours.delete(id);
  for (const o of t.front!.theirs ?? []) ours.delete(o);
  for (const o of nodes) if (o.ring > 0 && !ours.has(o.id) && o.id !== id && g.f.war.nodes[o.id].phase !== 'enemy') m.run.act(g.f, { t: 'phase', node: o.id, to: 'enemy' });
  const stand = (n: NodeId) => m.f.standOf(m.f.wireNode(g.f.plan, g.f.war, n));
  for (const o of ours) { if (stand(o) !== 'front' && stand(o) !== 'peace') node(g, o, 'phase', 'front'); g.f.war.nodes[o].growth = 2; }
  if (d.ring > 0 && !open.includes(stand(id))) node(g, id, 'phase', open.includes('theirs') ? 'enemy' : open.includes('taken') ? 'staging' : open.includes('front') ? 'front' : 'pacified');
  if (open.includes('peace') && !open.includes('front')) { const n = g.f.war.nodes[id]; n.phase = 'pacified'; n.calmSince = -1e9; }
  for (const o of g.f.plan.nodes) if (t.front!.stands && o.id === id) g.f.war.nodes[id].plots = { ...g.f.war.nodes[id].plots, [t.front!.stands]: 1 }; else if (t.goals.some((q) => q.t === 'war' && q.act === 'build' && q.node === o.id)) g.f.war.nodes[o.id].plots = {};
  if (board) { const n = g.f.war.nodes[want]; n.plots = { ...n.plots, board: 1 }; }
  if (open.includes('theirs')) { for (const l of Object.values(g.f.war.lands)) l.wonAt = null; g.step(1200); }
  // Their line before it: broken for whatever comes after that, whole for whoever is to break it. And our siege camp is marked out.
  const acts = new Set(t.goals.flatMap((q) => (q.t === 'war' ? [q.act] : []))), line = g.f.war.line;
  if (open.includes('theirs') && line) { const gaps = Object.keys(line.fronts).filter((b) => b.split('|').includes(id)).flatMap((b) => m.f.borderOf(g.f.plan, b as never)!.stretches.filter((s) => s.road || s.gate >= 0)); g.f.war = { ...g.f.war, line: { ...line, stretches: acts.has('breach') ? {} : Object.fromEntries(gaps.map((s) => [s.id, { fallen: [], hitAt: g.f.war.now, openUntil: g.f.war.now + 1e9 }])) } }; }
  for (const o of Object.values(g.f.war.pickets)) Object.assign(o, { by: 'them', men: 20 });
  if (acts.has('bring')) g.f.war.nodes[id].before = { from: want === id ? m.f.linksOf(g.f.plan, id).find((l) => ours.has(l.to) || m.f.nodeOf(g.f.plan, l.to).ring === 0)!.to : want, given: 0, need: 30, built: 0, engines: 0, rolling: 0, making: 0, wagonAt: g.f.war.now + 1e9 };
  if (board?.work === 'load' && g.f.war.nodes[id].loading) g.f.war.nodes[id].loading!.from = want;
  // Only what the board is about has begun, and nothing by itself.
  const h = m.trouble.troubleIn(g.zone)!; for (const o of [...h.q.list]) m.begin.doTrouble(h, { t: 'end', id: o.id }); h.q = { ...h.q, nextAt: 1e15, rest: {} };
  const torn = t.goals.find((q) => q.t === 'war' && q.act === 'trouble'), wild = torn?.t === 'war' ? g.f.plan.wilds.find((w) => w.id === torn.wild)! : null;
  if (wild) m.begin.doTrouble(h, { t: 'open', kind: wild.kind as 'rift', place: wild.id, stage: 0, by: 'master' });
  // A hall is what it has to be for this, and what lies beside it is ours.
  const hall = t.goals.find((q) => q.t === 'war' && q.act === 'hall'); if (hall?.t === 'war') { const h = m.halls.hallsIn(g.zone)!; m.part.takeHalls(h, { ...m.f.newHalls(m.f.HALLS), ...(board?.work === 'quiet' ? { [hall.hall!]: { ...m.f.newHalls(m.f.HALLS)[hall.hall!]!, brokenAt: 0 } } : {}) }, []); if (!['front', 'peace'].includes(stand(hall.node!))) node(g, hall.node!, 'phase', 'front'); }
  if (board?.work === 'column' || board?.work === 'raid') { const l = m.f.linksOf(g.f.plan, id).find((o) => g.f.war.nodes[o.to].phase === 'enemy') ?? m.f.linksOf(g.f.plan, id)[0]!; g.f.war.convoys = [{ id: 9000 + g.f.war.ids++, kind: 'warband', ours: false, from: l.to, to: id, via: [id], at: 40, mps: 0.1, count: 6, load: {}, halted: false, way: l.way, length: l.length, guard: 0, ambush: null, hurt: 0, hostile: board.work === 'raid' }]; }
  g.step(1500);
}
function meet(g: Game, who: string): void {
  const d = m.s.PEOPLE[who as keyof typeof m.s.PEOPLE]!;
  g.to(d.x + 1.2, d.z + 0.8);
  const there = () => [...g.zone.npcs.values()].find((e) => e.person?.id === who);
  expect(g.until(() => { const e = there(); return !!e && Math.hypot(e.move.x - g.p.move.x, e.move.z - g.p.move.z) < 4; }, 15_000), `${who} is not where the arrow says`).toBe(true);
  m.inter.interact(g.zone, g.p, there()!.id, g.zone.now); g.step(100);
}
const has = (g: Game, id: string): boolean => m.tales.findTale(g.p, id) !== undefined;
function reach(g: Game, t: TaleDef, goal: TaleGoal, i: number): void {
  const open = (): boolean => { const mine = m.tales.findTale(g.p, t.id); return !!mine && m.s.goalOpen(t, mine.parts, i); };
  if (!open()) return;
  g.step(1200);
  // What he has with him already counts by itself.
  if (!open()) return;
  const at = g.wire(t.id)?.goals.find((o) => o.g === i);
  // A night outside is wherever one likes.
  if (goal.t !== 'use' && !(goal.t === 'war' && goal.what === 'night_out')) expect(at, `${t.id}: the arrow has nowhere to go for "${goal.label}"`).toBeDefined();
  // The longest road is two kilometres, and nothing of the wild that somebody is sent to lies further from its place than one.
  if (at) expect(g.f.plan.nodes.some((n) => Math.hypot(n.x - at.x, n.z - at.z) < 1300), `${t.id}: ${JSON.stringify(at)}`).toBe(true);
  switch (goal.t) {
    case 'talk': meet(g, goal.who!); if (goal.say) { const e = [...g.zone.npcs.values()].find((q) => q.person?.id === goal.who)!; m.talk.answer(g.zone, g.p, e.id, t.id, i); g.step(100); } break;
    case 'gather': for (let n = 0; n < 40 && open(); n++) m.gather.gain(g.zone, g.p, goal.of[0]!, 1, 'node', g.p.move); break;
    case 'explore': g.to(at!.x, at!.z); g.step(1200); break;
    case 'kill': case 'collect': {
      const foes = goal.t === 'kill' ? goal.enemies : goal.from;
      for (let n = 0; n < 80 && open(); n++) { const e = m.ent.createEnemy(g.zone.nextId(), m.s.ENEMIES[foes[n % foes.length]!], 12, g.p.move.x + 3, g.p.move.z, 0, 0, null, g.zone.collision); m.zone.addEntity(g.zone, e); e.credit.add(g.p.id); m.death.die(g.zone, e, g.p.id); }
      break;
    }
    case 'war': {
      const id = goal.node ?? t.front!.node, helped = () => { m.st.lendHand(g.f, id, [g.p]); };
      if (goal.act === 'did') { if (goal.kinds) for (let n = 0; n < goal.count; n++) m.did.did(g.zone, g.p, goal.what!, `kind${n}`); else m.did.did(g.zone, g.p, goal.what!, undefined, goal.count); break; }
      if (goal.act === 'job') { doJob(g, t, goal.job!, goal.count, open); break; }
      if (goal.act === 'hall') { for (const fn of m.halls.ON_HALL) fn(g.zone, g.p, goal.hall!, 0); break; }
      if (goal.act === 'trouble') { const h = m.trouble.troubleIn(g.zone)!, o = h.q.list.find((x) => x.place === goal.wild)!; for (const fn of m.trouble.ON_TROUBLE) fn(g.zone, g.p, o.kind, o.stage, o.place); m.begin.doTrouble(h, { t: 'end', id: o.id }); break; }
      if (goal.act === 'horn') { const n = g.f.war.nodes[m.f.FRONT_HOME.id]; n.garrison = 9; g.to(m.f.FRONT_HOME.banner.x + 6, m.f.FRONT_HOME.banner.z + 6); g.f.hornAt.clear(); m.horn.blowHorn(g.f, g.p); g.step(1200); break; }
      if (goal.act === 'cache') { const at0 = m.f.hoardOf(g.f.plan.wilds.find((w) => w.id === goal.wild)!).chest; g.to(at0.x + 0.6, at0.z); g.p.move.y = at0.y; g.p.inv = { ...g.p.inv, bag: [] }; const chest = (): NpcEntity | undefined => [...g.zone.npcs.values()].find((e) => m.caches.isCache(g.zone, e)); g.until(() => chest() !== undefined, 5000); g.p.move.y = at0.y; expect(m.caches.cachesOfTheShore.finish!(g.zone, g.p, chest()!)).toBe(true); break; }
      if (goal.act === 'rare') { g.p.inv = { ...g.p.inv, goods: { ...g.p.inv.goods, [m.f.RARES[0]!.id]: 1 } }; break; }
      if (goal.act === 'wear') { g.p.inv = { ...g.p.inv, gear: { ...g.p.inv.gear, mainhand: { ...g.p.inv.gear.mainhand!, made: { by: '', of: 'wreck_oak', cut: 'quarry' } } } }; break; }
      if (goal.act === 'mark') { g.p.inv = { ...g.p.inv, gear: { ...g.p.inv.gear, mainhand: { ...g.p.inv.gear.mainhand!, mark: m.f.MARK_LIST[0]!.id } } }; break; }
      if (goal.act === 'made') { if (goal.plot) { g.to(m.f.nodeOf(g.f.plan, id).banner.x + 3, m.f.nodeOf(g.f.plan, id).banner.z); for (const fn of m.made.ON_MADE) fn(g.zone, g.p, false, g.p.inv.gear.mainhand!); expect(open(), `${t.id}: something made elsewhere counts`).toBe(true); g.to(at!.x, at!.z); } if (goal.only === 'weapon') { for (const fn of m.made.ON_MADE) fn(g.zone, g.p, false, g.p.inv.gear.chest!); expect(open(), `${t.id}: a coat is no weapon`).toBe(true); } for (let n = 0; n < goal.count; n++) for (const fn of m.made.ON_MADE) fn(g.zone, g.p, false, g.p.inv.gear.mainhand!); break; }
      if (goal.act === 'watch') { g.to(goal.at!.x + 1.5, goal.at!.z); expect(g.until(() => { for (const e of [...g.zone.enemies.values()]) if (e.state !== 'dead' && e.march !== null && Math.hypot(e.move.x - goal.at!.x, e.move.z - goal.at!.z) < 60) m.death.die(g.zone, e, g.p.id); return !open(); }, 90_000), `${t.id}: they never stop coming`).toBe(true); break; }
      if (goal.act === 'load') { for (let n = 0; n < goal.count; n++) for (const fn of m.run.ON_DEED) fn(g.zone, g.p, 'load', g.f.war.nodes[id].loading?.from ?? null); break; }
      helped();
      if (goal.act === 'picket' || goal.act === 'breach' || goal.act === 'bring' || goal.act === 'defend') { const what = goal.act === 'bring' ? 'give' as const : goal.act === 'defend' ? 'defended' as const : goal.act; for (let n = 0; n < goal.count; n++) for (const fn of m.run.ON_DEED) fn(g.zone, g.p, what, what === 'picket' ? (m.f.picketsBy(m.f.frontNow(), id)[0] ?? m.f.picketsRound(g.f.plan, id)[0])!.id : id); break; }
      if (goal.act === 'camp') { if (goal.fresh) for (const fn of m.run.ON_DEED) fn(g.zone, g.p, 'camp', id); else node(g, id, 'camps'); } else if (goal.act === 'captain') node(g, id, 'captain'); else if (goal.act === 'held') node(g, id, 'phase', 'staging'); else if (goal.act === 'walk' && !goal.node) for (const fn of m.run.ON_DEED) fn(g.zone, g.p, 'escort', id); else if (goal.act === 'walk' || goal.act === 'ours') node(g, id, 'phase', 'front'); else if (goal.act === 'build' || goal.act === 'give' || goal.act === 'spare') { for (let n = 0; n < goal.count; n++) for (const fn of m.run.ON_DEED) fn(g.zone, g.p, goal.act, id); } else if (goal.act === 'plot') { g.f.war.nodes[id].plots[goal.plot!] = 1; g.step(2000); } else for (const fn of m.run.ON_DEED) fn(g.zone, g.p, goal.act === 'stop' ? 'stopped' : 'beaten', goal.act === 'stop' ? id : null);
      break;
    }
    default: throw new Error(`nobody knows how to do "${goal.t}" here`);
  }
  g.step(1200);
  expect(open(), `${t.id}: "${goal.label}" does not count, ${JSON.stringify(m.tales.findTale(g.p, t.id))}`).toBe(false);
}
/** Whatever has to be done by hand or on foot: he goes where the arrow says and presses F; whoever comes is killed. What goes wrong with it stands in frontJobs.test.ts. */
function doJob(g: Game, t: TaleDef, id: string, count: number, open: () => boolean): void {
  const job = m.f.jobOf(id)!, i = t.goals.findIndex((q) => q.t === 'war' && q.job === id), at = (): { x: number; z: number } => g.wire(t.id)!.goals.find((o) => o.g === i)!, there = (x: number, z: number): NpcEntity | undefined => [...g.zone.npcs.values()].find((e) => { const q = m.jobs.partOf(e); return q?.job.id === id && (q.what === 'thing' ? e.state !== 'dead' : q.what === 'walker') && Math.hypot(e.move.x - x, e.move.z - z) < 9; });
  for (let n = 0; n < (job.kind === 'hold' || job.kind === 'walk' ? 1 : count); n++) {
    g.step(1100); const { x, z } = at(); g.to(x + 2.6, z); expect(g.until(() => there(x, z) !== undefined, 20_000), `${t.id}: nothing there at ${x}, ${z}`).toBe(true); expect(g.until(() => { for (const e of [...g.zone.enemies.values()]) if (e.state !== 'dead' && Math.hypot(e.move.x - x, e.move.z - z) < /* A slinger of a patrol reaches further than one thinks. */ 90) m.death.die(g.zone, e, null); return !g.p.self.combat; }, 40_000), `${t.id}: somebody fights him all the time`).toBe(true);
    m.inter.interact(g.zone, g.p, there(x, z)!.id, g.zone.now); g.step(3400);
  }
  if (job.kind !== 'hold' && job.kind !== 'walk') return;
  expect(m.jobs.jobsIn(g.zone)!.runs.has(id), `${t.id} does not begin`).toBe(true);
  expect(g.until(() => { const r = m.jobs.jobsIn(g.zone)!.runs.get(id); if (r) { for (const e of [...r.foes]) { const o = g.zone.enemies.get(e); if (o && o.state !== 'dead') m.death.die(g.zone, o, g.p.id); } if (Math.hypot(g.p.move.x - r.at.x, g.p.move.z - r.at.z) > 9) g.to(r.at.x + 3, r.at.z); } return !open(); }, 600_000), `${t.id} does not end`).toBe(true);
}
function play(g: Game, t: TaleDef): void {
  setStage(g, t);
  meet(g, t.giver);
  m.talk.taleAction(g.zone, g.p, 'accept', t.id); g.step(200);
  expect(has(g, t.id), `${t.id} cannot be had: ${JSON.stringify(m.tales.talesAt(g.p, t.giver))}`).toBe(true);
  t.goals.forEach((goal, i) => { if (!m.s.isLastWord(goal)) reach(g, t, goal, i); });
  const end = m.s.enderOf(t, g.p.classId);
  expect(g.until(() => m.f.isThere(end, m.f.frontNow()), 3000), `${end} has not come`).toBe(true);
  meet(g, end);
  // Nobody can carry more than so many suppers, and by now he has them.
  g.p.inv = { ...g.p.inv, goods: { ...g.p.inv.goods, stew: 0, potion: 0 } };
  const had = JSON.stringify([g.p.inv.goods, g.p.inv.bag.map((i) => i.uid), g.p.front!.learned]);
  m.talk.taleAction(g.zone, g.p, 'turnin', t.id); g.step(200);
  if (t.repeat) expect(g.p.tales.resting?.[t.id], `${t.id} cannot be handed in`).toBeDefined(); else expect(g.p.tales.done, `${t.id} cannot be handed in`).toContain(t.id);
  // Something comes of every one of them: a thing, stuff, supper, or something one can do.
  expect(JSON.stringify([g.p.inv.goods, g.p.inv.bag.map((i) => i.uid), g.p.front!.learned]), t.id).not.toBe(had);
}

/** It is about a war gate that lies where our line runs on the first morning. */
const onOurGround = (t: TaleDef): boolean => t.goals.some((q) => { const w = q.t === 'war' && q.act === 'trouble' ? m.f.FRONT_PLAN.wilds.find((o) => o.id === q.wild && o.kind === 'rift') : undefined, f = w && m.f.frontOf(m.f.FRONT_PLAN, m.f.newWar(m.f.FRONT_PLAN, 0)); return !!w && Math.hypot(w.x - m.f.FRONT_PLAN.portal.x, w.z - m.f.FRONT_PLAN.portal.z) < 700 && (f === undefined || f === null || m.f.givenUp(f, w)); });
describe('every quest there is', () => {
  it('counts no other camps in words than there are', () => {
    const words = ['no', 'one', 'two', 'three', 'four', 'five', 'six'], bad = m.f.FRONT_TALES.flatMap((t) => { const g = t.goals.find((q) => q.t === 'war' && q.act === 'camp'); if (!g || !/:camps_/.test(t.id)) return []; const n = m.f.nodeOf(m.f.FRONT_PLAN, t.front!.node).camps.length, said = [...`${t.text} ${t.wait}`.toLowerCase().matchAll(/\b(one|two|three|four|five|six|both) (?:of the |of their )?camps?\b/g)].map((x) => (x[1] === 'both' ? 2 : words.indexOf(x[1]!))).filter((k) => k > 1); return said.some((k) => k !== n) ? [`${t.id} says ${said.join()}, there are ${n}`] : []; });
    expect(bad).toEqual([]);
  });
  it('leads to nothing that lies under a wall', () => {
    const g = game(), col = g.zone.collision, bad = m.stuff.CRAFT_NODES.filter((q) => q.zone === 'continent' && !Array.from({ length: 16 }, (_, i) => (i / 8) * Math.PI).some((a) => !m.s.lineOfSightBlocked(col, q.x + Math.sin(a) * 1.5, q.z + Math.cos(a) * 1.5, q.x, q.z)));
    expect(bad.map((q) => `${q.id} at ${q.x}, ${q.z}`)).toEqual([]);
  });
  it('leads whoever wants something rare to the camps before a captain, and to him when they are gone', () => {
    const g = game(), goal = m.s.TALES['tale:shore:keepsake' as keyof typeof m.s.TALES]!.goals[0]! as Parameters<typeof m.f.placeOfWar>[0], lead = () => m.f.placeOfWar(goal, m.f.frontNow(), g.f.plan.portal)!;
    const near = [...g.f.plan.nodes].filter((n) => n.lord).sort((a, b) => Math.hypot(a.captain.x - g.f.plan.portal.x, a.captain.z - g.f.plan.portal.z) - Math.hypot(b.captain.x - g.f.plan.portal.x, b.captain.z - g.f.plan.portal.z))[0]!;
    // Before a place that wants a siege camp to that first, else to its camps.
    expect(near.camps.some((c) => Math.hypot(c.x - lead().x, c.z - lead().z) < 2) || (m.f.campNeeds(g.f.plan, near.id) > 0 && Math.hypot(near.x - lead().x, near.z - lead().z) < near.r + 160)).toBe(true);
    within(g, near.id); expect(Math.hypot(near.captain.x - lead().x, near.captain.z - lead().z)).toBeLessThan(2);
  });

  it('says what it wants, short enough to be read', () => {
    const words = (t: string) => t.split(/\s+/).length, bad: string[] = [];
    for (const t of m.f.FRONT_TALES) {
      const say = (ok: boolean, what: string) => { if (!ok) bad.push(`${t.id}: ${what}`); };
      say(words(t.text) <= (t.id.includes(':camps_') ? 62 : 48), `text ${words(t.text)} words`); for (const l of [t.front!.late, t.front!.over]) if (l) say(words(l) <= 48, `late ${words(l)} words`); for (const d of [t.done, ...Object.values(t.ends ?? {}).map((e) => e.done)]) say(words(d) <= 46, `done ${words(d)} words`); say(t.wait.length <= 170, `wait ${t.wait.length}`); say(t.name.length <= 34, `name ${t.name.length}`);
      for (const c of [t.calls, t.cheers]) if (c) say(c.length >= 9 && c.length <= 94, `call ${c.length}`);
      for (const c of [t.text, t.front!.late ?? '', t.front!.over ?? '', t.wait, t.done, ...Object.values(t.ends ?? {}).map((e) => e.done), t.calls ?? '', t.cheers ?? '', t.name, ...t.goals.map((g) => g.label)]) say(!/[{}\u2013\u2014\u2018\u2019\u201c\u201d]|\.\.\.|\blevel\b/i.test(c), `"${c}"`);
      for (const a of [...t.after, ...(t.front!.not ?? [])]) say(m.s.TALES[a] !== undefined, `after ${a}`);
      say(m.s.PEOPLE[t.giver] !== undefined && m.s.PEOPLE[m.s.enderOf(t, 'mage')] !== undefined, 'somebody who is not there');
    }
    for (const p of m.f.FRONT_PEOPLE) for (const a of [...(p.after ?? []).map((q) => q.tale), ...(p.seen?.by ?? []), ...(p.seen?.not ?? [])]) if (!m.s.TALES[a.split('#')[0] as `tale:${string}`]) bad.push(`${p.id}: ${a}`);
    expect(bad).toEqual([]);
    expect(new Set(m.f.FRONT_TALES.map((t) => t.id)).size).toBe(m.f.FRONT_TALES.length);
  });

  it('nobody has two names, and nobody at the portal stands in anything, however far it has grown', () => {
    const names = m.f.FRONT_PEOPLE.filter((p) => !p.board && p.name !== 'Old Harbin').map((p) => p.name); expect(names.filter((n, i) => names.indexOf(n) !== i)).toEqual([]);
    const home = m.f.FRONT_HOME, bad: string[] = [], folk = m.f.FRONT_PEOPLE.filter((p) => m.f.homeOfPerson(p.id) === home.id && !p.board);
    expect(folk.length).toBeGreaterThan(18);
    for (const growth of [1, 2, 3] as const) for (const built of [0, 1]) {
      const l = m.f.layout(home, { phase: 'front', since: 0, until: null, weak: 0, captain: 'dead', alert: 0, ready: 0, garrison: 8, growth, goods: {}, plots: built ? { board: 1, shrine: 1, palisade: 1, barracks: 1, workshop: 1 } : {} }, { fallen: [], loading: null });
      for (const p of folk) for (const q of l.structures) {
        const { hx, hz } = m.boxes.sizeOf(q.kind, q.s ?? 1), dx = p.x - q.x, dz = p.z - q.z, c = Math.cos(q.yaw), s = Math.sin(q.yaw);
        if (Math.abs(dx * c - dz * s) < hx + 0.25 && Math.abs(dx * s + dz * c) < hz + 0.25) bad.push(`${p.name} stands in ${q.kind}, growth ${growth}`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('gives everybody a plain job and an ordinary sentence', () => {
    for (const p of Object.values(m.s.PEOPLE)) if (/^(front|shore|larder):/.test(p.id)) { expect(p.title, p.name).toMatch(/^([A-Z][a-z]+( [A-Z][a-z]+)?)?$/); expect(p.lines.length, p.name).toBeGreaterThan(0); for (const l of p.lines) { expect(l.length, l).toBeLessThan(110); expect(l).not.toMatch(/[{}]/); } }
  });

  it('can be had, done and handed in, as written and as made for every node', () => {
    const all = m.f.FRONT_TALES.filter((t) => t.page === undefined && !t.front!.board), left: string[] = [];
    let g = game();
    const anew = (c: 'warrior' | 'mage' | 'ranger' = 'warrior'): void => { g = game(c); m.tales.setTale(g.p, 'tale:shore:counted', 'done'); };
    anew();
    // Where the line has swallowed every picket round a place there is none to be taken.
    const swallowed = (t: TaleDef): boolean => t.goals.some((q) => q.t === 'war' && q.act === 'picket' && m.f.picketsBy(m.f.frontNow(), q.node!).length === 0);
    // And no gate of theirs opens on ground of ours (outposts/given.ts): the one beside the portal not before our line falls back.
    const ours = (t: TaleDef): boolean => onOurGround(t);
    for (const t of all) { if ((t.classId ?? 'warrior') !== g.p.classId) anew(t.classId); for (const a of t.after) m.tales.setTale(g.p, a, 'done'); /* Whatever came after it in an earlier turn of this has marked it as done. */ g.p.tales = { ...g.p.tales, done: g.p.tales.done.filter((d) => d !== t.id && !t.front!.not?.includes(d as never)) }; try { play(g, t); } catch (e) { if (!swallowed(t) && !ours(t)) left.push(`${t.id}: ${(e as Error).message.split('\n')[0]}`); anew(t.classId); } }
    expect(left).toEqual([]);
  }, 900_000);

  it('hangs on no board that cannot be done, and what hangs there can', () => {
    const board = (t: TaleDef): string => t.front!.board!.work;
    const all = m.f.FRONT_TALES.filter((t) => t.front!.board), left: string[] = [], noon = Date.now(), clock = vi.spyOn(Date, 'now').mockReturnValue(noon); let g = game(), done = 0;
    for (const t of all) {
      try {
        if (!g.p.tales.done.length) m.tales.setTale(g.p, 'tale:shore:counted', 'done');
        setStage(g, t);
        // Three of them at a time, and other ones every hour: the hour has to come in which this one is among them.
        let hour = 0; for (; hour < 200 && !m.f.isOpen(t, m.f.frontNow()); hour++) { clock.mockReturnValue(noon + hour * 3_600_000); m.f.tellFront([]); }
        if (hour === 200) { if (board(t) !== 'picket' || m.f.picketsBy(m.f.frontNow(), t.front!.node).length > 0) { if (onOurGround(t)) done++; else left.push(`${t.id}: never hangs there`); } else done++; continue; }
        play(g, t); done++; g.p.tales = { ...g.p.tales, resting: {} };
      } catch (e) { left.push(`${t.id}: ${(e as Error).message.split('\n')[0]}`); g = game(); }
    }
    clock.mockRestore();
    expect(left).toEqual([]); expect(done).toBe(all.length);
  }, 900_000);

  it('in peace sends nobody after what does not live there, nor after more of it than there is', () => {
    const g = game(), wrong: string[] = [];
    for (const n of g.f.plan.nodes) if (n.ring > 0) m.run.act(g.f, { t: 'phase', node: n.id, to: 'front' });
    for (const n of g.f.plan.nodes) { g.f.war.nodes[n.id].phase = 'pacified'; g.f.war.nodes[n.id].calmSince = -1e9; }
    for (const t of m.f.FRONT_TALES) for (const q of t.goals) {
      if (q.t !== 'kill' || !t.front!.open.includes('peace') || t.front!.board?.work === 'thief' || q.enemies.some((e) => e.startsWith('front:'))) continue;
      const d = m.f.nodeOf(g.f.plan, t.front!.node), seen = new Set<number>(), here = m.s.PLACES[q.area]; if (!d.camps.length) continue;
      for (const c of q.enemies.length > 3 ? d.camps : d.camps.filter((o) => Math.hypot(o.x - here.x, o.z - here.z) < 5)) { g.to(c.x + 14, c.z); g.step(6000); for (const e of g.zone.enemies.values()) if (e.state !== 'dead' && q.enemies.includes(e.def.id) && Math.hypot(e.home.x - c.x, e.home.z - c.z) < 40) seen.add(e.id); }
      if (seen.size < q.count) wrong.push(`${t.id}: ${q.count} of ${q.enemies.join()}, and there are ${seen.size}`);
    }
    expect(wrong).toEqual([]);
  }, 600_000);

  it('puts the thief where the arrow goes, for as long as somebody is after him', () => {
    const lost: string[] = [];
    const g = game(); for (const n of g.f.plan.nodes) if (n.ring > 0) m.run.act(g.f, { t: 'phase', node: n.id, to: 'front' });
    for (const n of g.f.plan.nodes) g.f.war.nodes[n.id].plots = { board: 1 };
    for (const t of m.f.FRONT_TALES.filter((q) => q.front!.board?.work === 'thief')) {
      const goal = t.goals[0]!, who = goal.t === 'kill' ? goal.enemies[0]! : '', him = () => [...g.zone.enemies.values()].find((e) => e.def.id === who && e.state !== 'dead'); g.p.tales = { ...g.p.tales, active: [] }; g.step(1200);
      if (him()) lost.push(`${t.id}: there before anybody asked`);
      m.tales.setTale(g.p, t.id, 'active'); g.step(1200); const at = g.wire(t.id)!.goals[0]!; g.to(at.x, at.z);
      if (!g.until(() => him() !== undefined, 12_000)) { lost.push(`${t.id}: not there`); continue; }
      g.step(1200); const now = g.wire(t.id)!.goals[0]!, e = him()!, near = g.zone.collision.height(e.home.x, e.home.z);
      if (Math.hypot(now.x - e.home.x, now.z - e.home.z) > 3) lost.push(`${t.id}: the arrow goes to ${now.x}, ${now.z}, he is at ${Math.round(e.home.x)}, ${Math.round(e.home.z)}`);
      if (m.s.contSlope(e.home.x, e.home.z, 3) > 0.5 || !Number.isFinite(near)) lost.push(`${t.id}: hangs on a slope of ${m.s.contSlope(e.home.x, e.home.z, 3).toFixed(2)}`);
      e.credit.add(g.p.id); m.death.die(g.zone, e, g.p.id); g.step(200);
      if (!m.tales.isReady(m.tales.findTale(g.p, t.id)!)) lost.push(`${t.id}: dead, and it does not count`);
    }
    expect(lost).toEqual([]);
  }, 600_000);

  it('is never left lying by the war: lost, taken back or at peace, it can be done, or it is paid', () => {
    const g = game(), stranded: string[] = [], ids = g.f.plan.nodes.filter((n) => n.ring > 0).map((n) => n.id);
    const all = (to: 'enemy' | 'front' | 'pacified') => { g.f.war.convoys = []; for (const id of ids) { m.run.act(g.f, { t: 'phase', node: id, to: to === 'enemy' ? 'enemy' : 'front' }); if (to === 'pacified') { g.f.war.nodes[id].phase = 'pacified'; g.f.war.nodes[id].calmSince = -1e9; } } g.step(1100); };
    const byHand = (t: TaleDef) => { const mine = m.tales.findTale(g.p, t.id)!; return t.goals.some((q, i) => m.s.goalOpen(t, mine.parts, i) && q.t !== 'war' && !m.s.isLastWord(q)); };
    for (const t of m.f.FRONT_TALES) {
      const has = () => m.tales.findTale(g.p, t.id);
      g.p.tales = { done: [], active: [{ id: t.id, parts: t.goals.map(() => 0) }] };
      const paid = (): boolean => { if (has()) return false; if (!t.repeat && !g.p.tales.done.includes(t.id)) stranded.push(`${t.id}: gone, and not paid`); return true; };
      const doable = (): boolean => { const v = m.f.frontNow(), mine = has()!; return m.tales.isReady(mine) ? m.f.isThere(m.s.enderOf(t, 'warrior'), v) : byHand(t) || t.goals.some((q, i) => q.t === 'war' && m.s.goalOpen(t, mine.parts, i) && (q.act === 'did' || m.f.placeOfWar(q, v, g.p.move) !== null)); };
      for (const to of ['enemy', 'front', 'pacified', 'enemy'] as const) { all(to); if (paid()) break; if (!doable()) { stranded.push(`${t.id}: with everything ${to}, ${JSON.stringify(has())}`); break; } }
      g.p.inv = { ...g.p.inv, bag: [] };
    }
    expect(stranded).toEqual([]);
  }, 900_000);
});

describe('the first evening', () => {
  const PORTAL = 'shore.0';
  it('nine pages, one after the other, none of them about a place of theirs; then the captain names three places, one after the other', () => {
    const g = game(), pages = m.f.FRONT_TALES.filter((t) => t.page !== undefined), done = (id: string) => g.p.tales.done.includes(id);
    expect(pages.map((t) => t.page)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]); expect(new Set(pages.map((t) => t.front!.node))).toEqual(new Set([PORTAL]));
    const sent = (): string[] => m.f.FRONT_TALES.filter((t) => t.id.includes(':go_') && !done(t.id) && m.s.isNext(t, done, 12, done)).map((t) => t.id);
    for (const t of pages) {
      // Nobody else has anything to say before that, or the next page would not be the next thing; and nobody is sent against them.
      expect(pages.filter((q) => !done(q.id) && m.s.isNext(q, done, 12, done)).map((q) => q.id)).toEqual([t.id]); expect(sent(), t.id).toEqual([]);
      play(g, t);
    }
    // One place after the other, the nearest first, until he has named all three.
    const named: string[] = []; for (let i = 0; i < 3; i++) { expect(sent()).toHaveLength(1); const [id] = sent(); expect(m.s.TALES[id as `tale:${string}`]!.giver).toBe('front:captain'); named.push(id!); m.tales.setTale(g.p, id!, 'done'); }
    expect(named.sort()).toEqual(m.f.linksOf(g.f.plan, PORTAL as NodeId).map((l) => `tale:shore:go_${m.f.numberOf(l.to)}`).sort());
  }, 240_000);

  it('from the bare rise one sees the smoke of all three places, and from where they count us, our line or the camp behind it', () => {
    // Gates and outposts of ours, as the front has them on the first morning (docs/FRONTLINE.md, "Our own line").
    const OURS_AT = [{ x: -477, z: -924 }, { x: -485, z: -767 }, { x: -385, z: -1086 }, { x: -214, z: -1063 }, { x: 254, z: -937 }, { x: 149, z: -1146 }, { x: -357, z: -971 }, { x: 79.6, z: -517.7 }];
    const { plan } = game().f, home = m.f.FRONT_HOME, h = (x: number, z: number) => m.s.contHeight(x, z), hill = m.s.PLACES['front:shore.0_hill' as keyof typeof m.s.PLACES]!, lamp = m.s.PLACES['front:shore.0_lamp' as keyof typeof m.s.PLACES]!;
    const sees = (a: { x: number; z: number }, b: { x: number; z: number }, up: number): boolean => { const d = Math.hypot(b.x - a.x, b.z - a.z), from = h(a.x, a.z) + 1.8, to = h(b.x, b.z) + up; for (let k = 12; k < d - 25; k += 8) if (h(a.x + ((b.x - a.x) * k) / d, a.z + ((b.z - a.z) * k) / d) > from + ((to - from) * k) / d) return false; return true; };
    expect(m.f.linksOf(plan, home.id).map((l) => m.f.nodeOf(plan, l.to)).filter((n) => sees(hill, n.landmark, 18)).length).toBe(3);
    for (const c of m.f.COUNTERS) { expect(sees(c, home.banner, 6) || OURS_AT.some((q) => Math.hypot(q.x - c.x, q.z - c.z) < 330 && sees(c, q, 3)), JSON.stringify(c)).toBe(true); expect(Math.hypot(c.x - home.banner.x, c.z - home.banner.z)).toBeGreaterThan(280); expect(m.s.waterAt(c.x, c.z)).toBeFalsy(); expect(m.s.contSlope(c.x, c.z, 3)).toBeLessThan(0.35); }
    expect(m.s.waterAt(lamp.x, lamp.z)).toBeFalsy(); expect(m.s.contSlope(lamp.x, lamp.z, 3)).toBeLessThan(0.25); expect(Math.hypot(lamp.x - home.banner.x, lamp.z - home.banner.z)).toBeGreaterThan(80);
  }, 60_000);

  it('leads to a herd for meat, counts what is on it, and what is in the stores no longer counts when it has gone', () => {
    const g = game(), id = 'tale:shore:pot', at = () => g.wire(id)!.goals[0]!; m.tales.setTale(g.p, id, 'active'); g.step(1500); const far = Math.hypot(at().x - g.p.move.x, at().z - g.p.move.z); expect(far).toBeLessThan(420); expect(far).toBeGreaterThan(40);
    g.to(at().x + 12, at().z); const herd = () => [...g.zone.enemies.values()].filter((e) => e.state !== 'dead' && e.mild && Math.hypot(e.home.x - g.p.move.x, e.home.z - g.p.move.z) < 60); expect(g.until(() => herd().length > 1, 12_000)).toBe(true);
    const parts = () => m.tales.findTale(g.p, id)!.parts[0]!; g.p.inv = { ...g.p.inv, goods: { ...g.p.inv.goods, game_meat: 20 } }; g.step(1200); expect(parts()).toBe(m.s.goalCountOf(m.s.TALES[id as `tale:${string}`]!.goals[0]!)); expect(m.tales.isReady(m.tales.findTale(g.p, id)!)).toBe(true);
    g.p.inv = { ...g.p.inv, goods: { ...g.p.inv.goods, game_meat: 1 } }; g.step(1200); expect(parts()).toBe(1);
  }, 60_000);

  it('things come for the lamp lot by lot as long as somebody stands by it, and when he has fallen they begin again', () => {
    const g = game(), id = 'tale:shore:lamp'; m.tales.setTale(g.p, id, 'active'); g.step(1500); const lamp = { ...g.wire(id)!.goals[0]! }, came = (): EnemyEntity[] => [...g.zone.enemies.values()].filter((e) => e.state !== 'dead' && e.march !== null && Math.hypot(e.move.x - lamp.x, e.move.z - lamp.z) < 60 && !e.mild);
    g.to(lamp.x + 2, lamp.z); expect(g.until(() => came().length === 2, 12_000)).toBe(true);
    // He goes away: they do as well, and it does not count.
    g.to(lamp.x + 200, lamp.z); g.step(2500); expect(m.tales.isReady(m.tales.findTale(g.p, id)!)).toBe(false); expect(came()).toEqual([]);
    g.to(lamp.x + 2, lamp.z); let lots = 0; for (let k = 0; k < 6 && !m.tales.isReady(m.tales.findTale(g.p, id)!); k++) { if (!g.until(() => came().length > 0 || m.tales.isReady(m.tales.findTale(g.p, id)!), 15_000)) break; const l = came(); if (l.length) lots++; for (const e of l) { e.credit.add(g.p.id); m.death.die(g.zone, e, g.p.id); } g.step(1500); }
    expect(lots).toBe(4); expect(m.tales.isReady(m.tales.findTale(g.p, id)!)).toBe(true);
  }, 120_000);
});

/** What used to be the captain's orders and is now the way of every place: here for the one on the cliff. */
describe('the way of a place', () => {
  const step = (s: string): TaleDef => m.s.TALES[`tale:shore:${s}_1`]!;
  it('Rook gets up when the last camp has fallen: he waits before the place, not behind whoever comes from there', () => {
    const g = game(), id = 'shore.1' as NodeId, d = m.f.nodeOf(g.f.plan, id), at = () => { const e = m.s.PEOPLE['shore:rook' as keyof typeof m.s.PEOPLE]!; return { far: Math.hypot(e.x - d.x, e.z - d.z), captain: Math.hypot(e.x - d.captain.x, e.z - d.captain.z) }; }, was = at();
    within(g, id); expect(g.f.war.nodes[id].captain).toBe('out'); expect(at().captain).toBeLessThan(was.captain - 80); expect(at().far).toBeGreaterThan(90); meet(g, 'shore:rook');
    for (const n of g.f.plan.nodes) if (n.ring > 0) { const u = m.f.gotUp(n.id); expect(Math.hypot(u.x - n.x, u.z - n.z), n.name).toBeGreaterThan(90); expect(m.s.waterAt(u.x, u.z), n.name).toBeFalsy(); }
  }, 60_000);
  it('whoever comes when a place is ours already is not sent there, nor asked to break its camps', () => {
    const g = game(), open = () => ['go', 'camps', 'captain', 'wagon'].filter((s) => m.s.isNext(step(s), (id) => id === 'tale:shore:counted', 12, () => false));
    expect(open()).toEqual(['go']); node(g, 'shore.1' as NodeId, 'phase', 'front'); expect(open()).toEqual([]);
  }, 120_000);

  it('whoever has walked the wagons there waits for those on them to get down, and is not paid off before', () => {
    const g = game(), page = step('wagon'), id = page.front!.node;
    node(g, id, 'phase', 'staging'); m.tales.setTale(g.p, page.id, 'active', [5, 0]); g.step(1200);
    for (const fn of m.run.ON_DEED) fn(g.zone, g.p, 'escort', id);
    g.step(3000); expect(m.f.isThere(page.ender as string, m.f.frontNow())).toBe(false); expect(m.tales.isReady(m.tales.findTale(g.p, page.id)!)).toBe(true);
    node(g, id, 'phase', 'front'); meet(g, page.ender as string); m.talk.taleAction(g.zone, g.p, 'turnin', page.id); expect(g.p.tales.done).toContain(page.id);
  }, 120_000);

  it('whoever is told of somebody who lies there dead already is told that, not to kill him', () => {
    const g = game(), page = step('captain'), id = page.front!.node;
    g.step(200); expect(m.f.saidOfIt(page, m.f.frontNow())).toBe(page.text);
    node(g, id, 'phase', 'contested'); g.step(1200); expect(m.f.isOpen(page, m.f.frontNow())).toBe(true); expect(m.f.saidOfIt(page, m.f.frontNow())).toBe(page.front!.late);
    node(g, id, 'phase', 'staging'); g.step(1200); expect(m.f.isOpen(page, m.f.frontNow())).toBe(true); expect(m.f.saidOfIt(page, m.f.frontNow())).toBe(page.front!.over);
    for (const t of m.f.FRONT_TALES) if (t.goals[0]!.t === 'war' && t.goals[0]!.act === 'captain') { expect(t.front!.late, t.id).toBeTruthy(); expect(t.front!.over, t.id).toBeTruthy(); }
  }, 120_000);

  it('what somebody else has done meanwhile is done', () => {
    const g = game(), camps = step('camps'), id = camps.front!.node; m.tales.setTale(g.p, camps.after[0] ?? 'tale:shore:go_1', 'done');
    meet(g, camps.giver); m.talk.taleAction(g.zone, g.p, 'accept', camps.id); g.step(500); expect(has(g, camps.id)).toBe(true);
    g.to(-1330, 330); node(g, id, 'phase', 'front'); g.step(1500);
    expect(m.tales.isReady(m.tales.findTale(g.p, camps.id)!)).toBe(true);
    // Rook has got up and stands beside the banner; that is where one hands it in.
    meet(g, camps.ender as string); m.talk.taleAction(g.zone, g.p, 'turnin', camps.id); expect(g.p.tales.done).toContain(camps.id);
  }, 240_000);
});

describe('what one really does', () => {
  const thing = (g: Game, job: string, id: string): NpcEntity => { const find = (): NpcEntity | undefined => [...g.zone.npcs.values()].find((e) => { const r = m.st.roleOf(e); return r?.job === job && r.node === id; }); expect(g.until(() => find() !== undefined, 10_000), `${job} of ${id}`).toBe(true); return find()!; };
  const beside = (g: Game, e: NpcEntity): void => { g.to(e.move.x, e.move.z + 0.8); g.step(300); }, ready = (g: Game, id: string): boolean => m.tales.isReady(m.tales.findTale(g.p, id)!);
  const ours = (g: Game, id: string, more: object): void => { node(g, id as NodeId, 'phase', 'front'); Object.assign(g.f.war.nodes[id as NodeId], { growth: 2, garrison: 9 }, more); g.step(1200); };

  it('counts: goods, a hammer, spare gear, the horn', () => {
    const g = game(), home = m.f.FRONT_HOME, stair = 'shore.1', d = m.f.nodeOf(g.f.plan, stair as NodeId);
    m.tales.setTale(g.p, 'tale:shore:crates', 'active'); g.to(home.yard.x, home.yard.z); beside(g, thing(g, 'yard', home.id));
    g.p.inv = { ...g.p.inv, goods: { ...g.p.inv.goods, strand_iron: 9 } }; m.hands.askedOf(g.zone, g.p, { t: 'front', do: 'give', npc: thing(g, 'yard', home.id).id, id: 'strand_iron', n: 9 }); g.step(200); expect(ready(g, 'tale:shore:crates')).toBe(true);
    ours(g, stair, { growth: 1, plots: { board: 1, shrine: 1 }, goods: { timber: 30 } }); m.tales.setTale(g.p, 'tale:shore:hammer', 'active'); g.step(1200);
    const at = g.wire('tale:shore:hammer')!.goals[0]!; g.to(at.x, at.z); const plot = thing(g, 'plot', stair); expect(Math.hypot(plot.move.x - at.x, plot.move.z - at.z)).toBeLessThan(8);
    beside(g, plot); m.inter.interact(g.zone, g.p, plot.id, g.zone.now); expect(g.until(() => ready(g, 'tale:shore:hammer'), 90_000)).toBe(true);
    ours(g, stair, { plots: { board: 1, shrine: 1, palisade: 1, barracks: 1 } }); m.tales.setTale(g.p, 'tale:shore:spare', 'active'); g.to(d.banner.x, d.banner.z); g.step(1500);
    const to = g.wire('tale:shore:spare')!.goals[0]!; g.to(to.x, to.z); const men = thing(g, 'barracks', stair); expect(Math.hypot(men.move.x - to.x, men.move.z - to.z)).toBeLessThan(9);
    beside(g, men); g.p.inv = { ...g.p.inv, bag: [m.s.rollItem('sword', 13, 'uncommon', m.s.mulberry32(4), 'old_one')] }; m.hands.askedOf(g.zone, g.p, { t: 'front', do: 'spare', npc: men.id, uid: 'old_one' }); g.step(200); expect(ready(g, 'tale:shore:spare')).toBe(true);
    m.tales.setTale(g.p, 'tale:shore:horn', 'active'); g.step(1200); expect(ready(g, 'tale:shore:horn')).toBe(false); m.hands.askedOf(g.zone, g.p, { t: 'front', do: 'horn' } as never); g.step(1200); expect(ready(g, 'tale:shore:horn')).toBe(true);
  }, 240_000);

  it('leads whoever is to take a place on, once he has been told how: to its camps, its captain, its banner and the wagons', () => {
    const g = game(), id = 'shore.5' as NodeId, d = m.f.nodeOf(g.f.plan, id), smokes = 'tale:shore:three_smokes', at = () => g.wire(smokes)!.goals.find((o) => o.g === 2)!, far = (o: { x: number; z: number }) => Math.hypot(at().x - o.x, at().z - o.z);
    ours(g, 'shore.1', { growth: 2 }); ours(g, 'shore.2', { growth: 2 }); m.tales.setTale(g.p, smokes, 'active'); g.to(d.camps[0]!.x + 60, d.camps[0]!.z); g.step(1500);
    expect(far(m.f.lookout(id))).toBeLessThan(2); m.tales.setTale(g.p, 'tale:shore:camps_5', 'active'); g.step(1500); expect(far(d), 'to where our siege camp is to stand').toBeGreaterThan(d.r); expect(far(d)).toBeLessThan(d.r + 160);
    /* Starved by now. */ if (g.f.war.front) g.f.war.front.food = { ...g.f.war.front.food, [id]: 0 }; g.f.war.nodes[id].before = { from: 'shore.2' as NodeId, given: 99, need: 99, built: 1, engines: 9, rolling: 0, making: 0, wagonAt: 1e15 }; g.step(1500); expect(d.camps.some((c) => far(c) < 2)).toBe(true); node(g, id, 'camps'); g.step(1500); expect(m.f.quartersOf(d).some((q) => far(q) < 3), 'to a quarter of theirs that still stands').toBe(true); within(g, id); expect(g.f.war.nodes[id].captain).toBe('out'); g.step(1500); expect(far(d.captain)).toBeLessThan(2);
    node(g, id, 'captain'); g.step(1500); expect(far(d.banner)).toBeLessThan(2); node(g, id, 'phase', 'staging'); g.step(1500); expect(far(m.f.nodeOf(g.f.plan, g.f.war.nodes[id].loading!.from).yard)).toBeLessThan(2);
  }, 120_000);

  it('leads whoever wants hides to beasts that have them on, and on to the next herd when these are gone', () => {
    const g = game(), id = 'tale:shore:tents', stair = m.f.nodeOf(g.f.plan, 'shore.1' as NodeId), at = () => g.wire(id)!.goals[0]!; ours(g, stair.id, { growth: 1 }); g.to(stair.banner.x + 6, stair.banner.z); m.tales.setTale(g.p, id, 'active'); g.step(1500);
    const herd = (): EnemyEntity[] => [...g.zone.enemies.values()].filter((e) => e.state !== 'dead' && e.def.id.startsWith('front:wild_') && Math.hypot(e.home.x - at().x, e.home.z - at().z) < 20);
    const first = { ...at() }; expect(Math.hypot(first.x - stair.x, first.z - stair.z)).toBeLessThan(420);
    g.to(first.x + 30, first.z); expect(g.until(() => herd().length > 0, 12_000), `nothing lives at ${JSON.stringify(first)}`).toBe(true);
    for (const e of [...g.zone.enemies.values()]) if (Math.hypot(e.home.x - g.p.move.x, e.home.z - g.p.move.z) < 130) { e.hp = 0; e.state = 'dead'; } g.step(2500);
    // A good way on, or to others close by that still have theirs.
    expect(Math.hypot(at().x - first.x, at().z - first.z) > 40 || herd().length > 0).toBe(true);
  }, 120_000);

  it('asks in every land for what that land has', () => {
    const own = new Set((['metal', 'timber', 'fibre', 'hide'] as const).flatMap((k) => [0, 1, 2, 3].map((n) => m.f.frontMaterial(k, n, 'f_larder').id as string)));
    for (const t of Object.values(m.s.TALES)) if (t.id.startsWith('tale:larder:')) for (const goal of t.goals) if (goal.t === 'gather') for (const o of goal.of) expect(own, `${t.id}: ${o}`).toContain(o);
  });

  it('leads to the old beast wherever it is this hour, and into its den when it has gone home', () => {
    const g = game(), id = 'tale:shore:red_crown', who = 'front:old_red_crown', lair = (): { x: number; z: number } | null => m.wild.whereOld(g.zone, who), at = () => g.wire(id)!.goals[0]!;
    m.tales.setTale(g.p, id, 'active'); g.step(1500); expect(lair()).not.toBeNull(); expect(Math.hypot(at().x - lair()!.x, at().z - lair()!.z)).toBeLessThan(2);
    g.to(lair()!.x + 9, lair()!.z); const him = () => [...g.zone.enemies.values()].find((e) => e.def.id === who && e.state !== 'dead'); expect(g.until(() => him() !== undefined, 12_000)).toBe(true);
    node(g, 'shore.5' as NodeId, 'phase', 'front'); m.begin.doTrouble(m.trouble.troubleIn(g.zone)!, { t: 'open', kind: 'den', place: 'w_den_grass', stage: 0, by: 'master' }); g.step(7000);
    const den = g.f.plan.wilds.find((w) => w.id === 'w_den_grass')!; expect(Math.hypot(at().x - den.x, at().z - den.z)).toBeLessThan(2);
    const e = him()!; e.credit.add(g.p.id); m.death.die(g.zone, e, g.p.id); g.step(200); expect(ready(g, id)).toBe(true);
  }, 240_000);
});
