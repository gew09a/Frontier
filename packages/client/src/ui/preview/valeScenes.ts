import { AREA_IDS, AREAS, LESSONS, emptyGear, PEOPLE, TALE_IDS, TALES, TOWN, untaughtKnown, vendorGear, type AreaId, type ClassId, type PersonId } from '@frontier/shared';
import type { Fake } from './fake.ts';
import type { Scene } from './scenes.ts';
import { serveVale, type ValeServer } from './valeServer.ts';

const q = new URLSearchParams(location.search);
/** ?class=mage&level=4&who=posy&tale=king: most scenes can be looked at for anybody. */
const as = (or: ClassId): ClassId => (q.get('class') as ClassId | null) ?? or;
const lvl = (or: number): number => Number(q.get('level') ?? or);
const who = (or: PersonId): PersonId => (q.get('who') as PersonId | null) ?? or;

const JUNK = { tusk: 5, bristle: 3, pelt: 2, fang: 1 };
const gear = (f: Fake, c: ClassId) => {
  const [w, a] = c === 'warrior' ? ['sword', 'plate'] : c === 'mage' ? ['staff', 'robe'] : ['bow', 'leather'];
  f.dress([f.item(w!, 'rare', 5), f.item(w!, 'common', 1), f.item(a!, 'common', 1), f.item('charm', 'uncommon', 3), f.item('ember', 'common', 1)], { ...emptyGear(), mainhand: f.item(w!, 'common', 2), chest: f.item(a!, 'uncommon', 2) });
};
/** In front of somebody, with their neighbours about. */
const before = (f: Fake, id: PersonId, o: Parameters<Fake['vale']>[2] = {}): ValeServer => {
  const p = PEOPLE[id];
  f.vale(p.x - 0.4, p.z + 3.2, o);
  const s = serveVale(f);
  s.put(id);
  for (const other of Object.keys(PEOPLE) as PersonId[]) if (other !== id && Math.hypot(PEOPLE[other].x - p.x, PEOPLE[other].z - p.z) < 26 && PEOPLE[other].z < p.z + 1) s.put(other);
  return s;
};
const everything = TALE_IDS.map((t) => t.slice(5));
const doneBefore = (id: string): string[] => { const out = new Set<string>(), walk = (t: string) => { for (const a of TALES[t]!.after) { out.add(a.slice(5)); walk(a); } }; walk(id); return [...out]; };

export const VALE_SCENES: Record<string, Scene> = {
  /** The first ten seconds: title, board, guide, Alda under her mark. */
  vfirst: { freeze: 6500, run(f) { f.player(as('warrior'), 1); f.vale(TOWN.x, TOWN.z + 17.5, { coins: 10 }); f.state.self.res = 0; const s = serveVale(f); for (const id of ['alda', 'pip', 'hobb', 'wren', 'quillon', 'nell', 'borin', 'greta', 'posy'] as const) s.put(id); } },
  vfound: { freeze: 2500, run(f, at) { f.player(as('warrior'), 2); f.vale(AREAS.southwood.x - 20, AREAS.southwood.z - 34, { seen: ['larkwell', 'goldmeadow'] }); f.state.area = null; serveVale(f).log([['wolves', 'active', 3]], ['welcome']); at(900, () => { f.state.area = 'southwood'; f.bus.emit({ e: 'discovered', area: 'southwood' }); f.bus.emit({ e: 'xp', amt: 60, reason: 'discovery' }); }); } },
  vsign: { freeze: 3200, run(f) { f.player(as('warrior'), 3); const a = AREAS[(q.get('area') as AreaId | null) ?? 'barrowfield']; f.vale(a.x, a.z, { seen: [...AREA_IDS] }); serveVale(f); } },
  /** A new ability, beside the straw man; &rank=2 a better one; &done=1 just pressed. */
  vlearn: { freeze: 1600, run(f, at) {
    const c = as('warrior'), abil = q.get('abil') ?? { warrior: 'shield_bash', mage: 'arcane_blast', ranger: 'poison_arrow' }[c], rank = Number(q.get('rank') ?? 1);
    f.player(c, lvl(1)); f.vale(TOWN.x + 36, TOWN.z + 9, { coins: 20, known: { ...untaughtKnown(c, 1), [abil]: rank } }); const s = serveVale(f); s.put('ysolde'); s.log([['drill_warrior', 'active', 0]], ['welcome', 'lesson']);
    at(200, () => { f.enemy('straw_man', TOWN.x + 38.4, TOWN.z + 6.4, { level: 1 }); f.bus.emit({ e: 'learned', abil, rank }); }); if (q.get('done')) at(900, () => f.bus.emit({ e: 'local:cast', abil, target: null, instant: true }));
  } },
  /** Something is going on: ?text=...&done=5&of=12, and with &end=good how it came out. */
  vevent: { freeze: 1500, run(f, at) {
    f.player(as('warrior'), lvl(3)); const a = AREAS.goldmeadow; f.vale(a.x + 3, a.z + 8, { coins: 40 }); const s = serveVale(f); s.put('odo'); s.put('marta'); s.log([['sacks', 'active', 2], ['assessor', 'active', 0]], ['welcome', 'lesson', 'farm', 'boars', 'seed']);
    const show = (end: boolean): void => { const text = q.get('text') ?? 'One blow turns a boar round', title = 'Out of Sowhollow', id = 'piece:stampede'; f.state.scenes = end ? new Map() : new Map([[id, { text, at: null, event: { title, done: Number(q.get('done') ?? 5), of: Number(q.get('of') ?? 12) } }]]); f.bus.emit({ e: 'local:scene', tale: id, text: end ? 'The wheat is still standing.' : text, ...(end ? { end: { title, how: 'good' as const } } : {}) }); };
    at(100, () => show(false)); if (q.get('end')) at(700, () => show(true));
  } },
  /** A tale's page: ?tale=king&state=ready */
  vtale: { freeze: 700, run(f, at, open) {
    const id = `tale:${q.get('tale') ?? 'king'}`, d = TALES[id]!, st = q.get('state') ?? 'available';
    f.player(as('warrior'), lvl(d.level)); const p = st === 'ready' ? (typeof d.ender === 'string' ? d.ender : d.ender[as('warrior')]) : d.giver; gear(f, as('warrior'));
    const s = before(f, p, { coins: 340 });
    s.log(st === 'available' ? [] : [[id.slice(5), st as 'ready', st === 'active' ? 3 : 0]], doneBefore(id));
    at(150, () => s.talk(p));
    at(300, () => { if (document.querySelector('.win--talk .talk__page')?.hasAttribute('hidden')) { const rows = [...document.querySelectorAll('.win--talk .offer')], i = rows.findIndex((r) => r.textContent?.includes(d.name)); if (i >= 0) open(`Digit${i + 1}`); } });
  } },
  /** Somebody with a hall: ?who=posy */
  vtalk: { freeze: 700, run(f, at) { f.player(as('warrior'), lvl(3)); gear(f, as('warrior')); const s = before(f, who('posy'), { coins: 210, goods: { ...JUNK, potion: 2, bread: 3 } }); s.log([['snares', 'active', 4]], ['welcome', 'lesson', 'farm', 'boars', 'seed', 'trapper']); at(200, () => s.talk(who('posy'))); } },
  vhobb: { freeze: 700, run(f, at) { f.player(as('ranger'), 6); const s = before(f, 'hobb', { coins: 610 }); s.log([['orders', 'ready'], ['stolen', 'active', 5]], ['welcome', 'boars', 'wolves', 'trapper', 'north', 'sashes']); at(200, () => s.talk('hobb')); } },
  vshop: { freeze: 900, run(f, at) { f.player(as('warrior'), lvl(3)); gear(f, as('warrior')); const s = before(f, who('nell'), { coins: 187, goods: { ...JUNK, potion: 2, bread: 3 } }); at(150, () => s.shop(who('nell'))); at(400, () => { const w = vendorGear('weapons', as('warrior')); f.state.shop = { ...f.state.shop!, buyback: [w[0]!, f.item('charm', 'uncommon', 4)] }; f.bus.emit({ e: 'local:shop' }); }); } },
  vask: { freeze: 900, run(f, at) { f.player(as('warrior'), 3); gear(f, as('warrior')); const s = before(f, 'borin', { coins: 187, goods: { ...JUNK, potion: 2 } }); at(150, () => s.shop('borin')); at(500, () => document.querySelector<HTMLElement>('.win--bag .cell.has-item')!.click()); } },
  vtrain: { freeze: 900, run(f, at) { const c = as('mage'), t = { warrior: 'ysolde', mage: 'quillon', ranger: 'tamsin' }[c] as PersonId; f.player(c, lvl(5)); const s = before(f, t, { coins: Number(q.get('coins') ?? 125), known: { ...Object.fromEntries(LESSONS[c].filter((l) => l.rank === 1 && l.level <= 2).map((l) => [l.abil, 1])), ...{ warrior: { shield_slam: 1, cleave: 1 }, mage: { firebolt: 1, arcane_mend: 1 }, ranger: { quick_shot: 1, aimed_shot: 1 } }[c] } }); at(150, () => s.trainer(t)); if (q.has('learn')) at(400, () => (document.querySelector('.lesson .btn') as HTMLElement).click()); } },
  vbag: { freeze: 700, run(f, at, open) { f.player(as('warrior'), 4); f.vale(PEOPLE.jory.x, PEOPLE.jory.z + 4, { coins: 10_734, goods: { ...JUNK, potion: 3, swift: 1, bread: 4, trout: 6, silk: 12, bone: 99, ore: 4, coinage: 2 } }); gear(f, as('warrior')); serveVale(f); f.state.me.hp *= 0.6; at(100, () => { open('KeyB'); open('KeyC'); }); } },
  /** Loot on the run: small change that adds up, one good at a time. */
  vloot: { freeze: 1500, run(f, at) { f.player(as('ranger'), 3); f.vale(140, 200, { coins: 40, goods: { potion: 1 } }); f.state.seen = new Set(['larkwell', 'southwood']); const s = serveVale(f); s.log([['wolves', 'active', 6], ['snares', 'active', 2]], ['welcome']); f.enemy('wolf', f.base.x + 2, f.base.z - 3, { state: 'dead', hp: 0 });
    at(300, () => f.bus.emit({ e: 'loot', items: [], goods: { pelt: 1 }, from: 'corpse' })); at(700, () => f.bus.emit({ e: 'loot', items: [], coins: 14, goods: { pelt: 1, fang: 1 }, from: 'corpse' })); at(900, () => s.log([['wolves', 'active', 7], ['snares', 'active', 2]], ['welcome'])); } },
  vlootwin: { freeze: 900, run(f, at) { f.player(as('ranger'), 3); f.vale(140, 200, { coins: 40 }); serveVale(f); at(300, () => f.bus.emit({ e: 'loot', items: [f.item('bow', 'uncommon', 4)], coins: 64, goods: { potion: 1, trinket: 1 }, from: 'corpse' })); } },
  /** In the field: tracker with several tales, prey marked, a bar for many, quick slots cooling. */
  vfield: { freeze: 1800, run(f, at) {
    f.player(as('warrior'), lvl(3)); gear(f, as('warrior')); f.vale(AREAS.southwood.x - 22, AREAS.southwood.z - 30, { coins: 120, goods: { potion: 2, trout: 4 }, seen: ['larkwell', 'goldmeadow', 'southwood', 'crossways'], known: { shield_slam: 1, cleave: 1, shield_bash: 1 } });
    const s = serveVale(f); s.log([['wolves', 'active', 6], ['snares', 'active', 2], ['lake', 'ready'], ['quarry', 'ready'], ['seed', 'ready']], ['welcome', 'boars', 'farm', 'trapper']); s.put('jory', 6, -8);
    const { x, z } = f.base; const w = f.enemy('wolf', x + 1.8, z - 3.4, { level: 2, state: 'combat', target: f.state.me.id }); w.hp *= 0.55; f.target(w); f.enemy('wolf', x - 5, z - 9, { level: 2 }); f.enemy('boar', x + 9, z - 13, { level: 2 }); f.enemy('bear', x - 10, z - 16);
    f.state.self.combat = true; f.state.me.hp *= 0.5; f.cooldown('goods:potion', 31_000); f.aura(f.state.me, 'barkskin', 600_000, 412_000); f.aura(f.state.me, 'hamstrung', 3000, 2000, w.id); f.aura(f.state.me, 'rested', 1_200_000, 900_000);
    at(1300, () => s.log([['wolves', 'active', 7], ['snares', 'active', 2], ['lake', 'ready'], ['quarry', 'ready'], ['seed', 'ready']], ['welcome', 'boars', 'farm', 'trapper']));
  } },
  /** Twelve at once, the most there can be. */
  vmany: { freeze: 1200, run(f) { f.player(as('mage'), 7); f.vale(20, -60, { seen: [...AREA_IDS] }); serveVale(f).log([['greymaw', 'active'], ['boglings', 'active', 7], ['nets', 'active', 2], ['burrowkin', 'active', 11], ['powder', 'ready'], ['moonpetal', 'active', 3], ['spinners', 'active', 2], ['eggs', 'active'], ['orders', 'active', 1], ['barrows', 'ready'], ['bones', 'active', 9], ['road', 'ready']]); } },
  vdone: { freeze: 5600, run(f, at) { f.player(as('warrior'), 7); gear(f, as('warrior')); const s = before(f, 'hobb', { coins: 610 }); s.log([['rusk', 'ready']], doneBefore('tale:rusk')); at(200, () => s.talk('hobb')); at(400, () => { document.querySelector<HTMLElement>('.win--talk .offer')!.click(); }); at(700, () => { document.querySelector<HTMLElement>('.win--talk .btn--big')!.click(); }); } },
  vtown: { freeze: 7600, run(f) { f.player(as('warrior'), lvl(4)); f.vale(TOWN.x + 1, TOWN.z + 4, { coins: 95 }); const s = serveVale(f); for (const id of Object.keys(PEOPLE) as PersonId[]) if (PEOPLE[id].area === 'larkwell') s.put(id); s.log([['wolves', 'active', 2]], ['welcome', 'farm', 'boars', 'lesson', 'trapper']); f.state.interactId = [...f.state.entities.values()].find((e) => e.meta.who === 'pip')!.id; } },
  vmap: { freeze: 900, run(f, at, open) { f.player(as('warrior'), lvl(4)); f.vale(60, 104, { yaw: 1.7, seen: ['larkwell', 'goldmeadow', 'southwood', 'crossways', 'stillmere', 'northwatch'] }); serveVale(f).log([['boglings', 'active', 7], ['greymaw', 'active'], ['quarry', 'ready'], ['nets', 'active', 2]], ['welcome', 'lesson', 'farm', 'boars', 'seed', 'trapper', 'wolves', 'snares', 'lake']); at(100, () => open('KeyM')); const a = q.get('area'); if (a) at(300, () => document.querySelector<HTMLElement>(`[data-area=${a}]`)!.click()); } },
  vmapfirst: { freeze: 900, run(f, at, open) { f.player(as('warrior'), 1); f.vale(TOWN.x, TOWN.z + 14); serveVale(f); at(100, () => open('KeyM')); } },
  vmapall: { freeze: 900, run(f, at, open) { f.player(as('warrior'), 7); f.vale(20, -60, { seen: [...AREA_IDS] }); serveVale(f).log([['king', 'active']], everything.filter((t) => t !== 'king' && t !== 'road')); at(100, () => open('KeyM')); } },
  vlevel: { freeze: 1300, run(f, at) { const c = as('warrior'); f.player(c, lvl(5)); f.vale(TOWN.x - 60, TOWN.z, { known: { ...untaughtKnown(c, 1), savage_strike: 1, cleave: 1 } }); f.state.area = null; at(400, () => f.bus.emit({ e: 'level', id: f.state.me.id, lvl: lvl(5) })); } },
  /** Everything live, for trying by hand: talk to whoever stands before you with ?who=. */
  vplay: { freeze: 0, run(f, at) { f.player(as('warrior'), lvl(3)); gear(f, as('warrior')); const s = before(f, who('hobb'), { coins: 400, goods: { ...JUNK, potion: 3, bread: 2 } }); s.log([['welcome', 'ready']]); at(500, () => s.talk(who('hobb'))); } },
};
