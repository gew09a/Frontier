import { CONTINENT, planOf } from '@frontier/shared';
import { expect, it } from 'vitest';
import { createArena } from '../../../tests/bots/arena.ts';
import { teleportPlayer } from '../src/sim/teleport.ts';
import { runningPieces } from '../src/world/vale/pieces.ts';
import { installRealLand } from '../src/world/land.ts';
import { REALM_PIECES } from '../src/world/realm/pieces/index.ts';

installRealLand();
it('the pause between two events is each player\'s own: what one has just been through keeps nothing from the other', () => {
  const a = createArena(CONTINENT, 7, { start: 'continent' }), one = a.join('warrior'), two = a.join('mage'), [acre, chair] = ['acre', 'chair'].map((n) => REALM_PIECES.find((p) => p.id === `piece:${n}`)!), { x, z } = planOf('hollowdown')!.places.get('hollowdown:milestone')!.hub!.square, on = (): string[] => runningPieces(a.zone).map((r) => r.piece.id);
  for (const s of [one, two]) { s.p.god = true; s.p.level = 14; teleportPlayer(a.zone, s.p, x + 900, z); }
  teleportPlayer(a.zone, one.p, acre!.at.x, acre!.at.z); a.run(3000); expect(on()).toEqual(['piece:acre']);
  a.run(130_000, () => runningPieces(a.zone).length === 0); expect(on()).toEqual([]);
  // The other one comes by somewhere else while the first is still to be left alone.
  teleportPlayer(a.zone, two.p, chair!.at.x, chair!.at.z); a.run(3000); expect(on()).toEqual(['piece:chair']);
  a.run(130_000, () => runningPieces(a.zone).length === 0);
  // And he himself has his ninety seconds, also when he comes to one he has not met.
  teleportPlayer(a.zone, two.p, acre!.at.x, acre!.at.z); a.run(3000); expect(on()).toEqual([]);
  a.run(95_000, () => runningPieces(a.zone).length > 0); expect(on()).toEqual(['piece:acre']);
}, 240_000);
