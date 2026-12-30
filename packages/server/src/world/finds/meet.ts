import { ENEMIES, FINDS, FIND_KINDS, FIND_SETS, GOODS, INVENTORY_SIZE, PEOPLE, WORLD_ABILITIES, beatenXp, boonOf, choicesOf, coinText, costOf, foeFor, foundXp, givesGear, isRead, setXp, wordXp, type FindDef, type FindEffect, type FindId, type PersonId } from '@frontier/shared';
import { grantXp } from '../../sim/combat/progression.ts';
import { startWork } from '../../sim/combat/playerCasts.ts';
import type { EnemyEntity, NpcEntity, PlayerEntity } from '../../sim/entities.ts';
import { emitAt, type Zone } from '../../sim/zone.ts';
import { inReach } from '../questGiver.ts';
import { advance, openGoals } from '../vale/tales.ts';
import { fallen, isFighting } from './fights.ts';
import { handOver, nothing, work, type Got } from './give.ts';
import { isDoneWith, makesWhole, mark, restsFor, stateOf } from './log.ts';

/** Coming to a find, reading it, deciding something there, working on it: every rule is checked here, whatever the client shows. */

const refuse = (p: PlayerEntity, text: string): void => { p.outbox.push({ t: 'notice', text, kind: 'error' }); };
const waitText = (ms: number): string => (ms > 90_000 ? `in ${Math.ceil(ms / 60_000)} minutes` : 'in a moment');

// ── Finding ─────────────────────────────────────────────────────────────────────
/** Somebody stands before it for the first time. */
export function find(zone: Zone, p: PlayerEntity, f: FindDef): void {
  if ((stateOf(p.finds, f.id) ?? 0) >= 1) return;
  mark(p, f.id, 1);
  emitAt(zone, { e: 'found', id: f.id, how: 'found' }, p.move.x, p.move.z, p.id);
  grantXp(zone, p, foundXp(f), 'discovery');
}

/** Quests that send one here. */
export function creditFind(p: PlayerEntity, id: FindId): void { for (const { tale, i, goal } of openGoals(p, 'find')) if (goal.id === id) advance(p, tale.id, i); }
/** Done before one was sent here: being there again is enough. A few times a second. */
export function creditFindsNear(p: PlayerEntity): void {
  for (const { tale, i, goal } of openGoals(p, 'find')) { const f = FINDS[goal.id]; if (f && isDoneWith(p.finds, f.id) && Math.hypot(f.x - p.move.x, f.z - p.move.z) <= FIND_KINDS[f.kind].near) advance(p, tale.id, i); }
}

/** Done, once and for all or until it has grown again. */
function finish(zone: Zone, p: PlayerEntity, f: FindDef, again: number | undefined): string | undefined {
  find(zone, p, f);
  const first = !isDoneWith(p.finds, f.id);
  mark(p, f.id, again === undefined ? 2 : Date.now() + again * 60_000);
  creditFind(p, f.id);
  if (!first) return undefined;
  if (!f.set || !makesWhole(p.finds, f)) { emitAt(zone, { e: 'found', id: f.id, how: 'done' }, p.move.x, p.move.z, p.id); return undefined; }
  const set = FIND_SETS[f.set.id]!, got = nothing();
  emitAt(zone, { e: 'found', id: f.id, how: 'set' }, p.move.x, p.move.z, p.id);
  work(zone, p, f, set.gives, got); handOver(zone, p, got);
  grantXp(zone, p, setXp(f.level), 'quest');
  return set.id;
}

// ── What there is to do, for this player, now ───────────────────────────────────
/** Those with a white sash, or teeth, who belong to this place and are still on their feet. */
function guarded(zone: Zone, f: FindDef): boolean {
  if (!FIND_KINDS[f.kind].guards) return false;
  for (const e of zone.enemies.values()) if (e.state !== 'dead' && Math.hypot(e.move.x - f.x, e.move.z - f.z) < 13) return true;
  return false;
}
/** Why this cannot be chosen now; null when it can. */
function against(p: PlayerEntity, f: FindDef, i: number): string | null {
  const c = choicesOf(f)[i]!, rest = restsFor(p.finds, `${f.id}#${i}`), settled = FIND_KINDS[f.kind].each || c.open ? 0 : restsFor(p.finds, f.id);
  if (settled === Infinity || rest === Infinity) return 'That is settled';
  if (Math.max(settled, rest) > 0) return `Again ${waitText(Math.max(settled, rest))}`;
  const cost = costOf(f, c);
  for (const [g, n] of Object.entries(cost.goods)) if ((p.inv.goods[g] ?? 0) < n) return `You need ${n > 1 ? `${n} of ` : ''}${GOODS[g]?.name ?? g}`;
  if (p.inv.coins < cost.coins) return `It costs ${coinText(cost.coins)}`;
  return null;
}
/** The map that leads here has been read, or nobody has drawn one. */
const mayDig = (p: PlayerEntity, f: FindDef): boolean => f.kind !== 'cache' || !f.link || isDoneWith(p.finds, f.link);

/** Does F do anything here for this player? */
export function usable(zone: Zone, p: PlayerEntity, f: FindDef): boolean {
  if (f.kind === 'beast' || isFighting(zone, f.id)) return false;
  if (isRead(f)) return true;
  return restsFor(p.finds, f.id) === 0;
}

function show(p: PlayerEntity, e: NpcEntity, f: FindDef, says: string | null, got?: Got, whole?: string): void {
  const open: number[] = [], shut: Record<string, string> = {};
  choicesOf(f).forEach((_, i) => { const no = against(p, f, i); if (no === null) open.push(i); else shut[i] = no; });
  const some = got && (got.coins || got.told || got.items.length || Object.keys(got.goods).length);
  p.outbox.push({ t: 'meet', npc: e.id, id: f.id, says, open, shut, ...(some ? { got: { ...(got.coins ? { coins: got.coins } : {}), ...(Object.keys(got.goods).length ? { goods: got.goods } : {}), ...(got.items.length ? { items: got.items } : {}), ...(got.told ? { told: got.told } : {}) } } : {}), ...(whole ? { whole } : {}) });
}
const say = (says: string, got: Got): string => [says, ...got.lines].filter(Boolean).join('\n\n');

// ── F ───────────────────────────────────────────────────────────────────────────
export function meetFind(zone: Zone, p: PlayerEntity, e: NpcEntity, at: number): void {
  const f = e.find!, kind = FIND_KINDS[f.kind];
  if (!usable(zone, p, f)) return refuse(p, 'There is nothing more to be done here.');
  if (p.self.combat && isRead(f)) return refuse(p, 'You can\'t do that in combat.');
  if (f.text.who) e.move.yaw = Math.atan2(p.move.x - e.move.x, p.move.z - e.move.z);
  if (isRead(f)) {
    // Reading is all there is to it: pages, stones, graves, scraps of map.
    if (choicesOf(f).length === 0) {
      const first = !isDoneWith(p.finds, f.id);
      if (first && f.set && makesWhole(p.finds, f) && givesGear(FIND_SETS[f.set.id]!.gives) && p.inv.bag.length >= INVENTORY_SIZE) return refuse(p, 'Your bag is full, and this is the last one. Make room first.');
      const got = nothing(), whole = finish(zone, p, f, undefined);
      if (first) { if (f.link) mark(p, f.link, Math.max(0, stateOf(p.finds, f.link) ?? 0)); work(zone, p, f, f.text.gives ?? [], got); handOver(zone, p, got); }
      show(p, e, f, got.lines.length ? got.lines.join('\n\n') : null, got, whole);
      return;
    }
    find(zone, p, f);
    show(p, e, f, null);
    return;
  }
  if (!mayDig(p, f)) { find(zone, p, f); show(p, e, f, 'Somebody has marked this place, and it is a large place. You would only be digging. Whoever put the stick here will have written down the rest, and a paper like that is never far from its hole.'); return; }
  if (guarded(zone, f)) return refuse(p, 'Not while they are standing there.');
  if (p.casting || p.mods.stunned) return;
  const def = WORLD_ABILITIES[`use_find_${f.kind}`];
  // The client has drawn its bar already and needs a clear no.
  if (p.control.moving) { emitAt(zone, { e: 'castStop', src: p.id, abil: def.id, reason: 'moved' }, p.move.x, p.move.z, p.id); return; }
  startWork(zone, p, def, e.id, at);
}

/** What a kind gives where nobody has written anything else. */
function usual(f: FindDef, rng: () => number): readonly FindEffect[] {
  switch (f.kind) {
    case 'herb': case 'ore': case 'fruit': return [{ t: 'goods', good: f.yields!.good, n: 2 + Math.floor(rng() * 2) }];
    case 'fishing': return [{ t: 'goods', good: f.yields!.good, n: 1 + Math.floor(rng() * 2) }];
    case 'shrine': return [{ t: 'aura', aura: boonOf(f) }];
    case 'spring': return [{ t: 'heal' }, { t: 'aura', aura: 'rested' }];
    case 'view': return [{ t: 'reveal', n: 5, within: 1100 }];
    case 'wagon': case 'wreck': return [{ t: 'coins', share: 0.35 }, { t: 'luck', of: [{ w: 2, says: '', gives: [] }, { w: 1, says: '', gives: [{ t: 'gear', rarity: 'uncommon' }] }, { w: 1, says: '', gives: [{ t: 'goods', good: 'potion', n: 1 }] }] }];
    default: return [{ t: 'coins', share: 0.4 }];
  }
}
const SMALL_SAYS: Readonly<Record<string, readonly string[]>> = {
  fishing: ['Something had hold of the other end the whole time and was only being polite.', 'You wait. It waits. It is the worse at waiting.', 'It comes up looking as though it had been going to anyway.'],
};

/** The bar is full. False: the reason to do it is gone. */
export function finishFind(zone: Zone, p: PlayerEntity, e: NpcEntity): boolean {
  const f = e.find!, kind = FIND_KINDS[f.kind];
  if (restsFor(p.finds, f.id) > 0 || !mayDig(p, f) || guarded(zone, f) || isFighting(zone, f.id)) return false;
  const gives = f.text.gives ?? usual(f, zone.rng);
  if (givesGear(gives) && p.inv.bag.length >= INVENTORY_SIZE) { refuse(p, 'Your bag is full. Make room first.'); return false; }
  const got = nothing();
  // A chest that was only bait is not opened before they are beaten: until then nothing is settled, and one can try again.
  const trap = gives.find((g) => g.t === 'foes');
  if (trap) { find(zone, p, f); show(p, e, f, f.text.says ?? null); work(zone, p, f, gives, got); const x = zone.finds?.fights.at(-1); if (x?.find === f.id) x.settles = true; return true; }
  const whole = finish(zone, p, f, kind.again);
  work(zone, p, f, gives, got); handOver(zone, p, got);
  const small = SMALL_SAYS[f.kind];
  // What one does every ten minutes needs no window. The things fall into the bag, and that is seen.
  if (!kind.again || !small && f.text.says) show(p, e, f, say(f.text.says ?? '', got), got, whole);
  return true;
}

// ── Deciding ────────────────────────────────────────────────────────────────────
export function chooseAtFind(zone: Zone, p: PlayerEntity, npc: number, pick: number): void {
  const e = zone.npcs.get(npc), f = e?.find, c = f ? choicesOf(f)[pick] : undefined;
  if (!e || !f || !c || p.state === 'dead') return;
  if (!inReach(p, e)) return refuse(p, 'Too far away.');
  if (p.self.combat || isFighting(zone, f.id)) return refuse(p, 'You can\'t do that in combat.');
  const no = against(p, f, pick);
  if (no !== null) { refuse(p, `${no}.`); return show(p, e, f, null); }
  if (givesGear(c.gives) && p.inv.bag.length >= INVENTORY_SIZE) return refuse(p, 'Your bag is full. Make room first.');
  const cost = costOf(f, c), got = nothing(), { each } = FIND_KINDS[f.kind];
  if (cost.coins || Object.keys(cost.goods).length) p.inv = spend(p, cost);
  if (c.again === undefined) mark(p, `${f.id}#${pick}`, 2); else if (c.again > 0) mark(p, `${f.id}#${pick}`, Date.now() + c.again * 60_000);
  let whole: string | undefined;
  if (!c.open || each) whole = finish(zone, p, f, c.open || each || c.again === undefined ? undefined : c.again);
  work(zone, p, f, c.gives, got);
  handOver(zone, p, got);
  if (cost.coins && !got.coins && !got.items.length && !Object.keys(got.goods).length) p.outbox.push({ t: 'inv', inv: p.inv });
  show(p, e, f, say(c.says, got), got, whole);
}
function spend(p: PlayerEntity, cost: { coins: number; goods: Readonly<Record<string, number>> }): PlayerEntity['inv'] {
  const goods = { ...p.inv.goods };
  for (const [g, n] of Object.entries(cost.goods)) { const left = (goods[g] ?? 0) - n; if (left > 0) goods[g] = left; else delete goods[g]; }
  return { ...p.inv, coins: p.inv.coins - cost.coins, goods };
}

// ── Kills ───────────────────────────────────────────────────────────────────────
/** Called for every enemy that falls. */
export function creditFindKill(zone: Zone, e: EnemyEntity, earners: readonly PlayerEntity[]): void {
  if (!zone.finds) return;
  for (const x of fallen(zone, e)) {
    const f = FINDS[x.find]!;
    for (const id of x.crew) {
      const p = zone.players.get(id);
      if (!p || p.state === 'dead' || Math.hypot(p.move.x - f.x, p.move.z - f.z) > 60) continue;
      const first = !isDoneWith(p.finds, f.id), full = givesGear(x.then) && p.inv.bag.length >= INVENTORY_SIZE;
      // For a find that is the fight itself this settles it; what led to it otherwise is settled already.
      if (x.settles && !first) continue;
      if (x.settles) finish(zone, p, f, undefined);
      grantXp(zone, p, beatenXp(f), 'objective');
      const got = nothing();
      work(zone, p, f, full ? x.then.filter((g) => g.t !== 'gear') : x.then, got); handOver(zone, p, got);
      if (full) refuse(p, 'Your bag was full. What did not fit stayed there.');
      const npc = [...zone.npcs.values()].find((n) => n.find?.id === f.id);
      if (npc) show(p, npc, f, x.after, got);
    }
  }
  if (!e.def.id.includes(':f_')) return;
  for (const p of earners) for (const f of rareOf(e.def.id)) {
    if (isDoneWith(p.finds, f.id) || Math.hypot(f.x - e.home.x, f.z - e.home.z) > 40) continue;
    const gives = f.text.gives ?? [], full = givesGear(gives) && p.inv.bag.length >= INVENTORY_SIZE, got = nothing();
    finish(zone, p, f, undefined);
    grantXp(zone, p, beatenXp(f), 'objective');
    work(zone, p, f, full ? gives.filter((g) => g.t !== 'gear') : gives, got); handOver(zone, p, got);
    p.outbox.push({ t: 'meet', npc: 0, id: f.id, says: say(f.text.says ?? '', got), open: [], shut: {}, got: { ...(got.coins ? { coins: got.coins } : {}), ...(got.items.length ? { items: got.items } : {}) } });
  }
}
const rare = new Map<string, FindDef[]>();
function rareOf(enemy: string): FindDef[] { let l = rare.get(enemy); if (!l) rare.set(enemy, l = Object.values(FINDS).filter((f) => f.kind === 'beast' && (f.text.foe ?? foeFor(f, '@beast', 0)) === enemy)); return l; }

// ── Graves ──────────────────────────────────────────────────────────────────────
/** Somebody in a town whose name stood on a stone out there: they are told, once, and this is what they say. */
export function bringWord(zone: Zone, p: PlayerEntity, who: PersonId): string | null {
  const f = kinOf(who).find((x) => stateOf(p.finds, x.id) === 2);
  if (!f) return null;
  if (p.inv.bag.length >= INVENTORY_SIZE) { refuse(p, `${PEOPLE[who].name} has something for you, and your bag is full.`); return null; }
  mark(p, f.id, 3);
  const got = nothing();
  work(zone, p, f, [{ t: 'gear', rarity: 'uncommon' }], got); handOver(zone, p, got);
  grantXp(zone, p, wordXp(f), 'quest');
  return f.text.kin!.word;
}
const kin = new Map<PersonId, FindDef[]>();
function kinOf(who: PersonId): FindDef[] { let l = kin.get(who); if (!l) kin.set(who, l = Object.values(FINDS).filter((f) => f.text.kin?.who === who)); return l; }
export const hasWord = (p: PlayerEntity, who: PersonId): boolean => kinOf(who).some((f) => stateOf(p.finds, f.id) === 2);
/** Which enemies guard it, one after the other. */
export const guardsOf = (f: FindDef): readonly (keyof typeof ENEMIES)[] => (f.text.guards ?? FIND_KINDS[f.kind].guards ?? []).map((g, i) => foeFor(f, g, i));
