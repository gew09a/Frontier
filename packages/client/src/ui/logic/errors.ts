import { AT_HOME } from '@frontier/shared';
import type { CastFailReason } from '@frontier/shared';
import type { SlotLesson } from './lessons.ts';

/** What to tell the player when a key press did nothing. null = the button's own shake says enough. */
export function failText(reason: CastFailReason, abilityName: string, resource: string, levelReq: number, lesson: SlotLesson = null): string | null {
  switch (reason) {
    case 'gcd': case 'casting': return null;
    case 'cooldown': return `${abilityName} is not ready`;
    case 'range': return 'Out of range';
    case 'los': return 'Something is in the way';
    case 'resource': return `Not enough ${resource}`;
    case 'noTarget': return 'No target';
    case 'badTarget': return 'You cannot use that on this target';
    case 'dead': return 'You are dead';
    case 'stunned': return 'You are stunned';
    case 'mounted': return 'Not from up here';
    case 'moving': return 'Stand still to cast';
    case 'level': return `${abilityName} unlocks at level ${levelReq}`;
    case 'untrained': return !AT_HOME ? (lesson?.t === 'later' ? `${abilityName} comes with rank ${lesson.level}` : `Not with this weapon in your hands`) : lesson?.t === 'later' ? `Your trainer teaches ${abilityName} from level ${lesson.level}` : `Your trainer can teach you ${abilityName}`;
    case 'noPet': return 'You are alone. Call the hound first';
    case 'changed': return null;
    case 'unknown': return `${abilityName} failed`;
  }
}

/** The same complaint again within this time only nudges the line; it is not printed anew. */
export const REPEAT_MS = 900;

export interface ErrorLine { text: string; at: number }
/** Returns 'show' for a new line, 'nudge' for a repeat, 'drop' when mashing. */
export function gate(last: ErrorLine, text: string, now: number): 'show' | 'nudge' | 'drop' {
  if (text !== last.text || now - last.at > 2400) { last.text = text; last.at = now; return 'show'; }
  if (now - last.at > REPEAT_MS) { last.at = now; return 'nudge'; }
  return 'drop';
}
