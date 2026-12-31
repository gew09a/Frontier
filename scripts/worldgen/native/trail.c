#include "native.h"

/* The way feet find up a slope. Unlike a road it is not built, so it has to take what the hill offers: it climbs aslant as steeply as is still comfortable, is
 * loath to turn where the ground is steep and turns on a ledge instead, and keeps out from under walls. One goes in sixteen directions and remembers which.
 * h, extra (what a metre costs beyond the plain one; 1e6 and more: shut); returns the number of cells written to out, from the end to the beginning. */
static const int TX[16] = {1, 2, 1, 1, 0, -1, -1, -2, -1, -2, -1, -1, 0, 1, 1, 2}, TZ[16] = {0, 1, 1, 2, 1, 2, 1, 1, 0, -1, -1, -2, -1, -2, -1, -1};
static inline float held(float v, float a, float b) { return v < a ? a : v > b ? b : v; }
int trail(const float *h, const float *extra, int nx, int nz, float cell, int from, int to, float grade, int32_t *out) {
  int64_t n = (int64_t)nx * nz * 16; float *g = malloc(n * 4); int32_t *prev = malloc(n * 4); for (int64_t i = 0; i < n; i++) g[i] = 1e18f;
  Heap q; heap_init(&q, 1 << 18); int32_t end = -1;
  for (int d = 0; d < 16; d++) { int32_t s = from * 16 + d; g[s] = 0; prev[s] = -1; heap_push(&q, 0, s); }
  while (q.n) {
    Item it = heap_pop(&q); int32_t s = it.i; if (it.k > g[s]) continue; int32_t i = s >> 4; int d0 = s & 15, x = i % nx, z = i / nx; if (i == to) { end = s; break; }
    if (x < 2 || z < 2 || x >= nx - 2 || z >= nz - 2) continue;
    float gx = (h[i + 1] - h[i - 1]) / (2 * cell), gz = (h[i + nx] - h[i - nx]) / (2 * cell), steep = sqrtf(gx * gx + gz * gz), bend = 1.0f + 16.0f * held((steep - 0.2f) / 0.5f, 0, 1.6f);
    for (int t = -2; t <= 2; t++) {
      int d = (d0 + t) & 15; int32_t j = (z + TZ[d]) * nx + x + TX[d]; if (extra[j] >= 1e6f) continue;
      float len = cell * sqrtf((float)(TX[d] * TX[d] + TZ[d] * TZ[d])), up = fabsf(h[j] - h[i]) / len; if (up > 0.62f) continue;
      float across = fabsf(gx * TZ[d] - gz * TX[d]) * cell / len, c = 1 + (up / grade) * (up / grade) + 0.5f * (extra[i] + extra[j]);
      if (up > 0.36f) c += 60 * (up - 0.36f);
      c += across < 0.45f ? 0 : across < 1 ? 1.1f * (across - 0.45f) : 0.6f + 3 * (across - 1);
      float ng = g[s] + c * len + abs(t) * bend; int32_t v = j * 16 + d; if (ng < g[v]) { g[v] = ng; prev[v] = s; heap_push(&q, ng, v); }
    }
  }
  int k = 0; for (int32_t s = end; s >= 0; s = prev[s]) out[k++] = s >> 4;
  free(g); free(prev); free(q.a); return k;
}
