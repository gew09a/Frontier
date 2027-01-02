import { AT_HOME } from '@frontier/shared';

const BAR_KEYS = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal'] as const;
type Upto12 = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;
type Upto24 = Upto12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 | 21 | 22 | 23 | 24;
interface ActionDef { label: string; hold: boolean; keys: readonly string[]; /** Held it does one thing, and with the press itself another. */ press?: true }
type BarActions = Record<`slot${Upto24}` | `self${Upto24}`, ActionDef>;
const bar = (name: 'slot' | 'self', from: number, label: string, mod: string): BarActions =>
  Object.fromEntries(BAR_KEYS.map((k, i) => [`${name}${from + i + 1}`, { label: `${label} ${i + 1}`, hold: false, keys: [mod + k] }])) as unknown as BarActions;

/**
 * Action map. Game code only ever sees action names; which key produces them is data the player
 * can change. A chord is a KeyboardEvent.code, optionally prefixed with modifiers ("Shift+Tab").
 * The mouse has codes of its own: WheelUp, WheelDown, Mouse3 (the wheel pressed), Mouse4 and Mouse5.
 */
export const ACTIONS = {
  forward: { label: 'Move forward', hold: true, keys: ['KeyW', 'ArrowUp'] },
  back: { label: 'Move back', hold: true, keys: ['KeyS', 'ArrowDown'] },
  strafeLeft: { label: 'Strafe left', hold: true, keys: ['KeyA', 'ArrowLeft', 'KeyQ'] },
  strafeRight: { label: 'Strafe right', hold: true, keys: ['KeyD', 'ArrowRight', 'KeyE'] },
  /** In the air it climbs for as long as it is held. */
  jump: { label: 'Jump, fly or swim up', hold: false, keys: ['Space'] },
  /** On foot it does nothing else, so in The Crossing that is the key to crouch. */
  descend: { label: AT_HOME ? 'Dive, fly down' : 'Crouch; dive, fly down', hold: true, keys: ['KeyX'], press: true },
  ride: { label: 'Horse: on, and off again', hold: false, keys: ['KeyH'] },
  fly: { label: 'Mount up and fly (dev)', hold: false, keys: ['F9'] },
  // The arrows walk, like W A S D. With Shift they look around.
  turnLeft: { label: 'Turn camera left', hold: true, keys: ['Shift+ArrowLeft'] },
  turnRight: { label: 'Turn camera right', hold: true, keys: ['Shift+ArrowRight'] },
  cameraUp: { label: 'Camera up', hold: true, keys: ['Shift+ArrowUp'] },
  cameraDown: { label: 'Camera down', hold: true, keys: ['Shift+ArrowDown'] },
  // PageUp and PageDown so that whoever wants the wheel for something else can still come closer.
  zoomIn: { label: 'Camera closer', hold: false, keys: ['WheelUp', 'PageUp'] },
  zoomOut: { label: 'Camera farther', hold: false, keys: ['WheelDown', 'PageDown'] },
  // The twelve places of the first bar, then the second, then both again but on oneself.
  ...bar('slot', 0, 'Bar 1, place', ''),
  ...bar('slot', 12, 'Bar 2, place', 'Shift+'),
  ...bar('self', 0, 'On yourself, place', 'Alt+'),
  // What a talent teaches lies on the first free place, and that is often up here.
  ...bar('self', 12, 'On yourself, bar 2, place', 'Alt+Shift+'),
  toggleAuto: { label: 'Auto-attack', hold: false, keys: ['KeyT'] },
  interact: { label: 'Interact / loot', hold: false, keys: ['KeyF'] },
  targetNext: { label: 'Next enemy', hold: false, keys: ['Tab'] },
  targetPrev: { label: 'Previous enemy', hold: false, keys: ['Shift+Tab'] },
  // The second ones are for machines whose top row never gets as far as a page (`keepsTopRow`). Oneself and the first friend under the hand that walks, the others side by side; no comma and no full stop, which look the same on a small key.
  targetSelf: { label: 'Target yourself', hold: false, keys: ['F1', 'KeyZ'] },
  party2: { label: 'Target party member 2', hold: false, keys: ['F2', 'KeyV'] },
  party3: { label: 'Target party member 3', hold: false, keys: ['F3', 'BracketLeft'] },
  party4: { label: 'Target party member 4', hold: false, keys: ['F4', 'BracketRight'] },
  party5: { label: 'Target party member 5', hold: false, keys: ['F5', 'Backslash'] },
  cancel: { label: 'Stop cast / clear target', hold: false, keys: ['Escape'] },
  debugOverlay: { label: 'Debug overlay', hold: false, keys: ['F8'] },
} as const satisfies Record<string, ActionDef>;

/**
 * What the HUD does with a key (ui/keys.ts): windows, mostly. The game leaves these alone, but they are bound in the
 * same place, or a key could belong to two things at once.
 */
export const HUD_ACTIONS = {
  character: { label: 'Character', hold: false, keys: ['KeyC'] },
  bag: { label: 'Bag', hold: false, keys: ['KeyB', 'KeyI'] },
  spellbook: { label: 'Abilities', hold: false, keys: ['KeyP'] },
  talents: { label: 'Talents', hold: false, keys: ['KeyN'] },
  map: { label: 'Map', hold: false, keys: ['KeyM'] },
  log: { label: 'Quests', hold: false, keys: ['KeyL'] },
  /** In the second world there are no settlements: there it is the war horn. */
  town: { label: AT_HOME ? 'Settlement' : 'War horn', hold: false, keys: ['KeyU'] },
  finds: { label: 'Finds', hold: false, keys: ['KeyJ'] },
  stores: { label: 'Trades and stores', hold: false, keys: ['KeyK'] },
  friends: { label: 'Friends', hold: false, keys: ['KeyY'] },
  feedback: { label: 'Write to the developer', hold: false, keys: ['KeyO'] },
  barter: { label: 'Lock, then accept a trade', hold: false, keys: ['KeyG'] },
  chat: { label: 'Chat', hold: false, keys: ['Enter', 'NumpadEnter'] },
  respawn: { label: 'Rise again when dead', hold: false, keys: ['KeyR'] },
  /** Only for the one who runs the game: for everybody else the key does nothing, and no list says that there is one. */
  dev: { label: 'Developer', hold: false, keys: ['F10'] },
} as const satisfies Record<string, ActionDef>;

export type ActionId = keyof typeof ACTIONS;
export type HudId = keyof typeof HUD_ACTIONS;
/** Whatever a key can be bound to. */
export type BoundId = ActionId | HudId;
export const ALL_ACTIONS: Readonly<Record<BoundId, ActionDef>> = { ...ACTIONS, ...HUD_ACTIONS };
export const ACTION_IDS = Object.keys(ALL_ACTIONS) as BoundId[];
/** May this one know that there is such a key? */
export const isTold = (a: BoundId, s: { dev: boolean; desk: unknown }): boolean => (a === 'dev' ? s.desk !== null : a !== 'fly' || s.dev);
export const isHud = (a: BoundId): a is HudId => a in HUD_ACTIONS;
/** These are about the others of a party. */
export const isMate = (a: BoundId): boolean => a === 'party2' || a === 'party3' || a === 'party4' || a === 'party5';

/**
 * On a Chromebook the top row is Back, Reload and full screen, and on a Mac the light of the screen, unless somebody has changed that in the
 * settings of the machine. Both keys of a pair always work; what is printed on things has to be the one that does no harm.
 */
export const keepsTopRow = (n: { userAgent: string; userAgentData?: { platform?: string } }): boolean => /\bCrOS\b|\bMacintosh\b/.test(n.userAgent) || /^(Chrom\w+ OS|macOS)$/.test(n.userAgentData?.platform ?? '');
/** Which one of its keys is printed on a thing: the first, or the first that is not in the top row. */
export const printedKey = (keys: readonly string[], topRowKept: boolean): string | undefined => (topRowKept ? keys.find((k) => !/(^|\+)F\d+$/.test(k)) : undefined) ?? keys[0];

/** Ctrl, Alt, Shift: always written in this order. */
export const chordOf = (code: string, shift: boolean, ctrl: boolean, alt: boolean): string => `${ctrl ? 'Ctrl+' : ''}${alt ? 'Alt+' : ''}${shift ? 'Shift+' : ''}${code}`;
/** With one of these held down, the twelve keys of the first bar are another row. */
export type RowMod = 'Shift+' | 'Ctrl+' | 'Alt+';
export type RowId = 'second' | 'self';
const ROWS: Readonly<Record<RowId, readonly ActionId[]>> = { second: BAR_KEYS.map((_k, i) => `slot${i + 13}` as ActionId), self: BAR_KEYS.map((_k, i) => `self${i + 1}` as ActionId) };

/** So many keys one thing can have. */
export const MOST_KEYS = 3;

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
    const moved = OLD_NAMES[name], a = moved?.now ?? name, was = moved ? [moved.keys] : OLD_DEFAULTS[a] ?? (ALL_ACTIONS as Record<string, ActionDef>)[a]?.keys;
    if (was && v.join() !== was.join()) out[a] = v;
  }
  return out;
}

export interface Bindings {
  /** The first is the one that gets printed on things, if this machine lets it through (`printedKey`). */
  keysFor(action: BoundId): readonly string[];
  /** Action for a key press. An exact chord wins; otherwise the bare key, so Shift never breaks movement. */
  lookup(code: string, shift: boolean, ctrl: boolean, alt: boolean): BoundId | null;
  /** Give `chord` to `action`, taking it away from whoever had it. Returns the previous owner. `index` past the end: one more key. */
  rebind(action: BoundId, chord: string, index?: number): BoundId | null;
  unbind(action: BoundId, index: number): void;
  /** What has to be held down for a whole row of the bar. Null when its keys have been changed one by one. */
  rowMod(row: RowId): RowMod | null;
  /** All twelve at once. If the other row had that key, the two change places. */
  setRow(row: RowId, mod: RowMod): void;
  /** Is anything played with Ctrl? Then it is held down in fights, next to keys that mean something to the browser. */
  readonly usesCtrl: boolean;
  reset(): void;
  /** Whenever a key has changed. Returns the way out. */
  onChange(fn: () => void): () => void;
}

/** The player's own keys. Where the browser blocks site storage, already asking for it throws: then the standard keys. */
export function storedBindings(): Bindings {
  // One for the game and the HUD: a key changed in the settings counts from the next press on.
  if (!mine) { try { mine = createBindings(window.localStorage); } catch { mine = createBindings(null); } }
  return mine;
}
let mine: Bindings | null = null;

export function createBindings(storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null): Bindings {
  const keys = {} as Record<BoundId, string[]>, listeners = new Set<() => void>();
  let byChord = new Map<string, BoundId>(), usesCtrl = false;

  const index = () => {
    byChord = new Map();
    usesCtrl = false;
    for (const a of ACTION_IDS) for (const c of keys[a]) { byChord.set(c, a); usesCtrl ||= c.startsWith('Ctrl+'); }
  };
  const defaults = () => { for (const a of ACTION_IDS) keys[a] = [...ALL_ACTIONS[a].keys]; };

  defaults();
  try {
    const now = storage?.getItem(STORAGE_KEY), saved = now ? JSON.parse(now) as Saved : fromOld(JSON.parse(storage?.getItem(OLD_KEY) ?? '{}') as Saved);
    for (const a of ACTION_IDS) if (isKeys(saved[a])) keys[a] = [...(saved[a] as string[])];
    // A key somebody gave to one thing must not still belong to another by default.
    for (const a of ACTION_IDS) if (saved[a] === undefined) keys[a] = keys[a].filter((c) => !ACTION_IDS.some((b) => b !== a && isKeys(saved[b]) && (saved[b] as string[]).includes(c)));
  } catch { /* unreadable settings: keep the defaults */ }
  index();

  // Only what differs, so that a key the game gets later is not taken for one the player gave away.
  const save = () => {
    const changed: Saved = {};
    for (const a of ACTION_IDS) if (keys[a].join() !== ALL_ACTIONS[a].keys.join()) changed[a] = keys[a];
    try { storage?.setItem(STORAGE_KEY, JSON.stringify(changed)); } catch { /* storage unavailable */ }
  };
  const changed = () => { index(); save(); for (const fn of [...listeners]) fn(); };
  const drop = (chord: string) => { const owner = byChord.get(chord); if (owner) keys[owner] = keys[owner].filter((c) => c !== chord); };

  const self: Bindings = {
    keysFor: (a) => keys[a],
    lookup(code, shift, ctrl, alt) {
      if (shift || ctrl || alt) {
        const exact = byChord.get(chordOf(code, shift, ctrl, alt));
        if (exact) return exact;
        // Ctrl and Alt belong to the browser and the OS unless explicitly bound. The wheel does not: with either it zooms as ever.
        if ((ctrl || alt) && !/^(Wheel|Mouse)/.test(code)) {
          // Whoever has a bar on Ctrl holds it while running, and must not stop for it (or select the whole page with Ctrl+A).
          const bare = usesCtrl && ctrl && !alt ? byChord.get(code) : undefined;
          return bare && (ALL_ACTIONS[bare].hold || bare === 'jump') ? bare : null;
        }
      }
      return byChord.get(code) ?? null;
    },
    rebind(action, chord, slot = 0) {
      const owner = byChord.get(chord) ?? null;
      const at = Math.min(slot, keys[action].length);
      if (keys[action][at] === chord) return null;
      if (owner !== action) drop(chord);
      const next = [...keys[action]];
      next[at] = chord;
      keys[action] = next.filter((c, i) => c !== chord || i === at);
      changed();
      return owner === action ? null : owner;
    },
    unbind(action, slot) { keys[action].splice(slot, 1); changed(); },
    rowMod(row) {
      const first = keys[ROWS[row][0]!][0] ?? '', mod = first.slice(0, first.length - BAR_KEYS[0].length);
      return (mod === 'Shift+' || mod === 'Ctrl+' || mod === 'Alt+') && ROWS[row].every((a, i) => keys[a][0] === mod + BAR_KEYS[i]) ? mod : null;
    },
    setRow(row, mod) {
      const was = self.rowMod(row), other: RowId = row === 'second' ? 'self' : 'second', swap = was !== null && was !== mod && self.rowMod(other) === mod;
      ROWS[row].forEach((a, i) => {
        const chord = mod + BAR_KEYS[i]!;
        if (keys[a][0] === chord) return;
        // The first key changes, a second one that somebody has given it stays.
        if (swap) { keys[ROWS[other][i]!][0] = was + BAR_KEYS[i]!; keys[a][0] = chord; return; }
        drop(chord);
        if (was) keys[a][0] = chord; else keys[a] = [chord, ...keys[a]].slice(0, MOST_KEYS);
      });
      changed();
    },
    get usesCtrl() { return usesCtrl; },
    reset() {
      defaults();
      changed();
      try { storage?.removeItem(STORAGE_KEY); } catch { /* storage unavailable */ }
    },
    onChange(fn) { listeners.add(fn); return () => { listeners.delete(fn); }; },
  };
  return self;
}
