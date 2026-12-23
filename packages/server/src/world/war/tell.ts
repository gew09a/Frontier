import { HOLD_RULES, type WireHold, type WireMarch } from '@frontier/shared';
import type { PlayerEntity } from '../../sim/entities.ts';
import type { Hold, War } from './types.ts';
import { captainDown, clockOf } from './war.ts';

/** What clients are told: which holds are not as they were on the first day, and which war parties are on their way. */
const asEver = (h: Hold): boolean => h.s.owner === 'host' && h.s.since === 0 && h.s.held === 0 && h.s.strength === HOLD_RULES[h.def.kind].start;
export function wireHold(w: War, h: Hold): WireHold {
  const held = Math.round(h.s.held * 20) / 20;
  return { id: h.def.id, owner: h.s.owner, strength: h.s.strength, ...(held > 0 ? { held } : {}), ...(captainDown(w, h) ? { down: true } : {}), ...(h.s.since > 0 ? { ago: Math.max(0, Math.round(clockOf(w) - h.s.since)) } : {}) };
}
const without = (h: WireHold): string => JSON.stringify({ ...h, ago: undefined });
export function tellWar(w: War, to: PlayerEntity | null = null): void {
  if (to) {
    to.outbox.push({ t: 'war', full: true, holds: [...w.holds.values()].filter((h) => !asEver(h)).map((h) => wireHold(w, h)) }, { t: 'marches', list: wireMarches(w) });
    return;
  }
  const news: WireHold[] = [];
  for (const h of w.holds.values()) { const wire = wireHold(w, h), text = without(wire); if (text === h.told) continue; const first = h.told === ''; h.told = text; if (!first || !asEver(h)) news.push(wire); }
  if (news.length) for (const p of w.zone.players.values()) p.outbox.push({ t: 'war', full: false, holds: news });
}
const ten = (v: number): number => Math.round(v / 10) * 10;
/** m/s of a party that nobody holds up. */
const PARTY_PACE = 2.4;
export const wireMarches = (w: War): WireMarch[] => w.columns.flatMap((c) => (c.party ? [{ id: c.id, from: c.from, to: c.to, x: ten(c.x), z: ten(c.z), men: c.men.length, eta: ten(Math.max(0, c.way.length - c.s) / PARTY_PACE) }] : []));
export function tellMarches(w: War): void {
  const list = wireMarches(w), text = JSON.stringify(list);
  if (text === w.toldMarches) return;
  w.toldMarches = text;
  for (const p of w.zone.players.values()) p.outbox.push({ t: 'marches', list });
}
