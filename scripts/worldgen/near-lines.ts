import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import type { LandMeta } from '@frontier/shared';
import { readLand } from '../../packages/server/src/world/land.ts';

/** Roads, rivers, lakes and places of every neighbor of the coast, by themselves in `lines.json` beside its land: both sides know those from the beginning (shared continent/joined.ts). After every change to such a land: `npx tsx scripts/worldgen/near-lines.ts`. */
const DIR = new URL('../../packages/shared/assets/frontline/', import.meta.url), short = (v: number): number => Math.round(v * 1000) / 1000;
for (const id of readdirSync(DIR).filter((n) => statSync(new URL(n, DIR)).isDirectory())) {
  const at = new URL(`${id}/`, DIR), { hash } = JSON.parse(readFileSync(new URL('land.json', at), 'utf8')) as LandMeta, l = readLand(at);
  const lines = {
    hash, roads: l.roads.map(({ points, ...r }) => ({ ...r, half: short(r.half), points: points.flatMap((p) => [p.x, p.z, p.y!, p.half!].map(short)) })),
    rivers: l.rivers.map(({ points, ...r }) => ({ ...r, points: points.flatMap((p) => [p.x, p.z, p.level, p.half, p.bedL, p.bedR, p.deep, p.bank, p.crust].map(short)) })), lakes: l.lakes, sites: l.sites,
  };
  const text = JSON.stringify(lines); writeFileSync(new URL('lines.json', at), text); console.log(id, hash, `${(text.length / 1024).toFixed(0)} KB`);
}
