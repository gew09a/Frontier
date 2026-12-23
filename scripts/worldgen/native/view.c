/* A window on the land: one ray per pixel over the ground the game uses. Good enough to judge a valley by. */
#include "native.h"

typedef struct { const float *h, *w; const uint8_t *rgb; int n; float x0, z0, step; } Sheet;
static inline float at(const Sheet *s, const float *a, float x, float z, int *in) {
  float gx = (x - s->x0) / s->step, gz = (z - s->z0) / s->step; if (gx < 0 || gz < 0 || gx >= s->n - 1 || gz >= s->n - 1) { *in = 0; return 0; }
  *in = 1; int c = (int)gx, r = (int)gz; float u = gx - c, v = gz - r; const float *p = a + (int64_t)r * s->n + c;
  return u >= v ? p[0] + (p[1] - p[0]) * u + (p[s->n + 1] - p[1]) * v : p[0] + (p[s->n + 1] - p[s->n]) * u + (p[s->n] - p[0]) * v;
}
/* near: a fine sheet around the eye; far: the whole land. rgb: colour per corner of the far sheet and of the near one. */
void view(uint8_t *out, int W, int H, const float *nh, const float *nw, const uint8_t *nc, int nn, float nx, float nz, float ns, const float *fh, const float *fw, const uint8_t *fc, int fn, float fx, float fz, float fs,
          float ex, float ey, float ez, float yaw, float pitch, float fov) {
  Sheet a = {nh, nw, nc, nn, nx, nz, ns}, b = {fh, fw, fc, fn, fx, fz, fs}; float f = 0.5f * W / tanf(fov * 0.5f), sy = sinf(yaw), cy = cosf(yaw), sp = sinf(pitch), cp = cosf(pitch), sun[3] = {-0.52f, 0.62f, 0.58f};
  for (int j = 0; j < H; j++) for (int i = 0; i < W; i++) {
    float rx = (i + 0.5f - W * 0.5f) / f, ry = -(j + 0.5f - H * 0.5f) / f, l = sqrtf(rx * rx + ry * ry + 1); rx /= l; ry /= l; float rz = 1 / l;
    float dy = ry * cp + rz * sp, fwd = rz * cp - ry * sp, dx = fwd * sy + rx * cy * -1, dz = fwd * cy + rx * sy; float t = 0.5f, lt = 0, col[3] = {214, 196, 170}; float sky = dy > 0 ? dy : 0; col[0] = 235 - 90 * sky; col[1] = 215 - 95 * sky; col[2] = 200 - 115 * sky; int hit = 0, wet = 0;
    for (int k = 0; k < 1500 && t < 9000; k++) {
      float x = ex + dx * t, y = ey + dy * t, z = ez + dz * t; int in; const Sheet *s = &a; float h = at(&a, nh, x, z, &in); if (!in) { s = &b; h = at(&b, fh, x, z, &in); if (!in) break; }
      float w = at(s, s->w, x, z, &in); float top = w > h ? w : h;
      if (y < top) { float lo = lt, hi = t; for (int q = 0; q < 9; q++) { float m = 0.5f * (lo + hi), X = ex + dx * m, Z = ez + dz * m; h = at(s, s->h, X, Z, &in); if (!in) break; w = at(s, s->w, X, Z, &in); if (ey + dy * m < (w > h ? w : h)) hi = m; else lo = m; } t = hi; hit = 1; wet = w > h;
        float X = ex + dx * t, Z = ez + dz * t, e = s->step * 0.6f, g = at(s, s->h, X + e, Z, &in) - at(s, s->h, X - e, Z, &in), q = at(s, s->h, X, Z + e, &in) - at(s, s->h, X, Z - e, &in); float nX = -g / (2 * e), nZ = -q / (2 * e), nl = sqrtf(nX * nX + nZ * nZ + 1), lit = (nX * sun[0] + sun[1] + nZ * sun[2]) / nl;
        if (wet) lit = 0.75f; if (lit < 0) lit = 0;
        int c = (int)((X - s->x0) / s->step + 0.5f), r = (int)((Z - s->z0) / s->step + 0.5f); const uint8_t *p = s->rgb + 3 * ((int64_t)r * s->n + c); float shade = 0.38f + 0.85f * lit; for (int d = 0; d < 3; d++) col[d] = p[d] * shade; if (wet) { float dep = w - h; float m = dep > 2 ? 1 : 0.45f + dep * 0.27f; float sea[3] = {150, 118, 72}; if (p[2] > 200 && p[0] < 60) { sea[0] = 40; sea[1] = 110; sea[2] = 255; } for (int d = 0; d < 3; d++) col[d] = col[d] * (1 - m) + sea[d] * m; }
        break; }
      lt = t; float gap = y - top; float st = gap * 0.45f; float least = 0.25f + t * 0.0022f; t += st < least ? least : st > 60 ? 60 : st;
    }
    if (hit) { float fog = 1 - expf(-t / 5200); float haze[3] = {226, 204, 186}; for (int d = 0; d < 3; d++) col[d] = col[d] * (1 - fog) + haze[d] * fog; }
    for (int d = 0; d < 3; d++) out[3 * ((int64_t)j * W + i) + d] = (uint8_t)(col[d] < 0 ? 0 : col[d] > 255 ? 255 : col[d]);
  }
}
