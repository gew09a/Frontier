/* Ways across the land: whose country a cell is, and where a road goes. */
#include "native.h"

/* Every cell to the seed that reaches it first. cost: metres-worth per metre in a cell. labels: >0 at seeds, -1 closed. */
void claim(int32_t *label, float *dist, const float *cost, int nx, int nz) {
  int64_t n = (int64_t)nx * nz; Heap q; heap_init(&q, n / 2 + 1024);
  for (int64_t i = 0; i < n; i++) { dist[i] = label[i] > 0 ? 0 : 1e18f; if (label[i] > 0) heap_push(&q, 0, (int32_t)i); }
  while (q.n) {
    Item it = heap_pop(&q); int32_t i = it.i; if (it.k > dist[i]) continue; int x = i % nx, z = i / nx;
    for (int d = 0; d < 8; d++) {
      int X = x + DX8[d], Z = z + DZ8[d]; if (X < 0 || Z < 0 || X >= nx || Z >= nz) continue; int32_t j = Z * nx + X; if (label[j] < 0) continue;
      float nd = it.k + DL8[d] * 0.5f * (cost[i] + cost[j]); if (nd < dist[j]) { dist[j] = nd; label[j] = label[i]; heap_push(&q, nd, j); }
    }
  }
  free(q.a);
}

/* Cheapest road between two cells. Steps go as far as a knight and further, so that a road can take a hill at an angle.
 * h: ground; extra: cost of a metre there beyond the plain one (water, bog, a cliff's foot; negative-free); used: 1 where a road
 * already runs (cheap). grade: rise over run that is still comfortable. Returns the number of cells written to out. */
static const int KX[24] = {1, 1, 0, -1, -1, -1, 0, 1, 2, 1, -1, -2, -2, -1, 1, 2, 3, 1, -1, -3, -3, -1, 1, 3};
static const int KZ[24] = {0, 1, 1, 1, 0, -1, -1, -1, 1, 2, 2, 1, -1, -2, -2, -1, 1, 3, 3, 1, -1, -3, -3, -1};
int road(const float *h, const float *extra, const uint8_t *used, int nx, int nz, float cell, int from, int to, float grade, float cheap, int32_t *out) {
  int64_t n = (int64_t)nx * nz; float *g = malloc(n * 4); int32_t *prev = malloc(n * 4); for (int64_t i = 0; i < n; i++) g[i] = 1e18f;
  Heap q; heap_init(&q, 1 << 18); int tx = to % nx, tz = to / nx; g[from] = 0; prev[from] = from; heap_push(&q, 0, from); int found = 0;
  #define GUESS(X, Z) (cheap * cell * sqrtf((float)((X - tx) * (X - tx) + (Z - tz) * (Z - tz))))
  while (q.n) {
    Item it = heap_pop(&q); int32_t i = it.i; int x = i % nx, z = i / nx; if (it.k > g[i] + GUESS(x, z) + 1e-2f) continue; if (i == to) { found = 1; break; }
    for (int d = 0; d < 24; d++) {
      int X = x + KX[d], Z = z + KZ[d]; if (X < 1 || Z < 1 || X >= nx - 1 || Z >= nz - 1) continue; int32_t j = Z * nx + X;
      if (extra[j] >= 1e6f) continue;
      float len = cell * sqrtf((float)(KX[d] * KX[d] + KZ[d] * KZ[d])), s = fabsf(h[j] - h[i]) / len;
      /* Up to the comfortable grade a slope costs a little; beyond, soon more than any way round. */
      float c = 1 + 1.6f * s / grade; if (s > grade) { float o = (s - grade) / grade; c += 14 * o + 34 * o * o; }
      float mid = extra[(z + KZ[d] / 2) * nx + x + KX[d] / 2]; if (mid >= 1e6f) continue;
      c += 0.5f * (extra[j] + mid); if (used[i] && used[j]) c = cheap + (s > grade ? 4 * (s - grade) / grade : 0);
      float ng = g[i] + c * len; if (ng < g[j]) { g[j] = ng; prev[j] = i; heap_push(&q, ng + GUESS(X, Z), j); }
    }
  }
  int k = 0; if (found) { int32_t i = to; while (i != from) { out[k++] = i; i = prev[i]; } out[k++] = from; }
  free(g); free(prev); free(q.a); return k;
}

/* What feet can reach from `from`: rise over run at most `climb` between neighbours, water at most wade deep. 2 m or so per cell tells most. */
int64_t reach(const float *h, const uint8_t *closed, uint8_t *seen, int nx, int nz, float cell, int from, float climb) {
  int64_t n = (int64_t)nx * nz, k = 0, head = 0; int32_t *q = malloc(n * 4); memset(seen, 0, n); q[k++] = from; seen[from] = 1;
  while (head < k) {
    int32_t i = q[head++]; int x = i % nx, z = i / nx;
    for (int d = 0; d < 8; d++) { int X = x + DX8[d], Z = z + DZ8[d]; if (X < 0 || Z < 0 || X >= nx || Z >= nz) continue; int32_t j = Z * nx + X; if (seen[j] || closed[j]) continue; if (h[j] - h[i] > climb * cell * DL8[d]) continue; seen[j] = 1; q[k++] = j; }
  }
  free(q); return k;
}
