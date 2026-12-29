import { AREAS, AT_HOME, PEOPLE, dayShare, kindOfBody, nightAt, partOfDay, ENEMIES, type Doing, type EnemyId } from '@frontier/shared';
import type { ClientEntity, GameContext } from '../contracts.ts';
import { wallNow } from '../wallClock.ts';
import type { SoundName } from './bank.ts';
import type { Mixer, Playing } from './mixer.ts';
import { barkOf } from './table.ts';
import { workHere } from './abbeyValley.ts';
import { workThere } from './frontline/work.ts';

/**
 * What everybody is busy with, by ear: the smith, the axe, wolves a wood away. Whoever is in view says himself when the
 * hammer lands (`local:work`); for those behind one's back nothing is drawn, so the beat is kept here. That is the whole
 * point of it: one hears the forge first and sees it afterwards.
 */
interface Work { /** Null: whatever this body says when it is annoyed. */ sound: SoundName | null; gain: number; /** Seconds from one to the next. */ every: number }
const WORK: Readonly<Partial<Record<Doing, Work>>> = {
  hammer: { sound: 'anvil', gain: 1, every: 1.1 }, chop: { sound: 'axe', gain: 0.9, every: 1.7 }, sweep: { sound: 'broom', gain: 0.8, every: 0.9 }, drill: { sound: 'swing_light', gain: 0.7, every: 1.5 },
  dig: { sound: 'hoof_scrape', gain: 0.4, every: 2.2 }, howl: { sound: 'howl', gain: 0.6, every: 5.3 }, feed: { sound: 'tear', gain: 0.45, every: 1.9 }, fish: { sound: 'splash_leap', gain: 0.4, every: 7.2 }, squabble: { sound: null, gain: 0.4, every: 2.1 }, play: { sound: 'swing_light', gain: 0.35, every: 1.5 },
};
/** Diggers break stone, not wood. */
const STONE: SoundName = 'rock_hit';
const HEARD_M = 56, LOOKS_EVERY_S = 0.2;
/** The one who is drawn may be a little late; only then he is given up on. */
const PATIENCE_S = 0.4;

const INN = Object.values(PEOPLE).find((p) => p.inn) ?? AREAS.larkwell, SONG_M = 52;
/** How loud the inn is from here: from the late afternoon on, and at its best in the dark. */
export function songAt(zone: string | null, x: number, z: number, wallMs: number): number {
  if (zone !== 'briarvale') return 0;
  const near = Math.max(0, 1 - Math.hypot(x - INN.x, z - INN.z) / SONG_M), share = dayShare(wallMs), hour = partOfDay(share) === 'late' ? 0.45 : 0;
  return near ** 1.4 * Math.max(hour, share > 0.5 || share < 0.09 ? nightAt(share) : 0);
}

export interface DoingSounds { update(dt: number): void; dispose(): void }
export function createDoingSounds(ctx: GameContext, mix: Mixer, wall: () => number = wallNow): DoingSounds {
  const { state, bus } = ctx, due = new Map<number, { doing: Doing; at: number }>(), spot = { x: 0, y: 0, z: 0 };
  const lately = new Map<string, number>();
  let clock = 0, look = 0, song: Playing | null = null;

  const sound = (e: ClientEntity, doing: Doing): void => {
    const w = WORK[doing];
    if (!w) return;
    const enemy = e.kind === 'enemy' ? ENEMIES[e.def as EnemyId] : undefined;
    const name = doing === 'chop' && enemy && kindOfBody(enemy) === 'digger' ? STONE : w.sound ?? (enemy ? barkOf(e.def) : null);
    if (!name) return;
    spot.x = e.x; spot.y = e.y + 1; spot.z = e.z;
    const own = state.zone === 'drowned_abbey' ? workHere(doing, e.x, e.z, e.sheet ?? 0) : AT_HOME ? null : workThere(state.front, doing, e.x, e.z, clock, state.me ? Math.hypot(e.x - state.me.x, e.z - state.me.z) : 0);
    if (own === 'hush') return;
    if (own) { if (clock - (lately.get(own.name) ?? -9) < own.gap) return; lately.set(own.name, clock); mix.play(own.name, { at: spot, gain: own.gain, rate: own.rate, prio: 0 }); return; }
    mix.play(name, { at: spot, gain: w.gain, prio: 0 });
  };
  const busy = (e: ClientEntity): Doing | null => { const d = e.state === 'idle' && e.speed < 0.3 ? (e.meta.doing as Doing | undefined) ?? null : null; return d && WORK[d] ? d : null; };

  const off = bus.on('local:work', (ev) => {
    const e = state.entities.get(ev.id), d = e && busy(e);
    if (!e || !d) return;
    due.set(e.id, { doing: d, at: clock + WORK[d]!.every });
    sound(e, d);
  });
  return {
    update(dt) {
      clock += dt; look -= dt;
      const me = state.me;
      if (!me || look > 0) return;
      look = LOOKS_EVERY_S;
      for (const e of state.entities.values()) {
        const d = busy(e), was = due.get(e.id);
        if (!d || (e.x - me.x) ** 2 + (e.z - me.z) ** 2 > HEARD_M ** 2) { if (was) due.delete(e.id); continue; }
        // Whoever has only just begun gets as far as the first blow; not all of them at once.
        if (was?.doing !== d) { due.set(e.id, { doing: d, at: clock + WORK[d]!.every * (0.4 + 0.12 * (e.id % 5)) }); continue; }
        if (clock < was.at + PATIENCE_S) continue;
        was.at = clock + WORK[d]!.every - PATIENCE_S;
        sound(e, d);
      }
      for (const id of due.keys()) if (!state.entities.has(id)) due.delete(id);
      const level = songAt(state.zone, me.x, me.z, wall()) * (me.state === 'combat' ? 0.3 : 1);
      if (level < 0.02) { song?.stop(2); song = null; } else if (!song || song.done) song = mix.play('inn_song', { start: level }); else song.set(level, 1);
    },
    dispose() { off(); song?.stop(0.05); },
  };
}
