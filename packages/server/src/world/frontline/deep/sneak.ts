import { CELL_M, ON_FOOT, cellGround, dayShare, nightAt, theLand, wornIn } from '@frontier/shared';
import { DEEP, SNEAK_AURA, bushesIn, coverAt, coverStep, deepOn, forgets, seenStep, type Bush } from '@frontier/shared/frontline';
import { CROUCHED, type Crouch, type Noise } from '../../../sim/ai/unseen.ts';
import { applyAura, removeAuras } from '../../../sim/combat/auras.ts';
import { snapshotAttacker } from '../../../sim/combat/rules.ts';
import type { PlayerEntity } from '../../../sim/entities.ts';
import type { Zone } from '../../../sim/zone.ts';
import { wallClock } from '../../vale/night.ts';
import { warIn } from '../war/state.ts';
import { trodden } from './front.ts';
import type { Deep } from './state.ts';

/**
 * Who goes crouched, and what hides him (shared frontline/deep/sneak.ts and hide.ts). Everywhere under this sky, on either side of the line. The eyes of theirs ask
 * sim/ai/unseen.ts; here is the key, what ends it, where one is, and the small sign on the page.
 */
const EVERY = 4, MOVED_M = 0.6, AGAIN_MS = 1200;
export interface Low { /** Himself: he may go elsewhere, down into a hall, and is not to go crouched there for ever. */ readonly p: PlayerEntity; readonly c: Crouch; x: number; z: number; at: number; told: string }
const refuse = (p: PlayerEntity, text: string): void => { p.outbox.push({ t: 'notice', text, kind: 'error' }); };

/** The key. */
export function crouch(zone: Zone, d: Deep, p: PlayerEntity, on: boolean): void {
  if (!deepOn() || p.state === 'dead') return; if (!on) { rise(zone, d, p); return; } if (d.low.has(p.id)) return;
  if (p.self.combat) return refuse(p, 'You can\'t do that in combat.'); if (p.mount !== null) return refuse(p, 'Dismount first.'); if (p.move.mode !== ON_FOOT || p.aboard) return;
  const c: Crouch = { cover: 0, dark: 0, moves: false, seen: 0, sightAt: -Infinity, watchedAt: -Infinity, noises: d.noises }; applyAura(zone, p, SNEAK_AURA, snapshotAttacker(p), zone.now);
  const l: Low = { p, c, x: Infinity, z: Infinity, at: -Infinity, told: '' }; d.low.set(p.id, l); CROUCHED.set(p, c); place(zone, p, l);
}
/** Up again. */
function rise(zone: Zone, d: Deep, p: PlayerEntity): void {
  const l = d.low.get(p.id); if (!l) return; d.low.delete(p.id); CROUCHED.delete(p); removeAuras(zone, p, (a) => a.def.id === SNEAK_AURA);
  if (l.told) p.outbox.push({ t: 'sneak', seen: null, cover: 0 });
}
export function allRise(zone: Zone, d: Deep): void { for (const l of [...d.low.values()]) rise(zone, d, l.p); d.noises.clear(); }

/** Nobody does these things on his knees: fight, jump, run at somebody, ride, swim. Attacking takes the aura off by itself (`dropsOnAttack`). */
const ends = (p: PlayerEntity): boolean => p.state === 'dead' || p.self.combat || p.mount !== null || p.aboard || p.move.mode !== ON_FOOT || p.move.dashT > 0 || (!p.move.grounded && p.move.vy > 1) || !p.activeAuras.some((a) => a.def.id === SNEAK_AURA);

// ── What hides him ──
/** Bushes by cell, the ones asked for last. A cell takes some milliseconds, so one in a step; until then it has none. */
const bushes = new Map<number, readonly Bush[]>(), KEPT = 600, NONE: readonly Bush[] = []; let laidAt = -1;
const trees = (cx: number, cz: number): ReturnType<typeof cellGround>['scatter'] => cellGround(cx, cz).scatter;
function bushesAt(zone: Zone, cx: number, cz: number): readonly Bush[] {
  const k = (cx + 4096) * 8192 + cz + 4096; let b = bushes.get(k); if (b) return b; if (laidAt === zone.tick) return NONE; laidAt = zone.tick;
  b = bushesIn(theLand(), cx, cz, trees); bushes.set(k, b); if (bushes.size > KEPT) for (const old of bushes.keys()) { bushes.delete(old); break; } return b;
}
/** Another land under the same world (tests). */
export const forgetBushes = (): void => { bushes.clear(); laidAt = -1; };
/** Metres to where feet have trodden everything down. */
const bareAt = (zone: Zone, x: number, z: number): number => { const f = warIn(zone); let m = f ? trodden(f, x, z) : Infinity; for (const w of wornIn(Math.floor(x / CELL_M), Math.floor(z / CELL_M))) m = Math.min(m, Math.hypot(w.x - x, w.z - z) - w.r); return m; };
export const coverHere = (zone: Zone, x: number, z: number): number => coverAt(theLand(), x, z, trees, (cx, cz) => bushesAt(zone, cx, cz), bareAt(zone, x, z), (a, b, r) => zone.land?.cleared(a, b, r) ?? false);
function place(zone: Zone, p: PlayerEntity, l: Low): void {
  l.c.moves = p.spd > 0.3; l.c.dark = nightAt(dayShare(wallClock.now()));
  if (Math.hypot(p.move.x - l.x, p.move.z - l.z) < MOVED_M && zone.now - l.at < AGAIN_MS) return; l.x = p.move.x; l.z = p.move.z; l.at = zone.now; l.c.cover = coverHere(zone, l.x, l.z);
}

/** Every tick: whoever has got up, by his own doing or not; and one in four of them is looked after. */
export function tendLow(zone: Zone, d: Deep): void {
  if (zone.tick % EVERY === 0) listen(zone, d.noises);
  for (const [id, l] of d.low) {
    const { p } = l; if (zone.players.get(id) !== p || ends(p)) { rise(zone, d, p); continue; } if ((zone.tick + id) % EVERY !== 0) continue;
    const { c } = l; place(zone, p, l); if (zone.now - c.sightAt > 300) c.seen = forgets(c.seen, EVERY * 50);
    const shown = zone.now - c.watchedAt < DEEP.sneak.signMs, seen = shown ? seenStep(c.seen) : null, cover = shown ? coverStep(c.cover) : 0, text = shown ? `${seen}/${cover}` : ''; if (text === l.told) continue;
    l.told = text; p.outbox.push({ t: 'sneak', seen, cover });
  }
}
/** Where there is fighting: whoever of theirs is near enough has heard it. */
function listen(zone: Zone, noises: Map<number, Noise>): void {
  for (const p of zone.players.values()) if (p.state !== 'dead' && p.self.combat && zone.now - p.lastCombatAt < 1000) noises.set(p.id, { x: p.move.x, z: p.move.z, until: zone.now + DEEP.sneak.earMs });
  for (const [id, n] of noises) if (n.until <= zone.now) noises.delete(id);
}
