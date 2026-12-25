const BAR_KEYS = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal'] as const;
type Upto12 = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;
type Upto24 = Upto12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 | 21 | 22 | 23 | 24;
interface ActionDef { label: string; hold: boolean; keys: readonly string[] }
type BarActions = Record<`slot${Upto24}` | `self${Upto12}`, ActionDef>;
const bar = (name: 'slot' | 'self', from: number, label: string, mod: string): BarActions =>
  Object.fromEntries(BAR_KEYS.map((k, i) => [`${name}${from + i + 1}`, { label: `${label} ${i + 1}`, hold: false, keys: [mod + k] }])) as unknown as BarActions;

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
  jump: { label: 'Jump, fly or swim up', hold: false, keys: ['Space'] },
  descend: { label: 'Dive, fly down', hold: true, keys: ['KeyX'] },
  ride: { label: 'Horse: on, and off again', hold: false, keys: ['KeyH'] },
  fly: { label: 'Mount up and fly (dev)', hold: false, keys: ['F9'] },
  // The arrows walk, like W A S D. With Shift they look around.
  turnLeft: { label: 'Turn camera left', hold: true, keys: ['Shift+ArrowLeft'] },
  turnRight: { label: 'Turn camera right', hold: true, keys: ['Shift+ArrowRight'] },
  cameraUp: { label: 'Camera up', hold: true, keys: ['Shift+ArrowUp'] },
  cameraDown: { label: 'Camera down', hold: true, keys: ['Shift+ArrowDown'] },
  // The twelve places of the first bar, then the second, then the first again but on oneself.
  ...bar('slot', 0, 'Bar 1, place', ''),
  ...bar('slot', 12, 'Bar 2, place', 'Shift+'),
  ...bar('self', 0, 'On yourself, place', 'Alt+'),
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
} as const satisfies Record<string, ActionDef>;

export type ActionId = keyof typeof ACTIONS;
export const ACTION_IDS = Object.keys(ACTIONS) as ActionId[];

const STORAGE_KEY = 'frontier.bindings.2';
/**
 * Before there were two bars, all actions were stored whether changed or not, and six places, draughts,
 * food and "on yourself" had the keys that belong to the bars now. Of that only what was really changed is taken over.
 */
const OLD_KEY = 'frontier.bindings';
const OLD_DEFAULTS: Readonly<Record<string, readonly string[]>> = Object.fromEntries([1, 2, 3, 4, 5, 6].flatMap((n) => [[`slot${n}`, [`Digit${n}`]], [`self${n}`, [`Shift+Digit${n}`]]]));
/** Where draughts and food lie on the usual bar. */
const OLD_NAMES: Readonly<Record<string, { now: string; keys: string }>> = { potion: { now: 'slot7', keys: 'Digit7' }, food: { now: 'slot8', keys: 'Digit8' } };
type Saved = Partial<Record<string, unknown>>;
const isKeys = (v: unknown): v is string[] => Array.isArray(v) && v.every((c) => typeof c === 'string');
function fromOld(old: Saved): Saved {
  const out: Saved = {};
  for (const [name, v] of Object.entries(old)) {
    if (!isKeys(v)) continue;
    const moved = OLD_NAMES[name], a = moved?.now ?? name, was = moved ? [moved.keys] : OLD_DEFAULTS[a] ?? (ACTIONS as Record<string, ActionDef>)[a]?.keys;
    if (was && v.join() !== was.join()) out[a] = v;
  }
  return out;
}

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
    const now = storage?.getItem(STORAGE_KEY), saved = now ? JSON.parse(now) as Saved : fromOld(JSON.parse(storage?.getItem(OLD_KEY) ?? '{}') as Saved);
    for (const a of ACTION_IDS) if (isKeys(saved[a])) keys[a] = [...(saved[a] as string[])];
    // A key somebody gave to one thing must not still belong to another by default.
    for (const a of ACTION_IDS) if (saved[a] === undefined) keys[a] = keys[a].filter((c) => !ACTION_IDS.some((b) => b !== a && isKeys(saved[b]) && (saved[b] as string[]).includes(c)));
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
