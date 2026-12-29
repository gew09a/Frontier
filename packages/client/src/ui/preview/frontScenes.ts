import { TALES, mulberry32, rollItem, type ClassId, type EnemyId, type ItemInstance } from '@frontier/shared';
import { NO_CRAFTS, OPEN_TRADES, cutsFor, madeItem, materialOf, patternOf, pointsFor, valeStations, type TradeId } from '@frontier/shared/crafts';
import { FIRSTS, FRONT_MATERIALS, add, crudeKit, knownBy, lessonsFor, powerOf, strengthFor, strengthOf, taleOfLesson, type DidLog } from '@frontier/shared/frontline';
import type { Fake } from './fake.ts';
import type { Scene } from './scenes.ts';

/** Windows as somebody sees them in his first hour of the second world: /ui-preview.html?world=frontline&scene=frontbench&class=mage. frontbook, frontfirsts: &learned=3&points=4 */
const q = new URLSearchParams(location.search), cls = (q.get('class') as ClassId | null) ?? 'warrior', num = (k: string, or: number): number => Number(q.get(k) ?? or);
const GOODS = { strand_iron: 14, wreck_oak: 9, red_flax: 11, grass_hide: 8, bellows_iron: 6, bough_wood: 5, bark_cotton: 7, hound_hide: 7 };
const made = (pattern: string, of: string, uid: string, cut?: string): ItemInstance => { const p = patternOf(pattern)!, m = materialOf(of)!; return madeItem(p, m, (cutsFor(p, cls).find((x) => x.id === cut) ?? cutsFor(p, cls)[0]!).id, m.needs, 'Isolde', uid); };
/** In crude things, with a few better ones in the bag. */
function begin(f: Fake): void {
  const kit = crudeKit(cls, (() => { let n = 0; return () => `k${n++}`; })()), s = valeStations()[0]!;
  f.player(cls, 12); f.vale(s.x, s.z + 2, { goods: GOODS }); f.state.self.combat = false;
  f.state.crafts = { ...NO_CRAFTS, now: OPEN_TRADES, made: ['smith:ring/strand_iron', 'smith:sword/strand_iron'] };
  const arm = { warrior: 'smith:sword', mage: 'woodwright:staff', ranger: 'woodwright:bow' }[cls], chest = { warrior: ['smith:plate', 'strand_iron'], mage: ['weaver:robe', 'red_flax'], ranger: ['leatherworker:leather', 'grass_hide'] }[cls] as [string, string];
  const some = [() => made('smith:ring', 'strand_iron', 'b1'), () => made(arm, cls === 'warrior' ? 'bellows_iron' : 'bough_wood', 'b2'), () => made(chest[0], chest[1], 'b3'), () => rollItem('cloak', 14, 'uncommon', mulberry32(3), 'b4', { classId: cls }), () => rollItem('amulet', 13, 'uncommon', mulberry32(9), 'b5', { classId: cls }), () => rollItem('staff', 14, 'uncommon', mulberry32(5), 'b6')].flatMap((make) => { try { return [make()]; } catch { return []; } });
  f.dress([...kit.bag, ...some], kit.gear);
}
/** So many lessons learned, so many things done for the first time, and one of each begun. */
function schooled(f: Fake): void {
  begin(f);
  const all = lessonsFor(cls), learned = all.slice(0, num('learned', 2)).map((l) => l.abil), next = all.slice(learned.length).find((l) => l.teacher), t = next && TALES[taleOfLesson(next.abil)];
  let did: DidLog = { old: 1, cave: 2, 'cave:a': 1, 'cave:b': 1, hound: 12, vhar: 340, beast: 95, build: 22, load: 9 };
  for (const x of FIRSTS.filter((_, i) => i % 4 === 1).slice(0, num('points', 3))) for (let i = 0; i < (x.ask.kinds ? x.ask.n : 1); i++) did = add(did, x.ask.what, `p${i}`, x.ask.kinds ? 1 : x.ask.n);
  Object.assign(f.state.self, { did });
  f.teach(knownBy(cls, learned));
  if (t) f.state.tales = { ...f.state.tales, done: new Set([...f.state.tales.done, ...learned.map(taleOfLesson)]), log: [{ id: t.id, status: 'active', parts: t.goals.map((g) => Math.floor(('count' in g ? g.count : 1) * 0.6)), goals: [] }] };
}
export const FRONT_SCENES: Record<string, Scene> = {
  frontbook: { freeze: 1100, run(f, at, open) { schooled(f); at(100, () => open('KeyP')); } },
  frontfirsts: { freeze: 1100, run(f, at, open) { schooled(f); at(100, () => open('KeyN')); if (!q.get('trees')) at(400, () => document.querySelector<HTMLElement>('.firsts[hidden]') && document.querySelector<HTMLElement>('.tal__tab')?.click()); } },
  /** Something done for the first time, and an ability learned. */
  frontfirst: { freeze: 1400, run(f, at) { schooled(f); at(200, () => f.bus.emit({ e: 'first', id: q.get('id') ?? 'old', point: true })); at(400, () => f.bus.emit({ e: 'learned', abil: q.get('abil') ?? 'put_down', rank: 1 })); } },
  /** &trade=woodwright, &pick=<pattern> */
  frontbench: { freeze: 1300, run(f, at) {
    begin(f); const trade = (q.get('trade') as TradeId | null) ?? 'smith', npc = f.person('object', 'station', 'Field bench', 0, -2, { station: trade }).id;
    at(150, () => f.bus.emit({ e: 'local:workshop', npc, trade })); at(500, () => document.querySelector<HTMLElement>(`.craft__list [data-pattern="${q.get('pick') ?? ''}"]`)?.click());
  } },
  /** The bag, and the card of a thing in it: &tip=[data-uid=b1] */
  frontbag: { freeze: 1300, run(f, at, open) { begin(f); at(100, () => { open('KeyC'); open('KeyB'); }); } },
  /** How whoever is out there stands to me: seven of them, from no danger to hopeless. &target=0 to 6, &has=<strength of what I wear> */
  frontpower: { freeze: 1500, run(f, at) {
    begin(f); const mine = Number(q.get('has') ?? 12), who = ['front:wild_tide_goat', 'front:wild_low_wolf', 'front:dog', 'front:slinger', 'front:spear', 'front:axe', 'front:breaker'] as const;
    f.state.me!.level = mine;
    const foes = who.map((d, i) => f.enemy(d as EnemyId, f.state.me!.x + (i - 3) * 2.7, f.state.me!.z - 7 - (i % 2) * 2.4, { level: strengthFor([60, 80, 100, 110, 120, 130, 150][i]! + (powerOf(mine) - 100)) }));
    at(200, () => { f.state.targetId = foes[Number(q.get('target') ?? 5)]!.id; });
    if (q.has('puton')) at(1250, () => { const g = { ...f.state.inv!.gear }, b = f.state.inv!.bag.find((i) => i.uid === 'b2')!; g.mainhand = b; f.dress(f.state.inv!.bag, g); f.state.me!.level = strengthOf(g); });
    if (q.has('sheet')) at(400, () => document.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyC' })));
  } },
  /** What the war has to say, with a list of pages beside it. */
  frontnews: { freeze: 5800, run(f, at) { begin(f); (f.state as { world: unknown }).world = null; at(4800, () => f.bus.emit({ e: 'local:notice', kind: 'zone', text: q.get('text') ?? 'Our banner stands at Gull Stair. Hold it.' } as never)); } },
  /** Everything there is to gather, of every land. */
  frontstores: { freeze: 1300, run(f, at, open) { begin(f); f.state.inv = { ...f.state.inv!, goods: Object.fromEntries(FRONT_MATERIALS.map((m, i) => [m.id, 3 + i])) }; at(150, () => open('KeyK')); at(400, () => [...document.querySelectorAll<HTMLElement>('.craft__tabs .pick')].at(-1)?.click()); } },
  frontaway: { freeze: 900, run(f, at) { begin(f); at(200, () => f.bus.emit({ e: 'local:away', ms: 14 * 3_600_000, front: 'The front runs at Red Meadow and Gull Stair.', lines: [{ text: 'The Bellows is ours.', ago: 12.4 * 3_600_000 }, { text: 'The Hammer House is broken for good. The Bellows, Windgate and The High Seat are armed by nobody.', ago: 11 * 3_600_000 }, { text: 'The Bellows was taken, and is lost again.', ago: 6 * 3_600_000, bad: true }, { text: 'They came for Gull Stair twice. It has held.', ago: 2.2 * 3_600_000 }, { text: '2 wagons were lost on the road.', ago: 50 * 60_000, bad: true }] })); } },
  frontloot: { freeze: 1200, run(f, at) { begin(f); at(250, () => f.bus.emit({ e: 'loot', items: f.state.inv!.bag.slice(-3), coins: 0, goods: { strand_iron: 2 }, from: 'corpse' })); } },
};
