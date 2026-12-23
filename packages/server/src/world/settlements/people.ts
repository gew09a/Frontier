import { CELL_M, hashString, mulberry32, resolveCollisions, type InteractableId, type PersonDef } from '@frontier/shared';
import { isOpen, type BuildingId, type TownLayout } from '@frontier/shared/settlements';
import { createNpc, type Entity, type NpcEntity } from '../../sim/entities.ts';
import type { CellFigure, LifeSource } from '../../sim/regions.ts';
import { TICK_MS } from '@frontier/shared';
import { emitAt, type Zone } from '../../sim/zone.ts';
import { watch } from '../townsfolk.ts';
import type { Town, Towns } from './types.ts';

/** Who lives in a settlement: people behind counters, guards at the gates, and others who are on their way somewhere. */

/** What somebody is there for. */
export type Job = 'board' | 'wayfarer' | 'crier' | 'pedlar' | 'innkeeper' | 'keeper' | 'smith' | 'armourer' | 'grocer' | 'priest' | 'captain' | 'warrior' | 'mage' | 'ranger' | 'groom' | 'harbourmaster' | 'villager' | 'guard';
export interface TownRole { town: string; job: Job; /** Walks up and down here. */ beat: Beat | null }
interface Beat { points: readonly { x: number; z: number }[]; i: number; dir: 1 | -1; until: number; pace: number }

type Look = PersonDef['look'];
interface JobDef { title: string; look: Look; lines: readonly string[]; vendor?: PersonDef['vendor']; trainer?: PersonDef['trainer']; inn?: boolean }
const JOBS: Readonly<Record<Exclude<Job, 'board' | 'villager' | 'guard'>, JobDef>> = {
  wayfarer: { title: 'Wayfarer', look: 'folk_peddler', lines: ['Good ground, this. Water, wind from the right side, and nobody\'s. If somebody made it a little quieter around here, I would light a fire and leave it lit.', 'Everybody stops here, and everybody goes on. It only takes one who does not.', 'I have put up a post. When there is a name, it goes on the post.'] },
  crier: { title: 'Crier', look: 'folk_reeve', lines: ['I say what is so. If you want it nicer, go to the inn.', 'I had a bell. They took up a collection, and I sold it to them.', 'Louder than the smithy, cheaper than a letter.'] },
  pedlar: { title: 'Pedlar', look: 'folk_peddler', vendor: 'peddler', lines: ['I was here before the well. Remember that when it has a name.', 'Everything on this cart has been somewhere. So have I.'] },
  innkeeper: { title: 'Innkeeper', look: 'folk_innkeeper', vendor: 'inn', inn: true, lines: ['There is a bed. I will not lie to you about the bed.', 'Boots by the door, trouble outside it.', 'The roof only leaks where nobody sleeps.'] },
  keeper: { title: 'Storekeeper', look: 'folk_corporal', lines: ['It is all here, and it is all written down. I do not lend out the book.', 'Two keys, one lock. The other key drinks.'] },
  smith: { title: 'Weaponsmith', look: 'folk_smith', vendor: 'weapons', lines: ['The first thing I made here was the door. Then I needed something to lock in.', 'It will hold an edge. Whether you will is your business.'] },
  armourer: { title: 'Armourer', look: 'folk_armorer', vendor: 'armor', lines: ['I measure twice. The second time is for how much you flinch.', 'If it pinches, good. It means it is there.'] },
  grocer: { title: 'General Goods', look: 'folk_grocer', vendor: 'general', lines: ['Fresh today. Some of it for the second time.', 'I had a shop in the capital. Then I had a cart. Now I have a shop.'] },
  priest: { title: 'Priestess', look: 'folk_priestess', vendor: 'herbs', lines: ['It has no roof yet that would impress anybody. It keeps the rain off the candles.', 'Drink it all. I bless the bottle, not the sip.'] },
  captain: { title: 'Captain of the Watch', look: 'folk_sergeant', lines: ['Quiet. I write that down every day, and I am always surprised.', 'Eight of us, if you count the dog. I count the dog.'] },
  warrior: { title: 'Warrior Trainer', look: 'folk_knight', trainer: 'warrior', lines: ['Stand up. No, stand. That is the first lesson, and most never get past it.'] },
  mage: { title: 'Mage Trainer', look: 'folk_magister', trainer: 'mage', lines: ['They gave me the shed at the back. I asked for the shed at the back.'] },
  ranger: { title: 'Ranger Trainer', look: 'folk_huntress', trainer: 'ranger', lines: ['Be quiet for as long as it takes to say this. There. That was eleven birds.'] },
  groom: { title: 'Coachman', look: 'folk_carter', lines: ['Four wheels, most days. Where to?', 'The horses know the way. I am here for the conversation.'] },
  harbourmaster: { title: 'Harbour Master', look: 'folk_fisher', vendor: 'fish', lines: ['Ships go when there is water under them. That is most of it.', 'I write down who leaves. Not everybody asks who comes back.'] },
};
/** Who stands at which door. */
const AT: Readonly<Partial<Record<BuildingId, readonly Job[]>>> = {
  inn: ['innkeeper'], storehouse: ['keeper'], smithy: ['smith', 'armourer'], market: ['grocer'], chapel: ['priest'], watch: ['captain'], drillhall: ['warrior', 'mage', 'ranger'], stables: ['groom'], harbour: ['harbourmaster'],
};
const FIRST = 'Anselm Bertha Colm Dorrit Edda Fenn Gerrit Hilde Ivo Jessa Kester Liss Marten Nele Orrin Petra Quent Rosal Sander Tilda Ulric Verra Wim Ysa Barnaby Clemence Dunstan Elspet Garrick Imke Jorun Lambert Maud Oswin Rikard Sunniva Theda Wendel'.split(' ');
const LAST = 'Ashcombe Barrow Cutler Dray Eastman Fuller Grist Hawker Inkpen Joiner Kettle Loftus Marsh Nettle Osier Pike Quill Rush Slater Thorne Underhill Vickers Wainwright Yarrow Bell Cooper Farrow Hedges Lock Mercer Pound Sallow Tuck Weir'.split(' ');
export const nameOfPerson = (town: string, key: string): string => { const rng = mulberry32(hashString(`${town}:${key}`)); return `${FIRST[Math.floor(rng() * FIRST.length)]} ${LAST[Math.floor(rng() * LAST.length)]}`; };

/** What people look like who are only there. Mostly farmers in a hamlet, every trade there is in a city, and children everywhere. */
const FIELD = ['villager', 'folk_farmer', 'folk_farmwife', 'folk_child', 'folk_farmwife', 'folk_trapper'], TRADE = ['folk_carter', 'folk_fisher', 'folk_grocer', 'folk_miner', 'folk_farmwife', 'folk_child', 'folk_monk', 'folk_innkeeper', 'folk_warden', 'folk_magister', 'folk_smith', 'folk_peddler'];
const bodyOf = (town: string, key: string, stage: number): string => { const h = hashString(`${town}:${key}:body`), all = (h >> 6) % 7 < stage - 1 ? TRADE : FIELD; return all[h % all.length]!; };
interface Figure extends CellFigure { x: number; z: number }
const made = new WeakMap<TownLayout, { key: string; list: readonly Figure[] }>();
/** Doors that close and guards that walk change who is there, and not a single wall. */
export const folkKey = (t: Town): string => `${t.s.built.filter((b) => !b.shut && !b.harmed).map((b) => b.kind).join()}|${(t.s.policy.war ?? 0) >= 2}`;
/** Everybody who lives here, worked out once per layout. Closed doors have nobody in front of them. */
function figuresOf(t: Town): readonly Figure[] {
  const l = t.layout!, known = made.get(l), key = folkKey(t);
  if (known?.key === key) return known.list;
  const out: Figure[] = [], { s } = t, { greens: g } = l.plan, rng = mulberry32(hashString(`${s.id}:people`));
  const put = (job: Job, key: string, x: number, z: number, yaw: number, beat: Beat['points'] | null = null): void => {
    const def = job === 'board' || job === 'villager' || job === 'guard' ? null : JOBS[job], role: InteractableId = job === 'villager' ? 'villager' : job === 'guard' ? 'guard' : job === 'board' ? 'thing' : 'person', name = job === 'board' ? 'Notice Board' : job === 'guard' ? 'Town Guard' : nameOfPerson(s.id, key);
    out.push({ key: `${job}:${key}`, x, z, make: (zone) => {
      const person = def ? { id: `town_${job}` as PersonDef['id'], name, title: def.title, look: def.look, area: 'larkwell' as const, x, z, yaw, lines: def.lines, ...(def.vendor ? { vendor: def.vendor } : {}), ...(def.trainer ? { trainer: def.trainer } : {}), ...(def.inn ? { inn: true } : {}) } satisfies PersonDef : null;
      // Nobody stands in a stall or halfway in a wall.
      const at = job === 'board' || beat ? { x, z } : resolveCollisions(zone.collision, x, z, 0.5);
      const e = createNpc(zone.nextId(), role, name, null, at.x, at.z, yaw, zone.collision, { person, ...(job === 'board' ? { body: 'notice_board' } : job === 'villager' ? { body: bodyOf(s.id, key, s.stage) } : {}) });
      if (job === 'board') { e.kind = 'object'; e.wire.k = 'object'; }
      e.town = { town: s.id, job, beat: beat && beat.length > 3 ? { points: beat, i: Math.floor(beat.length * ((hashString(key) % 97) / 97)), dir: hashString(key) % 2 ? 1 : -1, until: 0, pace: 1.1 + ((hashString(key) >> 8) % 40) / 100 } : null };
      return e;
    } });
  };
  if (s.stage === 0) { put('wayfarer', 'wayfarer', g.hearth.x - 0.6, g.hearth.z + 1.4, 0.7); made.set(l, { key, list: out }); return out; }
  if (s.stage >= 2) { put('board', 'board', g.board.x + Math.sin(g.board.yaw) * 0.4, g.board.z + Math.cos(g.board.yaw) * 0.4, g.board.yaw); put('crier', 'crier', g.crier.x, g.crier.z, Math.atan2(g.hearth.x - g.crier.x, g.hearth.z - g.crier.z)); }
  if (s.stage >= 2 && !isOpen(s, 'market')) { const q = g.stalls[5] ?? g.crier; put('pedlar', 'pedlar', q.x + Math.sin(q.yaw) * 2, q.z + Math.cos(q.yaw) * 2, q.yaw); }
  for (const [kind, jobs] of Object.entries(AT) as [BuildingId, readonly Job[]][]) {
    const front = l.fronts.get(kind);
    if (!front || !isOpen(s, kind)) continue;
    jobs.forEach((job, i) => { const off = (i - (jobs.length - 1) / 2) * 2.3 + (jobs.length === 1 ? 1.3 : 0); put(job, kind, front.x + Math.cos(front.yaw) * off + Math.sin(front.yaw) * 0.5, front.z - Math.sin(front.yaw) * off + Math.cos(front.yaw) * 0.5, front.yaw); });
  }
  // The watch: one or two at every way in, more of them where there is a house for them.
  const posts = l.posts.slice(0, isOpen(s, 'watch') ? 16 : 6);
  posts.forEach((p, i) => { if (s.stage >= 4 || i === 0) put('guard', `post${i}`, p.x, p.z, p.yaw); });
  // A place known for its arms has some that walk the streets as well.
  if ((s.policy.war ?? 0) >= 2) l.streets.filter((r) => r.kind === 'main' || r.kind === 'road').slice(0, 4).forEach((r, i) => { const line = r.points.filter((_, k) => k % 2 === 0); if (line.length > 3) put('guard', `walk${i}`, line[0]!.x, line[0]!.z, 0, line); });
  // Everybody else. Streets are what they walk on, up and down.
  const beats = l.streets.filter((r) => r.points.length > 6), crowd = [0, 1, 3, 6, 10, 18, 28, 40][s.stage]!;
  for (let i = 0; i < crowd; i++) {
    const street = beats[Math.floor(rng() * beats.length)];
    if (!street || i % 4 === 0) {
      // In twos and threes round the fire, the well, the stalls. Not where everybody else arrives.
      const spots = [g.hearth, g.well, g.crier, g.hearth, ...g.stalls.slice(0, 3)], q = spots[i >> 2] ?? spots[i % spots.length]!, a = rng() * 6.283, r = 2.6 + rng() * 1.6, x = q.x + Math.sin(a) * r, z = q.z + Math.cos(a) * r;
      if (Math.hypot(x - g.wake.x, z - g.wake.z) > 3.2) put('villager', `idle${i}`, x, z, a + Math.PI + (rng() - 0.5));
      continue;
    }
    // Everybody keeps to a side of their own, so that two who meet pass each other.
    const side = (rng() - 0.5) * (street.half - 0.5) * 2, from = Math.floor(rng() * (street.points.length - 5)), pts = street.points.slice(from, from + 6 + Math.floor(rng() * 14)), line = pts.map((p, k) => { const b = pts[Math.min(pts.length - 1, k + 1)]!, c = pts[Math.max(0, k - 1)]!, len = Math.hypot(b.x - c.x, b.z - c.z) || 1; return { x: p.x - ((b.z - c.z) / len) * side, z: p.z + ((b.x - c.x) / len) * side }; });
    put('villager', `walk${i}`, line[0]!.x, line[0]!.z, 0, line);
  }
  if (isOpen(s, 'storehouse')) { const f = l.fronts.get('storehouse'); if (f) out.push({ key: 'chest', x: f.x, z: f.z, make: (zone) => { const e = createNpc(zone.nextId(), 'storehouse_chest', 'Storehouse', null, f.x - Math.cos(f.yaw) * 1.4, f.z + Math.sin(f.yaw) * 1.4, f.yaw, zone.collision); e.town = { town: s.id, job: 'keeper', beat: null }; return e; } }); }
  made.set(l, { key, list: out });
  return out;
}

/** They live by cells like everybody else out here. */
export const townLife = (w: Towns): LifeSource => ({
  id: 'towns',
  cell(cx, cz) {
    const figures: CellFigure[] = [], x0 = cx * CELL_M, z0 = cz * CELL_M;
    for (const t of w.all.values()) {
      if (!t.layout || Math.abs(t.s.x - x0) > 420 || Math.abs(t.s.z - z0) > 420) continue;
      for (const f of figuresOf(t)) if (f.x >= x0 && f.x < x0 + CELL_M && f.z >= z0 && f.z < z0 + CELL_M) figures.push({ key: `${t.s.id}/${f.key}`, make: f.make });
    }
    return figures.length ? { figures } : null;
  },
  // Nothing wild comes out of the ground between the houses.
  // Nor does anybody camp there, whoever has put them down before there was a town.
  home: (x, z) => { for (const t of w.all.values()) if (t.layout && t.s.stage >= 2 && Math.hypot(t.layout.plan.centre.x - x, t.layout.plan.centre.z - z) < t.layout.radius + 4) return true; return false; },
  owns: (x, z) => { for (const t of w.all.values()) if (t.layout && Math.hypot(t.s.x - x, t.s.z - z) < t.layout.radius + 30) return true; return false; },
});

/** Zone system: guards keep an eye on things, and people walk. Only where cells are alive, which is where people see it. */
export function runTownsfolk(zone: Zone): void {
  if (!zone.towns || zone.players.size === 0) return;
  for (const e of zone.npcs.values()) {
    if (!e.town) continue;
    if (e.town.job === 'crier' && zone.now >= e.nextSwingAt) shout(zone, e);
    if (e.town.job === 'guard' && zone.now >= e.nextSwingAt) { const s = zone.towns.all.get(e.town.town)?.s; watch(zone, e, s && isOpen(s, 'watch') ? 8 : 0, (s?.policy.war ?? 0) >= 3 ? 1.7 : 1); }
    // Whoever has just shot at something stands still for a moment.
    if (e.town.beat && (e.town.job !== 'guard' || zone.now > e.lastCombatAt + 2500)) stroll(zone, e, e.town.beat); else if (e.town.beat) e.spd = 0;
  }
}
const EARSHOT = 24, near: Entity[] = [];
/** What has happened lately, now and then, and only to somebody. */
function shout(zone: Zone, e: NpcEntity): void {
  const t = zone.towns!.all.get(e.town!.town), first = e.nextSwingAt === 0;
  e.nextSwingAt = zone.now + 38_000 + ((e.id * 104_729) % 24_000);
  if (!t?.s.news.length || first) return;
  for (const o of zone.grid.query(e.move.x, e.move.z, EARSHOT, near)) if (o.kind === 'player') { emitAt(zone, { e: 'say', id: e.id, text: t.s.news[(zone.tick >> 9) % Math.min(3, t.s.news.length)]!.text }, e.move.x, e.move.z); return; }
}
function stroll(zone: Zone, e: NpcEntity, b: Beat): void {
  if (zone.now < b.until) { e.spd = 0; return; }
  const to = b.points[b.i]!, dx = to.x - e.move.x, dz = to.z - e.move.z, d = Math.hypot(dx, dz), step = (b.pace * TICK_MS) / 1000;
  if (d <= step) {
    b.i += b.dir;
    if (b.i < 0 || b.i >= b.points.length) { b.dir = b.dir === 1 ? -1 : 1; b.i += b.dir * 2; b.until = zone.now + 2500 + ((e.id * 7919) % 6000); } else if ((e.id + b.i) % 9 === 0) b.until = zone.now + 1500;
    b.i = Math.max(0, Math.min(b.points.length - 1, b.i));
    return;
  }
  e.move.x += (dx / d) * step; e.move.z += (dz / d) * step;
  e.move.y = zone.collision.height(e.move.x, e.move.z);
  // They turn as they walk, they do not snap round.
  const want = Math.atan2(dx, dz), turn = Math.atan2(Math.sin(want - e.move.yaw), Math.cos(want - e.move.yaw));
  e.move.yaw += Math.max(-0.22, Math.min(0.22, turn));
  e.spd = b.pace;
}
