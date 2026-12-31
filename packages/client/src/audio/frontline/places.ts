import { biomeMix, contHeight, dayShare, newBiomeMix, nightAt } from '@frontier/shared';
import { FRONT_PLAN, placeOf, type NodeDef, type NodeId, type PlaceKind } from '@frontier/shared/frontline';
import type { FrontView, NodeNow } from '../../contracts.ts';
import { over } from '../../render/env/showers.ts';
import { isOurs } from '../../ui/frontline/words.ts';
import { wallNow } from '../../wallClock.ts';
import type { SoundName } from '../bank.ts';
import type { Call } from '../lands.ts';
import { CARRIES, type Carry } from './far.ts';
import type { Stage } from './index.ts';
import { PIECE_S } from './place.recipes.ts';

/**
 * Who lives here, by ear. Single voices with long silences between them, each from between the houses and not from all round, so that one
 * hears from the road where the village lies. What wind, water, birds and crickets do is said by the kind of land (lands.ts), here as anywhere.
 */
interface Voices { day: readonly Call[]; night: readonly Call[]; /** Below 1: a place where little is heard. */ busy?: number }
/** Theirs, asleep: nobody there knows that there is a war. */
const ASLEEP: Readonly<Record<PlaceKind, Voices>> = {
  village: { day: [['children', 3], ['goat_bell', 3], ['dog_far', 2], ['talk', 3], ['hen', 1.5], ['bleat', 1.5], ['axe', 1]], night: [['dog_far', 2], ['talk', 1.5], ['goat_bell', 1], ['owl', 1]] },
  works: { day: [['forge_far', 5], ['talk', 2], ['plank', 1.5], ['saw', 1.5], ['dog_far', 1]], night: [['forge_far', 1], ['talk', 2], ['dog_far', 1.5]] },
  post: { day: [['flag', 4], ['talk', 2], ['dog_far', 1.5]], night: [['flag', 2], ['dog_far', 1.5], ['talk', 1]], busy: 0.7 },
  town: { day: [['talk', 4], ['forge_far', 2], ['children', 2], ['dog_far', 2], ['goat_bell', 1], ['hen', 1], ['flag', 1]], night: [['talk', 2.5], ['dog_far', 2], ['flag', 1], ['forge_far', 0.5]], busy: 1.4 },
  warcamp: { day: [['forge_far', 3], ['talk', 3], ['flag', 2], ['war_rattle', 1], ['dog_far', 1]], night: [['talk', 3], ['war_drum', 1], ['dog_far', 1], ['flag', 1]], busy: 1.2 },
};
/** Theirs, and awake: the children are gone, the goats have been driven in, and the dogs know why. */
const AWAKE: Voices = { day: [['dog_far', 4], ['forge_far', 2], ['flag', 1.5], ['talk', 1], ['war_rattle', 0.6]], night: [['dog_far', 4], ['flag', 1.5], ['talk', 1], ['war_drum', 0.4]] };
/** Ours: tents first, then walls, and once the war has gone on, something like an ordinary day. */
const OURS: readonly Voices[] = [
  { day: [['flag', 2], ['talk', 1]], night: [['flag', 1], ['owl', 1]], busy: 0.5 },
  { day: [['talk', 4], ['flag', 3], ['horse_snort', 1.5], ['ox_low', 1], ['plank', 1], ['children', 0.7]], night: [['talk', 3], ['flag', 1.5], ['ox_low', 0.5], ['owl', 1]] },
  { day: [['talk', 4], ['flag', 2], ['horse_snort', 1.5], ['ox_low', 1], ['children', 1.5], ['hen', 1], ['anvil', 1.2], ['dog_far', 0.7]], night: [['talk', 3], ['flag', 1], ['dog_far', 0.8], ['owl', 1]] },
  { day: [['talk', 4], ['anvil', 2], ['children', 2], ['hen', 1.5], ['horse_snort', 1.5], ['bleat', 1], ['ox_low', 1], ['flag', 1]], night: [['talk', 3], ['dog_far', 1], ['flag', 1], ['owl', 1]], busy: 1.2 },
];
/** Round the portal, at any time of the war: a people on its way, more of them every hour, and what it has driven along. */
const FLED: Voices = { day: [['talk', 6], ['children', 2.5], ['plank', 2], ['saw', 1.2], ['bleat', 1.2], ['ox_low', 1], ['horse_snort', 1], ['hen', 0.8], ['dog_far', 0.8], ['flag', 1]], night: [['talk', 4], ['children', 0.6], ['ox_low', 0.6], ['dog_far', 1], ['bleat', 0.4], ['flag', 1]], busy: 1.8 };
const PEACE: Voices = { day: [['children', 3], ['talk', 3], ['hen', 2], ['anvil', 1.5], ['goat_bell', 1.5], ['bleat', 1], ['ox_low', 1], ['axe', 1]], night: [['talk', 2], ['owl', 2], ['dog_far', 1]] };
/** Nobody has it: smoke, and crows. */
const EMPTY: Voices = { day: [['crow', 4], ['flag', 1]], night: [['owl', 1], ['flag', 1]], busy: 0.5 };

export function voicesOf(d: NodeDef, n: Pick<NodeNow, 'phase' | 'keeping' | 'gro' | 'rdy' | 'fight'>): Voices {
  if (n.phase === 'enemy') return (n.rdy ?? 0) > 0 ? AWAKE : ASLEEP[placeOf(d)];
  if (!isOurs(n)) return EMPTY;
  if (d.ring === 0 && n.phase !== 'pacified') return FLED;
  return n.phase === 'pacified' ? PEACE : OURS[n.gro]!;
}
/** People live round the banner ground, measured over all places: hardly a house nearer than so many metres, hardly one further. */
const HOUSES_M = [12, 66] as const;
const GAP = [3.5, 12] as const, REACH_M = 240, CARRY: Readonly<Partial<Record<SoundName, Carry>>> = { dog_far: CARRIES.dog, forge_far: CARRIES.dog, anvil: CARRIES.dog, axe: CARRIES.dog, war_drum: CARRIES.dog, war_rattle: CARRIES.dog, ox_low: CARRIES.ox };
/** They are made to be heard near by. */
const SOFT: Readonly<Partial<Record<SoundName, number>>> = { war_drum: 0.3, war_rattle: 0.35, anvil: 0.6, axe: 0.55, hen: 0.7, horse_snort: 0.7 };
/** So high up the wind goes through everything there is a gap in. */
const HIGH_M = [85, 125] as const, WOOD = [14, 34] as const, BREATH = [11, 24] as const;
const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

export function createPlaces(s: Stage): { update(f: FrontView): void } {
  const mix = newBiomeMix(), between = ([a, b]: readonly [number, number]): number => a + (b - a) * s.random();
  let look = 0, call = 3, moan = 0, wood = 8, breath = 5, high = 0;
  const pick = (list: readonly Call[]): SoundName => { let q = s.random() * list.reduce((a, c) => a + c[1], 0); for (const c of list) if ((q -= c[1]) <= 0) return c[0]; return list[0]![0]; };
  return {
    update(f) {
      if (s.now < look) return;
      look = s.now + 0.5;
      const me = s.ctx.state.me!, night = nightAt(dayShare(wallNow())), wet = over.fall * (over.indoors ? 0.4 : 1);
      if (s.now >= call) {
        let d: NodeDef | null = null, best = Infinity;
        for (const n of FRONT_PLAN.nodes) { const q = Math.hypot(n.banner.x - me.x, n.banner.z - me.z); if (q < best) { best = q; d = n; } }
        const n = d && f.nodes.get(d.id as NodeId);
        // Nobody chats, and nobody would hear it, while they are at each other's throats.
        if (!d || !n || best > REACH_M || s.fight || n.fight?.planted) call = s.now + 3;
        else {
          const v = voicesOf(d, n), name = pick(night > 0.5 ? v.night : v.day), a = s.random() * Math.PI * 2, r = HOUSES_M[0] + (HOUSES_M[1] - HOUSES_M[0]) * Math.sqrt(s.random());
          const heard = s.say(name, CARRY[name] ?? CARRIES.folk, d.banner.x + Math.sin(a) * r, d.banner.z + Math.cos(a) * r, { gain: (SOFT[name] ?? 1) * (0.75 + 0.25 * s.random()) * (1 - 0.5 * wet), up: 1.6 });
          // Somebody said something, but not so that one could hear it from here.
          call = s.now + (heard ? 1 : 0.4) * (between(GAP) * (night > 0.5 ? 1.7 : 1) * (1 + wet)) / (v.busy ?? 1);
        }
      }
      // The land itself. Who grows and burns there says the map; a further land needs no word of it here.
      if (me.sheet) return;
      biomeMix(me.x, me.z, mix);
      const share = (b: string): number => (mix.a === b ? mix.wa : 0) + (mix.b === b ? mix.wb : 0) + (mix.c === b ? mix.wc : 0), soft = s.fight ? 0.4 : 1, about = (from: number, to: number): { x: number; z: number } => { const a = s.random() * Math.PI * 2, r = from + (to - from) * s.random(); return { x: me.x + Math.sin(a) * r, z: me.z + Math.cos(a) * r }; };
      if (s.now >= wood) { wood = s.now + between(WOOD); if (share('oldgrowth') > 0.5) { const p = about(18, 55); s.say('great_creak', CARRIES.land, p.x, p.z, { gain: 0.9 * soft, up: 20 }); } }
      if (s.now >= breath) { breath = s.now + between(BREATH); const k = share('ashland') + share('lavafield'); if (k > 0.25) { const p = about(12, 45); s.say('ground_breath', CARRIES.land, p.x, p.z, { gain: Math.min(1, 0.5 + k) * soft, up: 0 }); } }
      if (s.now >= moan) {
        moan = Math.max(s.now - 0.5, moan) + PIECE_S / 2; high += (clamp01((contHeight(me.x, me.z) - HIGH_M[0]) / (HIGH_M[1] - HIGH_M[0])) - high) * 0.5;
        // It comes from ahead and from behind, never from one spot; and at night there is more of it. Woods keep it out.
        if (high > 0.05) { const p = about(16, 24); s.say('pass_moan', CARRIES.land, p.x, p.z, { gain: high * (0.6 + 0.4 * night) * (1 - 0.7 * (share('conifer') + share('oldgrowth'))) * (s.fight ? 0.5 : 1), up: 5 }); }
      }
    },
  };
}
