import { abilitiesForClass, type PlayerAbilityDef } from '@frontier/shared';
import { keyOfEntry } from '../logic/barKeys.ts';
import { outOfRange } from '../logic/slot.ts';
import type { Part, Ui } from '../ui.ts';

/** Knows whether I could break a cast right now, so bars and buttons can say which key does it. */
export interface InterruptWatch extends Part {
  /** Key label while my interrupt is off cooldown, else ''. */
  readonly key: string;
  readonly abil: string | null;
  /** The target is too far away for it. */
  readonly far: boolean;
}

export function createInterruptWatch(ui: Ui): InterruptWatch {
  const { state } = ui.g;
  let cls: string | null = null;
  let def: PlayerAbilityDef | undefined;
  let key = '', far = false;
  return {
    get key() { return key; },
    get abil() { return def?.id ?? null; },
    get far() { return far; },
    update(_dt, _now, srv) {
      if (state.classId !== cls) {
        cls = state.classId;
        def = state.classId ? abilitiesForClass(state.classId).find((a) => a.effects.some((e) => e.t === 'interrupt')) : undefined;
      }
      const me = state.me;
      const ready = !!def && !!me && me.state !== 'dead' && !!state.self?.known[def.id] && state.cooldownEnd(def.id) <= srv;
      far = ready && outOfRange(def!, me!, state.target, state.zoneDef);
      key = ready ? keyOfEntry(state.bar, def!.id, ui.key) : '';
    },
  };
}
