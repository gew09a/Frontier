/**
 * How much of a country has a reason to go there. `npx tsx scripts/realm/reasons.ts [region ...]`
 * Walks the dry ground on a 60 m grid and asks two things of every step: how far is it to anything at all (a hub, a named
 * place, a camp, a thing, somebody with a name), and does any quest send one within 130 m of it.
 * `briarvale` has a table of its own (it is 640 m across, so it is asked in strides of 40 m), `--map` draws what no quest wants.
 */
import { AREAS, AREA_IDS, BOOKS, FINDS, PEOPLE, REGIONS, VALE_PERSON_IDS, VALE_TALES, contSites, contSlope, enderOf, findsOf, holdDef, holdOfGoal, holdsOf, lakeAt, planOf, regionAt, townDistance, valeSlope, valeSpawns, valeThings, waterAt, type AreaId } from '@frontier/shared';
import { installRealLand } from '../../packages/server/src/world/land.ts';
installRealLand();
const map = process.argv.includes('--map'), only = process.argv.slice(2).filter((a) => !a.startsWith('--')), P = (n: number): string => `${Math.round(n * 100)}%`.padStart(5);
if (!only.length || only.includes('briarvale')) briarvale();
if (only.length === 1 && only[0] === 'briarvale') process.exit(0);
console.log('region        km2  quests  areas/without a quest  something<100 m  <180 m  quest<130 m  median giver to goal');
for (const id of Object.keys(REGIONS) as (keyof typeof REGIONS)[]) {
  if (only.length && !only.includes(id)) continue;
  const book = BOOKS.find((b) => b.id === id), plan = book ? planOf(id) : null, spots: { x: number; z: number; r: number }[] = [], goals: { x: number; z: number; r: number }[] = [], away: number[] = [], wanted = new Set<string>();
  for (const s of contSites()) if (s.region === id && s.kind !== 'founding' && s.kind !== 'bridge') spots.push({ x: s.x, z: s.z, r: s.r });
  if (book && plan) {
    for (const p of plan.places.values()) spots.push({ x: p.outline.x, z: p.outline.z, r: p.hub ? p.outline.r : 35 });
    for (const t of plan.things) spots.push({ x: t.x, z: t.z, r: 0 });
    for (const s of plan.spawns) spots.push({ x: s.x, z: s.z, r: 0 });
    for (const h of holdsOf(id)) spots.push({ x: h.x, z: h.z, r: h.r });
    for (const f of findsOf(id)) spots.push({ x: f.x, z: f.z, r: 0 });
    for (const t of Object.values(book.tales) as any[]) {
      if (t.kind === 'task') { /* counts as a reason as well */ }
      const g = plan.people.get(t.giver);
      for (const goal of t.goals as any[]) {
        const hold = holdDef(holdOfGoal(goal) ?? '');
        if (hold) { goals.push({ x: hold.x, z: hold.z, r: hold.r }); if (g) away.push(Math.hypot(hold.x - g.x, hold.z - g.z)); continue; }
        if (goal.t === 'find') { const f = FINDS[goal.id]; if (f) { goals.push({ x: f.x, z: f.z, r: 0 }); if (g) away.push(Math.hypot(f.x - g.x, f.z - g.z)); } continue; }
        const place = goal.area ? plan.places.get(goal.area) : null, who = goal.who ? plan.people.get(goal.who) : goal.t === 'talk' ? plan.people.get(t.ender) : null, at = place ? { x: place.outline.x, z: place.outline.z, r: place.hub ? 40 : place.outline.r } : who ? { ...who, r: 20 } : null;
        if (!at) continue;
        if (goal.area) wanted.add(goal.area);
        goals.push(at); if (g && goal.t !== 'talk') away.push(Math.hypot(at.x - g.x, at.z - g.z));
      }
    }
  }
  let n = 0, near = 0, mid = 0, asked = 0;
  for (let x = -5090; x < 5120; x += 60) for (let z = -5090; z < 5120; z += 60) {
    if (regionAt(x, z) !== id || waterAt(x, z) || contSlope(x, z, 4) > 0.9) continue;
    n++; let d = Infinity; for (const s of spots) d = Math.min(d, Math.hypot(s.x - x, s.z - z) - s.r);
    if (d < 100) near++; if (d < 180) mid++;
    if (goals.some((g) => Math.hypot(g.x - x, g.z - z) < g.r + 130)) asked++;
  }
  const areas = plan ? [...plan.places.values()].filter((p) => !p.hub) : [], idle = areas.filter((p) => !wanted.has(p.row.id)); away.sort((a, b) => a - b);
  console.log(`${id.padEnd(12)} ${(n * 0.0036).toFixed(1).padStart(4)}  ${String(book ? Object.keys(book.tales).length : 0).padStart(5)}  ${String(areas.length).padStart(4)}/${String(idle.length).padEnd(2)}                ${P(near / n)}          ${P(mid / n)}   ${P(asked / n)}        ${away.length ? `${Math.round(away[away.length >> 1]!)} m` : '-'}`);
}

/** The same two questions for the vale. A goal lies where it can be done: at the thing, at those to be fought, at whoever is to be seen. */
function briarvale(): void {
  type Spot = { x: number; z: number };
  const spawns = valeSpawns(), things = valeThings(), spots: Spot[] = [...VALE_PERSON_IDS.map((id) => PEOPLE[id]), ...things], wanted = new Set<AreaId>(), all: Spot[] = [], away: number[] = [], nearest: [number, string][] = [], kinds: Record<string, number> = {};
  for (const t of VALE_TALES) {
    let from: Spot = PEOPLE[t.giver];
    const g0: Spot = from, far: number[] = [];
    for (const g of t.goals) {
      kinds[g.t] = (kinds[g.t] ?? 0) + 1;
      const who = g.t === 'talk' ? PEOPLE[g.who ?? enderOf(t, 'warrior')] : null;
      const at: Spot[] = who ? [who] : g.t === 'use' || g.t === 'defend' ? things.filter((x) => x.id === g.thing) : g.t === 'explore' ? [AREAS[g.area as AreaId]] : g.t === 'escort' ? [PEOPLE[g.who], AREAS[g.to as AreaId]]
        : spawns.filter((s) => ('from' in g ? g.from : g.enemies).includes(s.enemy) && s.area === g.area);
      if ('area' in g) wanted.add(g.area as AreaId);
      if (who) wanted.add(who.area as AreaId);
      all.push(...at);
      if (at.length) { const mid = { x: at.reduce((n, p) => n + p.x, 0) / at.length, z: at.reduce((n, p) => n + p.z, 0) / at.length }; far.push(Math.hypot(mid.x - g0.x, mid.z - g0.z)); if (!who) nearest.push([Math.min(...at.map((p) => Math.hypot(p.x - g0.x, p.z - g0.z))), t.id.slice(5)]); from = mid; }
    }
    if (far.length) away.push(Math.max(...far));
  }
  let n = 0, near = 0, asked = 0, wide = 0; const rows: string[] = [];
  for (let z = -310; z <= 310; z += 10) {
    let row = '';
    for (let x = -310; x <= 310; x += 10) {
      if (lakeAt(x, z) < 1 || valeSlope(x, z) > 0.9) { row += lakeAt(x, z) < 1 ? '~' : ' '; continue; }
      const d = (l: readonly Spot[]): number => l.reduce((m, p) => Math.min(m, Math.hypot(p.x - x, p.z - z)), Infinity), q = townDistance(x, z) < 0 ? 0 : d(all);
      n++; if (Math.min(q, d(spots), d(spawns.filter((s) => s.area !== null))) < 40) near++; if (q < 40) asked++; if (q < 80) wide++;
      row += q < 40 ? '.' : q < 80 ? 'o' : '#';
    }
    rows.push(row);
  }
  away.sort((a, b) => a - b); nearest.sort((a, b) => a[0] - b[0]);
  const idle = AREA_IDS.filter((id) => !wanted.has(id)), close = nearest.filter(([d]) => d < 60);
  console.log(`briarvale: ${VALE_TALES.length} quests, ${AREA_IDS.length} places (${idle.length ? `without a quest: ${idle.join(', ')}` : 'each with a quest'}), ${spawns.filter((s) => s.area !== null).length} enemies in them`);
  console.log(`  something within 40 m ${P(near / n)}, a quest within 40 m ${P(asked / n)}, within 80 m ${P(wide / n)}; giver to goal: median ${Math.round(away[away.length >> 1]!)} m, a quarter under ${Math.round(away[away.length >> 2]!)} m`);
  console.log(`  work that begins within 60 m of its giver: ${close.length} of ${nearest.length} (${close.map(([d, id]) => `${id} ${Math.round(d)}`).join(', ')})`);
  console.log(`  kinds: ${Object.entries(kinds).map(([k, v]) => `${k} ${v}`).join(', ')}`);
  if (map) console.log(rows.join('\n'));
}
