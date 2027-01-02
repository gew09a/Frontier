import { bandKey, outpostNet, outpostOf, tellGone, tellPosts, outpostLook, viewKeyOf, wireBands, wireGathers, wireNet, wireOurs, wireOutposts, wireShut, frontOf, type OutpostId, type OutpostServerMsg, type WireOutpost } from '@frontier/shared/frontline';
import type { PlayerEntity } from '../../../sim/entities.ts';
import type { FrontWar } from '../war/state.ts';
import { fighting } from './bands.ts';
import { isBarred } from './defend.ts';
import { emptyWire, warOf, type Front } from './state.ts';

/** What the page hears of the front: the net and everything on it when somebody comes in, then what has changed; and every few seconds who is on the road. In between it lets them walk on by itself. */
const ROAD_MS = 3000;
/** When those who are to join it are there is only told again if it has moved by more than that. */
const LATE_MS = 8000;
const textOf = (f: FrontWar, w: WireOutpost): string => JSON.stringify({ ...w, due: w.due === undefined ? null : w.due === 0 ? 0 : Math.round((f.war.now + w.due) / LATE_MS) });

/** Once a second, after the rules: what is known of all of them now. */
export function look(f: FrontWar, o: Front): void { const q = frontOf(f.plan, f.war); if (!q) return; const list = wireOutposts(q, o.raise), net = outpostNet(f.plan); for (const w of list) { const c = w.lvl >= 16 ? o.camps.get(w.id) : undefined; if (c && isBarred(f, c)) w.shut = true; } o.wires = new Map(list.map((w) => [w.id, w])); tellPosts(f.plan, list.flatMap((w) => { const d = outpostOf(net, w.id); return d ? [{ d, w }] : []; })); tellGone(warOf(f).gone ?? []); }
export function tellFront(f: FrontWar, o: Front): void {
  const list: WireOutpost[] = [];
  for (const [id, w] of o.wires) { const text = textOf(f, w); if (o.told.get(id) !== text) { o.told.set(id, text); list.push(w); } }
  for (const id of o.told.keys()) if (!o.wires.has(id)) { o.told.delete(id); list.push(emptyWire(id)); }
  const road = f.zone.now >= o.bandsAt || warOf(f).bands.some((b) => !o.toldBands.has(bandKey(b))) ? roadOf(f, o) : null; if (road) o.bandsAt = f.zone.now + ROAD_MS;
  const shut = shutOf(f), text = JSON.stringify(shut.map((q) => [q.id, q.left])), other = text !== o.toldShut; o.toldShut = text;
  const meets = wireGathers(warOf(f), f.war.now), meet = JSON.stringify(meets.map((q) => [q.at, q.aim, q.men, warOf(f).pushes?.find((p) => p.party?.at === q.at)?.party?.until])), met = meet !== o.toldGathers; o.toldGathers = meet; const gone = warOf(f).gone ?? [], fewer = gone.length !== o.toldGone; o.toldGone = gone.length;
  if (list.length || road || other || met || fewer) f.tell({ t: 'outposts', full: false, list, ...(fewer ? { gone } : {}), ...(road ? { bands: road } : {}), ...(other ? { shut } : {}), ...(met ? { gathers: meets } : {}) } satisfies OutpostServerMsg);
}
const shutOf = (f: FrontWar): NonNullable<OutpostServerMsg['shut']> => { const q = frontOf(f.plan, f.war); return q ? wireShut(q) : []; };
function roadOf(f: FrontWar, o: Front): NonNullable<OutpostServerMsg['bands']> | null {
  const list = wireBands(frontOf(f.plan, f.war)!, o.toldBands, (b) => { const c = o.columns.get(b.id); return c !== undefined && fighting(f, c); }); const text = JSON.stringify(list); { const told = new Set(list.map((b) => b.id)); o.toldBands = new Set(warOf(f).bands.filter((b) => told.has(b.id)).map(bandKey)); } if (text === o.toldRoad) return null; o.toldRoad = text; return list;
}
export function tellNewcomer(f: FrontWar, o: Front, p: PlayerEntity): void {
  const q = frontOf(f.plan, f.war); if (!q) return; if (!o.wires.size) look(f, o);
  p.outbox.push({ t: 'outposts', full: true, net: wireNet(f.plan), list: [...o.wires.values()], bands: wireBands(q, new Set(), () => false), shut: shutOf(f), gathers: wireGathers(warOf(f), f.war.now), gone: warOf(f).gone ?? [], line: wireOurs(warOf(f)) } satisfies OutpostServerMsg);
}
/** For whoever looks on from outside (tests, /front list). */
export const looks = (o: Front, id: OutpostId): string => viewKeyOf(outpostLook(o.wires.get(id) ?? emptyWire(id)));
