import type { Notice } from '@frontier/shared';
import type { Entity, NpcEntity, PlayerEntity } from '../../sim/entities.ts';
import { emitAt, type Zone } from '../../sim/zone.ts';
import { isDark } from '../vale/night.ts';

/** What people say when nobody has asked them. One voice at a time in anybody's ears: a word about what he has done, about how he looks, a greeting, or two of them among themselves. */
export interface Lines {
  greetings: readonly string[]; /** The first half says it, somebody else answers. */ talk: readonly (readonly [string, string])[]; noticed: Readonly<Record<Notice, readonly string[]>>;
  /** What is told of somebody who has done this; `$` is the name. The latest counts. */ gossip: readonly (readonly [tale: string, line: string])[];
  /** Whoever greets people in words of his own, by the name over his head. */ own?: Readonly<Record<string, readonly string[]>>;
}
interface Mind { at: number; tale: string | null; greeted: Map<number, number>; noticed: number }
export interface Voices { talkAt: number; told: WeakMap<PlayerEntity, Mind>; answer: { e: NpcEntity; text: string; at: number } | null }
export const newVoices = (): Voices => ({ talkAt: 0, told: new WeakMap(), answer: null });

const GREETS_M = 4.8, GREETS_AGAIN_MS = 150_000, SOMEBODY_SPEAKS_MS = 9000, HEARD_M = 16, LISTENS_AGAIN_MS = 14_000, LOOKS_M = 7, ANSWERS_MS = 2600;
const near: Entity[] = [];
const far = (a: Entity, b: Entity): number => Math.hypot(a.move.x - b.move.x, a.move.z - b.move.z);
const say = (zone: Zone, e: NpcEntity, text: string): void => emitAt(zone, { e: 'say', id: e.id, text, aside: true }, e.move.x, e.move.z);
/** Children and dogs have better things to do, and so has a guard who is fighting for his life by the road (world/wayside). */
const speaks = (o: Entity): o is NpcEntity => o.kind === 'npc' && o.nextSwingAt !== Infinity && (o.role === 'villager' || o.role === 'guard') && o.wire.d !== 'folk_child' && o.wire.d !== 'hound';

/** `players`: whoever may be spoken to here. `talkOf`: what these two talk about, if not about the usual. */
export function speak(zone: Zone, v: Voices, lines: Lines, dice: () => number, players: Iterable<PlayerEntity>, talkOf: (e: NpcEntity) => Lines['talk'] = () => lines.talk): void {
  if (v.answer && zone.now >= v.answer.at) { if (zone.npcs.has(v.answer.e.id)) say(zone, v.answer.e, v.answer.text); v.answer = null; }
  if (zone.now < v.talkAt || v.answer) return;
  const one = <T>(list: readonly T[]): T => list[Math.floor(dice() * list.length)]!;
  for (const p of players) {
    if (p.state === 'dead' || p.self.combat) continue;
    let mind = v.told.get(p); if (!mind) v.told.set(p, mind = { at: zone.now + 6000, tale: null, greeted: new Map(), noticed: 0 });
    if (zone.now < mind.at) continue;
    const by = zone.grid.query(p.move.x, p.move.z, HEARD_M, near).filter(speaks).sort((a, b) => far(a, p) - far(b, p)), first = by[0];
    if (!first) continue;
    let deed: string | null = null, line = ''; for (const [tale, text] of lines.gossip) if ((p.tales.done as readonly string[]).includes(tale)) { deed = tale; line = text; }
    const seen = zone.now > mind.noticed && far(first, p) < LOOKS_M ? notice(p) : null;
    const own = lines.own?.[first.name];
    if (deed && deed !== mind.tale && by.length > 1) { mind.tale = deed; say(zone, first, line.replace('$', p.name)); }
    else if (seen && !own) { mind.noticed = zone.now + GREETS_AGAIN_MS; say(zone, first, one(lines.noticed[seen])); }
    else if (far(first, p) < GREETS_M && zone.now > (mind.greeted.get(first.id) ?? 0)) { mind.greeted.set(first.id, zone.now + GREETS_AGAIN_MS); say(zone, first, one(own ?? lines.greetings)); }
    else {
      const two = by.find((a) => by.some((b) => b !== a && far(a, b) < 5)), other = two && by.find((b) => b !== two && far(two, b) < 5);
      if (!two || !other || dice() < 0.5) continue;
      const [a, b] = one(talkOf(two));
      say(zone, two, a); v.answer = { e: other, text: b, at: zone.now + ANSWERS_MS };
    }
    mind.at = zone.now + LISTENS_AGAIN_MS; v.talkAt = zone.now + SOMEBODY_SPEAKS_MS;
    return;
  }
}

/** What there is to say about somebody by looking at him, the most urgent first; null: a person like any other. */
function notice(p: PlayerEntity): Notice | null {
  const worn = Object.values(p.inv.gear).filter((i) => i !== null && i !== undefined), fine = worn.filter((i) => i.rarity === 'rare' || i.rarity === 'epic' || i.rarity === 'legendary');
  if (p.hp < p.stats.maxHp * 0.45) return 'hurt';
  if (p.move.mode) return 'mounted';
  if (isDark()) return 'night';
  if (fine.length >= 5) return 'whole';
  if (fine.some((i) => i.slot === 'mainhand')) return 'weapon';
  if (p.level >= 14) return 'far';
  return p.level >= 3 && worn.length < 3 ? 'bare' : null;
}
