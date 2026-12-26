import{Er as e,Gi as t,_r as n,aa as r,fi as i,oa as a,sa as o,vi as s}from"./index-B8yjX6BL.js";var c={uLampAt:{value:Array.from({length:6},()=>new o(0,-100,0,1))},uLampHue:{value:Array.from({length:6},()=>new o)},uAlarm:{value:new o(0,0,0,0)}},l=`
{
  vec4 wq = vec4( transformed, 1.0 );
  #ifdef USE_BATCHING
    wq = batchingMatrix * wq;
  #endif
  vHallAt = ( modelMatrix * wq ).xyz;
}
`,u=`
varying vec3 vHallAt;
uniform vec4 uLampAt[6];
uniform vec4 uLampHue[6];
uniform vec4 uAlarm;
#ifdef HALL_SHELL
uniform float uSeeIn;
#endif
#ifdef HALL_OPEN
uniform float uOpen;
uniform vec4 uSeeThrough;
float hallDither( vec2 p ) { return fract( 52.9829189 * fract( dot( floor( p ), vec2( 0.06711056, 0.00583715 ) ) ) ); }
#endif
`,d=`
#ifdef HALL_SHELL
if ( ! gl_FrontFacing && ( uSeeIn < 0.5 || dot( vViewPosition, vViewPosition ) < 0.36 || ( HALL_SHELL == 1 && abs( vTexN.y ) < 64.0 ) ) ) discard;
#endif
`,f=`
#ifdef HALL_OPEN
{
  float share = vViewPosition.z / max( - uSeeThrough.z, 0.1 ), open = uOpen * smoothstep( 0.97, 0.90, share );
  vec2 off = - vViewPosition.xy - uSeeThrough.xy * share;
  #ifdef HALL_ROOF
    // A vault right before the lens is in the way of everything. It goes, the rest of it stays.
    open = max( open, smoothstep( 4.2, 2.0, length( vViewPosition ) ) );
  #endif
  open = max( open, uSeeThrough.w * smoothstep( 0.95, 0.86, share ) * smoothstep( 1.5, 1.0, length( off ) / max( share, 0.02 ) ) );
  // The camera that stays inside never needs any of it. (Pictures from elsewhere do.)
  if ( uSeeIn < 0.5 && open > hallDither( gl_FragCoord.xy ) ) discard;
}
#endif
`,p=`
vec3 outgoingLight;
{
  vec3 key = normalize( ( viewMatrix * vec4( 0.42, 0.78, 0.46, 0.0 ) ).xyz );
  float bump = dot( normal, key ) - dot( nonPerturbedNormal, key );
  float k = max( HALL_FORM + bump * 0.85, 0.12 );
  #if NUM_DIR_LIGHT_SHADOWS > 0
    float shade = receiveShadow ? getShadow( directionalShadowMap[ 0 ], directionalLightShadows[ 0 ].shadowMapSize, 1.0, directionalLightShadows[ 0 ].shadowBias, directionalLightShadows[ 0 ].shadowRadius, vDirectionalShadowCoord[ 0 ] ) : 1.0;
    k *= mix( HALL_DIM, 1.0, shade );
  #endif
  outgoingLight = diffuseColor.rgb * k;
  #ifdef HALL_DAY
    outgoingLight += diffuseColor.rgb * vDay * uCaveDay * max( HALL_FORM + bump * 0.85, 0.12 );
  #endif
  vec3 eye = normalize( vViewPosition ), glint = vec3( 0.0 ), extra = vec3( 0.0 );
  float gloss = sGloss * 0.9 + 0.05;
  for ( int i = 0; i < 6; i ++ ) {
    vec3 to = uLampAt[ i ].xyz - vHallAt;
    float d = length( to ), fall = max( 1.0 - d / uLampAt[ i ].w, 0.0 );
    if ( fall <= 0.0 ) continue;
    vec3 dir = ( viewMatrix * vec4( to / d, 0.0 ) ).xyz;
    float face = max( dot( normal, dir ), 0.0 );
    extra += uLampHue[ i ].rgb * ( uLampHue[ i ].w + HALL_NEAR * face ) * fall * fall;
    glint += uLampHue[ i ].rgb * pow( max( dot( normal, normalize( dir + eye ) ), 0.0 ), 42.0 ) * fall * step( 0.0, face );
  }
  outgoingLight += diffuseColor.rgb * extra + glint * gloss * 0.34;
  outgoingLight += diffuseColor.rgb * uAlarm.rgb * uAlarm.w;
  #ifdef HALL_SHELL
    if ( ! gl_FrontFacing ) outgoingLight = vec3( 0.0 );
  #endif
}
`;function m(t){return n=>{Object.assign(n.uniforms,c,t.open?{uOpen:t.open,uSeeThrough:e.uSeeThrough}:{},t.shell?{uSeeIn:e.uSeeIn}:{});let r=`#define HALL_FORM ${t.form}
#define HALL_NEAR ${t.near}
#define HALL_DIM ${t.dim??`0.42`}
${t.open?`#define HALL_OPEN
`:``}${t.roof?`#define HALL_ROOF
`:``}${t.shell?`#define HALL_SHELL ${t.shell}
`:``}`;n.vertexShader=n.vertexShader.replace(`void main() {`,`varying vec3 vHallAt;
void main() {`).replace(`#include <project_vertex>`,`${l}
#include <project_vertex>`);let i=n.fragmentShader.replace(/vec3 outgoingLight = [^;]+;/,p);if(i===n.fragmentShader)throw Error(`three.js has changed: the hall material does not find its place`);n.fragmentShader=i.replace(`void main() {`,`${r}${u}
void main() {`).replace(`#include <clipping_planes_fragment>`,`#include <clipping_planes_fragment>
${t.shell?d:``}${t.open?f:``}`)}}var h={uCaveCut:{value:new i(new Float32Array(4),1,1,t,s)},uCaveBox:{value:new o(0,0,1,0)},uCaveBase:{value:new r},uCaveDay:{value:new a},uCaveShade:{value:0}},g=`uniform sampler2D uCaveCut;
uniform vec4 uCaveBox;
uniform vec2 uCaveBase;
bool caveAt( vec3 p, out vec4 c ) { vec2 q = ( p.xz - uCaveBox.xy ) * uCaveBox.z; if ( uCaveBox.w < 0.5 || q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0 ) return false; c = texture2D( uCaveCut, q ); return true; }
`,_=e=>`{ vec4 cv; if ( caveAt( ${e}, cv ) && cv.a > -0.35 && ${e}.y - uCaveBase.x < cv.g && ${e}.y - uCaveBase.x > cv.r - ( cv.a > 0.0 ? 0.8 : 0.04 ) ) discard; }
`,v=`
{ vec4 cv; if ( caveAt( vHallAt, cv ) && ( cv.a < -0.5 || ( vHallAt.y - uCaveBase.x > cv.b + 0.02 && vHallAt.y - uCaveBase.x > cv.r + 0.10 ) ) ) discard; }
`,y=`
{
  float lie = vHallAt.y - uCaveBase.y + 0.22 * sin( vHallAt.x * 0.21 + vHallAt.z * 0.13 ) + 0.10 * sin( vHallAt.x * 0.67 - vHallAt.z * 0.51 );
  float seam = abs( fract( lie / 2.3 ) - 0.5 ) * 2.3, knob = 0.5 + 0.5 * sin( vHallAt.x * 3.1 + 2.0 * sin( vHallAt.z * 1.9 ) ) * sin( vHallAt.z * 2.7 + 1.7 * sin( vHallAt.x * 2.3 ) );
  float wall = 1.0 - smoothstep( 0.55, 0.85, abs( vHallUp ) ), flint = smoothstep( 0.0, 0.03, 0.045 + 0.10 * knob - seam ) * smoothstep( 0.22, 0.42, knob ) * wall;
  // Not everywhere: they thin out, stop, and go on further along.
  float rich = smoothstep( -0.55, 0.25, sin( vHallAt.x * 0.37 + 1.3 * sin( vHallAt.z * 0.23 ) + floor( lie / 2.3 ) * 2.1 ) + 0.5 * sin( vHallAt.z * 0.61 ) );
  flint *= rich;
  float rind = smoothstep( 0.0, 0.05, 0.075 + 0.10 * knob - seam ) * smoothstep( 0.18, 0.36, knob ) * wall * rich;
  diffuseColor.rgb *= 1.0 + 0.10 * rind;
  diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 0.15, 0.155, 0.17 ), flint );
  sGloss = mix( sGloss, 0.75, flint );
}
`,b=e=>{Object.assign(e.uniforms,h),e.vertexShader=e.vertexShader.replace(`void main() {`,`attribute vec3 aDay;
varying vec3 vDay;
varying float vHallUp;
void main() {`).replace(`#include <project_vertex>`,`vDay = aDay; vHallUp = objectNormal.y;
#include <project_vertex>`),e.fragmentShader=e.fragmentShader.replace(`void main() {`,`#define HALL_DAY
varying vec3 vDay;
varying float vHallUp;
uniform vec3 uCaveDay;
uniform float uCaveShade;
${g}
void main() {`)},x=`( 1.0 - 0.58 * uCaveShade )`,S=null,C=null,w=()=>S||(S=n({key:`cave-rock`,pall:!1,patch:e=>{m({form:`1.0`,near:`0.45`,shell:2,dim:x})(e),b(e),e.fragmentShader=e.fragmentShader.replace(`#include <clipping_planes_fragment>`,`#include <clipping_planes_fragment>
${v}`).replace(`vec3 outgoingLight;`,`${y}
vec3 outgoingLight;`)}}),S.side=2,S),T=()=>C??=n({key:`cave-things`,pall:!1,patch:e=>{m({form:`( 0.80 + 0.26 * dot( nonPerturbedNormal, key ) )`,near:`0.45`,dim:x})(e),b(e),e.fragmentShader=`#define GLOW_SHAPED
${e.fragmentShader}`}});function E(e,t=!1){let r=n({key:t?`hall-roof`:e?`hall-wall`:`hall-floor`,pall:!1,patch:m({form:`1.0`,near:`0.0`,roof:t,shell:e?2:1,...e?{open:e}:{}})});return r.side=2,r}var D=null,O=()=>D??=n({key:`hall-things`,pall:!1,seeThrough:!0,patch:e=>{m({form:`( 0.80 + 0.26 * dot( nonPerturbedNormal, key ) )`,near:`0.35`})(e),e.fragmentShader=`#define GLOW_SHAPED
${e.fragmentShader}`}});export{h as a,O as c,T as i,_ as n,c as o,w as r,E as s,g as t};