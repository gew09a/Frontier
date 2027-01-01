import { NEAR_ON } from '@frontier/shared';
import { marvels } from '../../env/continent/marvels.ts';
import { southStage } from './south.ts';

/** The large things of the two capes beside the coast, put up once; they come with the ground of their zone and go with it. */
export function showCapes(): void { if (!NEAR_ON) return; marvels.add(southStage()); }
