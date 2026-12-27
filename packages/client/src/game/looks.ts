import type { ClientSettings } from '../contracts.ts';
import { setGraphics, type Graphics } from '../render/graphics.ts';
import { chooseLook, LOOK, PAINTED, setStyle, STYLES, type Look } from '../render/materials/look.ts';
import { chooseWorld, WAY, WORLD, type World } from '../render/materials/way.ts';
import { saveSettings } from './settings.ts';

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
  anew(inWorld);
  return false;
}
let going = false;
/** The page once more, because the game wants it so: then nobody is asked whether he really wants to leave. */
export function reload(): void { going = true; location.reload(); }
export const goingOurselves = (): boolean => going;
/** The next page of this tab goes straight back into the world. */
export function comeBack(): void { try { sessionStorage.setItem(BACK, '1'); } catch { /* then he picks his character himself */ } }
/** The page once more, and whoever was in the world comes back into it. */
export function anew(inWorld: boolean): void {
  if (inWorld) comeBack();
  // What the address asks for would win over what has just been chosen.
  const url = new URL(location.href); for (const k of ['look', 'built', 'grown', 'graphics']) url.searchParams.delete(k); history.replaceState(null, '', url);
  reload();
}

/** The two worlds, for the settings and for `/style`: the same places, built and painted by other hands. */
export const WORLDS: readonly { id: World; name: string; note: string }[] = [
  { id: 'classic', name: 'Classic', note: 'The world as you know it' },
  { id: 'rich', name: 'Rich', note: 'Painted by hand: stone, timber and tile, every house in its own colours, fuller trees' },
];
export const worldNow = (): World => WORLD;
/** Under which name a report about this machine files it: `classic`, `rich`, or one of the two that only an address can ask for. */
export const WORLD_NAME: string = WAY === 'today' ? 'classic' : WAY === 'paint' ? 'rich' : WAY;
export const worldCalled = (word: string): World | null => { const w = word.trim().toLowerCase(); return w === 'classic' || w === 'old' ? 'classic' : w === 'rich' || w === 'new' ? 'rich' : null; };
/** Nobody has both on his card: the page is loaded again with the other one. False if this browser keeps nothing, for then it would come back as it was. */
export function switchWorld(v: World, inWorld = false): boolean {
  if (v === WORLD) return true;
  if (!chooseWorld(v)) return false;
  anew(inWorld);
  return true;
}
/** How much of the picture is asked of this machine. `anew`: the page is being loaded again for it; `lost`: this browser keeps nothing, so it would come back as it was. */
export function switchGraphics(s: ClientSettings, v: Graphics, inWorld = false): 'now' | 'anew' | 'lost' {
  const was = s.graphics; s.graphics = v; s.picked = true; const kept = saveSettings(s);
  if (setGraphics(v)) return 'now';
  if (!kept) { s.graphics = was; return 'lost'; }
  anew(inWorld);
  return 'anew';
}
/** Once after such a change: straight back to where one was. */
export function comingBack(): boolean { try { const yes = sessionStorage.getItem(BACK) === '1'; sessionStorage.removeItem(BACK); return yes; } catch { return false; } }
