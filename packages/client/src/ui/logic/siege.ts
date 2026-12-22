import {
  AFFIXES, COUNTER_OFFENSIVE, CUT_OFF_PRESSURE, DAILY_EFFORT, effortValue, ENEMIES, HOLD_THRESHOLD, isAtCeiling, isAtFloor, MIN_PUSH, NODES, SIEGE_DAYS, SIEGE_KIND_TO_CONTRIBUTION, STAGES, STRONGHOLD_NAMES, TIER_NAMES,
  type NodeId, type QuestDef, type SiegeStage, type WireModifier, type WireNode, type WireSiege,
} from '@frontier/shared';
import { aThing, nameOf, type Nodes } from './world.ts';

/** What the HUD says about a siege. Pure: wire state in, plain words out. */
export const isRunning = (s: WireSiege): boolean => s.stage !== 'aftermath';

/** 0..1 along the bar, from "the town falls" to "the siege breaks". */
export const meterShare = (meter: number): number => (Math.max(-100, Math.min(100, meter)) + 100) / 200;
export const HOLD_SHARE = meterShare(HOLD_THRESHOLD);

export type SiegeTone = 'winning' | 'holding' | 'losing' | 'dire';
export const toneOf = (s: WireSiege): SiegeTone => (s.meter > 25 ? 'winning' : s.meter > HOLD_THRESHOLD ? 'holding' : s.meter > -70 ? 'losing' : 'dire');

export const stageName = (s: WireSiege): string => (s.stage === 'aftermath' ? (s.outcome === 'defeat' ? 'Lost' : s.outcome === 'stalemate' ? 'Undecided' : 'Won') : STAGES[s.stage].label);

/** The seven days, cut into stages. */
export const SPANS = (Object.keys(STAGES) as (keyof typeof STAGES)[]).map((stage, i, all) => ({
  stage, label: STAGES[stage].label, from: STAGES[stage].from / SIEGE_DAYS, to: (i + 1 < all.length ? STAGES[all[i + 1]!].from : SIEGE_DAYS) / SIEGE_DAYS,
}));

/** "3 days", "2 h 10 min", "12 min". Two units at most, and only while the second one matters. */
export function span(ms: number): string {
  const min = Math.ceil(ms / 60_000);
  if (min <= 0) return 'a moment';
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60), rest = min % 60;
  if (h < 6 && rest >= 5) return `${h} h ${rest} min`;
  if (h < 48) return `${Math.round(min / 60)} h`;
  return `${Math.round(h / 24)} days`;
}

const NEXT: Readonly<Record<SiegeStage, string>> = {
  buildup: 'Skirmishes begin in', skirmish: 'The assault begins in', assault: 'The final push begins in', climax: 'Decided in', aftermath: 'Quiet returns in',
};
/** `left`: real ms until the next stage, null when nobody knows. */
export const nextText = (s: WireSiege, left: number | null): string => (left === null ? '' : `${NEXT[s.stage]} ${span(left)}`);

/** The meter arrives with one decimal. */
const ROUNDING = 0.05;
export function driftText(s: WireSiege): string {
  if (!isRunning(s)) return '';
  // A town can only be lost in the last stage. Worth knowing when things look hopeless.
  if (s.stage !== 'climax' && isAtFloor({ stage: s.stage, meter: s.meter - ROUNDING })) return 'Cannot fall further yet';
  const n = Math.round(Math.abs(s.driftPerHour));
  if (n < 1) return 'Holding steady';
  return `${s.driftPerHour < 0 ? 'Falling' : 'Rising'} ~${n} an hour`;
}

const UNTIL: Readonly<Record<SiegeStage, string>> = { buildup: 'the skirmishes begin', skirmish: 'the assault begins', assault: 'the final push begins', climax: '', aftermath: '' };
/** The stage lets nobody push further. In the last one the end of the bar is the end of the siege. */
export const isCapped = (s: WireSiege): boolean => s.stage !== 'climax' && isAtCeiling({ stage: s.stage, meter: s.meter + ROUNDING });

/** What the hold line means right now, or why pushing does not show. */
export function verdict(s: WireSiege): string {
  if (isCapped(s)) return `Pushed back as far as it goes until ${UNTIL[s.stage]}`;
  if (s.meter <= HOLD_THRESHOLD) return 'Short of the line, it falls';
  // Holding takes somebody who holds: an army nobody fights just goes home.
  return effortOf(s).all < MIN_PUSH ? 'Past the line, but hardly anyone has fought' : 'Past the line, the town stands';
}

/** The stronghold behind the attack has fallen. The Heartland never does. */
export function isCutOff(s: WireSiege, nodes: Nodes): boolean {
  const from = nodes.get(s.from);
  return isRunning(s) && !!from && (from.owner !== 'ai' || from.stronghold === 0);
}

/** What that means, from the rules. */
export const CUT_OFF = `Cut off from its stronghold: it presses ${Math.round((1 - CUT_OFF_PRESSURE) * 100)}% less`;

/** I have done my share for this game day. */
export const isDayDone = (s: WireSiege): boolean => isRunning(s) && s.contributed.today >= DAILY_EFFORT - ROUNDING;
export const DAY_DONE = 'You\'ve done a full day\'s work: more counts a quarter';

/** "+12", "−3.4", "0". Small pushes keep a decimal, or a kill would look like nothing. */
export function points(v: number): string {
  const a = Math.abs(v), t = a >= 9.95 || a < 0.05 ? String(Math.round(a)) : String(Math.round(a * 10) / 10);
  return t === '0' ? '0' : `${v < 0 ? '−' : '+'}${t}`;
}

export interface Effort { all: number; mine: number; share: number }
export function effortOf(s: WireSiege): Effort {
  const { kills, quests, boss, mine } = s.contributed, all = kills + quests + boss;
  return { all, mine, share: all > 0 ? Math.min(1, mine / all) : 0 };
}
/** `brief`: for the panel at the top, where three such things share a line. */
export function effortText(s: WireSiege, brief = false): string {
  const e = effortOf(s);
  if (e.mine <= 0) return e.all > 0 ? `Together ${points(e.all)}. Your turn.` : 'Nobody has pushed back yet';
  const pct = Math.max(1, Math.round(e.share * 100));
  if (brief) return `You ${points(e.mine)} (${pct}%)`;
  return `You ${points(e.mine)}${pct >= 100 ? ', all of it' : `, ${pct}% of the effort`}`;
}

/** How far a siege quest can push the meter, after what I did `today`. Less with many defenders, so this is the most. 0 for any other quest. */
export function pushOf(def: QuestDef, today = 0): number {
  const kind = def.siegeId ? SIEGE_KIND_TO_CONTRIBUTION[def.kind as keyof typeof SIEGE_KIND_TO_CONTRIBUTION] : undefined;
  return kind ? effortValue(kind, today) : 0;
}

export function bossText(b: NonNullable<WireSiege['boss']>): string {
  if (!b.alive) return `${b.name} is dead`;
  // Told as a share of full health; anything above that is not a share, so say nothing about it.
  return b.hp <= 1 ? `${b.name} is at the gates with ${Math.max(1, Math.round(b.hp * 100))}% health` : `${b.name} is at the gates`;
}

// ── Which one ───────────────────────────────────────────────────────────────────

/** A besieged town is felt well before its border. Once it is decided, the news and the map tell the rest. */
const NEAR_M = 45;
export function siegeHere(sieges: readonly WireSiege[], here: NodeId | null, x: number, z: number): WireSiege | null {
  let best: WireSiege | null = null, bestD = Infinity;
  for (const s of sieges) {
    if (!isRunning(s)) continue;
    const n = NODES[s.node], d = here === s.node ? -1 : Math.hypot(n.x - x, n.z - z) - n.influence;
    if (d < NEAR_M && d < bestD) { best = s; bestD = d; }
  }
  return best;
}
/** The one that needs help most; one that is over needs none. */
export function mostUrgent(sieges: readonly WireSiege[]): WireSiege | null {
  let best: WireSiege | null = null;
  for (const s of sieges) if (isRunning(s) && (!best || s.meter < best.meter)) best = s;
  return best;
}

// ── News ────────────────────────────────────────────────────────────────────────

export type SiegeNews = { t: 'declared' | 'stage' | 'boss' | 'bossDead' | 'resolved'; s: WireSiege };
export function siegeNews(before: readonly WireSiege[], now: readonly WireSiege[]): SiegeNews[] {
  const out: SiegeNews[] = [];
  for (const s of now) {
    const old = before.find((o) => o.id === s.id);
    if (!old) { if (isRunning(s)) out.push({ t: 'declared', s }); continue; }
    if (s.outcome && !old.outcome) { out.push({ t: 'resolved', s }); continue; }
    if (old.boss?.alive && s.boss && !s.boss.alive) out.push({ t: 'bossDead', s });
    // He comes with the last stage: one banner for both.
    if (s.boss?.alive && !old.boss) out.push({ t: 'boss', s });
    else if (s.stage !== old.stage && isRunning(s)) out.push({ t: 'stage', s });
  }
  return out;
}

const STAGE_NEWS: Readonly<Record<keyof typeof STAGES, string>> = {
  buildup: 'Forces are gathering. Break their camps before they are ready.',
  skirmish: 'Raiders are at the outskirts. Every kill near the town helps.',
  assault: 'They are coming for the walls. Bring supplies, burn their engines.',
  climax: 'This decides it. The town can be lost now.',
};
export interface Told { tone: 'good' | 'bad' | 'still'; icon: string; title: string; text: string }
/** `dayMs`: real length of a game day. Players plan in their own time, not in the game's. */
export function tellSiege(n: SiegeNews, dayMs: number): Told {
  const { s } = n, name = nameOf(s.node);
  switch (n.t) {
    case 'declared': return { tone: 'bad', icon: 'fire', title: `${name} is under siege`, text: `An army marches from ${nameOf(s.from).replace(/^The /, 'the ')}. The town has to hold for ${span(s.totalDays * dayMs)}.` };
    case 'boss': return { tone: 'bad', icon: 'boss', title: `${s.boss!.name} is at the gates`, text: `${ENEMIES.worldboss.title} has come for ${name}. The final push has begun.` };
    case 'bossDead': return { tone: 'good', icon: 'boss', title: `${s.boss!.name} has fallen`, text: `${name} can breathe. Hold the line and the siege breaks.` };
    case 'stage': return { tone: 'bad', icon: 'fire', title: `${name}: ${stageName(s)}`, text: STAGE_NEWS[s.stage as keyof typeof STAGES] ?? '' };
    case 'resolved': return s.outcome === 'stalemate' ? { tone: 'still', icon: 'hold', title: 'The army has gone home', text: `Nobody won. ${name} stays as it was.` }
      : s.outcome === 'victory' ? { tone: 'good', icon: 'boon', title: `${name} stands`, text: 'The siege is broken.' } : { tone: 'bad', icon: 'ruin', title: `${name} has fallen`, text: 'The enemy broke through.' };
  }
}

type Stood = Pick<WireNode, 'owner' | 'tier' | 'ruined' | 'stronghold'>;
export interface Ground { town: Stood; from: Stood }
/** What the end of a siege did to the map, as far as the map says so. */
export function whatChanged(s: WireSiege, was: Ground | null, now: Ground | null): string[] {
  if (!was || !now) return [];
  const out: string[] = [], town = nameOf(s.node), from = nameOf(s.from);
  if (now.from.stronghold < was.from.stronghold) out.push(now.from.stronghold > 0 && now.from.owner === 'ai' ? `${from} shrinks from ${aThing(STRONGHOLD_NAMES[was.from.stronghold])} to ${aThing(STRONGHOLD_NAMES[now.from.stronghold])}` : `The stronghold at ${from} is gone`);
  if (now.town.ruined && !was.town.ruined) out.push(`${town} lies in ruins. It can be rebuilt.`);
  else if (now.town.owner === 'ai' && was.town.owner !== 'ai') out.push(`The enemy holds ${town} now`);
  else if (now.town.tier < was.town.tier) out.push(`${town} shrinks from ${aThing(TIER_NAMES[was.town.tier])} to ${aThing(TIER_NAMES[now.town.tier])}`);
  return out;
}
export const REASSURANCE = 'Your gear and experience are safe.';

// ── Temporary effects ───────────────────────────────────────────────────────────

export const isHere = (m: WireModifier, here: NodeId | null): boolean => m.node === null || m.node === here;
export const modifierIcon = (m: WireModifier): string => (m.kind === 'counter_offensive' ? 'boon' : m.kind === 'loot' ? 'spoils' : 'affix');
const pct = (mult: number) => `+${Math.round((mult - 1) * 100)}%`;
export function modifierText(m: WireModifier): string {
  const where = m.node ? ` near ${nameOf(m.node).replace(/^The /, 'the ')}` : '';
  switch (m.kind) {
    case 'counter_offensive': return `${pct(COUNTER_OFFENSIVE.damageMult)} damage on enemy ground, ${pct(COUNTER_OFFENSIVE.nodeXpMult)} town growth${where}`;
    case 'loot': return `Better loot${where}`;
    case 'affix': { const a = Object.values(AFFIXES).find((x) => x.label === m.label); return a ? `Enemies${where} ${a.effect}` : `Changes the enemies${where}`; }
  }
}
