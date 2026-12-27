import { DUNGEONS, groundOf, isWet, poolLevel, trapPhase, type WireDungeon } from '@frontier/shared';
import type { GameContext } from '../contracts.ts';
import { outOfDoors } from './ambience.ts';
import type { SoundName } from './bank.ts';
import type { Mixer, Playing } from './mixer.ts';

/**
 * A dungeon by ear: what each room sounds like, doors and water when they move, the drone while a boss
 * is fighting, and warnings one hears before one looks. Which room sounds how is in its data (RoomDef.sound).
 */
export interface Hall { /** Footsteps: am I in water here? */ wades(x: number, z: number): boolean; update(dt: number): void; dispose(): void }

type Bed = 'hall_air' | 'rain_in' | 'water_in' | 'cold_wind' | 'dread';
const BEDS: readonly Bed[] = ['hall_air', 'rain_in', 'water_in', 'cold_wind', 'dread'];
interface Room { beds: Readonly<Partial<Record<Bed, number>>>; calls: readonly SoundName[] }
const ROOMS: Readonly<Record<string, Room>> = {
  // A pit: three knocks and three; the hall over the pump; what comes in from above; and above.
  mine: { beds: { hall_air: 0.9 }, calls: ['pipe_knock', 'creak', 'drip'] }, pump: { beds: { hall_air: 0.8, water_in: 0.4 }, calls: ['pipe_knock', 'pipe_knock', 'creak'] }, draught: { beds: { cold_wind: 0.7, hall_air: 0.5 }, calls: ['creak', 'whisper', 'crow'] }, summit: { beds: { cold_wind: 1.8 }, calls: ['crow', 'crow', 'creak'] },
  rain: { beds: { rain_in: 1, hall_air: 0.4 }, calls: ['drip', 'crow', 'creak'] }, drip: { beds: { hall_air: 0.8 }, calls: ['drip', 'drip', 'creak'] }, water: { beds: { water_in: 1, hall_air: 0.5, rain_in: 0.25 }, calls: ['drip', 'far_frog', 'drip'] },
  paper: { beds: { hall_air: 0.7, rain_in: 0.16 }, calls: ['whisper', 'creak', 'whisper'] }, hall: { beds: { hall_air: 1.1, rain_in: 0.4 }, calls: ['drip', 'whisper', 'far_bell', 'creak'] }, bell: { beds: { hall_air: 1.2, water_in: 0.8 }, calls: ['far_bell', 'drip'] },
  chapel: { beds: { hall_air: 0.35 }, calls: ['far_bell'] }, parlour: { beds: { hall_air: 0.3 }, calls: ['creak', 'whisper', 'whisper'] }, wood: { beds: { hall_air: 0.6 }, calls: ['creak', 'creak', 'drip'] }, resin: { beds: { hall_air: 0.8, water_in: 0.25 }, calls: ['drip', 'creak', 'drip'] }, hollow: { beds: { hall_air: 1.3 }, calls: ['whisper', 'creak'] }, crypt: { beds: { hall_air: 1.1 }, calls: ['drip', 'whisper', 'drip', 'creak'] },
};
/** Below the land there is nobody to creak or toll: water, and not much of it. Heard from so far in on. */
const CAVE: Room = { beds: { hall_air: 0.9 }, calls: ['drip', 'drip', 'drip', 'whisper'] }, CAVE_FROM_M = 9;
const CALL_S = [5, 15] as const, TRAP_M = 22;

export function createHall(ctx: GameContext, mix: Mixer, random: () => number = Math.random): Hall {
  const { state, bus } = ctx, level: Record<Bed, number> = { hall_air: 0, rain_in: 0, water_in: 0, cold_wind: 0, dread: 0 }, playing: Partial<Record<Bed, Playing | null>> = {}, spot = { x: 0, y: 0, z: 0 }, hissed = new Map<string, number>(), alarmed = new Set<number>();
  let wait = 4;
  const at = (x: number, z: number, up = 1.5): typeof spot => { spot.x = x; spot.y = ctx.groundHeight(x, z) + up; spot.z = z; return spot; };

  const changed = (d: WireDungeon, was: WireDungeon | null): void => {
    // Coming in, everything is as it is; only what moves while one is there makes a noise.
    if (!was || was.id !== d.id) return;
    const def = DUNGEONS[d.id];
    for (const g of def.gates) { if (g.kind === 'deep' || d.open.includes(g.id) === was.open.includes(g.id)) continue; mix.play(g.kind === 'portcullis' || g.kind === 'bars' ? 'gate_iron' : 'gate_stone', { at: at(g.x, g.z), prio: 4 }); }
    for (const p of def.pools) { const a = d.pools[p.id], b = was.pools[p.id]; if (a && b && a.end !== b.end && isWet(p) && Math.abs(a.to - a.from) > 0.5) mix.play('water_rush', { at: at(p.shapes[0]![0]![0], p.shapes[0]![0]![1]), gain: 1.1, prio: 4 }); }
    // Three bells for a journey. In the middle of a fight he rings them himself.
    for (const l of def.lifts ?? []) { const a = d.lifts?.[l.id], b = was.lifts?.[l.id]; if (!a || !b || a.start === b.start || Math.abs(a.to - a.from) < 0.5) continue; const [x, z] = l.shape[0]!, far = a.end - a.start > 5000; mix.play('winding', { at: at(x, z, 2), gain: far ? 1 : 0.6, prio: 4 }); if (far) mix.play('bell_three', { at: at(x, z, 3), prio: 5 }); }
    for (const id of d.used) if (!was.used.includes(id)) { const f = def.fixtures.find((q) => q.id === id); if (f && (f.kind === 'lever' || f.kind === 'wheel')) mix.play('lever_throw', { at: at(f.x, f.z), prio: 3 }); if (f?.kind === 'chest') mix.play('crate', { at: at(f.x, f.z), prio: 3 }); }
    for (const b of def.bosses) { const now = d.bosses[b.id], before = was.bosses[b.id]; if (now === before) continue; if (now === 'fight') mix.play('toll', { at: at(b.x, b.z, 4), gain: 0.8, prio: 5 }); else if (now === 'down') mix.play(b.last ? 'bell_rest' : 'far_bell', { prio: 5, gain: b.last ? 1 : 1.3 }); }
  };

  const offs = [
    bus.on('local:dungeon', ({ was }) => { if (state.dungeon) changed(state.dungeon, was); }),
    bus.on('haz', (ev) => {
      const h = state.dungeon ? DUNGEONS[state.dungeon.id].hazards.find((q) => q.id === ev.hazard) : undefined, now = state.serverNow();
      if (!h) return;
      const delay = Math.max(0, (ev.start - now) / 1000);
      // The toll is struck when it sets off; everything else is heard coming.
      // The note is there before the air goes bad: that is what one goes by.
      if (h.look === 'air') { mix.play('canary_note', { at: at(ev.x, ev.z, 3), prio: 5 }); mix.play('canary_note', { at: at((ev.x + ev.x2) / 2, (ev.z + ev.z2) / 2, 3), delay: delay + 1.6, gain: 0.8, prio: 5 }); return; }
      if (h.look === 'gale' || h.look === 'roof') { mix.play(h.look === 'gale' ? 'gale_wall' : 'roof_fall', { at: at(ev.x, ev.z, 2), delay: Math.max(0, delay - (h.look === 'gale' ? 0.8 : 0.2)), prio: 5 }); return; }
      if (h.look === 'toll') mix.play('toll', { at: at(ev.x, ev.z, 3), delay, prio: 5 }); else mix.play(h.look === 'barrel' || h.look === 'tub' ? 'barrel_roll' : h.look === 'pages' ? 'arrow_air' : h.look === 'spout' || h.look === 'beam' ? 'jet_hiss' : h.look === 'draught' ? 'howl' : 'mudwave', { at: at(ev.x, ev.z), delay, gain: h.look === 'tide' ? 0.5 : 0.8, prio: 3 });
    }),
    bus.on('local:zone', () => { hissed.clear(); alarmed.clear(); wait = 4; }),
  ];

  const traps = (d: WireDungeon, x: number, z: number): void => {
    const now = state.serverNow();
    for (const t of DUNGEONS[d.id].traps) {
      if (Math.abs(t.x - x) + Math.abs(t.z - z) > TRAP_M || (t.until?.startsWith('use:') && d.used.includes(t.until.slice(4)))) continue;
      const since = now - d.startedAt, round = Math.floor((since - t.offsetMs) / t.everyMs);
      if (hissed.get(t.id) === round || !trapPhase(t, since).on) continue;
      hissed.set(t.id, round);
      mix.play('jet_hiss', { at: at(t.x, t.z), prio: 2 });
    }
  };

  return {
    wades(x, z) {
      const d = state.dungeon;
      if (!d) return false;
      const y = ctx.groundHeight(x, z);
      for (const p of DUNGEONS[d.id].pools) { const w = d.pools[p.id]; if (w && isWet(p) && poolLevel(w, state.serverNow()) > y + 0.08 && p.shapes.some((s) => { const xs = s.map((q) => q[0]), zs = s.map((q) => q[1]); return x >= Math.min(...xs) && x <= Math.max(...xs) && z >= Math.min(...zs) && z <= Math.max(...zs); })) return true; }
      return false;
    },
    update(dt) {
      const d = state.dungeon, me = state.me;
      const room = d && me ? ROOMS[groundOf(d.id).roomAt(me.x, me.z)?.sound ?? 'drip'] ?? ROOMS.drip! : me?.sheet && outOfDoors(me.x, me.z) > CAVE_FROM_M ? CAVE : null, fight = d !== null && Object.values(d.bosses).includes('fight');
      for (const n of BEDS) {
        const want = !room ? 0 : n === 'dread' ? (fight ? 1 : 0) : (room.beds[n] ?? 0) * (fight ? 0.6 : 1);
        level[n] += (want - level[n]) * Math.min(1, dt * (n === 'dread' && fight ? 1.6 : 0.8));
        const v = playing[n];
        if (level[n] < 0.02) { if (v) { v.stop(1.2); playing[n] = null; } continue; }
        if (!v || v.done) playing[n] = mix.play(n, { start: level[n] }); else v.set(level[n], 1);
      }
      if (!me || !room) return;
      if (d) traps(d, me.x, me.z);
      if (d) for (const p of DUNGEONS[d.id].pools) { const w = d.pools[p.id]; if (w?.alarm && !alarmed.has(w.alarm[1])) { alarmed.add(w.alarm[1]); mix.play(p.look === 'flour' ? 'flame_breath' : p.look === 'dust' ? 'mudwave' : 'water_rush', { gain: 0.9, prio: 5 }); } }
      wait -= fight ? 0 : dt;
      if (wait > 0) return;
      wait = CALL_S[0] + (CALL_S[1] - CALL_S[0]) * random();
      const a = random() * Math.PI * 2, far = 7 + 14 * random();
      mix.play(room.calls[Math.floor(random() * room.calls.length)]!, { at: at(me.x + Math.sin(a) * far, me.z + Math.cos(a) * far, 3), prio: 1, gain: 0.5 + 0.4 * random() });
    },
    dispose() { for (const off of offs) off(); for (const n of BEDS) playing[n]?.stop(0.05); },
  };
}
