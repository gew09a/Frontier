import type { NodeWar } from '../state.ts';
import { DEEP } from './tuning.ts';

/**
 * What a raid behind the lines may cost a place: hours, never the war (the owner, 30 December: the first zone shall take days or weeks). Men who go out after us are
 * missing at home, and whoever falls out there stays missing for some hours, until others have come for him from deeper in their country. Of no place more than a
 * share may be missing for it at once, however many groups raid and for however long: then it sends nobody, and has to be taken like any other. Pure.
 */
type Counted = Pick<NodeWar, 'hunts'>;
/** Of its men so many are out or not replaced yet. They count as its own for everything the war does about places that are short of men, or it would send columns for them and have them twice. */
export const owedTo = (n: Counted): number => (n.hunts ? n.hunts.away + n.hunts.fallen : 0);
/** So many it would let go now. */
export const letsGo = (n: Counted, whole: number, there: number): number => { const { share, stays } = DEEP.men; return Math.max(0, Math.floor(Math.min(whole * share - owedTo(n), there - whole * stays) + 1e-6)); };
export function goOut(n: NodeWar, men: number): void { n.hunts = { away: (n.hunts?.away ?? 0) + men, fallen: n.hunts?.fallen ?? 0 }; }
/** So many are back, and so many are not. */
export function comeHome(n: NodeWar, men: number, fell: number): void { if (!n.hunts) return; n.hunts = { away: Math.max(0, n.hunts.away - men - fell), fallen: n.hunts.fallen + fell }; tidy(n); }
/** Time passes: so many who take the place of the fallen come in. All of a full share in `mendsMs`, so nobody waits longer for them than that. */
export function replaced(n: NodeWar, whole: number, dt: number): number { if (!n.hunts || n.hunts.fallen <= 0) return 0; const men = Math.min(n.hunts.fallen, (whole * DEEP.men.share * dt) / DEEP.men.mendsMs); n.hunts.fallen -= men; tidy(n); return men; }
const tidy = (n: NodeWar): void => { if (n.hunts && n.hunts.away < 1e-6 && n.hunts.fallen < 1e-6) delete n.hunts; };
