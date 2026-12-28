import { hypot, sq } from '../exact.ts';
import { FINDS } from '../finds/defs.ts';
import { contSlope, regionAt, siteById, waterAt, waystoneAt, waystoneSites } from '../continent/index.ts';
import { liesBelow, livesBelow } from '../caves/list.ts';
import { trueX } from '../caves/under.ts';
import { astray } from './bearings.ts';
import { AURAS } from '../data/auras.ts';
import { ENEMIES, ENEMY_ABILITIES } from '../data/enemies.ts';
import { GOODS, SPOILS } from '../data/goods.ts';
import { LOOT_TABLES } from '../items/tables.ts';
import { VENDORS } from '../data/vendors.ts';
import type { RegionContent } from './author.ts';
import { realmCell } from './cell.ts';
import { depthAt, surveyOf, WADE, type Spot } from './ground.ts';
import { regionOf } from './ids.ts';
import { heartOf, reachIn } from './outline.ts';
import { settleRealm } from './install.ts';
import { cellOf, planOf, spotOf, type RealmSpawn } from './plan.ts';
import { OPEN_CAMPS } from './open.ts';
import { walkAndRide, walkFrom } from './reach.ts';
import { PEOPLE, PLACES, TALES, closedDungeon, pagesOf } from './tables.ts';
import { goalCountOf, holdOfGoal, type PlaceId, type TaleDef } from './tale.ts';
import { holdDef, holdsOf } from '../war/defs.ts';
import { THINGS } from './things.ts';
import { lengthOf, wayBetween } from './ways.ts';
import { takenName, uglyIn } from './words.ts';

/**
 * Reads a region the way a careful tester would play it, and says everything that is wrong with it. Nothing
 * goes into the game while this has an error to report; hints are for the author to judge.
 */
export interface Report { errors: string[]; hints: string[]; facts: Record<string, number | string> }

/** Characters, at most. A person talking, not a book. */
const MOST = { text: 640, wait: 170, done: 480, line: 170, name: 34, label: 34, blurb: 110, verb: 34 } as const;
/** Metres one may be sent on foot: from the giver to the work, and back to whoever wants to hear of it. `ONWARD`: when that is somebody else, further on, and nobody has to come back. */
const FAR = 950, TOO_FAR = 1600, ONWARD = 1900;
/** A country is not a backdrop: so much of its ground should lie within `REASON_M` of something that a quest wants. Less than `POOR` will not do. */
const REASON_M = 130, WANTED = 0.9, POOR = 0.8;
export const FULL = { hubs: 3, areas: 10, tales: 30, enemies: 15, named: 6, tasks: 8, vendors: 4, group: 1, rares: 2 } as const;

/** Every enemy there is in a region, cell by cell, exactly as the server will put them there. */
export function censusOf(book: RegionContent, neighbours = false): RealmSpawn[] {
  const s = surveyOf(book.id), out: RealmSpawn[] = [];
  if (!s) return out;
  for (let cx = cellOf(s.minX) - 1; cx <= cellOf(s.maxX) + 1; cx++) for (let cz = cellOf(s.minZ) - 1; cz <= cellOf(s.maxZ) + 1; cz++) out.push(...realmCell(cx, cz).spawns);
  // And whoever is down in its caves.
  out.push(...livesBelow.filter((e) => regionOf(e.enemy) === book.id).map((e): RealmSpawn => ({ enemy: e.enemy as RealmSpawn['enemy'], level: e.level, x: e.x, z: e.z, roam: e.roam, camp: -1, area: e.area as PlaceId | null, ...(e.mild ? { mild: true } : {}) })));
  return neighbours ? out : out.filter(ownedBy(book));
}
/** The box round a region holds a good deal of the next one. Its own are those it has put somewhere, those that carry its name, and nameless ones on its ground. */
function ownedBy(book: RegionContent): (s: RealmSpawn) => boolean {
  const placed = new Set(planOf(book.id)?.spawns);
  return (s) => placed.has(s) || (regionOf(s.enemy) ?? regionAt(s.x, s.z)) === book.id;
}

export function checkRegion(book: RegionContent, o: { finished?: boolean } = {}): Report {
  const errors: string[] = [], hints: string[] = [], bad = (t: string): void => { errors.push(t); }, hint = (t: string): void => { hints.push(t); };
  settleRealm();
  const plan = planOf(book.id)!, { draft } = book, short = (id: string): string => id.replace(`tale:${book.id}:`, '').replace(`${book.id}:`, ''), [lowest, highest] = book.def.levels;
  for (const c of plan.complaints) bad(`place: ${c}`);
  names();
  // With names that lead nowhere the rest would only repeat it.
  if (errors.some((e) => e.startsWith('name:'))) return { errors, hints, facts: {} };
  texts();
  const everybody = censusOf(book, true), census = everybody.filter(ownedBy(book)), inArea = new Map<string, RealmSpawn[]>();
  for (const s of census) if (s.area) { const l = inArea.get(s.area); if (l) l.push(s); else inArea.set(s.area, [s]); }
  ground();
  tales();
  if (o.finished) finished();
  return {
    errors, hints, facts: {
      hubs: Object.keys(draft.hubs).length, areas: Object.keys(draft.areas).length, people: Object.keys(draft.people).length, tales: Object.keys(draft.tales).length, tasks: Object.keys(draft.tasks ?? {}).length, 'enemy kinds': Object.keys(draft.enemies).length, named: book.named.length,
      'enemies about': census.length, things: plan.things.length, structures: plan.structures.length, 'metres across': Math.round(hypot(surveyOf(book.id)!.maxX - surveyOf(book.id)!.minX, surveyOf(book.id)!.maxZ - surveyOf(book.id)!.minZ)),
    },
  };

  // ── Does everything that is named exist? ──
  function names(): void {
    const need = (what: string, id: string, table: object, where: string): void => { if (!Object.hasOwn(table, id)) bad(`name: ${where} speaks of ${what} "${short(id)}", which does not exist`); };
    const places = (id: PlaceId, where: string): void => need('a place', id, PLACES, where);
    for (const p of Object.values(book.places)) for (const k of p.packs) for (const w of k.who) need('an enemy', w, ENEMIES, `${short(p.id)}`);
    for (const k of book.wild.packs) for (const w of k.who) need('an enemy', w, ENEMIES, 'wild');
    for (const c of book.camps) { places(c.area, 'a camp'); for (const w of c.who) need('an enemy', w, ENEMIES, `a camp in ${short(c.area)}`); for (const t of Object.keys(c.things)) need('a thing', t, THINGS, `a camp in ${short(c.area)}`); }
    for (const n of book.named) { places(n.area, short(n.enemy)); for (const w of [n.enemy, ...n.guards]) need('an enemy', w, ENEMIES, 'named'); }
    for (const p of book.patrols) for (const w of p.who) need('an enemy', w, ENEMIES, 'a patrol');
    for (const p of Object.values(book.people)) { places(p.area, short(p.id)); if (p.vendor) need('a merchant', p.vendor, VENDORS, short(p.id)); /* What comes after a # is how it ended: a goal's word for it, or a dungeon's (DungeonDef.leaves). */ for (const a of p.after ?? []) need('a tale', a.tale.split('#')[0]!, TALES, short(p.id)); }
    for (const t of Object.values(book.things)) if (!book.places[`${book.id}:${t.draft.area}`]) bad(`name: thing ${short(t.id)} lies in "${t.draft.area}", which is no place`);
    for (const e of Object.values(book.enemies)) { need('spoils', e.spoils, SPOILS, short(e.id)); need('a loot table', e.loot, LOOT_TABLES, short(e.id)); for (const a of e.abilities) need('an ability', a, ENEMY_ABILITIES, short(e.id)); }
    for (const a of Object.values(book.abilities)) for (const f of a.effects) { if (f.t === 'aura') need('an aura', f.aura, AURAS, short(a.id)); if (f.t === 'summon') need('an enemy', f.enemy, ENEMIES, short(a.id)); }
    for (const [id, s] of Object.entries(book.spoils)) for (const [g] of s.goods) need('a good', g, GOODS, short(id));
    for (const v of Object.values(book.vendors)) for (const g of v.goods) need('a good', g, GOODS, short(v.id));
    for (const t of book.tales) {
      const where = short(t.id);
      need('somebody', t.giver, PEOPLE, where);
      for (const e of typeof t.ender === 'string' ? [t.ender] : Object.values(t.ender)) need('somebody', e, PEOPLE, where);
      for (const a of t.after) need('a tale', a, TALES, where);
      for (const g of Object.keys(t.rewards.goods ?? {})) need('a good', g, GOODS, where);
      for (const g of t.goals) {
        if ('area' in g) places(g.area, where);
        if (g.t === 'find' && !FINDS[g.id]) bad(`name: ${where}: there is no find "${g.id}" (docs/finds.md, npx tsx scripts/finds/list.ts ${book.id})`);
        if (g.t === 'escort') places(g.to, where);
        if ((g.t === 'talk' || g.t === 'escort') && g.who) need('somebody', g.who, PEOPLE, where);
        const hold = holdOfGoal(g); if (hold !== null && !holdDef(hold)) bad(`tale: ${where} is about a hold called "${hold}", and there is none (war/defs.ts)`);
        if (g.t === 'use' || g.t === 'defend') need('a thing', g.thing, THINGS, where);
        for (const e of g.t === 'kill' || g.t === 'useOn' ? g.enemies : g.t === 'collect' ? g.from : g.t === 'defend' || g.t === 'escort' ? g.waves.flat() : []) need('an enemy', e, ENEMIES, where);
      }
    }
    for (const [name, h] of Object.entries(draft.hubs)) for (const [who, at] of [[name, h.at]] as const) if (at.by.includes('_') && !siteById(at.by) && !draft.areas[at.by] && !draft.hubs[at.by]) hint(`hub ${who}: the land has no site "${at.by}" yet`);
  }

  // ── Is it said, and said well? ──
  function texts(): void {
    const say = (where: string, text: string, most: number, least = 2): void => {
      if (text.trim().length < least) return bad(`text: ${where} is missing`);
      if (text.length > most) bad(`text: ${where} is ${text.length} characters long, ${most} at most`);
      const ugly = uglyIn(text), theirs = takenName(text);
      if (ugly) bad(`text: ${where} holds ${ugly}`);
      if (theirs) bad(`text: ${where} says "${theirs}", which belongs to somebody else`);
    };
    for (const p of Object.values(book.places)) { say(`${short(p.id)} name`, p.name, MOST.name); say(`${short(p.id)} blurb`, p.blurb, MOST.blurb, 12); }
    for (const p of Object.values(book.people)) {
      say(`${short(p.id)} name`, p.name, MOST.name); say(`${short(p.id)} title`, p.title, MOST.name);
      if (p.lines.length === 0) bad(`text: ${short(p.id)} has nothing to say`);
      for (const l of [...p.lines, ...(p.after ?? []).flatMap((a) => a.lines)]) say(`a line of ${short(p.id)}`, l, MOST.line, 6);
    }
    for (const t of Object.values(book.things)) { say(`${short(t.id)} name`, t.name, MOST.name); say(`${short(t.id)} verb`, t.verb, MOST.verb); say(`${short(t.id)} doing`, t.doing, MOST.verb); }
    for (const e of Object.values(book.enemies)) say(`${short(e.id)} name`, e.name, MOST.name);
    for (const g of Object.values(book.goods)) { say(`${short(g.id)} name`, g.name, MOST.name); say(`${short(g.id)} desc`, g.desc, 80); }
    const seen = new Map<string, string>();
    for (const t of book.tales) {
      const w = short(t.id);
      say(`${w} name`, t.name, MOST.name); say(`${w} text`, t.text, MOST.text, 60); say(`${w} wait`, t.wait, MOST.wait, 15); say(`${w} done`, t.done, MOST.done, 25);
      for (const g of t.goals) { say(`${w} goal`, g.label, MOST.label, 4); if ('says' in g && g.says) say(`${w} says`, g.says, MOST.done, 10); }
      const twin = seen.get(t.name);
      if (twin) bad(`text: ${w} and ${twin} are both called "${t.name}"`);
      seen.set(t.name, w);
    }
    const all = book.tales.map((t) => t.text + t.done).join('\n'), marks = (all.match(/!/g) ?? []).length;
    if (marks > book.tales.length * 0.5) hint(`text: ${marks} exclamation marks. These people do not shout`);
  }

  // ── Can one get there, and is it safe where it should be? ──
  function ground(): void {
    const hub = [...plan.places.values()].find((p) => p.hub);
    if (!hub) return;
    const reach = walkFrom(book.id, hub.hub!.square), at = (s: Spot): string => `${s.x.toFixed(0)}, ${s.z.toFixed(0)}`;
    for (const p of plan.places.values()) if (!reach(p.outline.x, p.outline.z, p.hub ? 8 : Math.min(60, p.outline.r * 0.4))) bad(`ground: nobody can walk to ${short(p.row.id)} at ${at(p.outline)}`);
    for (const [id, p] of plan.people) if (!reach(p.x, p.z, 4)) bad(`ground: nobody can walk to ${short(id)} at ${at(p)}`);
    for (const t of plan.things) if (!reach(t.x, t.z, 4)) bad(`ground: ${short(t.id)} at ${at(t)} is out of reach`);
    for (const w of plan.wakes) if (!reach(w.x, w.z, 4)) bad(`ground: whoever wakes up at ${at(w)} is stuck there`);
    let stuck = 0;
    const ride = walkAndRide(book.id, hub.hub!.square);
    for (const s of census) {
      const def = ENEMIES[s.enemy], where = `${short(s.enemy)} (${s.area ? short(s.area) : 'open country'}) at ${at(s)}`;
      if (s.named && !reach(s.x, s.z, 4)) bad(`ground: ${where} is out of reach`); else if (s.camp < OPEN_CAMPS && !ride(s.x, s.z, 5)) stuck++;
      if (depthAt(s.x, s.z) > WADE) bad(`ground: ${where} stands in deep water`);
      if (s.level < lowest || s.level > highest) bad(`level: ${where} is level ${s.level}, the region has ${lowest} to ${highest}`);
      if (s.level < def.level) bad(`level: ${where} is level ${s.level}, its kind begins at ${def.level}`);
    }
    // Here a neighbour's count as well: they do not ask whose people those are.
    for (const s of everybody) {
      if (s.route) continue;
      const far = ENEMIES[s.enemy].aggroRadius + s.roam, who = `${short(s.enemy)} at ${at(s)}`;
      for (const [id, p] of plan.people) if (hypot(p.x - s.x, p.z - s.z) < far + 2) bad(`ground: ${who} would attack whoever talks to ${short(id)}`);
      for (const w of plan.wakes) if (hypot(w.x - s.x, w.z - s.z) < far + 1) bad(`ground: ${who} waits for people to wake up at ${at(w)}`);
    }
    // Those on an island are for whoever likes to swim. The second layer (open.ts) lives there as well, and is not counted.
    if (stuck > census.filter((s) => s.camp < OPEN_CAMPS).length * 0.04) bad(`ground: ${stuck} of ${census.length} enemies are out of reach`);
    const list = [...plan.places.values()];
    list.forEach((a, i) => { for (const b of list.slice(i + 1)) { const d = hypot(a.outline.x - b.outline.x, a.outline.z - b.outline.z), most = Math.max(heartOf(a.outline).r, heartOf(b.outline).r); if (d < most * 0.85) bad(`ground: ${short(a.row.id)} and ${short(b.row.id)} lie on top of each other, ${d.toFixed(0)} m apart`); else if (d < (a.outline.r + b.outline.r) * 0.75) hint(`ground: ${short(a.row.id)} and ${short(b.row.id)} run into each other`); } });
    for (const p of list) if (p.row.packs.length > 0) { const n = inArea.get(p.row.id)?.length ?? 0, want = (Math.PI * sq(p.outline.r)) / sq(p.row.every) * 0.35; if (n < want) hint(`ground: only ${n} enemies found room in ${short(p.row.id)}, about ${Math.round(want * 2)} were meant`); }
  }

  // ── Can every tale be told to its end, and is it worth it? ──
  function tales(): void {
    const spot = (id: PlaceId): Spot & { r: number } => PLACES[id], stones = waystoneSites().filter((s) => s.region === book.id).map(waystoneAt), toStone = (a: Spot): number => Math.min(...stones.map((s) => hypot(s.x - a.x, s.z - a.z)));
    // On foot, or by way of two waystones where that is shorter.
    // Down in a cave is as far as over it.
    const away = (p: Spot, q: Spot & { r?: number }): number => { const a = { x: trueX(p.x), z: p.z }, b = { x: trueX(q.x), z: q.z }; return Math.max(0, Math.min(lengthOf(wayBetween(a, b)), toStone(a) + toStone(b) + 60) - (q.r ?? 0) * 0.8); };
    const killsOnly = (t: TaleDef): boolean => t.goals.every((g) => g.t === 'kill' && g.count > 1), order: TaleDef[] = [], done = new Set<string>();
    for (const t of book.tales) {
      const w = short(t.id), giver = PEOPLE[t.giver];
      // A hold may be above its country (the Kiln is), and then so is the tale about it.
      const top = Math.max(highest, ...t.goals.map((g) => holdDef(holdOfGoal(g) ?? '')?.level ?? 0));
      if (t.level < lowest || t.level > top) bad(`level: ${w} is level ${t.level}, the region has ${lowest} to ${highest}`);
      if (t.minLevel > t.level || t.level - t.minLevel > 3) bad(`level: ${w} is meant for ${t.level} and offered from ${t.minLevel}`);
      let from: Spot = giver, abroad = false;
      for (const [i, g] of t.goals.entries()) {
        const place = 'area' in g ? g.area : g.t === 'escort' ? g.to : null, hold = holdDef(holdOfGoal(g) ?? ''), to = hold ? hold : g.t === 'explore' && g.at ? { ...spotOf(book.id, g.at), r: g.r } : place ? spot(place) : g.t === 'find' && FINDS[g.id] ? FINDS[g.id]! : g.t === 'talk' ? PEOPLE[g.who ?? (typeof t.ender === 'string' ? t.ender : t.ender.warrior)] : from, d = away(from, to);
        // A look at the country next door is a journey, and meant as one.
        if (to && regionAt(to.x, to.z) !== book.id) abroad = true;
        if (d > TOO_FAR && !abroad) bad(`way: ${w} sends one ${Math.round(d)} m on foot to its goal ${i + 1}`); else if (d > FAR) hint(`way: ${w} sends one ${Math.round(d)} m on foot to its goal ${i + 1}`);
        if (to) from = to;
        const foes = g.t === 'kill' || g.t === 'useOn' ? g.enemies : g.t === 'collect' ? g.from : [], n = goalCountOf(g);
        if (foes.length > 0 && !('inside' in g && g.inside)) {
          const about = place ? (inArea.get(place) ?? []).filter((s) => foes.includes(s.enemy)) : [], one = foes.every((e) => ENEMIES[e].rank !== 'normal');
          if (about.length === 0) bad(`tale: ${w} asks for ${foes.map(short).join(', ')} in ${short(place!)}, and there are none`);
          else if (n > 1 && about.length < Math.min(n + 2, 12)) bad(`tale: ${w} asks for ${n} of ${foes.map(short).join(', ')} in ${short(place!)}, and there are ${about.length}`);
          if (g.t === 'kill' && n > 1 && (n > 12 || n < (one ? 2 : 6))) bad(`tale: ${w} asks for ${n} dead. 6 to 12 of ordinary ones, 1 to 4 elites`);
          if (g.t !== 'kill' && n > 8) bad(`tale: ${w} asks for ${n}. 8 at most`);
          const top = Math.max(...about.map((s) => s.level));
          if (about.length > 0 && Math.min(...about.map((s) => s.level)) > t.level + 2) bad(`level: ${w} is level ${t.level}, and what it asks for is ${top}`);
        }
        if (g.t === 'use') { const have = plan.things.filter((x) => x.id === g.thing).length + liesBelow.filter((x) => x.id === g.thing).length; if (have < Math.min(n + 2, n * 2)) bad(`tale: ${w} asks for ${n} times ${short(g.thing)}, and there are ${have}`); if (n > 10) bad(`tale: ${w} asks for ${n} things. 10 at most`); for (const x of plan.things) if (x.id === g.thing && reachIn(plan.places.get(g.area)!.outline, x.x, x.z) > 1.5) hint(`tale: a ${short(g.thing)} lies far outside of ${short(g.area)}`); }
        if (g.t === 'defend') { if (!plan.things.some((x) => x.id === g.thing)) bad(`tale: ${w} is about ${short(g.thing)}, which is nowhere`); }
        if (g.t === 'defend' || g.t === 'escort') { if (g.waves.length < 1 || g.waves.length > 5 || g.waves.some((v) => v.length < 1 || v.length > 4)) bad(`tale: ${w} has waves nobody would survive or notice`); if (Math.abs(g.level - t.level) > 1) bad(`level: the waves of ${w} are level ${g.level}, the tale is ${t.level}`); }
      }
      const ender = PEOPLE[typeof t.ender === 'string' ? t.ender : t.ender.warrior], home = away(from, ender);
      if (!abroad && home > (typeof t.ender === 'string' && t.ender !== t.giver ? ONWARD : TOO_FAR)) bad(`way: from the last goal of ${w} it is ${Math.round(home)} m to ${ender.name}`); else if (home > FAR) hint(`way: from the last goal of ${w} it is ${Math.round(home)} m to ${ender.name}`);
      for (const a of astray(t)) hint(`way: ${w} says (${a.in}) "${a.said}", and it leads to ${a.but}`);
      // Pay.
      const { gear, choice, goods = {}, coins } = t.rewards, worth = Object.entries(goods).reduce((s, [g, n]) => s + (GOODS[g]!.price || GOODS[g]!.worth * 4) * n, 0);
      for (const p of [...(gear ? [gear] : []), ...(choice ?? [])]) { if (p.ilvl < t.level - 1 || p.ilvl > t.level + 3) bad(`pay: ${w} gives an item of level ${p.ilvl} for a tale of ${t.level}`); if ((p.rarity === 'epic' && !t.hard) || (p.rarity === 'rare' && !t.hard && t.goals.length < 3)) bad(`pay: ${w} gives a ${p.rarity} piece for something that is not hard`); }
      if (choice && (choice.length < 2 || choice.length > 4)) bad(`pay: ${w} offers ${choice.length} pieces to choose from`);
      if (worth > coins * 4 + 60) bad(`pay: the goods ${w} gives are worth ${worth}, and it pays ${coins} in coin`);
      if (t.opens && !Object.values(PEOPLE).some((o) => o.area === t.opens && o.stable)) bad(`way: ${w} opens the stables of ${short(t.opens)}, and there are none`);
      if (t.repeat && (gear || choice)) bad(`pay: ${w} is done again and again, and must not pay in gear`);
    }
    // The thread: one page after the other, never downhill, and each of them waits for the one before it.
    const pages = pagesOf(book.id);
    if (pages.length > 0 && !book.draft.thread) bad('thread: the country has pages, and no words to stand over them (`thread`)');
    pages.forEach((t, i) => {
      const last = pages[i - 1], waits = new Set<string>(), all = (q: TaleDef): void => { for (const a of q.after) if (!waits.has(a)) { waits.add(a); all(TALES[a]!); } }; all(t);
      if (t.page !== i + 1) bad(`thread: ${short(t.id)} is page ${t.page}, and ${i + 1} comes next`);
      if (last && t.level < last.level) bad(`thread: ${short(t.id)} is for ${t.level}, and the page before it for ${last.level}`);
      if (last && !waits.has(last.id)) bad(`thread: ${short(t.id)} does not wait for ${short(last.id)}`);
      if (t.classId || t.repeat || t.group) bad(`thread: ${short(t.id)} is not for everybody`);
    });
    // Chains: nothing waits for itself, and everything hangs together from the first ones on.
    for (let before = -1; before !== done.size;) { before = done.size; for (const t of book.tales) if (!done.has(t.id) && t.after.every((a) => done.has(a) || !a.startsWith(`tale:${book.id}:`))) { done.add(t.id); order.push(t); } }
    for (const t of book.tales) if (!done.has(t.id)) bad(`chain: ${short(t.id)} can never begin`);
    // What waits for a dungeon, and what waits for that.
    const shut = new Set<string>(), closed = new Set<string>();
    for (const t of order) { const d = closedDungeon(t); if (d) closed.add(d); if (d || t.after.some((a) => shut.has(a))) shut.add(t.id); }
    if (shut.size > 0) hint(`chain: ${shut.size} quests are not offered until there is a dungeon called ${[...closed].join(', ')} (${[...shut].map(short).join(', ')})`);
    for (const t of book.tales) for (const a of t.after) { const p = TALES[a]!; if (p.minLevel > t.level) bad(`chain: ${short(t.id)} comes after ${short(a)}, which is for higher levels`); if (killsOnly(t) && killsOnly(p) && !t.repeat) bad(`chain: ${short(a)} and ${short(t.id)} are nothing but killing, one after the other`); }
    const told = book.tales.filter((t) => !t.repeat), dull = told.filter(killsOnly);
    if (told.length >= 6 && dull.length / told.length > 0.15) bad(`tale: ${dull.length} of ${told.length} are nothing but killing (${dull.map((t) => short(t.id)).join(', ')}). 15 in a hundred at most`);
    if (told.length > 0 && !told.some((t) => t.after.length === 0 && t.minLevel <= lowest)) bad('chain: nobody has anything for somebody who has just arrived');
    for (const p of Object.values(book.people)) if (p.board && !book.tales.some((t) => t.giver === p.id && t.repeat)) bad(`tale: nothing is posted on ${short(p.id)}`);
  }

  /** Is there a reason to go everywhere? A named place that nobody is sent to, and a hold that nobody next door minds, might as well not be there. */
  function reasons(): void {
    const goals: (Spot & { r: number })[] = [], wanted = new Set<string>(), minded = new Set<string>();
    for (const t of book.tales) for (const g of t.goals) {
      const hold = holdDef(holdOfGoal(g) ?? ''), found = g.t === 'find' ? FINDS[g.id] : undefined, area = 'area' in g ? g.area : g.t === 'escort' ? g.to : null, place = area ? plan.places.get(area) : undefined;
      const who = g.t === 'escort' ? plan.people.get(g.who) : g.t === 'talk' ? plan.people.get(g.who ?? (typeof t.ender === 'string' ? t.ender : t.giver)) : undefined;
      if (hold) { minded.add(hold.id); goals.push(hold); }
      if (found) goals.push({ x: found.x, z: found.z, r: 0 });
      if (place) { wanted.add(place.row.id); goals.push({ x: place.outline.x, z: place.outline.z, r: place.outline.r }); }
      if (who) goals.push({ x: who.x, z: who.z, r: 0 });
    }
    for (const p of plan.places.values()) if (!p.hub && !wanted.has(p.row.id)) bad(`reason: no quest sends anybody to ${short(p.row.id)}`);
    for (const h of holdsOf(book.id)) if (!minded.has(h.id)) bad(`reason: nobody here wants ${h.name} gone`);
    const s = surveyOf(book.id)!; let all = 0, near = 0;
    for (let x = s.minX; x <= s.maxX; x += 80) for (let z = s.minZ; z <= s.maxZ; z += 80) {
      if (regionAt(x, z) !== book.id || waterAt(x, z) || contSlope(x, z, 4) > 0.9) continue;
      all++; if (goals.some((g) => sq(g.x - x) + sq(g.z - z) < sq(g.r + REASON_M))) near++;
    }
    const share = all > 0 ? near / all : 1, said = `reason: ${Math.round(share * 100)} % of the ground lies within ${REASON_M} m of something a quest wants`;
    if (share < POOR) bad(`${said}, at least ${POOR * 100} % must`); else if (share < WANTED) hint(`${said}, ${WANTED * 100} % would be good`);
  }
  function finished(): void {
    reasons();
    const have = { hubs: Object.keys(draft.hubs).length, areas: Object.keys(draft.areas).length, tales: Object.keys(draft.tales).length, enemies: Object.keys(draft.enemies).length, named: book.named.filter((n) => !n.places).length, tasks: Object.keys(draft.tasks ?? {}).length, vendors: Object.keys(draft.vendors ?? {}).length, group: book.tales.filter((t) => t.group).length, rares: book.named.filter((n) => n.places).length };
    for (const [k, n] of Object.entries(FULL)) if (have[k as keyof typeof have] < n) bad(`size: ${have[k as keyof typeof have]} ${k}, at least ${n} are wanted`);
    const kinds = new Set(book.tales.flatMap((t) => t.goals.map((g) => g.t)));
    for (const k of ['kill', 'collect', 'use', 'talk', 'explore', 'useOn', 'defend', 'escort'] as const) if (!kinds.has(k)) hint(`size: no tale has a goal of the kind "${k}"`);
    for (const f of ['trainer', 'inn', 'stable', 'vendor'] as const) if (!Object.values(book.people).some((p) => p[f])) bad(`size: there is no ${f === 'vendor' ? 'merchant' : f} in the whole region`);
    for (let l = lowest; l <= highest; l++) if (!book.tales.some((t) => !t.repeat && (t.level === l || (t.level === l + 1 && t.minLevel !== undefined && t.minLevel <= l)))) bad(`size: no tale for level ${l}`); // Of that level, or one above it and meant for it as well.
    if (!book.tales.some((t) => t.classId)) hint('size: no tale for a single class');
  }
}
