/* Shapes that are not made by running water: broken plates, towers, dunes. */
#include "native.h"

/* The two nearest of a scatter of points, one to a square of `size`: distances, a dice of the nearest one's own, its place. */
void cells_at(float *d1, float *d2, float *dice, float *px, float *pz, const float *xs, const float *zs, int64_t n, uint32_t seed, double size, double shake) {
  for (int64_t i = 0; i < n; i++) {
    double x = xs[i] / size, z = zs[i] / size; int cx = (int)floor(x), cz = (int)floor(z); double a = 1e18, b = 1e18, bx = 0, bz = 0; uint32_t who = 0;
    for (int dz = -2; dz <= 2; dz++) for (int dx = -2; dx <= 2; dx++) {
      uint32_t h = hash2(cx + dx, cz + dz, seed), g = hash2(cx + dx, cz + dz, seed + 77);
      double qx = cx + dx + 0.5 + shake * ((h & 0xffff) / 65535.0 - 0.5), qz = cz + dz + 0.5 + shake * ((h >> 16) / 65535.0 - 0.5), e = (qx - x) * (qx - x) + (qz - z) * (qz - z);
      if (e < a) { b = a; a = e; who = g; bx = qx; bz = qz; } else if (e < b) b = e;
    }
    /* Distance to the line half way between the two, not to the second point: cracks keep their width. */
    d1[i] = (float)(sqrt(a) * size); d2[i] = (float)(sqrt(b) * size); dice[i] = (float)(who / 4294967296.0); px[i] = (float)(bx * size); pz[i] = (float)(bz * size);
  }
}

/* Dunes (after Werner 1995): the wind takes a slab of sand, carries it a few cells, and drops it where sand lies or where a
 * dune breaks the wind; slopes steeper than sand can hold slide. The square wraps around. sand: slabs per cell. Wind blows along +x. */
void dunes(int32_t *sand, int nx, int nz, int rounds, int hop, double hold_sand, double hold_bare, double shadow, int steepest, uint32_t seed) {
  int64_t n = (int64_t)nx * nz; uint64_t st = 0x9E3779B97F4A7C15ULL ^ ((uint64_t)seed * 0xD1342543DE82EF95ULL);
  #define R() (st ^= st << 13, st ^= st >> 7, st ^= st << 17, (st >> 32))
  #define AT(x, z) sand[(int64_t)(((z) + nz) % nz) * nx + (((x) + nx) % nx)]
  for (int64_t q = 0; q < n * rounds; q++) {
    int x = (int)(R() % nx), z = (int)(R() % nz); if (AT(x, z) <= 0) continue;
    int calm = 0; for (int k = 1; k <= 14 && !calm; k++) if (AT(x - k, z) - AT(x, z) >= shadow * k) calm = 1; if (calm) continue;
    AT(x, z)--;
    /* What stood on the slope behind it slides after. */
    { int cx = x, cz = z; for (int g = 0; g < 12; g++) { int most = 0, mx = 0, mz = 0; for (int d = 0; d < 8; d += 2) { int e = AT(cx + DX8[d], cz + DZ8[d]) - AT(cx, cz); if (e > most) { most = e; mx = DX8[d]; mz = DZ8[d]; } } if (most <= steepest) break; AT(cx, cz)++; cx += mx; cz += mz; AT(cx, cz)--; } }
    int X = x; for (int hops = 0; hops < 40; hops++) {
      X = (X + hop) % nx; int lee = 0; for (int k = 1; k <= 14 && !lee; k++) if (AT(X - k, z) - AT(X, z) >= shadow * k) lee = 1;
      if (lee || (R() & 0xffff) / 65536.0 < (AT(X, z) > 0 ? hold_sand : hold_bare)) break;
    }
    AT(X, z)++;
    { int cx = X, cz = z; for (int g = 0; g < 12; g++) { int most = 0, mx = 0, mz = 0; for (int d = 0; d < 8; d += 2) { int e = AT(cx, cz) - AT(cx + DX8[d], cz + DZ8[d]); if (e > most) { most = e; mx = DX8[d]; mz = DZ8[d]; } } if (most <= steepest) break; AT(cx, cz)--; cx += mx; cz += mz; AT(cx, cz)++; } }
  }
}

/* The highest surface under `h` that rises nowhere more than `grade` metres a metre: swept from corner to corner until nothing moves. */
void gentle(float *h, int nx, int nz, float cell, const float *grade, int most) {
  const float s = cell, d = cell * 1.41421356f;
  for (int r = 0; r < most; r++) {
    float moved = 0;
    #define TRY(j, len) { float v = h[j] + grade[i] * (len); if (v < h[i]) { if (h[i] - v > moved) moved = h[i] - v; h[i] = v; } }
    for (int z = 0; z < nz; z++) {
      for (int x = 0; x < nx; x++) { int64_t i = (int64_t)z * nx + x; if (x) TRY(i - 1, s) if (z) { TRY(i - nx, s) if (x) TRY(i - nx - 1, d) if (x < nx - 1) TRY(i - nx + 1, d) } }
      for (int x = nx - 2; x >= 0; x--) { int64_t i = (int64_t)z * nx + x; TRY(i + 1, s) }
    }
    for (int z = nz - 1; z >= 0; z--) {
      for (int x = nx - 1; x >= 0; x--) { int64_t i = (int64_t)z * nx + x; if (x < nx - 1) TRY(i + 1, s) if (z < nz - 1) { TRY(i + nx, s) if (x) TRY(i + nx - 1, d) if (x < nx - 1) TRY(i + nx + 1, d) } }
      for (int x = 1; x < nx; x++) { int64_t i = (int64_t)z * nx + x; TRY(i - 1, s) }
    }
    if (moved < 0.005f) break;
  }
}
