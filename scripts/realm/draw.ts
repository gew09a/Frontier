import { writeFileSync } from 'node:fs';
import { bookOf, contRoads, edgeAt, heartOf, planOf, waterAt, holdOn, FOOTPRINTS, type RegionId } from '@frontier/shared';
import { installRealLand } from '../../packages/server/src/world/land.ts';
/** A region from above, as a picture to judge its layout by: `npx tsx scripts/realm/draw.ts <region> <out.svg> [place]`. North is up. */
installRealLand();
const [region = 'hollowdown', out = '/tmp/plan.svg', only] = process.argv.slice(2), p = planOf(region as RegionId)!;
if (!bookOf(region as RegionId)) throw new Error(`no region called ${region}`);
const places = [...p.places].filter(([id]) => !only || id.endsWith(`:${only}`)), xs = places.flatMap(([, q]) => [q.outline.x - q.outline.r * 1.25, q.outline.x + q.outline.r * 1.25]), zs = places.flatMap(([, q]) => [q.outline.z - q.outline.r * 1.25, q.outline.z + q.outline.r * 1.25]);
const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), l: string[] = [], step = only ? 6 : 14;
for (let x = x0; x < x1; x += step) for (let z = z0; z < z1; z += step) { const w = (waterAt(x, z)?.depth ?? 0) > 0.1, h = holdOn(x, z, 0); if (w || h) l.push(`<rect x="${x.toFixed(0)}" y="${z.toFixed(0)}" width="${step}" height="${step}" fill="${w ? '#7fa8c9' : '#c98f7f'}"/>`); }
for (const r of contRoads()) l.push(`<polyline fill="none" stroke="#c9b48a" stroke-width="${r.half * 2}" points="${r.points.map((q) => `${q.x.toFixed(1)},${q.z.toFixed(1)}`).join(' ')}"/>`);
const shape = (o: Parameters<typeof edgeAt>[0]): string => Array.from({ length: 96 }, (_, i) => { const a = (i / 96) * Math.PI * 2, d = edgeAt(o, a); return `${(o.x + Math.sin(a) * d).toFixed(1)},${(o.z + Math.cos(a) * d).toFixed(1)}`; }).join(' ');
for (const [id, q] of p.places) { l.push(`<polygon points="${shape(q.outline)}" fill="${q.hub ? '#e8c46a55' : '#3a5a2a18'}" stroke="#345" stroke-width="1.5"/>`); if (!q.hub) l.push(`<polygon points="${shape(heartOf(q.outline))}" fill="none" stroke="#345" stroke-dasharray="6 6" stroke-width="0.8"/>`); l.push(`<text x="${q.outline.x}" y="${q.outline.z - q.outline.r * 0.9}" font-size="${only ? 9 : 26}" text-anchor="middle">${id.split(':')[1]}</text>`); }
for (const w of p.worn) l.push(`<circle cx="${w.x.toFixed(1)}" cy="${w.z.toFixed(1)}" r="${w.r.toFixed(1)}" fill="#b79a6a"/>`);
const hue = (k: string): string => (/field|garden/.test(k) ? '#c9b04a' : /hedge|thorn/.test(k) ? '#2f7a2f' : /grave|crypt|abbey|iron|statue/.test(k) ? '#555577' : /burnt|ruin|rubble/.test(k) ? '#5a3a2a' : /wall|fence|barric/.test(k) ? '#8a7a5a' : /house|hut|barn|mill|stable|lodge|cottage|yurt|hall/.test(k) ? '#b04a2a' : '#333');
for (const s of p.structures) { const f = FOOTPRINTS[s.kind], hx = f.k === 'circle' ? f.r * s.s : f.k === 'none' ? (s.kind === 'field' ? 5.5 * s.s : 0.8) : (f as { hx: number }).hx * s.s, hz = f.k === 'circle' ? f.r * s.s : f.k === 'none' ? (s.kind === 'field' ? 4.5 * s.s : 0.8) : (f as { hz: number }).hz; l.push(`<rect x="${-hx}" y="${-hz}" width="${hx * 2}" height="${hz * 2}" fill="${hue(s.kind)}" transform="translate(${s.x.toFixed(1)} ${s.z.toFixed(1)}) rotate(${((-s.yaw * 180) / Math.PI).toFixed(1)})"/>`); }
for (const t of p.planted) l.push(`<circle cx="${t.x.toFixed(1)}" cy="${t.z.toFixed(1)}" r="${/tor|boulder|menhir/.test(t.kind) ? 1.6 : 2.6}" fill="${/tor|boulder|menhir/.test(t.kind) ? '#667' : /snag|dead|log/.test(t.kind) ? '#8a6' : '#3a8a3a'}" opacity="0.8"/>`);
for (const s of p.spawns) l.push(`<circle cx="${s.x.toFixed(1)}" cy="${s.z.toFixed(1)}" r="${only ? 1 : 2.4}" fill="#d00"/>`);
for (const d of p.people.values()) l.push(`<circle cx="${d.x.toFixed(1)}" cy="${d.z.toFixed(1)}" r="${only ? 1.6 : 4}" fill="#06c"/>`);
for (const t of p.things) l.push(`<circle cx="${t.x.toFixed(1)}" cy="${t.z.toFixed(1)}" r="${only ? 0.8 : 1.6}" fill="#808"/>`);
writeFileSync(out, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0} ${z0} ${x1 - x0} ${z1 - z0}" width="1600" height="${Math.round((1600 * (z1 - z0)) / (x1 - x0))}"><rect x="${x0}" y="${z0}" width="100%" height="100%" fill="#dfe6cf"/>${l.join('')}</svg>`);
