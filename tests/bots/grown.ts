/**
 * Every place where people may settle, played from the first fire to the city as it happens online: the rules make it grow, days go by, a steward
 * orders whatever can be built, and somebody stands idle near by. After every stage a minute in which nothing is done: then the place has to
 * come to rest, and a step has to cost next to nothing. After that the same as after a new start of the server, when nothing has been laid out yet.
 *
 *   npx tsx tests/bots/grown.ts [first: 0] [last: 40] [seconds of rest: 60]
 */
import { BRIARVALE, CONTINENT, FRONTIER, SANDBOX } from '@frontier/shared';
import { BUILDING_IDS, forgetLayouts, forgetPlans, layoutKey, planWork } from '@frontier/shared/settlements';
import { spawnPlayer, createWorld, tickWorld } from '../../packages/server/src/sim/world.ts';
import { teleportPlayer } from '../../packages/server/src/sim/teleport.ts';
import { civic } from '../../packages/server/src/world/settlements/acts.ts';
import { forceStage, giveActivity, passTime, takeChanges } from '../../packages/server/src/world/settlements/towns.ts';
import { installRealLand } from '../../packages/server/src/world/land.ts';

const [from = 0, to = 40, rest = 60] = process.argv.slice(2).map(Number);
installRealLand();
const world = createWorld([SANDBOX, FRONTIER, BRIARVALE, CONTINENT], 5, 0, { start: 'briarvale' }), zone = world.zones.get('continent')!, w = zone.towns!;
const p = spawnPlayer(zone, 'Idler', 'warrior'); p.god = true;
let now = 0, worst = 0;
interface Ran { mean: number; p95: number; most: number; plans: number; layouts: number; long: number }
function run(ticks: number): Ran {
  const l: number[] = [], { plans, layouts } = planWork;
  for (let i = 0; i < ticks; i++) { const t = performance.now(); tickWorld(world, now += 50); zone.events.length = 0; p.outbox.length = 0; l.push(performance.now() - t); }
  const s = [...l].sort((a, b) => a - b);
  return { mean: l.reduce((a, b) => a + b, 0) / l.length, p95: s[Math.floor(s.length * 0.95)]!, most: s.at(-1)!, plans: planWork.plans - plans, layouts: planWork.layouts - layouts, long: l.filter((v) => v > 25).length };
}
const said = (r: Ran): string => `mean ${r.mean.toFixed(1)} p95 ${r.p95.toFixed(1)} most ${r.most.toFixed(0)} ms, ${r.long} steps over 25 ms, laid out: ${r.plans} plans, ${r.layouts} layouts`;
let looked = 0, wrong = 0;
run(200);
for (const t of [...w.all.values()].slice(from, to)) {
  teleportPlayer(zone, p, t.s.x + 55, t.s.z + 10); run(100);
  const stages: number[] = []; let ordered = 0;
  for (let day = 0; day < 260 && t.s.stage < 7; day++) {
    const was = t.s.stage;
    // Where the Host sits nobody lights a fire: then somebody has driven it out first.
    if (day === 3 && was === 0 && t.s.stage === 0) forceStage(w, t, 1);
    giveActivity(w, p, t, t.s.stage < 3 ? 40 : 200 + day * 20);
    if (t.s.stage >= 3 && !t.s.steward) { t.s.steward = { id: `~${p.id}`, name: p.name, since: 0, seenAt: Number.MAX_SAFE_INTEGER }; t.s.treasury = 5_000_000; }
    if (t.s.steward) { t.s.treasury = 5_000_000; for (const kind of BUILDING_IDS) { const n = t.s.works.length; civic(zone, p, { k: 'build', id: t.s.id, kind }); if (t.s.works.length > n) ordered++; } }
    // A war has been through: some are damaged, and are mended.
    if (day % 9 === 4 && t.s.built.length > 1) { t.s.built = t.s.built.map((b, i) => (i % 3 === day % 3 ? { ...b, harmed: true as const } : b)); civic(zone, p, { k: 'mend', id: t.s.id, kind: t.s.built[day % 3]!.kind }); }
    w.clockMs += 86_400_000; passTime(w, t, 0.25);
    run(20);
    if (t.s.stage === was) continue;
    stages.push(t.s.stage);
    for (const fresh of [false, true]) {
      if (fresh) { t.layout = null; t.builtKey = ''; forgetPlans(); forgetLayouts(); }
      const first = run(20 * 20), r = run(rest * 20), open = t.builtKey !== layoutKey(t.s); looked++;
      worst = Math.max(worst, first.most);
      if (open || r.layouts > 0 || r.plans > 0 || r.mean > 4 || r.long > 2) { wrong++; console.log(`${t.s.id} stage ${t.s.stage}${fresh ? ', after a new start' : ''}: ${open ? 'STILL OPEN' : 'closed'}; ${said(r)}; ${t.s.built.map((b) => `${b.kind}@${b.lot}${b.harmed ? '!' : ''}${b.shut ? 'x' : ''}`).join(' ')} | ${t.s.works.map((q) => `${q.kind}@${q.lot}`).join(' ')}`); }
    }
  }
  takeChanges(w);
  console.log(`${t.s.id}: stages ${stages.join(' ')}, ${ordered} ordered, ${t.s.built.length} standing`);
}
console.log(`${looked} states, ${wrong} without rest; the longest step while one was laid out ${worst.toFixed(0)} ms`);
process.exit(wrong > 0 ? 1 : 0);
