import { FRONT_PLAN, hallById, isNode, picketOf, wildOf } from '@frontier/shared/frontline';
import { onActivity } from '../../realm/activity.ts';
import { ON_HALL } from '../halls/state.ts';
import { ON_TROUBLE } from '../incidents/state.ts';
import { ON_DEED } from '../war/run.ts';
import { workedFor } from './shares.ts';

/** Whatever counts as having done something for a place, so that it puts something by for him (shares.ts): a deed of the war there, a quest of its people, trouble ended or a hall cleared beside it. */
ON_DEED.push((_zone, p, _deed, at) => { const node = at && (picketOf(FRONT_PLAN, at)?.near ?? (isNode(FRONT_PLAN, at) ? at : null)); if (node) workedFor(p, node); });
onActivity(({ player, tale }) => { if (tale.front) workedFor(player, tale.front.node); });
ON_TROUBLE.push((_zone, p, _kind, _stage, place) => { const near = wildOf(FRONT_PLAN, place)?.near; if (near) workedFor(p, near); });
ON_HALL.push((_zone, p, hall) => { const near = hallById(hall)?.near; if (near) workedFor(p, near); });
