import * as THREE from 'three';
import { inLook, PAINTED } from './materials/look.ts';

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
    float k = ( float( i ) + 0.5 ) / 12.0, a = turn + float( i ) * 2.39996, reach = mix( ${inLook('0.18, 2.3', '0.12, 1.5')}, k * k );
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
void main() {
  vec3 c = texture2D( tMap, vUv ).rgb;
  float light = max( c.r, max( c.g, c.b ) );
  // Shade is where little light gets in; what shines by itself does not care.
  float shade = mix( 1.0, texture2D( tShade, vUv ).r, uLook.x * ( 1.0 - smoothstep( 0.82, 1.0, light ) ) );
  c *= mix( vec3( shade ), vec3( 1.0 ), ${inLook('vec3( 0.0, 0.10, 0.30 )', 'vec3( 0.0, 0.03, 0.10 )')} * ( 1.0 - shade ) );
  c += texture2D( tBloom, vUv ).rgb * uLook.y * ( 1.0 - c * 0.55 );
  float lum = dot( c, vec3( 0.30, 0.56, 0.14 ) );
${PAINTED ? `
  // Painted: colours a little fuller, shadows open and blue rather than black, light warm; nothing darker at the edges.
  vec3 p = max( mix( vec3( lum ), c, 1.10 ), vec3( 0.0 ) );
  p = mix( p, vec3( 0.13, 0.15, 0.24 ) + p * 0.80, 0.42 * ( 1.0 - smoothstep( 0.0, 0.42, lum ) ) );
  p *= mix( vec3( 0.97, 1.0, 1.05 ), vec3( 1.035, 1.0, 0.95 ), smoothstep( 0.18, 0.70, lum ) );
  c = mix( c, p, uLook.z );
` : `  vec3 g = mix( vec3( lum ), c, 0.94 );
  // Cold in the dark, a breath of warmth in the light, and a little more between them.
  g *= mix( vec3( 0.90, 0.97, 1.08 ), vec3( 1.03, 1.00, 0.955 ), smoothstep( 0.05, 0.75, lum ) );
  vec3 s = clamp( g, 0.0, 1.0 );
  g = mix( g, s * s * ( 3.0 - 2.0 * s ), 0.2 );
  c = mix( c, g, uLook.z );
  vec2 q = ( vUv - vec2( 0.5, 0.52 ) ) * vec2( mix( uAspect, 1.0, 0.45 ), 1.0 );
  c *= 1.0 - uLook.w * smoothstep( 0.28, 1.05, length( q ) * 1.25 );`}
  // Breaks up the bands a dark sky would show in eight bits.
  c += ( fract( 52.9829189 * fract( dot( gl_FragCoord.xy + uGrain, vec2( 0.06711056, 0.00583715 ) ) ) ) - 0.5 ) / 160.0;
  gl_FragColor = vec4( c, 1.0 );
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

  const shade = [small(), small()], down = Array.from({ length: LEVELS }, () => small(THREE.HalfFloatType)), up = Array.from({ length: LEVELS - 1 }, () => small(THREE.HalfFloatType));
  const pass = (fragmentShader: string, uniforms: Record<string, unknown>): THREE.ShaderMaterial => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, value]) => [k, { value }])), depthTest: false, depthWrite: false, toneMapped: false });
  const mShade = pass(SHADE, { tDepth: picture.depthTexture, uInverse: new THREE.Matrix4(), uTexel: new THREE.Vector2(), uScale: 1 }), mSmooth = pass(SMOOTH, { tShade: null, uStep: new THREE.Vector2() });
  const mBright = pass(BRIGHT, { tMap: picture.texture, uTexel: new THREE.Vector2() }), mDown = pass(DOWN, { tMap: null, uTexel: new THREE.Vector2() }), mUp = pass(UP, { tMap: null, tOver: null, uTexel: new THREE.Vector2() });
  const mCompose = pass(COMPOSE, { tMap: picture.texture, tShade: shade[0]!.texture, tBloom: up[0]!.texture, uLook: new THREE.Vector4(), uAspect: 1, uGrain: 0 });
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mCompose), stage = new THREE.Scene(), eye = new THREE.Camera();
  sheet.frustumCulled = false;
  stage.add(sheet);
  const look: FinishLook = PAINTED ? { shade: 0.62, bloom: 0.22, grade: 1, edges: 0 } : { shade: 0.72, bloom: 0.55, grade: 1, edges: 0.3 };
  const draw = (m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) => { sheet.material = m; gl.setRenderTarget(to); gl.render(stage, eye); };
  let frame = 0;

  return {
    look,
    setSize(w, h) {
      picture.setSize(w, h);
      for (const t of shade) t.setSize(Math.max(1, w >> 1), Math.max(1, h >> 1));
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
        mShade.uniforms.uScale!.value = camera.projectionMatrix.elements[5]! / 2;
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
      (mCompose.uniforms.uLook!.value as THREE.Vector4).set(look.shade, look.bloom / LEVELS, look.grade, look.edges);
      mCompose.uniforms.uGrain!.value = (frame = (frame + 7) % 64);
      draw(mCompose, null);
      gl.shadowMap.autoUpdate = shadows; gl.autoClear = clear;
    },
    dispose() {
      picture.depthTexture?.dispose();
      for (const t of [picture, ...shade, ...down, ...up]) t.dispose();
      for (const m of [mShade, mSmooth, mBright, mDown, mUp, mCompose]) m.dispose();
      sheet.geometry.dispose();
    },
  };
}
