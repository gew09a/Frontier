import type { ClientSettings } from '../contracts.ts';
import { isGraphics, SETTINGS_KEY as KEY } from '../render/graphics.ts';
import { RESOLUTION_MIN } from '../render/size.ts';

const DEFAULTS: ClientSettings = { master: 0.8, sfx: 1, shake: true, reduceFlashing: false, shadows: true, effects: true, weather: true, mouseSensitivity: 1, graphics: 'auto', resolution: 0 };
const isResolution = (v: unknown): v is number => typeof v === 'number' && v >= RESOLUTION_MIN && v <= 1;

/** One live object: modules keep the reference, the settings screen mutates it and calls save. */
export function loadSettings(): ClientSettings {
  try {
    const stored = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<ClientSettings>;
    return { ...DEFAULTS, ...stored, graphics: isGraphics(stored.graphics) ? stored.graphics : DEFAULTS.graphics, resolution: isResolution(stored.resolution) ? stored.resolution : 0 };
  } catch {
    return { ...DEFAULTS };
  }
}

/** False in private mode: then settings last for this visit. */
export function saveSettings(s: ClientSettings): boolean {
  try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; }
}
