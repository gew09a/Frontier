import { BEST_STUFF, FIRSTS, LASTS_MS, MARK_LIST, MASTER_MS, MOST_POINTS, RARES, add, pointsOf, type Ask, type DidLog, firstsDone, frontMaterial, isCrude, kitKnown, lessonsFor } from '@frontier/shared/frontline';
import { AT_HOME, ENEMIES, THINGS, type GearDevCommand, type ThingId } from '@frontier/shared';
import { sendInventory } from '../../../sim/combat/loot.ts';
import { createNpc, type PlayerEntity } from '../../../sim/entities.ts';
import { addEntity, removeEntity, type Zone } from '../../../sim/zone.ts';
import { setOut } from '../../../sim/zone.ts';
import { changePurse } from '../../purse.ts';
import { layArms } from './arms.ts';
import { did, learn } from './did.ts';
import { recalcStats } from '../../../sim/combat/progression.ts';
import { refreshBuild } from '../../talents.ts';
import { NOBODY_YET } from '../types.ts';
import { openChorus } from './chorus.ts';
import { dressForTheWar } from './kit.ts';
import { learnMark } from './marks.ts';
import { setMastery } from './mastery.ts';
import { writeWear } from './wear.ts';
import { oldOnesNow } from './wild.ts';
import { drawGuest, pitchCamp } from '../wild/camp.ts';
import { delveAt, heartOf } from '../wild/delves.ts';
import { greatNow, wakeGreat } from '../wild/great.ts';
import { setHour, skyMsg } from '../../../dev/sky.ts';

/** Something to break, a circle in front of it, and so many of ours who speak along. */
function tryChorus(zone: Zone, p: PlayerEntity, helpers: number): string {
  const { x, z, yaw } = p.move, at = (ahead: number, aside: number) => ({ x: x + Math.sin(yaw) * ahead + Math.cos(yaw) * aside, z: z + Math.cos(yaw) * ahead - Math.sin(yaw) * aside });
  const w = at(17, 0), c = at(3, 0), ward = createNpc(zone.nextId(), 'thing', 'Hung Ward', null, w.x, w.z, yaw + Math.PI, zone.collision, { thing: THINGS['hung_ward' as string as ThingId] });
  addEntity(zone, ward);
  const ours = Array.from({ length: helpers }, (_, i) => { const q = at(3.6, i % 2 ? -2.4 - i * 0.6 : 2.4 + i * 0.6), e = createNpc(zone.nextId(), 'person', 'Speaker', null, q.x, q.z, yaw, zone.collision, { body: 'folk_monk' }); addEntity(zone, e); return e; });
  openChorus(zone, { ...c, yaw, aim: ward.id, helpers: () => ours.map((e) => e.id), broken: () => { removeEntity(zone, ward.id); for (const e of ours) removeEntity(zone, e.id); } });
  return `Something to break, and ${helpers} who will speak along.`;
}
/** What makes so many firsts, as they stand on the page; one of them can bring another along, so it may be a few more. */
const nearestFirsts = (n: number): Ask[] => FIRSTS.slice(0, n).map((f) => f.ask);
/** So many lessons and so many points at once, and nobody told: for bots and tests. */
export function school(p: PlayerEntity, lessons: number, points: number): void {
  let d: DidLog = {};
  for (let n = 1; pointsOf(d) < Math.min(points, MOST_POINTS) && n <= FIRSTS.length; n++) for (const a of [FIRSTS[n - 1]!.ask]) for (let i = 0; i < (a.kinds ? a.n : 1); i++) d = add(d, a.what, `dev${n}.${i}`, a.kinds ? 1 : a.n);
  p.front = { ...p.front ?? NOBODY_YET, did: d, learned: lessonsFor(p.classId).slice(0, lessons).map((l) => l.abil) };
  refreshBuild(p); recalcStats(p);
}
/** `/learn 3`, `/firsts 5`, `/kit`, `/arms`, `/wear 20`, `/mastery 100`, `/chorus 2`, `/old 1` to 11, `/hour 23`, `/great`, `/great 1` to 6, `/camp`, `/camp 1`, `/cave`, `/cave 1`. */
export function frontGear(zone: Zone, p: PlayerEntity, c: Extract<GearDevCommand, { k: 'front' }>): string {
  if (AT_HOME) return 'Only in the second world.';
  // Inside a hall there is no war and no open land, but there is somebody with a bag.
  if (!zone.front && (c.do === 'old' || c.do === 'chorus')) return 'Not in here.';
  switch (c.do) {
    // So many of his lessons, in the order in which they usually come, 0 for none; so many firsts, those that are nearest.
    case 'learn': {
      const all = lessonsFor(p.classId), n = Math.min(all.length, c.n ?? all.length);
      if (p.front) { p.front = { ...p.front, learned: [] }; refreshBuild(p); }
      for (const l of all.slice(0, n)) learn(zone, p, l.abil);
      return `${n} of ${all.length} learned.`;
    }
    case 'firsts': { const n = c.n ?? 1; if (p.front) { p.front = { ...p.front, did: {} }; refreshBuild(p); } for (const a of nearestFirsts(n)) for (let i = 0; i < (a.kinds ? a.n : 1); i++) did(zone, p, a.what, `dev${i}`, a.kinds ? 1 : a.n); return `${firstsDone(p.front?.did).length} things done for the first time.`; }
    case 'kit': dressForTheWar(p); sendInventory(p); return 'The camp had one left.';
    case 'arms': layArms(zone, 'brutes_maul', p.move.x + Math.sin(p.move.yaw) * 2, p.move.z + Math.cos(p.move.yaw) * 2, p.move.yaw); return 'Somebody big has just lost it.';
    case 'old': { const l = oldOnesNow(zone), o = l[Math.max(0, (c.n ?? 1) - 1) % Math.max(1, l.length)]; if (!o) return 'There is none.'; setOut(zone, { player: p, to: zone.def.id, at: { x: o.x + 24, z: o.z, yaw: -Math.PI / 2 } }); return `${ENEMIES[o.enemy].name}, ${o.level}: 24 m from here.`; }
    case 'hour': { const n = Math.max(0, Math.min(24, c.n ?? 12)); setHour(n); for (const o of zone.players.values()) o.outbox.push(skyMsg()); return `It is ${n} o'clock, for everybody.`; }
    case 'great': {
      const all = greatNow(zone); if (c.n === undefined) return all.map((o, i) => `${i + 1} ${o.g.draft.name}: ${!o.laid ? 'its way is not laid yet' : o.about ? `about, at ${Math.round(o.x)} ${Math.round(o.z)}` : 'not about'}`).join('\n');
      const at = wakeGreat(zone, c.n - 1); if (!at) return 'It has no way yet. Wait a moment, and ask again.';
      setOut(zone, { player: p, to: zone.def.id, at: { x: at.x + 34, z: at.z, yaw: -Math.PI / 2 } }); return `${at.name}: 34 m from here.`;
    }
    // With what it takes; `/camp 1`: and whoever would come to see the fire tonight comes now.
    case 'camp': { if (c.n) return drawGuest(zone, p) ? 'Something has seen it.' : 'You have no camp.'; p.inv = changePurse(p.inv, 0, { [frontMaterial('hide', 0).id]: 6, [frontMaterial('timber', 0).id]: 4, game_meat: 4 }); pitchCamp(zone, p); sendInventory(p); return 'With the compliments of the house.'; }
    // `/cave`: which there are; `/cave 1`: before its mouth; `/cave 11`: in the middle of it.
    case 'cave': {
      if (c.n === undefined) return Array.from({ length: 10 }, (_, i) => delveAt(i)).flatMap((d, i) => (d ? [`${i + 1} ${d.name}`] : [])).join('\n') || 'There are none in this land.';
      const i = (c.n - 1) % 10, at = delveAt(i), mid = heartOf(i); if (!at || !mid) return 'There is no such cave.';
      setOut(zone, { player: p, to: zone.def.id, at: c.n > 10 ? { ...mid, yaw: 0 } : at }); return at.name;
    }
    case 'chorus': return tryChorus(zone, p, Math.min(4, c.n ?? 1));
    case 'marks': {
      const n = Math.max(1, c.n ?? 3);
      p.inv = changePurse(p.inv, 0, { ...Object.fromEntries(RARES.map((r) => [r.id, n])), ...Object.fromEntries(BEST_STUFF.map((id) => [id, 10 * n])) });
      for (const m of MARK_LIST) learnMark(p, m, 2);
      sendInventory(p);
      return `${n} of every rare thing there is, and what it takes to fix them.`;
    }
    case 'mastery': return setMastery(zone, p, kitKnown(p.classId, p.build.known), (c.n ?? 100) / 100, MASTER_MS);
    case 'wear': {
      const left = Math.max(0, Math.min(100, c.n ?? 11)), gear = Object.fromEntries(Object.entries(p.inv.gear).map(([k, i]) => [k, i && !isCrude(i) ? { ...i, worn: Math.round(LASTS_MS * (1 - left / 100)) } : i])) as typeof p.inv.gear;
      p.inv = { ...p.inv, gear };
      writeWear(p, 1, true);
      return `What you wear is good for another ${((left / 100) * LASTS_MS / 3_600_000).toFixed(1)} hours of fighting. The camp\'s own never wears out.`;
    }
  }
}
