export type CragKind = 'cliff_low' | 'cliff_mid' | 'cliff_high';
/** Where made pieces of cliff stand before the steep faces of the land. The faces themselves are ground: a piece is let into the slope, so that its top edge meets the ground behind it. Metres on the map. */
export interface CragRun {
  /** The line along which the tops meet the ground, a point every 4 to 20 m. The rock is on its left: walking from (ax, az) to (bx, bz) that is the side of (bz - az, ax - bx). Never within 3 m of a road or a path. */
  readonly p: readonly (readonly [x: number, z: number])[];
  /** Left out: high ones in the middle, lower ones towards both ends. */ readonly kind?: CragKind; readonly s?: number;
}
export interface CragPiece { readonly kind: CragKind | 'sea_stack'; readonly x: number; readonly z: number; /** Looks away from the rock. */ readonly yaw: number; readonly s?: number }

/** Bands of crag. A gap is the end of one run and the beginning of the next; a second row is a run of its own further up. */
export const CRAG_RUNS: readonly CragRun[] = [];
/** Single ones, on the ground where they stand. */
export const CRAG_PIECES: readonly CragPiece[] = [];
