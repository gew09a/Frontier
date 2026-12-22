import type { NodeId, WireSiege } from '@frontier/shared';
import type { Calendar } from '../calendar.ts';
import { iconClass } from '../icons/index.ts';
import { effortText, effortOf, isCutOff, isRunning, modifierText, REASSURANCE, siegeNews, tellSiege, whatChanged, type Ground } from '../logic/siege.ts';
import { nameOf } from '../logic/world.ts';
import type { Ui } from '../ui.ts';
import type { Announcer } from './announce.ts';
import type { Moment } from './moments.ts';

/** The state I logged in to is not news. */
const BASELINE_MS = 3000;
/** The end of a siege arrives as several messages: the siege, the map, my reward. Told once, together. */
const GATHER_MS = 500;
/** The server's own words about the same thing, within this time, would be an echo. */
const ECHO_MS = 1500;

export interface SiegeTeller {
  /** The end of a siege has told, or is about to tell, what became of this node. */
  covers(id: NodeId): boolean;
  /** The stronghold behind a siege has just fallen: what that means for the army. '' when it has nothing to do with one. */
  cutOff(id: NodeId): string;
  /** This node may be about to change hands because of a siege: wait a moment before saying so. */
  involves(id: NodeId): boolean;
  update(now: number): void;
}

/** Turns changes of the sieges into banners, the last one with everything that came of it. */
export function createSiegeNews(ui: Ui, push: (m: Moment) => void, announcer: Announcer, calendar: Calendar): SiegeTeller {
  const { state } = ui.g;
  const start = performance.now();
  let before: readonly WireSiege[] = state.sieges, first = true;
  let toldAt = -Infinity;
  const ends: { s: WireSiege; at: number; was: Ground | null; reward: string }[] = [];
  const notices: { text: string; at: number }[] = [];

  // What both places looked like a moment ago: the map may change just before the siege says why.
  const ground = (s: WireSiege): Ground | null => { const town = state.world?.nodes.get(s.node), from = state.world?.nodes.get(s.from); return town && from ? { town, from } : null; };
  const stood = new Map<string, { now: Ground; old: Ground; at: number }>();
  const remember = () => {
    for (const s of state.sieges) {
      const g = isRunning(s) ? ground(s) : null, k = stood.get(s.id);
      if (!g) continue;
      if (!k) stood.set(s.id, { now: g, old: g, at: -Infinity });
      else if (k.now.town !== g.town || k.now.from !== g.from) { if (performance.now() - k.at > GATHER_MS) k.old = k.now; k.now = g; k.at = performance.now(); }
    }
  };
  remember();
  ui.on('local:world', remember);

  ui.on('local:sieges', () => {
    const now = performance.now(), baseline = first && now - start < BASELINE_MS;
    first = false;
    const news = baseline ? [] : siegeNews(before, state.sieges);
    before = state.sieges;
    for (const n of news) {
      toldAt = now;
      if (n.t === 'resolved') {
        const k = stood.get(n.s.id);
        ends.push({ s: n.s, at: now, was: k ? (now - k.at < GATHER_MS ? k.old : k.now) : null, reward: '' });
        continue;
      }
      const t = tellSiege(n, calendar.dayMs);
      push({ node: n.s.node, tone: t.tone, icon: iconClass('mk', t.icon), title: t.title, text: t.text, weight: n.t === 'boss' ? 'heavy' : undefined });
    }
    remember();
  });
  ui.on('local:notice', (ev) => { if (ev.kind === 'siege') notices.push({ text: ev.text, at: performance.now() }); });

  const finish = (e: (typeof ends)[number]) => {
    const { s } = e, t = tellSiege({ t: 'resolved', s }, calendar.dayMs), won = s.outcome === 'victory', lost = s.outcome === 'defeat';
    const lines = whatChanged(s, e.was, ground(s));
    if (won) for (const m of state.modifiers) if (m.kind === 'counter_offensive' && (m.node === null || m.node === s.node)) lines.push(`${m.label}: ${modifierText(m)}`);
    push({
      node: s.node, tone: t.tone, title: t.title, text: t.text, weight: 'end', lines,
      icon: lost ? iconClass('nd', 'ruin') : iconClass('mk', won ? 'boon' : 'hold'),
      mine: e.reward || (effortOf(s).mine > 0 ? effortText(s) : ''),
      calm: lost ? REASSURANCE : '',
    });
  };

  return {
    covers: (id) => performance.now() - toldAt < 6000 && before.some((s) => s.outcome !== null && (s.node === id || s.from === id)),
    cutOff(id) { const s = before.find((x) => x.from === id && state.world && isCutOff(x, state.world.nodes)); return s ? `The army before ${nameOf(s.node)} is cut off and presses less.` : ''; },
    involves: (id) => before.some((s) => s.node === id || s.from === id),
    update(now) {
      while (notices.length && now - notices[0]!.at > 250) {
        const n = notices.shift()!;
        const end = ends.find((e) => Math.abs(e.at - n.at) < ECHO_MS);
        if (end) end.reward = end.reward ? `${end.reward} ${n.text}` : n.text;
        else if (Math.abs(toldAt - n.at) > ECHO_MS) announcer.note(n.text, 'siege');
      }
      while (ends.length && now - ends[0]!.at > GATHER_MS) finish(ends.shift()!);
    },
  };
}
