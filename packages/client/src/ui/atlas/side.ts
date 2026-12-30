import { FRONT_PLAN, TIER_WORDS, forHowMany, levelOf, powerOf, tierOf } from '@frontier/shared/frontline';
import { div, h, keepFocusOut } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import { drawGreat } from '../frontline/great.ts';
import { drawTroubles } from '../frontline/trouble.ts';
import { PHASE_WORDS, convoyAt, convoyLine, convoyName, isOurs } from '../frontline/words.ts';
import { countText, openLine, taleTask } from '../logic/tales.ts';
import { powerTag } from '../parts/rating.ts';
import type { Task, Tracking } from '../tracking.ts';
import type { Ui } from '../ui.ts';
import { glyph } from './glyphs.ts';
import { kindOf, sizeWord, whoseLook } from './signs.ts';
import { HOME_ZONE } from './words.ts';

/** Beside the map: what I have to do in the zone, how the war stands, who is on the road, and every place. A click goes there. */
type TaleTask = Extract<Task, { kind: 'tale' }>;
export const quests = (t: Tracking): TaleTask[] => t.tasks.filter((q): q is TaleTask => q.kind === 'tale');

export function drawSide(ui: Ui, tracking: Tracking, into: HTMLElement, look: (x: number, z: number) => void): void {
  const { state } = ui.g, f = state.front, now = performance.now(), land = FRONT_PLAN.lands[0]!; into.replaceChildren();
  const row = (cls: string, art: string, icon: string, head: string, sub: string, go: () => void): HTMLElement => { const b = h('button', `atlas__row ${cls}`, into, { type: 'button' }); keepFocusOut(b); const a = div(`atlas__rowart ${icon}`, b); if (art) a.innerHTML = art; const t = div('atlas__rowtext', b), name = div('atlas__rowname', t, head); if (sub) div('atlas__rowsub', t, sub); b.addEventListener('click', go); return name; };
  const head = (text: string): void => { h('h3', 'atlas__h', into, { text }); };
  div('atlas__title', into, HOME_ZONE);
  if (f) {
    const ours = land.nodes.filter((d) => { const n = f.nodes.get(d.id); return n && isOurs(n); }).length, l = f.lands.find((q) => q.id === land.id), bar = div('atlas__bar', into);
    div('', bar).style.width = `${(ours / land.nodes.length) * 100}%`;
    div('atlas__stand', into, `${ours} of ${land.nodes.length} places are ours.`);
    if (l && !l.won) div('atlas__stand is-dim', into, `Alert: ${['low', 'medium', 'high', 'maximum'][tierOf(l.alert)]!}. The Vhar send ${TIER_WORDS[tierOf(l.alert)]!.toLowerCase()}.`);
  }
  const mine = quests(tracking);
  if (mine.length) head('Quests');
  for (const t of mine) row(t === tracking.followed ? 'is-followed' : '', '', iconClass('mk', t.ready ? 'ready' : 'goal'), t.name, [taleTask(t.t, t.d, state.classId ?? 'warrior'), t.ready ? '' : countText(openLine(t.t, t.d)), t.ready || !t.d.front || !t.d.group ? '' : `(${forHowMany(t.d.group)!.toLowerCase()})`].filter(Boolean).join(' '), () => { tracking.follow(t.id); const g = t.t.goals[0]; if (g) look(g.x, g.z); });
  drawTroubles(ui, into, look); drawGreat(ui, into, look);
  if (!f) return;
  const parties = f.convoys.filter((c) => c.ours || c.hostile).sort((a, b) => Number(a.kind === 'supply') - Number(b.kind === 'supply'));
  if (parties.length) head('On the road');
  for (const c of parties) { const p = convoyAt(f, c, now); row(c.ours ? 'is-ours' : 'is-theirs', glyph(c.ours ? 'wagon' : 'march'), '', convoyName(c), convoyLine(f, c, now), () => { look(p.x, p.z); }); }
  // Where something is going on first, then ours, then theirs, each from the portal outward.
  const rank = (id: string): number => { const n = f.nodes.get(id as never); return !n ? 3 : n.fight || n.siege || n.phase === 'staging' ? 0 : isOurs(n) ? 1 : 2; };
  head('Places');
  for (const d of [...land.nodes].sort((a, b) => rank(a.id) - rank(b.id) || a.ring - b.ring)) {
    const n = f.nodes.get(d.id); if (!n) continue; const own = isOurs(n), name = row(`${whoseLook(f, d)}`, glyph(kindOf(d)), '', d.name, own ? `${PHASE_WORDS[n.keeping ? 'contested' : n.phase]}. ${n.gar} soldiers` : n.phase === 'enemy' ? sizeWord(d) : PHASE_WORDS[n.phase], () => { look(d.x, d.z); });
    if (!own && d.ring > 0) powerTag(name, powerOf(levelOf(FRONT_PLAN, d.id, n.tier)), powerOf(state.me?.level ?? 12));
  }
}
