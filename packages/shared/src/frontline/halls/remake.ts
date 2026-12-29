import type { EnemyDef } from '../../data/enemies.ts';
import type { DungeonPiece } from '../../dungeons/list.ts';
import { EFFECTS, NAMES } from './names.ts';
import { inShape } from './shape.ts';
import type { DungeonDef, DungeonLoot, FixtureDef, PackDef, PropDef, Pt, Rule } from '../../dungeons/types.ts';
import type { FrontFoeId } from '../foes.ts';
import type { HallZone } from './types.ts';

/**
 * A hall out of a dungeon of the old world: the same floors, walls, furniture, fights and rules, or a part of them, with other people in it, other
 * words and another strength. Nothing of the old one is touched, and what is changed there changes here as well. A pure function of two tables:
 * a further hall is a table (docs/FRONTLINE.md). Whatever it leaves out falls away with everything that hangs on it, and whoever is or says
 * something in it without the table saying who or what is a fault, so that nobody of the old world talks in this one.
 */
export interface Skin { name: string; title?: string; body: string; tint?: readonly [string, number]; scale?: number; /** At which strength; the numbers follow from the old ones. */ level: number }
export interface Remake {
  id: HallZone; name: string; blurb: string; ending: string;
  strength: readonly [number, number]; party?: readonly [number, number];
  /** Rooms it keeps, and what they are called here. */ rooms: Readonly<Record<string, string>>;
  /** Who does what whom did there. The key is the old one's id, `id` the new one's. */ who: Readonly<Record<string, Skin & { id: FrontFoeId }>>;
  /** Which of its fights ends it. */ last: string;
  /** Word for word: what is said, written on the wall, or told. */ words: Readonly<Record<string, string>>;
  /** What one can use: another name for what there was, and what there was not. */ fixtures?: Readonly<Record<string, Partial<FixtureDef>>>; more?: readonly FixtureDef[];
  /** Of what one could use there, and of its doors: these are not here. */ omits?: readonly string[];
  /** Taken away, by where it stands: metres. */ without?: readonly PropDef['kind'][];
  rules?: readonly Rule[];
}

/** Somebody at another strength: what he has more for each level he has less for each level down. */
export function atStrength(e: EnemyDef, level: number): EnemyDef {
  const d = level - e.level;
  return { ...e, level, hp: Math.max(1, e.hp + e.hpPerLevel * d), power: Math.max(1, Math.round((e.power + e.powerPerLevel * d) * 10) / 10), armor: Math.max(0, e.armor + 6 * d) };
}

type Json = string | number | boolean | null | undefined | readonly Json[] | { readonly [k: string]: Json };
/** Every string in it, handed over with the key it stands under. */
const each = (v: Json, key: string, f: (s: string, key: string) => string): Json => (typeof v === 'string' ? f(v, key) : Array.isArray(v) ? v.map((q: Json) => each(q, key, f)) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, q]) => [k, each(q, k, f)])) : v);
/** What a sentence for people stands under. */
const SAID: ReadonlySet<string> = new Set(['text', 'else', 'falls', 'rises', 'say']);

export function remake(old: DungeonPiece, r: Remake): DungeonPiece {
  const was: DungeonDef = old.def, has = (room: string): boolean => Object.hasOwn(r.rooms, room), missing = (what: string): never => { throw new Error(`${r.id}: ${what}`); };
  const floors = was.floors.filter((f) => has(f.room)), on = (x: number, z: number, by = 0): boolean => floors.some((f) => inShape(f.shape, x, z, by));
  const who = (id: string): string => (Object.hasOwn(r.who, id) ? r.who[id]!.id : missing(`nobody does what ${id} did`));
  const packs = was.packs.filter((p) => has(p.room)), bosses = was.bosses.filter((b) => has(b.room)), gates = was.gates.filter((g) => on(g.x, g.z) && !r.omits?.includes(g.id)), checkpoints = was.checkpoints.filter((c) => on(c.x, c.z));
  const pools = was.pools.map((p) => ({ ...p, shapes: p.shapes.filter((s) => on(...middle(s))) })).filter((p) => p.shapes.length > 0), named = JSON.stringify([bosses, r.rules ?? []]), marks = Object.fromEntries(Object.entries(was.marks).filter(([k, m]) => on(m.x, m.z) || named.includes(`"${k}"`)));
  const ids = (l: readonly { id: string }[]): ReadonlySet<string> => new Set(l.map((o) => o.id)), of = { boss: ids(bosses), pack: ids(packs), gate: ids(gates), pool: ids(pools), point: ids(checkpoints), enter: new Set(Object.keys(r.rooms)) };
  /** Does what this waits for happen here? */
  const happens = (word: string, use: ReadonlySet<string>): boolean => word.split('+').every((w) => { const [k, id] = w.split(':') as [string, string]; return k === 'boss' ? of.boss.has(id) : k === 'pack' ? of.pack.has(id) : k === 'pool' ? of.pool.has(id) : k === 'use' ? use.has(id) : k === 'enter' ? of.enter.has(id) : k === 'adds' ? Object.hasOwn(r.who, id) : true; });
  // What waits for something that waits for something: until nothing more falls away.
  let kept: readonly FixtureDef[] = [...was.fixtures.filter((f) => on(f.x, f.z) && !r.omits?.includes(f.id)), ...r.more ?? []];
  for (let n = -1; n !== kept.length;) { n = kept.length; const use = ids(kept); kept = kept.filter((f) => [f.needs, f.waits, f.until, f.mine].every((w) => w === undefined || happens(w, use))); }
  const use = ids(kept), rules = [...was.rules.filter((q) => happens(q.on, use)).map((q): Rule => ({ ...q, do: q.do.filter((a) => (a.t === 'gate' ? of.gate.has(a.id) : a.t === 'checkpoint' ? of.point.has(a.id) : a.t === 'water' ? of.pool.has(a.pool) : a.t === 'pack' ? of.pack.has(a.id) : true)) })).filter((q) => q.do.length > 0), ...r.rules ?? []];
  const fresh: ReadonlySet<string> = new Set((JSON.stringify([r.more ?? [], r.rules ?? [], r.fixtures ?? {}]).match(/"(?:[^"\\]|\\.)*"/g) ?? []).map((s) => JSON.parse(s) as string));
  const say = (s: string): string => (Object.hasOwn(r.words, s) ? r.words[s]! : fresh.has(s) ? s : missing(`nobody has written anything for "${s}"`));
  /** Names of people and sentences, wherever they stand. */
  const told = <T,>(v: T): T => each(v as Json, '', (s, key) => (key === 'enemy' ? who(s) : key === 'on' && s.includes('adds:') ? s.split('+').map((w) => { const [k, id, end] = w.split(':') as [string, string, string]; return k === 'adds' ? `adds:${who(id)}:${end}` : w; }).join('+') : SAID.has(key) ? say(s) : s)) as T;
  const plain = (kind: DungeonLoot['kind']): DungeonLoot => ({ kind, level: r.strength[1], coins: [0, 0] }), loot: Record<string, DungeonLoot> = { dungeon_trash: plain('pack') };
  for (const b of bosses) loot[b.loot] = plain(b.id === r.last ? 'last' : 'boss');
  for (const f of kept) if (f.loot) loot[f.loot] = plain(was.loot[f.loot]?.kind ?? 'chest');
  const hurts = new Set(JSON.stringify(bosses).match(/"hazard":"[^"]+"/g) ?? []), room = (id: string): string => r.rooms[id]!;
  if (!of.boss.has(r.last)) missing(`it is to end with ${r.last}, who is not in it`);
  const def: DungeonDef = {
    id: r.id, name: r.name, blurb: r.blurb, ending: r.ending, levels: r.strength, ...(r.party ? { party: r.party } : {}), site: r.id,
    rooms: was.rooms.filter((q) => has(q.id)).map((q) => ({ ...q, name: room(q.id) })), floors, gates, pools, marks,
    // A lamp on the wall and a window hang a hand's breadth beside the floor.
    props: was.props.filter((p) => on(p.x, p.z, 0.8) && !r.without?.includes(p.kind)),
    fixtures: kept.map((f) => { const o = r.fixtures?.[f.id], q = { ...f, ...o }; if (was.fixtures.includes(f) && !o?.name) missing(`${f.id} has no name of its own`); return told(q); }),
    packs: told(packs) as readonly PackDef[], traps: was.traps.filter((t) => on(t.x, t.z) && (!t.until || happens(t.until, use))),
    bosses: told(bosses).map(({ last: _last, optional, ...b }) => ({ ...b, ...(b.id === r.last ? { last: true } : optional ? { optional } : {}) })),
    hazards: was.hazards.filter((h) => hurts.has(`"hazard":"${h.id}"`)).map((h) => ({ ...h, name: NAMES[h.id] ?? h.name })), rules: told(rules),
    checkpoints: checkpoints.map((c) => ({ ...c, name: r.words[c.name] ?? missing(`the waking place ${c.id} has no name`) })), loot,
  };
  const enemies = Object.fromEntries(Object.entries(r.who).map(([id, { level, tint, scale, title, ...s }]): [string, EnemyDef] => {
    const { title: _title, tint: _tint, ...e } = atStrength(old.enemies[id] ?? missing(`there never was a ${id}`), level);
    return [s.id, { ...e, ...s, spoils: 'none', loot: e.loot === 'dungeon_trash' ? e.loot : 'none', ...(title ? { title } : {}), ...(tint ? { tint } : {}), scale: scale ?? e.scale } as EnemyDef];
  }));
  const does = new Set(Object.values(enemies).flatMap((e) => e.abilities)), cast = JSON.stringify(def.bosses);
  return { def, enemies, auras: old.auras.map((a) => ({ ...a, ...EFFECTS[a.id] })), abilities: old.abilities.filter((a) => does.has(a.id) || cast.includes(`"${a.id}"`)).map((a) => ({ ...a, name: NAMES[a.id] ?? a.name })) };
}
const middle = (s: readonly Pt[]): [number, number] => [s.reduce((m, p) => m + p[0], 0) / s.length, s.reduce((m, p) => m + p[1], 0) / s.length];
