import type { NodeId } from '../types.ts';
import type { FrontNow } from './view.ts';

/** Work that is posted: whether there is a reason for it at this node just now. Filled by kind (see the second half of this file). */
export const WORK_FOR: Record<string, (node: NodeId, v: FrontNow) => boolean> = {};
