/** Text the HUD prints. Pure, so it can be tested without a DOM. */

const grouped = new Intl.NumberFormat('en-US');

/** 950 → "950", 12500 → "12.5k". Small numbers stay exact: they are what the player does maths with. */
export function amount(n: number): string {
  const v = Math.round(n);
  if (Math.abs(v) < 10_000) return grouped.format(v);
  if (Math.abs(v) < 1_000_000) return `${trim1(v / 1000)}k`;
  return `${trim1(v / 1_000_000)}m`;
}
const trim1 = (v: number) => (Math.floor(v * 10) / 10).toString();

/** Cooldown number on a button: whole seconds, rounded up, nothing in the last second (the sweep says it better). */
export function cooldownText(ms: number): string {
  if (ms <= 1000) return '';
  const s = Math.ceil(ms / 1000);
  return s >= 100 ? `${Math.ceil(s / 60)}m` : String(s);
}

/** Aura timers: "2m", "14", "3"; tenths only when it is about to run out. */
export function auraText(ms: number): string {
  if (ms <= 0) return '';
  if (ms >= 60_000) return `${Math.ceil(ms / 60_000)}m`;
  if (ms >= 3000) return String(Math.ceil(ms / 1000));
  return (Math.ceil(ms / 100) / 10).toFixed(1);
}

export const castText = (ms: number): string => (Math.max(0, ms) / 1000).toFixed(1);

export function seconds(ms: number): string {
  const s = ms / 1000;
  return `${Number.isInteger(s) ? s : s.toFixed(1)} sec`;
}

export const percent = (f: number): string => `${Math.round(f * 1000) / 10}%`;

const KEY_NAMES: Readonly<Record<string, string>> = {
  Space: 'Space', Escape: 'Esc', ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Backquote: '`', Minus: '-', Equal: '=',
  BracketLeft: '[', BracketRight: ']', Semicolon: ';', Quote: '\'', Comma: ',', Period: '.', Slash: '/', Backslash: '\\',
};

/** KeyboardEvent.code, with or without modifiers, as printed on the key: "Shift+Digit1" → "⇧1". */
export function keyLabel(chord: string, long = false): string {
  const parts = chord.split('+');
  const code = parts.pop()!;
  const mods = parts.map((m) => (long ? `${m} ` : m === 'Shift' ? '⇧' : m === 'Ctrl' ? '^' : '⌥')).join('');
  const digit = /^(?:Digit|Key)(.)$/.exec(code);
  const pad = /^Numpad(.+)$/.exec(code);
  return mods + (digit ? digit[1]! : pad ? `N${pad[1]}` : KEY_NAMES[code] ?? code);
}
