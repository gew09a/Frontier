/**
 * How the land is cut up. A chunk is always the same grid of 64 x 64 squares; one level further out
 * the squares are twice as large. Everything lies on multiples of the smallest square, which is the
 * grid the shared ground is made of, so what is drawn near the player is what feet stand on.
 */
export const QUADS = 64;
/** Metres of the smallest square. */
export const CELL = 2;
export const LEVELS = 8;
/** The whole square, sea around the land included. */
export const ROOT_M = QUADS * CELL * 2 ** (LEVELS - 1);
export const ORIGIN = -ROOT_M / 2;

/** Vertices along one side; then once round again for the skirt. */
export const SIDE = QUADS + 1;
export const FLAT = SIDE * SIDE;
export const RIM = QUADS * 4;
export const VERTS = FLAT + RIM;

export const cellOf = (level: number): number => CELL * 2 ** level;
export const sizeOf = (level: number): number => QUADS * cellOf(level);
/** Chunks along one side of the land at a level. */
export const across = (level: number): number => 2 ** (LEVELS - 1 - level);

/** Every chunk of every level has a number, so that what is known about them lies in plain arrays. */
const FIRST: number[] = [];
let sum = 0;
for (let l = 0; l < LEVELS; l++) { FIRST.push(sum); sum += across(l) ** 2; }
export const NODES = sum;
export const nodeId = (level: number, i: number, j: number): number => FIRST[level]! + j * across(level) + i;
export const levelOf = (id: number): number => { let l = LEVELS - 1; while (id < FIRST[l]!) l--; return l; };
export const columnOf = (id: number, level: number): number => (id - FIRST[level]!) % across(level);
export const rowOf = (id: number, level: number): number => Math.floor((id - FIRST[level]!) / across(level));

/** Grid coordinates of the vertices on the border, once round: which vertex a rim vertex hangs under. */
export function rimVertices(): number[] {
  const out: number[] = [];
  for (let i = 0; i < QUADS; i++) out.push(i);
  for (let j = 0; j < QUADS; j++) out.push(j * SIDE + QUADS);
  for (let i = QUADS; i > 0; i--) out.push(QUADS * SIDE + i);
  for (let j = QUADS; j > 0; j--) out.push(j * SIDE);
  return out;
}

/** Two triangles per square, split along (0,0)-(1,1) as Heightfield.height() does, and the skirt. */
export function chunkIndex(): Uint16Array {
  const out = new Uint16Array(QUADS * QUADS * 6 + RIM * 6), rim = rimVertices();
  let n = 0;
  // In blocks of 8: neighbours in the list are neighbours on the ground, which the card's vertex cache likes.
  for (let bj = 0; bj < QUADS; bj += 8) for (let bi = 0; bi < QUADS; bi += 8) for (let j = bj; j < bj + 8; j++) for (let i = bi; i < bi + 8; i++) {
    const a = j * SIDE + i, b = a + 1, d = a + SIDE, e = d + 1;
    out[n++] = a; out[n++] = e; out[n++] = b; out[n++] = a; out[n++] = d; out[n++] = e;
  }
  rim.forEach((v, k) => { const next = (k + 1) % RIM, u = rim[next]!, lv = FLAT + k, lu = FLAT + next; out[n++] = v; out[n++] = u; out[n++] = lu; out[n++] = v; out[n++] = lu; out[n++] = lv; });
  return out;
}

/**
 * x and z in metres from the chunk's corner; y is no height but the size of a square, negative where the
 * vertex belongs to the skirt: so the shader knows both without being told per chunk. One per level.
 */
export function chunkGrid(level: number): Float32Array {
  const out = new Float32Array(VERTS * 3), rim = rimVertices(), cell = cellOf(level);
  for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) { const o = (j * SIDE + i) * 3; out[o] = i * cell; out[o + 1] = cell; out[o + 2] = j * cell; }
  rim.forEach((v, k) => { const o = (FLAT + k) * 3; out[o] = (v % SIDE) * cell; out[o + 1] = -cell; out[o + 2] = Math.floor(v / SIDE) * cell; });
  return out;
}
