import { FOOTPRINTS, contHeight, hashString, homeOf, liftAt, townOf, type HubPlan, type Structure, type StructureKind } from '@frontier/shared';
import type { Town } from '@frontier/shared/town';
import type { StyleId } from '../kit/city/culture.ts';
import { inPack } from '../kit/structures.ts';
import type { Built } from './feed.ts';

/**
 * What a whole street hangs up together, in every town out of the rules: flags from front to front where people come to market, washing
 * over the lanes behind, something green up a corner, a tub by a door. The houses one can enter have theirs already (festoon.ts).
 * It follows from where the houses stand and hangs over everybody's head or right against a wall, so only the picture knows of it.
 */
const FRONTS: ReadonlySet<StructureKind> = new Set<StructureKind>(['gable_house', 'high_house', 'merchant_house', 'townhouse', 'fine_house', 'cottage', 'longhouse', 'inn', 'guildhall', 'store', 'armory']);
/** Too low for a line a cart can pass under. */
const LOW: ReadonlySet<StructureKind> = new Set<StructureKind>(['cottage', 'longhouse']);
/** Where there is not enough water for something that climbs. */
const BARREN: ReadonlySet<string> = new Set(['desert', 'ash', 'ice', 'north', 'drake', 'steppe']);
/** As the models are made (kit/vale/festive.ts): from end to end, and how high they are tied. */
const LONG = 12.4, TIED = { bunting: 6.1, washing: 5.3 } as const, /** How high they hang here. */ UP = { bunting: 5.6, washing: 5.3 } as const;
/** Metres between two lines. */
const APART = { bunting: 6.5, washing: 8 } as const;

interface Front { s: Structure; x: number; z: number; ox: number; oz: number; hx: number; address: string; dice: number }
export function hungUp(hub: HubPlan, style: StyleId): Built[] { const t = townOf(hub); return t ? hungIn(t, hub.structures, style) : []; }
/** The same in a town that people have founded: a few lines at first, and in the largest one from almost every house. */
export function hungIn(t: Town, structures: readonly Structure[], style: string): Built[] {
  const { stage } = t.input, grown = t.input.lots !== undefined, often = grown ? (stage >= 7 ? 0.85 : stage === 6 ? 0.55 : 0.3) : 0.62, out: Built[] = [], fronts: Front[] = [], tall = structures.filter((s) => ['lane_arch', 'stone_gate', 'palisade_gate', 'statue', 'market', 'keep', 'mage_tower', 'tolbooth', 'town_hall', 'great_gate', 'banner'].includes(s.kind));
  structures.forEach((s, i) => {
    const f = FOOTPRINTS[s.kind]; if (!FRONTS.has(s.kind) || f.k !== 'box') return;
    const ox = Math.sin(s.yaw), oz = Math.cos(s.yaw), plot = t.structures[i]?.plot; fronts.push({ s, x: s.x + ox * f.hz, z: s.z + oz * f.hz, ox, oz, hx: f.hx * s.s, address: t.plots.find((p) => p.id === plot)?.address ?? 'lane', dice: (hashString(`${Math.round(s.x * 10)} ${Math.round(s.z * 10)} hung`) % 1000) / 1000 });
  });
  const put = (kind: 'bunting' | 'washing' | 'ivy' | 'planter', look: number, x: number, z: number, y: number, yaw: number, s: number): void => { out.push({ kind: 'flower_bed', look: 'home_trim', seed: inPack('home_trim', kind, look), x, z, y, yaw, s }); };
  // ── From one front to the one across the street ──
  if (stage >= 5) {
    const lines: { x: number; z: number }[] = [];
    for (const a of [...fronts].sort((p, q) => p.dice - q.dice)) {
      const proud = a.address === 'market' || a.address === 'main', kind = proud ? 'bunting' : 'washing'; if (LOW.has(a.s.kind) || a.dice > (proud ? often : stage >= 6 ? 0.5 : 0.3)) continue;
      let best: Front | null = null, least = Infinity;
      for (const b of fronts) {
        if (b === a || LOW.has(b.s.kind) || a.ox * b.ox + a.oz * b.oz > -0.6) continue;
        const dx = b.x - a.x, dz = b.z - a.z, over = dx * a.ox + dz * a.oz, along = Math.abs(dx * a.oz - dz * a.ox); if (over < 3.4 || over > 13 || along > 9) continue;
        // Flags go slantwise and on to the next, washing straight across to whoever will talk to one.
        const cost = proud ? Math.abs(along - 5.5) + Math.abs(over - 6) * 0.3 : along * 2 + over * 0.4; if (cost < least) { least = cost; best = b; }
      }
      if (!best) continue;
      const mx = (a.x + best.x) / 2, mz = (a.z + best.z) / 2, k = Math.hypot(best.x - a.x, best.z - a.z) / LONG;
      if (k > 1.25 || lines.some((l) => Math.hypot(l.x - mx, l.z - mz) < APART[kind]) || tall.some((s) => Math.hypot(s.x - mx, s.z - mz) < 5.5) || fronts.some((f) => f !== a && f !== best && Math.hypot(f.s.x - mx, f.s.z - mz) < 4)) continue;
      lines.push({ x: mx, z: mz }); const ground = Math.max(contHeight(mx, mz), (contHeight(a.x, a.z) + contHeight(best.x, best.z)) / 2);
      put(kind, Math.floor(a.dice * 100), mx, mz, ground + UP[kind] - TIED[kind] * k, Math.atan2(-(best.z - a.z), best.x - a.x), k);
    }
  }
  // ── On the front itself ──
  for (const f of fronts) {
    if (homeOf(f.s) || f.s.kind === 'guildhall') continue;
    const right = f.s.seed % 2 ? 1 : -1, at = (u: number, v: number): [number, number] => [f.x + u * f.oz + v * f.ox, f.z - u * f.ox + v * f.oz], green = (f.dice * 7.3) % 1, tub = (f.dice * 13.7) % 1;
    if (green < 0.26 && !BARREN.has(style)) { const [x, z] = at(-right * (f.hx - 0.5), 0.04); put('ivy', Math.floor(green * 50), x, z, contHeight(x, z) - 0.05, f.s.yaw, LOW.has(f.s.kind) ? 0.62 : 0.86); }
    // Not where a board is let down into the street, nor on somebody's steps.
    if (tub < (f.address === 'lane' ? 0.2 : 0.42) && f.s.kind === 'gable_house' && f.s.seed % 8 !== 5) { const [x, z] = at(right * 0.42, 0.42); put('planter', Math.floor(tub * 90), x, z, contHeight(x, z) + liftAt(x, z), f.s.yaw, 0.88); }
  }
  return out;
}
