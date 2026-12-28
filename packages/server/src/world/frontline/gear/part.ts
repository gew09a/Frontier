import { settleCrafts } from '../../crafts/settle.ts';
import type { FrontPart } from '../settle.ts';
import { runArms } from './arms.ts';
import { runBenches, settleBenches } from './bench.ts';
import { runWear } from './wear.ts';

/** Gear on the Far Shore: what lies on the field, what wears out, where it is made again. One line in parts.ts. */
export const gearOfTheShore: FrontPart = { id: 'gear', settle(zone) { settleBenches(zone); settleCrafts(zone); }, run(zone) { runArms(zone); runWear(zone); runBenches(zone); } };
