import { hashString } from '@frontier/shared';
import { mixTone } from '../../materials/palette.ts';

/**
 * Whose people somebody is, in colours. The Vhar of every land have the same things on; what they rub into them they dig up at home.
 * Told apart by light and dark first and by hue last: the shore is dark hides with ochre on them, the Larder pale ones with soot.
 */
export interface Hues {
  hide: string; light: string; dark: string; fur: string; furDark: string; bone: string; shade: string;
  /** What is painted on hides, shields and faces, and the other pot of it. */
  paint: string; second: string; rag: string; skin: string; /** Amber, all of them: it is the one thing that shows in the dark. */ eye: string; hair: string; iron: string; edge: string;
  /** What they put on a shield. */
  sign: 'claws' | 'bars' | 'eye';
}
const SHORE: Hues = { hide: '#7d5c3d', light: '#b19266', dark: '#46352a', fur: '#664c37', furDark: '#33271f', bone: '#e0d3ae', shade: '#b5a47d', paint: '#ab4023', second: '#211c1a', rag: '#83301d', skin: '#a38b78', eye: '#e2a43c', hair: '#2a201c', iron: '#69625f', edge: '#b9b0a4', sign: 'claws' };
const LARDER: Hues = { hide: '#bb9a60', light: '#e0c990', dark: '#6d5433', fur: '#ddcfa8', furDark: '#a48c5b', bone: '#f1e7c9', shade: '#c6b58a', paint: '#231e1b', second: '#d29527', rag: '#c78d28', skin: '#b3a087', eye: '#e2a43c', hair: '#4b3420', iron: '#746c65', edge: '#c9c0b0', sign: 'bars' };
/** Where the columns come from when there is no land ahead that anybody has a name for. */
const BEYOND: Hues = { hide: '#4d423d', light: '#85756a', dark: '#29231f', fur: '#2f2825', furDark: '#1a1614', bone: '#e6dcc2', shade: '#b8ab8a', paint: '#ddd3bb', second: '#a8472a', rag: '#5b5049', skin: '#887a72', eye: '#e2a43c', hair: '#191514', iron: '#5b5659', edge: '#b3adab', sign: 'eye' };
const LANDS: Readonly<Record<string, Hues>> = { shore: SHORE, larder: LARDER, beyond: BEYOND };

const made = new Map<string, Hues>();
/** A land nobody has mixed a colour for takes one of these and a little earth of its own. */
export function huesOf(land: string): Hues {
  const own = LANDS[land] ?? made.get(land);
  if (own) return own;
  const h = hashString(land), base = [SHORE, LARDER, BEYOND][h % 3]!, earth = ['#8a4a3a', '#5a6470', '#a07a2a', '#6a4a6a', '#4f5a48'][(h >> 4) % 5]!, k = 0.22;
  const mixed: Hues = { ...base, hide: mixTone(base.hide, earth, k), light: mixTone(base.light, earth, k * 0.6), dark: mixTone(base.dark, earth, k), rag: mixTone(base.rag, earth, 0.6), second: mixTone(base.second, earth, 0.6) };
  made.set(land, mixed);
  return mixed;
}

/** Ours: what was blue once, iron that has been mended with other iron, and a strip of white that one knows them by at night. */
export const OURS = { coat: '#5d748b', coatDark: '#3f5062', coatLight: '#7f97ab', wool: '#8a8578', mail: '#7a838b', mailDark: '#666f77', steel: '#8d979f', steelLight: '#b4bec6', rust: '#7a5a48', white: '#f0ece0', hide: '#5c4738', hideDark: '#3c2f27', wood: '#7a5d42', brass: '#c3a25c', lamp: '#ffd892' } as const;
