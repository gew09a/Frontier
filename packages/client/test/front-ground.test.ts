import { describe, expect, it } from 'vitest';
import { FRONT_PLAN, isLaid, layAhead, newWar, nodeOf, placeOf, wireNode, type NodeId } from '@frontier/shared/frontline';
import { frontGround } from '../src/game/frontGround.ts';

describe('places of theirs as ground to walk about in', () => {
  it('lays the next one out piece by piece while somebody plays, and the picture gets it when it is done', () => {
    const war = newWar(FRONT_PLAN, 0, 1), town = FRONT_PLAN.nodes.find((n) => placeOf(n) === 'town')!, told: NodeId[] = []; frontGround.set(FRONT_PLAN.nodes.map((n) => wireNode(FRONT_PLAN, war, n.id)));
    // Behind a loading screen nobody has to wait for anything.
    expect(frontGround.wait(town.id)).toBe(false);
    const stop = frontGround.watch((id) => { told.push(id); }); told.length = 0; for (const n of FRONT_PLAN.nodes) if (n !== town) while (!layAhead(n));
    const at = { x: town.x + town.r + 300, z: town.z }; frontGround.work(at.x, at.z); expect(isLaid(town)).toBe(false); expect(frontGround.wait(town.id)).toBe(true);
    let pictures = 1; while (!isLaid(town) && pictures < 500) { frontGround.work(at.x, at.z); pictures++; } expect(pictures).toBeGreaterThan(5); expect(pictures).toBeLessThan(200); expect(told).toEqual([town.id]); expect(frontGround.wait(town.id)).toBe(false); stop();
    expect(nodeOf(FRONT_PLAN, town.id)).toBe(town);
  }, 60_000);
});
