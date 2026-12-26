import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { BOOKS, PINS, SHAPED, contSites, contSlope, createLocator, dry, holdOn, onFoot, planOf, regionAt, sitesOf, type Pins, type RegionId } from '@frontier/shared';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { arrowIn } from './arrow.ts';
import { shapedNow } from './ground.ts';

/**
 * First step of scripts/settle.ts: holds the places of a country fast that would otherwise run across it when one landmark moves, and brings
 * those that stand where nobody gets to on foot to the nearest spot where one does. Writes packages/shared/src/realm/pins.ts.
 */
type Spot = { x: number; z: number };
const FILE = fileURLToPath(new URL('../../packages/shared/src/realm/pins.ts', import.meta.url)), named = process.argv.slice(2).filter((a) => !a.startsWith('-')), walls = process.argv.includes('--walls'),
  shaped = BOOKS.map((b) => b.id).filter((id) => SHAPED.includes(id) || shapedNow().includes(id) || (walls && named.includes(id)));
installRealLand();
const near = (at: Spot, ok: (x: number, z: number) => boolean, most: number): Spot | null => { for (let d = 0; d <= most; d += d < 120 ? 6 : 12) for (let i = 0, n = Math.max(1, Math.round((d * Math.PI * 2) / (d < 120 ? 9 : 18))); i < n; i++) { const a = (i / n) * Math.PI * 2, x = Math.round(at.x + Math.sin(a) * d), z = Math.round(at.z + Math.cos(a) * d); if (ok(x, z)) return { x, z }; } return null; };
const out: Record<string, { sites: Record<string, readonly [number, number]>; places: Record<string, readonly [number, number]> }> = {};
for (const b of BOOKS) {
  const id = b.id, was: Pins = PINS[id] ?? {}, now = out[id] = { sites: { ...was.sites }, places: { ...was.places } };
  if (named.length && !named.includes(id)) continue;
  const foot = onFoot(id), strict = shaped.includes(id), feet = (x: number, z: number, within: number): boolean => !strict || foot.reach(x, z, within), inside = (x: number, z: number, m: number): boolean => [[0, 0], [m, 0], [-m, 0], [0, m], [0, -m]].every(([dx, dz]) => regionAt(x + dx!, z + dz!) === id);
  const own = new Set(contSites().map((s) => s.id)); now.sites = {};
  for (const s of sitesOf(id)) {
    if (own.has(s.id)) continue;
    // Where it has always been, as long as somebody can stand there; a harbour and a bridge lie by the water and are asked for no more than that.
    const wet = s.kind === 'harbour' || s.kind === 'bridge', ok = (x: number, z: number): boolean => dry(x, z) && inside(x, z, 40) && contSlope(x, z, 4) < 0.4 && feet(x, z, 2) && !holdOn(x, z, 10);
    const to = !strict || (wet && dry(s.x, s.z) && feet(s.x, s.z, 6)) ? s : near(s, ok, 900);
    if (!to) console.log(`${id}: ${s.id} finds no ground near ${s.x}, ${s.z}`); else if (to.x !== s.x || to.z !== s.z) console.log(`${id}: ${s.id} ${Math.round(Math.hypot(to.x - s.x, to.z - s.z))} m, ${s.x}, ${s.z} -> ${to.x}, ${to.z}`);
    now.sites[s.id] = [(to ?? s).x, (to ?? s).z];
  }
  now.places = {};
  if (!strict) continue;
  const rule = createLocator(b, () => {}, true);
  /** How much of the ground round there one gets to and can put something on: a place is more than its middle. */
  const share = (x: number, z: number, r: number): number => { let n = 0; for (let i = 0; i < 60; i++) { const a = i * 2.4, d = r * 0.8 * Math.sqrt(i / 60); if (foot.reach(x + Math.sin(a) * d, z + Math.cos(a) * d, 1.5) && regionAt(x + Math.sin(a) * d, z + Math.cos(a) * d) === id && dry(x + Math.sin(a) * d, z + Math.cos(a) * d) && contSlope(x + Math.sin(a) * d, z + Math.cos(a) * d, 3) < 0.55) n++; } return n / 60; };
  // Two places must not come to lie on top of each other (check.ts): no nearer than their size asks, or than they have always been.
  const lies = new Map<string, { x: number; z: number; r: number }>([...Object.entries(b.draft.areas).map(([n, q]) => [n, { ...rule.area(n), r: q.r }] as const), ...Object.entries(b.draft.hubs).map(([n, h]) => [n, { ...rule.find(h.at), r: 60 }] as const)]), was0 = new Map(lies);
  const apart = (name: string, x: number, z: number): boolean => { const me = was0.get(name)!; for (const [n, o] of lies) { if (n === name) continue; const w = was0.get(n)!, least = Math.min(Math.max(me.r, o.r) * 0.85 + 8, Math.hypot(w.x - me.x, w.z - me.z) * 0.97); if (Math.hypot(o.x - x, o.z - z) < least) return false; } return true; };
  // Where somebody is walked to, the way must not be three times as long as the crow flies (packages/server/test/path.test.ts).
  const walked = new Map<string, { from: { x: number; z: number }; metres: (x: number, z: number) => number }[]>();
  for (const t of b.tales) for (const g of t.goals) if (g.t === 'escort') { const to = g.to.slice(id.length + 1), from = planOf(id)!.people.get(g.who); if (from && b.draft.areas[to]) walked.set(to, [...walked.get(to) ?? [], { from, metres: foot.walk(from) }]); }
  // And the arrow on the map has to find it well from every settlement within a kilometre. It follows tracks, and they run elsewhere once a place lies elsewhere; so somewhere new
  // the way on foot is asked, which is the land's alone, and the arrow only where that is long: then it has to be a fifth better than it must.
  const arrow = arrowIn(id), feetFrom = new Map([...planOf(id)!.places.values()].filter((p) => p.hub).map((p) => [p.hub!.square as Spot, foot.walk(p.hub!.square)] as const));
  const short = (x: number, z: number) => (from: Spot): boolean => feetFrom.get(from)!(x, z) <= Math.max(760, 1.5 * Math.hypot(x - from.x, z - from.z)), found = (x: number, z: number): boolean => arrow.wrong({ x, z }) === null;
  const near2 = (name: string, x: number, z: number): boolean => (walked.get(name) ?? []).every(({ from, metres }) => metres(x, z) <= Math.hypot(x - from.x, z - from.z) * 2.2 + 110);
  for (const [name, a] of Object.entries(b.draft.areas)) {
    const p = rule.area(name), ok = (least: number) => (x: number, z: number): boolean => dry(x, z) && regionAt(x, z) === id && contSlope(x, z, 3) < 0.5 && foot.reach(x, z, 1.5) && !holdOn(x, z, 4) && apart(name, x, z) && near2(name, x, z) && share(x, z, a.r) >= least;
    const had = was.places?.[name], good = foot.reach(p.x, p.z, 4) && near2(name, p.x, p.z) && found(p.x, p.z);
    // Back to where its rule puts it only if that is good whatever the tracks do: or it goes to and fro.
    if (good && share(p.x, p.z, a.r) >= 0.38 && (!had || [...feetFrom.keys()].every((h) => Math.hypot(h.x - p.x, h.z - p.z) > 1010 || short(p.x, p.z)(h)))) continue;
    // First where the way on foot is short from everywhere. If there is no such ground, one stays where one is and the end of the command says so; only what lies nowhere yet asks the arrow.
    // Where that finds no good way it finds none twenty metres on either: it takes its time.
    const homes = [...feetFrom.keys()], far = (h: Spot, x: number, z: number): number => Math.hypot(h.x - x, h.z - z), never: Spot[] = [];
    const sure = (least: number) => (x: number, z: number): boolean => {
      if (never.some((l) => far(l, x, z) < 20) || !ok(least)(x, z) || !homes.every((h) => far(h, x, z) > 1010 || short(x, z)(h))) return false;
      // Feet get through where the arrow, which looks at squares of four metres, does not dare to.
      if (homes.every((h) => far(h, x, z) > 1010 || arrow.metres(h, { x, z }) <= Math.max(760, 1.55 * far(h, x, z)))) return true;
      never.push({ x, z }); return false;
    };
    const lost: Spot[] = [], maybe = (least: number) => (x: number, z: number): boolean => { if (lost.some((l) => Math.hypot(l.x - x, l.z - z) < 20) || !ok(least)(x, z)) return false; if (arrow.wrong({ x, z }, 0.8, short(x, z)) === null) return true; lost.push({ x, z }); return false; };
    const stays = had && ok(0.36)(had[0], had[1]) ? { x: had[0], z: had[1] } : null;
    const to = stays && found(stays.x, stays.z) ? stays : near(p, sure(0.5), 220) ?? near(p, sure(0.4), 400) ?? near(p, sure(0.36), 900) ?? stays ?? (good ? near(p, maybe(0.4), 400) : near(p, maybe(0.4), 400) ?? near(p, maybe(0.25), 500) ?? near(p, maybe(0), 900));
    if (!to && good) continue;
    if (!to) { console.log(`${id}: nobody gets to ${name}, and there is nothing near ${Math.round(p.x)}, ${Math.round(p.z)}`); continue; }
    now.places[name] = [to.x, to.z]; lies.set(name, { ...to, r: a.r });
    if (!had || had[0] !== to.x || had[1] !== to.z) console.log(`${id}: ${name} lies ${Math.round(Math.hypot(to.x - p.x, to.z - p.z))} m from where its rule puts it (${Math.round(p.x)}, ${Math.round(p.z)}), at ${to.x}, ${to.z}: ${Math.round(share(to.x, to.z, a.r) * 100)} % of it can be used`);
  }
}
const row = (o: Readonly<Record<string, readonly [number, number]>>): string => Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => `${k}: [${v[0]}, ${v[1]}]`).join(', ');
const text = readFileSync(FILE, 'utf8'), body = `export const SHAPED: readonly RegionId[] = [${shaped.map((s) => `'${s}'`).join(', ')}];\nexport const PINS: Readonly<Partial<Record<RegionId, Pins>>> = {\n${BOOKS.map((b) => out[b.id]!).map((p, i) => `  ${BOOKS[i]!.id}: {\n    sites: { ${row(p.sites)} },\n${Object.keys(p.places).length ? `    places: { ${row(p.places)} },\n` : ''}  },`).join('\n')}\n};\n`, next = `${text.slice(0, text.indexOf('export const SHAPED'))}${body}`;
if (next !== text) writeFileSync(FILE, next);
console.log(next === text ? 'Pins: nothing has moved.' : 'Pins written.');
