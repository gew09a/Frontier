import { FOOTPRINTS, PEOPLE, VALE_PERSON_IDS, VALE_STRUCTURES, areaAt, lakeAt, valeHeight, valeRoadDistance, valeThings } from '../../packages/shared/src/index.ts';
import { sizeOf, touch } from '../../packages/shared/src/realm/boxes.ts';

/** What stands in what, on a road, in the lake, on a cliff, or on somebody's toes: npx tsx scripts/vale/clash.ts */
const all = VALE_STRUCTURES.map((s) => ({ s, b: { x: s.x, z: s.z, yaw: s.yaw, ...sizeOf(s.kind, s.s) }, f: FOOTPRINTS[s.kind] })).filter((q) => q.f.k !== 'none'), wall = /palis|wall|fence|hedge|cliff|gate|tower|scaffold/, name = (q: (typeof all)[number]): string => `${q.s.kind} ${q.s.x.toFixed(1)},${q.s.z.toFixed(1)}`;
let n = 0; const say = (t: string): void => { n++; console.log(t); };
all.forEach((a, i) => { for (const b of all.slice(i + 1)) if (Math.hypot(a.s.x - b.s.x, a.s.z - b.s.z) < 18 && !(wall.test(a.s.kind) && wall.test(b.s.kind)) && touch(a.b, b.b, -0.05)) say(`${areaAt(a.s.x, a.s.z)}: ${name(a)} in ${name(b)}`); });
for (const a of all) {
  const big = Math.min(a.b.hx, a.b.hz), d = valeRoadDistance(a.s.x, a.s.z);
  if (a.f.k !== 'gate' && a.s.kind !== 'mine_entrance' && a.s.kind !== 'fountain' && d < (big > 1.8 ? big - 0.1 : Math.min(big, 1.2) - 0.1)) say(`${name(a)} on a road (${d.toFixed(1)})`);
  if (lakeAt(a.s.x, a.s.z) < 0.9) say(`${name(a)} in the lake (${lakeAt(a.s.x, a.s.z).toFixed(2)})`);
  if (big > 1.6 && !/cliff|crypt|thorn|castle|mine|keep/.test(a.s.kind)) { const y = valeHeight(a.s.x, a.s.z), c = Math.cos(a.s.yaw), k = Math.sin(a.s.yaw); let worst = 0; for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) worst = Math.max(worst, Math.abs(valeHeight(a.s.x + c * p * a.b.hx + k * q * a.b.hz, a.s.z - k * p * a.b.hx + c * q * a.b.hz) - y)); if (worst > 0.55) say(`${name(a)} uneven by ${worst.toFixed(1)} m`); }
  for (const id of VALE_PERSON_IDS) { const p = PEOPLE[id]; if (touch(a.b, { x: p.x, z: p.z, yaw: 0, hx: 0.5, hz: 0.5 }, 0.1)) say(`${id} stands in ${name(a)}`); }
}
for (const t of valeThings()) for (const a of all) if (Math.hypot(a.s.x - t.x, a.s.z - t.z) < 10 && touch(a.b, { x: t.x, z: t.z, yaw: 0, hx: 0.4, hz: 0.4 }, 0)) say(`${t.id} in ${name(a)}`);
console.log(`${VALE_STRUCTURES.length} structures, ${n} clashes`);
