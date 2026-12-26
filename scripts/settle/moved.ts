import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { BakedPlan, RegionId } from '@frontier/shared';

/**
 * What stands elsewhere than before: every place, person, thing, hold, find and vein of a country, then and now, read from the files that
 * are written down and from the same files in git. Nothing moves without a line here.
 */
export const ROOT = fileURLToPath(new URL('../../', import.meta.url));
export const PLAN = (r: string): string => `packages/shared/assets/realm/${r}.json`, HOLDS_FILE = 'packages/shared/src/war/defs.ts', FINDS_FILE = 'packages/shared/src/finds/spots.ts', VEINS_FILE = 'packages/shared/src/crafts/spots.ts', PINS_FILE = 'packages/shared/src/realm/pins.ts', WAYS_FILE = 'packages/shared/assets/war/ways.json', LAND_FILE = 'packages/shared/assets/continent/land.json';
export const textAt = (file: string, at?: string): string => { if (!at) return readFileSync(`${ROOT}${file}`, 'utf8'); try { return execFileSync('git', ['show', `${at}:${file}`], { cwd: ROOT, maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }).toString(); } catch { return ''; } };
/** `many`: several of one name, and nobody says which is which: each is held against the nearest one there was. */
export interface Stood { kind: string; id: string; x: number; z: number; many?: true }

const block = (text: string, r: string): string => new RegExp(`\\n  ${r}: [\\[{]\\n([\\s\\S]*?)\\n  [\\]}],`).exec(text)?.[1] ?? '';
export function stood(r: RegionId, at?: string): Stood[] {
  const out: Stood[] = [], add = (kind: string, id: string, p: { x: number; z: number }, many?: true): void => { out.push({ kind, id, x: p.x, z: p.z, ...(many ? { many } : {}) }); }, plan = textAt(PLAN(r), at);
  for (const s of (JSON.parse(textAt(LAND_FILE, at)) as { sites: { id: string; region: string; kind: string; x: number; z: number }[] }).sites) if (s.region === r) add('site', s.id, s);
  if (plan) {
    const p = JSON.parse(plan) as BakedPlan, own = (id: string): string => id.slice(r.length + 1);
    for (const q of p.places) add('place', own(q.id), q.outline);
    for (const [id, q] of p.people) add('person', own(id), q);
    for (const t of p.rest.things) add('thing', own(t.id), t, true);
    for (const s of p.rest.spawns) if (s.named) add('named', own(s.enemy), s, true);
    for (const h of p.rest.hearts) add('heart', own(h.area), h);
  }
  for (const m of textAt(HOLDS_FILE, at).matchAll(/hold\('(\w+)', '(\w+)', '(\w+)', '(?:[^'\\]|\\.)*', (-?[\d.]+), (-?[\d.]+),/g)) if (m[1] === r) add('hold', m[3]!, { x: Number(m[4]), z: Number(m[5]) });
  for (const m of block(textAt(FINDS_FILE, at), r).matchAll(/\['(\w+)',(\d+),(-?[\d.]+),(-?[\d.]+),/g)) add('find', `${m[1]}_${m[2]}`, { x: Number(m[3]), z: Number(m[4]) });
  for (const m of block(textAt(VEINS_FILE, at), r).matchAll(/ {4}(\w+): \[([\s\S]*?)\n {4}\],/g)) for (const n of m[2]!.matchAll(/\[(\d+),(-?[\d.]+),(-?[\d.]+),/g)) add('vein', `${m[1]}_${n[1]}`, { x: Number(n[2]), z: Number(n[3]) });
  return out;
}
export interface Move { kind: string; id: string; from: { x: number; z: number } | null; to: { x: number; z: number } | null; m: number }
/** All that has moved by more than a step, come or gone; the furthest first. */
export function moves(r: RegionId, since: string, least = 1.5): Move[] {
  const was = stood(r, since), now = stood(r), out: Move[] = [], left = new Map<string, Stood[]>();
  for (const s of was) { const k = `${s.kind} ${s.id}`, l = left.get(k); if (l) l.push(s); else left.set(k, [s]); }
  const pairs = now.map((s) => ({ s, k: `${s.kind} ${s.id}` }));
  for (const { s, k } of pairs) {
    const l = left.get(k) ?? []; let best = -1, d = Infinity;
    l.forEach((o, i) => { const e = Math.hypot(o.x - s.x, o.z - s.z); if (e < d) { d = e; best = i; } });
    if (best < 0) { out.push({ kind: s.kind, id: s.id, from: null, to: s, m: Infinity }); continue; }
    const [o] = l.splice(best, 1); if (d > least) out.push({ kind: s.kind, id: s.id, from: o!, to: s, m: d });
  }
  for (const l of left.values()) for (const o of l) out.push({ kind: o.kind, id: o.id, from: o, to: null, m: Infinity });
  return out.sort((a, b) => b.m - a.m);
}
const spot = (p: { x: number; z: number }): string => `${Math.round(p.x)}, ${Math.round(p.z)}`;
/** As a list for people. Things and the like only from thirty metres on, and counted below that. */
export function tell(r: RegionId, since: string): string[] {
  const all = moves(r, since), out: string[] = [], small = new Map<string, number>();
  for (const m of all) {
    if ((m.kind === 'thing' || m.kind === 'named' || m.kind === 'person') && m.m < 30) { small.set(m.kind, (small.get(m.kind) ?? 0) + 1); continue; }
    out.push(`${m.kind} ${m.id}: ${!m.from ? `new at ${spot(m.to!)}` : !m.to ? `gone, was at ${spot(m.from)}` : `${Math.round(m.m)} m, ${spot(m.from)} -> ${spot(m.to)}`}`);
  }
  if (small.size) out.push(`less than thirty metres: ${[...small].map(([k, n]) => `${n} ${k === 'person' ? (n > 1 ? 'people' : 'person') : k === 'named' ? 'named' : `${k}${n > 1 ? 's' : ''}`}`).join(', ')}`);
  return out;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { const [since = 'HEAD', ...which] = process.argv.slice(2); for (const r of which as RegionId[]) { console.log(`${r}, since ${since}:`); for (const l of tell(r, since)) console.log(`  ${l}`); } }
