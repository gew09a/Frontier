// Lays the finds of holes.mjs together: node src/preview/holes-list.mjs [--top 40] a.json b.json …   The largest first; and the views of the worst ones for shoot.mjs, as lines "name query".
import { readFileSync, writeFileSync } from 'node:fs';

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(`--${k}`); return i < 0 ? d : args.splice(i, 2)[1]; }, top = Number(opt('top', 40)), pictures = opt('pictures', ''), kinds = opt('kinds', 'nothing,back,open').split(','), json = opt('json', '');
/** Finds nearer than this to one another are one hole. */
const NEAR = 2.6, groups = []; let views = 0, open = 0, hall = '';
const all = args.flatMap((f) => { const d = JSON.parse(readFileSync(f, 'utf8')); views += d.views; hall = d.hall; if (!d.done) open++; return d.holes; }).filter((h) => kinds.includes(h.kind)).sort((a, b) => b.points - a.points);
for (const h of all) { const g = groups.find((q) => q.kind === h.kind && Math.hypot(q.x - h.x, q.y - h.y, q.z - h.z) < NEAR); if (!g) groups.push({ ...h }); else { g.views += h.views; g.points += h.points; if (h.most > g.most) { g.most = h.most; g.at = h.at; g.eye = h.eye; } } }
groups.sort((a, b) => b.points - a.points);
console.log(`${hall}: ${views} views, ${groups.length} holes${open ? `, ${open} shares not finished` : ''}`);
for (const [i, h] of groups.slice(0, top).entries()) console.log(`${String(i + 1).padStart(3)} ${h.kind.padEnd(7)} ${String(h.points).padStart(6)} points in ${String(h.views).padStart(4)} views, at most ${String(h.most).padStart(5)}  at ${h.x}, ${h.y}, ${h.z}  from ${h.at.room} ${h.at.x},${h.at.z}${h.at.tier ? ` (${h.at.tier})` : ''} yaw ${((h.at.yaw * 180) / Math.PI % 360).toFixed(0)}`);
if (json) writeFileSync(json, JSON.stringify(groups));
if (pictures) writeFileSync(pictures, `${groups.slice(0, 20).map((h, i) => `h${String(i + 1).padStart(2, '0')} mode=hall&hall=${hall}&since=60&orbit=1&at=v:way&x=${h.at.x}&z=${h.at.z}${h.at.tier && h.at.tier !== 'top' ? `&tier=${h.at.tier}` : ''}&yaw=${(h.at.yaw * 180) / Math.PI}&pitch=${h.at.pitch}${h.at.back ? '' : '&back=2'}`).join('\n')}\n`);
