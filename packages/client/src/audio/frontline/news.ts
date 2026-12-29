import type { NodeId } from '@frontier/shared/frontline';
import type { FrontView, NodeNow } from '../../contracts.ts';
import { isOurs } from '../../ui/frontline/words.ts';

/**
 * What has happened in the war, for the ear: read off two looks at it. The page is never sent the war's news as such, only how things
 * stand, and that is enough: whoever hears a bell does not need to be told that somebody has pulled at a rope.
 */
export type Cue =
  | { t: 'bell' | 'planted' | 'bannerDown' | 'taken' | 'held' | 'lost' | 'campDown' | 'captainOut' | 'captainDead' | 'settled' | 'wardDown'; node: NodeId; camp?: number }
  /** In a town of theirs: a stage of it is ours; they come to take it back. */ | { t: 'street' | 'push'; node: NodeId; stage: number }
  | { t: 'wave'; node: NodeId; wave: number; of: number }
  | { t: 'won'; land: string }
  /** The wagon has been taken; `id` is that of the convoy that is no more. */ | { t: 'robbed'; id: number } | { t: 'beset'; id: number };

function ofNode(a: NodeNow, b: NodeNow, out: Cue[]): void {
  const node = b.id, ours = isOurs(b), was = isOurs(a), stood = a.fight?.planted === true, stands = b.fight?.planted === true;
  if (was && !ours) out.push({ t: 'lost', node });
  else if (a.keeping && !b.keeping && ours) out.push({ t: 'held', node });
  else if (a.phase === 'contested' && !a.keeping && b.phase === 'staging') out.push({ t: 'taken', node });
  else if (stood && b.phase === 'enemy') out.push({ t: 'bannerDown', node });
  else if (a.phase === 'staging' && b.phase === 'front') out.push({ t: 'settled', node });
  if (!stood && stands) out.push({ t: 'planted', node });
  // The first of a keeping comes with the banner itself: they have marched up long since.
  if (stands && (b.fight!.wave > (stood ? a.fight!.wave : 0))) out.push({ t: 'wave', node, wave: b.fight!.wave, of: b.fight!.of });
  if (a.phase === 'enemy' && b.phase === 'enemy') {
    if ((a.rdy ?? 0) === 0 && (b.rdy ?? 0) > 0) out.push({ t: 'bell', node });
    if (a.cap === 'hidden' && b.cap === 'out') out.push({ t: 'captainOut', node });
    if (a.inside === 'ward' && b.inside !== 'ward') out.push({ t: 'wardDown', node });
    const won = b.street?.won ?? 0; if (won > (a.street?.won ?? 0)) out.push({ t: 'street', node, stage: won - 1 });
    if (b.street?.push?.out && !a.street?.push?.out) out.push({ t: 'push', node, stage: Math.max(0, won - 1) });
    b.camps.forEach((men, camp) => { if (men <= 0 && (a.camps[camp] ?? 0) > 0) out.push({ t: 'campDown', node, camp }); });
  }
  if (a.phase === 'enemy' && a.cap !== 'dead' && (b.phase === 'contested' || b.phase === 'staging') && b.cap === 'dead') { out.push({ t: 'captainDead', node }); /* Over a main place ours goes up at once. */ if (b.phase === 'staging') out.push({ t: 'planted', node }); }
}

/** `was`: the look before, null when somebody has only just come in: then nothing is news. */
export function cuesOf(was: FrontView | null, now: FrontView): Cue[] {
  const out: Cue[] = [];
  if (!was || was === now) return out;
  if (was.nodes !== now.nodes) for (const [id, b] of now.nodes) { const a = was.nodes.get(id); if (a && a !== b) ofNode(a, b, out); }
  for (const l of now.lands) if (l.won && was.lands.some((o) => o.id === l.id && !o.won)) out.push({ t: 'won', land: l.id });
  if (was.convoys !== now.convoys) for (const c of was.convoys) {
    if (!c.ours) continue;
    const next = now.convoys.find((o) => o.id === c.id);
    if (next) { if (next.beset && !c.beset) out.push({ t: 'beset', id: c.id }); } else if (c.beset) out.push({ t: 'robbed', id: c.id });
  }
  return out;
}
