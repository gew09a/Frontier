
import { levelOf } from '../alert.ts';
import { FAMILY_OF, frontMaterial, rarityAt, stepFor } from '../gear/materials.ts';
import { FRONT_ENEMIES, captainOf } from '../foes.ts';
import type { EnemyId } from '../../data/enemies.ts';
import type { RewardSlot } from '../../items/index.ts';
import type { TaleDef } from '../../realm/tale.ts';
import { landOf, numberOf, type FrontPlan, type NodeDef, type NodeId } from '../types.ts';
import { FRONT_ON } from '../outposts/switch.ts';
import { linksOf } from '../paths.ts';
import { placeOf } from '../places/types.ts';
import { campNeeds } from '../war/before.ts';
import { depthOf, isSeat, landAt } from '../theatre.ts';
import type { LandBook } from './book.ts';
import { EVERYWHERE, LATE, OVER, LOOKOUTS, PICKET_IN_THE_OPEN, RING_GO, RING_WORDS, SIZED, STEWARDS } from './common/chain.ts';
import { nameFor, oneOf } from './common/names.ts';
import { BY_KIND } from './common/places.ts';
import { inTheOpen, type PersonRow } from './people.ts';
import { FEW, groupOf, manyWord } from './size.ts';
import { NUMBER, fill, type Step, type Words } from './words.ts';
import { AT_FRONT, AT_PEACE, OURS, THEIRS, UNTIL_OURS, place, war, type Draft, type Pen } from './write.ts';

/**
 * The way every place goes from theirs to ours, as quests: somebody sends one there, a picket for whoever is alone, their line, goods for our siege camp, its camps, its captain and the banner, the wagons, a wall,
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

const STEPS: readonly Step[] = ['go', 'picket', 'line', 'goods', 'camps', 'captain', 'wagon', 'build', 'after'];
const SLOTS: readonly RewardSlot[] = ['chest', 'legs', 'head', 'shoulders', 'feet', 'back', 'waist', 'wrists'];
/** What moves in when the army has gone, whatever it is. */
export const STRAYS: readonly EnemyId[] = ['wolf', 'boar', 'bear', 'cutthroat', 'poacher', 'skeleton', 'wight'];

export function chainOf(book: LandBook, plan: FrontPlan, d: NodeDef, people: readonly PersonRow[], pen: Pen): TaleDef[] {
  if (d.ring === 0) return [];
  const no = String(numberOf(d.id)), key = `${book.land}:${no}`, own = book.own?.[d.id] ?? [], from = before(plan, d), ring = d.ring, out: TaleDef[] = [];
  const scout = people.find((p) => p.node === d.id && p.scout)!.id, lead = people.find((p) => p.node === d.id && p.leads)!.id, sends = people.find((p) => p.node === from.id && p.leads)!.id;
  const here = d.name.replace(/^The /, 'the '), captain = d.lord ? FRONT_ENEMIES[captainOf(d)]!.name.replace(/^The /, 'the ') : 'their captain';
  const size = groupOf(placeOf(d)), open = inTheOpen(plan, d.id);
  const first = book.ready ?? book.first;
  // Whoever sits before a place has one thing at a time: an outpost, their line, goods for our camp, their camps, the captain. And whoever sends people on names one place at a time, the nearest first.
  const way: readonly Step[] = ['picket', ...(open ? [] : ['line' as const]), ...(campNeeds(plan, d.id) > 0 ? ['goods' as const] : []), 'camps', 'captain'], then = (step: Step): { after?: string[] } => { const i = way.indexOf(step); return i > 0 ? { after: [`${way[i - 1]}_${no}`] } : first ? { after: [first] } : {}; };
  const far = (o: NodeDef): number => linksOf(plan, o.id).find((l) => l.to === from.id)?.length ?? 0, next = plan.nodes.filter((o) => o.ring > 0 && landOf(o.id) === landOf(d.id) && before(plan, o).id === from.id).sort((a, b) => far(a) - far(b) || a.id.localeCompare(b.id)), last = next[next.indexOf(d) - 1];
  const say = (step: Step): Words => { const w = FRONT_ON && step === 'picket' ? RING_WORDS[Number(no) % RING_WORDS.length]! : book.words?.[d.id]?.[step] ?? (step === 'picket' && open ? PICKET_IN_THE_OPEN : BY_KIND[placeOf(d)]?.[step]) ?? EVERYWHERE[step][(Number(no) + STEPS.indexOf(step)) % EVERYWHERE[step].length]!, o = { place: here, captain, n: NUMBER[d.camps.length] ?? String(d.camps.length), size: manyWord(size) }; 
    // Whoever sends somebody against a whole place says for how many that is, whoever has written the rest of it.
    const text = step === 'camps' && !w.text.includes('{size}') ? `${w.text}\n\n${SIZED[Number(no) % SIZED.length]!}` : w.text;
    return Object.fromEntries(Object.entries({ ...(LATE[step] ? { late: LATE[step] } : {}), ...(OVER[step] ? { over: OVER[step] } : {}), ...w, ...(FRONT_ON && step === 'go' ? { wait: RING_GO } : {}), text }).map(([k, v]) => [k, fill(v as string, o)])) as unknown as Words; };
  const add = (step: Step, q: Omit<Draft, keyof Words>): void => { if (!own.includes(step)) out.push(pen.quest(d.id, `${step}_${no}`, { ...say(step), ...q })); };
  const country = countryIn(book, plan, d.id), stuff = (step: number): string => frontMaterial(['metal', 'timber', 'fibre', 'hide'][Number(no) % 4] as 'metal', step, country).id, level = levelOf(plan, d.id, 0), strength = Math.min(18, Math.floor(level)), step = stepFor(level);
  // Whoever has come here by himself is not sent here any more.
  add('go', { giver: sends, ender: scout, open: THEIRS, yard: true, not: [`picket_${no}`, `line_${no}`, `goods_${no}`, `camps_${no}`, `captain_${no}`].filter((q) => !(open && q.startsWith('line')) && !(campNeeds(plan, d.id) === 0 && q.startsWith('goods'))), ...(first || last ? { after: [...(first ? [first] : []), ...(last ? [`go_${numberOf(last.id)}`] : [])] } : {}), deeds: 20 + 10 * ring, goals: [{ t: 'talk', label: `Find our scout near ${here}` }] });
  // Whoever is alone or with a friend or two goes round their line; five break it. After that there is a way for wagons, for a camp of ours and for everybody else.
  add('picket', { giver: scout, ...then('picket'), open: THEIRS, group: FEW, deeds: 60 + 20 * ring, goods: { potion: 3, [stuff(step)]: 5 }, goals: [war('picket', d.id, FRONT_ON ? `Clear a Vhar outpost near ${here}` : `Clear a Vhar checkpoint on a road to ${here}`)] });
  if (!open) add('line', { giver: scout, ...then('line'), open: THEIRS, group: groupOf('line'), deeds: 90 + 30 * ring, goods: { potion: 3, [stuff(step)]: 7 }, goals: [war('breach', d.id, `Break the Vhar line at ${here}`)] });
  if (campNeeds(plan, d.id) > 0) add('goods', { giver: scout, ...then('goods'), open: THEIRS, deeds: 50 + 20 * ring, goods: { stew: 3, potion: 2 }, goals: [war('bring', d.id, `Bring materials to our siege camp at ${here}`, 3)] });
  add('camps', { giver: scout, ...then('camps'), open: THEIRS, group: size, deeds: 70 + 35 * ring, goods: { potion: 2, [stuff(step)]: 6 }, goals: [war('camp', d.id, `Vhar camps destroyed around ${here}`, d.camps.length)] });
  add('captain', { giver: scout, after: [`camps_${no}`], open: UNTIL_OURS, group: size, deeds: 110 + 45 * ring, gear: { slot: SLOTS[(Number(no) + book.land.length) % SLOTS.length]!, ilvl: strength, rarity: rarityAt(strength) }, goals: [war('captain', d.id, `Kill ${captain}`), ...(isSeat(d) ? [] : [war('held', d.id, `Plant the banner at ${here} and hold it`, 1, { stage: 1 })])] });
  // With whoever sits in its main place the land falls, and there is no yard and no wagon in between.
  if (!isSeat(d)) add('wagon', { giver: scout, ender: lead, after: [`captain_${no}`], open: ['taken'], group: FEW, deeds: 110 + 30 * ring, goods: { potion: 3, [stuff(step)]: 8 }, goals: [war('load', d.id, 'Help load the wagons', 5), war('walk', d.id, `Escort the wagons to ${here}`, 1, { stage: 1 })] });
  const wood = [0, 1, 2].map((s) => frontMaterial(FAMILY_OF.timber, s, country).id);
  add('build', { giver: lead, open: AT_FRONT, keep: OURS, deeds: 60 + 15 * ring, goods: { [frontMaterial('metal', step, country).id]: 6 }, takes: { of: wood, n: 8, good: 'timber' }, goals: [{ t: 'gather', of: wood, count: 8, label: 'Wood for the palisade', area: place(d.id) }] });
  add('after', { giver: lead, open: AT_PEACE, keep: AT_PEACE, deeds: 60 + 15 * ring, goods: { stew: 3, [stuff(step)]: 6 }, goals: [{ t: 'kill', enemies: STRAYS, count: 8, label: 'Creatures in the old camps', area: place(d.id, '_camp0') }] });
  return out;
}
