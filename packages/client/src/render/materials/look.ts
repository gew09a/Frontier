/**
 * Two looks of the same world, so that they can be held against each other at any time: `classic`, and `painted`, with broad
 * soft surfaces, light along the edges, a clear light and far less lying about. Chosen in the settings, or with `?look=2` (or
 * `?look=1`) in the address. Models and textures are made for one of them, so a page keeps the look it was opened with.
 */
export type Look = 'classic' | 'painted';
const KEY = 'frontier.look';

function chosen(): Look {
  if (typeof location === 'undefined') return 'classic';
  const asked = new URLSearchParams(location.search).get('look');
  if (asked !== null) return asked === '2' || asked === 'painted' ? 'painted' : 'classic';
  try { return localStorage.getItem(KEY) === 'painted' ? 'painted' : 'classic'; } catch { return 'classic'; }
}
export const LOOK: Look = chosen();
export const PAINTED = LOOK === 'painted';

/** For the next time the page is opened. False if this browser keeps nothing. */
export function chooseLook(v: Look): boolean { try { localStorage.setItem(KEY, v); return true; } catch { return false; } }
/** The first in the painted look, the second in the classic one. */
export const inLook = <T>(painted: T, classic: T): T => (PAINTED ? painted : classic);
