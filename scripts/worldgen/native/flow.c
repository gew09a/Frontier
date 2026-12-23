/* Where water goes, and what it does to the land on the way. */
#include "native.h"

/* Priority flood (after Barnes et al.). base: 1 where water leaves the map or stays: the sea, salt basins.
 * filled: the surface water would stand at. recv: the cell it runs on to (itself at a base). order: cells from
 * the mouth upwards, so walking it backwards goes downstream. `tilt` breaks ties inside filled hollows. */
int64_t flood(const float *h, int nx, int nz, const uint8_t *base, float *filled, int32_t *recv, int32_t *order, float tilt, uint32_t seed) {
  int64_t n = (int64_t)nx * nz, k = 0; uint8_t *seen = calloc(n, 1); Heap q; heap_init(&q, n / 4 + 1024);
  for (int64_t i = 0; i < n; i++) if (base[i]) { filled[i] = h[i]; recv[i] = (int32_t)i; seen[i] = 1; heap_push(&q, h[i], (int32_t)i); }
  while (q.n) {
    Item it = heap_pop(&q); int32_t i = it.i; order[k++] = i; int x = i % nx, z = i / nx;
    for (int d0 = 0; d0 < 8; d0++) {
      int d = (d0 + (int)(hash2(x, z, seed) & 7)) & 7, X = x + DX8[d], Z = z + DZ8[d]; if (X < 0 || Z < 0 || X >= nx || Z >= nz) continue;
      int32_t j = Z * nx + X; if (seen[j]) continue; seen[j] = 1; recv[j] = i;
      float up = it.k + tilt * DL8[d]; filled[j] = h[j] > up ? h[j] : up; heap_push(&q, filled[j], j);
    }
  }
  /* Outside hollows water takes the steepest way, not the way the flood came. With a seed: one of the steep ones,
   * so that no direction of the grid is favoured over many rounds. */
  for (int64_t c = 0; c < k; c++) {
    int32_t i = order[c]; if (base[i] || filled[i] > h[i]) continue; int x = i % nx, z = i / nx; double best = 0; int32_t to = -1; uint32_t r = hash2(x, z, seed ^ 0x51ed27U);
    for (int d = 0; d < 8; d++) {
      int X = x + DX8[d], Z = z + DZ8[d]; if (X < 0 || Z < 0 || X >= nx || Z >= nz) continue; int32_t j = Z * nx + X;
      double s = (filled[i] - filled[j]) / DL8[d]; if (s <= 0) continue;
      if (seed) { r = r * 1664525U + 1013904223U; s *= 0.62 + 0.76 * (r >> 8) / 16777216.0; }
      if (s > best) { best = s; to = j; }
    }
    if (to >= 0) recv[i] = to;
  }
  free(seen); free(q.a); return k;
}

/* Rain collected along the way, in the unit of `rain` times cells. Receivers must come before their givers in `order`:
 * that holds because water only ever runs to a lower filled height, and the flood pops those first. */
void gather(const int32_t *recv, const int32_t *order, int64_t k, const float *rain, float *area) {
  for (int64_t c = 0; c < k; c++) area[order[c]] = rain[order[c]];
  for (int64_t c = k - 1; c >= 0; c--) { int32_t i = order[c], r = recv[i]; if (r != i) area[r] += area[i]; }
}

/* Uplift against rivers: dh/dt = U - K A^m S, solved implicitly from the mouths upwards (Braun & Willett 2013), and soil
 * creep in between. Hollows fill with what the rivers carry. `keep` cells are never touched. */
void carve(float *h, int nx, int nz, float cell, const float *uplift, const float *k_er, const float *rain, const uint8_t *base, const float *creep, double m, double dt, int steps, double silt, uint32_t seed) {
  int64_t n = (int64_t)nx * nz; float *filled = malloc(n * 4), *area = malloc(n * 4), *tmp = malloc(n * 4); int32_t *recv = malloc(n * 4), *order = malloc(n * 4);
  for (int s = 0; s < steps; s++) {
    int64_t k = flood(h, nx, nz, base, filled, recv, order, 1e-4f * cell, seed + s * 7919U + 1);
    gather(recv, order, k, rain, area);
    for (int64_t c = 0; c < k; c++) {
      int32_t i = order[c], r = recv[i]; if (base[i] || r == i) continue;
      double up = h[i] + dt * uplift[i];
      if (filled[i] > h[i] + 0.02f) { h[i] = (float)(up + (filled[i] - h[i]) * silt); continue; }
      int dx = abs(i % nx - r % nx), dz = abs(i / nx - r / nx); double len = cell * ((dx && dz) ? 1.41421356 : 1.0);
      double A = area[i] * (double)cell * cell, F = k_er[i] * dt * pow(A, m) / len, to = h[r];
      if (up > to) h[i] = (float)((up + F * to) / (1 + F)); else h[i] = (float)up;
    }
    if (creep) {
      for (int z = 0; z < nz; z++) for (int x = 0; x < nx; x++) {
        int64_t i = (int64_t)z * nx + x; int l = x ? -1 : 0, r = x < nx - 1 ? 1 : 0; int64_t u = z ? -nx : 0, d = z < nz - 1 ? nx : 0;
        double f = creep[i] * dt / (cell * cell); if (f > 0.2) f = 0.2;
        tmp[i] = base[i] ? h[i] : (float)(h[i] + f * (h[i + l] + h[i + r] + h[i + u] + h[i + d] - 4.0 * h[i]));
      }
      memcpy(h, tmp, n * 4);
    }
  }
  free(filled); free(area); free(tmp); free(recv); free(order);
}

/* Rock falls until it lies at its angle of rest. talus: rise over run that holds, per cell. */
void slump(float *h, int nx, int nz, float cell, const float *talus, const uint8_t *base, int rounds, float rate) {
  int64_t n = (int64_t)nx * nz; float *d = malloc(n * 4);
  for (int r = 0; r < rounds; r++) {
    memset(d, 0, n * 4);
    for (int z = 1; z < nz - 1; z++) for (int x = 1; x < nx - 1; x++) {
      int64_t i = (int64_t)z * nx + x; if (base && base[i]) continue; float over[8], sum = 0, most = 0, t = talus[i];
      for (int q = 0; q < 8; q++) { float e = h[i] - h[i + DZ8[q] * nx + DX8[q]] - t * cell * DL8[q]; over[q] = e > 0 ? e : 0; sum += over[q]; if (over[q] > most) most = over[q]; }
      if (sum <= 0) continue;
      float move = most * rate; d[i] -= move;
      for (int q = 0; q < 8; q++) if (over[q] > 0) d[i + DZ8[q] * nx + DX8[q]] += move * over[q] / sum;
    }
    for (int64_t i = 0; i < n; i++) h[i] += d[i];
  }
  free(d);
}

/* Single drops of rain: each runs downhill, takes soil where it is fast and drops it where it slows. */
void drops(float *h, int nx, int nz, float cell, const float *rain, const float *soft, const uint8_t *base, int64_t count, uint32_t seed, int life, float cap_k, float take, float drop, float evap, float inertia, int radius) {
  /* The brush: one drop wears down a little round patch, not one point. */
  int bn = 0; int bo[256]; float bw[256], bs = 0;
  for (int z = -radius; z <= radius; z++) for (int x = -radius; x <= radius; x++) { float w = radius + 0.5f - sqrtf((float)(x * x + z * z)); if (w > 0) { bo[bn] = z * nx + x; bw[bn] = w; bs += w; bn++; } }
  for (int i = 0; i < bn; i++) bw[i] /= bs;
  uint64_t st = 0x9E3779B97F4A7C15ULL ^ ((uint64_t)seed * 0xD1342543DE82EF95ULL);
  #define RND() (st ^= st << 13, st ^= st >> 7, st ^= st << 17, (float)((st >> 40) / 16777216.0))
  int edge = radius + 2;
  for (int64_t c = 0; c < count; c++) {
    float x = edge + RND() * (nx - 2 * edge - 1), z = edge + RND() * (nz - 2 * edge - 1); int64_t i0 = (int64_t)z * nx + (int64_t)x;
    if (base[i0] || RND() > rain[i0]) continue;
    float dx = 0, dz = 0, v = 1, w = 1, sed = 0;
    for (int s = 0; s < life; s++) {
      int ix = (int)x, iz = (int)z; float fx = x - ix, fz = z - iz; int64_t i = (int64_t)iz * nx + ix;
      float a = h[i], b = h[i + 1], e = h[i + nx], f = h[i + nx + 1], gx = (b - a) * (1 - fz) + (f - e) * fz, gz = (e - a) * (1 - fx) + (f - b) * fx, hh = (a * (1 - fx) + b * fx) * (1 - fz) + (e * (1 - fx) + f * fx) * fz;
      dx = dx * inertia - gx * (1 - inertia); dz = dz * inertia - gz * (1 - inertia); float l = sqrtf(dx * dx + dz * dz); if (l < 1e-6f) break; dx /= l; dz /= l;
      float X = x + dx, Z = z + dz; if (X < edge || Z < edge || X >= nx - edge || Z >= nz - edge) break;
      int jx = (int)X, jz = (int)Z; float gx2 = X - jx, gz2 = Z - jz; int64_t j = (int64_t)jz * nx + jx;
      float nh = (h[j] * (1 - gx2) + h[j + 1] * gx2) * (1 - gz2) + (h[j + nx] * (1 - gx2) + h[j + nx + 1] * gx2) * gz2, dh = nh - hh;
      float cap = fmaxf(-dh / cell, 0.004f) * v * w * cap_k;
      if (sed > cap || dh > 0 || base[j]) {
        float put = dh > 0 ? fminf(dh, sed) : (sed - cap) * drop; if (base[j]) put = sed * 0.5f; sed -= put;
        h[i] += put * (1 - fx) * (1 - fz); h[i + 1] += put * fx * (1 - fz); h[i + nx] += put * (1 - fx) * fz; h[i + nx + 1] += put * fx * fz;
        if (base[j]) break;
      } else {
        float dig = fminf((cap - sed) * take * soft[i], -dh); for (int q = 0; q < bn; q++) h[i + bo[q]] -= dig * bw[q]; sed += dig;
      }
      v = sqrtf(fmaxf(0.01f, v * v * 0.92f - dh * 0.6f)); if (v > 6) v = 6; w *= 1 - evap; x = X; z = Z;
    }
  }
}

/* How high rivers stand, from the mouths upwards: under their banks by `freeboard`, never lower than what they run into. */
void stand(float *lev, int64_t k, const int32_t *order, const int32_t *recv, const float *surface, const float *freeboard, const uint8_t *lake) {
  for (int64_t c = 0; c < k; c++) {
    int32_t i = order[c], r = recv[i]; if (r == i) continue;
    float want = lake[i] ? surface[i] : surface[i] - freeboard[i]; lev[i] = want > lev[r] ? want : lev[r];
  }
}

/* Which valley a cell drains into. A valley is what one stem gathers between two confluences that matter. */
int basins(int32_t *lab, int64_t n, const int32_t *recv, const int32_t *order, int64_t k, const float *area, float least) {
  int next = 0; for (int64_t i = 0; i < n; i++) lab[i] = 0;
  for (int64_t c = 0; c < k; c++) {
    int32_t i = order[c], r = recv[i];
    if (r == i || (area[i] > least && area[i] < 0.62f * area[r]) || !lab[r]) lab[i] = ++next; else lab[i] = lab[r];
  }
  return next;
}
