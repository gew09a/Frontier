import { INVENTORY_SIZE, WORLD_ABILITIES, type AbilityDef, type FixtureDef } from '@frontier/shared';
import { applyAura } from '../../sim/combat/auras.ts';
import { sendInventory } from '../../sim/combat/loot.ts';
import { startWork } from '../../sim/combat/playerCasts.ts';
import { snapshotAttacker } from '../../sim/combat/rules.ts';
import { createNpc, type NpcEntity, type PlayerEntity } from '../../sim/entities.ts';
import { addEntity, emitAt, setOut } from '../../sim/zone.ts';
import { intern } from '../interact.ts';
import { whoIs } from '../party/parties.ts';
import { changePurse } from '../purse.ts';
import type { DungeonLife } from './life.ts';
import { isInside } from './bosses.ts';
import { chestOf } from './loot.ts';
import { happen, tellAll } from './script.ts';
import { shareOfChest } from './share.ts';

/** Levers, wheels, chests, pages and ways out. */

const RADIUS: Readonly<Partial<Record<FixtureDef['kind'], number>>> = { chest: 0.7, wheel: 0.9, exit: 1.2, bell: 0.4 };
/** Most a chest can hold. */
const CHEST_ROOM = 4;

export function placeFixtures(life: DungeonLife): void { for (const f of life.def.fixtures) if (!f.waits) placeFixture(life, f); }
export function placeFixture(life: DungeonLife, f: FixtureDef): void {
  if (life.fixtures.has(f.id)) return;
  const e = createNpc(life.zone.nextId(), 'fixture', f.name, null, f.x, f.z, f.yaw, life.zone.collision, { fixture: f });
  e.radius = RADIUS[f.kind] ?? 0.5;
  addEntity(life.zone, e);
  life.fixtures.set(f.id, e);
}

const refuse = (p: PlayerEntity, text: string): void => { p.outbox.push({ t: 'notice', text, kind: 'error' }); };
const abilities = new Map<string, AbilityDef>();
const abilityOf = (f: FixtureDef): AbilityDef => { let a = abilities.get(f.id); if (!a) abilities.set(f.id, a = { ...WORLD_ABILITIES.use_fixture, name: f.verb, castMs: f.ms }); return a; };
const spent = (life: DungeonLife, p: PlayerEntity, f: FixtureDef): boolean => (f.rest !== undefined && (life.rests.get(f.id) ?? 0) > life.zone.now) || (!f.again && (f.kind === 'chest' ? life.emptied.get(whoIs(p))?.has(f.id) === true : life.used.has(f.id)));
const ready = (life: DungeonLife, f: FixtureDef): boolean => !f.needs || f.needs.split('+').every((e) => life.done.has(e));

export function useFixture(life: DungeonLife, p: PlayerEntity, e: NpcEntity, at: number): void {
  const f = e.fixture;
  if (!f || spent(life, p, f)) return;
  if (!ready(life, f)) return refuse(p, f.else ?? 'Nothing happens.');
  if (f.kind === 'exit' && p.self.combat) return refuse(p, 'Not with that on your heels.');
  if (f.kind === 'chest' && shareOfChest(life, f, p) === null) return refuse(p, 'This belongs to those who fought for it.');
  if (f.kind === 'chest' && INVENTORY_SIZE - p.inv.bag.length < CHEST_ROOM) return refuse(p, `Make room in your bag first: ${CHEST_ROOM} places.`);
  if (f.ms === 0) { act(life, p, f); return; }
  if (p.casting || p.mods.stunned) return;
  // The client has drawn its bar already and needs a clear no.
  if (p.control.moving) { emitAt(life.zone, { e: 'castStop', src: p.id, abil: 'use_fixture', reason: 'moved' }, p.move.x, p.move.z, p.id); return; }
  startWork(life.zone, p, abilityOf(f), e.id, at);
}

/** The bar is full. False: somebody else was faster. */
export function finishFixture(life: DungeonLife, p: PlayerEntity, e: NpcEntity): boolean {
  const f = e.fixture;
  if (!f || spent(life, p, f) || !ready(life, f)) return false;
  act(life, p, f);
  return true;
}

function act(life: DungeonLife, p: PlayerEntity, f: FixtureDef): void {
  const { zone } = life;
  if (f.kind === 'exit') { setOut(zone, { player: p, to: life.def.id, at: null }); return; }
  if (f.kind === 'chest') {
    const me = whoIs(p), mine = life.emptied.get(me) ?? new Set<string>(), found = chestOf(life, f, p);
    if (!found) return;
    const { items, coins, goods } = found;
    life.emptied.set(me, mine.add(f.id));
    p.inv = changePurse({ ...p.inv, bag: [...p.inv.bag, ...items] }, coins, goods);
    emitAt(zone, { e: 'loot', items, coins, ...(Object.keys(goods).length > 0 ? { goods } : {}), from: 'corpse' }, p.move.x, p.move.z, p.id);
    sendInventory(p);
  } else if (!f.again) {
    life.used.add(f.id);
    if (life.zone.players.size > 1) tellAll(life, `${p.name}: ${f.name}.`);
  }
  if (f.aura) applyAura(zone, p, f.aura, snapshotAttacker(p), zone.now);
  if (f.rest !== undefined) life.rests.set(f.id, zone.now + f.rest);
  life.version++;
  // In the middle of somebody's fight it is a part of that.
  happen(life, `use:${f.id}`, [...life.bosses.values()].find((r) => r.state === 'fight' && isInside(r, life, p)) ?? null, f.again);
}

export function metaOfFixture(life: DungeonLife, p: PlayerEntity, e: NpcEntity): Record<string, string | number | boolean | null> {
  const f = e.fixture!;
  return spent(life, p, f) ? intern(null, 0, null, { fixture: f.id }) : intern('fixture', f.ms, null, { prompt: f.verb, fixture: f.id });
}
