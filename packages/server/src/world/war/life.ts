import { CELL_M, hashString, holdBuilt, holdLayout, resolveCollisions, type HoldDef, type InteractableId, type PersonDef } from '@frontier/shared';
import { buildOn } from '../../sim/building.ts';
import { createNpc } from '../../sim/entities.ts';
import type { CellFigure, CellSpawn, LifeSource } from '../../sim/regions.ts';
import { nameOfPerson } from '../settlements/people.ts';
import { settledOn, CAPTAIN_BACK_MS, GUARD_BACK_MS } from './war.ts';
import type { Hold, HoldRole, War } from './types.ts';

/** Holds as ground: the walls go up through `buildOn`, and whoever is in them is a source of life like any other. */

/** A spawn that knows which hold it belongs to (events.ts asks). */
export interface HoldCellSpawn extends CellSpawn { hold: string; captain?: true }
export const holdSpawn = (s: object | null | undefined): HoldCellSpawn | null => (s && 'hold' in s ? (s as HoldCellSpawn) : null);

/** Laid out when somebody comes this near. */
const SEEN_M = 330;
const keyOf = (w: War, h: Hold): string => (settledOn(w, h) ? 'town' : `${h.s.owner}${h.s.strength}`);

/** At most one a tick, the nearest first: laying out a fort takes some milliseconds. A tenth of them is looked at each tick; from this far away nobody can tell. */
const ROUNDS = 10;
export function raiseHolds(w: War): void {
  let next: Hold | null = null, best = SEEN_M, i = w.zone.tick;
  for (const h of w.holds.values()) {
    if (i++ % ROUNDS !== 0 || h.built === keyOf(w, h)) continue;
    for (const p of w.zone.players.values()) { const d = Math.hypot(p.move.x - h.def.x, p.move.z - h.def.z) - h.def.r; if (d < best) { best = d; next = h; } }
  }
  if (next) raiseHold(w, next);
}
/** A stronghold takes a tenth of a second and more to lay out on a slow machine, all in the step in which somebody first comes near. What is laid out is remembered, so a server does it while it still waits for the world. */
const LARGE: ReadonlySet<HoldDef['kind']> = new Set(['stronghold', 'fort', 'kiln']);
export function layAhead(w: War): void { for (const h of w.holds.values()) if (LARGE.has(h.def.kind) && !settledOn(w, h)) holdLayout(h.def, h.s.owner, h.s.strength); }
export function raiseHold(w: War, h: Hold): void {
  const key = keyOf(w, h);
  if (h.built === key) return;
  h.built = key;
  h.layout = key === 'town' ? null : holdLayout(h.def, h.s.owner, h.s.strength);
  made.delete(h);
  if (w.zone.land) buildOn(w.zone, `hold:${h.def.id}`, h.layout ? holdBuilt(h.layout) : null);
}

// ── Who is in it ────────────────────────────────────────────────────────────────

type Look = PersonDef['look'];
/** What the layout calls them, and what they do here: the one who has the say, those with pikes, those in cages and those at work. */
const JOB = { prisoner: 'prisoner', worker: 'worker', local: 'warden', armed: 'guard', merchant: 'merchant' } as const;
const LINES: Readonly<Record<'prisoner' | 'worker' | 'guard' | 'warden' | 'merchant' | 'caged', readonly string[]>> = {
  worker: ['Do not talk to me. He counts that as well.', 'Two loads a day, and the second one is for the feed of the ox. We have no ox.', 'I used to do this for money. You would be surprised how much slower one was.', 'If you are here to buy, it is all sold. If you are here for the other thing, he is by the fire.'],
  caged: ['The key is on him. The one who shouts.', 'I owed them two sheep. Then I owed them for the feed.', 'Do not mind me. Mind the one behind you.', 'They count us morning and evening. One of us is always wrong.'],
  prisoner: ['I am going home. If it is still there, I am going in.'],
  guard: ['I had a fork in my hand this morning. This is heavier.', 'We drew lots for the night watch. I have never been lucky.', 'They will be back. They leave their boots here, they are bound to come back.', 'If you see smoke, it is ours. If you see a lot of smoke, it is not.'],
  warden: ['We have eleven bolts and a gate that does not shut. Write that down as a yes.', 'They want it back. Everybody wants something back.', 'The fire stays out. We cook on the other one. It is a matter of principle, and of smell.'],
  merchant: ['Fresh out of a Host wagon. I am not asking what it was before.', 'I follow the trouble, at a distance. It buys well and it sells better.'],
};
const TITLES: Readonly<Record<string, string>> = { guard: 'Took Up a Pike', warden: 'Has the Say Here', merchant: 'Pedlar', prisoner: 'Prisoner of the Host', worker: 'Works Off a Debt' };
const LATE: readonly Look[] = ['folk_farmer', 'folk_huntress', 'folk_smith', 'folk_trapper', 'folk_miner', 'folk_farmwife'];
const made = new WeakMap<Hold, { spawns: Map<number, HoldCellSpawn[]>; figures: Map<number, CellFigure[]> }>();
const cellKey = (x: number, z: number): number => Math.floor(x / CELL_M + 4096) * 8192 + Math.floor(z / CELL_M + 4096);
const into = <T>(m: Map<number, T[]>, x: number, z: number, v: T): void => { const k = cellKey(x, z), l = m.get(k); if (l) l.push(v); else m.set(k, [v]); };

function sorted(w: War, h: Hold): { spawns: Map<number, HoldCellSpawn[]>; figures: Map<number, CellFigure[]> } {
  const known = made.get(h);
  if (known) return known;
  const spawns = new Map<number, HoldCellSpawn[]>(), figures = new Map<number, CellFigure[]>(), l = h.layout!, { def } = h, host = h.s.owner === 'host';
  for (const s of l.spawns) into(spawns, s.x, s.z, { key: `${def.id}/${s.key}`, hold: def.id, enemy: s.enemy, x: s.x, z: s.z, level: s.level, roam: s.roam, respawnMs: s.role === 'captain' ? CAPTAIN_BACK_MS : GUARD_BACK_MS, ...(s.route ? { route: s.route } : {}), ...(s.role === 'captain' ? { captain: true as const } : {}) });
  const put = (key: string, job: HoldRole['job'], role: InteractableId, name: string, x: number, z: number, yaw: number, body: string, person: PersonDef | null = null): void => into(figures, x, z, { key: `${def.id}/${h.s.owner}/${key}`, make: (zone) => {
    // The fire stands where its stones are; people step out of walls.
    const at = role === 'thing' ? { x, z } : resolveCollisions(zone.collision, x, z, 0.45), e = createNpc(zone.nextId(), role, name, null, at.x, at.z, yaw, zone.collision, { body, person });
    if (role === 'thing') { e.kind = 'object'; e.wire.k = 'object'; }
    e.hold = { hold: def.id, job };
    return e;
  } });
  if (host) for (const t of l.things) if (t.kind === 'fire') put(t.key, 'fire', 'thing', `Fire of ${def.name}`, t.x, t.z, t.yaw, 'war_fire');
  for (const p of l.people) {
    const job = JOB[p.kind], name = nameOfPerson(def.id, p.key), lines = LINES[host && job === 'prisoner' ? 'caged' : job], look = p.look as Look;
    put(p.key, job, 'person', name, p.x, p.z, p.yaw, p.look, { id: `hold_${job}` as PersonDef['id'], name, title: TITLES[job]!, look, area: 'larkwell', x: p.x, z: p.z, yaw: p.yaw, lines, ...(job === 'merchant' ? { vendor: 'peddler' as const } : {}) });
  }
  // Word gets round: with every step in strength two more have come, and stand where the road comes in.
  const g = l.gates[0], post = g ?? { x: l.door.x, z: l.door.z, yaw: def.yaw };
  if (!host) for (let k = 0; k < (h.s.strength - 1) * 2; k++) {
    const side = (k % 2 ? 1 : -1) * (3.4 + (k >> 1) * 2.4), x = post.x + Math.cos(post.yaw) * side - Math.sin(post.yaw) * 2.5, z = post.z - Math.sin(post.yaw) * side - Math.cos(post.yaw) * 2.5, name = nameOfPerson(def.id, `late${k}`), look = LATE[(hashString(name) >>> 3) % LATE.length]!;
    put(`late.${k}`, 'guard', 'person', name, x, z, post.yaw, look, { id: 'hold_guard' as PersonDef['id'], name, title: TITLES.guard!, look, area: 'larkwell', x, z, yaw: post.yaw, lines: LINES.guard });
  }
  const out = { spawns, figures };
  made.set(h, out);
  return out;
}

/** Holds by the cells their layouts may reach into: twice the radius and a little more (see layouts.ts). */
let byCell: Map<number, HoldDef[]> | null = null;
const reachOf = (d: HoldDef): number => d.r * 2.2 + 14;
function near(w: War, cx: number, cz: number): readonly HoldDef[] {
  if (!byCell) { byCell = new Map(); for (const { def: d } of w.holds.values()) { const r = reachOf(d); for (let x = Math.floor((d.x - r) / CELL_M); x <= Math.floor((d.x + r) / CELL_M); x++) for (let z = Math.floor((d.z - r) / CELL_M); z <= Math.floor((d.z + r) / CELL_M); z++) into(byCell, (x + 0.5) * CELL_M, (z + 0.5) * CELL_M, d); } }
  return byCell.get(cellKey((cx + 0.5) * CELL_M, (cz + 0.5) * CELL_M)) ?? [];
}
export const warLife = (w: War): LifeSource => ({
  id: 'war',
  cell(cx, cz) {
    const spawns: CellSpawn[] = [], figures: CellFigure[] = [], key = cellKey((cx + 0.5) * CELL_M, (cz + 0.5) * CELL_M);
    for (const d of near(w, cx, cz)) {
      const h = w.holds.get(d.id)!;
      // Not laid out yet: when its walls go up, the cells round it are asked again.
      if (!h.layout) continue;
      const all = sorted(w, h);
      spawns.push(...(all.spawns.get(key) ?? [])); figures.push(...(all.figures.get(key) ?? []));
    }
    return spawns.length + figures.length ? { spawns, figures } : null;
  },
  // Whoever has it, nothing wild makes its bed there.
  home: (x, z) => { for (const d of near(w, Math.floor(x / CELL_M), Math.floor(z / CELL_M))) if (Math.hypot(d.x - x, d.z - z) < d.r + 4) return true; return false; },
  owns: (x, z) => { for (const d of near(w, Math.floor(x / CELL_M), Math.floor(z / CELL_M))) if (Math.hypot(d.x - x, d.z - z) < d.r + 24) return true; return false; },
});
