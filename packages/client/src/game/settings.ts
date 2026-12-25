import type { ClientSettings } from '../contracts.ts';

const KEY = 'frontier.settings';
const DEFAULTS: ClientSettings = { master: 0.8, sfx: 1, shake: true, reduceFlashing: false, shadows: true, effects: true, light: true, weather: true, mouseSensitivity: 1 };

/** One live object: modules keep the reference, the settings screen mutates it and calls save. */
export function loadSettings(): ClientSettings {
  try {
    const stored = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<ClientSettings>;
    return { ...DEFAULTS, ...stored };
  } catch {
    return { ...DEFAULTS };
  }
}

export function saveSettings(s: ClientSettings): void {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode: settings last for this visit */ }
}
