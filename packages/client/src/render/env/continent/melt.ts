import * as THREE from 'three';
import { thrift } from '../../materials/index.ts';

/** How molten rock and the black rock it leaves behind are painted: shared by streams of it (lava.ts), by lakes of it (water.ts) and by the ground beside them. */

/** Rafts of crust as one tile of 8 x 8 of them: how far to the nearest crack (r), which raft (g), rough and smooth unevenness (b, a). */
const N = 256, RAFTS = 8;
let made: THREE.DataTexture | null = null;
export function rafts(): THREE.DataTexture {
  if (made) return made;
  const out = new Uint8Array(N * N * 4), px = new Float32Array(RAFTS * RAFTS), pz = new Float32Array(RAFTS * RAFTS), id = new Float32Array(RAFTS * RAFTS);
  let seed = 4711; const r = (): number => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < px.length; i++) { px[i] = 0.08 + 0.84 * r(); pz[i] = 0.08 + 0.84 * r(); id[i] = r(); }
  /** Unevenness that fits the tile: four lattices over one another. */
  const lattice = [8, 16, 32, 64].map((n) => ({ n, v: Float32Array.from({ length: n * n }, r) }));
  const value = (u: number, v: number, from: number, to: number): number => {
    let sum = 0, all = 0;
    for (let o = from; o < to; o++) { const { n, v: g } = lattice[o]!, x = u * n, z = v * n, i = Math.floor(x), j = Math.floor(z), a = x - i, b = z - j, sa = a * a * (3 - 2 * a), sb = b * b * (3 - 2 * b), k = 0.5 ** (o - from), at = (p: number, q: number): number => g[((q % n) * n) + (p % n)]!; sum += k * ((at(i, j) * (1 - sa) + at(i + 1, j) * sa) * (1 - sb) + (at(i, j + 1) * (1 - sa) + at(i + 1, j + 1) * sa) * sb); all += k; }
    return sum / all;
  };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    // Pulled about a little, so that no raft has straight sides.
    const u = i / N, v = j / N, fx = (u + (value(u, v, 1, 3) - 0.5) * 0.055) * RAFTS, fz = (v + (value(v, u, 1, 3) - 0.5) * 0.055) * RAFTS, cx = Math.floor(fx), cz = Math.floor(fz);
    let best = 9, bx = 0, bz = 0, own = 0, ox = 0, oz = 0;
    for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { const k = ((cz + q + RAFTS) % RAFTS) * RAFTS + ((cx + p + RAFTS) % RAFTS), dx = cx + p + px[k]! - fx, dz = cz + q + pz[k]! - fz, d = dx * dx + dz * dz; if (d < best) { best = d; bx = dx; bz = dz; own = k; ox = p; oz = q; } }
    let edge = 9;
    for (let q = oz - 1; q <= oz + 1; q++) for (let p = ox - 1; p <= ox + 1; p++) { const k = ((cz + q + 2 * RAFTS) % RAFTS) * RAFTS + ((cx + p + 2 * RAFTS) % RAFTS), dx = cx + p + px[k]! - fx, dz = cz + q + pz[k]! - fz, ex = dx - bx, ez = dz - bz, l = ex * ex + ez * ez; if (l > 1e-5) edge = Math.min(edge, ((bx + dx) * ex + (bz + dz) * ez) / (2 * Math.sqrt(l))); }
    const o = (j * N + i) * 4; out[o] = Math.min(255, edge * 2 * 255); out[o + 1] = id[own]! * 255; out[o + 2] = value(u, v, 2, 4) * 255; out[o + 3] = Math.max(0, Math.min(255, (value(u, v, 0, 3) - 0.5) * 1.7 * 255 + 128));
  }
  const t = new THREE.DataTexture(out, N, N, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = thrift.on ? 1 : 4; t.needsUpdate = true;
  return (made = t);
}

/** After GROUND_GLSL. The rock beside the lava and the crust on it are one, so that nobody sees where the one ends and the other begins. */
export const BASALT_GLSL = /* glsl */`
vec3 basalt( Surf s, float wide ) { return mix( vec3( 0.0105, 0.0095, 0.0105 ), vec3( 0.050, 0.0435, 0.0435 ), s.h ) * ( 0.74 + 0.52 * wide ); }
/** From dull red to nearly white, as it gets hotter. */
vec3 ember( float t ) { return mix( mix( vec3( 0.20, 0.012, 0.002 ), vec3( 0.86, 0.135, 0.010 ), smoothstep( 0.0, 0.42, t ) ), vec3( 1.0, 0.56, 0.13 ), smoothstep( 0.46, 1.0, t ) ); }
`;

/**
 * What one sees of it at one point, for streams and for lakes. `p` where in the world, `q` the same on the raft that drifts with it (its x along the
 * stream), `shore` metres in from the bank, `rim` how wide the crust along the bank stands still, `crust` 0 open to 1 closed, `fall` rise over run.
 */
export const MELT_GLSL = /* glsl */`
${BASALT_GLSL}
uniform sampler2D uRafts;
struct Melt { vec3 col; vec3 glow; vec3 slope; float gloss; };
Melt melt( vec2 p, vec2 q, float shore, float rim, float crust, float fall, float dist ) {
  float near_ = 1.0 - smoothstep( 60.0, 220.0, dist );
  // Rafts longer than wide, and pulled about by the stream: no two of one size next to each other.
  float far_ = texture2D( uRafts, q / 88.0 + 0.41 ).a; vec2 bent = q + ( vec2( far_, texture2D( uRafts, q.yx / 74.0 + 0.17 ).a ) - 0.5 ) * 9.0;
  vec4 big = texture2D( uRafts, bent / vec2( 41.0, 27.0 ) ), small = texture2D( uRafts, q / 9.0 + 0.37 ), still = texture2D( uRafts, p / 15.0 + 0.71 );
  float slow = texture2D( uRafts, q / 170.0 + 0.2 ).a * 0.55 + texture2D( uRafts, p / 230.0 + 0.6 ).a * 0.45, rag = texture2D( uRafts, p / 47.0 ).a, steep = smoothstep( 0.22, 0.62, fall );
  // Whole stretches of it lie closed, others open, and they come along with it.
  float shut = clamp( 0.20 + 0.74 * crust + ( slow - 0.5 ) * 1.7 - steep * 0.55, 0.0, 1.0 );
  float in_ = shore - rim + ( rag - 0.5 ) * ( 5.0 + 2.2 * rim ) * smoothstep( 0.0, 3.0, shore + rim ) + ( still.a - 0.5 ) * 1.6 * near_, soft = 0.10 + dist * 0.004;
  float held = 1.0 - smoothstep( - soft, soft, in_ );
  // ── What drifts: rafts, wide apart where it is open, a net of cracks where it is closed. Between them and the banks it never heals. ──
  // Some cracks gape and some are all but closed.
  float gap = max( mix( 0.56, 0.05, smoothstep( 0.0, 0.85, shut ) ) * ( 0.35 + 1.25 * smoothstep( 0.22, 0.78, far_ ) ), ( 1.0 - smoothstep( 0.1, 1.6, in_ ) ) * 0.46 * ( 0.35 + far_ ) ), sharp = mix( 0.055, 0.022, 1.0 - smoothstep( 4.0, 30.0, dist ) ) + dist * 0.0011;
  // From close by a finer grain in it, or its edges would swim before one's eyes.
  float by = 1.0 - smoothstep( 9.0, 34.0, dist ); vec4 grain = by > 0.0 ? texture2D( uRafts, q / 2.3 + 0.13 ) : vec4( 0.5 );
  float edge = big.r + ( small.a - 0.5 ) * 0.26 + by * ( ( grain.a - 0.5 ) * 0.13 + ( grain.b - 0.5 ) * 0.05 ), skin = smoothstep( gap, gap + sharp, edge );
  // Broken small where it hurries.
  float shard = smoothstep( gap * 0.55 + 0.04, gap * 0.55 + 0.04 + sharp * 1.6, small.r + ( big.a - 0.5 ) * 0.3 );
  skin *= mix( 1.0, shard, smoothstep( 0.05, 0.6, steep + 0.35 * ( 1.0 - shut ) ) );
  // Down a face it runs in strands along the drop, whole at the lip; further down they part, and pieces of the skin come down between them.
  float drop = smoothstep( 0.55, 0.95, fall ), thread = texture2D( uRafts, vec2( q.x / 90.0 + 0.5, q.y / 9.0 ) ).a * 0.55 + texture2D( uRafts, vec2( q.x / 64.0, q.y / 3.1 ) ).a * 0.45;
  float gob = smoothstep( 0.30, 0.36 + sharp, texture2D( uRafts, vec2( q.x / 19.0, q.y / 11.0 ) + 0.3 ).r ) * smoothstep( 0.42, 0.62, texture2D( uRafts, vec2( q.x / 43.0, q.y / 23.0 ) ).a ), rope = thread;
  skin = mix( skin, max( smoothstep( 0.50, 0.53 + sharp, thread ), gob ), drop );
  // ── Heat: whitest in the middle of what is open, and in the middle of the stream. ──
  float heat = clamp( ( gap - edge ) / max( gap, 0.12 ), 0.0, 1.0 ) * 0.75 + ( small.a - 0.5 ) * 0.55 + smoothstep( 0.5, 7.0, in_ ) * 0.24 - 0.30 * shut + by * ( ( grain.a - 0.5 ) * 0.34 - 0.20 * ( 1.0 - smoothstep( 0.0, 0.10, grain.r ) ) * ( 1.0 - drop ) ) + drop * ( 0.52 - rope ) * 1.7;
  vec3 hot = ember( clamp( heat, 0.06, 1.0 ) );
  vec3 glow = hot * ( 1.0 - skin );
  // The rims of the rafts are still red.
  glow += vec3( 0.34, 0.024, 0.003 ) * skin * ( 1.0 - smoothstep( gap, gap + 0.24, edge ) ) * ( 0.35 + 0.65 * big.g ) * ( 1.0 - 0.8 * shut );
  // ── What stands: the land's own black rock, a few cracks in it, and a lip that glows where the stream gnaws at it. ──
  Surf a = groundFlat( GR_CRUST, held > 0.5 ? p : q * 0.55 );
  float seam = ( 1.0 - smoothstep( 0.03, 0.11 + dist * 0.001, still.r ) ) * smoothstep( - 4.5 - rim, 0.0, in_ ), lip = smoothstep( - 0.55, 0.0, in_ );
  glow = mix( glow, vec3( 0.62, 0.060, 0.006 ) * max( seam * smoothstep( 0.45, 0.62, rag * 0.6 + still.b * 0.5 ), lip * 0.8 ) * ( 0.5 + 0.5 * still.g ), held );
  Melt m;
  vec3 raft = basalt( a, 0.1 + 1.1 * big.g ) * ( 0.88 + 0.5 * smoothstep( gap + 0.02, gap + 0.10, edge ) * ( 1.0 - smoothstep( gap + 0.10, gap + 0.30, edge ) ) );
  m.col = mix( raft * ( 0.25 + 0.75 * skin ), basalt( a, 0.3 + 0.7 * rag ), held );
  // Crust stands higher than what runs past it.
  m.col *= 1.0 - 0.45 * held * lip;
  m.glow = glow; m.slope = a.slope * max( skin, held ) * near_; m.gloss = 0.5 * max( skin, held );
  return m;
}
`;
