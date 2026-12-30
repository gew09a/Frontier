import type { CharacterDesc } from '../../../contracts.ts';
import type { Picked } from '../dress.ts';

/**
 * Who is played by which model, and how. A role is data: which pieces, which colours, how tall. Nothing in the code knows one outfit from another.
 * Whoever has no role, or whose model has not come, looks as ever.
 */
export interface Role {
  /** Ids of pieces in the delivery: a creature is one, a person is a body, a head, hair, armour and what he holds. */
  worn: readonly string[];
  /** What the delivery calls a colour (skin, hair, cloth, leather, metal …) → #rrggbb. Left out: as it was delivered. */
  colours?: Picked;
  /** Of some pieces only, by id: laid over `colours`. */
  coats?: Readonly<Record<string, Picked>>;
  /** As tall as he is in the world, metres at scale 1. The server's scale comes on top, so this is about as tall as the old body was (its `height`). */
  height: number;
  /** Where a bite, a spell or a blade begins: a bone, by our name or by that of the delivery, and a place seen from it. Left out: the head of a creature, the hand of a person. */
  muzzle?: { bone: string; at: readonly [number, number, number] };
  /** The light along his edge. */
  rim?: string; rimStrength?: number;
  /** A colour laid over all of it and how much of it. Takes the place of the enemy's own. */
  tint?: CharacterDesc['tint'];
  /** Under a tint: what is lighter than this in the picture (0..1, linear) keeps its own colour, so that horns stay horn; and how light the rest becomes, 1 as painted. */
  keeps?: number; shade?: number;
  /** What flies hangs so high over the ground, metres at scale 1, until it is dead. */
  lift?: number;
  /** There is no clip for it in the air: its wings beat all the same. */
  flaps?: boolean;
  /** Hue of whatever glows on it, eyes and runes. Left out: as delivered. */
  light?: string;
}
/** A name of its own for every role: what is made for it is kept under that. */
export interface Part { name: string; role: Role; tint?: CharacterDesc['tint'] }
