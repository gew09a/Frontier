import * as THREE from 'three';
import { FOOTPRINTS, weatherAt, type Structure, type WeatherKind, type WeatherPlace } from '@frontier/shared';
import type { Room } from '@frontier/shared';
import { wallNow } from '../../wallClock.ts';
import { PAINTED, surfaceUniforms } from '../materials/index.ts';

/**
 * The weather over the player's head right now. What falls where and when is worked out from the clock (shared/weather.ts); here it
 * comes and goes over a few seconds when somebody crosses a border, steps under a roof or asks for rain himself. The light, the air,
 * the ground and the sound all read the same numbers.
 */
export type WeatherWish = 'auto' | 'rain' | 'clear';
export const over = { kind: 'shower' as WeatherKind, /** 0..1: how far the sky has closed, how hard it falls, how wet the ground is. */ sky: 0, fall: 0, wet: 0, /** Under a roof one hears it more than one sees it. */ indoors: false };
let wish: WeatherWish = 'auto', allowed: () => boolean = () => true, fresh = true, held: readonly [number, number, number] | null = null;
export const weatherWish = (): WeatherWish => wish;
/** `/weather`, for this visit. */
export function wishWeather(v: WeatherWish): void { wish = v; }
/** The switch in the settings, asked every frame. */
export function allowWeather(yes: () => boolean): void { allowed = yes; }
/** For pictures: exactly this much of it, at once; null: whatever the clock says. */
export function holdWeather(v: readonly [sky: number, fall: number, wet: number] | null): void { held = v; fresh = true; }

const towards = (a: number, b: number, step: number): number => (a < b ? Math.min(b, a + step) : Math.max(b, a - step));
/** Call every frame, before the light. `inside`: he stands under a roof. */
export function weatherOver(dt: number, place: WeatherPlace | null, inside: boolean): typeof over {
  const now = held || !place || !allowed() ? null : weatherAt(place, wallNow());
  let sky = now?.sky ?? 0, fall = now?.fall ?? 0, wet = now?.wet ?? 0;
  if (held) [sky, fall, wet] = held; else if (allowed() && wish === 'rain') sky = fall = wet = 1; else if (wish === 'clear') sky = fall = wet = 0;
  // Sand does not turn into rain in the middle of falling.
  const kind = now?.kind ?? (place ? weatherAt(place, 0).kind : null) ?? 'shower'; if (kind !== over.kind && over.fall < 0.02) over.kind = kind; else if (kind !== over.kind) fall = 0;
  if (kind === 'dust' && !held) wet = 0;
  const k = fresh ? 1e9 : dt; fresh = false;
  over.sky = towards(over.sky, sky, k / 14); over.fall = towards(over.fall, over.sky < 0.45 && sky > over.sky ? 0 : fall, k / 9); over.wet = towards(over.wet, over.kind === 'dust' ? 0 : wet, k / (wet > over.wet ? 14 : 45));
  if (held) { over.sky = sky; over.fall = fall; over.wet = wet; }
  over.indoors = inside;
  // One's own floor stays dry. Seen through the door the street dries a little with it; nobody has ever looked at both.
  const under = inside ? 0.12 : 1, wetted = over.kind === 'snowfall' ? 0.25 : 1;
  surfaceUniforms.uRained.value.set(PAINTED ? over.wet * under * wetted : 0, PAINTED && over.kind !== 'snowfall' && over.kind !== 'dust' ? over.fall * under : 0);
  if (PAINTED) surfaceUniforms.uWet.value = 0.6 + 0.55 * surfaceUniforms.uRained.value.x;
  return over;
}
export function noWeather(): void { over.sky = over.fall = over.wet = 0; over.indoors = false; fresh = true; surfaceUniforms.uRained.value.set(0, 0); if (PAINTED) surfaceUniforms.uWet.value = 0.6; noRoof(); }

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
export const roofUniforms = { /** Middle, half width and half depth; nothing: no roof. */ uRoof: { value: new THREE.Vector4() }, /** Cosine and sine of its turn; between which heights it is dry. */ uRoofAt: { value: new THREE.Vector4(1, 0, 0, 0) } };
export function noRoof(): void { roofUniforms.uRoof.value.set(0, 0, 0, 0); }
export function underRoof(s: Structure, room: Room, y: number, up = 1): void {
  const box = FOOTPRINTS[s.kind].k === 'box', wide = s.s, deep = box ? 1 : s.s; let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const [a, b, p, q] of room.floor) { x0 = Math.min(x0, a); x1 = Math.max(x1, b); z0 = Math.min(z0, p); z1 = Math.max(z1, q); }
  const cx = ((x0 + x1) / 2) * wide, cz = ((z0 + z1) / 2) * deep, co = Math.cos(s.yaw), si = Math.sin(s.yaw);
  roofUniforms.uRoof.value.set(s.x + cx * co + cz * si, s.z - cx * si + cz * co, ((x1 - x0) / 2) * wide + 0.35, ((z1 - z0) / 2) * deep + 0.35);
  roofUniforms.uRoofAt.value.set(co, si, y - 1, y + room.top * up + 3);
}
