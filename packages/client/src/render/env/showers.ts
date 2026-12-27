import * as THREE from 'three';
import { FOOTPRINTS, weatherAt, type Structure, type WeatherKind, type WeatherPlace } from '@frontier/shared';
import type { Room } from '@frontier/shared';
import { wallNow } from '../../wallClock.ts';
import { PAINTED, surfaceUniforms } from '../materials/index.ts';
import { roofUniforms } from '../materials/contact.ts';

/**
 * The weather over the player's head right now. What falls where and when is worked out from the clock (shared/weather.ts); here it
 * comes and goes over a few seconds when somebody crosses a border, steps under a roof or asks for rain himself. The light, the air,
 * the ground and the sound all read the same numbers.
 */
export type WeatherWish = 'auto' | 'rain' | 'clear';
export const over = { kind: 'shower' as WeatherKind, /** 0..1: how far the sky has closed, how hard it falls, how wet the ground is. */ sky: 0, fall: 0, wet: 0, /** Under a roof one hears it more than one sees it. */ indoors: false };
let wish: WeatherWish = 'auto', decreed: 'rain' | 'clear' | null = null, allowed: () => boolean = () => true, spared: () => boolean = () => false, fresh = true, dry = 0, held: readonly [number, number, number] | null = null;
export const weatherWish = (): WeatherWish => wish;
/** `/weather`, for this visit. */
export function wishWeather(v: WeatherWish): void { wish = v; }
/** Over everybody, until the server says otherwise. Whoever has wished for something himself keeps that. */
export function decreeWeather(v: 'rain' | 'clear' | null): void { decreed = v; }
/** The switch in the settings, asked every frame. */
export function allowWeather(yes: () => boolean): void { allowed = yes; }
/** Briarvale is met in good light: while this says yes, no shower comes over it by itself. Only over his own head; whoever stands beside him sees what the clock says. */
export function spareWeather(yes: () => boolean): void { spared = yes; }
/** For pictures: exactly this much of it, at once; null: whatever the clock says. */
export function holdWeather(v: readonly [sky: number, fall: number, wet: number] | null): void { held = v; fresh = true; }

const towards = (a: number, b: number, step: number): number => (a < b ? Math.min(b, a + step) : Math.max(b, a - step));
/** Call every frame, before the light. `inside`: he stands under a roof. */
export function weatherOver(dt: number, place: WeatherPlace | null, inside: boolean): typeof over {
  const now = held || !place || !allowed() || (place === 'briarvale' && spared()) ? null : weatherAt(place, wallNow());
  let sky = now?.sky ?? 0, fall = now?.fall ?? 0, wet = now?.wet ?? 0;
  if (held) [sky, fall, wet] = held; else { const want = wish === 'auto' ? decreed : wish; if (allowed() && want === 'rain') sky = fall = wet = 1; else if (want === 'clear') sky = fall = wet = 0; }
  // Sand does not turn into rain in the middle of falling.
  const kind = now?.kind ?? (place ? weatherAt(place, 0).kind : null) ?? 'shower'; if (kind !== over.kind && over.fall < 0.02) over.kind = kind; else if (kind !== over.kind) fall = 0;
  if (kind === 'dust' && !held) wet = 0;
  const k = fresh ? 1e9 : dt; fresh = false;
  over.sky = towards(over.sky, sky, k / 14); over.fall = towards(over.fall, over.sky < 0.45 && sky > over.sky ? 0 : fall, k / 9); over.wet = towards(over.wet, over.kind === 'dust' ? 0 : wet > over.wet && over.fall < 0.15 ? over.wet : wet, k / (wet > over.wet ? 14 : 45));
  if (held) { over.sky = sky; over.fall = fall; over.wet = wet; }
  over.indoors = inside; dry = towards(dry, inside ? 1 : 0, held ? 1 : k / 1.2);
  // One's own floor stays dry. Seen through the door the street dries a little with it; nobody has ever looked at both.
  const under = 1 - 0.88 * dry, wetted = over.kind === 'snowfall' ? 0.25 : 1;
  surfaceUniforms.uRained.value.set(PAINTED ? over.wet * under * wetted : 0, PAINTED && over.kind !== 'snowfall' && over.kind !== 'dust' ? over.fall * under : 0);
  if (PAINTED) surfaceUniforms.uWet.value = 0.6 + 0.55 * surfaceUniforms.uRained.value.x;
  return over;
}
export function noWeather(): void { over.sky = over.fall = over.wet = 0; over.indoors = false; dry = 0; fresh = true; surfaceUniforms.uRained.value.set(0, 0); if (PAINTED) surfaceUniforms.uWet.value = 0.6; noRoof(); }

// ── What it does to the light. Nobody may see an enemy later than from 35 m: the limits are in test/showers.test.ts. ──
interface Air { haze: THREE.Color; mid: THREE.Color; high: THREE.Color; cloud: THREE.Color; under: THREE.Color; sun: THREE.Color; cover: number; /** One over metres. */ sight: number }
const c = (haze: string, mid: string, high: string, cloud: string, under: string, sun: string, cover: number, sight: number): Air => ({ haze: new THREE.Color(haze), mid: new THREE.Color(mid), high: new THREE.Color(high), cloud: new THREE.Color(cloud), under: new THREE.Color(under), sun: new THREE.Color(sun), cover, sight: 1 / sight });
export const HEAVY: Readonly<Record<WeatherKind, Air & { sunI: number; hemiI: number }>> = {
  shower: { ...c('#9db0ba', '#879dab', '#64798b', '#c2cbd0', '#77848f', '#e6ebee', 0.92, 1100), sunI: 0.50, hemiI: 0.96 },
  drizzle: { ...c('#a9b2a2', '#97a49a', '#72858a', '#c8ccc0', '#838c84', '#e8ead8', 0.9, 900), sunI: 0.62, hemiI: 0.97 },
  dust: { ...c('#dcb884', '#d2b88e', '#a89a80', '#f0dcb8', '#b49a78', '#ffd9a0', 0.3, 460), sunI: 0.76, hemiI: 1 },
  snowfall: { ...c('#c4d0dc', '#aebfce', '#8399ae', '#e2e8ee', '#97a5b4', '#eef2f8', 0.92, 620), sunI: 0.62, hemiI: 1 },
};

// ── The roof over one's own head keeps the rain out of the room, whatever stands open. ──
export { roofUniforms };
export function noRoof(): void { roofUniforms.uRoof.value.set(0, 0, 0, 0); }
export function underRoof(s: Structure, room: Room, y: number, up = 1): void {
  const box = FOOTPRINTS[s.kind].k === 'box', wide = s.s, deep = box ? 1 : s.s; let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const [a, b, p, q] of room.floor) { x0 = Math.min(x0, a); x1 = Math.max(x1, b); z0 = Math.min(z0, p); z1 = Math.max(z1, q); }
  const cx = ((x0 + x1) / 2) * wide, cz = ((z0 + z1) / 2) * deep, co = Math.cos(s.yaw), si = Math.sin(s.yaw);
  roofUniforms.uRoof.value.set(s.x + cx * co + cz * si, s.z - cx * si + cz * co, ((x1 - x0) / 2) * wide + 0.35, ((z1 - z0) / 2) * deep + 0.35);
  roofUniforms.uRoofAt.value.set(co, si, y - 1, y + room.top * up + 3);
}

/** A gate so deep that one stands in it: gatehouses, archways, the toll house. What is shallower keeps nobody dry; and a tree, which comes along with the houses of a town that grows, has no footprint at all. */
const DEEP_M = 1.3, OPEN_ABOVE: ReadonlySet<string> = new Set(['thorn_arch', 'shear_legs']);
export const passageOf = (s: Structure): { hx: number; hz: number; h: number } | null => { const f = (FOOTPRINTS as Readonly<Partial<typeof FOOTPRINTS>>)[s.kind]; return !f ? null : f.k === 'gate' && f.hz * s.s >= DEEP_M && !OPEN_ABOVE.has(s.kind) ? { hx: f.open * s.s, hz: f.hz * s.s, h: f.h * s.s } : s.kind === 'hay_cover' && f.k === 'box' ? { hx: f.hx * s.s, hz: f.hz * s.s, h: f.h * s.s } : null; };
/** Is he in one of these? Then its roof is over him. Not for whoever is in a house already. `y`: the ground there. */
export function underGate(list: readonly Structure[], x: number, z: number, y: number): boolean {
  for (const s of list) {
    const p = passageOf(s); if (!p) continue;
    const c = Math.cos(s.yaw), n = Math.sin(s.yaw), dx = x - s.x, dz = z - s.z; if (Math.abs(dx * c - dz * n) > p.hx + 0.3 || Math.abs(dx * n + dz * c) > p.hz + 0.2) continue;
    roofUniforms.uRoof.value.set(s.x, s.z, p.hx + 0.2, p.hz + 0.2); roofUniforms.uRoofAt.value.set(c, n, y - 1, y + p.h * 0.8); return true;
  }
  return false;
}
