import { FRONT_PLAN, cutOffAt, groundAt, linksOf, nodeOf, outpostNet, outpostOf, whyAlone, type OutpostId, type SiteId, type WireOutpost } from '@frontier/shared/frontline';
import { outposts, type BandNow, type GatherNow, type OutpostNow } from '../../game/outpostGround.ts';
import { glyph, type Glyph } from '../atlas/glyphs.ts';
import type { Sign, Tie } from '../atlas/marks.ts';
import { div } from '../dom.ts';
import { clock, type Board } from './words.ts';

/** The outposts of the front in the words of the HUD and as signs on the map (game/outpostGround.ts knows how they stand). */
const men = (n: number): string => `${n} ${n === 1 ? 'soldier' : 'soldiers'}`, cap = (s: string): string => s[0]!.toUpperCase() + s.slice(1);
const STAGE = ['Outpost', 'Campfire', 'Camp', 'Earthworks', 'Fort'] as const;
/** What theirs are called, and for how many: a small node of the ring, or a camp that sends the others their men. */
const theirWord = (w: WireOutpost): string => (outposts.isCamp(w.id) ? (stageOf(w) > 3 ? 'Fort' : stageOf(w) > 2 ? 'Fortified camp' : 'Camp') : 'Watchpoint'), sizeFor = (n: number): string => (n < 5 ? '1 player' : n < 8 ? '2 players' : n < 14 ? '5 players' : '5 to 10 players');
const hangs = (w: WireOutpost): string => { const t = outposts.ties(w.id); if (outposts.isCamp(w.id)) return t.to.length ? `. It sends its men to ${t.to.length} ${t.to.length === 1 ? 'watchpoint' : 'watchpoints'}` : ''; return w.front && !t.from ? '. No camp sends men here any more' : ''; };
const stageOf = (w: WireOutpost): 0 | 1 | 2 | 3 | 4 => Math.min(4, Math.floor(w.lvl / 4)) as 0;
export const postName = (id: OutpostId): string => cap(outposts.name(id).replace(/^the /, ''));
export const isOurPost = (w: WireOutpost): boolean => w.by === 'ours' || w.held === 'ours';
/** What keeps our soldiers from coming to one we hold; null: nothing. */
function alongWith(id: OutpostId): string | null { const f = outposts.front(), why = f && whyAlone(f, id); return why === 'between' ? 'Our soldiers can\'t reach you here. Take the Vhar posts between here and our lines' : why === 'far' ? digsIn(id) ?? 'Our soldiers don\'t come this far. We need a settlement closer to here first' : null; }
/** A place of ours from which they will go on to there, but not yet. */
function digsIn(id: OutpostId): string | null {
  const at = outpostOf(outpostNet(FRONT_PLAN), id)?.of; if (!at) return null; const from = linksOf(FRONT_PLAN, at).filter((l) => outposts.rests(l.to) > 0).sort((a, b) => outposts.rests(a.to) - outposts.rests(b.to))[0];
  return from ? `Our soldiers don't come this far yet. They are still digging in at ${nodeOf(FRONT_PLAN, from.to).name}, for about ${hoursOf(outposts.rests(from.to))}` : null;
}
export const hoursOf = (ms: number): string => { const h = Math.max(1, Math.round(ms / 3_600_000)); return h === 1 ? 'an hour' : `${h} hours`; };
/** A few of ours that hang on this one are not worth a word. */
const HANGS = 3, hangsWord = (id: OutpostId): string => { const n = outposts.hangs(id); return n < HANGS ? '' : `. If it falls, ${n} more are cut off`; };
/** Some of theirs come together there to go for one of ours: how many, for which, and when. */
const gatherLine = (g: GatherNow, now: number): string => { const left = g.ms - (now - g.said); return `About ${g.men} soldiers are gathering to attack ${outposts.name(g.aim)}${left > 0 ? ` in ${clock(left)}` : ' any moment now'}`; };
const gatherAt = (id: SiteId): GatherNow | undefined => outposts.gathers().find((g) => g.at === id);
/** What is left to do for somebody who stands there. */
export function postBoard(w: OutpostNow, now: number): Board {
  if (w.up !== undefined) return { line: 'Our banner is going up. Stay at the fire', bar: w.up, hot: true };
  if (w.foes) return { line: `The Vhar are attacking. ${cap(men(w.foes))} left`, bar: null, hot: true };
  const alone = w.held === 'ours' ? alongWith(w.id) : null; if (alone) return { line: alone, bar: null, hot: true };
  if (w.held === 'ours') return { line: w.due === undefined ? 'Hold it. Our soldiers will set out soon' : w.due === 0 ? 'Our soldiers are here, but the way back to our lines is not open yet' : `Hold it. Our soldiers arrive in ${clock(w.due - (now - w.said))}`, bar: null, hot: true };
  if (w.held === 'theirs') return { line: 'The Vhar have taken it. Drive them out before more arrive', bar: null, hot: true };
  const k = stageOf(w);
  if (w.by === 'ours') return { line: w.cut ? `Cut off. ${cap(men(w.men))} left, and nobody can get to them` : w.strip ? 'Our soldiers are taking it down. It is needed further ahead' : w.men < 1 ? 'Ours. Nobody is stationed here' : `${k ? STAGE[k] : 'Ours'}, held by ${men(w.men)}${hangsWord(w.id)}`, bar: null, hot: w.cut === true };
  const meets = w.by === 'theirs' ? gatherAt(w.id) : undefined; if (meets) return { line: `${theirWord(w)} with ${men(w.men)}. ${gatherLine(meets, now)}`, bar: null, hot: true };
  if (w.by === 'theirs' && w.men > 0) return { line: w.cut ? `Cut off. ${cap(men(w.men))} left, and no more can come` : `${theirWord(w)} for ${sizeFor(w.men)}. ${cap(men(w.men))}${w.strip && !outposts.isCamp(w.id) ? '. They are taking it down' : hangs(w)}`, bar: null, hot: false };
  return { line: 'Nobody is here. Stand at the fire to raise our banner', bar: null, hot: false };
}
const JOB: Readonly<Record<BandNow['job'], string>> = { man: 'Reinforcements', join: 'Reinforcements', haul: 'Supply wagon', take: 'Attackers', round: 'Patrol', home: 'On the way back' };
export const bandName = (b: BandNow): string => (b.side === 'ours' ? JOB[b.job] : b.why === 'relief' ? 'Vhar relief column' : b.job === 'haul' ? (b.men > 5 ? 'Vhar column' : 'Vhar wagon') : b.job === 'round' ? 'Vhar patrol' : `${b.men} Vhar soldiers`);
const goal = (b: BandNow): string => (outposts.all().some((d) => d.id === b.to) ? outposts.name(b.to as OutpostId) : 'the rear');
export const bandBoard = (b: BandNow, now: number): Board => (b.mps === 0 ? { line: 'Fighting on the road', bar: null, hot: true } : { line: `${b.side === 'ours' ? `${cap(men(b.men))}, to ${goal(b)}` : `To ${goal(b)}`}, ${clock(outposts.bandEta(b, now))}`, bar: null, hot: b.job === 'take' });
/** The nearest of those on the road, within `m` metres. */
export function bandNear(x: number, z: number, m: number, now: number): BandNow | null { let best: BandNow | null = null, far = m; for (const b of outposts.bands()) { const p = outposts.bandAt(b, now), q = Math.hypot(p.x - x, p.z - z); if (q < far) { far = q; best = b; } } return best; }

/** Something is going on there that somebody who stands there has to know at once. */
export const isBusy = (w: WireOutpost): boolean => w.up !== undefined || w.foes !== undefined || w.held !== undefined;
/** What the board over it shows; `key`: another one whenever it should open again. */
export interface Face { readonly key: string; readonly name: string; readonly art: 'free_fort' | 'free_watch' | 'free_camp' | 'host_watch' | 'host_fort' | 'wagon' | 'march'; readonly ours: boolean; readonly board: Board }
export const postFace = (w: OutpostNow, now: number): Face => { const ours = isOurPost(w), k = stageOf(w); return { key: `camp:${w.id}${w.by ?? ''}${w.held ?? ''}${w.held && w.due !== undefined ? 'd' : ''}${w.foes !== undefined ? 'f' : ''}${w.up !== undefined ? 'u' : ''}${w.men < 1 ? 'e' : ''}${k}`, name: postName(w.id), art: ours ? (k > 2 ? 'free_fort' : k > 1 ? 'free_camp' : 'free_watch') : k > 2 ? 'host_fort' : 'host_watch', ours, board: postBoard(w, now) }; };
export const bandFace = (b: BandNow, now: number): Face => ({ key: `band:${b.id}${b.mps === 0 ? 'f' : ''}`, name: bandName(b), art: b.job === 'haul' ? 'wagon' : 'march', ours: b.side === 'ours', board: bandBoard(b, now) });

const LOOK: readonly Glyph[] = ['picket', 'fire', 'camp', 'earthworks', 'fort'], PX = [11, 15, 17, 18, 21] as const;
const said = (title: string, line: string) => (card: HTMLElement): void => { div('atlas__cardhead', card, title); div('atlas__cardline', card, `${line}.`); };
/** Lines from whoever sends the men to whoever gets them, while somebody points at one of theirs. */
export function tiesOf(d: { readonly id: SiteId; readonly x: number; readonly z: number }): Tie[] { const t = outposts.ties(d.id); return [...(t.from ? [{ from: t.from, to: d, up: true }] : []), ...t.to.map((q) => ({ from: d, to: q }))]; }
/** Those at the front from afar, all others only from near: two hundred signs at once say nothing. */
export function postSigns(now: number): Sign[] {
  return outposts.all().flatMap((d): Sign[] => {
    const w = outposts.now(d.id), ours = isOurPost(w), hot = isBusy(w), k = stageOf(w), bare = w.men < 1 && !hot && k === 0, camp = !ours && outposts.isCamp(d.id) && k > 1; if (bare && w.by !== 'ours') return [];
    return [{ key: `post ${d.id}`, x: d.x, z: d.z, look: `is-picket ${hot ? 'is-hot' : ours ? 'is-ours' : 'is-theirs'}`, svg: glyph(LOOK[w.men < 1 && !hot ? 0 : k]!), size: camp ? 23 : ours ? PX[bare ? 0 : k]! : 12, from: hot || (camp && w.men > 0) ? 0 : w.front && w.men > 0 ? 1 : 2, tip: said(postName(d.id), postBoard(w, now).line), ...(ours ? {} : { ties: () => tiesOf(d) }) }];
  });
}
/** Where they gather: seen from afar, with a line to what they are going for. */
export const gatherSigns = (now: number): Sign[] => outposts.gathers().flatMap((g): Sign[] => { const at = outposts.site(g.at), aim = outposts.site(g.aim); return at && aim ? [{ key: `gather ${g.at}`, x: at.x, z: at.z, dx: 15, dy: -13, look: 'is-moving is-theirs is-hot', svg: glyph('march'), size: 19, from: 0, tip: said('Vhar attack', gatherLine(g, now)), ties: () => [{ from: at, to: aim }] }] : []; });
export const bandSigns = (now: number): Sign[] => [...outposts.bands()].map((b): Sign => { const p = outposts.bandAt(b, now); return { key: `band ${b.id}`, x: p.x, z: p.z, look: `is-moving ${b.side === 'ours' ? 'is-ours' : 'is-theirs'} ${b.mps === 0 ? 'is-hot' : ''}`, svg: glyph(b.job === 'haul' ? 'wagon' : 'march'), size: 16, from: b.job === 'join' || b.job === 'take' ? 0 : 1, tip: said(bandName(b), bandBoard(b, now).line) }; });

/** For the round map: where they are, whose, and whether it is hot there. */
export function* dotsNear(x: number, z: number, m: number, now: number): Generator<{ x: number; z: number; look: 'ours' | 'theirs' | 'hot' | 'moving-ours' | 'moving-theirs' }> {
  for (const d of outposts.all()) { if (Math.abs(d.x - x) > m || Math.abs(d.z - z) > m) continue; const w = outposts.now(d.id); if (w.men < 1 && w.lvl < 2 && !w.held && w.by !== 'ours') continue; yield { x: d.x, z: d.z, look: isBusy(w) ? 'hot' : w.by === 'ours' ? 'ours' : 'theirs' }; }
  for (const b of outposts.bands()) { const p = outposts.bandAt(b, now); if (Math.abs(p.x - x) < m && Math.abs(p.z - z) < m) yield { x: p.x, z: p.z, look: b.side === 'ours' ? 'moving-ours' : 'moving-theirs' }; }
}
/** Whose ground one stands on, and whether one is cut off there; null: there is no such front here, and the line of old says it (behind.ts). */
export function groundHere(x: number, z: number): { side: 'ours' | 'held' | 'theirs' | 'nobody'; cut: boolean } | null { const f = outposts.front(); return f && { side: groundAt(f, x, z), cut: cutOffAt(f, x, z) }; }
