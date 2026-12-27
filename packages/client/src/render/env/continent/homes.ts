import type * as THREE from 'three';
import { CELL_M, homeOf, onFloor, type Home } from '@frontier/shared';
import type { Closed } from '../../../contracts.ts';
import { closedHome } from '../closed.ts';
import { createFader } from '../kit/fade.ts';
import { ASIDE, KIT, OPENED, inPack, structureScale, type KitId } from '../kit/structures.ts';
import { signByKind } from '../kit/signs.ts';
import { footingOf, styledId } from '../kit/city/index.ts';
import { structureFeed, type Built } from './feed.ts';
import { noRoof, over, passageOf, underGate, underRoof } from '../showers.ts';
import { hangingsOf } from './festoon.ts';
import type { Models, Thing } from './models.ts';

/**
 * Houses in the towns of the continent, from inside. From afar a house is its shell with the door open; within a street's
 * length there is a room in it; and whoever goes in has the shell dissolve round him, as in Briarvale (vale/index.ts).
 */
/** A room is there from this near on, and seen from a little nearer still. */
const FURNISH_M = 46, CLEAR_M = 74, ROOM_M = 30, ROOM_LOD = 15;
/** The boards lie this much over the origin of every room. */
const BOARDS = 0.06;
/** More than this of daylight between sill and street, and there are steps. */
const STEP_UP = 0.22;

/** Nothing climbs a wall where it is this hot, this cold, or on fire. */
const BARREN: ReadonlySet<string> = new Set(['desert', 'ash', 'ice', 'north', 'drake']);

interface Kept { h: Home; shell: Thing; look: number; more: Thing[]; inner: Thing | null; hidden: boolean; closed?: Closed }
export interface HomesView {
  /** The open shell and what it stands on, or null for a house that stays shut. */
  put(b: Built, lod: number, hide: number): Thing | null;
  /** The house is gone from view: so is everything that belonged to it. */
  drop(t: Thing): void;
  update(dt: number, focus: THREE.Vector3, camera: THREE.Vector3 | null): void;
  /** Is he in one of them? */
  readonly inside: boolean;
  /** For the camera: the room one is in. */
  readonly closed: Closed | null;
  dispose(): void;
}

/** What is drawn for this house, if one can go in. */
export const shellOf = (b: Built): KitId | null => (b.home ? b.look ?? OPENED[b.kind]?.[0] ?? null : homeOf(b) && !b.look ? OPENED[b.kind]?.[0] ?? null : null);

export function createHomes(models: Models, changed: () => void): HomesView {
  const kept = new Map<Thing, Kept>(), scale = { x: 1, y: 1, z: 1 }, fader = createFader(changed);
  /** Gatehouses round about, asked for again now and then: towns grow. */
  let gates: Built[] = [], gx = Infinity, gz = Infinity, asked = 0, gated = false;
  let home: Kept | null = null, askedX = Infinity, askedZ = Infinity;
  const furnish = (k: Kept): void => {
    const { s, y } = k.h, own = OPENED[s.kind]?.[1], /* Here one weaves and planes in them, and in Briarvale one does not. */ room = own === 'storehouse_room' ? 'storehouse_work' : own; if (!room || k.inner) return;
    structureScale(s, scale);
    k.inner = models.add('home_rooms', inPack('home_rooms', room, k.look), s.x - Math.cos(s.yaw) * ASIDE * scale.x, y - BOARDS, s.z + Math.sin(s.yaw) * ASIDE * scale.x, s.yaw, scale.x, scale.y, scale.z, ROOM_LOD, ROOM_M);
    if (k.hidden) k.inner.hide = -1;
  };
  const clear = (k: Kept): void => { if (k.inner) { models.remove(k.inner); k.inner = null; } };
  const self: HomesView = {
    put(b, lod, hide) {
      const h = b.home ?? homeOf(b), kind = shellOf(b); if (!h || !kind) return null;
      structureScale(b, scale);
      const look = b.seed % KIT[kind].variants, c = Math.cos(b.yaw), n = Math.sin(b.yaw), [ox, oz] = h.room.core ?? [0, 0], y = h.y - BOARDS, more: Thing[] = [], foot = footingOf(b.kind);
      const shell = models.add(kind, look, b.x + ox * scale.x * c + oz * n, y, b.z - ox * scale.x * n + oz * c, b.yaw, scale.x, scale.y, scale.z, lod, hide);
      if (foot >= 0 && h.low < y - 0.3) more.push(models.add(styledId('footing', b.style ?? 'vale') as KitId, foot, b.x, y - 0.02, b.z, b.yaw, scale.x, 1, 1, lod, hide));
      if (h.drop > STEP_UP) { const u = h.room.door[0] * scale.x, v = h.front + 0.2; more.push(models.add(styledId('steps', b.style ?? 'vale') as KitId, 0, b.x + u * c + v * n, y + BOARDS, b.z - u * n + v * c, b.yaw, 1, 1, 1, 60, 260)); }
      const sign = signByKind(b); if (sign) { const [sx, sz, which, size] = sign, u = sx * scale.x; more.push(models.add('home_trim', inPack('home_trim', 'shop_sign', which), b.x + u * c + sz * n, y, b.z - u * n + sz * c, b.yaw, size, size, size, 40, 130)); }
      if (!b.home || b.style) for (const g of hangingsOf(h)) if (g.kind !== 'ivy' || !BARREN.has(b.style ?? '')) more.push(models.add('home_trim', inPack('home_trim', g.kind, g.look), g.x, g.y, g.z, g.yaw, g.s, g.s, g.s, g.kind === 'ivy' ? 24 : 40, 150));
      kept.set(shell, { h, shell, look, more, inner: null, hidden: false }); askedX = Infinity;
      return shell;
    },
    drop(t) {
      const k = kept.get(t); if (!k) return;
      if (home === k) { home = null; noRoof(); fader.done(); }
      clear(k); for (const m of k.more) models.remove(m); kept.delete(t);
    },
    update(dt, { x, y, z }, camera) {
      if (Math.abs(x - askedX) + Math.abs(z - askedZ) > 5) {
        askedX = x; askedZ = z;
        for (const k of kept.values()) { const d = Math.hypot(k.h.s.x - x, k.h.s.z - z); if (d < FURNISH_M) furnish(k); else if (d > CLEAR_M) clear(k); }
      }
      if (home && !onFloor(home.h.s, home.h.room, x, z, 0.25)) { fader.back(home.shell); home = null; noRoof(); }
      if (camera || !home) for (const k of kept.values()) {
        const { s, room } = k.h, dx = s.x - x, dz = s.z - z; if (dx * dx + dz * dz > 900) continue;
        if (!home && k.inner?.mesh && Math.abs(dx) < 8 && Math.abs(dz) < 8 && onFloor(s, room, x, z, -0.35)) { home = k; underRoof(s, room, k.h.y); fader.away(k.shell); }
        // Opened up because it stands before the camera, a house shows nobody its wallpaper.
        let between = false; if (camera && k !== home) for (let i = 1; i <= 8 && !between; i++) { const t = i / 8; between = onFloor(s, room, x + (camera.x - x) * t, z + (camera.z - z) * t, 0.5); }
        if (between !== k.hidden) { k.hidden = between; if (k.inner) { k.inner.hide = between ? -1 : ROOM_M; changed(); } }
      }
      fader.update(dt);
      if (over.fall > 0.02) {
        if ((asked -= dt) < 0 || Math.abs(x - gx) + Math.abs(z - gz) > 30) {
          asked = 6; gx = x; gz = z; gates = []; const i = Math.floor(x / CELL_M), j = Math.floor(z / CELL_M);
          for (const s of structureFeed.all()) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const q of s.structures(i + a, j + b, true)) if (passageOf(q)) gates.push(q);
        }
        const was = gated; gated = home === null && gates.length > 0 && underGate(gates, x, z, y); if (was && !gated && !home) noRoof();
      } else if (gated) { gated = false; if (!home) noRoof(); }
    },
    get inside() { return home !== null || gated; },
    get closed() { return home === null ? null : (home.closed ??= closedHome(home.h.s, home.h.room, home.h.y)); },
    dispose() { fader.done(); for (const t of [...kept.keys()]) self.drop(t); },
  };
  return self;
}
