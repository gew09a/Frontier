import { DUNGEONS, clockAt, groundOf, onSheet, phaseStart, type ClockDef, type RoomDef, type WireDungeon } from '@frontier/shared';
import type { SoundDef, SoundName } from './bank.ts';
import type { Mixer, Playing } from './mixer.ts';
import * as R from './recipes/abbey.ts';
import { keelOver } from '../render/env/dungeon/world/keel.ts';

/**
 * The Drowned Abbey by ear. What hall.ts does for every dungeon goes on in here as well; this is what is only here: a river overhead, the Fall that one
 * hears from the first step out of the rock and finds an hour later, a choir that is louder in every room nearer to the church, and the bell. At
 * the stroke everybody falls silent, not only the enemies. Whoever has fallen takes his noise with him.
 */
const bed = (make: SoundDef['make'], len: number, peak: number, loop: number): SoundDef => ({ make, len, peak, prio: 2, takes: 1, loop, bus: 'ambience', late: true });
const call = (make: SoundDef['make'], len: number, peak: number, reach: number, takes = 2): SoundDef => ({ make, len, peak, prio: 1, takes, reach, bus: 'ambience', late: true });
export const ABBEY_BANK = {
  river_over: bed(R.riverOver, 13, -24, 1.4), fall_near: bed(R.fallNear, 9, -22, 1), fall_far: bed(R.fallFar, 11, -25, 1.4), choir_near: bed(R.choirNear, R.CHANT_S, -27.5, 0.4), choir_far: bed(R.choirFar, R.CHANT_S, -27, 0.4), wet_wind: bed(R.wetWind, 12, -27, 1.5),
  murmur: bed(R.murmur, 14, -31, 1.2), press_run: bed(R.pressRun, 10, -23, 0.8),
  bell_under: { ...call(R.bellUnder, 7, -13, 60, 1), prio: 5 }, rope_run: { ...call(R.ropeRun, 3.9, -24, 60, 1), prio: 3 }, keel: call(R.keel, 7.2, -20, 34, 2), snip: call(R.snip, 0.16, -25, 22, 4), knock: call(R.knock, 1.3, -20, 26, 2), shutter: call(R.shutter, 1.2, -24, 24, 2), shop_bell: call(R.shopBell, 1.1, -30, 24, 1),
  page_stir: call(R.pageStir, 1.3, -27, 16, 3), slide_under: { ...call(R.slideUnder, 3.6, -17, 22, 1), prio: 4 },
  choir_line: { ...call(R.choirLine, R.LAST_S, -21, 60, 1), prio: 5 }, choir_whole: { ...call(R.choirWhole, R.WHOLE_S, -19, 60, 1), prio: 5 }, plate_drop: call(R.plateDrop, 0.8, -19, 34, 3), swallow: call(R.swallow, 0.75, -31, 40, 3),
  step_wood: { make: R.stepWood, len: 0.16, peak: -23, prio: 0, takes: 6, reach: 7 },
} as const satisfies Record<string, SoundDef>;

type Bed = 'river_over' | 'fall_near' | 'fall_far' | 'choir_near' | 'choir_far' | 'wet_wind' | 'murmur' | 'press_run' | 'hearth' | 'surf';
const BEDS: readonly Bed[] = ['river_over', 'fall_near', 'fall_far', 'choir_near', 'choir_far', 'wet_wind', 'murmur', 'press_run', 'hearth', 'surf'];
/** Of the beds every dungeon has, and what one hears singly, by RoomDef.sound. */
export const VALLEY_ROOMS: Readonly<Record<string, { beds: Readonly<Partial<Record<'hall_air' | 'rain_in' | 'water_in', number>>>; calls: readonly SoundName[] }>> = {
  steps: { beds: { hall_air: 0.6 }, calls: ['drip', 'drip', 'creak'] }, river: { beds: { hall_air: 0.15 }, calls: ['drip', 'creak', 'shutter'] }, heights: { beds: {}, calls: ['creak', 'drip', 'creak'] }, vines: { beds: {}, calls: ['snip', 'snip', 'creak', 'snip', 'drip'] },
  town: { beds: { water_in: 0.35 }, calls: ['knock', 'shutter', 'shop_bell', 'creak', 'shutter'] }, water: { beds: { water_in: 1, hall_air: 0.25 }, calls: ['drip', 'creak', 'drip'] }, mere: { beds: { water_in: 0.55 }, calls: ['creak', 'drip'] },
  sewing: { beds: { hall_air: 0.35, water_in: 0.2 }, calls: ['stitch', 'stitch', 'creak', 'stitch'] }, paper: { beds: { hall_air: 0.5 }, calls: ['page_stir', 'whisper', 'page_stir', 'page_stir'] },
};
const BELL = DUNGEONS.drowned_abbey.marks.bell!, NAVE = { x: -20, z: -88 }, PRESS = { x: -31, z: 103 }, TABLE = { x: 0.4, z: -44 }, MORE_CALLS = 0.55;
/** In the church itself, or with a hole in it. */
const CHURCH = new Set(['nave', 'screen', 'crossing', 'choir', 'gallery', 'door', 'reliquary']), PIT = new Set(['pit', 'undercroft']);
const DRY = { boards: 'step_wood', mud: 'step_dirt', silt: 'step_dirt', vineyard: 'step_dirt', trodden: 'step_dirt', rubble: 'step_dirt' } as const;

const share = (d: number, from: number, to: number): number => Math.max(0, Math.min(1, (to - d) / (to - from)));
export interface Around { x: number; y: number; z: number; room: RoomDef; /** Everybody stands still and listens. */ still: boolean; down: ReadonlySet<string>; /** The great wheel is turned: the Fall is a few threads. */ choked: boolean; fires: readonly { x: number; z: number }[]; out: { x: number; z: number } }
/** How loud each of them is where somebody stands. Without a sound of its own, so that a test can walk through the place. */
export function valleyBeds(a: Around, out: Record<Bed, number>): Record<Bed, number> {
  const { room } = a, open = room.roof === 'water' || room.roof === 'open', deep = room.storey === 0, church = CHURCH.has(room.id), pit = PIT.has(room.id), toFall = Math.hypot(a.x - BELL.x, a.z - BELL.z), toNave = Math.hypot(a.x - NAVE.x, a.z - NAVE.z), choir = a.down.has('precentor') ? 0 : a.still ? 0.12 : 1;
  out.river_over = open ? 1 : church ? 0.4 : deep ? 0.12 : room.sound === 'steps' ? 0.3 : 0.35;
  const near = (church || pit ? share(toFall, 8, 62) ** 1.3 : open ? 0.4 * share(toFall, 20, 60) : 0.12 * share(toFall, 10, 50)) * (a.choked ? 0.3 : 1);
  out.fall_near = near; out.fall_far = Math.max(0, (open ? 0.9 * share(toFall, 30, 215) : church ? 0.6 : deep ? 0.3 * share(toFall, 10, 120) : 0.45 * share(toFall, 20, 130)) - near) * (a.choked ? 0.4 : 1);
  out.choir_near = (church ? 0.35 + 0.65 * share(toNave, 12, 75) : 0) * choir;
  out.choir_far = (church ? 0 : open ? share(toNave, 25, 230) : deep ? 0.35 * share(toNave, 20, 120) : share(toNave, 15, 110)) * choir;
  out.wet_wind = room.sound === 'heights' ? 1.2 : room.sound === 'vines' ? 1 : open ? 0.35 : 0;
  const alive = a.still ? 0 : 1;
  out.murmur = (room.sound === 'town' ? 1 : room.sound === 'vines' ? 0.25 * share(a.z, 60, 90) : 0) * alive;
  out.press_run = (open ? 1.2 * share(Math.hypot(a.x - PRESS.x, a.z - PRESS.z), 5, 44) : 0) * (a.down.has('cellarer') ? 0 : a.still ? 0.4 : 1);
  let fire = Infinity; for (const f of a.fires) fire = Math.min(fire, Math.hypot(f.x - a.x, f.z - a.z)); out.hearth = 0.9 * share(fire, 1.5, 11) ** 1.5;
  out.surf = 0.3 * share(Math.hypot(a.x - a.out.x, a.z - a.out.z), 1, 13);
  return out;
}

/** Whoever is at work here is not at work in a smithy: shears on the terraces, a mallet at the cart, a fist on a door, lead in the court, stone on the boards. `gap`: no more than one of them in so many seconds, however many there are. */
export function workHere(doing: string, x: number, z: number, sheet: number): { name: SoundName; rate: number; gain: number; gap: number } | null {
  if (doing !== 'chop' && doing !== 'hammer') return null;
  const g = groundOf('drowned_abbey'), room = g.roomAt(onSheet(x, sheet), z), where = room?.district ?? '';
  if (where === 'vines') return doing === 'chop' ? { name: 'snip', rate: 1, gain: 0.9, gap: 0.5 } : { name: 'axe', rate: 0.86, gain: 0.55, gap: 0.8 };
  if (where === 'town' && room?.id !== 'low_street') return { name: 'knock', rate: 1, gain: 0.9, gap: 2.2 };
  if (room?.id === 'boards') return { name: 'pick', rate: 0.9, gain: 0.8, gap: 0.7 };
  return { name: 'anvil', rate: 0.62, gain: 0.5, gap: 0.8 };
}

export interface Valley { /** What a boot meets here. */ step(x: number, z: number, sheet: number): SoundName; update(dt: number, d: WireDungeon | null, me: { x: number; y: number; z: number; sheet?: number } | null, fight: boolean, now: number): void; dispose(): void }
export function createValley(mix: Mixer, random: () => number = Math.random): Valley {
  const level = Object.fromEntries(BEDS.map((b) => [b, 0])) as Record<Bed, number>, want = { ...level }, playing: Partial<Record<Bed, Playing | null>> = {}, def = DUNGEONS.drowned_abbey, clock = def.clocks![0]!, [chant, song, after] = ['chant', 'song', 'after'].map((id) => def.clocks!.find((c) => c.id === id)!) as [ClockDef, ClockDef, ClockDef], STANDS = { from: 0, stands: 0 };
  let sung = 'before', later = 'before', plate = 0, phase = '', roped = false, gull = 3, more = 6, rows = -1;
  const fires = def.props.flatMap((p) => (/hearth|brazier|stove|fire/.test(p.kind) ? [{ x: p.x, z: p.z }] : [])), door = def.fixtures.find((f) => f.kind === 'exit')!, out = { x: door.x, z: door.z }, down = new Set<string>();
  /** Everybody hears the same bar: so many seconds into the song they are. */
  const sangSo = (d: WireDungeon, now: number): number => { const w = d.clocks?.chant; if (!w) return 0; const at = clockAt(chant, w, now); return (phaseStart(chant, at.phase) + at.since) / 1000; };
  const hush = (): void => { for (const b of BEDS) { playing[b]?.stop(0.8); playing[b] = null; level[b] = 0; } phase = ''; };
  return {
    step(x, z, sheet) { const q = groundOf(def.id).tiers.find((s) => s.sheet === sheet)?.at(x, z), p = q?.paving; return (p && DRY[p as keyof typeof DRY]) || (!p && q?.room.style === 'house' ? 'step_wood' : 'step_stone'); },
    update(dt, d, me, fight, now) {
      if (!d || !me || d.id !== def.id) { if (phase) hush(); return; }
      const room = groundOf(def.id).roomAt(onSheet(me.x, me.sheet ?? 0), me.z); if (!room) return;
      const c = clockAt(clock, d.clocks?.[clock.id] ?? { from: 0, stands: 0 }, now), toBell = Math.hypot(me.x - BELL.x, me.z - BELL.z), over = d.bosses.abbot === 'down';
      down.clear(); for (const b in d.bosses) if (d.bosses[b] === 'down') down.add(b);
      // The bell: as it is, for whoever is under one roof with it; for all others through the hill.
      if (phase && phase !== c.phase && c.phase === 'still' && !over) {
        const here = share(toBell, 12, 70) * (CHURCH.has(room.id) || PIT.has(room.id) ? 1 : room.storey === 0 ? 0.6 : 0.25), free = d.used.includes('wheel_bell');
        if (here > 0.1) mix.play('toll', { gain: 0.95 * here, rate: free ? 1.06 : 1, prio: 5 });
        mix.play('bell_under', { gain: (0.55 + 0.45 * share(toBell, 40, 190)) * (free ? 0.8 : 1), rate: free ? 1.12 : 1 });
        // They put the needles down, and the finished one goes out by the small door.
        const toTable = Math.hypot(me.x - TABLE.x, me.z - TABLE.z); if (toTable < 34) mix.play('slide_under', { at: { x: TABLE.x, y: 6, z: TABLE.z + 6 }, delay: 3.4 });
      }
      if (c.phase !== 'toll') roped = false; else if (!roped && c.left < 4000 && !over) { roped = true; mix.play('rope_run', { gain: 0.25 + 0.75 * share(toBell, 15, 150) }); }
      phase = c.phase;
      // Its last line by itself, as often as it is begun; and once, perhaps, all of it. Meanwhile nobody sings anything else.
      const s = clockAt(song, d.clocks?.song ?? STANDS, now), toNave = Math.hypot(me.x - NAVE.x, me.z - NAVE.z), inNave = share(toNave, 22, 90) * (CHURCH.has(room.id) ? 1 : 0.35);
      if (s.phase !== sung) { sung = s.phase; if (inNave > 0.05 && s.since < 1500) { if (sung === 'verse') mix.play('choir_line', { gain: inNave, from: s.since / 1000 }); else if (sung === 'whole') mix.play('choir_whole', { gain: inNave, from: s.since / 1000 }); } }
      // And what comes when the bell is not rung any more, but struck.
      const e = clockAt(after, d.clocks?.after ?? STANDS, now), hour = later; later = e.phase; const evening = later === 'evening' ? 1 : later === 'part' ? e.since / (e.since + e.left) : 0, open = room.roof === 'water' || room.roof === 'open';
      if (hour === 'before' && later === 'stroke' && e.since < 3000) { mix.play('toll', { gain: 0.95 * share(toBell, 12, 70) * (room.storey === 0 ? 1 : 0.4), rate: 1.12, prio: 5 }); mix.play('bell_under', { gain: 0.7 + 0.3 * share(toBell, 40, 190), rate: 1.19 }); }
      if (later === 'hail' && open) { plate -= dt; if (plate < 0) { plate = 0.12 + 0.5 * random() * random(); const a = random() * Math.PI * 2, far = 6 + 34 * random(); mix.play('plate_drop', { at: { x: me.x + Math.sin(a) * far, y: me.y - 3, z: me.z + Math.cos(a) * far }, rate: 0.85 + 0.4 * random() }); } }
      if (evening > 0.4 && open) { plate -= dt; if (plate < 0) { plate = 1.5 + 5 * random(); const a = random() * Math.PI * 2; mix.play(random() < 0.75 ? 'swallow' : 'songbird', { at: { x: me.x + Math.sin(a) * 14, y: me.y + 9, z: me.z + Math.cos(a) * 14 }, gain: evening }); } }
      const still = c.phase === 'still' && !over;
      valleyBeds({ x: me.x, y: me.y, z: me.z, room, still: still || over, down, choked: d.open.includes('sluice'), fires, out }, want);
      if (sung !== 'before') want.choir_near = want.choir_far = 0; if (evening > 0) { want.river_over *= 1 - evening; want.fall_near *= 1 - evening; want.fall_far *= 1 - evening; want.wet_wind *= 1 - 0.7 * evening; }
      for (const b of BEDS) {
        const to = want[b] * (fight && b !== 'fall_near' && b !== 'choir_near' ? 0.55 : 1);
        level[b] += (to - level[b]) * Math.min(1, dt * (still ? 3 : 0.9));
        const v = playing[b]; if (level[b] < 0.02) { if (v && b !== 'choir_far' && b !== 'choir_near') { v.stop(1); playing[b] = null; } else v?.set(0, 1); continue; }
        // Both halves of the choir sing the same bar at the same time.
        if (b.startsWith('choir') && (!v || v.done)) { for (const o of ['choir_near', 'choir_far'] as const) { playing[o]?.stop(0.1); playing[o] = mix.play(o, { start: o === b ? level[b] : 0, prio: 3, from: sangSo(d, now) }); } continue; }
        if (!v || v.done) playing[b] = mix.play(b, { start: level[b] }); else v.set(level[b], 1);
      }
      // Somebody rows across, up there. One sees his keel and hears his oars.
      const k = later === 'part' || later === 'evening' ? null : keelOver(now); if (k && k.round !== rows && k.t > 0.12) { rows = k.round; if (room.roof === 'water' && k.t < 0.5 && !fight) mix.play('keel', { at: { x: k.x, y: me.y + 9, z: k.z }, gain: 1.2 }); }
      if (still || fight) return;
      gull -= dt; if (gull < 0) { gull = 6 + 9 * random(); const near = share(Math.hypot(me.x - out.x, me.z - out.z), 2, 16); if (near > 0.05) mix.play('gull_far', { at: { x: out.x - 9, y: me.y + 4, z: out.z }, gain: 0.9 * near }); }
      // A town is busier than a crypt: here something is to be heard oftener than hall.ts asks for.
      more -= dt; if (more > 0) return; more = 3 + 6 * random(); const calls = VALLEY_ROOMS[room.sound ?? '']?.calls; if (!calls || random() > MORE_CALLS) return;
      const a = random() * Math.PI * 2, far = 9 + 16 * random(); mix.play(calls[Math.floor(random() * calls.length)]!, { at: { x: me.x + Math.sin(a) * far, y: me.y + 2, z: me.z + Math.cos(a) * far }, gain: 0.55 + 0.4 * random() });
    },
    dispose() { for (const b of BEDS) playing[b]?.stop(0.05); },
  };
}
