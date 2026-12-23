import { AREAS, PEOPLE, SETS, TALES, UNIQUES, emptyGear, enderOf, equip, fullSet, makeUnique, mulberry32, rollItem, rollTable, type ArmorClass, type ClassId, type GearRole, type ItemInstance, type Rarity } from '@frontier/shared';
import type { Fake } from './fake.ts';
import type { Scene } from './scenes.ts';
import { serveVale } from './valeServer.ts';

const q = new URLSearchParams(location.search);
const cls = (or: ClassId = 'warrior'): ClassId => (q.get('class') as ClassId | null) ?? or;
const num = (k: string, or: number): number => Number(q.get(k) ?? or);

/**
 * Dressed for a level: ?class=mage&level=22&rarity=rare&role=heal&seed=3, a matching suit with &set=barrow.
 * What lies in the bag fell off enemies of that level, and a few things are there to be refused.
 */
export function gearUp(f: Fake, c: ClassId, level: number, o: { empty?: number; bag?: number } = {}): void {
  const rng = mulberry32(num('seed', 7)), rarity = (q.get('rarity') as Rarity | null) ?? 'uncommon', role = (q.get('role') as GearRole | null) ?? 'damage', set = q.get('set'), armor = q.get('armor') as ArmorClass | null;
  let gear = fullSet(c, level, rarity, rng, (p) => `on:${p}`, { role, ...(armor ? { armor } : {}), ...(q.has('one') ? { twoHanded: false } : {}) });
  if (set && SETS[set]) for (const id of SETS[set].pieces) { const it = makeUnique(id, `set:${id}`), r = equip({ bag: [it], gear }, it.uid, { classId: c, level: 60 }, 99); if (r.ok) gear = r.gear; }
  let n = 0;
  for (const p of ['trinket2', 'neck', 'wrists', 'back', 'finger2', 'shoulders'] as const) if (n++ < (o.empty ?? 0)) gear = { ...gear, [p]: null };
  const bag: ItemInstance[] = [];
  let k = 0;
  while (bag.length < (o.bag ?? 14)) bag.push(...rollTable(bag.length % 5 === 4 ? 'champion' : 'elite', { level: Math.max(1, level + (bag.length % 3)), classId: c, rng, uid: () => `bag:${k++}` }));
  f.dress([...bag.slice(0, o.bag ?? 14), rollItem(c === 'mage' ? 'greatsword' : 'staff', level, 'rare', rng, 'foreign'), rollItem('ring', level + 12, 'epic', rng, 'later')], gear);
}

const uniq = (ids: readonly string[]): ItemInstance[] => ids.map((id) => makeUnique(id, `u:${id}`));

export const GEAR_SCENES: Record<string, Scene> = {
  /** Both windows open. */
  gear: { freeze: 1600, run(f, at, open) {
    const c = cls(), level = num('level', 12);
    f.player(c, level); f.state.self.combat = false; gearUp(f, c, level, { empty: num('empty', 3) });
    f.state.inv = { ...f.state.inv, coins: 4_231 };
    at(100, () => { open('KeyC'); open('KeyB'); });
  } },
  /** Things made by hand, in the bag: ?ids=nobodys_oath,the_lid */
  uniques: { freeze: 900, run(f, at, open) {
    const c = cls(), level = num('level', 50), ids = q.get('ids')?.split(',') ?? Object.keys(UNIQUES).filter((id) => !UNIQUES[id]!.set).slice(num('from', 0), num('from', 0) + 40);
    f.player(c, level); f.state.self.combat = false; f.dress(uniq(ids), emptyGear()); at(100, () => open('KeyB'));
  } },
  /** The end of a quest that pays with a choice. */
  gift: { freeze: 900, run(f, at) {
    const c = cls(), id = q.get('tale') ?? 'wolves', d = TALES[`tale:${id}`]!, who = enderOf(d, c), p = PEOPLE[who];
    f.player(c, num('level', 6)); f.vale(p.x - 0.4, p.z + 3.2, { coins: 412 }); gearUp(f, c, 5, { empty: 4, bag: 3 });
    const s = serveVale(f); s.put(who); s.log([[id, 'ready', 0]], ['welcome', 'lesson', 'farm', 'boars', 'trapper']);
    at(150, () => s.talk(who));
    at(320, () => { if (document.querySelector('.win--talk .talk__page')?.hasAttribute('hidden')) document.querySelector<HTMLElement>('.win--talk .offer')?.click(); });
  } },
  armourer: { freeze: 900, run(f, at) {
    const c = cls(), who = q.get('who') === 'borin' ? 'borin' : 'nell', p = PEOPLE[who];
    f.player(c, num('level', 5)); f.vale(p.x - 0.4, p.z + 3.2, { coins: 1_187 }); gearUp(f, c, 4, { empty: 4, bag: 6 });
    const s = serveVale(f); s.put(who); at(150, () => s.shop(who));
  } },
  gearloot: { freeze: 1000, run(f, at) {
    const c = cls(), level = num('level', 8);
    f.player(c, level); f.vale(AREAS.southwood.x, AREAS.southwood.z); gearUp(f, c, level - 1, { empty: 3, bag: 4 }); f.state.self.combat = false;
    at(250, () => f.bus.emit({ e: 'loot', items: uniq(['nobodys_oath', 'pallbearer']).concat(rollItem('leather_feet', level, 'uncommon', mulberry32(4), 'x'), rollItem('staff', level, 'common', mulberry32(5), 'y')), coins: 214, goods: { potion: 1 }, from: 'corpse' }));
  } },
  gearbank: { freeze: 900, run(f, at) {
    const c = cls(), level = num('level', 20);
    f.player(c, level); f.state.self.combat = false; gearUp(f, c, level, { bag: 18 });
    at(150, () => { const rng = mulberry32(3); let k = 0; const items: ItemInstance[] = []; while (items.length < 33) items.push(...rollTable('elite', { level: 3 + items.length, classId: c, rng, uid: () => `bank:${k++}` })); f.state.bank = { items, size: 64 }; f.bus.emit({ e: 'local:bank' }); });
  } },
};
