/** Is (x, z) in this convex shape, or no further than `by` beside it? */
export function inShape(shape: readonly (readonly [number, number])[], x: number, z: number, by = 0): boolean {
  let side = 0;
  for (let i = 0; i < shape.length; i++) side += shape[i]![0] * shape[(i + 1) % shape.length]![1] - shape[(i + 1) % shape.length]![0] * shape[i]![1];
  const turn = side < 0 ? -1 : 1;
  for (let i = 0; i < shape.length; i++) {
    const [ax, az] = shape[i]!, [bx, bz] = shape[(i + 1) % shape.length]!, l = Math.sqrt((bx - ax) ** 2 + (bz - az) ** 2);
    if (l > 1e-9 && (turn * ((bx - ax) * (z - az) - (bz - az) * (x - ax))) / l < -by - 1e-9) return false;
  }
  return true;
}
