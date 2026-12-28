import { isThereFor } from './vale/tales.ts';
import { DUNGEONS, WORLD_ABILITIES, isDungeon, type AbilityDef, type InteractMeta } from '@frontier/shared';
import { startWork } from '../sim/combat/playerCasts.ts';
import type { NpcEntity, PlayerEntity } from '../sim/entities.ts';
import { emitAt, setOut, type Zone } from '../sim/zone.ts';
import { isBank, openBank } from './bank.ts';
import { addProgress, dropCrate, findQuest } from './questLog.ts';
import { burnEngine } from './siegeArmy.ts';
import { completeQuest, elderBusiness, inReach, sendOffers } from './questGiver.ts';
import { askStone } from './aldermark/ways.ts';
import { townMeta, townTalk } from './settlements/counter.ts';
import { climbOn } from './riding.ts';
import { finishHold, gossip, holdMeta, useHold } from './war/hands.ts';
import { frontFinish, frontMeta, frontUse } from './frontline/settle.ts';
import { isArms, takeUp } from './frontline/gear/arms.ts';
import { chorusVerb, isChorus, joinChorus } from './frontline/gear/chorus.ts';
import type { QuestEntry } from './types.ts';
import { finishGather, finishSkin, gatherAt } from './crafts/gather.ts';
import { finishCraft, openWorkshop } from './crafts/make.ts';
import { craftMeta } from './crafts/settle.ts';
import { findMeta } from './finds/settle.ts';
import { finishFind, meetFind } from './finds/meet.ts';
import { canWorkOn, finishThing, servicesOf, talkTo, workOn } from './vale/talk.ts';
import { taleMark } from './vale/tales.ts';

/** What F does, object by object. `interactMeta` tells the client the same story in advance. */

/** The supply quest this crate is for, if the player has one and free hands. */
function questForCrate(p: PlayerEntity, crate: NpcEntity): QuestEntry | undefined {
  if (p.carrying !== null) return undefined;
  return p.quests.active.find((q) => q.status === 'active' && q.def.objective.t === 'deliver' && q.def.objective.from === crate.node);
}
function questForChest(p: PlayerEntity, chest: NpcEntity): QuestEntry | undefined {
  const q = p.carrying === null ? undefined : findQuest(p, p.carrying);
  return q?.def.objective.t === 'deliver' && q.def.objective.to === chest.node ? q : undefined;
}

const SMALL_TALK: Readonly<Record<'merchant' | 'villager' | 'guard', readonly string[]>> = {
  merchant: ['Caravans come rarely these days. Ask me again when the roads are safe.', 'Nothing to sell yet, but I like your boots.'],
  villager: ['Every raider you drop is one more roof we can finish.', 'My sister moved north. I have not had a letter since the ash came.', 'If the town grows any further, I will need directions to my own house.'],
  guard: ['Stay inside the ring and nothing touches you.'],
};

const refuse = (p: PlayerEntity, text: string): void => { p.outbox.push({ t: 'notice', text, kind: 'error' }); };

export function interact(zone: Zone, p: PlayerEntity, id: number, at: number): void {
  const e = zone.npcs.get(id);
  if (!e || p.state === 'dead') return;
  // Whoever is not there for me is not there to be asked either.
  if (e.person && !isThereFor(p, e.person)) return;
  if (!inReach(p, e)) return refuse(p, 'Too far away.');
  if (zone.front && frontUse(zone, p, e, at)) return;
  if (e.town) return townTalk(zone, p, e);
  if (e.hold) return useHold(zone, p, e, at);
  const w = zone.living;
  switch (e.role) {
    case 'elder': if (w) sendOffers(w, p, e); return;
    case 'supply_crate': return liftCrate(zone, p, e, at);
    case 'siege_engine': return setOnFire(zone, p, e, at);
    case 'storehouse_chest': return deliver(zone, p, e);
    case 'waystone': return travel(zone, p, e);
    case 'person': return talkTo(zone, p, e);
    case 'thing': return isArms(zone, e) ? takeUp(zone, p, e) : isChorus(zone, e) ? joinChorus(zone, p, e, at) : workOn(zone, p, e, at);
    case 'find': return meetFind(zone, p, e, at);
    case 'node': return gatherAt(zone, p, e, at);
    case 'station': return openWorkshop(p, e, e.craft!.station!.trade);
    case 'fixture': zone.dungeon?.use(p, e, at); return;
    case 'merchant': case 'villager': case 'guard': {
      const lines = SMALL_TALK[e.role], news = e.role === 'guard' ? null : gossip(zone, e.move.x, e.move.z, e.id + Math.floor(zone.now / 4000));
      e.move.yaw = Math.atan2(p.move.x - e.move.x, p.move.z - e.move.z);
      emitAt(zone, { e: 'say', id: e.id, text: news ?? lines[(e.id + Math.floor(zone.now / 4000)) % lines.length]! }, e.move.x, e.move.z, p.id);
      return;
    }
    default: // scenery
  }
}

function liftCrate(zone: Zone, p: PlayerEntity, crate: NpcEntity, at: number): void {
  if (p.carrying !== null) return refuse(p, 'Your hands are full already.');
  if (!questForCrate(p, crate)) return refuse(p, 'Nobody asked you to move these.');
  work(zone, p, WORLD_ABILITIES.use_crate, crate, at);
}

function work(zone: Zone, p: PlayerEntity, def: AbilityDef, on: NpcEntity, at: number): void {
  if (p.casting || p.mods.stunned) return;
  // The client has drawn its bar already and needs a clear no.
  if (p.control.moving) { emitAt(zone, { e: 'castStop', src: p.id, abil: def.id, reason: 'moved' }, p.move.x, p.move.z, p.id); return; }
  startWork(zone, p, def, on.id, at);
}

/** The sabotage errand this engine is for, if the player is on one. */
function questForEngine(p: PlayerEntity, engine: NpcEntity): QuestEntry | undefined {
  if (engine.state === 'dead') return undefined;
  return p.quests.active.find((q) => q.status === 'active' && q.def.objective.t === 'interact' && q.def.objective.object === 'siege_engine' && q.def.node === engine.node);
}

function setOnFire(zone: Zone, p: PlayerEntity, engine: NpcEntity, at: number): void {
  if (engine.state === 'dead') return;
  if (!questForEngine(p, engine)) return refuse(p, 'The elder would know how to deal with this.');
  work(zone, p, WORLD_ABILITIES.use_engine, engine, at);
}

/** The bar is full. Returns false if the object or the reason to use it is gone. */
export function finishWork(zone: Zone, p: PlayerEntity, id: number): boolean {
  // Nobody else is needed for that.
  if (id === p.id) return climbOn(zone, p);
  const beast = zone.enemies.get(id);
  if (beast) return finishSkin(zone, p, beast);
  const e = zone.npcs.get(id);
  if (!e || !inReach(p, e)) return false;
  if (zone.front) { const done = frontFinish(zone, p, e); if (done !== null) return done; }
  if (e.role === 'node') return finishGather(zone, p, e);
  if (e.role === 'station') return finishCraft(zone, p, e);
  if (e.hold) return finishHold(zone, p, e);
  if (e.role === 'thing') return finishThing(zone, p, e);
  if (e.role === 'find') return finishFind(zone, p, e);
  if (e.role === 'fixture') return zone.dungeon?.finished(p, e) ?? false;
  if (e.role === 'siege_engine') {
    const q = questForEngine(p, e);
    // Someone else was faster: the work was for nothing, but the next engine is not far.
    if (!q || !zone.living || !burnEngine(zone.living, e.id, p.id)) return false;
    addProgress(p, q.def.id, 1);
    return true;
  }
  if (e.role !== 'supply_crate') return false;
  const q = questForCrate(p, e);
  if (q?.def.objective.t !== 'deliver') return false;
  p.carrying = q.def.id;
  return true;
}

/** Supply runs end at the storehouse: no walk back to the elder with empty hands. For everyone else it is their bank. */
function deliver(zone: Zone, p: PlayerEntity, chest: NpcEntity): void {
  const q = questForChest(p, chest);
  if (p.carrying === null && isBank(zone, chest)) return openBank(p, chest);
  if (!q || !zone.living) return refuse(p, p.carrying === null ? 'You carry nothing that belongs here.' : 'This crate is meant for somewhere else.');
  const next = addProgress(p, q.def.id, 1);
  if (next?.status === 'ready' && !completeQuest(zone.living, p, next)) return;
  dropCrate(p);
}

function travel(zone: Zone, p: PlayerEntity, stone: NpcEntity): void {
  if (p.self.combat) return refuse(p, 'The waystone stays silent while you are fighting.');
  if (stone.way !== null) return askStone(p, stone);
  if (stone.to && !warned(p, stone.to.zone)) setOut(zone, { player: p, to: stone.to.zone, at: stone.to.at });
}
/** Whom a door has told what is behind it. */
const told = new WeakMap<PlayerEntity, Set<string>>();
function warned(p: PlayerEntity, to: string): boolean {
  const w = isDungeon(to) ? DUNGEONS[to].warns : undefined; if (!w || p.level >= w.below) return false;
  let all = told.get(p); if (!all) told.set(p, all = new Set()); if (all.has(to)) return false;
  all.add(to); p.outbox.push({ t: 'notice', text: w.text, kind: 'heard' }); return true;
}

// ── What this viewer sees ───────────────────────────────────────────────────────

const metas = new Map<string, Record<string, string | number | boolean | null>>();

/** Equal metas are the same object, because snapshots compare by reference. */
export function intern(use: InteractMeta['use'], ms = 0, quest: InteractMeta['quest'] = null, extra: Pick<InteractMeta, 'who' | 'title' | 'services' | 'prompt' | 'fixture'> = {}): Record<string, string | number | boolean | null> {
  const key = `${use}|${ms}|${quest}|${extra.who ?? ''}|${extra.services ?? ''}|${extra.prompt ?? ''}|${extra.fixture ?? ''}`;
  let m = metas.get(key);
  if (!m) {
    const meta: InteractMeta = { use, usable: use !== null, ms, quest, mark: quest === 'ready' ? '?' : quest === 'available' ? '!' : null, ...extra };
    metas.set(key, m = { ...meta });
  }
  return m;
}

/** Asked for every object in view of every player, every tick: the common answers are ready made. */
const NOTHING = intern(null), TALK = intern('talk'), WAYSTONE = intern('travel', 0, null, { prompt: 'Lay a hand on the waystone' });
/** Hounds: whose they are. The same object every time, because snapshots compare by reference. */
const leads = new WeakMap<NpcEntity, Record<string, string | number | boolean | null>>();

type Meta = Record<string, string | number | boolean | null>;
const busy = new WeakMap<Meta, Map<string, Meta>>();
/** The same, and what they are doing. The same object for the same answer, because snapshots compare by reference. */
function busyWith(m: Meta, doing: string): Meta {
  let all = busy.get(m); if (!all) busy.set(m, all = new Map());
  let own = all.get(doing); if (!own) all.set(doing, own = { ...m, doing });
  return own;
}

export function interactMeta(zone: Zone, p: PlayerEntity, e: NpcEntity): Meta { const m = metaFor(zone, p, e); return e.doing ? busyWith(m, e.doing) : m; }
function metaFor(zone: Zone, p: PlayerEntity, e: NpcEntity): Meta {
  if (zone.front) { const m = frontMeta(zone, p, e); if (m) return m; }
  if (e.town) return townMeta(zone, p, e);
  if (e.hold) return holdMeta(zone, p, e);
  switch (e.role) {
    case 'elder': return intern('talk', 0, zone.living && e.node ? elderBusiness(zone.living, p, e.node) : null);
    case 'supply_crate': return questForCrate(p, e) ? intern('take', WORLD_ABILITIES.use_crate.castMs) : intern(null);
    case 'storehouse_chest': return questForChest(p, e) ? intern('deliver') : p.carrying === null && isBank(zone, e) ? intern('bank') : intern(null);
    case 'siege_engine': return questForEngine(p, e) ? intern('burn', WORLD_ABILITIES.use_engine.castMs) : intern(null);
    case 'villager': return e.wire.d === 'hound' ? intern('talk', 0, null, { prompt: `Pat ${e.name}` }) : TALK;
    case 'merchant': return TALK;
    case 'waystone': return e.to ? intern('travel', 0, null, { prompt: e.to.prompt }) : e.way !== null ? WAYSTONE : NOTHING;
    // Somebody for the occasion, whom nobody has written anything for: one can look at them.
    case 'person': { const d = e.person; if (!d) return NOTHING; return intern('talk', 0, taleMark(p, d.id), { who: d.id, title: d.title, services: servicesOf(zone, p, d).join(), ...(d.board ? { prompt: 'Read what is posted' } : {}) }); }
    case 'thing': if (isArms(zone, e)) return intern('work', 0, null, { prompt: e.thing!.verb }); if (isChorus(zone, e)) return intern('work', e.thing!.ms, null, { prompt: chorusVerb(zone, e) }); return canWorkOn(p, e) ? intern('work', e.thing!.ms, null, { prompt: e.thing!.verb }) : NOTHING;
    case 'find': return findMeta(zone, p, e);
    case 'node': case 'station': return craftMeta(p, e);
    case 'fixture': return zone.dungeon?.meta(p, e) ?? NOTHING;
    case 'companion': { let m = leads.get(e); if (!m) leads.set(e, m = { ...NOTHING, owner: e.pack!.owner }); return m; }
    default: return NOTHING;
  }
}
