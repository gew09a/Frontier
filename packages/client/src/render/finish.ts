import * as THREE from 'three';
import { airNow, createAirPass } from './airPass.ts';
import { light } from './materials/lightSet.ts';
import { PAINTED, style } from './materials/look.ts';

/**
 * What happens to a picture after it is drawn: shade gathers where things meet, light bleeds from
 * fire and windows, and the whole is graded cold in the shadows and a little darker at the edges.
 *
 * The scene is drawn into a texture exactly as it would be drawn on screen, in display space. So
 * paint, fog and blending look the same with and without this, and a machine that is too slow for
 * it loses the finish and nothing else.
 */
export interface Finish {
  render(scene: THREE.Scene, camera: THREE.Camera): void;
  setSize(width: number, height: number): void;
  readonly look: FinishLook;
  dispose(): void;
}
export interface FinishLook {
  /** 0..1 each: gathered shade, bleeding light, cold shadows and contrast, darkness at the edges. */
  shade: number; bloom: number; grade: number; edges: number;
}

const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }';

/** Obscurance from the depth of the picture alone. Two reaches: the crack under a crate, and the foot of a wall. */
const SHADE = /* glsl */`
varying vec2 vUv;
uniform highp sampler2D tDepth;
uniform mat4 uInverse;
uniform vec2 uTexel;
uniform float uScale;
/** Metres to the furthest thing that keeps light away. */
uniform float uReach;
vec3 at( vec2 uv ) { vec4 p = uInverse * vec4( vec3( uv, texture2D( tDepth, uv ).r ) * 2.0 - 1.0, 1.0 ); return p.xyz / p.w; }
void main() {
  vec3 p = at( vUv );
  float far = -p.z;
  if ( far > 70.0 ) { gl_FragColor = vec4( 1.0 ); return; }
  // The nearer neighbour on each side lies on the same surface; across an edge the other one would not.
  vec3 l = p - at( vUv - vec2( uTexel.x, 0.0 ) ), r = at( vUv + vec2( uTexel.x, 0.0 ) ) - p, d = p - at( vUv - vec2( 0.0, uTexel.y ) ), u = at( vUv + vec2( 0.0, uTexel.y ) ) - p;
  vec3 n = normalize( cross( abs( l.z ) < abs( r.z ) ? l : r, abs( d.z ) < abs( u.z ) ? d : u ) );
  float turn = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ) * 6.2832, sum = 0.0;
  for ( int i = 0; i < 12; i ++ ) {
    float k = ( float( i ) + 0.5 ) / 12.0, a = turn + float( i ) * 2.39996, reach = mix( 0.12, uReach, k * k );
    vec2 o = vec2( cos( a ), sin( a ) ) * min( reach * uScale / far, 0.16 );
    vec3 v = at( vUv + o * vec2( uTexel.x / uTexel.y, 1.0 ) ) - p;
    float vv = dot( v, v ), near = max( 1.0 - vv / ( reach * reach * 2.2 + 0.02 ), 0.0 );
    sum += max( dot( v, n ) * inversesqrt( vv + 1e-4 ) - 0.10 - far * 0.0015, 0.0 ) * near;
  }
  float shade = clamp( 1.0 - sum * 2.3 / 12.0, 0.0, 1.0 );
  gl_FragColor = vec4( mix( shade, 1.0, smoothstep( 35.0, 70.0, far ) ), clamp( far / 80.0, 0.0, 1.0 ), 0.0, 1.0 );
}`;

const SMOOTH = /* glsl */`
varying vec2 vUv;
uniform sampler2D tShade;
uniform vec2 uStep;
void main() {
  vec2 c = texture2D( tShade, vUv ).rg;
  float sum = c.r, w = 1.0;
  for ( int i = -3; i <= 3; i ++ ) if ( i != 0 ) {
    vec2 s = texture2D( tShade, vUv + uStep * float( i ) ).rg;
    float k = exp( - abs( s.g - c.g ) * 160.0 / ( 0.06 + c.g ) ) * ( 1.0 - abs( float( i ) ) * 0.2 );
    sum += s.r * k; w += k;
  }
  gl_FragColor = vec4( sum / w, c.g, 0.0, 1.0 );
}`;

const BRIGHT = /* glsl */`
varying vec2 vUv;
uniform sampler2D tMap;
uniform vec2 uTexel;
vec3 pick( vec2 o ) {
  vec3 c = texture2D( tMap, vUv + o * uTexel ).rgb;
  float m = max( c.r, max( c.g, c.b ) ), warm = clamp( ( c.r - c.b ) * 1.6, 0.0, 1.0 );
  // A grey sky is bright and not a light. Fire is.
  return c * smoothstep( mix( 0.97, 0.66, warm ), 1.05, m );
}
void main() { gl_FragColor = vec4( ( pick( vec2( -1.0 ) ) + pick( vec2( 1.0, -1.0 ) ) + pick( vec2( -1.0, 1.0 ) ) + pick( vec2( 1.0 ) ) ) * 0.25, 1.0 ); }`;

const DOWN = /* glsl */`
varying vec2 vUv;
uniform sampler2D tMap;
uniform vec2 uTexel;
void main() {
  vec4 c = texture2D( tMap, vUv ) * 4.0;
  c += texture2D( tMap, vUv + uTexel ) + texture2D( tMap, vUv - uTexel ) + texture2D( tMap, vUv + vec2( uTexel.x, - uTexel.y ) ) + texture2D( tMap, vUv + vec2( - uTexel.x, uTexel.y ) );
  gl_FragColor = c / 8.0;
}`;

const UP = /* glsl */`
varying vec2 vUv;
uniform sampler2D tMap;
uniform sampler2D tOver;
uniform vec2 uTexel;
void main() {
  vec4 c = vec4( 0.0 );
  for ( int y = -1; y <= 1; y ++ ) for ( int x = -1; x <= 1; x ++ ) c += texture2D( tMap, vUv + vec2( float( x ), float( y ) ) * uTexel * 1.2 ) * float( ( 2 - abs( x ) ) * ( 2 - abs( y ) ) );
  gl_FragColor = c / 16.0 * 0.85 + texture2D( tOver, vUv );
}`;

const COMPOSE = /* glsl */`
varying vec2 vUv;
uniform sampler2D tMap;
uniform sampler2D tShade;
uniform sampler2D tBloom;
uniform vec4 uLook;
uniform float uAspect;
uniform float uGrain;
${PAINTED ? `
uniform highp sampler2D tDepth;
uniform sampler2D tScene;
uniform vec2 uTexel, uNearFar;
/** Fullness, contrast, lifted darks; ink, wash. */
uniform vec3 uGrade; uniform float uRichly; uniform sampler2D tAir; uniform vec2 uHalf; uniform vec2 uInk; uniform vec3 uShadows, uLights;
float farAt( vec2 uv ) { return uNearFar.x * uNearFar.y / ( uNearFar.y - texture2D( tDepth, uv ).r * ( uNearFar.y - uNearFar.x ) ); }
float hash2( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float soft2( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( hash2( i ), hash2( i + vec2( 1, 0 ) ), f.x ), mix( hash2( i + vec2( 0, 1 ) ), hash2( i + vec2( 1, 1 ) ), f.x ), f.y ); }
/** How sharply the ground falls away behind a point: outlines strong, creases faint, and leaves none at all. */
float inkAt( vec2 uv, float wide ) {
  float d = farAt( uv ); vec2 e = uTexel * wide;
  float l = farAt( uv - vec2( e.x, 0.0 ) ), r = farAt( uv + vec2( e.x, 0.0 ) ), b = farAt( uv - vec2( 0.0, e.y ) ), t = farAt( uv + vec2( 0.0, e.y ) );
  float bend = max( abs( l + r - 2.0 * d ), abs( b + t - 2.0 * d ) ) / d;
  return smoothstep( 0.012 + d * 0.0010, 0.075 + d * 0.0045, bend ) * ( 1.0 - smoothstep( 45.0, 150.0, d ) );
}
` : ''}
${PAINTED ? `
/** Leaves and grass are cut out of cards, and nothing smooths what is cut out: along an edge the picture is mixed with itself, and nowhere else. */
vec3 calmed( vec3 m ) {
  const vec3 L = vec3( 0.30, 0.56, 0.14 ); vec2 e = uHalf * 0.5;
  float a = dot( texture2D( tMap, vUv - e * 0.75 ).rgb, L ), b = dot( texture2D( tMap, vUv + e * vec2( 0.75, -0.75 ) ).rgb, L ), c = dot( texture2D( tMap, vUv + e * vec2( -0.75, 0.75 ) ).rgb, L ), d = dot( texture2D( tMap, vUv + e * 0.75 ).rgb, L ), h = dot( m, L );
  float least = min( h, min( min( a, b ), min( c, d ) ) ), most = max( h, max( max( a, b ), max( c, d ) ) );
  if ( most - least < max( 0.035, most * 0.10 ) ) return m;
  vec2 dir = vec2( ( c + d ) - ( a + b ), ( a + c ) - ( b + d ) ); dir = clamp( dir / ( min( abs( dir.x ), abs( dir.y ) ) + max( ( a + b + c + d ) * 0.03, 0.008 ) ), -6.0, 6.0 ) * e;
  vec3 near = 0.5 * ( texture2D( tMap, vUv - dir * 0.1667 ).rgb + texture2D( tMap, vUv + dir * 0.1667 ).rgb ), wide = near * 0.5 + 0.25 * ( texture2D( tMap, vUv - dir * 0.5 ).rgb + texture2D( tMap, vUv + dir * 0.5 ).rgb );
  float w = dot( wide, L ); return mix( m, w < least || w > most ? near : wide, 0.8 );
}
/** The air was drawn at half the size: from the four nearest points those count that are as far off as this one. */
vec4 airAt( float far ) {
  vec2 at = vUv / uHalf - 0.5, f = fract( at ), o = ( floor( at ) + 0.5 ) * uHalf; float d = clamp( far / 80.0, 0.0, 1.0 ), sum = 0.0; vec4 all = vec4( 0.0 );
  for ( int i = 0; i < 4; i ++ ) { vec2 q = vec2( float( i & 1 ), float( i >> 1 ) ), uv = o + q * uHalf; float k = mix( 1.0 - f.x, f.x, q.x ) * mix( 1.0 - f.y, f.y, q.y ) * exp( - abs( texture2D( tShade, uv ).g - d ) * 90.0 / ( 0.05 + d ) ) + 0.0005; all += texture2D( tAir, uv ) * k; sum += k; }
  return all / sum;
}` : ''}
void main() {
  vec3 c = texture2D( tMap, vUv ).rgb;
  ${PAINTED ? 'if ( uRichly > 0.5 ) c = calmed( c );' : ''}
  float light = max( c.r, max( c.g, c.b ) );
  // Shade is where little light gets in; what shines by itself does not care.
  float shade = mix( 1.0, texture2D( tShade, vUv ).r, uLook.x * ( 1.0 - smoothstep( 0.82, 1.0, light ) ) );
  c *= mix( vec3( shade ), vec3( 1.0 ), vec3( 0.0, 0.03, 0.10 ) * ( 1.0 - shade ) );
  ${PAINTED ? 'if ( uRichly > 0.5 ) { vec4 a = airAt( farAt( vUv ) ); c = c * a.a + a.rgb * ( 1.0 - 0.45 * c ); }' : ''}
  c += texture2D( tBloom, vUv ).rgb * uLook.y * ( 1.0 - c * 0.55 );
  float lum = dot( c, vec3( 0.30, 0.56, 0.14 ) );
${PAINTED ? `
  // What burns keeps its colour, however grey the day.
  vec3 g = mix( vec3( lum ), c, mix( uGrade.x, max( uGrade.x, 1.0 ), smoothstep( 0.45, 0.8, lum ) * clamp( ( c.r - c.b ) * 2.2, 0.0, 1.0 ) ) );
  g *= mix( vec3( 0.90, 0.97, 1.08 ) * uShadows, vec3( 1.03, 1.00, 0.955 ) * uLights, smoothstep( 0.05, 0.75, lum ) );
  vec3 s = clamp( g, 0.0, 1.0 );
  // The darks go down and what is light stays where it is: contrast without a brighter sky.
  if ( uRichly > 0.5 ) { float v = dot( s, vec3( 0.30, 0.56, 0.14 ) ), k = v * v * ( 3.0 - 2.0 * v ); g *= mix( 1.0, ( k + 0.002 ) / ( v + 0.002 ), uGrade.y ); g = mix( vec3( dot( g, vec3( 0.30, 0.56, 0.14 ) ) ), g, 1.0 - 0.15 * smoothstep( 0.20, 0.0, v ) ); }
  else g = mix( g, s * s * ( 3.0 - 2.0 * s ), uGrade.y );
  g = uGrade.z + g * ( 1.0 - uGrade.z );
  if ( uInk.y > 0.0 ) {
    // Colour thinned with water: tones run together in three or four steps, pigment gathers where they end, and what is light is paper.
    vec2 px = vUv / uTexel / 1080.0 * vec2( 1.0 ); float v = dot( g, vec3( 0.30, 0.56, 0.14 ) ), run = soft2( px * 7.0 ) * 0.6 + soft2( px * 19.0 ) * 0.4;
    float q = v * 4.5 + ( run - 0.5 ) * 0.7, k = floor( q ), f = q - k, step4 = ( k + smoothstep( 0.30, 0.70, f ) ) / 4.5, pool = smoothstep( 0.22, 0.34, f ) * smoothstep( 0.50, 0.36, f );
    vec3 paper = vec3( 0.955, 0.930, 0.870 ) * ( 0.985 + 0.03 * soft2( px * 420.0 ) );
    vec3 wash = g * ( mix( v, step4, 0.55 ) / max( v, 0.02 ) ) * ( 1.0 - 0.10 * pool );
    wash = 1.0 - ( 1.0 - wash ) * ( 0.80 + 0.24 * run );
    g = mix( g, paper * clamp( wash * 1.10 + 0.05, 0.0, 1.0 ), uInk.y );
  }
  if ( uInk.x > 0.0 ) {
    float hand = soft2( vUv * vec2( uAspect, 1.0 ) * 9.0 ), leafless = min( texture2D( tScene, vUv ).a, min( texture2D( tScene, vUv + uTexel * 1.5 ).a, texture2D( tScene, vUv - uTexel * 1.5 ).a ) ), line = max( inkAt( vUv, 0.75 + 0.9 * hand ), 0.55 * inkAt( vUv, 1.7 ) ) * mix( 0.10, 1.0, leafless );
    g = mix( g, vec3( 0.115, 0.098, 0.090 ), line * uInk.x * ( 0.45 + 0.5 * hand ) );
  }` : `  vec3 g = mix( vec3( lum ), c, 0.94 );
  // Cold in the dark, a breath of warmth in the light, and a little more between them.
  g *= mix( vec3( 0.90, 0.97, 1.08 ), vec3( 1.03, 1.00, 0.955 ), smoothstep( 0.05, 0.75, lum ) );
  vec3 s = clamp( g, 0.0, 1.0 );
  g = mix( g, s * s * ( 3.0 - 2.0 * s ), 0.2 );`}
  c = mix( c, g, uLook.z );
  vec2 q = ( vUv - vec2( 0.5, 0.52 ) ) * vec2( mix( uAspect, 1.0, 0.45 ), 1.0 );
  c *= 1.0 - uLook.w * smoothstep( 0.28, 1.05, length( q ) * 1.25 );
  // Breaks up the bands a dark sky would show in eight bits.
  c += ( fract( 52.9829189 * fract( dot( gl_FragCoord.xy + uGrain, vec2( 0.06711056, 0.00583715 ) ) ) ) - 0.5 ) / 160.0;
  gl_FragColor = vec4( c, 1.0 );
}`;

/**
 * Broad strokes: every point takes the colour of the calmest of eight directions around it, so that small things melt together and
 * edges stay. Smaller far away, as a painter would do it.
 */
const BRUSH = /* glsl */`
varying vec2 vUv;
uniform sampler2D tMap;
uniform highp sampler2D tDepth;
uniform vec2 uTexel;
uniform float uSize;
uniform vec2 uNearFar;
void main() {
  float z = texture2D( tDepth, vUv ).r, d = uNearFar.x * uNearFar.y / ( uNearFar.y - z * ( uNearFar.y - uNearFar.x ) ), size = uSize * mix( 1.0, 0.62, smoothstep( 15.0, 90.0, d ) ) * mix( 0.55, 1.0, smoothstep( 1.0, 7.0, d ) );
  vec4 sum = vec4( 0.0 );
  for ( int k = 0; k < 8; k ++ ) {
    float a = float( k ) * 0.785398 + 0.26; vec2 u = vec2( cos( a ), sin( a ) ), v = vec2( - u.y, u.x );
    vec3 m = vec3( 0.0 ), q = vec3( 0.0 ); float w = 0.0;
    for ( int i = 0; i < 6; i ++ ) {
      float r = i == 0 ? 0.0 : i < 3 ? 0.45 : 0.95, side = i == 0 ? 0.0 : i < 3 ? ( i == 1 ? -0.22 : 0.22 ) : float( i - 4 ) * 0.42, g = i == 0 ? 0.7 : i < 3 ? 1.0 : 0.65;
      vec3 c = texture2D( tMap, vUv + ( u * r + v * side ) * size * uTexel ).rgb; m += c * g; q += c * c * g; w += g;
    }
    m /= w; q = max( q / w - m * m, vec3( 0.0 ) );
    float calm = 1.0 / pow( 1.0 + 22.0 * sqrt( q.r + q.g + q.b ), 7.0 );
    sum += vec4( m, 1.0 ) * calm;
  }
  gl_FragColor = vec4( sum.rgb / sum.a, 1.0 );
}`;

const LEVELS = 5;
const small = (type: THREE.TextureDataType = THREE.UnsignedByteType): THREE.WebGLRenderTarget => new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false, type, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });

/** Throws if this machine cannot do it; the caller then draws without. */
export function createFinish(gl: THREE.WebGLRenderer): Finish {
  const picture = new THREE.WebGLRenderTarget(1, 1, { samples: Math.min(4, gl.capabilities.maxSamples), minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType) });
  picture.texture.colorSpace = THREE.SRGBColorSpace;
  // Plain bytes, not a texture the card would decode again when it is read.
  picture.texture.internalFormat = 'RGBA8';
  // three.js writes display colours only to the screen, and to a headset's screens. This is one, for its purposes.
  (picture as THREE.WebGLRenderTarget & { isXRRenderTarget?: boolean }).isXRRenderTarget = true;

  // Made when it is first wanted.
  let air: ReturnType<typeof createAirPass> | null = null;
  const stroke = PAINTED ? new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }) : null;
  const shade = [small(), small()], down = Array.from({ length: LEVELS }, () => small(THREE.HalfFloatType)), up = Array.from({ length: LEVELS - 1 }, () => small(THREE.HalfFloatType));
  const pass = (fragmentShader: string, uniforms: Record<string, unknown>): THREE.ShaderMaterial => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, value]) => [k, { value }])), depthTest: false, depthWrite: false, toneMapped: false });
  const mShade = pass(SHADE, { tDepth: picture.depthTexture, uInverse: new THREE.Matrix4(), uTexel: new THREE.Vector2(), uScale: 1, uReach: 1.5 }), mSmooth = pass(SMOOTH, { tShade: null, uStep: new THREE.Vector2() });
  const mBright = pass(BRIGHT, { tMap: picture.texture, uTexel: new THREE.Vector2() }), mDown = pass(DOWN, { tMap: null, uTexel: new THREE.Vector2() }), mUp = pass(UP, { tMap: null, tOver: null, uTexel: new THREE.Vector2() });
  const mCompose = pass(COMPOSE, { tMap: picture.texture, tShade: shade[0]!.texture, tBloom: up[0]!.texture, uLook: new THREE.Vector4(), uAspect: 1, uGrain: 0, ...(PAINTED ? { tDepth: picture.depthTexture, tScene: picture.texture, uTexel: new THREE.Vector2(), uNearFar: new THREE.Vector2(), uGrade: new THREE.Vector3(), uRichly: 0, tAir: null, uHalf: new THREE.Vector2(), uInk: new THREE.Vector2(), uShadows: new THREE.Color(), uLights: new THREE.Color() } : {}) });
  const mBrush = stroke ? pass(BRUSH, { tMap: picture.texture, tDepth: picture.depthTexture, uTexel: new THREE.Vector2(), uSize: 1, uNearFar: new THREE.Vector2() }) : null;
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mCompose), stage = new THREE.Scene(), eye = new THREE.Camera();
  sheet.frustumCulled = false;
  stage.add(sheet);
  const look: FinishLook = { shade: 0.72, bloom: 0.55, grade: 1, edges: 0.3 };
  const draw = (m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) => { sheet.material = m; gl.setRenderTarget(to); gl.render(stage, eye); };
  let frame = 0;

  return {
    look,
    setSize(w, h) {
      picture.setSize(w, h); stroke?.setSize(w, h);
      for (const t of shade) t.setSize(Math.max(1, w >> 1), Math.max(1, h >> 1));
      air?.setSize(shade[0]!.width, shade[0]!.height);
      down.forEach((t, i) => t.setSize(Math.max(1, w >> (i + 1)), Math.max(1, h >> (i + 1))));
      up.forEach((t, i) => t.setSize(Math.max(1, w >> (i + 1)), Math.max(1, h >> (i + 1))));
      mCompose.uniforms.uAspect!.value = w / h;
    },
    render(scene, camera) {
      gl.setRenderTarget(picture);
      gl.render(scene, camera);
      const shadows = gl.shadowMap.autoUpdate, clear = gl.autoClear;
      gl.shadowMap.autoUpdate = false; gl.autoClear = false;
      const w = shade[0]!.width, h = shade[0]!.height;
      if (look.shade > 0) {
        (mShade.uniforms.uInverse!.value as THREE.Matrix4).copy(camera.projectionMatrixInverse);
        (mShade.uniforms.uTexel!.value as THREE.Vector2).set(1 / w, 1 / h);
        // Metres at one metre's distance → share of the picture's height.
        mShade.uniforms.uScale!.value = camera.projectionMatrix.elements[5]! / 2; mShade.uniforms.uReach!.value = light.on ? 2.8 : 1.5;
        draw(mShade, shade[0]!);
        for (const [from, to, x, y] of [[0, 1, 1 / w, 0], [1, 0, 0, 1 / h]] as const) {
          mSmooth.uniforms.tShade!.value = shade[from]!.texture;
          (mSmooth.uniforms.uStep!.value as THREE.Vector2).set(x, y);
          draw(mSmooth, shade[to]!);
        }
      }
      if (look.bloom > 0) {
        (mBright.uniforms.uTexel!.value as THREE.Vector2).set(0.5 / picture.width, 0.5 / picture.height);
        draw(mBright, down[0]!);
        for (let i = 1; i < LEVELS; i++) { mDown.uniforms.tMap!.value = down[i - 1]!.texture; (mDown.uniforms.uTexel!.value as THREE.Vector2).set(1 / down[i - 1]!.width, 1 / down[i - 1]!.height); draw(mDown, down[i]!); }
        for (let i = LEVELS - 2; i >= 0; i--) { const from = i === LEVELS - 2 ? down[LEVELS - 1]! : up[i + 1]!; mUp.uniforms.tMap!.value = from.texture; mUp.uniforms.tOver!.value = down[i]!.texture; (mUp.uniforms.uTexel!.value as THREE.Vector2).set(1 / from.width, 1 / from.height); draw(mUp, up[i]!); }
      }
      const richly = PAINTED && light.on;
      if (richly) {
        if (!air) { air = createAirPass(picture.depthTexture!, shade[0]!.texture); air.setSize(w, h); }
        air.draw(draw, camera); mCompose.uniforms.tAir!.value = air.texture; (mCompose.uniforms.uHalf!.value as THREE.Vector2).set(1 / w, 1 / h);
      }
      if (PAINTED) mCompose.uniforms.uRichly!.value = richly ? 1 : 0;
      (mCompose.uniforms.uLook!.value as THREE.Vector4).set(look.shade, look.bloom / LEVELS, look.grade, look.edges);
      if (stroke && mBrush) {
        const u = mCompose.uniforms, H = picture.height, c = camera as THREE.PerspectiveCamera;
        (u.uLook!.value as THREE.Vector4).set(Math.min(1.2, look.shade * style.shade / 0.72), (look.bloom * style.bloom) / 0.55 / LEVELS, look.grade, look.edges * style.frame / 0.3);
        (u.uTexel!.value as THREE.Vector2).set(1 / picture.width, 1 / H).multiplyScalar(Math.max(1, H / 1080)); (u.uNearFar!.value as THREE.Vector2).set(c.near, c.far); (u.uGrade!.value as THREE.Vector3).set(...style.grade); if (richly) (u.uGrade!.value as THREE.Vector3).x += Math.max(0, 1.05 - style.grade[0]) * 0.7 * airNow.dark; (u.uInk!.value as THREE.Vector2).set(style.ink, style.wash);
        // As they stand: these are factors for a picture in display colours, not colours of light.
        (u.uShadows!.value as THREE.Color).setStyle(style.shadows, THREE.LinearSRGBColorSpace); (u.uLights!.value as THREE.Color).setStyle(style.lights, THREE.LinearSRGBColorSpace);
        u.tMap!.value = style.brush > 0 ? stroke.texture : picture.texture;
        if (style.brush > 0) { const b = mBrush.uniforms; (b.uTexel!.value as THREE.Vector2).set(1 / picture.width, 1 / H); (b.uNearFar!.value as THREE.Vector2).set(c.near, c.far); b.uSize!.value = Math.max(1.6, (style.brush * H) / 1080 * 2); draw(mBrush, stroke); }
      }
      mCompose.uniforms.uGrain!.value = (frame = (frame + 7) % 64);
      draw(mCompose, null);
      gl.shadowMap.autoUpdate = shadows; gl.autoClear = clear;
    },
    dispose() {
      picture.depthTexture?.dispose();
      for (const t of [picture, ...shade, ...down, ...up]) t.dispose();
      stroke?.dispose(); mBrush?.dispose(); air?.dispose();
      for (const m of [mShade, mSmooth, mBright, mDown, mUp, mCompose]) m.dispose();
      sheet.geometry.dispose();
    },
  };
}
