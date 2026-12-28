import { describe, expect, it, vi } from 'vitest';
import {
  AREA_IDS, INVENTORY_SIZE, emptyGear, AREAS, AURAS, enderOf, GOOD_IDS, GOODS, ITEM_BASES, itemPrice, LESSONS, regionOf, PEOPLE, PERSON_IDS, rollItem, startingKnown, TALE_IDS, TALES, trainerOf, VENDORS, ABILITIES, ENEMIES, CLASS_IDS,
  type InventoryState, type PersonId, type ItemInstance, type TaleOffer, type VendorId, type WireTale,
  RIDE,
} from '@frontier/shared';
import { createTracking } from '../src/ui/tracking.ts';
import { failText } from '../src/ui/logic/errors.ts';
import { bestGood, goodLine, useRefusal } from '../src/ui/logic/goods.ts';
import { horseHint, nextHorseStep, nextValeStep, valeHint, type ValeStepId, type ValeView } from '../src/ui/logic/guideVale.ts';
import { gainsOf, lessonName, lessonRows, newLessons, nextRank, slotLesson } from '../src/ui/logic/lessons.ts';
import { pagesOf, buyRefusal, carried, junkOf, sellGoodQuestion, sellQuestion, takes, waresOf } from '../src/ui/logic/money.ts';
import { verdictOf } from '../src/ui/logic/gear.ts';
import { peopleOnMap, signOfPerson, worthAMark } from '../src/ui/logic/people.ts';
import { markOf, promptText } from '../src/ui/logic/quests.ts';
import { areaBand, countText, goalAbout, goalLines, isErrand, isOnTheWay, isOverMyHead, markOver, nearestGoal, nextAfter, nextOffer, openLine, openPage, rewardWords, waitsForFriends, taleNews, taleStatus, taleTask, waitsForWord, wantedBy, type TaleLog } from '../src/ui/logic/tales.ts';
import { favourite, firstPage, goOn, handInWords, hasHall, paragraphs, talkRows, type TalkRow } from '../src/ui/logic/talk.ts';
import { foeIcon, goodIcon, iconIds, shopIcon } from '../src/ui/icons/index.ts';

const item = (base: string, ilvl: number, rarity: ItemInstance['rarity'] = 'common') => rollItem(base, ilvl, rarity, () => 0.5, `${base}${ilvl}${rarity}`);
const pockets = (o: Partial<InventoryState> = {}): InventoryState => ({ bag: [], gear: emptyGear(), total: {}, coins: 0, goods: {}, ...o });
const wire = (id: string, status: WireTale['status'] = 'active', parts: number[] = [0], goals: WireTale['goals'] = []): WireTale => ({ id: `tale:${id}`, status, parts, goals });
const log = (list: WireTale[] = [], done: string[] = []): TaleLog => ({ log: list, done: new Set(done.map((d) => `tale:${d}`)) });
const tale = (id: string) => TALES[`tale:${id}`]!;

describe('at the counter', () => {
  it('shows food and draughts first, then gear for my class only, by level, in pages', () => {
    for (const v of Object.keys(VENDORS) as VendorId[]) for (const c of CLASS_IDS) {
      const w = waresOf(v, c), kinds = w.map((x) => x.t);
      expect(kinds.lastIndexOf('good')).toBeLessThan(kinds.includes('gear') ? kinds.indexOf('gear') : 99);
      const gear = w.filter((x) => x.t === 'gear');
      for (const g of gear) { expect(ITEM_BASES[g.item.base]!.classes ?? [c]).toContain(c); expect(g.price).toBe(itemPrice(g.item)); }
      expect(gear.map((g) => g.item.ilvl)).toEqual(gear.map((g) => g.item.ilvl).sort((a, b) => a - b));
      expect(w.length).toBeGreaterThan(0);
      // The number keys reach all of it, a page at a time, and nothing is on two pages or on none.
      const pages = pagesOf(w);
      for (const p of pages) { expect(p.wares.length, `${v} ${p.name}`).toBeLessThanOrEqual(9); expect(p.name).not.toMatch(/Infinity|NaN/); }
      expect(pages.flatMap((p) => p.wares)).toEqual(w);
    }
  });
  const bread = waresOf('inn', 'mage')[0]!, blade = waresOf('weapons', 'warrior')[0]!;
  it('gives as many as money and pockets allow, and says why when it is none', () => {
    expect(takes(bread, 5, pockets({ coins: 14 }))).toBe(2);
    expect(takes(bread, 5, pockets({ coins: 9999, goods: { bread: 97 } }))).toBe(2);
    expect(buyRefusal(bread, pockets({ coins: 6 }))).toBeNull();
    expect(buyRefusal(bread, pockets({ coins: 4 }))).toBe('You need 2c more');
    expect(buyRefusal(bread, pockets({ coins: 400, goods: { bread: 99 } }))).toMatch(/more than 99/);
    expect(buyRefusal(blade, pockets({ coins: 9999, bag: Array.from({ length: INVENTORY_SIZE }, (_, i) => item('charm', i)) }))).toBe('Your bag is full');
  });
  it('asks before I sell something better or rare, and never about the rest', () => {
    const worn = pockets({ gear: { ...emptyGear(), mainhand: item('sword', 3) } }), ask = (i: ItemInstance, level = 20): string | null => sellQuestion(i, verdictOf(i, worn, 'warrior', level));
    expect(ask(item('sword', 1))).toBeNull();
    expect(ask(item('sword', 8))).toMatch(/better than what you wear/);
    expect(ask(item('sword', 1, 'rare'))).toMatch(/It is rare/);
    // What my class cannot use is never "better", and neither is what I cannot wear yet.
    expect(ask(item('staff', 8))).toBeNull();
    expect(ask(item('sword', 18), 5)).toBeNull();
    expect(sellGoodQuestion(GOODS.tusk!, 5)).toBeNull();
    expect(sellGoodQuestion(GOODS.potion!, 2)).toMatch(/^Sell 2 of your Healing Draught for 16c\?/);
  });
  it('counts junk, and only junk', () => { expect(junkOf({ tusk: 5, potion: 3, bone: 2 })).toEqual({ n: 7, coins: 5 * GOODS.tusk!.worth + 2 * GOODS.bone!.worth }); });
  it('lays useful things out first', () => { expect(carried({ tusk: 1, bread: 2, potion: 3, fang: 0 }).map((x) => x.def.id)).toEqual(['potion', 'bread', 'tusk']); });
});

describe('eating and drinking', () => {
  it('keeps the best I may use at hand', () => {
    expect(bestGood('food', { bread: 3, trout: 1, stew: 1 }, 2)?.id).toBe('trout');
    expect(bestGood('food', { bread: 3, trout: 1, stew: 1 }, 3)?.id).toBe('stew');
    expect(bestGood('potion', { swift: 4, bark: 1 }, 9)).toBeNull();
    expect(bestGood('potion', { swift: 4, potion: 1 }, 1)?.id).toBe('potion');
  });
  it('says why not', () => {
    const me = { level: 5, combat: false, hurt: true, wait: 0 };
    expect(useRefusal(GOODS.bread!, me)).toBeNull();
    expect(useRefusal(GOODS.bread!, { ...me, combat: true })).toMatch(/in a fight/);
    expect(useRefusal(GOODS.potion!, { ...me, combat: true })).toBeNull();
    expect(useRefusal(GOODS.potion!, { ...me, wait: 31_200 })).toBe('Another draught in 32 sec');
    expect(useRefusal(GOODS.potion!, { ...me, hurt: false })).toBe('You are not hurt');
    expect(useRefusal(GOODS.swift!, { ...me, hurt: false })).toBeNull();
    expect(useRefusal(GOODS.stew!, { ...me, level: 2 })).toMatch(/level 3/);
    expect(useRefusal(GOODS.tusk!, me)).toMatch(/Merchants pay/);
  });
  it('describes every good in one line of the counter', () => { for (const id of GOOD_IDS) if (GOODS[id]!.price > 0) expect(goodLine(GOODS[id]!).length).toBeLessThan(33); });
});

describe('at the trainer', () => {
  it('puts first what I can learn now, then what I cannot pay, and the rest by level', () => {
    const { now, later } = lessonRows('mage', startingKnown('mage'), 5, 50);
    expect(now.map((r) => [r.lesson.abil, r.state])).toEqual([['arcane_blast', 'open'], ['frost_nova', 'open'], ['hush', 'open'], ['meteor', 'coins'], ['firebolt', 'coins']]);
    expect(later.every((r) => r.state === 'level')).toBe(true);
    expect(later.map((r) => r.lesson.level)).toEqual(later.map((r) => r.lesson.level).sort((a, b) => a - b));
    // Every ability once: what comes after the next step does not matter yet.
    expect(new Set([...now, ...later].map((r) => r.lesson.abil)).size).toBe(now.length + later.length);
  });
  it('has nothing left for a master', () => {
    const known = Object.fromEntries(LESSONS.warrior.map((l) => [l.abil, 10])), r = lessonRows('warrior', { ...startingKnown('warrior'), ...known }, 50, 0);
    expect(r.now.length + r.later.length).toBe(0);
  });
  it('says what a rank changes in numbers that really change', () => {
    for (const c of CLASS_IDS) for (const l of LESSONS[c]) if (l.rank > 1) {
      const g = gainsOf(l, { power: 14 + 3 * l.level, done: 1 });
      expect(g.length, l.abil).toBeGreaterThan(0);
      for (const x of g) expect(x.now, `${lessonName(l)} ${x.what}`).not.toBe(x.then);
    }
    expect(lessonName({ abil: 'cleave', rank: 2 })).toBe('Cleave II');
    expect(lessonName({ abil: 'taunt', rank: 1 })).toBe('Taunt');
  });
  it('knows what a new level opens, and does not offer what I already have', () => {
    expect(newLessons('warrior', startingKnown('warrior'), 2).map((l) => l.abil)).toEqual(['shield_bash']);
    expect(newLessons('warrior', { ...startingKnown('warrior'), shield_bash: 1 }, 2)).toEqual([]);
  });
  it('tells a locked button from one that is only waiting for a visit', () => {
    const known = startingKnown('ranger');
    expect(slotLesson('ranger', known, 'volley', 2)).toEqual({ t: 'later', level: 4 });
    expect(slotLesson('ranger', known, 'volley', 4)).toMatchObject({ t: 'now' });
    expect(slotLesson('ranger', known, 'quick_shot', 1)).toBeNull();
    expect(nextRank('ranger', known, 'quick_shot')?.rank).toBe(2);
    expect(nextRank('ranger', { ...known, quick_shot: 10 }, 'quick_shot')).toBeNull();
    expect(failText('untrained', 'Volley', 'Focus', 1, slotLesson('ranger', known, 'volley', 2))).toBe('Your trainer teaches Volley from level 4');
    expect(failText('untrained', 'Volley', 'Focus', 1, slotLesson('ranger', known, 'volley', 6))).toBe('Your trainer can teach you Volley');
  });
});

describe('tales in the log', () => {
  it('says what to do now', () => {
    expect(taleTask(wire('boars', 'active', [3]), tale('boars'), 'mage')).toBe(tale('boars').goals[0]!.label);
    expect(taleTask(wire('boars', 'ready', [8]), tale('boars'), 'mage')).toBe(`Return to ${PEOPLE.odo.name}`);
    // An errand is ready from the start: it is about going there, not about coming back.
    expect(isErrand(tale('welcome'))).toBe(true);
    expect(taleTask(wire('welcome', 'ready'), tale('welcome'), 'mage')).toBe(tale('welcome').goals[0]!.label);
    // Nobody returns to somebody he has never met; and where the quest has words of its own for the last way, they stand there.
    expect(taleTask(wire('orders', 'ready', [4]), tale('orders'), 'mage')).toBe(`Go and see ${PEOPLE.hobb.name}`);
    expect(taleTask(wire('bees', 'ready', [1, 0]), tale('bees'), 'mage')).toBe('Carry the basket to Dilys Cobb'); expect([tale('bees'), tale('welcome'), tale('boars'), tale('assessor')].map(isOnTheWay)).toEqual([true, true, false, false]);
  });
  it('counts, and leaves out the count of one', () => {
    expect(countText(openLine(wire('boglings', 'active', [3]), tale('boglings')))).toBe('3/6');
    expect(countText(goalLines(tale('greymaw'))[0]!)).toBe('');
    expect(goalLines(tale('boglings'), [11])[0]).toMatchObject({ have: 6, done: true });
  });
  it('knows whom and what it still needs', () => {
    expect([...wantedBy(wire('boglings', 'active', [2]), tale('boglings')).foes]).toEqual(['bogling', 'bogling_caller']);
    expect([...wantedBy(wire('code', 'active', [0]), tale('code')).foes]).toEqual(['levyman', 'levy_bow']);
    expect([...wantedBy(wire('eggs', 'active', [0]), tale('eggs')).things]).toEqual(['egg_sac']);
    expect(wantedBy(wire('boglings', 'ready', [10]), tale('boglings')).foes.size).toBe(0);
    // Whoever has been sent for hides is after what is on them, not after a name.
    expect([...wantedBy(wire('gloves', 'active', [1, 0, 0]), tale('gloves')).hides ?? []]).toEqual(['thin_hide']); expect(wantedBy(wire('gloves', 'active', [4, 0, 0]), tale('gloves')).hides).toBeUndefined();
  });
  it('picks the nearest of several places from where I am now', () => {
    const goals = [{ x: 100, z: 0, r: 5 }, { x: 0, z: 40, r: 5 }];
    expect(nearestGoal(goals, 0, 0)).toBe(goals[1]);
    expect(nearestGoal(goals, 90, 0)).toBe(goals[0]);
    expect(nearestGoal([], 0, 0)).toBeNull();
  });
  it('turns changes of the log into news, once each', () => {
    const a = log([wire('boars', 'active', [2]), wire('welcome', 'ready')]);
    expect(taleNews(a, a)).toEqual([]);
    expect(taleNews(a, log([wire('boars', 'active', [3]), wire('welcome', 'ready')]))).toMatchObject([{ t: 'progress', line: { have: 3, of: goalLines(tale('boars'))[0]!.of } }]);
    expect(taleNews(a, log([wire('boars', 'ready', [8]), wire('welcome', 'ready')])).map((n) => n.t)).toEqual(['ready']);
    expect(taleNews(a, log([wire('boars', 'active', [2])], ['welcome'])).map((n) => n.t)).toEqual(['done']);
    // Given up: gone, but not done. Nobody says well done.
    expect(taleNews(a, log([wire('boars', 'active', [2])]))).toEqual([]);
    expect(taleNews(log(), a).map((n) => n.t)).toEqual(['taken', 'taken']);
    // Done long ago is no news on arrival.
    expect(taleNews(log(), log([], ['welcome']))).toEqual([]);
  });
  it('names the whole reward', () => { expect(rewardWords(tale('powder'))).toEqual([`+${tale('powder').rewards.xp} experience`, expect.stringMatching(/c$|s/), '3 × Healing Draught']); });
  it('knows the ground by its levels', () => { expect([areaBand('larkwell'), areaBand('webwood')]).toEqual(['Safe ground', 'Levels 7 to 8']); });
});

describe('what people want', () => {
  it('works out the mark of somebody I cannot see', () => {
    expect(markOver('alda', log(), 1, 'mage')).toBe('offer');
    expect(markOver('hobb', log([wire('welcome', 'ready')]), 1, 'mage')).toBe('ready');
    expect(markOver('hobb', log(), 1, 'mage')).toBe('');
    expect(markOver('hobb', log([], ['welcome']), 1, 'mage')).toBe('offer');
    // Every class has a trainer of its own.
    expect(markOver('quillon', log([wire('lesson', 'ready')]), 1, 'mage')).toBe('ready');
    expect(markOver('ysolde', log([wire('lesson', 'ready')]), 1, 'mage')).toBe('');
    expect(markOver('elsbeth', log([wire('spinners', 'active', [1]), wire('eggs', 'active', [1])], ['warden']), 5, 'mage')).toBe('active');
  });
  it('shows only people of places I have been to, or who have spoken to me', () => {
    const v = { seen: new Set(['larkwell'] as const), met: new Set<never>(), tales: log(), level: 1, classId: 'ranger' as const };
    const ids = peopleOnMap(v).map((p) => p.id);
    expect(ids).toContain('alda');
    expect(ids).not.toContain('jory');
    expect(peopleOnMap({ ...v, met: new Set(['jory'] as const) }).map((p) => p.id)).toContain('jory');
    expect(peopleOnMap(v).filter((p) => p.sign === 'train').map((p) => p.id)).toEqual([trainerOf('ranger')]);
    expect(worthAMark({ id: 'pip', mark: '', sign: '' })).toBe(false);
  });
  it('trusts my own log over an old answer, and the person over the log about where I am', () => {
    const offer = (id: string, status: TaleOffer['status']): TaleOffer => ({ id: `tale:${id}`, status });
    expect(taleStatus(offer('boars', 'available'), log([wire('boars', 'active', [0])]), true)).toBe('active');
    expect(taleStatus(offer('boars', 'active'), log(), true)).toBe('available');
    expect(taleStatus(offer('boars', 'ready'), log([], ['boars']), true)).toBeNull();
    // Alda gave it; Hobb wants to hear it. In my log it is ready, but not for her.
    expect(taleStatus(offer('welcome', 'active'), log([wire('welcome', 'ready')]), true)).toBe('active');
    expect(taleStatus(offer('welcome', 'ready'), log([wire('welcome', 'ready')]), true)).toBe('ready');
  });
  it('believes a fresh answer before the log has caught up with it', () => {
    // I have just said yes, or given up: the server answers first, and sends the new log at the end of the same tick.
    expect(taleStatus({ id: 'tale:boars', status: 'active' }, log(), false)).toBe('active');
    expect(taleStatus({ id: 'tale:boars', status: 'available' }, log([wire('boars', 'active', [2])]), false)).toBe('available');
  });
  it('reads marks and prompts off what the server says', () => {
    const e = { kind: 'object', def: 'seed_sack', name: 'Seed Sack', lootable: false, meta: { use: 'work', prompt: 'Pick up the seed sack' } };
    expect(markOf(e, false, false)).toBe('hand');
    expect(markOf({ ...e, meta: { use: null } }, false, false)).toBe('');
    expect(promptText(e)).toBe('Pick up the seed sack');
    expect(promptText({ ...e, kind: 'npc', name: 'Pip', meta: { use: 'talk' } })).toBe('Talk to Pip');
  });
});

describe('a conversation', () => {
  const rows = (offers: [string, TaleOffer['status']][], services: ('trade' | 'train' | 'rest' | 'travel')[] = []): TalkRow[] => talkRows(offers.map(([id, status]) => ({ offer: { id, status }, status })), services);
  it('opens on the page when one tale is all there is, and in the hall otherwise', () => {
    expect(firstPage(rows([['a', 'available']]))).toBe('a');
    expect(firstPage(rows([['a', 'active']]))).toBe('a');
    expect(firstPage(rows([['a', 'available']], ['trade']))).toBeNull();
    expect(firstPage(rows([['a', 'available'], ['b', 'level']]))).toBeNull();
    // Somebody comes back with what was asked: that is what they came for, whatever else there is to talk about.
    expect(firstPage(rows([['a', 'ready']], ['trade']))).toBe('a');
    expect(firstPage(rows([['a', 'ready'], ['b', 'available']]))).toBe('a');
    expect(firstPage(rows([['a', 'ready'], ['b', 'ready']]))).toBeNull();
    expect(firstPage(rows([], ['trade']))).toBeNull();
    expect([hasHall(rows([['a', 'ready']])), hasHall(rows([['a', 'ready']], ['trade'])), hasHall(rows([['a', 'ready'], ['b', 'level']]))]).toEqual([false, true, true]);
    expect(firstPage(rows([]))).toBeNull();
  });
  it('lists what is urgent first, then what they are there for', () => {
    expect(rows([['a', 'level'], ['b', 'active'], ['c', 'available'], ['d', 'ready']], ['trade', 'rest']).map((r) => (r.t === 'tale' ? r.id : r.t === 'service' ? r.what : r.say))).toEqual(['d', 'c', 'b', 'a', 'trade', 'rest']);
  });
  it('lets Enter do the useful thing', () => {
    expect(favourite(rows([['a', 'available']], ['trade']))).toBe(0);
    expect(favourite(rows([['a', 'active']], ['trade']))).toBe(1);
    expect(favourite(rows([['a', 'active']]))).toBe(0);
  });
  it('goes on to the next thing, back to the hall, or ends', () => {
    expect(goOn(rows([['a', 'active'], ['b', 'available']]))).toEqual({ page: 'b' });
    expect(goOn(rows([['b', 'available'], ['c', 'available']]))).toEqual({ page: null });
    expect(goOn(rows([['a', 'available']], ['train']))).toEqual({ page: 'a' });
    expect(goOn(rows([['a', 'active']], ['trade']))).toBe('bye');
    expect(goOn(rows([['a', 'active']]))).toBe('bye');
    expect(goOn(rows([]))).toBe('bye');
  });
  it('walks the first errands of Briarvale from Alda to the trainer', () => {
    let me = log();
    const at = (who: string): TalkRow[] => talkRows(TALE_IDS.flatMap((id) => {
      const d = TALES[id]!, mine = me.log.find((t) => t.id === id), ends = enderOf(d, 'mage') === who;
      const status = mine ? (ends ? mine.status : d.giver === who ? 'active' : null) : d.giver === who && !me.done.has(id) && d.minLevel <= 1 && d.after.every((a) => me.done.has(a)) ? 'available' : null;
      return status ? [{ offer: { id, status }, status: taleStatus({ id, status }, me, true) }] : [];
    }), who === 'quillon' ? ['train'] : []);
    expect(firstPage(at('alda'))).toBe('tale:welcome');
    me = log([wire('welcome', 'ready')]);
    expect(goOn(at('alda'))).toBe('bye');
    expect(firstPage(at('hobb'))).toBe('tale:welcome');
    me = log([], ['welcome']);
    expect(goOn(at('hobb'))).toEqual({ page: 'tale:lesson' });
    me = log([wire('lesson', 'ready')], ['welcome']);
    expect(goOn(at('hobb'))).toBe('bye');
    expect(firstPage(at('quillon'))).toBe('tale:lesson');
    expect(favourite(at('quillon'))).toBe(0);
    // Taught, and back to Alda: the book.
    me = log([], ['welcome', 'lesson']);
    expect(firstPage(at('alda'))).toBe('tale:farm');
  });
  it('does not call after anybody what is two levels below him, and still has it for whoever asks', () => {
    const t = TALES['tale:seed']!, me = log([], ['welcome', 'lesson', 'farm']);
    expect(markOver('marta', me, t.level + 1, 'mage')).toBe('offer'); expect(markOver('marta', me, t.level + 2, 'mage')).toBe('');
    // The next page is for whoever comes by, however tall.
    expect(markOver('odo', me, t.level + 2, 'mage')).toBe('offer');
    const past = rows([['a', 'past'], ['b', 'available']]);
    expect(past.map((r) => (r.t === 'tale' ? r.id : ''))).toEqual(['b', 'a']); expect(goOn(rows([['a', 'past']]))).toBe('bye'); expect(firstPage(rows([['a', 'past']]))).toBe('a');
  });
  it('knows whom to see next when nobody has asked for anything: from the last page to the coach, and off it', () => {
    const vale = Object.values(TALES).filter((t) => t.region === null && (!t.classId || t.classId === 'mage')).map((t) => t.id.slice(5)), but = (...x: string[]) => log([], vale.filter((v) => !x.includes(v)));
    expect(nextOffer(but('road', 'nineteen'), 10, 'mage', null, PEOPLE.alda.x, PEOPLE.alda.z)?.id).toBe('tale:road'); expect(nextOffer(but(), 11, 'mage', null, 0, 0)).toBeNull();
    const state = { quests: { log: [] }, tales: but(), zone: 'briarvale', me: { name: 'Una', level: 11, x: 0, z: 0 }, entities: new Map() } as Record<string, unknown>;
    const t = createTracking({ g: { state }, on: () => {} } as unknown as Parameters<typeof createTracking>[0]);
    expect(t.followed).toMatchObject({ asks: true, name: 'The Coach to Hollowdown', d: { giver: 'bram' } });
    const g = PEOPLE['hollowdown:garrod' as PersonId]; state.zone = 'continent'; state.me = { name: 'Una', level: 11, x: g.x + 3, z: g.z };
    // Off the coach it is Garrod, three steps away, with the first page of that country's thread. The box he has comes after it.
    expect(t.followed).toMatchObject({ asks: true, d: { giver: g.id, page: 1 } });
    // Work in the log that is for him comes first.
    state.tales = log([wire('hollowdown:to_the_fold', 'ready')], vale); expect(t.followed?.id).toBe('tale:hollowdown:to_the_fold');
  });
  it('sends nobody over the border while his own country has work for him, and goes by who stands there and not by whose book it is in', () => {
    const land = (r: string) => Object.values(TALES).filter((t) => regionOf(t.giver) === r), abroad = (t: { ender: unknown }): boolean => regionOf(t.ender as string) !== 'sallowfen', me = (left: (t: (typeof TALES)[string]) => boolean) => log([], Object.values(TALES).filter((t) => !left(t)).map((t) => t.id.slice(5)));
    const ansel = PEOPLE['sallowfen:ansel' as PersonId], out = land('sallowfen').filter((t) => abroad(t) && !t.after.length && t.minLevel <= 16)[0]!, from = PEOPLE[out.giver];
    const first = nextOffer(me((t) => regionOf(t.giver) === 'sallowfen'), 16, 'mage', 'sallowfen', from.x, from.z)!; expect(abroad(first), first.name).toBe(false); expect(ansel).toBeDefined();
    expect(nextOffer(me((t) => t === out), 16, 'mage', 'sallowfen', from.x, from.z)?.id).toBe(out.id);
    // Joan stands in Hollowdown, and what she has is written in the book of the fen.
    expect(nextOffer(me((t) => t.id === 'tale:sallowfen:further_down'), 12, 'mage', 'hollowdown', 0, 0)?.giver).toBe('hollowdown:joan');
  });
  it('leads somebody alone to what he can do by himself first, and to somebody with more of that rather than to a camp of the Host', () => {
    const at = PEOPLE['sallowfen:nib' as PersonId], w = (id: string, x: number) => ({ ...wire(`sallowfen:${id}`, 'active'), goals: [{ x: at.x + x, z: at.z, r: 5 }] }), followed = (party: unknown, ...t: ReturnType<typeof w>[]) => createTracking({ g: { state: { quests: { log: [] }, tales: log(t, Object.values(TALES).filter((q) => q.page && q.region === 'sallowfen').map((q) => q.id.slice(5))), zone: 'continent', party, ways: new Set(), me: { name: 'Una', level: 15, x: at.x, z: at.z }, entities: new Map() } }, on: () => {} } as unknown as Parameters<typeof createTracking>[0]).followed?.id;
    expect(followed(null, w('one_to_ten', 60), w('hurry', 300))).toBe('tale:sallowfen:hurry'); expect(followed({ members: [] }, w('one_to_ten', 60), w('hurry', 300))).toBe('tale:sallowfen:one_to_ten'); expect(followed(null, w('one_to_ten', 60))).toMatch(/^next:tale:sallowfen:/);
  });
  it('begins with the page when whoever has it stands in the same place, and with the work of the place when the page is elsewhere', () => {
    const at = (who: string) => PEOPLE[`sallowfen:${who}` as PersonId], to = (level: number, x: number, z: number, ...done: string[]) => createTracking({ g: { state: { quests: { log: [] }, tales: log([], done.map((d) => `sallowfen:${d}`)), zone: 'continent', party: null, ways: new Set(), me: { name: 'Una', level, x, z }, entities: new Map() } }, on: () => {} } as unknown as Parameters<typeof createTracking>[0]).followed;
    const nib = at('nib'), square = { x: (nib.x + at('marget').x * 3) / 4, z: (nib.z + at('marget').z * 3) / 4 };
    expect(to(12, square.x, square.z)?.id).toBe('next:tale:sallowfen:arrivals');
    // The next one is out on the island: first what Reedwick has to do.
    const first = to(14, square.x, square.z, 'arrivals', 'riding_lights', 'false_lights')!; expect(first.kind === 'tale' && first.d.page).toBeFalsy();
  });
  it('points at work that is for one when one joins, however the log comes in, and afterwards at what one has just been given', () => {
    let clock = 1000; const now = vi.spyOn(performance, 'now').mockImplementation(() => clock), heard: Record<string, () => void> = {};
    const state = { quests: { log: [] }, tales: log([]), zone: 'briarvale', me: { name: 'Una', level: 6, x: 170, z: 71 }, entities: new Map() } as Record<string, unknown>;
    const t = createTracking({ g: { state }, on: (e: string, f: () => void) => { heard[e] = f; } } as unknown as Parameters<typeof createTracking>[0]);
    // The last piece of the log is for level nine or ten by now, and near.
    clock += 300; state.tales = log([wire('short', 'ready'), wire('lake', 'active'), wire('sashes', 'active'), wire('words', 'active')], ['welcome', 'lesson', 'farm']); heard['local:tales']!();
    expect(['tale:short', 'tale:lake']).toContain(t.followed?.id);
    clock += 60_000; state.tales = log([wire('short', 'ready'), wire('lake', 'active'), wire('sashes', 'active'), wire('words', 'active'), wire('nets', 'active')], ['welcome', 'lesson', 'farm']); heard['local:tales']!();
    expect(t.followed?.id).toBe('tale:nets');
    now.mockRestore();
  });
  it('leads whoever is new to Alda first, whoever stands nearer, and an errand on the way does not turn the arrow round', () => {
    let clock = 1000; const now = vi.spyOn(performance, 'now').mockImplementation(() => clock), heard: Record<string, () => void> = {}, pip = PEOPLE.pip, bet = PEOPLE.bet, hesk = PEOPLE.hesk, alda = PEOPLE.alda;
    const state = { quests: { log: [] }, tales: log([]), zone: 'briarvale', me: { name: 'Una', level: 1, x: pip.x + 1, z: pip.z }, entities: new Map() } as Record<string, unknown>;
    const t = createTracking({ g: { state }, on: (e: string, f: () => void) => { heard[e] = f; } } as unknown as Parameters<typeof createTracking>[0]);
    expect(t.followed).toMatchObject({ asks: true, d: { giver: 'alda' } }); expect(markOver('pip', log([]), 1, 'mage')).toBe('');
    // At the charcoal burners', on the way to the lake: what Bet asks is for the reeve, at home, and further than the lake.
    const lake = { ...wire('lake', 'ready'), goals: [{ x: hesk.x, z: hesk.z, r: 4 }] }, bowls = { ...wire('crossed_out', 'ready'), goals: [{ x: alda.x, z: alda.z, r: 4 }] }, before = ['welcome', 'lesson', 'farm', 'boars', 'seed', 'bees', 'windfalls', 'trapper', 'snares'];
    state.me = { name: 'Una', level: 5, x: bet.x, z: bet.z }; state.tales = log([lake], before); heard['local:tales']!(); expect(t.followed?.id).toBe('tale:lake');
    clock += 60_000; state.tales = log([lake, bowls], before); heard['local:tales']!(); expect(t.followed?.id).toBe('tale:lake');
    now.mockRestore();
  });
  it('does not send one home over the hill while there is work next door, and home at once when home is near', () => {
    let clock = 1000; const now = vi.spyOn(performance, 'now').mockImplementation(() => clock), heard: Record<string, () => void> = {}, hobb = PEOPLE.hobb;
    const before = ['welcome', 'lesson', 'farm', 'boars', 'seed', 'bees', 'windfalls', 'trapper', 'snares', 'lake'], smoke = { ...wire('signal', 'active'), goals: [{ x: 186, z: -80, r: 6 }] };
    const sashes = (status: 'active' | 'ready') => ({ ...wire('sashes', status), goals: status === 'ready' ? [{ x: hobb.x, z: hobb.z, r: 4 }] : [{ x: 184, z: -149, r: 6 }] });
    const after = (x: number, z: number): string | undefined => {
      const state = { quests: { log: [] }, tales: log([smoke, sashes('active')], before), zone: 'briarvale', me: { name: 'Una', level: 8, x, z }, entities: new Map() } as Record<string, unknown>;
      const t = createTracking({ g: { state }, on: (e: string, f: () => void) => { heard[e] = f; } } as unknown as Parameters<typeof createTracking>[0]);
      clock += 60_000; t.follow('tale:sashes'); state.tales = log([smoke, sashes('ready')], before); heard['local:tales']!(); return t.followed?.id;
    };
    expect(after(184, -149)).toBe('tale:signal'); expect(after(hobb.x, hobb.z - 90)).toBe('tale:sashes');
    now.mockRestore();
  });
  it('puts a better thing on when it is handed over, says so, and leaves the plain way beside it', () => {
    expect(handInWords(false, true)).toEqual({ main: 'Hand it in and put it on', wears: true, plain: 'Hand it in' });
    expect(handInWords(false, false)).toEqual({ main: 'Hand it in', wears: false, plain: null }); expect(handInWords(true, false).main).toBe('I came as asked');
  });
  it('leads round the bounds: the nearest work first, then to whoever has the next page', () => {
    const done = (...d: string[]) => log([], d);
    expect(openPage(done('welcome'), 1)).toBeNull(); expect(openPage(done('welcome', 'lesson'), 1)?.id).toBe('tale:farm');
    expect(openPage(log([wire('farm', 'ready')], ['welcome', 'lesson']), 1)).toBeNull();
    expect(openPage(done('welcome', 'lesson', 'farm', 'boars'), 2)).toBeNull(); expect(openPage(done('welcome', 'lesson', 'farm', 'boars', 'seed'), 2)?.giver).toBe('odo');
    // Somebody from before the book: on from where he has got to.
    expect(openPage(done('welcome', 'lesson', 'farm', 'boars', 'seed', 'wolves', 'trapper', 'snares'), 5)?.id).toBe('tale:lake');
    // He has a later page already and has outgrown this one: nobody calls him back to the orchard, on the ground or on the board.
    expect(openPage(done('welcome', 'lesson', 'farm', 'boars', 'seed', 'trapper'), 5)).toBeNull(); expect(markOver('odo', done('welcome', 'lesson', 'farm', 'boars', 'seed', 'trapper'), 5, 'mage')).not.toBe('offer'); expect(markOver('odo', done('welcome', 'lesson', 'farm', 'boars', 'seed'), 5, 'mage')).toBe('offer');
    // Taken on when it was for level six, and for level eight by now: it waits in the log, and the arrow does not go there by itself.
    expect(isOverMyHead({ d: TALES['tale:sashes']!, ready: false }, 6)).toBe(true); expect(isOverMyHead({ d: TALES['tale:sashes']!, ready: true }, 6)).toBe(false); expect(isOverMyHead({ d: TALES['tale:sashes']!, ready: false }, 7)).toBe(false);
    // From before there was a book, and past the orchard and the wood: not back there, but to the lake.
    expect(openPage(done('welcome', 'lesson', 'farm', 'boars', 'seed', 'sacks', 'wolves'), 6)?.id).toBe('tale:lake'); expect(openPage(done('welcome', 'lesson', 'farm', 'boars', 'seed', 'sacks', 'wolves'), 8)?.id).toBe('tale:quarry');
    const at = (id: string, x: number, ready = false) => ({ id, ready, goals: [{ x, z: 0, r: 10 }] });
    expect(nextAfter([at('far, and done', 300, true), at('next door', 60)], 0, 0)?.id).toBe('next door'); expect(nextAfter([at('a', 100), at('b', 110, true)], 0, 0)?.id).toBe('b'); expect(nextAfter([], 0, 0)).toBeNull();
    // Behind the wall is next door only for a crow.
    expect(nextAfter([at('over the wall', 60), at('down the road', 100)], 0, 0, (t) => (t.id === 'over the wall' ? 420 : null))?.id).toBe('down the road');
  });
  it('leads somebody alone past a camp of the Host while there is other work, and there at once when he has company', () => {
    const all = Object.values(TALES).filter((d) => d.region === 'elderwood'), camp = all.find((d) => d.goals.some((g) => g.t === 'hold') && !d.group)!, two = all.find((d) => d.group === 2)!, plain = all.find((d) => !d.hard && d.level === camp.level && d.giver !== camp.giver && !isErrand(d) && !d.classId)!, open = { ready: false };
    expect(waitsForFriends({ d: camp, ...open }, camp.level, true)).toBe(true); expect(waitsForFriends({ d: camp, ...open }, camp.level, false)).toBe(false); expect(waitsForFriends({ d: camp, ready: true }, camp.level, true), 'done is done').toBe(false);
    expect([2, 3, 4].map((up) => waitsForFriends({ d: camp, ...open }, camp.level + up, true))).toEqual([true, true, false]); expect([1, 2].map((up) => waitsForFriends({ d: two, ...open }, two.level + up, true))).toEqual([true, false]); expect(waitsForFriends({ d: plain, ...open }, 1, true)).toBe(false);
    // Hard, and neither a camp nor written for two: it waits as long as one for two does. A page of the thread never waits for that.
    const hard = Object.values(TALES).find((d) => d.hard && !d.page && !d.group && !d.goals.some((g) => g.t === 'hold' || 'inside' in g))!, page = Object.values(TALES).find((d) => d.hard && d.page && !d.group && !d.goals.some((g) => g.t === 'hold' || 'inside' in g))!;
    expect([0, 1, 2].map((up) => waitsForFriends({ d: hard, ...open }, hard.level + up, true))).toEqual([true, true, false]); expect(waitsForFriends({ d: hard, ...open }, hard.level, false)).toBe(false); expect(waitsForFriends({ d: page, ...open }, page.level, true)).toBe(false);
    // In the log: the camp is next door, the other work is half a kilometre off.
    const heard: Record<string, () => void> = {}, here = PEOPLE[camp.giver], near = { x: here.x + 20, z: here.z, r: 6 }, far = { x: here.x + 500, z: here.z, r: 6 }, now = vi.spyOn(performance, 'now').mockImplementation(() => (clock += 20)); let clock = 60_000;
    const start = (party: unknown, ...tasks: { id: string; goals: unknown[] }[]): string | undefined => {
      const state = { quests: { log: [] }, tales: log(tasks.map((t) => ({ id: t.id, status: 'active', parts: TALES[t.id]!.goals.map(() => 0), goals: t.goals })) as never, []), zone: 'continent', party, classId: 'warrior', me: { name: 'Una', level: camp.level, x: here.x, z: here.z }, entities: new Map() };
      return createTracking({ g: { state }, on: (e: string, f: () => void) => { heard[e] = f; } } as unknown as Parameters<typeof createTracking>[0]).followed?.id;
    };
    expect(start(null, { id: camp.id, goals: [near] }, { id: plain.id, goals: [far] })).toBe(plain.id); expect(start({ members: [], leading: true }, { id: camp.id, goals: [near] }, { id: plain.id, goals: [far] })).toBe(camp.id);
    now.mockRestore();
    // And nobody is sent across the country to hear of one, as long as somebody has something else.
    const done = new Set(all.filter((d) => d !== camp && d !== plain).map((d) => d.id)), me = { log: [], done } as unknown as Parameters<typeof nextOffer>[0];
    expect(nextOffer(me, camp.level, 'warrior', 'elderwood', here.x, here.z, Infinity, false)?.id).toBe(camp.id); expect(nextOffer(me, camp.level, 'warrior', 'elderwood', here.x, here.z, Infinity, true)?.id).toBe(plain.id);
    done.add(plain.id); expect(nextOffer(me, camp.level, 'warrior', 'elderwood', here.x, here.z, Infinity, true)?.id, 'there is nothing else').toBe(camp.id);
  });
  it('breaks a speech where its writer did', () => { expect(paragraphs('One.\n\nTwo. \n\n')).toEqual(['One.', 'Two.']); });
});

describe('first steps in Briarvale', () => {
  const fresh = (): ValeView => ({ walked: 0, talked: false, tales: 0, ready: 0, hunts: 0, told: 0, kills: 0, foeNear: false, lootNear: false, looted: false, lessons: 0, learned: false, junk: 0, traded: false, vein: null, took: false });
  it('leads from the first step to the first sale', () => {
    const v = fresh(), done = new Set<ValeStepId>(), seen: (ValeStepId | null)[] = [], say = () => { const s = nextValeStep(v, done); if (s !== seen.at(-1)) seen.push(s); };
    say(); v.walked = 9; say(); v.talked = true; say(); v.tales = 1; say(); v.told = 1; say();
    v.hunts = 1; v.foeNear = true; say(); v.kills = 1; say(); v.lootNear = true; say(); v.looted = true; v.lootNear = false; say();
    v.hunts = 0; v.ready = 1; say(); v.ready = 0; v.told = 2; say(); v.lessons = 1; say(); v.learned = true; v.lessons = 0; say(); v.junk = 6; say(); v.traded = true; say();
    expect(seen).toEqual(['walk', 'talk', 'accept', 'follow', null, 'fight', null, 'loot', null, 'handin', null, 'trainer', null, 'junk', null]);
  });
  it('tells whoever is old enough that there are horses, where they are sold, and with which key one gets on, until he has sat on one', () => {
    const v = { level: RIDE.level, owns: false, sellerNear: false, rode: false };
    expect(nextHorseStep(v)).toBeNull(); expect(nextHorseStep({ ...v, sellerNear: true })).toBe('sells'); expect(nextHorseStep({ ...v, sellerNear: true, level: RIDE.level - 1 })).toBeNull();
    expect(nextHorseStep({ ...v, owns: true })).toBe('ride'); expect(nextHorseStep({ ...v, owns: true, rode: true })).toBeNull();
    expect(horseHint('sells', PEOPLE.hettie.name).text).toMatch(/^Hettie Strang sells them, from 15 silver/); expect(horseHint('ride').text).toContain('{ride}');
    // Somebody sends one there: Alda, once one has the level, and Hettie stands nearer than the coach.
    const horse = TALES['tale:horse']!; expect(horse).toMatchObject({ giver: 'alda', ender: 'hettie', minLevel: RIDE.level }); expect(isErrand(horse)).toBe(true);
    const far = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z); expect(far(PEOPLE.alda, PEOPLE.hettie)).toBeLessThan(far(PEOPLE.alda, PEOPLE.bram) / 3);
  });
  it('names on the card what the arrow goes to, and not the first of several', () => {
    const boars = PEOPLE.dilys, tale = wire('windfalls', 'active', [1, 0]), def = TALES['tale:windfalls']!;
    expect(openLine(tale, def).label).toBe(def.goals[0]!.label); expect(openLine(tale, def, 1)).toMatchObject({ label: def.goals[1]!.label, have: 0, of: 2 }); expect(openLine(wire('windfalls', 'active', [1, 2]), def, 1).label).toBe(def.goals[0]!.label);
    expect(goalAbout(tale, def, 'orchard_goat')).toBe(1); expect(goalAbout(tale, def, 'boar')).toBe(0); expect(goalAbout(tale, def, 'wolf')).toBeUndefined();
    const goat = { id: 7, kind: 'enemy', def: 'orchard_goat', level: 3, hostile: true, state: 'idle', x: boars.x + 6, z: boars.z, meta: {} };
    const state = { quests: { log: [] }, tales: log([{ ...tale, goals: [{ x: boars.x + 30, z: boars.z, r: 8, g: 0 }, { x: boars.x + 60, z: boars.z, r: 8, g: 1 }] }], ['welcome', 'lesson', 'farm', 'boars', 'seed', 'bees']), zone: 'briarvale', me: { name: 'Una', level: 4, x: boars.x, z: boars.z }, entities: new Map() } as Record<string, unknown>;
    const t = createTracking({ g: { state }, on: () => {} } as unknown as Parameters<typeof createTracking>[0]);
    expect(t.at(t.followed!)).toBe(0); (state.entities as Map<number, unknown>).set(7, goat); expect(t.aim(t.followed!)).toMatchObject({ x: goat.x, z: goat.z }); expect(t.at(t.followed!)).toBe(1);
  });
  it('says that somebody who is to be walked home waits for a word', () => {
    const walk = TALES['tale:wolves']!, sat = [4, 1, 1, 1, 0, 0];
    expect(waitsForWord(wire('wolves', 'active', sat), walk)).toBe('Somebody\'s Dog'); expect(waitsForWord(wire('wolves', 'active', [2, 0, 0, 0, 0, 0]), walk)).toBeNull(); expect(waitsForWord(wire('wolves', 'ready', sat), walk)).toBeNull();
  });
  it('says once what a vein is for, when one stands before it, and never to somebody who has taken from one', () => {
    const v = { ...fresh(), walked: 9, talked: true, tales: 1, vein: 'Red Bloom' }, done = new Set<ValeStepId>();
    expect(nextValeStep(v, done)).toBe('follow'); expect(nextValeStep({ ...v, told: 1 }, done)).toBe('take'); expect(nextValeStep({ ...v, told: 1, lootNear: true }, done)).toBe('loot'); expect(nextValeStep({ ...v, told: 1, vein: null }, done)).toBeNull();
    expect(nextValeStep({ ...v, told: 1, took: true }, done)).toBeNull(); expect(nextValeStep({ ...v, told: 1 }, done)).toBeNull(); expect(valeHint('take', 'mage', 'Nettle Fibre').title).toBe('Nettle Fibre');
  });
  it('does not explain accepting to somebody who has', () => { expect(nextValeStep({ ...fresh(), walked: 9, tales: 1 }, new Set())).toBe('follow'); });
  it('only mentions keys it knows how to draw, and names people as they are called', () => {
    for (const s of ['walk', 'talk', 'accept', 'follow', 'fight', 'loot', 'handin', 'trainer', 'junk', 'take'] as const) for (const m of valeHint(s, 'mage').text.matchAll(/\{(\w+)\}/g)) expect(['walk', 'turn', 'interact', 'targetNext', 'slots', 'map', 'enter', 'stores']).toContain(m[1]);
    expect(valeHint('trainer', 'mage').text).toContain(PEOPLE.quillon.name);
  });
});

describe('pictures', () => {
  const all = (f: Parameters<typeof iconIds>[0]) => new Set(iconIds(f));
  it('has one for everything in Briarvale', () => {
    for (const id of GOOD_IDS) expect(goodIcon(id), id).not.toMatch(/unknown/);
    for (const id of GOOD_IDS) if (!id.includes(':')) expect(all('gd'), id).toContain(id);
    for (const id of AREA_IDS) expect(all('ar'), id).toContain(id);
    for (const id of Object.keys(VENDORS) as VendorId[]) expect(shopIcon(id), id).not.toMatch(/unknown/);
    for (const id of PERSON_IDS) { const s = signOfPerson(PEOPLE[id], null); if (s) expect(all('sv'), id).toContain(s); }
    for (const s of ['trade', 'train', 'rest', 'travel']) expect(all('sv')).toContain(s);
    for (const id of Object.keys(ENEMIES)) expect(foeIcon(id), id).not.toMatch(/unknown/);
    for (const id of Object.keys(AURAS)) expect(all('au'), id).toContain(id);
    for (const id of Object.keys(ABILITIES)) expect(all('ab'), id).toContain(id);
  });
  it('knows every area it draws', () => { expect(Object.keys(AREAS).length).toBe(all('ar').size - 1); });
});
