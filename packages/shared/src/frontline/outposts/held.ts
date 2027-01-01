import { leaves, loadsIn } from './grow.ts';
import { coming, packs, setOut, sourceFor, type Round } from './men.ts';
import { forget } from './mesh/cut.ts';
import { ringedBy } from './mesh/push.ts';
import { inRing } from './mesh/ring.ts';
import { giverFor, nextOf } from './mesh/send.ts';
import { OURS } from './ours/tuning.ts';
import { answerAt, surgeAt } from './pace.ts';
import { PUSH } from './push/tuning.ts';
import { warAt, type Band, type OutpostWar } from './state.ts';
import { STRIP, TAKE } from './tuning.ts';
import type { OutpostId, Side } from './types.ts';

/**
 * What has been taken is only held (the owner, 30 December: "a captured node has to be held long enough for allies to get there and connect to friendly lines"). Men set out for it from the
 * nearest outpost or place that can lend them, on foot. It counts when they are there and it touches ground of theirs that is fed; until then nothing grows, nobody guards it but whoever has
 * taken it, and the others come to take it back. If he leaves or falls it goes back. The same rule for both sides.
 */
export const OTHER: Readonly<Record<Side, Side>> = { ours: 'theirs', theirs: 'ours' };
export type HeldEnd = 'joined' | 'back';
export function hold(s: Round, w: OutpostWar, by: Side, men: number): void {
  leaves(w, by); const was = w.held ? w.held.was : w.by; Object.assign(w, { by: null, at: s.now, men, built: Math.min(w.built, TAKE.left), stuff: (w.stuff + loadsIn(w.built) - loadsIn(Math.min(w.built, TAKE.left))) * STRIP.loot, held: { by, was: was === by ? OTHER[by] : was, at: s.now, nextAt: s.now + TAKE.first } } satisfies Partial<OutpostWar>); if (by === 'ours') w.won = s.now; else delete w.won; delete w.fight; delete w.idle; delete w.lent; forget(w);
}
/** Once a step, for one that is held. `here`: how many of us are there. */
export function tendHeld(s: Round, i: number, w: OutpostWar, here: number, out: (b: Band) => void): HeldEnd | null {
  const { net, l, o, now } = s, h = w.held!, id = net.sites[i]!.id as OutpostId; if (w.fight) return null;
  // Somebody of those who hold it has to be there.
  if (w.men >= 0.5 || (h.by === 'ours' && here > 0)) delete h.alone; else { h.alone ??= now; if (now - h.alone >= TAKE.alone) return 'back'; }
  const far = h.by === 'ours' && !l.reach[i], joined = !far && net.near[i]!.some((j) => l.side[j] === h.by && l.fed[j]);
  // Whoever has stormed it has come on foot too; those who are to stay come after him all the same.
  if (h.came && w.men < 0.5) delete h.came; if (h.came && joined) return 'joined';
  if (!h.came && !far && coming(o, id, h.by) < 0.5 && now - (h.sentAt ?? -Infinity) >= TAKE.follow) { const g = h.by === 'theirs' ? giverFor(s, i, 1, true) : null, from = h.by === 'theirs' ? g && { from: g.from, next: nextOf(g.chain), men: g.can } : sourceFor(s, h.by, i, OURS.lends, { lend: true, through: true, settled: OURS.settles }) ?? sourceFor(s, h.by, i, 1, { lend: true, through: true }); if (from) { const men = Math.min(h.by === 'ours' ? OURS.join : TAKE.join, from.men); h.sentAt = now; out(setOut(s, h.by, 'join', from.from, from.next, i, men, packs(s, from.from, men))); } }
  if (now >= h.nextAt && h.by === 'ours' && (h.tries ?? 0) < TAKE.tries && !ringedBy(s).has(net.sites[i]!.post!.of) && !inRing(net, o)(i)) {
    h.nextAt = now + TAKE.again; if (o.bands.some((b) => b.job === 'take' && b.via.at(-1) === id)) return null;
    const a = answerAt(net, s.ans, i), men = Math.round((here ? (TAKE.men[here] ?? here * TAKE.each) : Math.max(TAKE.men[0], Math.ceil(w.men) + 1)) * Math.sqrt(a.come * surgeAt(a, l.push?.at[i] ?? 0, 'come'))), from = giverFor(s, i, Math.ceil(men * 0.6), true) ?? giverFor(s, i, Math.min(2, men), true); if (from) { h.tries = (h.tries ?? 0) + 1; const b = setOut(s, 'theirs', 'take', from.from, nextOf(from.chain), i, Math.min(men, from.can)); b.why = 'retake'; out(b); /* As after any other blow: the camp is missing them for a while, and that is the moment to go for it. */ const camp = warAt(net, o, from.from); if (camp) camp.short = now + PUSH.back.short; }
  }
  return null;
}
