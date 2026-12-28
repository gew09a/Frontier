import { describe, expect, it } from 'vitest';
import { DUNGEONS } from '@frontier/shared';
import type { EnemyEntity } from '../src/sim/entities.ts';
import { house, type House } from './abbeyHouse.ts';

/** The great door and those who go through it, and the choir in the aisles while she fights. */
const DOOR = DUNGEONS.drowned_abbey.gates.find((g) => g.id === 'great_door')!;
const of = (h: House, pack: string): EnemyEntity[] => [...h.l.packs.get(pack)!.alive].map((id) => h.l.zone.enemies.get(id)!).filter((e) => e && e.state !== 'dead');
const until = (h: House, what: () => boolean, ms = 100_000): void => { for (let t = 0; t < ms && !what(); t += 50) h.run(50); expect(what()).toBe(true); };
const phase = (h: House): string | undefined => h.l.phases.get('bell');
const kill = (h: House, pack: string): void => { for (const e of of(h, pack)) h.strike(h.p, e, 1e6); h.run(200); };

describe('the great door', () => {
  it('does not fall shut between people and what they fight', () => {
    const h = house(2), { l, p } = h; p.god = h.all[1]!.god = true; until(h, () => phase(h) === 'go');
    const e = of(h, 'at_the_door')[0]!; h.put(p, e.move.x - 1.5, e.move.z); h.strike(p, e, 1); h.run(200); expect(e.state).toBe('combat');
    until(h, () => phase(h) === 'toll'); h.run(4000); expect(l.open.has('great_door'), 'they are still at it').toBe(true);
  }, 60_000);
  it('falls shut behind them otherwise, and stands open when nobody is left who goes through', () => {
    const h = house(1), { l, p } = h; p.god = true; until(h, () => phase(h) === 'go'); h.run(300); expect(l.open.has('great_door')).toBe(true); until(h, () => phase(h) === 'toll'); h.run(300); expect(l.open.has('great_door')).toBe(false);
    kill(h, 'at_the_door'); expect(l.done.has('pack:at_the_door:down')).toBe(true); until(h, () => phase(h) === 'go'); until(h, () => phase(h) === 'toll'); h.run(3000); expect(l.open.has('great_door')).toBe(true);
  }, 60_000);
  it('keeps out what is done on its other side, as long as it is shut', () => {
    const { l } = house(1), y = l.zone.collision.height(DOOR.x, DOOR.z), through = (dz = 0, h = 0): boolean => l.parted(DOOR.x - 2, DOOR.z, DOOR.x + 2, DOOR.z + dz, y + h);
    l.setGate('great_door', false); expect(through()).toBe(true); expect(through(0, 30), 'high above it').toBe(false); expect(through(40), 'past it').toBe(false); expect(l.parted(DOOR.x - 4, DOOR.z, DOOR.x - 1, DOOR.z, y), 'all on this side').toBe(false);
    l.setGate('great_door', true); expect(through()).toBe(false);
  }, 60_000);
});

describe('the choir', () => {
  it('sings on in the aisles while she fights, unless somebody strikes it', () => {
    const h = house(1), { l, p } = h; p.god = true; h.strike(p, h.boss('precentor'), 1); h.run(500); expect(l.bosses.get('precentor')!.state).toBe('fight');
    const e = of(h, 'aisle_south')[0]!; h.put(p, e.move.x + 2, e.move.z + 1.2); h.run(3000); expect(e.threat.entries.size, 'he looks at his book').toBe(0);
    h.strike(p, e, 1); h.run(300); expect(e.state).toBe('combat');
  }, 60_000);
});
