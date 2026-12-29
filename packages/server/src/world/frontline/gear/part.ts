import { settleCrafts } from '../../crafts/settle.ts';
import type { FrontPart } from '../settle.ts';
import { TICK_MS } from '@frontier/shared';
import { runArms } from './arms.ts';
import { toldOfLearning } from './before.ts';
import { runBenches, settleBenches } from './bench.ts';
import { runChorus } from './chorus.ts';
import { gearOfToday } from './kit.ts';
import { runMarks } from './marks.ts';
import { runDoing } from './doing.ts';
import './worked.ts';
import { runWear } from './wear.ts';
import { runWild, settleWild } from './wild.ts';

/** Gear on the Far Shore: what lies on the field, what wears out, where it is made again. One line in parts.ts. */
export const gearOfTheShore: FrontPart = { id: 'gear', settle(zone) { settleBenches(zone); settleCrafts(zone); settleWild(zone); }, arrived(zone, p) { gearOfToday(p); toldOfLearning(zone, p); }, run(zone) { runArms(zone); runWear(zone); runBenches(zone); runChorus(zone, TICK_MS); runWild(zone); runMarks(zone); runDoing(zone); } };
