import type { PlaceKind } from '@frontier/shared/frontline';

/** The signs of the map: one shape each, in one colour, so that they can be told apart at 13 px. Drawn in a square of 16. */
export type Glyph = PlaceKind | 'portal' | 'out' | 'fight' | 'cave' | 'hall' | 'wagon' | 'march' | 'picket' | 'fire' | 'earthworks' | 'fort' | 'camp' | 'siege' | 'boss' | 'threat' | 'here';
const PATHS: Readonly<Record<Glyph, string>> = {
  portal: 'M3 14V7.5a5 5 0 0 1 10 0V14h-2.3V7.7a2.7 2.7 0 0 0-5.4 0V14z',
  village: 'M8 2.2 1.8 7.6l1.1 1.2.6-.5V13.5h3.3V10h2.4v3.5h3.3V8.3l.6.5 1.1-1.2z',
  town: 'M2 14V4h1.9v1.6h1.7V4h1.7v1.6h1.4V4h1.7v1.6h1.7V4H14v10H9.7v-3a1.7 1.7 0 0 0-3.4 0v3z',
  warcamp: 'M8 2.3 1.3 13.7h4.5L8 9.6l2.2 4.1h4.5zM8 2.3V.8l3 1z',
  works: 'M9.3 2.2c1.7-.5 3.7.1 4.9 1.7l-2.1.4-2 2L14 10.3 12.3 12 8.3 8 4 12.4A1.4 1.4 0 0 1 2 10.4L6.5 6.1 5.4 5z',
  post: 'M4.3 2h1.6v1.3h1.3V2h1.6v1.3h1.3V2h1.6v4.4l-1 1 .7 6.6H4.6l.7-6.6-1-1z',
  out: 'M8 1.5 13.5 8H10v6.5H6V8H2.5z',
  fight: 'm2 1.8 2.2.4 7 7 1-1 1 1-1.4 1.4 2 2-1.2 1.2-2-2-1.4 1.4-1-1 1-1-7-7zM14 1.8l-2.2.4-2.6 2.6 1.8 1.8 2.6-2.6zM5.6 8.4 7.4 10.2l-1.6 1.6 1 1-1 1L4.4 12.4l-2 2-1.2-1.2 2-2-1.4-1.4 1-1 1 1z',
  cave: 'M1.5 13.5C1.5 7 4 2.8 8 2.8s6.5 4.2 6.5 10.7h-3.4c0-3.3-1.2-5.5-3.1-5.5s-3.1 2.2-3.1 5.5z',
  hall: 'M8 1.5 14 5v1.5H2V5zM3 7.5h2v5H3zm4 0h2v5H7zm4 0h2v5h-2zM2 13.3h12v1.5H2z',
  wagon: 'M1.5 9.5V6C1.5 3.5 3.7 2.3 7 2.3s5.5 1.2 5.5 3.7v3.5h2v1.2h-1.3a2.2 2.2 0 1 1-4 0H6.8a2.2 2.2 0 1 1-4 0H1.5zM4.8 12.6a.9.9 0 1 0 0-1.8.9.9 0 0 0 0 1.8zm6.4 0a.9.9 0 1 0 0-1.8.9.9 0 0 0 0 1.8z',
  march: 'M3.5 1.5h1.6v13H3.5zM5.8 2.3h7.7L11.3 5.4l2.2 3.1H5.8z',
  picket: 'M8 3.2 12.8 8 8 12.8 3.2 8z',
  fire: 'M8.4 1.6c.5 2.4 3.4 3.6 3.4 6.6a3.8 3.8 0 0 1-7.6 0c0-1.6.9-2.6 1.7-3.4.1 1.2.6 1.7 1.2 1.9C6.900 4.600 7.400 2.900 8.400 1.600zM2.300 12.600l11.400-.1.5 1.700H1.800z',
  earthworks: 'M1.200 13.200 4 7.600l1.400 2.800L7.300 3l1.900 7.200 1.700-3.400 3.900 6.400z',
  fort: 'M1.800 14V5.400l1.500-2 1.500 2V7l1.700-.1V4.600L8 2.600l1.500 2V7l1.700-.1V5.400l1.500-2 1.500 2V14z',
  camp: 'M8 3 2 13h4l2-3.7L10 13h4z',
  siege: 'M2.5 14V8.2L8 3.5l5.5 4.7V14H10v-3.5H6V14z',
  boss: 'M8 1.5c-3.3 0-5.8 2.2-5.8 5.4 0 2 1 3.5 2.5 4.3v2.5h6.6v-2.5c1.5-.8 2.5-2.3 2.5-4.3 0-3.2-2.5-5.4-5.8-5.4zM5.7 8.7a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm4.6 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z',
  threat: 'M8 1.5 15 14H1zM7.2 6v4.2h1.6V6zm0 5.2v1.5h1.6v-1.5z',
  here: 'M8 1 13.2 14 8 11 2.8 14z',
};
export const glyph = (g: Glyph, turn = 0): string => `<svg viewBox="0 0 16 16" aria-hidden="true"${turn ? ` style="rotate:${Math.round(turn)}deg"` : ''}><path fill="currentColor" fill-rule="evenodd" d="${PATHS[g]}"/></svg>`;
