import { chooseLook, LOOK, PAINTED, setStyle, STYLES, type Look } from '../render/materials/look.ts';

/** How the game may look, for the settings and for `/look`. The first is the usual one, the second how it looked before. */
export const LOOKS: readonly { id: Look; name: string; note: string }[] = [
  { id: 'f', name: `F · ${STYLES.f.name}`, note: 'Grass in the wind, clear warm colours, weathered walls' },
  { id: 'classic', name: 'As before', note: 'The first look, with all its grain' },
  { id: 'a', name: `A · ${STYLES.a.name}`, note: 'The same colours without the grain, full ground, soft edges' },
  { id: 'b', name: `B · ${STYLES.b.name}`, note: 'Tall grass in the wind, pale distance, a rim of light' },
  { id: 'c', name: `C · ${STYLES.c.name}`, note: 'Broad planes, clear colours, a warm sun' },
  { id: 'd', name: `D · ${STYLES.d.name}`, note: 'Brush strokes, mist, few lights' },
  { id: 'e', name: `E · ${STYLES.e.name}`, note: 'Drawn in ink, coloured with water' },
];
let now: Look = LOOK;
export const lookNow = (): Look => now;
/** `a`, `weathered`, `today`, `1`: whatever somebody may call one of them. */
export function lookCalled(word: string): Look | null {
  const w = word.trim().toLowerCase(); if (!w) return null;
  if (['1', 'today', 'before', 'as before', 'classic', 'old', 'off'].includes(w)) return 'classic';
  return LOOKS.find((l) => l.id === w)?.id ?? LOOKS.find((l) => l.id !== 'classic' && STYLES[l.id].name.toLowerCase().startsWith(w))?.id ?? null;
}

const BACK = 'frontier.back';
/**
 * From one mood to another it happens at once. The first look has models and pictures of its own, so to and from it the page is
 * loaded again, and whoever was in the world comes back into it by himself. False: that is under way.
 */
export function switchLook(v: Look, inWorld = false): boolean {
  if (v === now) return true;
  chooseLook(v);
  if (PAINTED && v !== 'classic') { now = v; setStyle(v); return true; }
  try { if (inWorld) sessionStorage.setItem(BACK, '1'); } catch { /* then he picks his character himself */ }
  // What the address asks for would win over what has just been chosen.
  const url = new URL(location.href); url.searchParams.delete('look'); history.replaceState(null, '', url);
  location.reload();
  return false;
}
/** Once after such a change: straight back to where one was. */
export function comingBack(): boolean { try { const yes = sessionStorage.getItem(BACK) === '1'; sessionStorage.removeItem(BACK); return yes; } catch { return false; } }
