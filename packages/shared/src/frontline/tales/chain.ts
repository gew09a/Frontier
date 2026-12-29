
import { levelOf } from '../alert.ts';
import { FAMILY_OF, frontMaterial, rarityAt, stepFor } from '../gear/materials.ts';
import { FRONT_ENEMIES, captainOf } from '../foes.ts';
import type { EnemyId } from '../../data/enemies.ts';
import type { RewardSlot } from '../../items/index.ts';
import type { TaleDef } from '../../realm/tale.ts';
import { numberOf, type FrontPlan, type NodeDef, type NodeId } from '../types.ts';
import { linksOf } from '../paths.ts';
import { placeOf } from '../places/types.ts';
import { depthOf, isSeat, landAt } from '../theatre.ts';
import type { LandBook } from './book.ts';
import { EVERYWHERE, LATE, OVER, LOOKOUTS, STEWARDS } from './common/chain.ts';
import { nameFor, oneOf } from './common/names.ts';
import { BY_KIND } from './common/places.ts';
import type { PersonRow } from './people.ts';
import { NUMBER, fill, type Step, type Words } from './words.ts';
import { AT_FRONT, AT_PEACE, OURS, THEIRS, UNTIL_OURS, place, war, type Draft, type Pen } from './write.ts';

/**
 * The way every place goes from theirs to ours, as quests: somebody sends one there, its camps, its captain and the banner, the wagons, a wall,
 * and what comes out when the army has gone. One set of rules for every node of every land. What people say is the land's own (LandBook.words)
 * or, where nothing is written, what people say everywhere (common/chain.ts).
 */
/** The place from which one comes to it as long as nothing else is ours: the nearest of those nearer to the portal, in the land before if need be. */
export const before = (plan: FrontPlan, d: NodeDef): NodeDef => plan.nodes.find((n) => n.id === [...linksOf(plan, d.id)].sort((a, b) => depthOf(plan, a.to) - depthOf(plan, b.to) || a.length - b.length)[0]!.to)!;

/** The country it lies in, as the book of its land has it, or else the first of that land: what is asked for and given there is what that land has. */
export const countryIn = (book: LandBook, plan: FrontPlan, id: NodeId): string | undefined => book.country[id] ?? landAt(plan, id).countries[0]?.id;

/** Who lies before a node, who runs it, and what hangs on its board, for every node nobody has written about. */
export function castOf(book: LandBook, nodes: readonly NodeDef[]): PersonRow[] {
  const out: PersonRow[] = [], taken = new Set(book.people.map((p) => p.name));
  /** Nobody is called like somebody else of his land. */
  const called = (key: string): string => { let n = nameFor(key); for (let k = 2; taken.has(n); k++) n = nameFor(`${key} ${k}`); taken.add(n); return n; };
  for (const d of nodes) {
    const mine = book.people.filter((p) => p.node === d.id), key = `${book.land}:${numberOf(d.id)}`;
    if (d.ring > 0 && !mine.some((p) => p.scout)) out.push({ id: `${book.land}:lookout${numberOf(d.id)}`, name: called(`${key} lookout`), ...oneOf(LOOKOUTS, `${key} lookout`), node: d.id, at: 'banner', scout: true });
    if (!mine.some((p) => p.leads)) out.push({ id: `${book.land}:steward${numberOf(d.id)}`, name: called(`${key} steward`), ...oneOf(STEWARDS, `${key} steward`), node: d.id, at: 'board', leads: true });
  }
  return out;
}

const STEPS: readonly Step[] = ['go', 'camps', 'captain', 'wagon', 'build', 'after'];
const SLOTS: readonly RewardSlot[] = ['chest', 'legs', 'head', 'shoulders', 'feet', 'back', 'waist', 'wrists'];
/** What moves in when the army has gone, whatever it is. */
export const STRAYS: readonly EnemyId[] = ['wolf', 'boar', 'bear', 'cutthroat', 'poacher', 'skeleton', 'wight'];

export function chainOf(book: LandBook, plan: FrontPlan, d: NodeDef, people: readonly PersonRow[], pen: Pen): TaleDef[] {
  if (d.ring === 0) return [];
  const no = String(numberOf(d.id)), key = `${book.land}:${no}`, own = book.own?.[d.id] ?? [], from = before(plan, d), ring = d.ring, out: TaleDef[] = [];
  const scout = people.find((p) => p.node === d.id && p.scout)!.id, lead = people.find((p) => p.node === d.id && p.leads)!.id, sends = people.find((p) => p.node === from.id && p.leads)!.id;
  const here = d.name.replace(/^The /, 'the '), captain = d.lord ? FRONT_ENEMIES[captainOf(d)]!.name.replace(/^The /, 'the ') : 'their captain';
  const say = (step: Step): Words => { const w = book.words?.[d.id]?.[step] ?? BY_KIND[placeOf(d)]?.[step] ?? EVERYWHERE[step][(Number(no) + STEPS.indexOf(step)) % EVERYWHERE[step].length]!, o = { place: here, captain, n: NUMBER[d.camps.length] ?? String(d.camps.length) }; return Object.fromEntries(Object.entries({ ...(LATE[step] ? { late: LATE[step] } : {}), ...(OVER[step] ? { over: OVER[step] } : {}), ...w }).map(([k, v]) => [k, fill(v as string, o)])) as unknown as Words; };
  const add = (step: Step, q: Omit<Draft, keyof Words>): void => { if (!own.includes(step)) out.push(pen.quest(d.id, `${step}_${no}`, { ...say(step), ...q })); };
  const country = countryIn(book, plan, d.id), stuff = (step: number): string => frontMaterial(['metal', 'timber', 'fibre', 'hide'][Number(no) % 4] as 'metal', step, country).id, level = levelOf(plan, d.id, 0), strength = Math.min(18, Math.floor(level)), step = stepFor(level);
  // Whoever has come here by himself is not sent here any more.
  add('go', { giver: sends, ender: scout, open: THEIRS, yard: true, not: [`camps_${no}`, `captain_${no}`], ...(book.ready ?? book.first ? { after: [(book.ready ?? book.first)!] } : {}), deeds: 20 + 10 * ring, goals: [{ t: 'talk', label: `Find our lookout before ${here}` }] });
  add('camps', { giver: scout, open: THEIRS, deeds: 70 + 35 * ring, goods: { potion: 2, [stuff(step)]: 6 }, goals: [war('camp', d.id, `Camps broken before ${here}`, d.camps.length)] });
  add('captain', { giver: scout, after: [`camps_${no}`], open: UNTIL_OURS, deeds: 110 + 45 * ring, gear: { slot: SLOTS[(Number(no) + book.land.length) % SLOTS.length]!, ilvl: strength, rarity: rarityAt(strength) }, ...(ring >= 2 ? { hard: true as const } : {}), goals: [war('captain', d.id, `Bring down ${captain}`), ...(isSeat(d) ? [] : [war('held', d.id, `Plant the banner at ${here}, and hold it`, 1, { stage: 1 })])] });
  // With whoever sits in its main place the land falls, and there is no yard and no wagon in between.
  if (!isSeat(d)) add('wagon', { giver: scout, ender: lead, after: [`captain_${no}`], open: ['taken'], deeds: 110 + 30 * ring, goods: { potion: 3, [stuff(step)]: 8 }, goals: [war('load', d.id, 'Lend a hand with the loading', 5), war('walk', d.id, `Walk the wagons to ${here}`, 1, { stage: 1 })] });
  const wood = [0, 1, 2].map((s) => frontMaterial(FAMILY_OF.timber, s, country).id);
  add('build', { giver: lead, open: AT_FRONT, keep: OURS, deeds: 60 + 15 * ring, goods: { [frontMaterial('metal', step, country).id]: 6 }, takes: { of: wood, n: 8, good: 'timber' }, goals: [{ t: 'gather', of: wood, count: 8, label: 'Wood for a palisade', area: place(d.id) }] });
  add('after', { giver: lead, open: AT_PEACE, keep: AT_PEACE, deeds: 60 + 15 * ring, goods: { stew: 3, [stuff(step)]: 6 }, goals: [{ t: 'kill', enemies: STRAYS, count: 8, label: 'Whatever has moved in', area: place(d.id, '_camp0') }] });
  return out;
}
