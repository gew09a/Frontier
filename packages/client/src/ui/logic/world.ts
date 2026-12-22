import { minDistanceForTier, neighbors, NODE_IDS, NODES, STRONGHOLD_NAMES, TIER_NAMES, type NodeId, type WireNode } from '@frontier/shared';

/** What the map, the banner and the news say about nodes. Pure: world state in, plain words out. */
export type Nodes = ReadonlyMap<NodeId, WireNode>;

export const nameOf = (id: NodeId): string => NODES[id].name;
/** In the middle of a sentence: "the Cinder Throne". */
export const nameIn = (id: NodeId): string => nameOf(id).replace(/^The /, 'the ');
/** "a Town", "an Outpost". */
export const aThing = (word: string): string => `${/^[AEIOU]/.test(word) ? 'an' : 'a'} ${word}`;

/** What stands there now. */
export function standing(n: WireNode): string {
  if (n.owner === 'ai') return STRONGHOLD_NAMES[n.stronghold || 1];
  return n.ruined ? 'Ruins' : TIER_NAMES[n.tier];
}

export type Side = 'ours' | 'theirs' | 'open';
export const sideOf = (n: Pick<WireNode, 'owner'>): Side => (n.owner === 'player' ? 'ours' : n.owner === 'ai' ? 'theirs' : 'open');
export const SIDE_NAMES: Readonly<Record<Side, string>> = { ours: 'Ours', theirs: 'Enemy ground', open: 'Contested' };

/** Icon id in the "nd" family. One drawing per tier and stronghold level. */
export function emblemOf(n: WireNode): string {
  if (n.owner === 'ai') return `hold${n.stronghold || 1}`;
  if (n.ruined) return 'ruin';
  return n.owner === 'neutral' && n.tier === 0 ? 'wild' : `tier${n.tier}`;
}

export type GrowthTone = 'growing' | 'held' | 'theirs' | 'ruin' | 'full';
export interface Growth {
  tone: GrowthTone;
  /** 0..1 toward the next step. */
  fill: number;
  /** What the bar leads to; '' when it leads nowhere. */
  next: string;
}

/** Held down: grown as far as a bigger neighbour allows. */
export const isHeld = (n: WireNode): boolean => n.owner !== 'ai' && !n.ruined && n.capBy !== null && n.tier >= n.cap;
const part = (a: number, b: number): number => (b > 0 && Number.isFinite(b) ? Math.max(0, Math.min(1, a / b)) : 0);

export function growthOf(n: WireNode): Growth {
  if (n.owner === 'ai') {
    if (NODES[n.id].kind === 'heartland' || n.stronghold >= 3) return { tone: 'theirs', fill: 1, next: '' };
    return { tone: 'theirs', fill: part(n.growth, 100), next: STRONGHOLD_NAMES[n.stronghold + 1] ?? '' };
  }
  if (n.ruined) return { tone: 'ruin', fill: part(n.xp, n.need), next: 'Reclaimed' };
  if (n.tier >= 4) return { tone: 'full', fill: 1, next: '' };
  return { tone: isHeld(n) ? 'held' : 'growing', fill: part(n.xp, n.need), next: TIER_NAMES[n.tier + 1] ?? '' };
}

/** Bigger direct neighbours: they slow this node's growth. */
export const slowedBy = (nodes: Nodes, n: WireNode): NodeId[] => (n.owner === 'ai' ? [] : neighbors(n.id).filter((nb) => (nodes.get(nb)?.tier ?? 0) > n.tier));

const list = (names: readonly string[]): string => (names.length < 2 ? names[0] ?? '' : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]!}`);
export const nameList = (ids: readonly NodeId[]): string => list(ids.map(nameIn));

/** The one thing worth knowing about a node, in one line. '' when all is well. `brief` fits the plate at the top. */
export function condition(nodes: Nodes, n: WireNode, brief = false): string {
  if (n.owner === 'ai') return NODES[n.id].kind === 'heartland' ? (brief ? 'Their heartland never falls' : 'Their heartland: raid it, but it never falls') : n.stronghold >= 3 ? 'As strong as they get' : ripeOf(nodes, n) ? `Ready to become ${aThing(growthOf(n).next)}${brief ? '' : '. It waits for orders'}` : '';
  if (n.ruined) return brief ? 'In ruins: drive the raiders out' : 'In ruins: drive the raiders out to rebuild it';
  if (isHeld(n)) return `Held at ${TIER_NAMES[n.tier]} by ${nameOf(n.capBy!)}`;
  if (n.rate < 0.995) { const by = slowedBy(nodes, n); if (brief && by.length > 1) return `Slowed to ${Math.round(n.rate * 100)}% by bigger neighbours`; return `Grows at ${Math.round(n.rate * 100)}% speed${by.length ? ` beside ${nameList(by)}` : ''}`; }
  return '';
}

const COUNT = ['no', 'one', 'two', 'three', 'four'] as const;
/** Why it may not grow past its cap. '' when nothing stops it. */
export function capReason(nodes: Nodes, n: WireNode): string {
  const by = n.capBy === null ? undefined : nodes.get(n.capBy);
  if (n.owner === 'ai' || n.ruined || !by || n.cap >= 4) return '';
  // The rule counts the smaller of the pair, so the clash is about that size.
  const pair = Math.min(n.cap + 1, by.tier), size = TIER_NAMES[pair]!;
  const apart = minDistanceForTier(pair);
  const plural = size === 'City' ? 'Cities' : size === 'Metropolis' ? 'Metropolises' : `${size}s`;
  return `${nameOf(by.id)} is ${aThing(TIER_NAMES[by.tier])}, and ${plural} must stand ${COUNT[apart] ?? apart} roads apart.`;
}

/**
 * As far as the enemy gets without orders: 'raise' = a stronghold ready for its next level, 'take' =
 * free ground ready for its first. Nothing is ever built until a game master has approved it.
 */
export type Ripe = 'raise' | 'take';
/** Both arrive rounded. */
const FULL = 99.5;
export function ripeOf(nodes: Nodes, n: WireNode): Ripe | null {
  if (NODES[n.id].kind !== 'frontier') return null;
  if (n.owner === 'ai') return n.stronghold < 3 && n.growth >= FULL ? 'raise' : null;
  return n.pressure >= FULL && !(n.owner === 'player' && n.tier >= 1) && neighbors(n.id).some((nb) => nodes.get(nb)?.owner === 'ai') ? 'take' : null;
}
/** What the enemy is up to against a place that is not theirs. '' while it is quiet. `brief` fits the plate at the top. */
export function threatText(nodes: Nodes, n: WireNode, brief = false): string {
  const p = pressureOf(n), from = pushers(nodes, n.id)[0], who = from ? nameOf(from) : 'The enemy';
  if (ripeOf(nodes, n) === 'take') return brief ? 'The enemy is ready to build here' : 'The enemy is ready to build here and waits for orders';
  return p === 'dire' ? `${who} presses hard against it` : p === 'high' ? `${who} is massing against it` : '';
}

export type Pressure = 'none' | 'some' | 'high' | 'dire';
export const THREAT_AT = 50, DIRE_AT = 80;
export function pressureOf(n: WireNode): Pressure {
  if (n.owner === 'ai' || n.pressure < 1) return 'none';
  return n.pressure >= DIRE_AT ? 'dire' : n.pressure >= THREAT_AT ? 'high' : 'some';
}
/** Enemy strongholds that push on this node, strongest first. */
export function pushers(nodes: Nodes, id: NodeId): NodeId[] {
  const n = nodes.get(id);
  if (!n || n.owner === 'ai' || n.pressure < 1) return [];
  const s = (x: NodeId) => nodes.get(x)?.stronghold ?? 0;
  return neighbors(id).filter((nb) => nodes.get(nb)?.owner === 'ai' && s(nb) > 0).sort((a, b) => s(b) - s(a));
}

/** The nodes `id` keeps from growing right now. */
export const holdsDown = (nodes: Nodes, id: NodeId): NodeId[] => NODE_IDS.filter((o) => { const n = nodes.get(o); return !!n && n.capBy === id && isHeld(n); });

/** Close enough to its next step to be worth saying so. */
const SOON_AT = 0.6;
export interface WarView {
  ours: number; theirs: number; open: number;
  threatened: NodeId[]; growing: NodeId[]; held: NodeId[]; ruined: NodeId[];
  /** Enemy strongholds about to go up a level. */
  rising: NodeId[];
  /** Ours, safe, free to grow and still far from it: where a hand is useful. Furthest along first. */
  young: NodeId[];
}
export function readWar(nodes: Nodes): WarView {
  const v: WarView = { ours: 0, theirs: 0, open: 0, threatened: [], growing: [], held: [], ruined: [], rising: [], young: [] };
  for (const id of NODE_IDS) {
    const n = nodes.get(id);
    if (!n) continue;
    v[sideOf(n)]++;
    const g = growthOf(n);
    if (n.owner === 'ai') { if (g.next && g.fill >= SOON_AT) v.rising.push(id); continue; }
    if (n.pressure >= THREAT_AT) v.threatened.push(id);
    if (n.ruined) v.ruined.push(id);
    else if (g.tone === 'held') v.held.push(id);
    else if (g.tone === 'growing' && g.fill >= SOON_AT) v.growing.push(id);
    else if (g.next && sideOf(n) === 'ours' && n.pressure < THREAT_AT) v.young.push(id);
  }
  const fill = (id: NodeId) => growthOf(nodes.get(id)!).fill;
  v.threatened.sort((a, b) => nodes.get(b)!.pressure - nodes.get(a)!.pressure);
  v.growing.sort((a, b) => fill(b) - fill(a));
  v.rising.sort((a, b) => fill(b) - fill(a));
  v.young.sort((a, b) => fill(b) - fill(a) || nodes.get(b)!.tier - nodes.get(a)!.tier);
  return v;
}

// ── News ────────────────────────────────────────────────────────────────────────

export interface News { id: NodeId; tone: 'good' | 'bad'; icon: string; title: string; text: string }

/** Of the place I am in, or my own doing (no node at all). */
export const isNear = (node: NodeId | null, here: NodeId | null): boolean => node === null || node === here;
/**
 * Puts news in line. A place is only ever waiting once, with its latest; what happens here goes
 * before what happens elsewhere; and elsewhere is dropped first, since the map tells it anyway.
 */
export function lineUp<T extends { node: NodeId | null }>(queue: T[], m: T, here: NodeId | null, max: number): void {
  const old = m.node === null ? -1 : queue.findIndex((q) => q.node === m.node);
  if (old >= 0) queue.splice(old, 1);
  const far = () => queue.findIndex((q) => !isNear(q.node, here)), at = isNear(m.node, here) ? far() : -1;
  queue.splice(at < 0 ? queue.length : at, 0, m);
  if (queue.length > max) queue.splice(Math.max(0, far()), 1);
}

/** What a world update means to a player, or null when it is only numbers. */
export function newsOf(before: WireNode, now: WireNode, nodes: Nodes): News | null {
  const id = now.id, name = nameOf(id);
  const say = (tone: News['tone'], title: string, text: string): News => ({ id, tone, icon: emblemOf(now), title, text });
  const pushed = neighbors(id).filter((nb) => nodes.get(nb)?.owner !== 'ai');

  if (now.owner === 'ai') {
    const word = STRONGHOLD_NAMES[now.stronghold || 1];
    if (before.owner !== 'ai') return say('bad', `${name} has fallen`, `The enemy has raised ${aThing(word)} there.`);
    if (now.stronghold > before.stronghold) return say('bad', `${name} is now ${aThing(word)}`, pushed.length ? `It pushes harder on ${nameList(pushed)}.` : 'Its garrison grows.');
    if (now.stronghold < before.stronghold) return say('good', `The ${STRONGHOLD_NAMES[before.stronghold]} at ${name} is broken`, `${aThing(word).replace(/^a/, 'A')} still stands. Strike again to free the ground.`);
    return null;
  }
  if (before.owner === 'ai') return say('good', `${name} is free`, 'Their stronghold is gone. Build here before they come back.');
  if (now.ruined && !before.ruined) return say('bad', `${name} lies in ruins`, 'It has to be reclaimed before it can grow again.');
  if (before.ruined && !now.ruined) return say('good', `${name} is reclaimed`, 'It can grow again.');
  if (now.tier > before.tier) {
    const slowed = neighbors(id).filter((nb) => { const o = nodes.get(nb); return !!o && o.owner !== 'ai' && o.tier < now.tier; });
    return say('good', `${name} is now ${aThing(TIER_NAMES[now.tier])}`, isHeld(now) ? `${nameOf(now.capBy!)} keeps it from growing any further for now.` : slowed.length ? `${nameList(slowed)} will grow more slowly beside it.` : now.tier < 4 ? `Next: ${TIER_NAMES[now.tier + 1]!}.` : 'It cannot grow any larger.');
  }
  if (now.tier < before.tier) return say('bad', `${name} is only ${aThing(TIER_NAMES[now.tier])} now`, `It was ${aThing(TIER_NAMES[before.tier])}.`);
  if (before.owner === 'neutral' && now.owner === 'player') return say('good', `${name} is ours`, 'The first people have settled there.');
  if (before.capBy !== null && isHeld(before) && !isHeld(now)) return say('good', `${name} can grow again`, `${nameOf(before.capBy)} no longer holds it down.`);
  return null;
}
