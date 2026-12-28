import { gist, nodeOf, say, wireConvoys, wireLands, wireNode, type News, type WireNode } from '@frontier/shared/frontline';
import type { PlayerEntity } from '../../../sim/entities.ts';
import type { FrontWar } from './state.ts';

/** What people are told: how things stand when they come in, then what has changed, and in words what has happened. People who live here never speak in the chat (docs/FRONTLINE.md). */
export function tellAll(f: FrontWar, p: PlayerEntity): void {
  p.outbox.push({ t: 'front', full: true, nodes: [...f.sites.values()].map((s) => wireNode(f.plan, f.war, s.id)), lands: wireLands(f.war) }, { t: 'convoys', list: wireConvoys(f.war) });
}
/** Where they are is told again now and then; in between everybody reckons for himself. */
const EVERY_MS = 5000;
export function tellNews(f: FrontWar): void {
  const nodes: WireNode[] = [];
  for (const s of f.sites.values()) { const w = wireNode(f.plan, f.war, s.id), g = gist(w); if (g === s.gist) continue; s.gist = g; s.wire = w; nodes.push(w); }
  // Whether there is a war in a land follows a step after the place that has decided it.
  const lands = wireLands(f.war), modes = lands.map((l) => `${l.mode}${l.won ?? ''}`).join();
  if (nodes.length || modes !== f.toldLands) { f.toldLands = modes; f.tell({ t: 'front', full: false, nodes, lands }); }
  const list = wireConvoys(f.war), text = JSON.stringify(list.map((c) => ({ ...c, at: 0 })));
  if (text === f.toldConvoys && (list.length === 0 || f.zone.now < f.sendAt)) return;
  f.toldConvoys = text; f.sendAt = f.zone.now + EVERY_MS;
  f.tell({ t: 'convoys', list });
}
const NEAR_M = 70;
export function sayNews(f: FrontWar, news: readonly News[]): void {
  for (const n of news) {
    const s = say(f.plan, n);
    if (!s) continue;
    const at = s.place ? nodeOf(f.plan, s.place) : null;
    for (const p of f.zone.players.values()) if (s.loud !== 'near' || !at || Math.hypot(p.move.x - at.x, p.move.z - at.z) < at.r + NEAR_M) p.outbox.push({ t: 'notice', kind: s.bad ? 'siege' : s.loud === 'near' ? 'info' : 'zone', text: s.text });
  }
}
