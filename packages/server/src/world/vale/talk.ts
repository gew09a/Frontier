import { AT_HOME, TALES, WORLD_ABILITIES, dungeonFor, endOf, teaches, type PersonDef, type Service } from '@frontier/shared';
import { applyAura } from '../../sim/combat/auras.ts';
import { startWork } from '../../sim/combat/playerCasts.ts';
import { snapshotAttacker } from '../../sim/combat/rules.ts';
import type { NpcEntity, PlayerEntity } from '../../sim/entities.ts';
import { emitAt, setOut, type Zone } from '../../sim/zone.ts';
import { inReach } from '../questGiver.ts';
import { personInReach } from './reach.ts';
import { restAura } from '../settlements/counter.ts';
import { beginDefence, beginEscort } from '../realm/scenes.ts';
import { bringWord } from '../finds/meet.ts';
import { askStone } from '../aldermark/ways.ts';
import { callAfter } from './calls.ts';
import { runningPieces, startPiece } from './pieces.ts';
import { SUPPER } from './pieces/supper.ts';
import { doForty } from './forty.ts';
import { friendsAt } from '../party/credit.ts';
import { abandonTale, acceptTale, advance, answersTo, creditTalk, findTale, finishTale, hasHisSay, hasMark, isShared, isThereFor, openGoals, sayTo, taleForThing, talesAt } from './tales.ts';
import { openWorkshop } from '../crafts/make.ts';
import { homeOfPerson } from '@frontier/shared/frontline';
import { hearsay } from '../frontline/gear/marks.ts';
import { openBank } from '../bank.ts';
import { closeShop, openShop } from './trade.ts';

/** Talking to somebody with a name, asking them for something, and working on things that tales need. */

const refuse = (p: PlayerEntity, text: string): void => { p.outbox.push({ t: 'notice', text, kind: 'error' }); };

export const servicesOf = (zone: Zone, p: PlayerEntity, d: PersonDef): Service[] => [
  ...(openGoals(p, 'escort').some((o) => o.goal.who === d.id) ? ['lead' as const] : []),
  ...(d.vendor ? ['trade' as const] : []), ...(d.bank ? ['bank' as const] : []), ...(d.craft ? ['craft' as const] : []), ...(teaches(d, p.classId) ? ['train' as const] : []), ...(d.inn ? ['rest' as const] : []), ...(d.coach || d.stable ? ['travel' as const] : []), ...(d.coach && zone.delves ? ['delve' as const] : []),
];

/** What somebody says when there is nothing to be done: what the last quest that touched them has left them with, if one has. */
function smallTalk(p: PlayerEntity, d: PersonDef, now: number): string {
  const lines = d.after?.findLast((a) => p.tales.done.includes(a.tale))?.lines ?? d.lines;
  return lines[Math.floor(now / 6000 + p.id) % lines.length]!;
}

/** One has made up one's mind, and told them. */
export function answer(zone: Zone, p: PlayerEntity, npc: number, tale: string, goal: number): void {
  const e = personInReach(zone, p, npc), says = e?.person && p.state !== 'dead' ? sayTo(p, e.person.id, tale, goal) : null;
  if (!e || says === null) return refuse(p, 'They have already gone on to something else.');
  if (says && !isThereFor(p, e.person!)) hasHisSay(p, e.person!.id, says, zone.now);
  // Whoever has just been asked along does not want to be asked twice.
  if (!p.self.combat && openGoals(p, 'escort').some((o) => o.goal.who === e.person!.id)) beginEscort(zone, p, e.person!.id, true);
  talkTo(zone, p, e, says || undefined);
}

export function talkTo(zone: Zone, p: PlayerEntity, e: NpcEntity, reply?: string): void {
  const d = e.person;
  if (!d) return;
  // They look up. One conversation at a time is all anybody sees, so it does not matter who came first.
  if (!d.board) e.move.yaw = Math.atan2(p.move.x - e.move.x, p.move.z - e.move.z);
  const said = reply ?? creditTalk(p, d.id) ?? bringWord(zone, p, d.id), tales = talesAt(p, d.id), wrongTrainer = d.trainer && !teaches(d, p.classId), text = said ?? (wrongTrainer ? `I teach ${d.trainer}s, and you are none. But stay, if you like. ${d.lines[0]}` : (AT_HOME || (tales.length > 0 && !d.board) ? null : hearsay(p, d, zone.now, homeOfPerson(d.id)?.split('.')[0])) ?? smallTalk(p, d, zone.now));
  const answers = answersTo(p, d.id);
  p.outbox.push({ t: 'talk', npc: e.id, who: d.id, text, ...(said ? { said: true } : {}), tales, services: servicesOf(zone, p, d), ...(answers.length ? { answers } : {}) });
}

export function taleAction(zone: Zone, p: PlayerEntity, action: 'accept' | 'abandon' | 'turnin', id: string, rewardChoice = 0): void {
  if (action === 'abandon') {
    if (!findTale(p, id)) return;
    abandonTale(p, id);
    const here = personInReach(zone, p);
    if (here) talkTo(zone, p, here);
    return;
  }
  if (p.state === 'dead') return;
  // Two people may stand close together: the one it concerns is meant.
  const here = [...zone.npcs.values()].filter((e) => e.person && inReach(p, e) && isThereFor(p, e.person)), one = here.find((e) => talesAt(p, e.person!.id).some((o) => o.id === id && (action === 'accept' ? o.status === 'available' || o.status === 'past' : o.status === 'ready'))) ?? here[0];
  if (!one) return refuse(p, 'There is no one here to talk to about that.');
  // How it ends hangs on what has been decided on the way, and is forgotten with it.
  const t = TALES[id], cheers = t && endOf(t, findTale(p, id)?.parts ?? []).cheers;
  if (action === 'accept' ? acceptTale(p, one.person!.id, id) : finishTale(zone, p, one.person!.id, id, rewardChoice)) callAfter(zone, p, one.person!.id, action === 'accept' ? t!.calls : cheers);
  // The dialog is still open: show what is on offer now.
  talkTo(zone, p, one);
}

export function serve(zone: Zone, p: PlayerEntity, npc: number, what: Service): void {
  const e = personInReach(zone, p, npc), d = e?.person;
  if (!e || !d || p.state === 'dead' || !servicesOf(zone, p, d).includes(what)) return refuse(p, 'They cannot help you with that.');
  switch (what) {
    case 'trade': openShop(zone, p, e.id, d.vendor!); return;
    case 'bank': openBank(p, e); return;
    case 'craft': openWorkshop(p, e, d.craft!); return;
    case 'train': p.trainerOpen = e.id; p.outbox.push({ t: 'trainer', npc: e.id, open: true }); return;
    case 'rest':
      if (p.self.combat) return refuse(p, 'Come back when nobody is chasing you.');
      applyAura(zone, p, restAura(zone, p, e), snapshotAttacker(p), zone.now);
      p.hp = p.stats.maxHp;
      p.outbox.push({ t: 'notice', text: 'You sleep like a stone. Experience from kills is increased for a while.', kind: 'info' });
      return;
    case 'lead':
      if (p.self.combat) return refuse(p, 'You can\'t do that in combat.');
      if (!beginEscort(zone, p, d.id)) return refuse(p, 'Somebody else is walking with them already.');
      return;
    case 'travel':
      if (d.stable && e.way) { if (p.self.combat) return refuse(p, 'You can\'t do that in combat.'); askStone(p, e); return; }
      if (p.self.combat) return refuse(p, 'You can\'t do that in combat.');
      if (!zone.coach) return refuse(p, 'The road to Dawnhold is closed today.');
      setOut(zone, { player: p, to: zone.coach.zone, at: zone.coach.at });
      return;
    case 'delve':
      if (p.self.combat) return refuse(p, 'You can\'t do that in combat.');
      if (zone.delves) setOut(zone, { player: p, to: dungeonFor(p.level), at: null });
  }
}

/** Every tick: whoever walks away, dies or travels has left the counter. */
export function closeCounters(zone: Zone): void {
  for (const p of zone.players.values()) {
    if (p.shop && (p.state === 'dead' || !personInReach(zone, p, p.shop.npc))) closeShop(p);
    if (p.trainerOpen !== null && (p.state === 'dead' || !personInReach(zone, p, p.trainerOpen))) { p.outbox.push({ t: 'trainer', npc: p.trainerOpen, open: false }); p.trainerOpen = null; }
  }
}

// ── Things ──────────────────────────────────────────────────────────────────────

export const canWorkOn = (p: PlayerEntity, e: NpcEntity): boolean => e.thing !== null && e.state !== 'dead' && taleForThing(p, e.thing.id) !== null;

export function workOn(zone: Zone, p: PlayerEntity, e: NpcEntity, at: number): void {
  if (!e.thing || e.state === 'dead') return;
  if (!canWorkOn(p, e)) return refuse(p, 'You have no use for that right now.');
  if (p.casting || p.mods.stunned) return;
  const def = WORLD_ABILITIES[`use_${e.thing.id}`];
  // The client has drawn its bar already and needs a clear no.
  if (p.control.moving) { emitAt(zone, { e: 'castStop', src: p.id, abil: def.id, reason: 'moved' }, p.move.x, p.move.z, p.id); return; }
  startWork(zone, p, def, e.id, at);
}

/** The bar is full. False: somebody else was faster. */
export function finishThing(zone: Zone, p: PlayerEntity, e: NpcEntity): boolean {
  const f = canWorkOn(p, e) ? taleForThing(p, e.thing!.id) : null;
  if (!f) return false;
  e.state = 'dead';
  e.backAt = zone.now + e.thing!.backMs;
  // Some things are only the beginning.
  if (f.defend) { e.backAt = Infinity; beginDefence(zone, p, f.tale, f.i, e); if (e.thing!.id === 'supper_pot' && !runningPieces(zone).some((r) => r.piece.id === SUPPER.id)) startPiece(zone, SUPPER); } else {
    advance(p, f.tale.id, f.i);
    const all = [p];
    for (const o of friendsAt(p, e.move.x, e.move.z)) { const g = taleForThing(o, e.thing!.id); if (g && isShared(g.tale.goals[g.i]!)) { advance(o, g.tale.id, g.i); all.push(o); } }
    if (e.thing!.id === 'damp_bracken' && all.some((o) => hasMark(o, 'tale:signal#forty') && !openGoals(o, 'use').some((q) => q.tale.id === 'tale:signal'))) doForty(zone);
  }
  return true;
}
