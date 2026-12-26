import * as THREE from 'three';

/**
 * Which light falls on the world, whatever it is made of: three sets of numbers, and none, which is the light as it was. Independent of the look
 * (look.ts), which says what things are made of and how they are painted. Everything that has to do with light, air and the finished picture reads
 * it from this one table: `?light=sober|grim|painterly|off` in the address, or setLight() at any moment. No set needs a shader of its own.
 */
export type LightId = 'sober' | 'grim' | 'painterly';
export interface LightSet {
  name: string;
  /** Strength of the sun, towards which colour and how far; the highest it ever stands, radians; how far its light rolls round an edge, 0 not at all. */
  sun: readonly [much: number, to: string, share: number, highest: number, wrap: number];
  /** Light of the sky: strength, colour overhead and how far towards it; how much brighter it is on the sun's side. */
  sky: readonly [much: number, to: string, share: number, side: number];
  /** What the ground throws back, and how dark a shadow of the sun is. */
  bounce: number; shade: number;
  /** Highlights: of the sun, of the sky; leaves with the sun behind them; how wet stone, wood and roads are when it does not rain. */
  shine: readonly [sun: number, sky: number, leaves: number, wet: number];
  /** Far air: how much nearer it begins and ends (1 as the country has it), its colour and how far; how overcast it is on top of the weather. */
  air: readonly [near: number, far: number, to: string, share: number]; gloom: number;
  /** The finished picture: fullness of colour, contrast, lifted darks; what highlights and darks are tinted with. */
  grade: readonly [full: number, contrast: number, lift: number]; darks: string; lights: string;
  /** Darkness at the edges of the picture, gathered shade, bleeding light. */
  frame: number; corners: number; bloom: number;
  /** Shares of what the look paints on things: pale edges, and steps in the light. */
  paint: readonly [edges: number, steps: number];
}
export const LIGHTS: Readonly<Record<LightId, LightSet>> = {
  // A dry, clear day: daylight as it is. The sun is nearly white, shadows are crisp and open, nothing is tinted that is not tinted by itself.
  sober: {
    name: 'Sober', sun: [1.38, '#fff3e0', 0.70, 0.80, 0.06], sky: [1.00, '#bccde4', 0.60, 0.16], bounce: 1.0, shade: 0.94, shine: [1.0, 0.8, 0.35, 0.06],
    air: [1, 1.1, '#c6d2da', 0.22], gloom: 0,
    grade: [1.00, 0.28, 0], darks: '#f1f4ff', lights: '#fffdf6', frame: 0.10, corners: 0.95, bloom: 0.35, paint: [0.22, 0],
  },
  // Late in a bad year: a cold sky, a low hard sun that finds its way under it, and everything has been rained on. One still sees what stands in the shade.
  grim: {
    name: 'Grim', sun: [1.52, '#ffe2bc', 0.60, 0.62, 0.02], sky: [0.98, '#93abd0', 0.72, 0.30], bounce: 0.75, shade: 0.96, shine: [1.6, 1.3, 0.28, 0.50],
    air: [0.85, 0.88, '#9aa8b4', 0.40], gloom: 0.55,
    grade: [0.86, 0.38, 0], darks: '#e6edff', lights: '#fff7ea', frame: 0.20, corners: 1.1, bloom: 0.6, paint: [0.10, 0],
  },
  // Paint on canvas: a warm sun, open shade in blue and violet with the colour of the ground in it, green that stays green, and light in the leaves.
  painterly: {
    name: 'Painterly', sun: [1.42, '#ffe4be', 0.64, 0.86, 0.12], sky: [1.02, '#9db9f0', 0.72, 0.32], bounce: 1.45, shade: 0.88, shine: [1.0, 0.9, 0.55, 0.08],
    air: [0.95, 1.05, '#d3d8d6', 0.28], gloom: 0,
    grade: [1.18, 0.32, 0], darks: '#eae8ff', lights: '#fff9ea', frame: 0.18, corners: 0.95, bloom: 0.5, paint: [0.35, 0.05],
  },
};
/** What a strong card draws if nobody has chosen. */
export const USUAL_LIGHT: LightId = 'painterly';
export const LIGHT_IDS = Object.keys(LIGHTS) as LightId[];

/** The set that holds, and whether it is drawn at all just now: a machine that cannot bear it, or somebody who has switched it off, sees the light as it was. */
export const light = { id: null as LightId | null, set: LIGHTS.sober, on: false };
const KEY = 'frontier.light', read = (v: string | null): LightId | 'off' | null => (v !== null && (v === 'off' || v in LIGHTS) ? (v as LightId | 'off') : null);
/** What the address asks for, or else what was chosen last (`/light grim`). */
export function asked(): LightId | 'off' | null {
  if (typeof location === 'undefined') return null;
  try { return read(new URLSearchParams(location.search).get('light')) ?? read(localStorage.getItem(KEY)); } catch { return null; }
}
export function keepLight(id: LightId | null): void { try { localStorage.setItem(KEY, id ?? 'off'); } catch { /* then for this visit */ } }

/**
 * People and beasts look as they always did, whatever light the land has: they are made for the light of the look, and they are what one knows best.
 * So their shader takes the new light back to the old one: how much of the sun and of the sky the look alone would have given, by colour (env/styled.ts
 * works it out, where it changes them), and how deep a shadow was on them (Renderer.ts).
 */
export const folkUniforms = {
  uOwnSun: { value: new THREE.Vector3(1, 1, 1) }, uOwnSky: { value: new THREE.Vector3(1, 1, 1) }, uOwnSoil: { value: 1 },
  /** Share of a shadow's depth that they get; and 1 while the picture goes on to be graded: then they leave a mark in its alpha (finish.ts). */
  uOwnDeep: { value: 1 }, uOwnMark: { value: 0 },
};
export const ownLight = { sun: new THREE.Vector3(1, 1, 1), sky: new THREE.Vector3(1, 1, 1), soil: 1 };

export const richUniforms = {
  /** On or not; how far light rolls round an edge; how full a leaf is with the sun behind it. */
  uRich: { value: new THREE.Vector4(0, 0, 0, 0) },
  /** Light from overhead, from the rim of the sky (w: how much brighter towards the sun), and from the ground: as three.js counts light, colour times strength. */
  uSkyTop: { value: new THREE.Vector3() }, uSkyRim: { value: new THREE.Vector4() }, uBack: { value: new THREE.Vector3() },
  /** Towards the sun; its highlights and those of the sky. */
  uSunTo: { value: new THREE.Vector4(0, 1, 0, 0) }, uShine: { value: new THREE.Vector4() },
  /** The nearest fires and lamps under the open sky: where, and how far they reach; their light, trembling already. */
  uFire: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, -1e3, 0, 0)) }, uFireHue: { value: Array.from({ length: 6 }, () => new THREE.Vector3()) },
};
const FIRES = 6;
/** Every light of the land one is in: x, y, z of each, and size, phase, warm 1 or cold 0, strength. Told when it changes. */
const known = { at: [] as ArrayLike<number>, what: [] as ArrayLike<number>, n: 0 };
export function tellFires(at: ArrayLike<number>, what: ArrayLike<number>, n: number): void { known.at = at; known.what = what; known.n = n; }
const best = Array.from({ length: FIRES + 1 }, () => ({ i: -1, d: Infinity }));
/** The six nearest, each the weaker the nearer it is to being replaced by the seventh: nobody sees them change. `dark`: 0 by day, 1 at night, less than nothing under a vault, which has lamps of its own. */
export function kindle(x: number, z: number, dark: number, time: number): void {
  const { uFire, uFireHue } = richUniforms; for (const b of best) { b.i = -1; b.d = Infinity; }
  if (light.on && dark >= 0) for (let i = 0; i < known.n; i++) {
    const dx = known.at[i * 3]! - x, dz = known.at[i * 3 + 2]! - z, d = Math.sqrt(dx * dx + dz * dz); if (d > 60 || d >= best[FIRES]!.d) continue;
    let k = FIRES; while (k > 0 && best[k - 1]!.d > d) { best[k]!.i = best[k - 1]!.i; best[k]!.d = best[k - 1]!.d; k--; }
    best[k]!.i = i; best[k]!.d = d;
  }
  const end = Math.min(60, best[FIRES]!.d);
  for (let k = 0; k < FIRES; k++) {
    const { i, d } = best[k]!, to = uFire.value[k]!, hue = uFireHue.value[k]!; if (i < 0) { to.set(0, -1e3, 0, 0); hue.set(0, 0, 0); continue; }
    const size = known.what[i * 4]!, phase = known.what[i * 4 + 1]! * 30, warm = known.what[i * 4 + 2]!, much = known.what[i * 4 + 3]!;
    const f = much * Math.min(1, Math.max(0, (end - d) / (end * 0.25))) * (0.10 + 0.90 * dark) * (0.90 + 0.10 * Math.sin(time * 9.1 + phase) * Math.sin(time * 5.3 + phase * 2)) * 7;
    to.set(known.at[i * 3]!, known.at[i * 3 + 1]! + 0.25, known.at[i * 3 + 2]!, 6 + 5 * Math.min(2, size));
    if (warm > 0.5) hue.set(f, f * 0.50, f * 0.17); else hue.set(f * 0.35, f * 0.50, f * 0.95);
  }
}
const c = new THREE.Color(), t = new THREE.Color(), d = new THREE.Vector3();
const lum = (q: THREE.Color): number => q.r * 0.30 + q.g * 0.56 + q.b * 0.14;
/**
 * Once a picture, when the land has made up its mind about sun, sky and air. `ground`: the colour of the ground round the player, if it is known.
 * `rim`: the colour of the horizon. Not `open`: a vault has no sky that anything could mirror, and its walls have their highlights from their own lamps.
 */
export function tellLight(sun: THREE.DirectionalLight, hemi: THREE.HemisphereLight | null, rim: THREE.Color, ground: THREE.Vector4, open = true): void {
  const u = richUniforms, s = light.set, on = light.on && hemi !== null;
  u.uRich.value.set(on ? 1 : 0, s.sun[4], s.shine[2], 0);
  // Under a vault nobody has changed the light.
  const own = on && open, f = folkUniforms;
  if (own) { f.uOwnSun.value.copy(ownLight.sun); f.uOwnSky.value.copy(ownLight.sky); f.uOwnSoil.value = ownLight.soil; } else { f.uOwnSun.value.setScalar(1); f.uOwnSky.value.setScalar(1); f.uOwnSoil.value = 1; }
  if (!on) return;
  d.copy(sun.position).sub(sun.target.position).normalize();
  const sky = hemi.intensity, bright = lum(hemi.color), up = Math.max(0.15, d.y);
  // Overhead the sky is deeper than at its rim. Together they give as much light as the one colour did that three.js has for both.
  c.copy(hemi.color).lerp(t.set(s.sky[1]), 0.35); c.multiplyScalar((bright / Math.max(0.01, lum(c))) * sky * 1.04); u.uSkyTop.value.set(c.r, c.g, c.b);
  c.copy(hemi.color).lerp(rim, 0.6); c.multiplyScalar((bright / Math.max(0.01, lum(c))) * sky * 0.86); u.uSkyRim.value.set(c.r, c.g, c.b, s.sky[3]);
  // The ground gives back what falls on it, in its own colour: most of it is sunlight.
  if (ground.w > 0) c.setRGB(ground.x, ground.y, ground.z); else c.copy(hemi.groundColor).multiplyScalar(0.35);
  t.copy(sun.color).multiplyScalar(sun.intensity * up * 0.9); t.r += u.uSkyTop.value.x * 0.8; t.g += u.uSkyTop.value.y * 0.8; t.b += u.uSkyTop.value.z * 0.8;
  c.multiply(t).multiplyScalar(s.bounce * 0.8); t.copy(hemi.groundColor).multiplyScalar(sky * 0.28 * s.bounce); u.uBack.value.set(c.r + t.r, c.g + t.g, c.b + t.b);
  u.uSunTo.value.set(d.x, d.y, d.z, 0); if (open) u.uShine.value.set(s.shine[0], s.shine[1], s.shine[3], 0); else u.uShine.value.set(0, 0, 0, 0);
}

/** Needed before the ramp. */
export const RICH_DECL = /* glsl */`
/** What reaches this point of the sun itself, after every shadow. */
vec3 litBySun = vec3( 0.0 );
uniform vec4 uRich, uSkyRim, uSunTo, uShine;
uniform vec3 uSkyTop, uBack;
uniform vec4 uFire[ 6 ];
uniform vec3 uFireHue[ 6 ];
`;
export const RICH_PARS = /* glsl */`
/** The sky as something smooth would show it, in the world: ground below, a pale rim, and deeper overhead. \`dull\`: how blurred. */
vec3 skyAt( vec3 to, float dull ) {
  float wide = mix( 0.06, 0.75, dull );
  vec3 sky = mix( uSkyRim.rgb * ( 1.0 + uSkyRim.w * dot( to.xz, uSunTo.xz ) ), uSkyTop, smoothstep( -0.05, 0.85, to.y ) );
  return mix( uBack, sky, smoothstep( - wide, wide, to.y + 0.18 ) );
}
/** Highlights: of the sun as wide as the thing is dull, and of the sky more the flatter one looks at it. Everybody has a little, metal has its own colour in it. */
vec3 shineOf( vec3 n, float gloss, float metal, vec3 own, float sheltered ) {
  vec3 eye = normalize( vViewPosition ), sunTo = ( viewMatrix * vec4( uSunTo.xyz, 0.0 ) ).xyz, h = normalize( eye + sunTo );
  float dull = clamp( 1.0 - gloss, 0.12, 1.0 ), a = dull * dull, nh = max( dot( n, h ), 0.0 ), nv = max( dot( n, eye ), 0.0 ), q = nh * nh * ( a * a - 1.0 ) + 1.0;
  vec3 f0 = mix( vec3( 0.04 ), own, metal ), f = f0 + ( max( vec3( 1.0 - dull ), f0 ) - f0 ) * pow( 1.0 - nv, 5.0 );
  vec3 spot = litBySun * min( a * a / ( 3.1416 * q * q ), 9.0 ) * 0.25 * max( dot( n, sunTo ), 0.0 ) * ( f0 + ( 1.0 - f0 ) * pow( 1.0 - max( dot( h, eye ), 0.0 ), 5.0 ) );
  vec3 around = skyAt( ( vec4( reflect( - eye, n ), 0.0 ) * viewMatrix ).xyz, dull ) * 0.3183 * f * sheltered;
  return spot * uShine.x + around * uShine.y;
}
`;
/** Light from everywhere, by the direction a thing looks in; and leaves, which are thin. After three.js has added up its lamps. */
export const RICH_LIT = /* glsl */`
#ifndef THRIFTY
if ( uRich.x > 0.0 ) {
  vec3 worldN = ( vec4( normal, 0.0 ) * viewMatrix ).xyz;
  reflectedLight.indirectDiffuse = skyAt( worldN, 0.9 ) * 0.3183 * diffuseColor.rgb;
  if ( uFire[ 0 ].w > 0.0 ) {
    vec3 here_ = cameraPosition - ( vec4( vViewPosition, 0.0 ) * viewMatrix ).xyz, warmth = vec3( 0.0 );
    for ( int i = 0; i < 6; i ++ ) { vec3 to = uFire[ i ].xyz - here_; float d = length( to ), fall = max( 1.0 - d / max( uFire[ i ].w, 0.01 ), 0.0 ); warmth += uFireHue[ i ] * fall * fall / ( 0.7 + d * d * 0.05 ) * ( 0.25 + 0.75 * max( dot( worldN, to / max( d, 0.01 ) ), 0.0 ) ); }
    reflectedLight.directDiffuse += warmth * 0.3183 * diffuseColor.rgb;
  }
  #ifdef GROWN
  if ( grown > 0.5 ) {
    float through = clamp( 0.35 - dot( worldN, uSunTo.xyz ), 0.0, 1.0 ), facing = pow( max( - dot( normalize( vViewPosition ), ( viewMatrix * vec4( uSunTo.xyz, 0.0 ) ).xyz ), 0.0 ), 3.0 );
    reflectedLight.directDiffuse += litBySun * 0.3183 * diffuseColor.rgb * vec3( 0.98, 1.06, 0.62 ) * uRich.z * through * ( 0.35 + 0.75 * facing );
  }
  #endif
}
#endif
`;
/** People and beasts have none of that, but the light of the look: the sun, the sky and the depth of a shadow as they would be without a set. Only in the picture of the world: a portrait has lamps of its own. */
export const FOLK_DECL = /* glsl */`
uniform vec3 uOwnSun, uOwnSky;
uniform float uOwnSoil, uOwnDeep, uOwnMark;
#ifdef TONE_MAPPING
#define OWN_LIT ( toneMappingExposure > 8.0 )
#else
#define OWN_LIT false
#endif
vec3 ownSky( const in HemisphereLight sky, const in vec3 n ) {
  float up = 0.5 * dot( n, sky.direction ) + 0.5;
  return OWN_LIT ? mix( sky.groundColor * uOwnSoil, sky.skyColor * uOwnSky, up ) : mix( sky.groundColor, sky.skyColor, up );
}
`;
/** three.js's own loop over the lamps, with the sun and the sky of the look in it. Close by a shadow has the edge it always had; far off they stand in the shade of a house like the ground they stand on. */
export function folkLights(lights: string): string {
  const out = lights.replace('getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal )', 'ownSky( hemisphereLights[ i ], geometryNormal )')
    .replace(/\( nearShade(\([^;]*?\)) \+ (farShade\([^;]*?geometryNormal \)) - 1\.0 \)/g, 'mix( 1.0, getShadow$1 + $2 - 1.0, OWN_LIT ? uOwnDeep : 1.0 )')
    .replace(/litBySun = directLight\.color;/g, 'if ( OWN_LIT ) directLight.color *= uOwnSun;');
  if (!out.includes('ownSky(') || !out.includes('uOwnDeep') || !out.includes('uOwnSun')) throw new Error('three.js lights in another way now: see lightSet.ts');
  return out;
}
/** Without the bend in the bright tones, */
export const FOLK_TONE = /* glsl */`
#ifdef TONE_MAPPING
gl_FragColor.rgb = clamp( gl_FragColor.rgb * ( OWN_LIT ? toneMappingExposure - 16.0 : toneMappingExposure ), 0.0, 1.0 );
#endif
`;
/** and with a mark for what comes after (finish.ts). Whoever is half gone has none: his alpha is needed. */
export const FOLK_MARK = /* glsl */`
#ifdef OPAQUE
if ( uOwnMark > 0.5 ) gl_FragColor.a = 0.5;
#endif
`;
/** World things: after their own rain, before what glows. */
export const RICH_SHINE = /* glsl */`
#ifndef THRIFTY
if ( uRich.x > 0.0 && glowing < 0.5 ) {
  // Wet is what looks up, and more of what is dense: stone, slate and trodden earth, hardly a leaf, never snow.
  float upward = max( ( vec4( normal, 0.0 ) * viewMatrix ).y, 0.0 ), wetly = uShine.z * ( grown > 0.5 ? 0.12 : mix( 0.15, 1.0, smoothstep( 0.035, 0.11, sGloss ) ) * ( 0.45 + 0.55 * upward ) * ( 1.0 - smoothstep( 0.42, 0.62, min( diffuseColor.r, min( diffuseColor.g, diffuseColor.b ) ) ) ) );
  outgoingLight *= 1.0 - 0.30 * wetly;
  outgoingLight += shineOf( normal, clamp( sGloss * 1.6 + sMetal * 0.15 + ( grown > 0.5 ? 0.14 : 0.08 ) + 0.62 * wetly, 0.0, 0.86 ), sMetal, diffuseColor.rgb, ( grown > 0.5 ? 0.25 : 0.40 ) + 0.60 * min( max( litBySun.r, max( litBySun.g, litBySun.b ) ), 1.0 ) );
}
#endif
`;

/**
 * Bright things do not end in a flat white: above a third of what the screen can show they come nearer to it and never reach it, and lose a little colour
 * on the way. The renderer's own number for the exposure says whether that holds, so that switching asks for no new shader.
 */
export const RICH_EXPOSURE = 16;
const KNEE = 0.55, PALES = 0.25;
const LINE = 'return saturate( toneMappingExposure * color );', CURVES = THREE.ShaderChunk.tonemapping_pars_fragment;
if (!CURVES.includes('bend_')) {
  const at = CURVES.indexOf('vec3 LinearToneMapping'); if (at < 0 || CURVES.indexOf(LINE, at) < 0) throw new Error('three.js exposes in another way now: see lightSet.ts');
  THREE.ShaderChunk.tonemapping_pars_fragment = CURVES.slice(0, at) + CURVES.slice(at).replace(LINE, `if ( toneMappingExposure < 8.0 ) return saturate( toneMappingExposure * color );
	vec3 bend_ = max( color, vec3( 0.0 ) ) * ( toneMappingExposure - ${RICH_EXPOSURE.toFixed(1)} ); float most = max( bend_.r, max( bend_.g, bend_.b ) );
	if ( most > ${KNEE} ) { float less = ${KNEE} + ${1 - KNEE} * ( 1.0 - exp( - ( most - ${KNEE} ) / ${1 - KNEE} ) ); bend_ = mix( bend_ * less / most, vec3( less ), ${PALES} * smoothstep( ${KNEE}, 3.0, most ) ); }
	return bend_;`);
}
/** The same for a colour on this side. */
export function filmic(q: THREE.Color): THREE.Color {
  const most = Math.max(q.r, q.g, q.b); if (most <= KNEE) return q;
  const less = KNEE + (1 - KNEE) * (1 - Math.exp(-(most - KNEE) / (1 - KNEE))), x = Math.min(1, (most - KNEE) / (3 - KNEE)), pale = PALES * x * x * (3 - 2 * x), k = less / most;
  return q.setRGB(q.r * k * (1 - pale) + less * pale, q.g * k * (1 - pale) + less * pale, q.b * k * (1 - pale) + less * pale);
}
