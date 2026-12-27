import { atan2, hypot } from '../exact.ts';
import { FINDS } from '../finds/defs.ts';
import { holdDef } from '../war/defs.ts';
import { regionOf } from './ids.ts';
import { planOf } from './plan.ts';
import { PEOPLE, PLACES } from './tables.ts';
import { enderOf, holdOfGoal, type PlaceId, type TaleDef } from './tale.ts';

/**
 * "It is up north." Is it? Every compass word in what somebody says when he hands out a quest, calls after one and says while he waits for it, held
 * against where the quest leads, seen from where he stands. A neighbour of the eight directions is right as well. So is a word
 * that is true of a place he names, or of the way there from it ("south of the mill"), and whoever is to hear of it in the end.
 */
export interface Astray { in: 'text' | 'calls' | 'wait'; /** The word with a few others round it. */ said: string; /** Where it is instead: the nearest few. */ but: string }
interface Spot { readonly x: number; readonly z: number }

const NAMES = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'] as const;
const WORD = /\b(north|south)(?:[- ]?(east|west))?(?:wards?)?\b|\b(east|west)(?:wards?)?\b/gi;
/** The side of a thing, and no way to anywhere: "the north door", "a west wind". */
const SIDE = /^[- ]?(?:side|gate|door|wall|wind|bank|window|face|end|corner|wing|aisle|tower|slope|room|stair|chimney|bridge|shore|coast|country|men|folk)s?\b/i;
/** Where somebody or some weather comes from is not where I am to go, and "the hollow in the south" is in the south of the wood it speaks of. */
const FROM = /\b(?:from(?: the)?|wind|in the) $/i;
/** Whatever is as close as this lies in no direction, and nobody can be sent wrong. */
const HERE_M = 25;
const toward = (a: Spot, b: Spot): number => (atan2(b.x - a.x, a.z - b.z) / (Math.PI / 4) + 8) % 8;
const apart = (a: number, b: number): number => Math.min(Math.abs(a - b), 8 - Math.abs(a - b));
const dist = (a: Spot, b: Spot): number => hypot(b.x - a.x, b.z - a.z);

/** Every spot the goals of a quest lead to, each with a name. */
export function leadsTo(t: TaleDef): { what: string; at: Spot }[] {
  const plan = t.region ? planOf(t.region) : null, out: { what: string; at: Spot }[] = [];
  for (const g of t.goals) {
    const hold = holdDef(holdOfGoal(g) ?? ''), own = 'at' in g ? g.at as Spot | undefined : undefined, thing = 'thing' in g && g.thing ? plan?.things.filter((x) => x.id === g.thing) ?? [] : [], area = 'area' in g ? g.area : 'to' in g ? g.to : undefined;
    if (hold) out.push({ what: hold.name, at: hold });
    else if (g.t === 'find' && FINDS[g.id]) out.push({ what: FINDS[g.id]!.name, at: FINDS[g.id]! });
    else if (g.t === 'talk') { const who = PEOPLE[g.who ?? enderOf(t, 'warrior')]; out.push({ what: who.name, at: who }); }
    else if (own && typeof own.x === 'number') out.push({ what: g.label, at: own });
    else if (thing.length > 0) for (const x of thing) out.push({ what: g.label, at: x });
    else if (area) out.push({ what: PLACES[area].name, at: plan?.places.get(area)?.outline ?? PLACES[area] });
  }
  return out;
}

const plain = (name: string): string => name.replace(/^The /, '');
/** The places of the same country, and its people, that a sentence calls by their names. */
function namedIn(t: TaleDef, s: string): Spot[] {
  const out: Spot[] = [], has = (name: string): boolean => name.length > 3 && s.includes(name);
  for (const id of Object.keys(PLACES) as PlaceId[]) if (PLACES[id].region === t.region && has(plain(PLACES[id].name))) out.push(PLACES[id]);
  return out;
}

export function astray(t: TaleDef): Astray[] {
  const from: Spot = PEOPLE[t.giver], there = leadsTo(t), out: Astray[] = [], end = { what: PEOPLE[enderOf(t, 'warrior')].name, at: PEOPLE[enderOf(t, 'warrior')] };
  // The maps of Briarvale and of the world outside have nothing to do with each other.
  if (there.length === 0 || t.region === null && [...t.goals.map((g) => (g.t === 'talk' ? g.who : undefined)), enderOf(t, 'warrior')].some((who) => who && regionOf(who) !== null)) return out;
  for (const where of ['text', 'calls', 'wait'] as const) for (const m of (t[where] ?? '').matchAll(WORD)) {
    const s = t[where]!, i = m.index, word = m[0], before = s.slice(0, i), at = NAMES.indexOf(`${m[1] ? m[1] + (m[2] ? `-${m[2]}` : '') : m[3]!}`.toLowerCase() as (typeof NAMES)[number]);
    // A name, "the North Gate", is what it is called and not where it lies.
    if (FROM.test(before) || /^[A-Z]/.test(word) && !/(^|[.!?:"']\s*|\n)$/.test(before) || /^[- ][A-Z]/.test(s.slice(i + word.length)) && /^[A-Z]/.test(word) || SIDE.test(s.slice(i + word.length))) continue;
    const a = Math.max(before.lastIndexOf('.'), before.lastIndexOf('!'), before.lastIndexOf('?'), before.lastIndexOf('\n')) + 1, z = s.slice(i).search(/[.!?\n]/), named = namedIn(t, s.slice(a, z < 0 ? undefined : i + z)), all = [...there, end], of = /^,? (?:of|from)\b/i.test(s.slice(i + word.length));
    const right = (o: Spot, to: Spot): boolean => dist(o, to) > HERE_M && apart(Math.round(toward(o, to)) % 8, at) <= 1;
    if (all.some((g) => right(from, g.at)) || there.some((g) => dist(from, g.at) <= HERE_M) || named.some((n) => right(from, n) || of && all.some((g) => right(n, g.at)))) continue;
    const far = [...new Map(there.map((g) => [g.what, g])).values()].sort((p, q) => dist(from, p.at) - dist(from, q.at)).slice(0, 4);
    out.push({ in: where, said: s.slice(Math.max(0, i - 34), i + word.length + 22).replace(/\s+/g, ' ').trim(), but: far.map((g) => `${g.what} ${Math.round(dist(from, g.at))} m ${NAMES[Math.round(toward(from, g.at)) % 8]}`).join(', ') });
  }
  return out;
}
