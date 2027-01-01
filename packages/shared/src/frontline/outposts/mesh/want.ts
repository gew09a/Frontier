import { isGap, isHushed } from '../first.ts';
import type { Lay } from '../front.ts';
import { yields } from '../front.ts';
import { curve } from '../pace.ts';
import { warAt, type OutpostsWar } from '../state.ts';
import { digsAt, quietAt, quietMen } from '../push/field.ts';
import { PUSH } from '../push/tuning.ts';
import { HEAT, MESH, POST } from '../tuning.ts';
import type { Net } from '../types.ts';
import { isKey } from './keys.ts';

/** How far the campaign has come (tuning.ts, `MESH.empire`): by the days on which somebody has played. */
export interface Grown { /** Men who arrive in an hour. */ readonly fresh: number; readonly camp: number; readonly patrols: number; readonly tier: number }
const DAY = 24 * 3_600_000;
let last: Grown | null = null, lastAge = -1;
export function grownBy(o: Pick<OutpostsWar, 'age'>): Grown { if (last && lastAge === (o.age ?? 0)) return last; lastAge = o.age ?? 0; const q = MESH.empire, at = (ys: readonly number[]): number => curve((o.age ?? 0) / DAY, q.days, ys); return last = { fresh: at(q.fresh), camp: at(q.camp), patrols: at(q.patrols), tier: at(q.tier) }; }

/** How far theirs mean to build there, and with how many. A camp grows as long as it is one; a small node never gets beyond its fire and a tent. `much`: so many times as many (pace.ts, `Answer.men`). */
export function theirWant(net: Net, o: OutpostsWar, l: Lay, i: number, alarm: number, now: number, much: number): { stage: number; men: number } {
  const w = warAt(net, o, i)!, post = net.sites[i]!.post!, had = Math.min(4, Math.floor(w.built + 0.01)), hot = w.heat >= HEAT.hot || alarm >= 1, /* Where we push there are more of them, and elsewhere fewer meanwhile. */ felt = l.push?.at[i] ?? 0, calm = w.heat < HEAT.calm ? quietAt(l.push, i) : 0;
  if (l.camp[i]) {
    const q = MESH.camp, long = (now - (w.camp ?? now)) * (hot ? q.hot : 1); let stage = 1; while (stage < 4 && long * digsAt(l.push, i, stage + 1) >= q.after[stage + 1]!) stage++; stage = /* What has been begun is finished. */ Math.max(stage, Math.min(4, Math.ceil(w.built - 0.02)), had);
    const meet = l.push?.gathers.get(i) ?? 0; return { stage, men: Math.min(meet ? PUSH.back.room : q.most, meet + Math.round(q.men[stage]! * much * grownBy(o).camp * (1 + PUSH.men.camp * felt) * (1 - PUSH.men.calm * calm))) };
  }
  // Behind the front: a crossing or a bridge keeps its fire, what has been built on good ground stays, with a few to look after it.
  const holds = post.road && post.worth >= POST.watchWorth; if (!l.front[i] && felt >= PUSH.men.secondAt && net.near[i]!.some((j) => l.front[j] && l.side[j] === 'theirs')) return { stage: 1, men: PUSH.men.second };
  if (!l.front[i]) return had >= 2 && (isKey(net, i) || (had >= 4 && holds)) ? { stage: had, men: POST.fort } : holds ? { stage: 1, men: POST.watch } : { stage: 0, men: 0 };
  if (l.rank[i] === 'between' || yields(net, o, l, i)) return { stage: 0, men: 0 };
  if (w.heat < HEAT.calm && !hot && w.built < 1.5 && (isHushed(net, i) || isGap(net, i))) return { stage: 0, men: 0 };
  const q = MESH.node, most = Math.min(felt > 0 ? PUSH.men.nodeMost : q.most, Math.round((w.heat >= HEAT.calm ? q.hot : q.men) * Math.sqrt(much) * (1 + PUSH.men.node * felt))); return { stage: hot || w.built > 1.01 || now - (w.front ?? now) >= q.after ? q.top : 1, men: calm > 0 ? Math.min(most, quietMen(post.id, post.worth, post.road)) : most };
}
