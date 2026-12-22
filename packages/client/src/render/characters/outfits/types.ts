import type { ClassId } from '@frontier/shared';
import type { Poly, V3 } from '../../materials/geo/index.ts';
import type { Body } from '../body.ts';
import type { Frame } from './frames.ts';
import type { Palette } from './palettes.ts';

/** What a player wears, seen from the drawing side: a look per slot, see docs/wardrobe.md. */

export const SLOTS = ['head', 'shoulders', 'back', 'chest', 'wrists', 'hands', 'waist', 'legs', 'feet', 'mainhand', 'offhand'] as const;
export type Slot = (typeof SLOTS)[number];
/** Slot → `<slot>/<style>/<palette>`. What the wire carries, so any string may turn up in it. */
export type Looks = Readonly<Partial<Record<string, string>>>;

/** Parts of the bare body (or of its underclothes) that a piece makes invisible, and that are then not drawn at all. */
export type Region = 'hair' | 'crown' | 'beard' | 'face' | 'brows' | 'neck' | 'torso' | 'sleeves' | 'forearms' | 'hands' | 'thighs' | 'shins' | 'feet';

/** What the rest of the outfit is like. A piece only hears of what it `asks` about, so that it can be shared by everyone else. */
export interface Company {
  /** A full skirt below the belt: whatever hangs there has to hang outside of it. */
  skirt: boolean;
  /** Something stands on the shoulders or round the neck that a hood or a cape has to clear. */
  bulk: boolean;
  /** A cloak hangs down the back. */
  cloak: boolean;
  /** The head is wrapped up: collars stay low. */
  hooded: boolean;
}
export type Question = keyof Company;

/** Where shots start and where a cast gathers, if it is not the hands. */
export interface Reach { muzzle: { bone: string; at: V3 }; castMuzzle?: { bone: string; at: V3 }; glows?: readonly string[] }

/** How a weapon is held; picks the clips. */
export type Grip = 'fists' | 'one' | 'shield' | 'pair' | 'two' | 'staff' | 'wand' | 'bow';

export interface Piece {
  /** Whose proportions it was drawn for. It is taken in or let out for anybody else. */
  home: ClassId;
  hides?: readonly Region[];
  asks?: readonly Question[];
  /** What it tells the others. */
  tells?: readonly Question[];
  /** Weapons: where it ends. */
  reach?: Reach;
  build(b: Tailor): void;
}

/** A Body to draw on that knows whom it is dressing. */
export interface Tailor extends Body {
  readonly frame: Frame;
  readonly home: Frame;
  readonly pal: Palette;
  readonly with: Company;
  /** Rivets, stitches, buckles: left out where nobody can see them any more. */
  fine(fn: () => void): void;
  /** Drawn at its own size whoever holds it. */
  own(fn: () => void): void;
  /** Both sides at once: `poly` is the left one. */
  both(bone: 'pad' | 'arm' | 'fore' | 'hand' | 'leg' | 'shin' | 'foot', poly: Poly, paint: Parameters<Body['part']>[2]): void;
}
