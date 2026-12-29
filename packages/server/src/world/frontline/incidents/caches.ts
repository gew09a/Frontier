import { randomUUID } from 'node:crypto';
import { CELL_M, INVENTORY_SIZE, WORLD_ABILITIES, basesFor, regionAt, rollItem, type InteractMeta, type ItemInstance } from '@frontier/shared';
import type { Family } from '@frontier/shared/crafts';
import { cacheRares, DEEDS, FRONT_WILDS, TOP_STRENGTH, frontMaterial, hoardOf, levelOf, rarityAt, weekOf, type Hoard, type WildDef } from '@frontier/shared/frontline';
import { sendInventory } from '../../../sim/combat/loot.ts';
import { startWork } from '../../../sim/combat/playerCasts.ts';
import { grantXp } from '../../../sim/combat/progression.ts';
import { createNpc, type NpcEntity, type PlayerEntity } from '../../../sim/entities.ts';
import { addLife, type CellFigure } from '../../../sim/regions.ts';
import { emitAt, type Zone } from '../../../sim/zone.ts';
import { changePurse } from '../../purse.ts';
import type { FrontPart } from '../settle.ts';
import type { FrontCacheTaken } from '../types.ts';
import { together, warIn } from '../war/state.ts';

/**
 * The ancient caches (shared/src/frontline/incidents/hoard.ts): what lies on the last stone is there for everybody once a week. Up there, not
 * under it: whoever stands at the foot of the stone and reaches for it gets nothing.
 */
interface Caches { /** Who has had this one, by character and place, and in which week. */ taken: Map<string, number>; fresh: FrontCacheTaken[]; of: Map<number, { w: WildDef; h: Hoard }>; clock: () => number }
const all = new WeakMap<Zone, Caches>();
/** What it gives: of the land's rarest, for one's own class and of two other kinds; and something to wear. */
const GIVES = { own: 5, other: 3 } as const, WEARS: Readonly<Record<PlayerEntity['classId'], Family>> = { warrior: 'metal', mage: 'fibre', ranger: 'hide' }, FAMILIES: readonly Family[] = ['metal', 'timber', 'fibre', 'hide'];
const NAME = 'Ancient Cache', cell = (v: number): number => Math.floor(v / CELL_M);
const keyOf = (p: PlayerEntity, place: string): string => `${p.characterId ?? p.name} ${place}`;
const hadIt = (c: Caches, p: PlayerEntity, place: string): boolean => c.taken.get(keyOf(p, place)) === weekOf(c.clock());
/** He has opened it this week. */
export const hadCache = (zone: Zone, p: PlayerEntity, place: string): boolean => { const c = all.get(zone); return !!c && hadIt(c, p, place); };
const upThere = (p: PlayerEntity, h: Hoard): boolean => p.move.y > h.chest.y - 0.8 && Math.hypot(p.move.x - h.chest.x, p.move.z - h.chest.z) < h.steps.at(-1)!.r + 0.6;
const refuse = (p: PlayerEntity, text: string): void => { p.outbox.push({ t: 'notice', text, kind: 'error' }); };
const EMPTY = 'You have been here this week. Whatever fills it takes its time.', BELOW = 'It is up there, and you are down here. That was the idea.';
const DEF = WORLD_ABILITIES.use_find_cache;

const meta = (o: Pick<InteractMeta, 'usable'> & { prompt: string }): InteractMeta => ({ use: 'work', ms: DEF.castMs, quest: null, mark: null, ...o });
const OPEN = meta({ usable: true, prompt: 'Open it' }), SHUT = meta({ usable: false, prompt: 'Empty until next week' }), LOW = meta({ usable: false, prompt: 'Too high up' });
type Meta = Record<string, string | number | boolean | null>;

export const cachesOfTheShore: FrontPart = {
  id: 'caches',
  settle(zone, o) {
    const c: Caches = { taken: new Map(), fresh: [], of: new Map(), clock: Date.now }, week = weekOf(Date.now()), places = FRONT_WILDS.filter((w) => w.kind === 'cache');
    for (const t of o.snapshot?.front?.caches ?? []) if (t.week === week) c.taken.set(`${t.character} ${t.place}`, t.week);
    all.set(zone, c);
    warIn(zone)?.also.push(() => (c.fresh.length ? { caches: c.fresh.splice(0) } : {}));
    addLife(zone, { id: 'caches', cell(cx, cz) {
      const figures = places.map((w) => ({ w, h: hoardOf(w) })).filter(({ h }) => cell(h.chest.x) === cx && cell(h.chest.z) === cz).map(({ w, h }): CellFigure => ({ key: w.id, make(z) {
        const e = createNpc(z.nextId(), 'thing', NAME, null, h.chest.x, h.chest.z, h.chest.yaw, z.collision, { body: 'storehouse_chest' });
        e.kind = 'object'; e.wire.k = 'object'; e.move.y = h.chest.y; c.of.set(e.id, { w, h });
        return e;
      } }));
      return figures.length ? { figures } : null;
    } });
  },
  meta(zone, p, e) { const c = all.get(zone), q = c?.of.get(e.id); return !c || !q ? null : (hadIt(c, p, q.w.id) ? SHUT : upThere(p, q.h) ? OPEN : LOW) as unknown as Meta; },
  use(zone, p, e, at) {
    const c = all.get(zone), q = c?.of.get(e.id);
    if (!c || !q) return false;
    if (hadIt(c, p, q.w.id)) refuse(p, EMPTY); else if (!upThere(p, q.h)) refuse(p, BELOW); else if (!p.casting && !p.mods.stunned && !p.control.moving) startWork(zone, p, DEF, e.id, at);
    return true;
  },
  finish(zone, p, e) {
    const c = all.get(zone), q = c?.of.get(e.id);
    if (!c || !q) return null;
    if (hadIt(c, p, q.w.id) || !upThere(p, q.h)) return false;
    if (p.inv.bag.length >= INVENTORY_SIZE) { refuse(p, 'Your bag is full.'); return false; }
    open(zone, c, p, q.w);
    return true;
  },
};
function open(zone: Zone, c: Caches, p: PlayerEntity, w: WildDef): void {
  const week = weekOf(c.clock()), own = WEARS[p.classId], country = regionAt(w.x, w.z), f = warIn(zone), others = FAMILIES.filter((k) => k !== own), left = Math.floor(zone.rng() * others.length), goods: Record<string, number> = {};
  // What was taken in weeks gone by nobody asks for.
  for (const [key, was] of c.taken) if (was !== week) c.taken.delete(key);
  c.taken.set(keyOf(p, w.id), week);
  if (p.characterId) c.fresh.push({ character: p.characterId, place: w.id, week });
  goods[frontMaterial(own, 3, country).id] = GIVES.own;
  for (const k of others) if (k !== others[left]) goods[frontMaterial(k, 3, country).id] = GIVES.other;
  for (const r of cacheRares()) if (zone.rng() < r.chance) goods[r.id] = 1;
  const strength = Math.min(TOP_STRENGTH, (f ? levelOf(f.plan, w.near, 0) : 14) + 2), kinds = basesFor(p.classId), items: ItemInstance[] = [rollItem(kinds[Math.floor(zone.rng() * kinds.length)]!.id, strength, rarityAt(strength), zone.rng, randomUUID(), { classId: p.classId })];
  p.inv = changePurse({ ...p.inv, bag: [...p.inv.bag, ...items] }, 0, goods);
  emitAt(zone, { e: 'loot', items, goods, from: 'quest' }, p.move.x, p.move.z, p.id); sendInventory(p);
  p.outbox.push({ t: 'notice', kind: 'info', text: 'Whoever put it up here never came back for it. You were quicker than he was, by some hundred years.' });
  grantXp(zone, p, DEEDS.captain, 'discovery');
  // What he has now is his only if the week is written down with it.
  if (f) together(f, [p]);
}
export const cacheIn = (zone: Zone): Pick<Caches, 'clock'> | undefined => all.get(zone);
export const isCache = (zone: Zone, e: NpcEntity): boolean => all.get(zone)?.of.has(e.id) === true;
