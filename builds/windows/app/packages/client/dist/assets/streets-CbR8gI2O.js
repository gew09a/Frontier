import{Ai as e,At as t,Et as n,Fo as r,Ot as i,_a as a,ba as o,ct as s,da as c,fa as l,hs as u,kt as d,ma as f,pa as p,ua as m,xa as h,ya as g}from"./icons-DsoEgUfB.js";import{Br as _,Hi as v,Jr as y,Oi as b,Or as x,Ur as S,Wr as C,ai as w,di as T,gr as E,ia as D,ji as O,jr as k,oi as ee,qr as A,r as j,ra as M,ui as N,xn as P,yi as F,zr as I}from"./index-DStLC9Oi.js";import{a as te,c as ne,n as L,o as re,r as R,s as ie}from"./feet-3lxTsvEW.js";import{d as z}from"./planting-6W02k_Ja.js";var B=352,V=.5,H=B*V,ae=26,U={uFeet:{value:null},uFeetAt:{value:new D(1e6,1e6,1/H,0)}},oe=`
uniform sampler2D uFeet;
uniform vec4 uFeetAt;
vec3 feetAt( vec2 p ) {
  vec2 q = ( p - uFeetAt.xy ) * uFeetAt.z;
  if ( min( q.x, q.y ) < 0.004 || max( q.x, q.y ) > 0.996 ) return vec3( ${R.toFixed(1)}, 0.0, 0.0 );
  vec3 f = textureLod( uFeet, q, 0.0 ).rgb; return vec3( f.r * ${(L+R).toFixed(1)} - ${L.toFixed(1)}, f.g, f.b );
}
`;function se(e){let t=new Uint8Array(B*B*4),n=new Uint8Array(t.length),r=new T(n,B,B,v),i=U.uFeetAt.value;r.minFilter=r.magFilter=b,r.needsUpdate=!0,U.uFeet.value=r,i.set(1e6,1e6,1/H,0);let a=null,o=!0,s=0,c=0,l=(e,n,r)=>{let i=(e.round?e.hx:Math.hypot(e.hx,e.hz))+R,a=Math.cos(e.yaw),o=Math.sin(e.yaw),s=e.wild*255,c=Math.max(0,Math.floor((e.x-i-n)/V)),l=Math.min(351,Math.ceil((e.x+i-n)/V)),u=Math.max(0,Math.floor((e.z-i-r)/V)),d=Math.min(351,Math.ceil((e.z+i-r)/V));for(let i=u;i<=d;i++)for(let u=c;u<=l;u++){let c=n+(u+.5)*V,l=r+(i+.5)*V,d=(i*B+u)*4,f=te(e,c,l),p=Math.max(0,Math.min(255,Math.round((f+L)/(L+R)*255)));if(p<t[d]&&(t[d]=p,t[d+1]=s),e.bare&&f<e.bare&&(t[d+2]=255),e.door){let n=c-e.x,r=l-e.z,i=n*o+r*a-e.hz,s=Math.abs(n*a-r*o);i>-.6&&i<2.4&&s<e.door+.4&&(t[d+2]=Math.max(t[d+2],255*Math.min(1,(e.door+.4-s)/.4)))}}};function*u(n,r){let i=Math.round((n-H/2)/V)*V,a=Math.round((r-H/2)/V)*V,o=Math.floor((i-4)/64),s=Math.floor((i+H+4)/64),c=Math.floor((a-4)/64),u=Math.floor((a+H+4)/64);for(let e=0;e<t.length;e+=4)t[e]=255,t[e+1]=t[e+2]=0,t[e+3]=255;yield 0;let d=0;for(let t=c;t<=u;t++)for(let n=o;n<=s;n++){for(let r of e(n,t))l(ie(r),i,a),++d%24==0&&(yield .4);for(let e of j.all())for(let r of e.structures(n,t,!0)){for(let e of re(r))l(e,i,a);++d%12==0&&(yield .7)}}return{x0:i,z0:a}}let d={update(e,t){s=e,c=t,!a&&(o||Math.abs(i.x+H/2-e)>ae||Math.abs(i.y+H/2-t)>ae)&&(o=!1,a=u(e,t))},work(e){for(;a;){let o=a.next();if(o.done&&(n.set(t),r.needsUpdate=!0,i.set(o.value.x0,o.value.z0,1/H,0),a=null,d.update(s,c)),performance.now()>e)return!0}return!1},stale(){o=!0},dispose(){r.dispose(),U.uFeet.value=null}};return d}var W={turf:[2.2,.05,.95,.1],litter:[2.8,.05,.95,.15],sand:[4.6,.075,1,.06],snow:[7.5,.16,.9,.12],gravel:[4.2,.17,.8,.32],crust:[5.2,.2,.95,.4],cracked:[4.4,.09,.85,.12],ice:[9,.1,1,1.1]},ce=e=>z.map(t=>W[t][e].toFixed(4)).join(`, `),le=z.map(e=>(W[e][1]*(I?.5:1)*512*.35/W[e][0]).toFixed(4)).join(`, `),G=z.length,K={uGrounds:{value:ue(128,128,128,128)},uGroundsBump:{value:ue(128,128,255,255)}};function ue(e,t,n,r){let i=new N(new Uint8Array(Array.from({length:G},()=>[e,t,n,r]).flat()),1,1,G);return i.needsUpdate=!0,i}var de=null;function et(){return de??=(S?k(new URL(`/assets/colour-Be2jU5U_.webp`,``+import.meta.url).href,new URL(`/assets/height-CgV2UBOu.webp`,``+import.meta.url).href,G):I?k(new URL(`/assets/colour-BSAIkZBL.webp`,``+import.meta.url).href,new URL(`/assets/height-Dh-bVKWO.webp`,``+import.meta.url).href,G):k(new URL(`/assets/colour-Cj7JtHJT.webp`,``+import.meta.url).href,new URL(`/assets/height-BrUau_1w.webp`,``+import.meta.url).href,G)).then(({tint:e,bump:t})=>(K.uGrounds.value.dispose(),K.uGroundsBump.value.dispose(),K.uGrounds.value=e,K.uGroundsBump.value=t,!0),e=>(console.warn(`ground textures are missing, the land will look plain`,e),!1))}var tt=`
uniform sampler2DArray uGrounds;
uniform sampler2DArray uGroundsBump;
const float GR_TILE[${G}] = float[]( ${ce(0)} );
const float GR_STEEP[${G}] = float[]( ${le} );
const float GR_COLOUR[${G}] = float[]( ${ce(2)} );
const float GR_GLOSS[${G}] = float[]( ${z.map(e=>(W[e][3]*(I?.35:1)).toFixed(4)).join(`, `)} );
${z.map((e,t)=>`#define GR_${e.toUpperCase()} ${t}`).join(`
`)}
Surf groundFlat( int l, vec2 p ) {
  vec2 uv = p / GR_TILE[ l ];
  vec4 c = texture( uGrounds, vec3( uv, float( l ) ) ), b = texture( uGroundsBump, vec3( uv, float( l ) ) );
  vec2 d = ( b.rg - 0.50196 ) * 2.0 * GR_STEEP[ l ];
  return Surf( pow( max( c.rgb * 2.0, vec3( 0.02 ) ), vec3( GR_COLOUR[ l ] * 1.25 ) ), c.a, b.b, vec3( d.x, 0.0, d.y ) );
}
/** The same down a bank: laid on from whichever sides the ground faces, or grass and gravel would run down it like paint. */
Surf groundRound( int l, vec3 p, vec3 n ) {
  vec3 w = abs( n ); w *= w; w *= w; w /= max( w.x + w.y + w.z, 1e-6 );
  vec3 q = p / GR_TILE[ l ], dx = dFdx( q ), dy = dFdy( q );
#ifdef THRIFTY
  bool top = w.y >= max( w.x, w.z ), side = w.x > w.z; vec2 at = top ? q.xz : side ? q.zy : q.xy, ax = top ? dx.xz : side ? dx.zy : dx.xy, ay = top ? dy.xz : side ? dy.zy : dy.xy;
  vec4 c = textureGrad( uGrounds, vec3( at, float( l ) ), ax, ay ), b = textureGrad( uGroundsBump, vec3( at, float( l ) ), ax, ay ); vec2 d = b.rg - 0.50196;
  vec3 s = top ? vec3( d.x, 0.0, d.y ) : side ? vec3( 0.0, d.y, d.x ) : vec3( d.x, d.y, 0.0 );
#else
  vec3 s = vec3( 0.0 ); vec4 c = vec4( 0.0 ), b = vec4( 0.0 ); float f = float( l ), sum = 0.0;
  if ( w.x > 0.03 ) { vec4 t = textureGrad( uGroundsBump, vec3( q.zy, f ), dx.zy, dy.zy ); c += w.x * textureGrad( uGrounds, vec3( q.zy, f ), dx.zy, dy.zy ); b += w.x * t; vec2 d = t.rg - 0.50196; s += w.x * vec3( 0.0, d.y, d.x ); sum += w.x; }
  if ( w.z > 0.03 ) { vec4 t = textureGrad( uGroundsBump, vec3( q.xy, f ), dx.xy, dy.xy ); c += w.z * textureGrad( uGrounds, vec3( q.xy, f ), dx.xy, dy.xy ); b += w.z * t; vec2 d = t.rg - 0.50196; s += w.z * vec3( d.x, d.y, 0.0 ); sum += w.z; }
  if ( w.y > 0.03 ) { vec4 t = textureGrad( uGroundsBump, vec3( q.xz, f ), dx.xz, dy.xz ); c += w.y * textureGrad( uGrounds, vec3( q.xz, f ), dx.xz, dy.xz ); b += w.y * t; vec2 d = t.rg - 0.50196; s += w.y * vec3( d.x, 0.0, d.y ); sum += w.y; }
  c /= sum; b /= sum; s /= sum;
#endif
  return Surf( pow( max( c.rgb * 2.0, vec3( 0.02 ) ), vec3( GR_COLOUR[ l ] * 1.25 ) ), c.a, b.b, s * 2.0 * GR_STEEP[ l ] );
}
`,q={uEye:{value:new M},uReach:{value:88},uNear:{value:null},uNearAt:{value:new D(0,0,640,1/640)},uFar:{value:null},uUnder:{value:null},uUnderEnd:{value:700},uFigure:{value:Array.from({length:72},()=>new D)},uFigureN:{value:0},uFigureBox:{value:new D(1e6,1e6,1,1)},uHeat:{value:1}},nt=`
uniform vec3 uEye;
uniform float uReach;
float slide( vec3 w, float cell ) { float end = cell * uReach; return smoothstep( end * 0.70, end * 0.96, distance( w, uEye ) ); }
`,rt=`
attribute vec2 aH;
attribute vec4 aN;
attribute vec4 aTone, aRock, aShareA, aShareB, aCrown, aMore;
varying vec3 vWorld;
varying vec3 vUp;
varying vec3 vTone, vRock, vCrown;
varying vec4 vA, vB;
varying vec4 vMore; // snow, heat, wet, beds
varying float vWood, vTorn;
const vec3 aFx = vec3( 0.0 );
${nt}
${A}
vec3 landN;
`,it=`
{
  float cell = abs( position.y );
  vec3 w = vec3( modelMatrix[3][0] + position.x, aH.x, modelMatrix[3][2] + position.z );
  float k = slide( w, cell );
  w.y = mix( aH.x, aH.y, k ) - step( position.y, 0.0 ) * ( cell * 1.6 + 0.6 );
  vec2 f = mix( aN.xy, aN.zw, k );
  landN = vec3( f.x, sqrt( max( 0.0, 1.0 - dot( f, f ) ) ), f.y );
  transformed = vec3( position.x, w.y, position.z );
  // Painted by the slope of a wider piece of ground than it is lit by, or a narrow edge across the squares would come out as a saw.
  vWorld = w; vUp = vec3( aN.z, sqrt( max( 0.0, 1.0 - dot( aN.zw, aN.zw ) ) ), aN.w );
}
vTone = wayLand( aTone.rgb * aTone.rgb ); vRock = aRock.rgb * aRock.rgb; vCrown = wayLand( aCrown.rgb * aCrown.rgb ); vWood = aCrown.a; vTorn = aMore.z;
vA = aShareA; vB = aShareB; vMore = vec4( aMore.xy, aTone.a, aRock.a );
`,at=`
varying vec3 vWorld;
varying vec3 vUp;
varying vec3 vTone, vRock, vCrown;
varying vec4 vA, vB, vMore;
varying float vWood, vTorn;
uniform sampler2D uNear, uFar;
uniform vec4 uNearAt, uFigureBox;
uniform vec4 uFigure[ 72 ];
uniform int uFigureN;
uniform float uHeat, uUnderEnd;
uniform mediump sampler2DArray uUnder;
uniform float uTime, uNight, uShimmer;
uniform vec3 uSkyLow;
vec3 landGlow = vec3( 0.0 );
float mirror = 0.0;
vec4 wayAt( vec2 p ) {
  vec4 far = vec4( texture2D( uFar, ( p + 5120.0 ) / 10240.0 ).r, 0.0, 0.0, 0.0 );
  vec2 q = ( p - uNearAt.xy ) * uNearAt.w, e = abs( q - 0.5 );
  float in_ = 1.0 - smoothstep( 0.46, 0.495, max( e.x, e.y ) );
  return in_ > 0.0 ? mix( far, texture2D( uNear, q ), in_ ) : far;
}
`,ot=`
#include <color_fragment>
{
  vec2 wp = vWorld.xz;
  float dist = vViewPosition.z, near_ = 1.0 - smoothstep( 70.0, 220.0, dist ), mid_ = 1.0 - smoothstep( 500.0, 1600.0, dist );
  // The same pictures many times larger: slow drifts of tone, so that no meadow is a carpet.
  vec4 drift = texture( uSurfTint, vec3( wp / 31.0, float( SURF_EARTH ) ) );
  float n = drift.a, wide = texture( uSurfTint, vec3( wp.yx / 97.0 + 0.37, float( SURF_STONE ) ) ).a, vast = texture( uSurfTint, vec3( wp / 610.0 + 0.11, float( SURF_STONE ) ) ).a;

  // The two pictures that count most here, one laid over the other by the height of their own stones.
  // From which side it is seen: near by, the triangle says so. The rounded normal of a narrow cliff looks somewhere else, and its picture would be drawn out into hair.
  vec3 side = normalize( cross( dFdx( vWorld ), dFdy( vWorld ) ) ); side = normalize( mix( side.y < 0.0 ? - side : side, vUp, smoothstep( 120.0, 320.0, dist ) ) );
  bool bank = min( vUp.y, side.y ) < ${_(`0.76`,`0.86`)} && dist < 320.0;
  float w[ 8 ];
  w[ 0 ] = vA.x; w[ 1 ] = vA.y; w[ 2 ] = vA.z; w[ 3 ] = vA.w; w[ 4 ] = vB.x; w[ 5 ] = vB.y; w[ 6 ] = vB.z; w[ 7 ] = vB.w;
  int p0 = 0, p1 = 1; float w0 = -1.0, w1 = -1.0;
  for ( int i = 0; i < 8; i ++ ) { if ( w[ i ] > w0 ) { p1 = p0; w1 = w0; p0 = i; w0 = w[ i ]; } else if ( w[ i ] > w1 ) { p1 = i; w1 = w[ i ]; } }
  Surf s; if ( bank ) s = groundRound( p0, vWorld, side ); else s = groundFlat( p0, wp );
  float gloss = GR_GLOSS[ p0 ], turfy = p0 == GR_TURF ? 1.0 : 0.0, crusty = p0 == GR_CRUST ? 1.0 : 0.0;
  if ( w1 > 0.04 ) {
    Surf o; if ( bank ) o = groundRound( p1, vWorld, side ); else o = groundFlat( p1, wp );
    // Patches a few metres across, not a mixture: here there is moss, and there there is not.
    float t = clamp( w1 / ( w0 + w1 ) + ( n - 0.5 ) * 0.9 + ( wide - 0.5 ) * 0.5, 0.0, 1.0 ), e = surfEdge( s, o, t, 0.16 );
    s = surfOver( s, o, t, 0.16 ); gloss = mix( gloss, GR_GLOSS[ p1 ], e );
    turfy = mix( turfy, p1 == GR_TURF ? 1.0 : 0.0, e ); crusty = mix( crusty, p1 == GR_CRUST ? 1.0 : 0.0, e );
  }
  ${I?`// Cracked earth lies open only here and there; in between dust has filled the joints.
  float dust = ( p0 == GR_CRACKED ? 1.0 : p1 == GR_CRACKED ? 0.6 : 0.0 ) * mix( 0.30, 1.0, smoothstep( 0.42, 0.66, n * 0.62 + wide * 0.46 ) );
  s.slope *= 1.0 - 0.78 * dust; s.tint = mix( s.tint, vec3( 1.0 ), 0.72 * dust ); s.open = mix( s.open, 1.0, 0.85 * dust );`:``}
  vec3 col = vTone * ( 0.70 + 0.42 * wide + 0.20 * vast );
  ${I?`// Snow, by its colour: light, and of no colour. In the sun it stays below white, or nothing on it could be read.
  float snowy_ = smoothstep( 0.34, 0.55, dot( vTone, vec3( 0.30, 0.56, 0.14 ) ) ) * smoothstep( 0.70, 0.84, min( vTone.r, min( vTone.g, vTone.b ) ) / max( vTone.r, max( vTone.g, max( vTone.b, 0.01 ) ) ) );
  col *= 1.0 - 0.11 * snowy_;`:``}
  ${I?`{
    float a = smoothstep( 0.40, 0.60, n * 0.62 + drift.g * 0.38 ), b = smoothstep( 0.52, 0.70, texture( uSurfTint, vec3( wp / 13.0 + 0.61, float( SURF_EARTH ) ) ).a * 0.6 + wide * 0.4 ), live = turfy * mid_;
    col = mix( col, mix( col * vec3( 0.80, 0.88, 0.86 ), col * vec3( 1.13, 1.07, 0.93 ), a ), live * 0.85 );
    col = mix( col, col * vec3( 1.20, 1.08, 0.82 ), b * live * 0.45 );
  }`:``}
  // Bare soil where the grass has given up.
  float worn_ = turfy * smoothstep( 0.92, 1.25, n + wide * 0.72 ) * mid_;
  col = mix( col, col * vec3( 0.92, 0.72, 0.56 ), worn_ * 0.75 );
  // From above a wood is its crowns; beyond the last single tree, the ground itself wears them.
  float roof = vWood * smoothstep( 90.0, 420.0, dist );
  if ( roof > 0.0 ) {
    float lump = texture( uSurfTint, vec3( wp / 52.0, float( SURF_COBBLE ) ) ).a, lump2 = texture( uSurfTint, vec3( wp / 131.0 + 0.3, float( SURF_COBBLE ) ) ).a;
    vec3 leaf = vCrown * ( 0.50 + 0.62 * mix( lump, 0.55, smoothstep( 1500.0, 4000.0, dist ) ) + 0.32 * lump2 );
    col = mix( col, leaf, roof ); s.tint = mix( s.tint, vec3( 1.0 ), roof ); s.open = mix( s.open, 1.0, roof ); s.slope *= 1.0 - roof; gloss *= 1.0 - roof;
  }

  // Heat: the cracks of the crust go down to where it is still soft.
  if ( vMore.y > 0.02 ) {
    float seam = ( 1.0 - smoothstep( 0.02, 0.16, s.h ) ) * crusty, breath = 0.72 + 0.28 * sin( uTime * 0.7 + wp.x * 0.11 + wp.y * 0.07 + wide * 9.0 );
    float hot = seam * smoothstep( 0.35, 0.75, vMore.y + ( wide - 0.5 ) * 0.9 ) * breath * uHeat;
    landGlow = mix( vec3( 0.75, 0.10, 0.015 ), vec3( 1.0, 0.42, 0.08 ), hot ) * hot * ( 0.35 + 0.65 * mid_ );
  }

  // Where worlds were torn: pieces of three of them side by side, frost, ember and something that is not ground, and light where they do not meet.
  if ( vTorn > 0.02 ) {
    float k = smoothstep( 0.12, 0.55, vTorn ), m = vast * 0.5 + texture( uSurfTint, vec3( wp.yx / 230.0 + 0.62, float( SURF_EARTH ) ) ).a * 0.5 + ( wide - 0.5 ) * 0.10 + ( n - 0.5 ) * 0.05;
    float frost = smoothstep( 0.545, 0.56, m ), deep = smoothstep( 0.455, 0.44, m ), seam = ( 1.0 - smoothstep( 0.02, 0.15, s.h ) );
    vec3 piece = mix( col * vec3( 1.10, 0.86, 0.78 ), vec3( 0.36, 0.46, 0.56 ) * ( 0.72 + 0.5 * n ), frost * 0.82 );
    piece = mix( piece, vec3( 0.050, 0.040, 0.085 ) * ( 0.6 + 1.0 * wide ), deep * 0.86 );
    gloss = mix( gloss, mix( gloss, 0.9, max( frost, deep ) ), k );
    float rim = max( 1.0 - smoothstep( 0.0, 0.011, abs( m - 0.552 ) ), 1.0 - smoothstep( 0.0, 0.011, abs( m - 0.448 ) ) ), beat = 0.62 + 0.38 * sin( uTime * 0.8 + wp.x * 0.05 - wp.y * 0.04 );
    col = mix( col, piece * ( 1.0 - 0.6 * rim ), k );
    landGlow += k * ( rim * rim * beat * mix( vec3( 0.55, 0.16, 0.85 ), vec3( 0.12, 0.72, 0.90 ), step( 0.5, m ) ) * 0.85
      + seam * beat * near_ * ( deep * vec3( 0.32, 0.12, 0.70 ) + ( 1.0 - frost ) * ( 1.0 - deep ) * vec3( 0.75, 0.24, 0.05 ) ) * 0.55 );
  }

  // Rock wherever it is too steep for anything to hold on.
  float steep = smoothstep( 0.80, 0.64, vUp.y + ( n - 0.5 ) * 0.14 + ( wide - 0.5 ) * 0.10 );
  if ( steep > 0.0 ) {
    Surf crag = surfRound( SURF_STONE, vWorld * vec3( 1.0, 1.35, 1.0 ), side, 2.6 );
    float k = surfEdge( s, crag, steep, 0.2 ), beds = vMore.w;
    // Beds of paler and darker stone, dipping a little, with a dark seam under every one. Large ones far away, or they would only flicker.
    float dip = vWorld.x * 0.045 - vWorld.z * 0.03 + ( n - 0.5 ) * 1.6 + wide * 3.0;
    float lay = ( vWorld.y + dip ) * 0.42, bed = fract( lay ), dice = fract( sin( floor( lay ) * 43.7 ) * 917.3 );
    float lay2 = ( vWorld.y + dip * 1.4 + vast * 14.0 ) * 0.085, bed2 = fract( lay2 ), dice2 = fract( sin( floor( lay2 ) * 78.2 ) * 531.7 );
    float fine = mix( 1.0, ( 0.74 + 0.5 * dice ) * ( 0.62 + 0.38 * smoothstep( 0.0, 0.24, bed ) ), beds * ( 1.0 - smoothstep( 180.0, 600.0, dist ) ) );
    float bold = mix( 1.0, ( 0.72 + 0.56 * dice2 ) * ( 0.74 + 0.26 * smoothstep( 0.0, 0.16, bed2 ) ), beds );
    // Water has run down it since before there were people: ribs, and dark clefts between them.
    vec2 face = vec2( ( abs( side.x ) > abs( side.z ) ? vWorld.z + vWorld.x * 0.3 : vWorld.x + vWorld.z * 0.3 ) * 0.026, vWorld.y * 0.009 ); float blur = 1.4 * near_;
    float rib = texture( uSurfTint, vec3( face, float( SURF_EARTH ) ), blur ).a * 0.6 + texture( uSurfTint, vec3( face * vec2( 0.31, 0.22 ) + 0.4, float( SURF_STONE ) ), blur ).a * 0.4;
    vec3 rock = vRock * fine * bold * mix( 1.0, 0.45 + 1.05 * smoothstep( 0.22, 0.78, rib ), smoothstep( 0.80, 0.5, vUp.y ) ) * ( 0.8 + 0.4 * n );
    // Whatever leans back far enough holds a little of what grows above, or a little snow.
    rock = mix( rock, vTone * 0.85, smoothstep( 0.44, 0.74, vUp.y ) * smoothstep( 0.35, 0.68, n + ( rib - 0.5 ) * 0.4 ) * 0.75 );
    col = mix( col, rock, k ); s = surfOver( s, crag, steep, 0.2 ); gloss = mix( gloss, 0.4, k ); landGlow *= 1.0 - k;
  }

  // ── Where people walk ──
  vec4 way = wayAt( wp + ( vec2( n, drift.g ) - 0.5 ) * 2.0 * near_ );
  float road = ( 1.0 - way.r ) * 8.0, settled = smoothstep( ${_(`0.12, 0.78`,`0.22, 0.72`)}, way.g ), grade = way.b, worn = max( ${_(`wayShare( road, n )`,`1.0 - smoothstep( 1.75, 3.15, road )`)}, settled );
  ${I?`{
    float tired = ( smoothstep( 4.6, 2.2, road + ( n - 0.5 ) * 2.0 ) + smoothstep( 0.02, 0.45, way.g ) ) * 0.5 * near_ * ( 1.0 - 0.8 * vMore.x );
    col = mix( col, col * vec3( 1.12, 1.03, 0.86 ), tired * 0.6 );
  }`:``}
  if ( worn > 0.0 ) {
    Surf soil = surfFlat( SURF_EARTH, wp, 1.2 );
    // Trodden earth has the colour of the country, darker, and a brown of its own.
    vec3 dirt = mix( vTone * vec3( 0.80, 0.70, 0.60 ), mix( vec3( 0.150, 0.108, 0.074 ), vec3( 0.262, 0.196, 0.138 ), clamp( n * 0.8 + wide * 0.4 - 0.1, 0.0, 1.0 ) ), 0.62 * ( 1.0 - vMore.x * 0.7 ) );
    float rut = ( 1.0 - smoothstep( 0.10, 0.42, abs( road - 0.92 - ( n - 0.5 ) * 0.5 ) ) ) * ( 1.0 - settled ) * ( 1.0 - smoothstep( 18.0, 60.0, dist ) );
    ${I?`// Dust of the country, as light as its own soil: pale on the downs, black in the Gloam.
    float day = clamp( dot( vTone, vec3( 0.30, 0.56, 0.14 ) ) * 5.2, 0.26, 1.15 );
    dirt = mix( vTone * vec3( 1.22, 0.98, 0.78 ), mix( vec3( 0.250, 0.182, 0.114 ), vec3( 0.440, 0.338, 0.220 ), clamp( n * 0.9 + wide * 0.4 - 0.15, 0.0, 1.0 ) ) * day, 0.58 * ( 1.0 - vMore.x * 0.7 ) );
    // Where the soil is all but black, a way is the paler for the feet on it, or nobody would find it.
    dirt *= 1.0 + 0.7 * ( 1.0 - smoothstep( 0.035, 0.12, day / 5.2 ) );
    // Over snow a road is trodden snow, grey, and only in the ruts a little of what lies below.
    dirt = mix( dirt, vTone * mix( vec3( 0.50, 0.53, 0.59 ), vec3( 0.42, 0.38, 0.34 ), rut * 0.6 + 0.35 * n ), snowy_ );`:``}
    dirt *= 1.0 - ${_(`0.20`,`0.34`)} * rut;
    float t = surfEdge( s, soil, worn, ${_(`0.34`,`0.22`)} ), wet = 0.5 + 0.3 * rut;
    Surf under = soil;
    if ( grade > ${_(`0.36`,`0.45`)} ) {
      Surf stones = surfFlat( SURF_COBBLE, wp, grade > 0.84 ? ${_(`1.25`,`1.7`)} : 1.0 );
      vec3 st = mix( vec3( 0.178, 0.160, 0.136 ), vec3( 0.262, 0.238, 0.203 ), smoothstep( 0.6, 1.0, grade ) ) * ( 0.84 + 0.32 * wide );
      float laid = smoothstep( ${_(`0.40, 0.64`,`0.45, 0.6`)}, grade + ${_(`( n - 0.5 ) * 0.16`,`0.0`)} ) * ( 1.0 - ${_(`0.5`,`0.8`)} * smoothstep( 0.62, 0.86, n ) ), up = surfEdge( soil, stones, ${_(`0.06 + 0.86`,`0.30 + 0.62`)} * laid, ${_(`0.36`,`0.10`)} );
      dirt = mix( dirt * ${_(`mix( 1.0, 0.86, smoothstep( 0.36, 0.60, grade ) )`,`0.8`)}, st, up ); under = surfOver( soil, stones, ${_(`0.06 + 0.86`,`0.30 + 0.62`)} * laid, ${_(`0.36`,`0.10`)} ); wet = mix( wet, 0.5, up );
    }
    col = mix( col, dirt, t ); s = surfOver( s, under, worn, ${_(`0.34`,`0.22`)} ); gloss = mix( gloss, wet, t ); landGlow *= 1.0 - t;
  }
  ${I?`
  if ( dist < 90.0 ) {
    vec3 foot = feetAt( wp + ( vec2( n, drift.g ) - 0.5 ) * 0.5 ); float off = max( foot.x, 0.0 );
    if ( off < 3.4 ) {
      float tree = smoothstep( 0.55, 0.95, foot.y ), snowy = smoothstep( 0.15, 0.6, vMore.x );
      Surf earth = surfFlat( SURF_EARTH, wp, 1.2 );
      float heap = ( 1.0 - smoothstep( 0.0, mix( 0.75, 1.9, tree ), off + ( earth.h - 0.5 ) * 0.5 ) ) * ( 1.0 - 0.8 * foot.z ) * ( 1.0 - 0.6 * snowy ), k = surfEdge( s, earth, heap * 0.82, 0.30 );
      vec3 own = vTone * vec3( 0.80, 0.70, 0.58 ), heaped = mix( mix( own, vec3( 0.165, 0.122, 0.078 ), 0.35 ), col * 0.80, 0.40 );
      heaped = mix( heaped, mix( mix( own, vec3( 0.170, 0.112, 0.056 ), 0.45 ), col * 0.75, 0.35 + 0.3 * n ), tree );
      heaped = mix( heaped, mix( vec3( 0.120, 0.135, 0.058 ), col * 0.8, 0.55 ), smoothstep( 0.45, 0.6, grade ) * smoothstep( 0.4, 0.9, worn ) * ( 1.0 - snowy ) );
      col = mix( col, heaped, k ); s = surfOver( s, earth, heap * 0.82, 0.30 ); gloss *= 1.0 - 0.6 * k; landGlow *= 1.0 - k;
      col *= 1.0 - ( 0.38 * exp( - off * 4.2 ) + 0.18 * exp( - off * 1.1 ) ) * ( 1.0 - smoothstep( 50.0, 90.0, dist ) );
    }
  }
`:``}
  // Chalk, where somebody has cut a picture into the hill. Asked only inside its box, so it costs nobody else anything.
  vec2 fig = abs( wp - uFigureBox.xy );
  if ( uFigureN > 0 && fig.x < uFigureBox.z && fig.y < uFigureBox.w ) {
    float best = 1e6;
    for ( int i = 0; i < uFigureN; i ++ ) { vec4 g = uFigure[ i ]; vec2 ba = g.zw - g.xy, pa = wp - g.xy, q = pa - ba * clamp( dot( pa, ba ) / max( dot( ba, ba ), 0.001 ), 0.0, 1.0 ); best = min( best, dot( q, q ) ); }
    // Four paces wide, ragged where the turf leans over it; from afar the edge is as soft as one point of the picture.
    float soft = max( 0.16, fwidth( wp.x ) + fwidth( wp.y ) ), k = 1.0 - smoothstep( 1.8 - soft * 0.5, 1.8 + soft, sqrt( best ) + ( n - 0.5 ) * 0.7 * near_ );
    col = mix( col, vec3( 0.80, 0.78, 0.70 ) * ( 0.86 + 0.2 * n ), k * 0.94 ); gloss *= 1.0 - k; landGlow *= 1.0 - k; s.tint = mix( s.tint, vec3( 1.0 ), k * 0.6 ); s.open = mix( s.open, 1.0, k * 0.5 );
  }
  // The shore: dark and shining where water has just been.
  float damp_ = smoothstep( 0.15, 0.8, vMore.z + ( n - 0.5 ) * 0.25 );
  col *= 1.0 - 0.46 * damp_; gloss = mix( gloss, 1.0, damp_ * 0.8 );
  ${I?`// Rain stands in the hollows of ways and yards, and here and there in the grass, and only where it is flat.
  #ifndef THRIFTY
  if ( uRained.x > 0.01 ) sPuddle = puddleAt( wp, max( worn, crusty * 0.5 ), vUp.y, dist ) * ( 1.0 - snowy_ );
  #endif`:``}
  // Under trees less of the sky gets through. Beyond the player's surroundings this is all the shadow there is.
  if ( dist < uUnderEnd ) {
    vec2 sq = floor( wp / ${256 .toFixed(1)} );
    col *= 1.0 - 0.56 * texture( uUnder, vec3( wp / ${256 .toFixed(1)} - sq, mod( sq.x, ${16 .toFixed(1)} ) + ${16 .toFixed(1)} * mod( sq.y, ${16 .toFixed(1)} ) ) ).r * smoothstep( 8.0, 60.0, dist ) * ( 1.0 - smoothstep( uUnderEnd * 0.75, uUnderEnd, dist ) );
  }
  // Lamps and fires: by day one hardly sees what they throw on the ground, at night it is all there is.
  col += ( col + 0.012 ) * vec3( 2.6, 1.15, 0.24 ) * way.a * way.a * ( ${y?`0.04 + 4.06`:`0.7 + 3.4`} * uNight );
  // Over hot plains the air mirrors the sky wherever one looks along the ground: water that is never there when one comes.
  if ( uShimmer > 0.05 && vUp.y > 0.985 ) {
    float fall = ( cameraPosition.y - vWorld.y ) / max( dist, 1.0 ), wave = texture( uSurfTint, vec3( wp / vec2( 260.0, 190.0 ) + vec2( uTime * 0.012, uTime * 0.02 ), float( SURF_EARTH ) ) ).a;
    mirror = uShimmer * smoothstep( 90.0, 260.0, dist ) * ( 1.0 - smoothstep( 900.0, 1700.0, dist ) ) * smoothstep( 0.030, 0.008, fall + ( wave - 0.5 ) * 0.022 ) * smoothstep( 0.985, 0.997, vUp.y );
  }
  // Pictures blur into their average far away; the bumps would only shimmer.
  diffuseColor.rgb = col * mix( vec3( 1.0 ), s.tint * s.open, 0.30 + 0.70 * near_ );
  sPos = vWorld; sSlope = s.slope * near_; sGloss = gloss;
}
`;function st(){let e=E({key:`continent-ground`,surfaced:!1,patch:e=>{Object.assign(e.uniforms,q,K,I?U:{},{uNight:P.uNight,uShimmer:P.uShimmer,uSkyLow:P.uSkyLow}),e.vertexShader=e.vertexShader.replace(`attribute vec3 aFx;`,rt).replace(/#include <beginnormal_vertex>[^\n]*\n[^\n]*/,`vec3 transformed;
${it}
vec3 objectNormal = landN;`).replace(`#include <defaultnormal_vertex>`,`vec3 transformedNormal = ( viewMatrix * vec4( landN, 0.0 ) ).xyz;`).replace(`#include <begin_vertex>`,``),e.fragmentShader=e.fragmentShader.replace(`void main() {`,`${tt}
${at}
${I?x+ne+oe:``}
void main() {`).replace(`#include <color_fragment>`,ot).replace(`#include <opaque_fragment>`,`outgoingLight = mix( outgoingLight + landGlow, uSkyLow * 0.96, mirror * 0.8 );
#include <opaque_fragment>`)}});return e.vertexColors=!1,e}var[ct,lt,ut,dt]=C===`paint`?[`0.215`,`0.30`,`0.24`,`0.46`]:S?[`0.15`,`0.21`,`0.17`,`0.42`]:[`0.265`,`0.42`,`0.36`,`0.62`],en=`
attribute vec4 aWay;
attribute float aSort;
varying vec4 vWay;
varying float vSort;
varying vec3 vGround;
`,tn=`
varying vec4 vWay;
varying float vSort;
varying vec3 vGround;
uniform sampler2D uNear;
uniform vec4 uNearAt;
uniform float uNight;
float pHash( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
vec2 pHash2( vec2 p ) { return vec2( pHash( p ), pHash( p + 17.3 ) ); }
float pNoise( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( pHash( i ), pHash( i + vec2( 1, 0 ) ), f.x ), mix( pHash( i + vec2( 0, 1 ) ), pHash( i + vec2( 1, 1 ) ), f.x ), f.y ); }
/** Stones in rows: \`d\` metres to the nearest joint, \`id\` which stone. Every row is shifted, and no two stones are of one length. */
struct Stone { float d; float id; vec2 to; };
Stone laid( vec2 p, vec2 size ) {
  float r = floor( p.y / size.y ), fy = p.y - r * size.y, x = p.x / size.x + pHash( vec2( r, 3.7 ) ) * 7.0 + 0.16 * sin( p.x / size.x * 2.7 + r * 1.9 ), c = floor( x ), fx = ( x - c ) * size.x;
  vec2 e = min( vec2( fx, fy ), size - vec2( fx, fy ) );
  return Stone( min( e.x, e.y ), pHash( vec2( c, r ) ), vec2( fx, fy ) / size - 0.5 );
}
/** Stones as they came out of the river: rounded, of every size, fitted. */
Stone cobble( vec2 p, float size ) {
  vec2 q = p / size, i = floor( q ), f = fract( q ), best = vec2( 0.0 ), cell = vec2( 0.0 ); float d = 9.0;
  for ( int y = -1; y <= 1; y ++ ) for ( int x = -1; x <= 1; x ++ ) { vec2 g = vec2( float( x ), float( y ) ), o = 0.5 + 0.36 * ( pHash2( i + g ) - 0.5 ) * 2.0, r = g + o - f; float l = dot( r, r ); if ( l < d ) { d = l; best = r; cell = i + g; } }
  float e = 9.0;
  for ( int y = -1; y <= 1; y ++ ) for ( int x = -1; x <= 1; x ++ ) { vec2 g = vec2( float( x ), float( y ) ), o = 0.5 + 0.36 * ( pHash2( i + g ) - 0.5 ) * 2.0, r = g + o - f; if ( dot( r - best, r - best ) > 0.0001 ) e = min( e, dot( 0.5 * ( best + r ), normalize( r - best ) ) ); }
  return Stone( e * size, pHash( cell ), - best );
}
vec3 pTilt = vec3( 0.0 );
/** One stone: its own shade, darker in the joint, rounded towards it. \`w\` half a joint, \`fine\` fades with distance. */
vec3 face( Stone s, vec3 c, float w, float fine, float vary ) {
  float in_ = smoothstep( w * 0.4, w * 2.1, s.d ), edge = 1.0 - smoothstep( w, w * 5.0, s.d );
  pTilt = vec3( s.to.x, 0.0, s.to.y ) * edge * ${C===`paint`?`0.30`:`0.55`} * fine;
  c *= 1.0 + ( s.id - 0.5 ) * vary * ( 0.35 + 0.65 * fine );
  ${C===`paint`?`// Painted: one stone warm, the next one cool, the crown of each a little lighter, and the shade between them brown and not black.
  float hue = fract( s.id * 7.31 ); c *= mix( vec3( 1.10, 1.0, 0.84 ), vec3( 0.92, 0.99, 1.13 ), smoothstep( 0.25, 0.85, hue ) );
  c *= mix( 1.0, 0.90 + 0.20 * smoothstep( w * 1.5, w * 7.0, s.d ), fine );
  return mix( c * 0.93, mix( c * vec3( 0.52, 0.44, 0.38 ), c, in_ ), fine );`:`c = mix( c, c * vec3( 1.05, 1.0, 0.92 ), step( 0.72, s.id ) * 0.7 );
  return c * mix( 0.93, mix( ${dt}, 1.0, in_ ), fine );`}
}
`,nn=`
#include <color_fragment>
{
  vec2 wp = vGround.xz; float dist = vViewPosition.z, near_ = 1.0 - smoothstep( 26.0, 95.0, dist ), fine = 1.0 - smoothstep( 9.0, 42.0, dist );
  float n = pNoise( wp * 0.33 ), m = pNoise( wp * 1.7 + 4.0 ), wide = pNoise( wp * 0.071 + 9.0 ), sort = floor( vSort + 0.5 ), rag = pNoise( wp * 2.6 ) * 0.62 + pNoise( wp * 7.0 ) * 0.38;${S?` rag = rag * 0.62 + mix( 0.19, pNoise( wp * 15.0 ) * 0.24 + pNoise( wp * 31.0 ) * 0.14, fine );`:``}
  vec3 c = vec3( 0.2 ); float gloss = 0.35;
  if ( sort < 1.5 ) { c = vColor.rgb * ( 0.94 + 0.12 * m ); gloss = 0.4;
  } else if ( sort > 11.5 ) {
    // The open field: furrows along the strip, and at its edge the grass that nobody ploughs because it is the boundary.
    if ( vWay.x > - 0.34 * rag ) discard;
    float w = vWay.z + 0.05 * ( m - 0.5 ), f = w * 11.4, ridge_ = sin( f );
    if ( sort < 12.5 ) { c = mix( vec3( 0.094, 0.066, 0.043 ), vec3( 0.136, 0.099, 0.066 ), 0.5 * m + 0.5 * wide ); c *= mix( 1.0, 0.84 + 0.20 * ridge_, fine ); pTilt = vec3( 0.0, 0.0, 0.0 ); float clod = pNoise( wp * 5.0 ); c *= 0.92 + 0.16 * clod; gloss = 0.16; }
    else if ( sort < 13.5 ) { c = mix( vec3( 0.250, 0.196, 0.104 ), vec3( 0.318, 0.254, 0.138 ), 0.5 * m + 0.5 * wide ); float stalk = smoothstep( 0.35, 0.95, ridge_ ) * smoothstep( 0.3, 0.7, pNoise( vec2( vWay.y * 9.0, w * 3.0 ) ) ); c = mix( c * 0.86, c * 1.16, mix( 0.5, stalk, fine ) ); gloss = 0.12; }
    else { float swath = 0.5 + 0.5 * sin( w * 2.7 ); c = mix( vec3( 0.142, 0.158, 0.062 ), vec3( 0.196, 0.200, 0.088 ), swath * 0.7 + 0.3 * m ); gloss = 0.12; }
    c *= mix( 0.86, 1.0, smoothstep( 0.0, 0.5, - vWay.x ) );
  } else if ( sort > 10.5 ) {
    // The gutter: long stones on edge, sunk, and always a little wet.
    if ( vWay.x > 0.02 - 0.10 * rag ) discard;
    c = face( laid( vec2( vWay.y, vWay.x * 2.0 ), vec2( 0.46, 0.31 ) ), vec3( 0.122, 0.112, 0.096 ), 0.013, fine, 0.26 ); gloss = 0.85;
    float wet = smoothstep( 0.42, 0.7, pNoise( vec2( vWay.y * 0.5, 3.0 ) ) ); c *= 1.0 - 0.28 * wet;
  } else if ( sort > 9.5 ) {
    // Cobbles from wall to wall. Towards the houses there are fewer of them, and the last ones lie by themselves in the earth.
    Stone s = cobble( wp + 0.07 * vec2( n, m ), ${ct} );
    float inn = - vWay.x + ( rag - 0.5 ) * 0.7; if ( s.id > smoothstep( -0.28, 0.62, inn ) + 0.02 ) discard;
    c = face( s, mix( vec3( 0.168, 0.150, 0.124 ), vec3( 0.224, 0.203, 0.170 ), 0.6 * n + 0.4 * wide ), ${S?`0.009`:`0.015`}, fine, ${C===`paint`?`0.40`:S?`0.62`:`0.32`} );
    float track = 1.0 - smoothstep( 0.2, 0.6, abs( vWay.y - 0.95 - 0.35 * ( n - 0.5 ) ) ), dirt = smoothstep( 0.46, 0.84, m * 0.55 + wide * 0.6 ) * ( 1.0 - track * 0.7 );
    // Polished where everybody goes; elsewhere earth, straw and moss fill the joints, and here and there a stone has been missing for years.
    c = mix( c, c * 1.12 + 0.006, track * 0.6 ); c = mix( c, vec3( 0.142, 0.112, 0.077 ), dirt * 0.55 ); if ( s.id < 0.035 ) { c = vec3( 0.128, 0.100, 0.070 ); pTilt = vec3( 0.0 ); }
    float moss = ( 1.0 - smoothstep( 0.1, 1.0, inn ) ) * smoothstep( 0.40, 0.72, m ) * ( 1.0 - smoothstep( 0.012, 0.06, s.d ) * 0.6 ); c = mix( c, vec3( 0.088, 0.102, 0.044 ), moss * 0.55 ); gloss = 0.32 + 0.4 * track;
  } else if ( sort > 8.5 ) {
    // Earth. Two ruts where wheels go, a little grass between them if few do, stones that work their way up every winter, and water in the hollows.
    float e = - vWay.x; if ( e < 0.75 * rag - 0.12 ) discard;
    float in_ = smoothstep( 0.0, 1.0, e - ( rag - 0.5 ) * 0.6 ), side = vWay.y - 0.74 - 0.3 * ( n - 0.5 ), rut = ( 1.0 - smoothstep( 0.10, 0.34, abs( side ) ) ) * step( vWay.y, 4.0 );
    c = mix( vec3( 0.140, 0.104, 0.070 ), vec3( 0.206, 0.158, 0.108 ), 0.55 * n + 0.45 * m ); c *= mix( 0.80, 1.0, in_ ) * ( 1.0 - 0.26 * rut ) * ( 0.95 + 0.10 * pNoise( wp * 6.0 ) );
    pTilt = vec3( 0.0 ); gloss = 0.2 + 0.25 * rut;
    Stone s = cobble( wp, ${ut} ); float up_ = step( 0.90, s.id + 0.34 * ( pNoise( wp * 0.5 + 7.0 ) - 0.5 ) ) * smoothstep( 0.02, 0.06, s.d ); if ( up_ > 0.0 ) { vec3 k = face( s, vec3( 0.198, 0.178, 0.146 ), 0.03, fine, 0.3 ); c = mix( c, k, up_ * 0.85 * near_ ); pTilt *= up_; }
    float green_ = smoothstep( 0.52, 0.74, m * 0.6 + n * 0.5 ) * ( 1.0 - smoothstep( 0.12, 0.42, vWay.y ) ) * step( vWay.y, 4.0 ) + ( 1.0 - in_ ) * 0.7 * smoothstep( 0.35, 0.65, m ); c = mix( c, vec3( 0.096, 0.112, 0.046 ), clamp( green_, 0.0, 1.0 ) * 0.62 );
    float pool = smoothstep( 0.68, 0.74, pNoise( wp * 0.62 + 31.0 ) * 0.72 + 0.28 * max( rut, 0.45 * step( 4.0, vWay.y ) ) ) * in_; c = mix( c, vec3( 0.088, 0.076, 0.060 ), pool * 0.62 ); pTilt *= 1.0 - pool; gloss = mix( gloss, 1.25, pool );
  } else if ( sort > 7.5 ) {
    float r = vWay.x; c = face( laid( vec2( vWay.y, r ), vec2( 0.52, 0.42 ) ), mix( vec3( 0.246, 0.226, 0.190 ), vec3( 0.300, 0.278, 0.236 ), step( 0.5, fract( r / 0.84 ) ) ), 0.012, fine, 0.18 );
  } else {
    // Ground with an edge that frays: grass comes in, stones lie out.
    if ( vWay.x > - 0.62 * rag + 0.10 ) discard;
    float in_ = smoothstep( 0.1, 0.9, - vWay.x + ( rag - 0.5 ) * 0.5 );
    vec3 earth = mix( vec3( 0.148, 0.112, 0.076 ), vec3( 0.206, 0.160, 0.112 ), 0.6 * n + 0.4 * m );
    c = earth * mix( 0.80, 1.0, in_ ); gloss = 0.2;
    if ( sort > 4.5 && sort < 5.5 ) { Stone s = cobble( wp, 0.115 ); c = mix( earth, face( s, vec3( 0.232, 0.208, 0.170 ), 0.012, fine, 0.42 ), ( 0.52 + 0.3 * n ) * in_ ); }
    else if ( sort > 5.5 && sort < 6.5 ) { c = mix( vec3( 0.066, 0.048, 0.033 ), vec3( 0.094, 0.070, 0.047 ), m ); c *= mix( 1.0, 0.86 + 0.14 * sin( wp.x * 9.0 + n * 3.0 ), fine * 0.5 ); }
    else if ( sort > 6.5 ) { Stone s = cobble( wp, ${lt} ); float there = smoothstep( 0.30, 0.52, 0.55 * n + 0.45 * wide + 0.25 * ( s.id - 0.5 ) ) * in_; vec3 k = pTilt; c = mix( earth, face( s, vec3( 0.206, 0.186, 0.154 ), 0.022, fine, 0.26 ), there ); pTilt = mix( k, pTilt, there ); }
  }
  if ( sort > 1.5 ) c *= vColor.rgb;
  c *= vec3( 1.13, 1.09, 1.03 ) * ( 0.90 + 0.20 * wide );
  // What lamps and fires throw on it, as on the ground beside it (ground.ts).
  vec2 q = ( wp - uNearAt.xy ) * uNearAt.w; if ( max( abs( q.x - 0.5 ), abs( q.y - 0.5 ) ) < 0.49 ) { float a = texture2D( uNear, q ).a; c += ( c + 0.012 ) * vec3( 2.6, 1.15, 0.24 ) * a * a * ( ${y?`0.04 + 4.06`:`0.7 + 3.4`} * uNight ); }
  diffuseColor.rgb = c;
  sPos = vGround; sSlope = pTilt * near_; sGloss = gloss * 0.7;
}
`;function rn(){let e=E({key:`town-paving`,surfaced:!1,patch:e=>{Object.assign(e.uniforms,{uNear:q.uNear,uNearAt:q.uNearAt,uNight:P.uNight}),e.vertexShader=e.vertexShader.replace(`void main() {`,`${en}
void main() {`).replace(`#include <project_vertex>`,`vWay = aWay; vSort = aSort; vGround = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;
transformed.y += 0.42 * smoothstep( 90.0, 340.0, distance( vGround, cameraPosition ) );
#include <project_vertex>`),e.fragmentShader=e.fragmentShader.replace(`void main() {`,`${tn}
void main() {`).replace(`#include <color_fragment>`,nn)}});return e.polygonOffset=!0,e.polygonOffsetFactor=-1.5,e.polygonOffsetUnits=-4,e}var an=.3,on=1.25,J=1.5,sn=.17,Y=[.25,1.15];function cn(e,t){let n=[];for(let r of e.streets){let{line:e}=r,i=Math.floor(e.length);if(i<4)continue;let a=Array.from({length:i+1},(n,r)=>{let i=e.on(Math.max(0,r-J)),a=e.on(Math.min(e.length,r+J));return Math.abs(t(a.x,a.z)-t(i.x,i.z))/Math.min(J*2,Math.min(e.length,r+J)-Math.max(0,r-J))}),o=[];a.forEach((e,t)=>{if(e<=an)return;let n=o[o.length-1];n&&t-n[1]<=3?n[1]=t:o.push([t,t])});for(let[t,i]of o){if(i-t<2)continue;let o=Math.max(0,t-.5),s=Math.min(e.length,i+.5);for(let s=t;s<=i;s++){if(a[s]<=on)continue;let t=s;for(;t<i&&a[t+1]>on;)t++;t-s>=2&&(s-1-o>1.5&&n.push({street:r,from:o,to:s-1,sheer:!1}),n.push({street:r,from:Math.max(0,s-1),to:Math.min(e.length,t+1),sheer:!0}),o=t+1),s=t}s-o>1.5&&n.push({street:r,from:o,to:s,sheer:!1})}}return n}function ln(e,t){let n=e.street.line,r=[n.on(e.from),...n.points.filter((t,r)=>n.at[r]>e.from+.05&&n.at[r]<e.to-.05),n.on(e.to)].map(({x:e,z:t})=>({x:e,z:t})),i=new g(r),a=f(e.street,(e.from+e.to)/2,t)+.5,o=i.on(0),s=i.on(i.length),c=a+1;return{x0:Math.min(...r.map(e=>e.x))-c,z0:Math.min(...r.map(e=>e.z))-c,x1:Math.max(...r.map(e=>e.x))+c,z1:Math.max(...r.map(e=>e.z))+c,in:(e,t)=>Math.min(a-i.near({x:e,z:t}).d,(e-o.x)*o.ux+(t-o.z)*o.uz,(s.x-e)*s.ux+(s.z-t)*s.uz)}}function un(e,t,n){let r=[],i=e.street.line;for(let a=e.from;a<e.to-.05;){let o=i.on(Math.max(0,a-.4)),s=i.on(Math.min(i.length,a+.8)),c=Math.abs(t(s.x,s.z)-t(o.x,o.z))/1.2,l=Math.min(Y[1],Math.max(Y[0],(sn+Math.max(0,c-.7)*.16)/Math.max(.05,c))),u=e.to-a-l<Y[0]?e.to:a+l;r.push({a,b:u,half:f(e.street,(a+u)/2,n)}),a=u}return r}var dn=330,er=560,tr=90,X=.85,Z=48,nr={desert:[1.3,1.06,.76],ash:[.8,.74,.72],north:[.98,1.03,1.1],jungle:[.92,1,.84],gloom:[.9,.9,.98]},rr=class{pos=[];nor=[];way=[];sort=[];col=[];idx=[];x0;z0;tone;constructor(e,t,n){this.x0=e,this.z0=t,this.tone=n}v(e,t,n,r,i,a=0,o=0,s=0,c=0,l=this.tone[0],u=this.tone[1],d=this.tone[2]){return this.pos.push(e-this.x0,t,n-this.z0),this.nor.push(r[0],r[1],r[2]),this.way.push(a,o,s,c),this.sort.push(i),this.col.push(l,u,d),this.sort.length-1}tri(e,t,n){this.idx.push(e,t,n)}face(e,t,n){let{pos:r,nor:i}=this,a=e*3,o=t*3,s=n*3,c=r[o]-r[a],l=r[o+1]-r[a+1],u=r[o+2]-r[a+2],d=r[s]-r[a],f=r[s+1]-r[a+1],p=r[s+2]-r[a+2];(l*p-u*f)*i[a]+(u*d-c*p)*i[a+1]+(c*f-l*d)*i[a+2]>=0?this.idx.push(e,t,n):this.idx.push(e,n,t)}},Q=[0,1,0];function ir(e,t){let n=[];for(let r=0;r<e.length;r++){let i=e[r],a=e[(r+1)%e.length],o=t(i),s=t(a);if(o<=0&&n.push(i),o<=0!=s<=0){let e=o/(o-s);n.push({x:i.x+(a.x-i.x)*e,z:i.z+(a.z-i.z)*e,e:i.e+(a.e-i.e)*e,o:i.o+(a.o-i.o)*e,v:i.v+(a.v-i.v)*e})}}return n}function*ar(e,n,i=r){let[s=``]=e.input.id.split(`:`),d=u.includes(s)&&nr[t(s).id]||[1,1,1],p=new F,g=new Map,_=(e,t)=>{let n=Math.floor(e/Z),r=Math.floor(t/Z),i=`${n},${r}`,a=g.get(i);return a||g.set(i,a=new rr((n+.5)*Z,(r+.5)*Z,d)),a},{stage:v}=e.input,y=(e,t)=>{let n=i(e+.8,t)-i(e-.8,t),r=i(e,t+.8)-i(e,t-.8),a=Math.hypot(n,r,1.6);return[-n/a,1.6/a,-r/a]},b=Math.ceil(n.reach*2/X),x=n.x-n.reach,S=n.z-n.reach,C=b+1,T=(e,t)=>{let n=Math.sin(e*12.9898+t*78.233)*43758.5453;return n-Math.floor(n)},E=(e,t,n,r,a=[-1.25,-.6,0,.6,1.25])=>{let o=0,s=[],c=null;e.forEach((l,u)=>{let d=e[Math.max(0,u-1)],f=e[Math.min(e.length-1,u+1)],p=Math.hypot(f.x-d.x,f.z-d.z)||1,m=(f.x-d.x)/p,h=(f.z-d.z)/p;if(u&&(o+=Math.hypot(l.x-e[u-1].x,l.z-e[u-1].z)),c??=_(l.x,l.z),s.push(a.map(e=>{let a=e*t,s=l.x+h*a,u=l.z-m*a,d=Math.abs(a)-t;return c.v(s,i(s,u)+r,u,y(s,u),n,d,o,0,0)})),u)for(let e=0;e+1<a.length;e++){let[t,n,r,i]=[s[u-1][e],s[u-1][e+1],s[u][e+1],s[u][e]];c.face(t,n,r),c.face(t,r,i)}u&&u%14==0&&(c=_(l.x,l.z),s[u]=a.map(e=>{let a=e*t,s=l.x+h*a,u=l.z-m*a;return c.v(s,i(s,u)+r,u,y(s,u),n,Math.abs(a)-t,o,0,0)}))})},D=(e,t,n,r)=>{let a=[-1,-.93,-.7,-.35,0,.35,.7,.93,1],o=0,s=[],c=_(e[0].x,e[0].z),l=s=>{let l=e[s],u=e[Math.max(0,s-1)],d=e[Math.min(e.length-1,s+1)],f=Math.hypot(d.x-u.x,d.z-u.z)||1,p=(d.x-u.x)/f,m=(d.z-u.z)/f,h=Math.min(1,Math.min(s,e.length-1-s)/1.5);return a.map(e=>{let a=e*t*(.86+.14*h),s=l.x+m*a,u=l.z-p*a,d=r*Math.cos(e*1.5)*(.25+.75*h);return c.v(s,i(s,u)+.02+d,u,y(s,u),n,Math.max((Math.abs(e)-1)*t,h<1?-.1-h:-9),o,a,0)})};for(let t=0;t<e.length;t++){t&&(o+=Math.hypot(e[t].x-e[t-1].x,e[t].z-e[t-1].z));let n=l(t);if(t)for(let e=0;e+1<a.length;e++)c.face(s[e],n[e+1],s[e+1]),c.face(s[e],n[e],n[e+1]);s=n,t&&t%10==0&&(c=_(e[t].x,e[t].z),s=l(t))}},k=(e,t)=>{let n=[e[0]];for(let r=1;r<e.length;r++){let i=e[r-1],a=e[r],o=Math.max(1,Math.round(Math.hypot(a.x-i.x,a.z-i.z)/t));for(let e=1;e<=o;e++)n.push({x:i.x+(a.x-i.x)*e/o,z:i.z+(a.z-i.z)*e/o})}return n},A=e.input.wall!==null,j=cn(e,i),M=j.map(e=>ln(e,A)),N=(e,t)=>{let n=-9;for(let r of M)e>r.x0&&e<r.x1&&t>r.z0&&t<r.z1&&(n=Math.max(n,r.in(e,t)));return n};yield .86;for(let t of j){if(t.sheer)continue;let n=t.street.line,r=un(t,i,A),o=[-1,-.5,0,.5,1],s=(e,t)=>{let r=n.on(e),{ux:i,uz:a}=n.dir(e,1);return o.map(e=>({x:r.x+a*e*t,z:r.z-i*e*t}))},l=null,u=(e,t,n,r,i,a)=>{let o=_(e[2].x,e[2].z),s=t[2]>n[2]?1:-1,c=.5+T(a,3)*.08,l=[r*s,.15,i*s],u=e.map((e,r)=>o.v(e.x,Math.max(t[r],n[r]),e.z,l,1,0,0,0,0,d[0]*.2*c*1.7,d[1]*.186*c*1.7,d[2]*.158*c*1.7)),f=e.map((e,r)=>o.v(e.x,Math.min(t[r],n[r])-.02,e.z,l,1,0,0,0,0,d[0]*.09,d[1]*.082,d[2]*.07));for(let e=0;e<4;e++)o.face(f[e],u[e],u[e+1]),o.face(f[e],u[e+1],f[e+1])};r.forEach((e,t)=>{let a=s(e.a+(t?(T(e.a,7)-.5)*.04:0),e.half+.06),c=s(e.b,e.half+.06),f=s((e.a+e.b)/2,e.half+.06),p=f.map((e,t)=>{let n=i(e.x,e.z);return Math.max(n+.06,Math.max(n,i(a[t].x,a[t].z),i(c[t].x,c[t].z))+.025)}),m=_(f[2].x,f[2].z),h=.74+T(e.a,5)*.16,{ux:g,uz:v}=n.dir((e.a+e.b)/2,1),y=a.map((n,r)=>m.v(n.x,p[r],n.z,Q,8,.21+t*.42,o[r]*e.half+t*.23,0,0,d[0]*h,d[1]*h,d[2]*h)),b=c.map((n,r)=>m.v(n.x,p[r],n.z,Q,8,.21+t*.42,o[r]*e.half+t*.23,0,0,d[0]*h,d[1]*h,d[2]*h));for(let e=0;e<4;e++)m.face(y[e],y[e+1],b[e+1]),m.face(y[e],b[e+1],b[e]);u(a,l?l.y:a.map(e=>i(e.x,e.z)-.05),p,g,v,e.a),t===r.length-1&&u(c,p,c.map(e=>i(e.x,e.z)-.05),g,v,e.b),l={at:c,y:p}});for(let r of[-1,1])for(let o=t.from;o<t.to-.3;o+=.82){let s=Math.min(t.to,o+.82),l=f(t.street,(o+s)/2,A),u=(e,t)=>{let i=n.on(e),{ux:a,uz:o}=n.dir(e,1);return{x:i.x+o*r*t,z:i.z-a*r*t}},p=u((o+s)/2,l+.3);if(e.streets.some(e=>e!==t.street&&e.line.near(p).d<a(e,0)+.5)||e.market&&h(e.market.rim,p)<.6)continue;let m=T(o,r+2),g=.2+m*.05,v=.02,y=[u(o+v,l-.02),u(s-v,l-.02),u(s-v,l+.42),u(o+v,l+.42)],b=y.map(e=>i(e.x,e.z)+c+g),x=_(p.x,p.z),S=[.2+m*.05,.184+m*.045,.152+m*.035].map((e,t)=>e*d[t]),C=(y[0].x+y[2].x)/2,w=(y[0].z+y[2].z)/2,E=y.map((e,t)=>x.v(C+(e.x-C)*.94,b[t],w+(e.z-w)*.94,Q,1,0,0,0,0,...S)),D=y.map((e,t)=>x.v(e.x,b[t]-.42,e.z,[e.x-C,.3,e.z-w],1,0,0,0,0,S[0]*.55,S[1]*.52,S[2]*.48));x.face(E[0],E[1],E[2]),x.face(E[0],E[2],E[3]);for(let e=0;e<4;e++){let t=(e+1)%4;x.face(D[e],E[e],D[t]),x.face(D[t],E[e],E[t])}}yield .87}{let t=new Float32Array(C*C),r=new Float32Array(C*C),o=new Float32Array(C*C),s=new Float32Array(C*C).fill(-9),u=v>=5;for(let e=0;e<=b;e++){for(let i=0;i<=b;i++){let a=x+i*X,c=S+e*X,l=e*C+i;t[l]=n.worn(a,c),r[l]=u&&t[l]<6?n.stones(a,c):9,o[l]=t[l]<2?n.middle(a,c):9,M.length&&(s[l]=N(a,c))}e%12==11&&(yield .88)}let d=u?.95:.7,f=(e,t,n,r)=>{let a=ir(e,e=>e.e-t);if(a.length>2&&a.some(e=>e.v>0)&&(a=ir(a,e=>e.v)),a.length<3)return;let o=_(a[0].x,a[0].z),s=a.map(e=>o.v(e.x,i(e.x,e.z)+r(e.e),e.z,y(e.x,e.z),n,e.e-(n===9?d:0),e.o,0,0));for(let e=1;e+1<s.length;e++)o.tri(s[0],s[e+1],s[e])};for(let e=0;e<b;e++){for(let n=0;n<b;n++){let i=e*C+n,a=t=>{let r=x+n*X,a=S+e*X;return[{x:r,z:a,e:t[i],o:o[i],v:s[i]},{x:r+X,z:a,e:t[i+1],o:o[i+1],v:s[i+1]},{x:r+X,z:a+X,e:t[i+C+1],o:o[i+C+1],v:s[i+C+1]},{x:r,z:a+X,e:t[i+C],o:o[i+C],v:s[i+C]}]},l=e=>Math.min(e[i],e[i+1],e[i+C],e[i+C+1]);l(t)<d&&!(u&&(e=>Math.max(e[i],e[i+1],e[i+C],e[i+C+1]))(r)<-1.1)&&f(a(t),d,9,()=>.03),l(r)<.3&&f(a(r),.3,10,e=>.034+(c-.034)*Math.min(1,Math.max(0,-e/.5)))}e%10==9&&(yield .89)}if(u){for(let t of e.streets)if(l(t.kind,v)===`stones`){let n=[],r=()=>{n.length>3&&E(n,.3,11,c+.012,[-1.25,0,1.25]),n=[]};for(let i=.8;i<t.line.length-.8;i+=1.2){let o=t.line.on(i),{ux:s,uz:c}=t.line.dir(i,5),l=.16*Math.sin(i*.21+t.id),u={x:o.x+c*l,z:o.z-s*l};N(u.x,u.z)>0||e.streets.some(e=>e.id<t.id&&e.line.near(u).d<a(e,0)*.9)?r():n.push(u)}r()}}}for(let t of e.strips)D(k(t.points,2.4),t.half,t.crop===`stubble`||t.crop===`corn`?13:t.crop===`hay`||t.crop===`green`?14:12,t.crop===`hay`?.05:.15),yield .9;for(let t of e.paths)t.laid||E(k(t.points,1.1),t.half+.12,4,v>=5?.05:.04);yield .9;for(let t of e.paths)if(t.laid)for(let e=1;e<t.points.length;e++){let n=t.points[e-1],r=t.points[e],a=Math.hypot(r.x-n.x,r.z-n.z),o=(r.x-n.x)/a,s=(r.z-n.z)/a,c=Math.max(1,Math.round(a/.62));for(let e=0;e<c;e++){let r=t.half>.75,l=r?2:1;for(let u=0;u<l;u++){let l=T(n.x+e*3.1+u,n.z),d=a*(e+.5)/c,f=r?(u?1:-1)*t.half*.5:(l-.5)*.1,p=n.x+o*d+s*f,h=n.z+s*d-o*f,g=(r?t.half*.5:t.half)*(.9+l*.06),v=a/c/2*.93,y=(l-.5)*.08,b=Math.cos(y),x=Math.sin(y),S=_(p,h),C=.235+l*.05,w=i(p,h)+m+.012*l,E=[C,C*.93,C*.79],D=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([e,t])=>{let n=e*g*b-t*v*x,r=e*g*x+t*v*b,a=p+s*n+o*r,c=h-o*n+s*r;return{x:a,z:c,y:w+(i(a,c)-i(p,h))}}),O=D.map(e=>S.v(p+(e.x-p)*.95,e.y,h+(e.z-h)*.95,Q,1,0,0,0,0,...E)),k=D.map(e=>S.v(e.x,e.y-.07,e.z,[e.x-p,.5,e.z-h],1,0,0,0,0,E[0]*.55,E[1]*.52,E[2]*.46));S.face(O[0],O[1],O[2]),S.face(O[0],O[2],O[3]);for(let e=0;e<4;e++){let t=(e+1)%4;S.face(k[e],O[e],k[t]),S.face(k[t],O[e],O[t])}}}}yield .93;for(let t of e.patches){if(t.of===`lawn`)continue;let e=t.of===`yard`?7:t.of===`mud`?9:t.of===`gravel`?5:6,n=Math.max(2,Math.ceil(t.hx/.55)),r=Math.max(2,Math.ceil(t.hz/.55)),a=_(t.x,t.z),s=[];for(let c=0;c<=r;c++){s.push([]);for(let l=0;l<=n;l++){let u=(-1+2*l/n)*(t.hx+.2),d=(-1+2*c/r)*(t.hz+.2),f=o(t,u,d);if(s[c].push(a.v(f.x,i(f.x,f.z)+.025,f.z,y(f.x,f.z),e,Math.max(Math.abs(u)-t.hx,Math.abs(d)-t.hz),e===9?9:0,0,0)),l&&c){let[e,t,n,r]=[s[c-1][l-1],s[c-1][l],s[c][l],s[c][l-1]];a.tri(e,n,t),a.tri(e,r,n)}}}}yield .95;for(let t of e.structures)if(v>=5&&[`statue`,`fountain`,`well`].includes(t.kind)&&t.plot===void 0){let e=c,n=t.kind===`fountain`?4.3:t.kind===`statue`?3.3:2.5,r=_(t.x,t.z),a=[];for(let o=0;o<=7;o++)a.push(Array.from({length:41},(a,s)=>{let c=s/40*Math.PI*2,l=n*o/7,u=t.x+Math.sin(c)*l,d=t.z+Math.cos(c)*l;return r.v(u,i(u,d)+e+.035,d,Q,8,l,c*2.4,0,0)}));for(let e=0;e<7;e++)for(let t=0;t<40;t++){let[n,i,o,s]=[a[e][t],a[e][t+1],a[e+1][t+1],a[e+1][t]];r.tri(n,o,i),r.tri(n,s,o)}for(let a=0;a<40;a++){let o=[a/40*Math.PI*2,(a+1)/40*Math.PI*2].flatMap(a=>[e+.035,e-.06].map(e=>{let o=t.x+Math.sin(a)*n,s=t.z+Math.cos(a)*n;return r.v(o,i(o,s)+e,s,[Math.sin(a),.2,Math.cos(a)],1,0,0,0,0,.24,.222,.186)}));r.tri(o[0],o[1],o[3]),r.tri(o[0],o[3],o[2])}}for(let e of g.values()){if(!e.idx.length)continue;let t=new ee,n=(e,t)=>new w(new Float32Array(e),t);t.setAttribute(`position`,n(e.pos,3)),t.setAttribute(`normal`,n(e.nor,3)),t.setAttribute(`aWay`,n(e.way,4)),t.setAttribute(`aSort`,n(e.sort,1)),t.setAttribute(`color`,n(e.col,3)),t.setIndex(e.sort.length>65535?new w(new Uint32Array(e.idx),1):new w(new Uint16Array(e.idx),1)),t.computeBoundingSphere();let r=new O(t);r.position.set(e.x0,0,e.z0),r.receiveShadow=!0,r.matrixAutoUpdate=!1,r.updateMatrix(),p.add(r),yield .97}return p}function*or(e,t){let n=new F,r=rn();n.name=`village ground`;for(let[i,a]of e.entries()){let o=ar(a,p(a),t),s;for(;;){let t=o.next();if(t.done){s=t.value;break}yield(i+t.value)/e.length}for(let e of s.children)e.material=r;n.add(s)}return{object:n,dispose(){for(let e of n.children)for(let t of e.children)t.geometry.dispose();r.dispose()}}}var $=new Map,sr=new Set;function cr(e,t,n){t&&n&&t.streets.length>0?$.set(e,{town:t,surface:n}):$.delete(e);for(let t of sr)t(e)}function lr(){let t=new F,r=[],a=rn(),o=null;t.name=`streets`;for(let t of e)for(let e of s(t.id)?.places.values()??[])e.hub?.town&&r.push({hub:e.hub,x:e.hub.square.x,z:e.hub.square.z,r:e.hub.far??e.hub.r,made:null});let c=new M(1e9,0,0),l=e=>Math.hypot(e.x-c.x,e.z-c.z)-e.r,u=e=>{e.made?.removeFromParent();for(let t of e.made?.children??[])t.geometry.dispose();e.made=null},f=e=>{let t=r.findIndex(t=>t.id===e),n=r[t],i=$.get(e);o&&n&&o.of===n&&(o=null),n&&(u(n),r.splice(t,1)),i&&r.push({id:e,x:i.town.x,z:i.town.z,r:i.town.out,made:null})};for(let e of $.keys())f(e);return sr.add(f),{object:t,look(e){c.copy(e);for(let e of r)e.made&&l(e)>er&&u(e)},work(e){do{if(!o){if(!r.length)return!1;let e=r.filter(e=>!e.made&&l(e)<dn&&(!e.hub||i(e.hub))).sort((e,t)=>l(e)-l(t))[0];if(!e)return!1;let t=e.id===void 0?null:$.get(e.id);o={of:e,steps:t?ar(t.town,t.surface):ar(d(e.hub),n(e.hub))}}let e=o.steps.next();if(e.done){for(let t of e.value.children)t.material=a;o.of.made=e.value,t.add(e.value),o=null}}while(performance.now()<e);return!0},wants:()=>r.some(e=>!e.made&&l(e)<tr),dispose(){sr.delete(f);for(let e of r)u(e);a.dispose()}}}export{st as a,K as c,se as d,U as f,nt as i,et as l,cr as n,q as o,or as r,tt as s,lr as t,oe as u};