import { DUNGEONS, groundFor, type DungeonDef } from '@frontier/shared';
import { ABBEY } from '../../../../shared/src/dungeons/abbey/index.ts';
import { ABBEY_LOOK } from '../../render/env/dungeon/looks/abbey.ts';
import { planOf, type Plan } from '../../render/env/dungeon/world/ofGround.ts';

/** The ground of a dungeon that is still being laid, with nobody in it. */
export function abbey(o: { cell: number; mirror: number; key: number }): Plan {
  const def: DungeonDef = { ...DUNGEONS.drowned_abbey, rooms: A.ROOMS, floors: A.FLOORS, lands: A.LANDS, gates: A.GATES, pools: A.POOLS, deeps: A.DEEPS, checkpoints: A.CHECKPOINTS, props: [], packs: [], bosses: [], traps: [], rules: [], fixtures: [], marks: {}, turns: [], pans: [] };
  return planOf(def, groundFor(def), ABBEY_LOOK, { ...o, cell: o.cell === 1 ? ABBEY_LOOK.rock.cell : o.cell });
}
