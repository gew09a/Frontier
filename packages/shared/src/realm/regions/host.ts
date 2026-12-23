import type { GoalDraft } from '../draft.ts';

/** Goals about the Host's holds (war/defs.ts). Freed by whoever, and it also counts if it was free already. */
export const hold = (id: string, label: string): GoalDraft => ({ t: 'hold', id, label });
/** Set foot on its ground, whoever has it. */
export const enter = (id: string, label: string): GoalDraft => ({ t: 'enter', hold: id, label });
