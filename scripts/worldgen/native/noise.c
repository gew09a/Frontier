/* Gradient noise and its sums. The same seed gives the same land on every machine: integers for the
 * lattice, plain doubles for the rest, no fast-math anywhere. */
#include "native.h"

static inline uint32_t mix32(uint32_t h) { h ^= h >> 16; h *= 0x7feb352dU; h ^= h >> 15; h *= 0x846ca68bU; h ^= h >> 16; return h; }
uint32_t hash2(int32_t x, int32_t z, uint32_t seed) { return mix32((uint32_t)x * 0x9E3779B1U ^ mix32((uint32_t)z * 0x85EBCA77U ^ seed * 0xC2B2AE3DU)); }

static const double GX[16] = {1, 0.923880, 0.707107, 0.382683, 0, -0.382683, -0.707107, -0.923880, -1, -0.923880, -0.707107, -0.382683, 0, 0.382683, 0.707107, 0.923880};
static const double GZ[16] = {0, 0.382683, 0.707107, 0.923880, 1, 0.923880, 0.707107, 0.382683, 0, -0.382683, -0.707107, -0.923880, -1, -0.923880, -0.707107, -0.382683};
static inline double grad(int32_t ix, int32_t iz, double fx, double fz, uint32_t seed) { uint32_t g = hash2(ix, iz, seed) & 15; return GX[g] * fx + GZ[g] * fz; }

/* About -1..1. */
double gnoise(double x, double z, uint32_t seed) {
  double flx = floor(x), flz = floor(z), fx = x - flx, fz = z - flz;
  int32_t ix = (int32_t)flx, iz = (int32_t)flz;
  double u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fz * fz * fz * (fz * (fz * 6 - 15) + 10);
  double a = grad(ix, iz, fx, fz, seed), b = grad(ix + 1, iz, fx - 1, fz, seed), c = grad(ix, iz + 1, fx, fz - 1, seed), d = grad(ix + 1, iz + 1, fx - 1, fz - 1, seed);
  return 1.5 * (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v);
}

/* mode 0: plain sum. 1: ridged, 0..1, sharp crests. 2: billows, 0..1, round tops and sharp folds. */
void fbm_at(float *out, const float *xs, const float *zs, int64_t n, uint32_t seed, double wave, int oct, double gain, double lac, int mode) {
  for (int64_t i = 0; i < n; i++) {
    double f = 1.0 / wave, a = 1, sum = 0, norm = 0, weight = 1;
    for (int o = 0; o < oct; o++) {
      double v = gnoise(xs[i] * f + o * 17.31, zs[i] * f - o * 9.73, seed + (uint32_t)o * 101U);
      if (mode == 1) { v = 1 - fabs(v); v *= v; v *= weight; weight = v * 1.6; if (weight > 1) weight = 1; }
      else if (mode == 2) v = fabs(v);
      sum += v * a; norm += a; a *= gain; f *= lac;
    }
    out[i] = (float)(sum / norm);
  }
}

/* For every point: distance to a set of polylines, and the value carried along the nearest one.
 * segs: ax az av bx bz bv, nseg rows. Beyond `far` nothing is written. */
void seg_field(float *dist, float *val, const float *xs, const float *zs, int64_t n, const float *segs, int nseg, float far) {
  for (int64_t i = 0; i < n; i++) {
    float best = far * far, bv = 0; int hit = 0;
    float x = xs[i], z = zs[i];
    for (int s = 0; s < nseg; s++) {
      const float *g = segs + s * 6;
      float dx = g[3] - g[0], dz = g[4] - g[1], l2 = dx * dx + dz * dz;
      float t = l2 > 0 ? ((x - g[0]) * dx + (z - g[1]) * dz) / l2 : 0; if (t < 0) t = 0; else if (t > 1) t = 1;
      float ox = x - g[0] - dx * t, oz = z - g[1] - dz * t, d2 = ox * ox + oz * oz;
      if (d2 < best) { best = d2; bv = g[2] + (g[5] - g[2]) * t; hit = 1; }
    }
    dist[i] = hit ? sqrtf(best) : far; val[i] = bv;
  }
}

/* Pins: x z v0..v(k-1); inverse fourth power with a soft middle, as in Briarvale's relief. */
void pins_field(float *out, const float *xs, const float *zs, int64_t n, const float *pins, int npin, int k, double soft) {
  double acc[8];
  for (int64_t i = 0; i < n; i++) {
    double sum = 0; for (int q = 0; q < k; q++) acc[q] = 0;
    for (int p = 0; p < npin; p++) {
      const float *g = pins + p * (k + 2);
      double dx = xs[i] - g[0], dz = zs[i] - g[1], d2 = dx * dx + dz * dz + soft * soft, w = 1 / (d2 * d2);
      for (int q = 0; q < k; q++) acc[q] += w * g[2 + q];
      sum += w;
    }
    for (int q = 0; q < k; q++) out[i * k + q] = (float)(acc[q] / sum);
  }
}
