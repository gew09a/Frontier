import { ZONES, type ClassId, type TownBook, type WireTask, type WireTown } from '@frontier/shared';
import { BUILDINGS, STAGE_DEFS, boardOf, foundingSites, incomeOf, newSettlement, planOf, setStage, sayOf, upkeepOf, type BuildingId, type SettlementState, type Stage } from '@frontier/shared/settlements';
import { townGround } from '../../game/townGround.ts';
import { ensureLand } from '../../net/land.ts';
import type { Fake } from './fake.ts';
import type { Scene } from './scenes.ts';

const q = new URLSearchParams(location.search);
/** ?site=<founding site>&stage=5&say=steward|helper|none&page=1..5: the book of a settlement, and everything around it. */
const say = q.get('say') ?? 'steward', stage = Number(q.get('stage') ?? 5) as Stage;

const wire = (s: SettlementState): WireTown => ({ ...s, steward: s.steward?.name ?? null, founder: s.founder?.name ?? null, have: Math.max(0, s.xp - STAGE_DEFS[s.stage]!.xp), need: s.stage < 7 ? STAGE_DEFS[s.stage + 1]!.xp - STAGE_DEFS[s.stage]!.xp : 0, capBy: null, cap: 7, life: 0.8 });
function make(id: string, name: string, to: Stage, more: Partial<SettlementState> = {}): SettlementState {
  const site = foundingSites().find((s) => s.id === id) ?? foundingSites()[0]!, s = newSettlement({ id: site.id, origin: 'site', x: site.x, z: site.z, yaw: site.yaw, region: site.region, name });
  setStage(s, to); s.xp *= 1.35;
  const plan = planOf(s), free = new Set(plan.lots.map((l) => l.name)), want: BuildingId[] = ['well', 'inn', 'storehouse', 'smithy', 'market', 'chapel', 'palisade', 'statue'];
  for (const k of want) { const b = BUILDINGS[k]; if (b.from > to) continue; const lot = b.lot === 'green' || b.lot === 'ring' ? b.lot : plan.lots.find((l) => free.has(l.name) && l.kind === b.lot && l.from <= to)?.name; if (lot) { free.delete(lot); s.built = [...s.built, { kind: k, lot }]; } }
  return Object.assign(s, more);
}
function setUp(f: Fake): { s: SettlementState; all: SettlementState[] } {
  f.player((q.get('class') as ClassId | null) ?? 'warrior', Number(q.get('level') ?? 14));
  const me = f.state.me.name, s = make(q.get('site') ?? 'hollowdown_founding', 'Harrowcote', stage, { founder: { id: 'b', name: 'Brakka' }, treasury: 143_520, tax: 8, policy: stage >= 5 ? { trade: 1, lore: 1 } : {} });
  if (say !== 'none') s.steward = { id: say === 'steward' ? 'me' : 'b', name: say === 'steward' ? me : 'Brakka', since: 0, seenAt: 0 };
  if (say === 'helper') s.helpers = [{ id: 'me', name: me }];
  if (say !== 'none' && stage >= 4) { const lot = planOf(s).lots.find((l) => l.kind === 'm' && l.from <= stage && !s.built.some((b) => b.lot === l.name)); if (lot) s.works = [{ kind: 'stables', lot: lot.name, left: 540_000, whole: 1_200_000 }]; }
  const all = [s, make('hollowdown_founding_2', 'Harrow\'s Rest', 4), make('hollowdown_founding_3', 'Hobfield', 3, { steward: { id: 'c', name: 'Vessa', since: 0, seenAt: 0 } }), make('sallowfen_founding_2', 'Wadewater', 2), make('dawnreach_founding_2', 'Lindenford', 6)];
  Object.assign(f.state, { zone: 'continent', zoneDef: ZONES.continent, world: null, ways: new Set(['hollowdown_town', 'dawnhold']), town: s.id, towns: { all: new Map(all.map((t) => [t.id, wire(t)])), book: null, work: [] } });
  f.state.inv = { ...f.state.inv, coins: 61_240 };
  townGround.set(f.state.towns.all.values());
  const g = planOf(s).greens.wake;
  f.stand(g.x, g.z, 2.4);
  for (let i = 0; i < 400 && !townGround.layoutOf(s.id); i++) townGround.work(s.x, s.z);
  return { s, all };
}
function bookOf(f: Fake, s: SettlementState, all: readonly SettlementState[], atBoard: boolean): TownBook {
  const me = say === 'none' ? null : sayOf(s, 'me'), tasks = boardOf(s, 0, all.map((o) => ({ id: o.id, name: o.name, x: o.x, z: o.z, away: Math.hypot(o.x - s.x, o.z - s.z) })));
  const board: WireTask[] = tasks.map((task, i) => ({ task, have: i === 1 ? 2 : i === 0 ? task.need : 0, state: i === 0 ? 'ready' : i === 1 ? 'active' : 'open', pay: task.pay, xp: 260 }));
  f.state.towns = { ...f.state.towns, work: board.slice(0, 2) };
  return {
    id: s.id, treasury: s.treasury, tax: s.tax, income: incomeOf(s), upkeep: upkeepOf(s), owed: Number(q.get('owed') ?? 0), built: s.built, works: s.works, study: stage >= 5 && me ? { track: 'war', left: 900_000, whole: 1_200_000 } : null, helpers: s.helpers.map((h) => h.name),
    news: [{ ago: 60_000, text: `${f.state.me.name} has ordered the stables.` }, { ago: 5_400_000, text: 'Smithy finished in Harrowcote.' }, { ago: 90_000_000, text: 'Harrowcote has become a Town.' }, { ago: 400_000_000, text: 'Raiders came. They left without anything.' }],
    hands: 6, citizens: 4, residents: STAGE_DEFS[s.stage]!.residents, standing: 412, say: me, home: q.has('home'), claim: { ok: say === 'none', cost: STAGE_DEFS[s.stage]!.claim, text: 'It is yours if you want it.' },
    best: [{ name: f.state.me.name, points: 412 }, { name: 'Brakka', points: 230 }, { name: 'Vessa', points: 74 }], absent: 0, board: atBoard ? board : null,
  };
}
const scene = (then: (f: Fake, s: SettlementState, all: SettlementState[], at: (ms: number, fn: () => void) => void, open: (code: string) => void) => void): Scene => ({ freeze: 2400, before: ensureLand, run(f, at, open) { const { s, all } = setUp(f); then(f, s, all, at, open); } });
const tab = (n: number): void => { document.querySelectorAll<HTMLElement>('.town__tab:not([hidden])')[n - 1]?.click(); };

export const TOWN_SCENES: Record<string, Scene> = {
  tbook: scene((f, s, all, at) => {
    at(100, () => { f.state.towns = { ...f.state.towns, book: bookOf(f, s, all, q.get('page') === '5') }; f.bus.emit({ e: 'local:townbook', page: 'town' }); });
    at(500, () => tab(Number(q.get('page') ?? 1)));
    at(900, () => { const b = q.get('build'); if (b) [...document.querySelectorAll<HTMLElement>('.build')].find((e) => e.textContent!.startsWith(b))?.click(); });
  }),
  tboard: scene((f, s, all, at) => { at(100, () => { f.state.towns = { ...f.state.towns, book: bookOf(f, s, all, true) }; f.bus.emit({ e: 'local:townbook', page: 'work' }); }); }),
  tfree: scene((f, s, _all, at, open) => { at(100, () => { f.state.town = null; f.stand(s.x + Number(q.get('dx') ?? 760), s.z + Number(q.get('dz') ?? -300), 1); f.state.towns = { ...f.state.towns, all: new Map() }; open('KeyU'); }); }),
  tfolk: scene((f, s, _all, at) => { at(100, () => { const e = f.person('npc', 'folk_carter', 'Colm Yarrow', 1.5, 1.5, { title: 'Coachman' }); f.bus.emit({ e: 'local:townfolk', npc: e.id, town: s.id, name: 'Colm Yarrow', title: 'Coachman', text: 'Four wheels, most days. Where to?', services: ['coach', 'home', 'book'], fares: [{ to: 'x', name: 'Harrow\'s Rest', cost: 164, far: 1740 }, { to: 'y', name: 'Lindenford', cost: 390, far: 3270 }] }); }); if (q.has('fares')) at(600, () => document.querySelector<HTMLElement>('.win--folk .offer')?.click()); }),
  tmap: { ...scene((_f, _s, _all, at, open) => { at(100, () => open('KeyM')); at(600, () => { for (let i = 0; i < Number(q.get('zoom') ?? 2); i++) document.querySelector<HTMLElement>('.land__tool')?.click(); }); }), done: () => !document.querySelector('.land__wait:not([hidden])') },
  thud: scene((f, s, all, at) => { at(100, () => { bookOf(f, s, all, true); }); }),
};
