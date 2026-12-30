import { FRONT_PLAN, hornAnswers, nodeOf, type NodeId } from '@frontier/shared/frontline';
import type { FrontView, GameContext } from '../../contracts.ts';
import { isOurs } from '../../ui/frontline/words.ts';
import { addSounds, type SoundName } from '../bank.ts';
import type { Mixer } from '../mixer.ts';
import { FRONT_BANK, FRONT_SOUNDS } from './bank.ts';
import { CARRIES, SOUND_MPS, hearing, type Carry } from './far.ts';
import { createHands } from './hands.ts';
import { cuesOf, type Cue } from './news.ts';
import { createPlaces } from './places.ts';
import { createRoad } from './road.ts';
import { bellOf, downTheRoad } from './sites.ts';
import { createDrums } from './drums.ts';
import { createGates } from './gates.ts';
import { createTorn } from './torn.ts';

addSounds(FRONT_BANK);

/**
 * The war by ear (docs/FRONTLINE.md). One should know with one's eyes shut that a wagon is coming round the bend, that a village has
 * noticed us and from which side the next ones come. Nothing here plays all the time: what goes on is asked for again piece by piece, and
 * whoever is far away is nearly silent.
 */
export interface FrontAudio { update(dt: number): void; dispose(): void }
export interface Say { gain?: number; rate?: number; /** Metres above the ground. */ up?: number; /** Never quieter than this, however far: news of a whole land. */ least?: number; prio?: number }
/** What every part of it is given. */
export interface Stage {
  readonly ctx: GameContext; readonly mix: Mixer; readonly random: () => number;
  /** Something out there, as somebody here hears it. False: he does not. */
  say(name: SoundName, c: Carry, x: number, z: number, o?: Say): boolean;
  /** In so many seconds, if I am still in this world then. */
  later(seconds: number, run: () => void): void;
  /** Seconds since this began. */ readonly now: number; /** Client ms, as state.front counts them. */ wall(): number;
  /** The one with the ears is fighting for his life. */ readonly fight: boolean;
}

/** Quieter than this it would only take somebody's voice away. */
const FAINT = 0.025, AWAY_S = 2;
/** Looked ahead so far, so that a bell and a drum keep time whatever the picture does. */
const AHEAD_S = 0.12;
/** A blow of the horn, until somebody could answer it. */
const HORN_S = 2.7;
/** Bell of a village: strokes, and seconds between them, in haste and at the end of his strength. */
const STROKES = 24, HASTE = [0.36, 0.56] as const, TIRED = 1.9;
/** A wave comes into sight so far down the road (server war/banner.ts), and its drums are heard so long before. */
const SIGHT_M = 82, DRUMS_MS = 15_000, COMING_MPS = 9, RUN_MPS = 4.4, HERE_M = 24;
const LOW = [1, 0, 0, 0.6, 1, 0, 0.5, 0] as const, HIGH = [0, 0.5, 0.7, 0, 0, 0.6, 0.7, 0.7] as const;

export function createFrontAudio(ctx: GameContext, mix: Mixer, o: { /** Have it made. */ warm(name: SoundName): void; duck(amount: number, seconds: number): void; random?: () => number; /** Client ms, as state.front counts them. */ wall?: () => number }): FrontAudio {
  const { state, bus } = ctx, random = o.random ?? Math.random, wall = o.wall ?? ((): number => performance.now());
  let clock = 0, last: number | null = null, warmed = false, was: FrontView | null = null, queue: { at: number; run: () => void }[] = [];
  /** What is played just now is due in so many seconds. */
  let due = 0;
  const ears = { x: 0, y: 0, z: 0 }, waveAt = new Map<NodeId, number>();
  /** The drums of whoever comes for a banner: which one, and the next beat. */
  let beat = 0, beatAt = 0, drummed: NodeId | null = null, rungUntil = 0;
  /** Where a ward hangs that I have seen: when it falls it is gone, and one still wants to hear where it was. */
  let ward: { x: number; z: number } | null = null, wardLook = 0;

  const stage: Stage = {
    ctx, mix, random, wall,
    get now() { return clock; },
    get fight() { return state.me?.state === 'combat'; },
    // Counted from when the one before was due, not from when somebody got round to it.
    later(seconds, run) { queue.push({ at: clock + due + seconds, run }); },
    say(name, c, x, z, s = {}) {
      const y = ctx.groundHeight(x, z) + (s.up ?? 1.5), h = hearing(ears, name, x, y, z, c), gain = (h?.gain ?? 0) * (s.gain ?? 1);
      if (s.least !== undefined && gain < s.least) { const d = Math.hypot(x - ears.x, z - ears.z) || 1; mix.play(name, { at: { x: ears.x + ((x - ears.x) / d) * 8, y: ears.y, z: ears.z + ((z - ears.z) / d) * 8 }, gain: s.least, rate: s.rate, prio: s.prio, delay: due }); return true; }
      if (!h || gain < FAINT) return false;
      mix.play(name, { at: h.at, gain, rate: s.rate, prio: s.prio, delay: due });
      return true;
    },
  };
  const { say, later } = stage, road = createRoad(stage), hands = createHands(stage), torn = createTorn(stage), gates = createGates(stage), temples = createDrums(stage), places = createPlaces(stage);

  /** From the nearest of our places round about, each when the sound has got there and back. */
  const answered = (x: number, z: number, n: number, but: NodeId | null, wait: number): void => {
    const f = state.front; if (!f) return;
    const near = FRONT_PLAN.nodes.filter((q) => { const w = f.nodes.get(q.id); return q.id !== but && w && isOurs(w); }).map((q) => ({ q, d: Math.hypot(q.x - x, q.z - z) })).sort((a, b) => a.d - b.d).slice(0, n);
    near.forEach(({ q, d }, i) => { later(wait + d / SOUND_MPS + i * 0.7, () => { say('horn_answer', CARRIES.horn, q.banner.x, q.banner.z, { gain: 0.9, rate: 1 - 0.03 * i, up: 8 }); }); });
  };

  /** Somebody hangs on the rope: in haste, two and two, until his arms give out or nobody is left to warn. */
  const ring = (id: NodeId, loud: number): void => {
    const at = bellOf(id);
    const stroke = (i: number): void => {
      const n = state.front?.nodes.get(id);
      if (i >= STROKES || n?.phase !== 'enemy') return;
      const tired = Math.max(0, (i - STROKES * 0.6) / (STROKES * 0.4));
      say('village_bell', CARRIES.bell, at.x, at.z, { gain: loud * (i % 2 ? 0.66 : 0.95) * (1 - 0.35 * tired) * (stage.fight ? 0.6 : 1), up: 3 });
      later((HASTE[i % 2]! + (TIRED - HASTE[i % 2]!) * tired ** 2) * (0.94 + 0.12 * random()), () => { stroke(i + 1); });
    };
    stroke(0);
  };

  const heard = (c: Cue, before: FrontView, f: FrontView): void => {
    if (c.t === 'won') { const me = state.me!; mix.play('place_taken', { gain: 0.8, rate: 0.944 }); answered(me.x, me.z, 3, null, 2.6); return; }
    if (c.t === 'robbed' || c.t === 'beset') { road.trouble(c.t, c.id, c.t === 'robbed' ? before : f); return; }
    const n = nodeOf(FRONT_PLAN, c.node), b = n.banner, now = f.nodes.get(c.node)!;
    switch (c.t) {
      // One village takes it up from the next, and none of them keeps time with another.
      case 'bell': if (clock < rungUntil) later(2.5 + 6 * random(), () => { ring(c.node, 0.75); }); else { rungUntil = clock + 12; ring(c.node, 1); } break;
      // Ours, and they are at the gate: that is not a banner going up, that is everybody out of bed.
      case 'planted': if (now.keeping) say('war_horn', CARRIES.horn, b.x, b.z, { gain: 0.8, rate: 1.05, up: 6 }); else say('banner_up', CARRIES.banner, b.x, b.z, { up: 3 }); break;
      case 'wave': {
        waveAt.set(c.node, wall());
        const p = downTheRoad(f, c.node, c.wave, SIGHT_M); say('war_shout', CARRIES.shout, p.x, p.z);
        if (c.wave === c.of && c.of > 1) say('their_horn', CARRIES.drum, p.x, p.z, { up: 3 });
        break;
      }
      case 'bannerDown': say('banner_down', CARRIES.banner, b.x, b.z); break;
      case 'taken': say('place_taken', CARRIES.place, b.x, b.z, { least: 0.1, up: 4 }); answered(b.x, b.z, 2, c.node, 3.3); break;
      case 'held': say('place_taken', CARRIES.place, b.x, b.z, { gain: 0.75, least: 0.08, up: 4 }); break;
      case 'lost': say('place_lost', CARRIES.place, b.x, b.z, { least: 0.13, up: 4 }); break;
      case 'campDown': { const q = n.camps[c.camp!] ?? n.captain; say('camp_down', CARRIES.wreck, q.x, q.z); break; }
      case 'street': say('place_taken', CARRIES.place, b.x, b.z, { gain: 0.6, least: 0.06, up: 4 }); break;
      case 'push': say('their_horn', CARRIES.drum, n.captain.x, n.captain.z, { up: 3 }); say('war_shout', CARRIES.shout, b.x, b.z); break;
      case 'captainOut': say('their_horn', CARRIES.drum, n.captain.x, n.captain.z, { up: 3 }); break;
      case 'wardDown': { const g = ward ?? n.captain; say('gate_breaks', CARRIES.gate, g.x, g.z, { least: 0.07, up: 3 }); o.duck(0.5, 2.6); ward = null; break; }
      default: break;
    }
  };

  /** Before a wave one hears it: down the road it will come by, nearer with every bar. */
  const drums = (f: FrontView, t: number): void => {
    const me = state.me!; let at: NodeId | null = null, best: number = CARRIES.drum.gone;
    for (const [id, n] of f.nodes) if (n.fight?.planted) { const b = nodeOf(FRONT_PLAN, id).banner, d = Math.hypot(b.x - me.x, b.z - me.z); if (d < best) { best = d; at = id; } }
    if (!at) { drummed = null; return; }
    const n = f.nodes.get(at)!, q = n.fight!, left = q.next - (t - n.at), since = t - (waveAt.get(at) ?? -1e9);
    // Those who run up the road, or the next ones, who come whether the last have fallen or not.
    const running = q.men > 0 ? SIGHT_M - (RUN_MPS * since) / 1000 : 0, next = running < HERE_M, metres = !next ? running : q.wave < q.of && left < DRUMS_MS ? SIGHT_M + (COMING_MPS * Math.max(0, left)) / 1000 : 0;
    if (metres < HERE_M) { drummed = null; return; }
    if (drummed !== at) { drummed = at; beat = 0; beatAt = clock; }
    const coming = next ? q.wave + 1 : q.wave, soft = stage.fight ? 0.65 : 1;
    beatAt = Math.max(clock - 0.05, beatAt);
    for (; beatAt < clock + AHEAD_S; beat++, beatAt += 60 / (176 + 14 * coming)) {
      const i = beat % 8, p = downTheRoad(f, at, coming + ((beat / 16) | 0), metres);
      due = Math.max(0, beatAt - clock);
      if (LOW[i]) say('war_drum', CARRIES.drum, p.x, p.z, { gain: LOW[i]! * soft });
      // The small ones only when there are many, or they are close.
      if (HIGH[i] && (coming >= q.of || metres < 130)) say('war_rattle', CARRIES.drum, p.x, p.z, { gain: HIGH[i]! * 0.8 * soft });
    }
    due = 0;
  };

  const offs = [
    // Whoever blows it, and then those who have heard him.
    bus.on('horn', (ev) => {
      const e = state.entities.get(ev.id), own = e !== undefined && e === state.me; if (!e) return;
      // Somebody of theirs has seen us and runs for help: nobody of ours answers that.
      if (e.hostile) { say('their_horn', CARRIES.horn, e.x, e.z, { least: 0.3, rate: 1.12, up: 2 }); o.duck(0.35, 1.6); return; }
      if (own) mix.play('war_horn', { gain: 0.85 }); else say('war_horn', CARRIES.horn, e.x, e.z);
      o.duck(0.45, 2.4);
      const { x, z } = e;
      later(HORN_S, () => {
        const f = state.front; if (!f) return;
        const from = (own ? state.squad.squad?.from : undefined) ?? hornAnswers(FRONT_PLAN, (id) => { const n = f.nodes.get(id); return n && { ...n, ring: nodeOf(FRONT_PLAN, id).ring }; }, x, z)?.node;
        if (!from) return;
        const b = nodeOf(FRONT_PLAN, from).banner;
        // There, and back again.
        later(Math.min(2.6, (2 * Math.hypot(b.x - x, b.z - z)) / SOUND_MPS), () => { say('horn_answer', CARRIES.horn, b.x, b.z, { least: 0.3, up: 8 }); });
      });
    }),
  ];

  return {
    update() {
      // By the clock on the wall, not by frames: those are cut short when a machine is slow, and then a bell would ring in treacle. Whoever comes back to
      // this page after a while does not get all he has missed in one clap.
      const t = wall(), gone = Math.max(0, t - (last ?? t)) / 1000; last = t; clock += gone; if (gone > AWAY_S) queue = [];
      const { me, front: f } = state;
      // Under the ground, in a hall, nobody hears a word of it.
      if (!me || !f || state.zone !== 'continent') { was = null; ward = null; queue = []; drummed = null; return; }
      if (!warmed) { warmed = true; for (const n of FRONT_SOUNDS) o.warm(n); }
      ears.x = me.x; ears.y = me.y + 1; ears.z = me.z;
      if (f !== was) { if (was) for (const c of cuesOf(was, f)) heard(c, was, f); was = f; }
      if (queue.length) {
        const until = clock + AHEAD_S, ripe = queue.filter((q) => q.at <= until);
        if (ripe.length) { queue = queue.filter((q) => q.at > until); for (const q of ripe) { due = Math.max(0, q.at - clock); q.run(); } due = 0; }
      }
      if (clock >= wardLook) { wardLook = clock + 1; for (const e of state.entities.values()) if (e.def === 'hung_ward') { ward = { x: e.x, z: e.z }; break; } }
      drums(f, t);
      road.update(f, t);
      hands.update(f);
      torn.update(); gates.update(state.trouble); temples.update(f);
      places.update(f);
    },
    dispose() { for (const off of offs) off(); queue = []; },
  };
}
