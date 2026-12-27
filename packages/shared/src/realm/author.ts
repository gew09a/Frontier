import { REGIONS } from '../continent/regions.ts';
import type { RegionDef, RegionId } from '../continent/api.ts';
import type { EnemyDef, EnemyId } from '../data/enemies.ts';
import type { GoodDef, Spoils } from '../data/goods.ts';
import type { EnemyAbilityDef } from '../data/types.ts';
import type { VendorDef, VendorId } from '../data/vendors.ts';
import type { PersonDef, PersonId } from '../vale/people.ts';
import type { ThingDef, ThingId } from '../vale/things.ts';
import type { FindId } from '../finds/types.ts';
import { livesIn } from '../dungeons/list.ts';
import { CROWD, enemyFrom, fightsOf, levelCost } from './archetypes.ts';
import type { At, CampDraft, Compass, GoalDraft, HubDraft, NamedDraft, PackDraft, PatrolDraft, PayDraft, PersonDraft, RegionDraft, TaleDraft, ThingDraft, Want } from './draft.ts';
import { realmId, realmTaleId, type RealmId } from './ids.ts';
import type { GearPay } from './rewards.ts';
import type { PlaceId, TaleDef, TaleGoal } from './tale.ts';
import { HORSE_DEALERS } from '../riding.ts';

/** A region as the game knows it: every name complete, every number worked out, and only the ground still missing (see plan.ts). */
export interface RegionContent {
  id: RegionId; def: RegionDef;
  /** As the author wrote it: where things are is asked there. */
  draft: RegionDraft;
  places: Readonly<Record<string, PlaceRow>>;
  people: Readonly<Record<string, PersonRow>>;
  things: Readonly<Record<string, ThingDef & { draft: ThingDraft }>>;
  enemies: Readonly<Record<string, EnemyDef>>;
  abilities: Readonly<Record<string, EnemyAbilityDef>>;
  goods: Readonly<Record<string, GoodDef>>;
  spoils: Readonly<Record<string, Spoils>>;
  vendors: Readonly<Record<string, VendorDef>>;
  tales: readonly TaleDef[];
  camps: readonly (Omit<CampDraft, 'who' | 'things' | 'area'> & { area: RealmId; who: readonly EnemyId[]; things: Readonly<Record<string, number>> })[];
  named: readonly (Omit<NamedDraft, 'enemy' | 'guards' | 'area'> & { enemy: EnemyId; area: RealmId; guards: readonly EnemyId[] })[];
  patrols: readonly (Omit<PatrolDraft, 'who'> & { who: readonly EnemyId[] })[];
  wild: { packs: readonly Pack[]; every: number };
}
export interface Pack extends Omit<PackDraft, 'who' | 'share'> { who: readonly EnemyId[]; share: number }
export interface PlaceRow { id: RealmId; name: string; blurb: string; levels: readonly [number, number] | null; at: At; hub: HubDraft | null; /** Left to the generator for a hub. */ r: number; long?: number; turn?: Compass; ragged?: number; packs: readonly Pack[]; every: number }
/** Everything about a person but where they stand. */
export type PersonRow = Omit<PersonDef, 'x' | 'z' | 'yaw'> & { draft: PersonDraft };

/**
 * An ordinary quest is worth so much of a level, from ten to fifty the same (docs/LEVELS.md): five of them and what one meets on the way make a level at
 * every age, and the levels get longer only as the work does. Until 27 December it went down to a twentieth: from twenty on a level took twice as long as ten to eleven.
 */
const QUEST_SHARE = 0.12;
/** What Briarvale pays (data/tales.ts). Whoever leaves it early must not find that the same work is worth less beyond the hills; at ten the two measures meet. */
const asInTheVale = (level: number): number => (level >= 8 ? 110 + 115 * level : 0);
export const taleXp = (level: number, weight = 1): number => Math.max(5, Math.round((Math.max(levelCost(level) * (level < 8 ? 1 / 14 : QUEST_SHARE), asInTheVale(level))) * weight / 5) * 5);
export const taleCoins = (level: number, weight = 1): number => Math.round((9 + 11 * level + 1.6 * level * level) * weight);

const map = <A, B>(o: Readonly<Record<string, A>> | undefined, f: (v: A, name: string) => B): B[] => Object.entries(o ?? {}).map(([k, v]) => f(v, k));
const table = <T extends { id: string }>(list: readonly T[]): Record<string, T> => Object.fromEntries(list.map((x) => [x.id, x]));

const COINS: Readonly<Record<'none' | 'some' | 'more' | 'many', readonly [number, number]>> = { none: [0, 0], some: [2, 6], more: [3, 8], many: [60, 110] };

const goesAfter = (g: { t: string; area?: string; enemies?: readonly string[]; from?: readonly string[] }, area: string, who: readonly string[]): boolean => g.area === area && (g.t === 'kill' || g.t === 'useOn' ? g.enemies! : g.t === 'collect' ? g.from! : []).some((e) => who.includes(e));
/** Whether a quest sends somebody alone to this place after people of this kind. */
export const sentAfter = (book: Pick<RegionContent, 'tales'>, area: string, who: readonly string[]): boolean => book.tales.some((t) => !t.hard && t.goals.some((g) => goesAfter(g, area, who)));

/** Turns what an author wrote into what the game plays. */
export function region(draft: RegionDraft): RegionContent {
  const { id } = draft;
  // A name the region has itself means that one; any other must exist elsewhere, and check.ts says so if it does not.
  const own = (book: Readonly<Record<string, unknown>> | undefined) => (name: string): string => (book && Object.hasOwn(book, name) ? realmId(id, name) : name);
  const foe = own({ ...draft.enemies, ...draft.below?.enemies }) as (n: string) => EnemyId, who = own({ ...draft.people, ...draft.below?.people }) as (n: string) => PersonId, thing = own({ ...draft.things, ...draft.below?.things }) as (n: string) => ThingId, ability = own(draft.abilities), good = own(draft.goods), vendor = own(draft.vendors) as (n: string) => VendorId;
  const place = (n: string): PlaceId => realmId(id, n);
  const goods = (o: Readonly<Record<string, number>> | undefined) => o && Object.fromEntries(Object.entries(o).map(([g, n]) => [good(g), n]));
  const pack = (p: PackDraft): Pack => ({ ...p, who: p.who.map(foe), share: p.share ?? 1 });

  /**
   * A camp of three and more is for two (archetypes.ts), and whoever is sent for something that lies only there is told so. If somebody is
   * sent alone after the kind of people who live in it, it is no such camp: they stand one by one (`sentAfter`, alone.ts).
   */
  const small = (e: string): boolean => draft.enemies[e]?.kind === 'swarm', drafts = Object.values({ ...draft.tales, ...draft.tasks }), camps = draft.camps ?? [];
  const inCrowd = (g: GoalDraft): boolean => {
    if (g.t !== 'use' && g.t !== 'defend') return false;
    const at = camps.filter((c) => c.things?.[g.thing]);
    return !draft.things[g.thing]?.n && at.length > 0 && at.every((c) => fightsOf(c.who ?? [], small).length >= CROWD && !drafts.some((t) => !t.hard && t.goals.flat().some((o) => goesAfter(o, c.area, c.who!))));
  };

  /** Inside a dungeon the people of the dungeon are meant, whoever is called the same outside. */
  const foeIn = (inside: string | undefined) => (n: string): EnemyId => (inside && livesIn(inside, n) ? n as EnemyId : foe(n));

  const goal = (g: GoalDraft, stage: number): TaleGoal => {
    const s = stage > 0 ? { stage } : {};
    switch (g.t) {
      case 'kill': return { ...g, ...s, enemies: g.enemies.map(foeIn(g.inside)), area: place(g.area) };
      case 'collect': return { ...g, ...s, from: g.from.map(foeIn(g.inside)), area: place(g.area) };
      case 'use': return { ...g, ...s, thing: thing(g.thing), area: place(g.area) };
      case 'talk': { const { who: w, ...rest } = g; return { ...rest, ...s, ...(w ? { who: who(w) } : {}) }; }
      case 'find': return { ...g, ...s, id: (g.id.startsWith('find:') ? g.id : `find:${id}:${g.id}`) as FindId };
      case 'explore': return { ...g, ...s, r: g.r ?? 14, area: place(g.area) };
      case 'useOn': return { ...g, ...s, enemies: g.enemies.map(foe), area: place(g.area) };
      case 'defend': return { ...g, ...s, thing: thing(g.thing), waves: g.waves.map((w) => w.map(foe)), area: place(g.area) };
      case 'escort': return { ...g, ...s, who: who(g.who), to: place(g.to), waves: g.waves.map((w) => w.map(foe)) };
      case 'hold': return { ...g, ...s };
      case 'enter': return 'hold' in g ? { ...g, ...s } : { ...g, ...s, area: place(g.area) };
    }
  };
  const stages = (goals: TaleDraft['goals']): TaleGoal[] => (Array.isArray(goals[0]) ? (goals as readonly (readonly GoalDraft[])[]).flatMap((list, i) => list.map((g) => goal(g, i))) : (goals as readonly GoalDraft[]).map((g) => goal(g, 0)));
  const gearOf = (p: PayDraft | undefined, level: number, hard: boolean): Pick<TaleDef['rewards'], 'gear' | 'choice'> => {
    if (!p?.gear) return {};
    const one = (slot: GearPay['slot']): GearPay => ({ slot, ilvl: p.ilvl ?? level + (hard ? 1 : 0), rarity: p.rarity ?? 'uncommon' });
    return typeof p.gear === 'string' ? { gear: one(p.gear) } : { choice: p.gear.map(one) };
  };
  const tale = (name: string, t: Omit<TaleDraft, 'giver'> & { giver: string }, repeat?: number): TaleDef => {
    // A hold of the Host has ten men and a captain in it, whatever else a quest may say: that is for two or three, it says so, and nobody hears of it before he is as old as they are.
    const goalList = stages(t.goals), pay = goods(t.pay?.goods), hold = goalList.some((g) => g.t === 'hold'), hard = t.hard || hold || t.goals.flat().some(inCrowd);
    return {
      id: realmTaleId(id, name), kind: 'tale', name: t.name, region: id, giver: who(t.giver), ender: who(t.ender ?? t.giver), level: t.level, minLevel: Math.max(t.minLevel ?? Math.max(1, t.level - 1), hold ? t.level : 0), after: (t.after ?? []).map((a) => realmTaleId(id, a)),
      text: t.text, wait: t.wait, done: t.done, ...(t.calls ? { calls: t.calls } : {}), ...(t.cheers ? { cheers: t.cheers } : {}), ...(t.ends ? { ends: t.ends } : {}), goals: goalList, rewards: { xp: taleXp(t.level, t.weight), coins: taleCoins(t.level, t.weight), ...gearOf(t.pay, t.level, !!t.hard), ...(t.pay?.named ? { named: t.pay.named } : {}), ...(pay ? { goods: pay } : {}) },
      ...(hard ? { hard: true } : {}), ...(t.group ? { group: t.group } : {}), ...(t.page ? { page: t.page } : {}), ...(t.opens ? { opens: place(t.opens) } : {}), ...(t.classId ? { classId: t.classId } : {}), ...(repeat ? { repeat } : {}),
    };
  };

  const places: PlaceRow[] = [
    ...map(draft.hubs, (h, n): PlaceRow => ({ id: realmId(id, n), name: h.name, blurb: h.blurb, levels: null, at: h.at, hub: h, r: { city: 100, town: 64, village: 44, camp: 22 }[h.kind], packs: [], every: 0 })),
    ...map(draft.areas, (a, n): PlaceRow => ({ id: realmId(id, n), name: a.name, blurb: a.blurb, levels: a.levels, at: a.at, hub: null, r: a.r, long: a.long, turn: a.turn, ragged: a.ragged, packs: (a.packs ?? []).map(pack), every: a.every ?? 40 })),
  ];
  const afterwards = (d: PersonDraft): PersonDef['after'] => map(d.after, (lines, t) => ({ tale: realmTaleId(id, t), lines }));
  return {
    id, def: REGIONS[id], draft, places: table(places),
    people: table(map({ ...draft.people, ...draft.below?.people }, (d, n): PersonRow => ({
      id: realmId(id, n) as PersonId, name: d.name, title: d.title, look: d.look, area: realmId(id, d.at), lines: d.lines, ...(d.vendor ? { vendor: vendor(d.vendor) } : HORSE_DEALERS.has(realmId(id, n)) ? { vendor: 'stables' as const } : {}), ...(d.trainer ? { trainer: d.trainer } : {}),
      ...(d.inn ? { inn: true } : {}), ...(d.stable ? { stable: true } : {}), ...(d.board ? { board: true } : {}), ...(d.after ? { after: afterwards(d) } : {}), draft: d,
    }))),
    things: table(map({ ...draft.things, ...draft.below?.things }, (d, n) => ({ id: realmId(id, n) as ThingId, name: d.name, verb: d.verb, doing: d.doing, ms: d.ms ?? 1600, backMs: (d.back ?? 25) * 1000, look: d.look, draft: d }))),
    enemies: table(map({ ...draft.enemies, ...draft.below?.enemies }, (d, n) => enemyFrom(id, n, { ...d, abilities: d.abilities.map(ability), carries: own(draft.spoils)(d.carries) }))),
    // Whoever can call for help does so against two and more. Somebody alone has them, and that is enough.
    abilities: table(map(draft.abilities, (a, n): EnemyAbilityDef => ({ ...a, ai: a.effects.some((e) => e.t === 'summon') ? { minFoes: 2, ...a.ai } : a.ai, id: realmId(id, n), desc: '' }))),
    goods: table(map(draft.goods, (g, n): GoodDef => ({ price: 0, minLevel: 1, ...g, id: realmId(id, n) }))),
    spoils: Object.fromEntries(map(draft.spoils, (s, n): [string, Spoils] => [realmId(id, n), { coins: COINS[s.coins], goods: s.goods.map(([g, chance]) => [good(g), chance] as const) }])),
    vendors: table(map(draft.vendors, (v, n): VendorDef => ({ id: vendor(n), title: v.title, goods: v.goods.map(good), gear: [], racks: (v.racks ?? []).flatMap((r) => r.slots.map((slot): GearPay => ({ slot, ilvl: r.ilvl, rarity: r.rarity }))) }))),
    tales: [...map(draft.tales, (t, n) => tale(n, t)), ...map(draft.tasks, (t, n) => tale(n, { ...t, giver: t.board }, t.every ?? 20))],
    camps: (draft.camps ?? []).map((c) => ({ ...c, area: realmId(id, c.area), who: (c.who ?? []).map(foe), things: Object.fromEntries(Object.entries(c.things ?? {}).map(([t, n]) => [thing(t), n])) })),
    named: (draft.named ?? []).map((n) => ({ ...n, enemy: foe(n.enemy), area: realmId(id, n.area), guards: (n.guards ?? []).map(foe) })),
    patrols: (draft.patrols ?? []).map((p) => ({ ...p, who: p.who.map(foe) })),
    wild: { packs: draft.wild.packs.map(pack), every: draft.wild.every ?? 56 },
  };
}

// ── Short words for authors ─────────────────────────────────────────────────────

type Seek = { want?: Want | readonly Want[]; within?: number };
/** By a site, a hub or an area; or so many metres from it in some direction. `by('town')`, `by('village#2', 'ne', 300, { want: 'shore' })`. */
export const by = (name: string, dir?: Compass | Seek, dist?: number, seek?: Seek): At => (typeof dir === 'string' ? { by: name, dir, dist: dist ?? 0, ...seek } : { by: name, ...dir });
/** On the way from one to the other: half of it, unless you say more. */
export const between = (a: string, b: string, share = 0.5, more: Seek & { aside?: number } = {}): At => ({ by: a, toward: b, share, ...more });

type One<T extends GoalDraft['t']> = Extract<GoalDraft, { t: T }>;
const many = (v: string | readonly string[]): readonly string[] => (typeof v === 'string' ? [v] : v);
export const kill = (enemies: string | readonly string[], count: number, label: string, area: string, more: { inside?: string } = {}): One<'kill'> => ({ t: 'kill', enemies: many(enemies), count, label, area, ...more });
/** Not every one of them has it: `chance` between 0 and 1, and after four without it the next one does. */
export const collect = (from: string | readonly string[], count: number, label: string, area: string, chance = 0.45): One<'collect'> => ({ t: 'collect', from: many(from), chance, count, label, area });
export const use = (thing: string, count: number, label: string, area: string): One<'use'> => ({ t: 'use', thing, count, label, area });
/** The one who finishes the quest. */
export const see = (label: string): One<'talk'> => ({ t: 'talk', label });
/** Somebody on the way, and what they say when one comes. */
export const ask = (who: string, label: string, says: string, /** One's own words, on a button: then it counts when one says them. */ say?: string): One<'talk'> => ({ t: 'talk', who, label, says, ...(say ? { say } : {}) });
/** One of these is enough, and what one has decided is remembered: `...either('lamp', { lit: use(…), kept: ask(…) })`, and `ends: { lit: { done: … } }`. */
export const either = (word: string, ways: Readonly<Record<string, GoalDraft>>): GoalDraft[] => Object.entries(ways).map(([mark, g]) => ({ ...g, or: word, mark }));
export const explore = (area: string, label: string, more: { at?: At; r?: number } = {}): One<'explore'> => ({ t: 'explore', area, label, ...more });
/** Go and do what there is to do at a find of this country (docs/finds.md): `find('grave_2', 'The bowman\'s grave')`. */
export const find = (id: string, label: string): One<'find'> => ({ t: 'find', id, label });
export const useOn = (tool: string, doing: string, when: 'weak' | 'dead', enemies: string | readonly string[], count: number, label: string, area: string): One<'useOn'> => ({ t: 'useOn', tool, doing, when, enemies: many(enemies), count, label, area });
export const defend = (thing: string, waves: One<'defend'>['waves'], level: number, label: string, area: string): One<'defend'> => ({ t: 'defend', thing, waves, level, label, area });
export const escort = (who: string, to: string, waves: One<'escort'>['waves'], level: number, label: string, says?: string): One<'escort'> => ({ t: 'escort', who, to, waves, level, label, ...(says ? { says } : {}) });
