import { PULL_MELEE, PULL_RANGED } from '@frontier/shared';

export type ThreatTone = 'none' | 'calm' | 'warn' | 'danger' | 'good';

export interface ThreatInput {
  /** SelfState.threat: my threat relative to whoever holds the enemy, 0..130. */
  pct: number;
  /** The enemy is attacking somebody. */
  engaged: boolean;
  onMe: boolean;
  tank: boolean;
  /** I stand in its melee reach, where pulling takes less. */
  melee: boolean;
  /** Another player is around who could be holding it. Alone, "it attacks me" is not news. */
  contested: boolean;
}

export interface ThreatView { tone: ThreatTone; label: string; /** 0..1 of the way to pulling. */ fill: number }

/** Start warning this far along: about one more big hit away. */
const WARN_AT = 0.78;

/**
 * The same number means opposite things to a tank and to everyone else. A tank wants it full and is
 * alarmed when it is not; the others want it low and are alarmed when it fills up.
 */
export function threatView(i: ThreatInput, out: ThreatView): ThreatView {
  const pullAt = (i.melee ? PULL_MELEE : PULL_RANGED) * 100;
  const fill = i.onMe ? 1 : Math.max(0, Math.min(1, i.pct / pullAt));
  out.fill = fill;
  if (!i.engaged) { out.tone = 'none'; out.label = ''; out.fill = 0; return out; }
  if (i.tank) {
    if (i.onMe) { out.tone = 'good'; out.label = i.contested ? 'You hold it' : 'On you'; }
    else { out.tone = 'danger'; out.label = 'Lost it: taunt'; }
    return out;
  }
  if (i.onMe) {
    if (i.contested) { out.tone = 'danger'; out.label = 'You have aggro'; }
    else { out.tone = 'calm'; out.label = 'On you'; }
    return out;
  }
  if (fill >= WARN_AT) { out.tone = 'warn'; out.label = 'About to pull'; }
  else { out.tone = 'calm'; out.label = 'Threat'; }
  return out;
}

/** Nameplate cue for one enemy. */
export type AggroCue = 'idle' | 'mine' | 'mineGood' | 'loose' | 'other';
export function aggroCue(engaged: boolean, onMe: boolean, tank: boolean): AggroCue {
  if (!engaged) return 'idle';
  if (onMe) return tank ? 'mineGood' : 'mine';
  return tank ? 'loose' : 'other';
}
