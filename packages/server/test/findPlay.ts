import { FINDS, FIND_KINDS, choicesOf, isRead, standOf, type ClientMsg, type FindId, type ServerMsg } from '@frontier/shared';
import type { EnemyEntity, PlayerEntity } from '../src/sim/entities.ts';
import { die } from '../src/sim/combat/death.ts';
import type { Zone } from '../src/sim/zone.ts';

/** Somebody who goes to a find and does what there is to do, with the messages a client sends. Null: it worked. */
export interface Hands { zone: Zone; p: PlayerEntity; run(ms: number): void; go(x: number, z: number): void; say(m: ClientMsg): void; last<T extends ServerMsg['t']>(t: T): Extract<ServerMsg, { t: T }> | undefined }

export const slayAt = (h: Hands, e: EnemyEntity): void => { e.credit.add(h.p.id); e.hp = 0; die(h.zone, e, h.p.id); };
const clear = (h: Hands, x: number, z: number, r: number): void => { for (const e of [...h.zone.enemies.values()]) if (e.state !== 'dead' && Math.hypot(e.move.x - x, e.move.z - z) < r) slayAt(h, e); };
export function playFind(h: Hands, id: FindId, pick?: number): string | null {
  const f = FINDS[id], { zone, p } = h;
  if (!f) return `there is no find called ${id}`;
  const at = standOf(f), k = FIND_KINDS[f.kind], done = (): boolean => (p.finds[id] ?? 0) >= 2, side = f.kind === 'fishing' ? -1.8 : 1.8;
  // Nobody gets out of a fight by being somewhere else all at once: whoever is after him runs after him for a minute, and so long he reads nothing.
  for (const e of [...zone.enemies.values()]) if (e.state !== 'dead' && e.target === p.id) slayAt(h, e);
  h.go(at.x + Math.sin(f.yaw) * side, at.z + Math.cos(f.yaw) * side);
  for (let i = 0; i < 24 && ![...zone.npcs.values()].some((e) => e.find?.id === id) && f.kind !== 'beast'; i++) h.run(250);
  h.run(600);
  if ((p.finds[id] ?? 0) < 1) return `${id}: standing before it (${Math.hypot(p.move.x - f.x, p.move.z - f.z).toFixed(1)} m) is not finding it`;
  if (f.kind === 'beast') {
    const foe = [...zone.enemies.values()].filter((e) => e.def.id.includes(':f_') && Math.hypot(e.home.x - f.x, e.home.z - f.z) < 20)[0];
    if (!foe) return `${id}: nobody is at home`;
    slayAt(h, foe); h.run(100);
    return done() ? null : `${id}: beaten, and it does not count`;
  }
  const e = [...zone.npcs.values()].find((o) => o.find?.id === id);
  if (!e) return `${id}: there is nothing to press F on`;
  if (f.link && f.kind === 'cache') { const no = (p.finds[f.link] ?? 0) >= 2 ? null : playFind(h, f.link); if (no) return no; h.go(at.x + Math.sin(f.yaw) * side, at.z + Math.cos(f.yaw) * side); h.run(3000); }
  // Nobody reads with teeth in their leg: wait until it is over, and if somebody comes by all the same, ask again.
  let npc = e;
  for (let again = 0; again < 4; again++) {
    clear(h, f.x, f.z, again ? 60 : 24); h.run(200);
    for (let i = 0; i < 60 && p.self.combat; i++) { h.run(250); clear(h, f.x, f.z, 30); }
    p.hp = p.stats.maxHp;
    npc = [...zone.npcs.values()].find((o) => o.find?.id === id) ?? npc;
    h.say({ t: 'interact', id: npc.id }); h.run(k.ms + 400);
    if (choicesOf(f).length ? h.last('meet')?.id === id : done() || zone.finds!.fights.length > 0 || isRead(f)) break;
  }
  if (choicesOf(f).length) {
    const m = h.last('meet');
    if (m?.id !== id) return `${id}: nobody answered`;
    const settle = pick ?? m.open.find((i) => !choicesOf(f)[i]!.open) ?? (k.each ? m.open[0] : undefined);
    if (settle === undefined) return `${id}: nothing that settles it can be chosen: ${JSON.stringify(m.shut)}`;
    h.say({ t: 'find', npc: npc.id, pick: settle }); h.run(300);
    // Somebody came by just then and took offence: get rid of them, and say it again.
    for (let i = 0; i < 8 && !done() && !zone.finds!.fights.length && p.self.combat; i++) { clear(h, f.x, f.z, 45); h.run(3000); p.hp = p.stats.maxHp; h.say({ t: 'find', npc: npc.id, pick: settle }); h.run(300); }
  } else if (!isRead(f) && p.casting) return `${id}: still working on it`;
  for (let i = 0; i < 12 && zone.finds!.fights.length; i++) { for (const x of zone.finds!.fights) for (const foe of [...x.foes]) { const o = zone.enemies.get(foe); if (o && o.state !== 'dead') slayAt(h, o); } h.run(200); }
  return done() ? null : `${id}: done all there is to do, and it is not done`;
}
