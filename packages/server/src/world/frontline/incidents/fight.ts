import { ENEMIES, enemyStats, regionAt, resolveCollisions, type EnemyId } from '@frontier/shared';
import { forThem, levelOf, spotAt, stageNow, thickOf, whoIn, wildOf, type Trouble, type WildDef } from '@frontier/shared/frontline';
import { requestState } from '../../../sim/ai/types.ts';
import { createEnemy, type EnemyEntity, type PlayerEntity } from '../../../sim/entities.ts';
import { addEntity, removeEntity } from '../../../sim/zone.ts';
import { luckOf } from '../war/state.ts';
import { troubleSpawn } from './life.ts';
import type { Live, TroubleHere } from './state.ts';

/** What goes on at a place of trouble while people are there: what they break does not mend under their hands, and somebody comes to see who is at it. */
const FIRST_MS = 5000, GO_M = 75, /** A post nobody has hit for so long mends, and nobody comes for it any more: time to draw breath. */ LEFT_MS = 40_000, GRUDGE_MS = 6000, /** And so soon does everybody notice that he has stopped: until he goes on nobody else comes out, and he gets his breath back. What has been broken off a post stays off. */ LET_GO_MS = 8000;
export function tendFight(h: TroubleHere, t: Trouble, l: Live, there: readonly PlayerEntity[]): void {
  const { zone } = h, p = wildOf(h.f.plan, t.place)!, s = stageNow(t);
  let hot = s.press?.on === true && (t.parts.includes(0) || t.keeper !== 'none'), at = hot;
  for (const e of zone.enemies.values()) {
    const mine = troubleSpawn(e.slot?.spawn);
    if (!mine || mine.trouble !== t.id || mine.part === null || e.state === 'dead') continue;
    if (e.def.still) measure(e, s, there.length);
    if (e.hp >= e.stats.maxHp - 0.5) {
      l.hit.delete(e.id);
      // A whole post bears nobody a grudge: whoever has only grazed it is not kept out of breath by it.
      if (e.def.still && e.threat.entries.size > 0 && zone.now - e.lastCombatAt > GRUDGE_MS) { e.threat.entries.clear(); e.credit.clear(); }
      continue;
    }
    let was = l.hit.get(e.id); if (!was || e.hp < was.hp) l.hit.set(e.id, was = { hp: e.hp, at: zone.now });
    if (e.def.still && (there.length === 0 || zone.now - was.at > LEFT_MS)) continue;
    // Whoever has to see to somebody else in between does not begin again.
    hot = true; if (!e.def.still) { at = true; continue; }
    // Its last blow long enough ago: it holds nothing against him either, but it does not mend before LEFT_MS.
    e.lastCombatAt = zone.now; if (zone.now - was.at < LET_GO_MS) at = true; else if (e.threat.entries.size > 0) e.threat.entries.clear();
  }
  for (const id of l.pressed) { const e = zone.enemies.get(id); if (!e || e.state === 'dead') l.pressed.delete(id); else if (there.length === 0 && e.threat.entries.size === 0) { removeEntity(zone, id); l.pressed.delete(id); } }
  if (!hot || !s.press || there.length === 0) { l.pressAt = 0; return; }
  if (l.pressAt === 0) { l.pressAt = zone.now + FIRST_MS; return; }
  if (!at) { l.pressAt = Math.max(l.pressAt, zone.now + FIRST_MS); return; }
  if (zone.now < l.pressAt) return;
  // A squad comes together or not at all: no more of them than there is room for, and never one by himself while the others wait.
  const k = forThem(s, there.length), squad = Math.round(s.press.men * k), room = Math.round(s.press.most * k) - l.pressed.size, men = room >= Math.ceil(squad / 2) ? Math.min(room, squad) : 0;
  l.pressAt = zone.now + (men > 0 ? s.press.every : 4000);
  const at0 = Math.floor(luckOf(`${t.id}:${l.pressAt}`) * there.length);
  for (let i = 0; i < men; i++) comeOut(h, t, l, p, there[(at0 + Math.floor(i / 4)) % there.length]!, i);
}
/** What only stands there is as thick as its stage wants, a little more for many; whoever comes later finds it as it is once somebody has begun. */
function measure(e: EnemyEntity, s: { readonly people: number }, there: number): void {
  const k = forThem(s, there), n = Math.round(k * 100);
  if (e.measuredFor === n || (e.measuredFor > 0 && (e.hp < e.stats.maxHp || there === 0))) return;
  const stats = enemyStats(e.def, e.level), maxHp = Math.round(stats.maxHp * thickOf(s) * k);
  e.stats = { ...stats, maxHp }; e.hp = maxHp; e.measuredFor = n;
}
/** Out of the gate in rows of three, or up out of the middle where there is none, and at whoever is at work. */
function comeOut(h: TroubleHere, t: Trouble, l: Live, p: WildDef, at: PlayerEntity, i: number): void {
  const { zone, f } = h, s = stageNow(t), who = s.press!.who, a = i * 2.4 + zone.now * 0.001, from = t.kind === 'rift' ? spotAt(p, ((i % 3) - 1) * 1.1, 1.4 - Math.floor(i / 3) * 1.3) : spotAt(p, Math.sin(a) * 1.6, Math.cos(a) * 1.6), x = from.x, z = from.z, level = levelOf(f.plan, t.node, 0);
  if (Math.hypot(at.move.x - p.x, at.move.z - p.z) > GO_M) return;
  const id = whoIn(who[(i + Math.floor(zone.now / 1000)) % who.length]!, regionAt(p.x, p.z), luckOf(`${t.id}:${i}:${l.pressAt}`)) as EnemyId, free = resolveCollisions(zone.collision, x, z, 0.5);
  const e = createEnemy(zone.nextId(), ENEMIES[id], level, free.x, free.z, Math.atan2(at.move.x - x, at.move.z - z), 0, null, zone.collision);
  e.march = { path: [{ x, z }, { x: at.move.x, z: at.move.z }], next: 1, aside: 0, arrived: false, siege: `trouble:${t.id}`, patrol: false, run: 5, gate: 0, yard: { x: at.move.x, z: at.move.z, from: 2, to: 9 }, prowlAt: 0 };
  e.awakeUntil = Infinity; requestState(e, 'march'); addEntity(zone, e);
  l.pressed.add(e.id);
}
