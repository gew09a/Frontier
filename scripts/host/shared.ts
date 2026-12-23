import * as all from '@frontier/shared';
import type { HoldPlace } from '@frontier/shared';
export * from '@frontier/shared';
/** Stream war's list, once it is there. */
export const HOLDS_OR_NONE: readonly HoldPlace[] = ((all as Record<string, unknown>).HOLDS as readonly HoldPlace[] | undefined) ?? [];
