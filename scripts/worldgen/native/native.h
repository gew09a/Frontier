#ifndef WORLDGEN_NATIVE_H
#define WORLDGEN_NATIVE_H
#include <math.h>
#include <stdint.h>
#include <stdlib.h>
#include <string.h>

uint32_t hash2(int32_t x, int32_t z, uint32_t seed);
double gnoise(double x, double z, uint32_t seed);

/* A heap of (key, cell). Ties go to the lower cell, so the order never depends on how the heap was built. */
typedef struct { float k; int32_t i; } Item;
typedef struct { Item *a; int64_t n, cap; } Heap;
static inline int before(Item p, Item q) { return p.k < q.k || (p.k == q.k && p.i < q.i); }
static inline void heap_init(Heap *h, int64_t cap) { h->a = malloc(sizeof(Item) * cap); h->n = 0; h->cap = cap; }
static inline void heap_push(Heap *h, float k, int32_t i) {
  if (h->n == h->cap) { h->cap *= 2; h->a = realloc(h->a, sizeof(Item) * h->cap); }
  int64_t c = h->n++; Item v = {k, i};
  while (c > 0) { int64_t p = (c - 1) >> 1; if (!before(v, h->a[p])) break; h->a[c] = h->a[p]; c = p; }
  h->a[c] = v;
}
static inline Item heap_pop(Heap *h) {
  Item top = h->a[0], v = h->a[--h->n]; int64_t c = 0;
  for (;;) { int64_t l = 2 * c + 1; if (l >= h->n) break; if (l + 1 < h->n && before(h->a[l + 1], h->a[l])) l++; if (!before(h->a[l], v)) break; h->a[c] = h->a[l]; c = l; }
  h->a[c] = v; return top;
}

static const int DX8[8] = {1, 1, 0, -1, -1, -1, 0, 1}, DZ8[8] = {0, 1, 1, 1, 0, -1, -1, -1};
static const float DL8[8] = {1.f, 1.41421356f, 1.f, 1.41421356f, 1.f, 1.41421356f, 1.f, 1.41421356f};
#endif
