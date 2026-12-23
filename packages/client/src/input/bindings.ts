/**
 * Action map. Game code only ever sees action names; which key produces them is data the player
 * can change. A chord is a KeyboardEvent.code, optionally prefixed with modifiers ("Shift+Tab").
 */
export const ACTIONS = {
  forward: { label: 'Move forward', hold: true, keys: ['KeyW', 'ArrowUp'] },
  back: { label: 'Move back', hold: true, keys: ['KeyS', 'ArrowDown'] },
  strafeLeft: { label: 'Strafe left', hold: true, keys: ['KeyA', 'ArrowLeft', 'KeyQ'] },
  strafeRight: { label: 'Strafe right', hold: true, keys: ['KeyD', 'ArrowRight', 'KeyE'] },
  /** In the air it climbs for as long as it is held. */
  jump: { label: 'Jump, fly up', hold: false, keys: ['Space'] },
  descend: { label: 'Fly down', hold: true, keys: ['KeyX'] },
  fly: { label: 'Mount up and fly (dev)', hold: false, keys: ['F4'] },
  // The arrows walk, like W A S D. With Shift they look around.
  turnLeft: { label: 'Turn camera left', hold: true, keys: ['Shift+ArrowLeft'] },
  turnRight: { label: 'Turn camera right', hold: true, keys: ['Shift+ArrowRight'] },
  cameraUp: { label: 'Camera up', hold: true, keys: ['Shift+ArrowUp'] },
  cameraDown: { label: 'Camera down', hold: true, keys: ['Shift+ArrowDown'] },
  slot1: { label: 'Ability 1', hold: false, keys: ['Digit1'] },
  slot2: { label: 'Ability 2', hold: false, keys: ['Digit2'] },
  slot3: { label: 'Ability 3', hold: false, keys: ['Digit3'] },
  slot4: { label: 'Ability 4', hold: false, keys: ['Digit4'] },
  slot5: { label: 'Ability 5', hold: false, keys: ['Digit5'] },
  slot6: { label: 'Ability 6', hold: false, keys: ['Digit6'] },
  potion: { label: 'Healing draught', hold: false, keys: ['Digit7'] },
  food: { label: 'Eat', hold: false, keys: ['Digit8'] },
  self1: { label: 'Ability 1 on yourself', hold: false, keys: ['Shift+Digit1'] },
  self2: { label: 'Ability 2 on yourself', hold: false, keys: ['Shift+Digit2'] },
  self3: { label: 'Ability 3 on yourself', hold: false, keys: ['Shift+Digit3'] },
  self4: { label: 'Ability 4 on yourself', hold: false, keys: ['Shift+Digit4'] },
  self5: { label: 'Ability 5 on yourself', hold: false, keys: ['Shift+Digit5'] },
  self6: { label: 'Ability 6 on yourself', hold: false, keys: ['Shift+Digit6'] },
  toggleAuto: { label: 'Auto-attack', hold: false, keys: ['KeyT'] },
  interact: { label: 'Interact / loot', hold: false, keys: ['KeyF'] },
  targetNext: { label: 'Next enemy', hold: false, keys: ['Tab'] },
  targetPrev: { label: 'Previous enemy', hold: false, keys: ['Shift+Tab'] },
  targetSelf: { label: 'Target yourself', hold: false, keys: ['F1'] },
  party2: { label: 'Target party member 2', hold: false, keys: ['F2'] },
  party3: { label: 'Target party member 3', hold: false, keys: ['F3'] },
  party4: { label: 'Target party member 4', hold: false, keys: ['F4'] },
  party5: { label: 'Target party member 5', hold: false, keys: ['F5'] },
  cancel: { label: 'Stop cast / clear target', hold: false, keys: ['Escape'] },
  debugOverlay: { label: 'Debug overlay', hold: false, keys: ['F8'] },
} as const satisfies Record<string, { label: string; hold: boolean; keys: readonly string[] }>;

export type ActionId = keyof typeof ACTIONS;
export const ACTION_IDS = Object.keys(ACTIONS) as ActionId[];

const STORAGE_KEY = 'frontier.bindings';

export interface Bindings {
  keysFor(action: ActionId): readonly string[];
  /** Action for a key press. An exact chord wins; otherwise the bare key, so Shift never breaks movement. */
  lookup(code: string, shift: boolean, ctrl: boolean, alt: boolean): ActionId | null;
  /** Give `chord` to `action`, taking it away from whoever had it. Returns the previous owner. */
  rebind(action: ActionId, chord: string, index?: number): ActionId | null;
  reset(): void;
}

/** The player's own keys. Where the browser blocks site storage, already asking for it throws: then the standard keys. */
export function storedBindings(): Bindings {
  try { return createBindings(window.localStorage); } catch { return createBindings(null); }
}

export function createBindings(storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null): Bindings {
  let keys = {} as Record<ActionId, string[]>;
  let byChord = new Map<string, ActionId>();

  const index = () => {
    byChord = new Map();
    for (const a of ACTION_IDS) for (const c of keys[a]) byChord.set(c, a);
  };
  const defaults = () => { for (const a of ACTION_IDS) keys[a] = [...ACTIONS[a].keys]; };

  defaults();
  try {
    const saved = JSON.parse(storage?.getItem(STORAGE_KEY) ?? '{}') as Partial<Record<ActionId, unknown>>;
    for (const a of ACTION_IDS) {
      const v = saved[a];
      if (Array.isArray(v) && v.every((c) => typeof c === 'string')) keys[a] = v as string[];
    }
  } catch { /* unreadable settings: keep the defaults */ }
  index();

  const save = () => { try { storage?.setItem(STORAGE_KEY, JSON.stringify(keys)); } catch { /* storage unavailable */ } };

  return {
    keysFor: (a) => keys[a],
    lookup(code, shift, ctrl, alt) {
      if (shift || ctrl || alt) {
        const chord = `${ctrl ? 'Ctrl+' : ''}${alt ? 'Alt+' : ''}${shift ? 'Shift+' : ''}${code}`;
        const exact = byChord.get(chord);
        if (exact) return exact;
        // Ctrl and Alt belong to the browser and the OS unless explicitly bound.
        if (ctrl || alt) return null;
      }
      return byChord.get(code) ?? null;
    },
    rebind(action, chord, slot = 0) {
      const owner = byChord.get(chord) ?? null;
      if (owner) keys[owner] = keys[owner].filter((c) => c !== chord);
      keys[action][slot] = chord;
      keys[action] = keys[action].filter(Boolean);
      index();
      save();
      return owner === action ? null : owner;
    },
    reset() {
      defaults();
      index();
      try { storage?.removeItem(STORAGE_KEY); } catch { /* storage unavailable */ }
    },
  };
}
