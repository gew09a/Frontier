import { FOOTPRINTS, REGIONS, HOLDS_OR_NONE, contHeight, contRoads, contSites, contRoadDistance, holdLayout, regionAt, waterAt, ENEMIES, biomeAt, type HoldPlace, type RegionId } from './shared.ts';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { createPicture, type Rgb } from '../realm/picture.ts';
import { troubles } from './troubles.ts';

/**
 * Lays holds out on the real ground, says what is wrong with them and draws them from above.
 *   npx tsx scripts/host/lay.ts <kind|all> [n] [file.png] [free|host] [strength]
 * As long as stream war has no list of holds, camps, landmarks, ruins and road sides of the land stand in for it.
 */
const [want = 'all', count = '12', file, owner = 'host', strength = '3'] = process.argv.slice(2);
installRealLand();
const kinds = want === 'all' ? ['watch', 'camp', 'toll', 'works', 'fort', 'stronghold'] as const : [want as HoldPlace['kind']], N = Number(count), R: Readonly<Record<string, number>> = { watch: 18, camp: 28, toll: 20, works: 32, fort: 34, stronghold: 66, kiln: 260 };
function places(kind: HoldPlace['kind']): HoldPlace[] {
  const only = process.argv[7]?.split(','), real = HOLDS_OR_NONE.filter((h) => h.kind === kind && (!only || only.includes(h.id)));
  if (real.length) { const step = Math.max(1, real.length / N); return real.filter((_, i) => Math.floor(i / step) !== Math.floor((i - 1) / step)); }
  const out: HoldPlace[] = [], from = kind === 'toll' ? contRoads().flatMap((r) => r.points.filter((_, i) => i % 23 === 11).map((p) => ({ x: p.x, z: p.z }))) : contSites().filter((s) => (kind === 'watch' ? s.kind === 'landmark' : kind === 'camp' || kind === 'works' ? s.kind === 'camp' : s.kind === 'founding' || s.kind === 'ruin'));
  const step = Math.max(1, Math.floor(from.length / N));
  for (let i = 0; i < from.length && out.length < N; i += step) { const p = from[i]!, region = regionAt(p.x, p.z); if (!region || waterAt(p.x, p.z)?.depth) continue; let yaw = 0, near = 1e9; for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2, d = contRoadDistance(p.x + Math.sin(a) * 40, p.z + Math.cos(a) * 40); if (d < near) { near = d; yaw = a; } } out.push({ id: `try:${kind}:${i}`, region: region as RegionId, kind, x: p.x, z: p.z, yaw, r: R[kind]!, level: Math.round((REGIONS[region].levels[0] + REGIONS[region].levels[1]) / 2) }); }
  return out;
}
let bad = 0, ms = 0; const drawn: { def: HoldPlace; lay: ReturnType<typeof holdLayout>; reached: boolean }[] = [];
for (const kind of kinds) for (const def of places(kind)) {
  const t = performance.now(), lay = holdLayout(def, owner as 'host', Number(strength)); ms = Math.max(ms, performance.now() - t);
  const t2 = troubles(def, lay, owner); for (const m of t2.say) { bad++; console.log(`${def.kind} ${def.id} (${def.region} ${def.x.toFixed(0)},${def.z.toFixed(0)}): ${m}`); }
  drawn.push({ def, lay, reached: t2.reached });
}
console.log(`${drawn.length} holds, ${bad} faults, slowest layout ${ms.toFixed(0)} ms, ${drawn.map((d) => d.lay.spawns.length).join(' ')} soldiers, ${Math.max(...drawn.map((d) => d.lay.structures.length))} pieces at most`);
if (file) {
  const cols = Math.ceil(Math.sqrt(drawn.length * 1.4)), rows = Math.ceil(drawn.length / cols), S = drawn.length === 1 ? 1100 : 330, pic = createPicture(cols * S, rows * S), WOOD = new Set(['broadleaf', 'oldgrowth', 'mangrove', 'conifer', 'taiga', 'jungle', 'gloam', 'marsh']);
  drawn.forEach(({ def, lay }, i) => {
    const ox = (i % cols) * S, oy = Math.floor(i / cols) * S, half = def.kind === 'kiln' ? 320 : def.r * 1.45 + 16, k = S / (half * 2), X = (x: number): number => ox + (x - def.x + half) * k, Y = (z: number): number => oy + (z - def.z + half) * k, on = (x: number, y: number): boolean => x > ox + 1 && y > oy + 1 && x < ox + S - 2 && y < oy + S - 2;
    for (let y = 1; y < S - 1; y++) for (let x = 1; x < S - 1; x++) { const wx = def.x - half + x / k, wz = def.z - half + y / k, w = waterAt(wx, wz), slope = contHeight(wx - 1, wz - 1) - contHeight(wx + 1, wz + 1), f = 1 + Math.max(-0.4, Math.min(0.4, slope * 0.22)), road = contRoadDistance(wx, wz) < 0.4, c: Rgb = w?.depth ? [70, 104, 124] : road ? [186, 164, 124] : lay.scatterCleared.some((q) => (q.x - wx) ** 2 + (q.z - wz) ** 2 < q.r * q.r) ? [150, 138, 104] : WOOD.has(biomeAt(wx, wz)) ? [78, 100, 62] : [128, 136, 88]; pic.dot(ox + x, oy + y, [c[0] * f, c[1] * f, c[2] * f]); }
    for (const b of lay.structures) { const f = FOOTPRINTS[b.kind], hx = (f.k === 'none' ? 1.2 : f.k === 'circle' ? f.r : f.hx) * b.s, hz = f.k === 'none' ? 1.2 : f.k === 'circle' ? f.r : f.hz, c = Math.cos(b.yaw), s = Math.sin(b.yaw), col: Rgb = /hearth|forge|kiln|beacon/.test(b.kind) ? [232, 120, 40] : /palisade|gate|post|wall|stakes|tower|bastion/.test(b.kind) ? [66, 48, 36] : /tent|pavilion|barracks|hall/.test(b.kind) ? [206, 200, 188] : /cage/.test(b.kind) ? [40, 40, 46] : [122, 92, 62]; for (let u = -hx; u <= hx; u += 0.4 / k * 1.6) for (let v = -hz; v <= hz; v += 0.4 / k * 1.6) { if (f.k === 'gate' && Math.abs(u) < f.open) continue; const x = X(b.x + c * u + s * v), y = Y(b.z - s * u + c * v); if (on(x, y)) pic.dot(Math.round(x), Math.round(y), col); } }
    for (const q of lay.spawns) if (on(X(q.x), Y(q.z))) { pic.disc(X(q.x), Y(q.z), q.role === 'captain' ? 4 : 2, q.role === 'captain' ? [255, 40, 200] : ENEMIES[q.enemy].rank === 'normal' ? [230, 60, 50] : [140, 10, 20]); }
    for (const q of lay.people) if (on(X(q.x), Y(q.z))) pic.disc(X(q.x), Y(q.z), 2, [250, 250, 250]); if (on(X(lay.door.x), Y(lay.door.z))) pic.disc(X(lay.door.x), Y(lay.door.z), 2, [90, 230, 240]);
    pic.words(`${def.kind} ${def.region} ${def.level}`, ox + S / 2, oy + 6, [255, 255, 255], 2);
  });
  pic.save(file);
}
