import{Q as e,Ur as t,ct as n,da as r,et as i,ft as a,lt as o,mt as s,pt as c,st as l,va as u}from"./icons-BXoxfgLU.js";import{$r as d,Mi as f,Ta as p,Yi as m,ji as h,la as g,ni as _,r as v,ri as y,tr as b,wa as x}from"./index-Jt0j-291.js";import{a as S,c as C,n as w,o as T,r as E,s as D}from"./feet-DOLWtOPv.js";import{l as O}from"./planting-DfVgJHTz.js";import{t as k}from"./light-C2VJ5ZOh.js";import{C as A,i as j,r as ee,w as te}from"./structures-DO_O-rXl.js";var M=352,N=.5,P=M*N,F=26,I={uFeet:{value:null},uFeetAt:{value:new p(1e6,1e6,1/P,0)}},L=`
uniform sampler2D uFeet;
uniform vec4 uFeetAt;
vec3 feetAt( vec2 p ) {
  vec2 q = ( p - uFeetAt.xy ) * uFeetAt.z;
  if ( min( q.x, q.y ) < 0.004 || max( q.x, q.y ) > 0.996 ) return vec3( ${E.toFixed(1)}, 0.0, 0.0 );
  vec3 f = textureLod( uFeet, q, 0.0 ).rgb; return vec3( f.r * ${(w+E).toFixed(1)} - ${w.toFixed(1)}, f.g, f.b );
}
`;function R(e){let t=new Uint8Array(M*M*4),n=new Uint8Array(t.length),r=new f(n,M,M,g),i=I.uFeetAt.value;r.minFilter=r.magFilter=m,r.needsUpdate=!0,I.uFeet.value=r,i.set(1e6,1e6,1/P,0);let a=null,o=!0,s=0,c=0,l=(e,n,r)=>{let i=(e.round?e.hx:Math.hypot(e.hx,e.hz))+E,a=Math.cos(e.yaw),o=Math.sin(e.yaw),s=e.wild*255,c=Math.max(0,Math.floor((e.x-i-n)/N)),l=Math.min(351,Math.ceil((e.x+i-n)/N)),u=Math.max(0,Math.floor((e.z-i-r)/N)),d=Math.min(351,Math.ceil((e.z+i-r)/N));for(let i=u;i<=d;i++)for(let u=c;u<=l;u++){let c=n+(u+.5)*N,l=r+(i+.5)*N,d=(i*M+u)*4,f=Math.max(0,Math.min(255,Math.round((S(e,c,l)+w)/(w+E)*255)));if(f<t[d]&&(t[d]=f,t[d+1]=s),e.door){let n=c-e.x,r=l-e.z,i=n*o+r*a-e.hz,s=Math.abs(n*a-r*o);i>-.6&&i<2.4&&s<e.door+.4&&(t[d+2]=Math.max(t[d+2],255*Math.min(1,(e.door+.4-s)/.4)))}}};function*u(n,r){let i=Math.round((n-P/2)/N)*N,a=Math.round((r-P/2)/N)*N,o=Math.floor((i-4)/64),s=Math.floor((i+P+4)/64),c=Math.floor((a-4)/64),u=Math.floor((a+P+4)/64);for(let e=0;e<t.length;e+=4)t[e]=255,t[e+1]=t[e+2]=0,t[e+3]=255;yield 0;let d=0;for(let t=c;t<=u;t++)for(let n=o;n<=s;n++){for(let r of e(n,t))l(D(r),i,a),++d%24==0&&(yield .4);for(let e of v.all())for(let r of e.structures(n,t)){for(let e of T(r))l(e,i,a);++d%12==0&&(yield .7)}}return{x0:i,z0:a}}let d={update(e,t){s=e,c=t,!a&&(o||Math.abs(i.x+P/2-e)>F||Math.abs(i.y+P/2-t)>F)&&(o=!1,a=u(e,t))},work(e){for(;a;){let o=a.next();if(o.done&&(n.set(t),r.needsUpdate=!0,i.set(o.value.x0,o.value.z0,1/P,0),a=null,d.update(s,c)),performance.now()>e)return!0}return!1},stale(){o=!0},dispose(){r.dispose(),I.uFeet.value=null}};return d}var z={turf:[2.2,.05,.95,.1],litter:[2.8,.05,.95,.15],sand:[4.6,.075,1,.06],snow:[7.5,.16,.9,.12],gravel:[4.2,.17,.8,.32],crust:[5.2,.2,.95,.4],cracked:[4.4,.09,.85,.12],ice:[9,.1,1,1.1]},B=e=>O.map(t=>z[t][e].toFixed(4)).join(`, `),V=O.map(e=>(z[e][1]*(_?.5:1)*512*.35/z[e][0]).toFixed(4)).join(`, `),H=O.length,U={uGrounds:{value:W(128,128,128,128)},uGroundsBump:{value:W(128,128,255,255)}};function W(e,t,n,r){let i=new h(new Uint8Array(Array.from({length:H},()=>[e,t,n,r]).flat()),1,1,H);return i.needsUpdate=!0,i}var G=null;function K(){return G??=(_?d(new URL(`/assets/colour-BSAIkZBL.webp`,``+import.meta.url).href,new URL(`/assets/height-Dh-bVKWO.webp`,``+import.meta.url).href,H):d(new URL(`/assets/colour-Cj7JtHJT.webp`,``+import.meta.url).href,new URL(`/assets/height-BrUau_1w.webp`,``+import.meta.url).href,H)).then(({tint:e,bump:t})=>(U.uGrounds.value.dispose(),U.uGroundsBump.value.dispose(),U.uGrounds.value=e,U.uGroundsBump.value=t,!0),e=>(console.warn(`ground textures are missing, the land will look plain`,e),!1))}var q=`
uniform sampler2DArray uGrounds;
uniform sampler2DArray uGroundsBump;
const float GR_TILE[${H}] = float[]( ${B(0)} );
const float GR_STEEP[${H}] = float[]( ${V} );
const float GR_COLOUR[${H}] = float[]( ${B(2)} );
const float GR_GLOSS[${H}] = float[]( ${O.map(e=>(z[e][3]*(_?.35:1)).toFixed(4)).join(`, `)} );
${O.map((e,t)=>`#define GR_${e.toUpperCase()} ${t}`).join(`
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
  vec3 q = p / GR_TILE[ l ], dx = dFdx( q ), dy = dFdy( q ), s = vec3( 0.0 ); vec4 c = vec4( 0.0 ), b = vec4( 0.0 ); float f = float( l ), sum = 0.0;
  if ( w.x > 0.03 ) { vec4 t = textureGrad( uGroundsBump, vec3( q.zy, f ), dx.zy, dy.zy ); c += w.x * textureGrad( uGrounds, vec3( q.zy, f ), dx.zy, dy.zy ); b += w.x * t; vec2 d = t.rg - 0.50196; s += w.x * vec3( 0.0, d.y, d.x ); sum += w.x; }
  if ( w.z > 0.03 ) { vec4 t = textureGrad( uGroundsBump, vec3( q.xy, f ), dx.xy, dy.xy ); c += w.z * textureGrad( uGrounds, vec3( q.xy, f ), dx.xy, dy.xy ); b += w.z * t; vec2 d = t.rg - 0.50196; s += w.z * vec3( d.x, d.y, 0.0 ); sum += w.z; }
  if ( w.y > 0.03 ) { vec4 t = textureGrad( uGroundsBump, vec3( q.xz, f ), dx.xz, dy.xz ); c += w.y * textureGrad( uGrounds, vec3( q.xz, f ), dx.xz, dy.xz ); b += w.y * t; vec2 d = t.rg - 0.50196; s += w.y * vec3( d.x, 0.0, d.y ); sum += w.y; }
  c /= sum; b /= sum; s /= sum;
  return Surf( pow( max( c.rgb * 2.0, vec3( 0.02 ) ), vec3( GR_COLOUR[ l ] * 1.25 ) ), c.a, b.b, s * 2.0 * GR_STEEP[ l ] );
}
`,J={uEye:{value:new x},uReach:{value:88},uNear:{value:null},uNearAt:{value:new p(0,0,640,1/640)},uFar:{value:null},uUnder:{value:null},uUnderEnd:{value:700},uFigure:{value:Array.from({length:72},()=>new p)},uFigureN:{value:0},uFigureBox:{value:new p(1e6,1e6,1,1)},uHeat:{value:1}},Y=`
uniform vec3 uEye;
uniform float uReach;
float slide( vec3 w, float cell ) { float end = cell * uReach; return smoothstep( end * 0.70, end * 0.96, distance( w, uEye ) ); }
`,X=`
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
${Y}
vec3 landN;
`,Z=`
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
vTone = aTone.rgb * aTone.rgb; vRock = aRock.rgb * aRock.rgb; vCrown = aCrown.rgb * aCrown.rgb; vWood = aCrown.a; vTorn = aMore.z;
vA = aShareA; vB = aShareB; vMore = vec4( aMore.xy, aTone.a, aRock.a );
`,ne=`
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
`,re=`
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
  bool bank = min( vUp.y, side.y ) < ${y(`0.76`,`0.86`)} && dist < 320.0;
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
  vec3 col = vTone * ( 0.70 + 0.42 * wide + 0.20 * vast );
  ${_?`// Snow, by its colour: light, and of no colour. In the sun it stays below white, or nothing on it could be read.
  float snowy_ = smoothstep( 0.34, 0.55, dot( vTone, vec3( 0.30, 0.56, 0.14 ) ) ) * smoothstep( 0.70, 0.84, min( vTone.r, min( vTone.g, vTone.b ) ) / max( vTone.r, max( vTone.g, max( vTone.b, 0.01 ) ) ) );
  col *= 1.0 - 0.11 * snowy_;`:``}
  ${_?`{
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
  float road = ( 1.0 - way.r ) * 8.0, settled = smoothstep( ${y(`0.12, 0.78`,`0.22, 0.72`)}, way.g ), grade = way.b, worn = max( ${y(`wayShare( road, n )`,`1.0 - smoothstep( 1.75, 3.15, road )`)}, settled );
  ${_?`{
    float tired = ( smoothstep( 4.6, 2.2, road + ( n - 0.5 ) * 2.0 ) + smoothstep( 0.02, 0.45, way.g ) ) * 0.5 * near_ * ( 1.0 - 0.8 * vMore.x );
    col = mix( col, col * vec3( 1.12, 1.03, 0.86 ), tired * 0.6 );
  }`:``}
  if ( worn > 0.0 ) {
    Surf soil = surfFlat( SURF_EARTH, wp, 1.2 );
    // Trodden earth has the colour of the country, darker, and a brown of its own.
    vec3 dirt = mix( vTone * vec3( 0.80, 0.70, 0.60 ), mix( vec3( 0.150, 0.108, 0.074 ), vec3( 0.262, 0.196, 0.138 ), clamp( n * 0.8 + wide * 0.4 - 0.1, 0.0, 1.0 ) ), 0.62 * ( 1.0 - vMore.x * 0.7 ) );
    float rut = ( 1.0 - smoothstep( 0.10, 0.42, abs( road - 0.92 - ( n - 0.5 ) * 0.5 ) ) ) * ( 1.0 - settled ) * ( 1.0 - smoothstep( 18.0, 60.0, dist ) );
    ${_?`// Dust of the country, as light as its own soil: pale on the downs, black in the Gloam.
    float day = clamp( dot( vTone, vec3( 0.30, 0.56, 0.14 ) ) * 5.2, 0.26, 1.15 );
    dirt = mix( vTone * vec3( 1.22, 0.98, 0.78 ), mix( vec3( 0.250, 0.182, 0.114 ), vec3( 0.440, 0.338, 0.220 ), clamp( n * 0.9 + wide * 0.4 - 0.15, 0.0, 1.0 ) ) * day, 0.58 * ( 1.0 - vMore.x * 0.7 ) );
    // Where the soil is all but black, a way is the paler for the feet on it, or nobody would find it.
    dirt *= 1.0 + 0.7 * ( 1.0 - smoothstep( 0.035, 0.12, day / 5.2 ) );
    // Over snow a road is trodden snow, grey, and only in the ruts a little of what lies below.
    dirt = mix( dirt, vTone * mix( vec3( 0.50, 0.53, 0.59 ), vec3( 0.42, 0.38, 0.34 ), rut * 0.6 + 0.35 * n ), snowy_ );`:``}
    dirt *= 1.0 - ${y(`0.20`,`0.34`)} * rut;
    float t = surfEdge( s, soil, worn, ${y(`0.34`,`0.22`)} ), wet = 0.5 + 0.3 * rut;
    Surf under = soil;
    if ( grade > ${y(`0.36`,`0.45`)} ) {
      Surf stones = surfFlat( SURF_COBBLE, wp, grade > 0.84 ? ${y(`1.25`,`1.7`)} : 1.0 );
      vec3 st = mix( vec3( 0.178, 0.160, 0.136 ), vec3( 0.262, 0.238, 0.203 ), smoothstep( 0.6, 1.0, grade ) ) * ( 0.84 + 0.32 * wide );
      float laid = smoothstep( ${y(`0.40, 0.64`,`0.45, 0.6`)}, grade + ${y(`( n - 0.5 ) * 0.16`,`0.0`)} ) * ( 1.0 - ${y(`0.5`,`0.8`)} * smoothstep( 0.62, 0.86, n ) ), up = surfEdge( soil, stones, ${y(`0.06 + 0.86`,`0.30 + 0.62`)} * laid, ${y(`0.36`,`0.10`)} );
      dirt = mix( dirt * ${y(`mix( 1.0, 0.86, smoothstep( 0.36, 0.60, grade ) )`,`0.8`)}, st, up ); under = surfOver( soil, stones, ${y(`0.06 + 0.86`,`0.30 + 0.62`)} * laid, ${y(`0.36`,`0.10`)} ); wet = mix( wet, 0.5, up );
    }
    col = mix( col, dirt, t ); s = surfOver( s, under, worn, ${y(`0.34`,`0.22`)} ); gloss = mix( gloss, wet, t ); landGlow *= 1.0 - t;
  }
  ${_?`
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
  // Under trees less of the sky gets through. Beyond the player's surroundings this is all the shadow there is.
  if ( dist < uUnderEnd ) {
    vec2 sq = floor( wp / ${256 .toFixed(1)} );
    col *= 1.0 - 0.56 * texture( uUnder, vec3( wp / ${256 .toFixed(1)} - sq, mod( sq.x, 8.0 ) + 8.0 * mod( sq.y, 8.0 ) ) ).r * smoothstep( 8.0, 60.0, dist ) * ( 1.0 - smoothstep( uUnderEnd * 0.75, uUnderEnd, dist ) );
  }
  // Lamps and fires: by day one hardly sees what they throw on the ground, at night it is all there is.
  col += ( col + 0.012 ) * vec3( 2.6, 1.15, 0.24 ) * way.a * way.a * ( 0.7 + 3.4 * uNight );
  // Over hot plains the air mirrors the sky wherever one looks along the ground: water that is never there when one comes.
  if ( uShimmer > 0.05 && vUp.y > 0.985 ) {
    float fall = ( cameraPosition.y - vWorld.y ) / max( dist, 1.0 ), wave = texture( uSurfTint, vec3( wp / vec2( 260.0, 190.0 ) + vec2( uTime * 0.012, uTime * 0.02 ), float( SURF_EARTH ) ) ).a;
    mirror = uShimmer * smoothstep( 90.0, 260.0, dist ) * ( 1.0 - smoothstep( 900.0, 1700.0, dist ) ) * smoothstep( 0.030, 0.008, fall + ( wave - 0.5 ) * 0.022 ) * smoothstep( 0.985, 0.997, vUp.y );
  }
  // Pictures blur into their average far away; the bumps would only shimmer.
  diffuseColor.rgb = col * mix( vec3( 1.0 ), s.tint * s.open, 0.30 + 0.70 * near_ );
  sPos = vWorld; sSlope = s.slope * near_; sGloss = gloss;
}
`;function ie(){let e=b({key:`continent-ground`,surfaced:!1,patch:e=>{Object.assign(e.uniforms,J,U,_?I:{},{uNight:k.uNight,uShimmer:k.uShimmer,uSkyLow:k.uSkyLow}),e.vertexShader=e.vertexShader.replace(`attribute vec3 aFx;`,X).replace(/#include <beginnormal_vertex>[^\n]*\n[^\n]*/,`vec3 transformed;
${Z}
vec3 objectNormal = landN;`).replace(`#include <defaultnormal_vertex>`,`vec3 transformedNormal = ( viewMatrix * vec4( landN, 0.0 ) ).xyz;`).replace(`#include <begin_vertex>`,``),e.fragmentShader=e.fragmentShader.replace(`void main() {`,`${q}
${ne}
${_?C+L:``}
void main() {`).replace(`#include <color_fragment>`,re).replace(`#include <opaque_fragment>`,`outgoingLight = mix( outgoingLight + landGlow, uSkyLow * 0.96, mirror * 0.8 );
#include <opaque_fragment>`)}});return e.vertexColors=!1,e}var ae=[],oe=new Set([`field`,`garden`,`fence`,`hedge`,`low_wall`,`iron_fence`,`spike_wall`,`thorn_wall`,`barricade`]),se=.55,ce={hollowdown:`mark_sheep`,sallowfen:`mark_door`,elderwood:`mark_stump`,skerrow:`mark_gannet`,dawnreach:`mark_bell`,highmarch:`mark_step`,amberveldt:`mark_horse`,jadewater:`mark_carp`,sunscar:`mark_scales`,frostmere:`mark_hearth`,gloamwood:`mark_candle`,palewaste:`mark_ladle`,cinderlands:`mark_jug`,stormcrown:`mark_anvil`,wyrmspine:`mark_whelp`,riven:`mark_half`};function Q(e,t){let n=i(e),a=n?j[e.kind]?.[0]:void 0,o=A(a??e.kind,t),s=o in ee?o:a;if(n&&s)return{...e,look:s,home:n,style:t};let c=s&&s!==e.kind?{...e,look:s}:e;if(!oe.has(e.kind))return c;let l=Math.cos(e.yaw),u=Math.sin(e.yaw),d=e.kind===`field`?4*e.s:1.6*e.s,f=e.kind===`field`?3.4*e.s:0,p=(t,n)=>r(e.x+t*l+n*u,e.z-t*u+n*l),m=e=>Math.max(-.55,Math.min(se,e)),h=m((p(d,0)-p(-d,0))/(2*d)),g=f?m((p(0,f)-p(0,-f))/(2*f)):0;return{...c,...e.kind===`field`?{look:`grain`}:{},y:p(0,0)-.04,lean:h,tilt:g}}function*$(e,t){let n=Math.cos(e.yaw),r=Math.sin(e.yaw);for(let[i,a,o,s]of t.floor){let t=a-i,c=s-o,l=Math.max(t,c),u=Math.min(t,c),d=Math.max(1,Math.round(l/u));for(let f=0;f<d;f++){let p=((f+.5)/d-.5)*l,m=((i+a)/2+(t>=c?p:0))*e.s,h=(o+s)/2+(t>=c?0:p);yield{x:e.x+m*n+h*r,z:e.z-m*r+h*n,r:Math.hypot(u,l/d)/2+2.6,grade:.34}}}}function*le(e){for(let t of e.places.values()){if(!t.hub)continue;let e=t.hub.r>48;if(yield{...t.hub.square,r:e?12:8,grade:e?.7:.34},e)for(let e of t.hub.structures)(e.kind===`statue`||e.kind===`fountain`)&&(yield{x:e.x,z:e.z,r:e.kind===`fountain`?5.6:4.2,grade:1});for(let n of t.hub.lanes)yield{...n,grade:e?.7:.34};for(let e of t.hub.structures){let t=i(e);t&&(yield*$(e,t.room))}for(let n of t.hub.doors.values())yield{x:n.x,z:n.z,r:3.4,grade:e?.5:.34}}for(let t of e.worn)yield{...t,grade:.34};if(e.hearts.length>0){let t=new Set([...e.places.values()].flatMap(e=>e.hub?.structures??[]));for(let n of e.structures){let e=i(n);e&&!t.has(n)&&(yield*$(n,e.room))}}}var ue=2.1,de={garden:2.5,gravestone:1.6,alley_arch:1.9,yard_gate:2,bench:1.4,tavern_table:2,tree_ring:3.4,statue:4.2,cart:1.8,crates:1.4,barrels:1.4,log_pile:1.6,campfire:2.6,haystack:1.8,net_rack:1.8,fish_rack:1.8,pelt_rack:1.7,horse_line:2.6,training_dummy:1.5,archery_butt:1.6,weapon_rack:1.7,awning:2.6,rune_stone:1.5,ore_cart:1.9,candle_cluster:1.5,hedge_arch:3,topiary:1.9,barge:3.4,mill_wheel:3,grand_stand:4.4,rosette_post:1.6,basket_heap:2.6,osier_rack:2.4,horn_arch:3.2,straw_ewe:1.7,ogre_table:5,aunt_stone:3,triple_tree:5,wheel_post:2.2,penny_hand:4,hay_cover:4.2,harvest_wagon:3.4,tread_crane:4,tor_stack:9,skull_gate:3,grave_light:1.3,stone_shepherd:2.4};function et(){let r=new Map,i=new Map,d=[],f=new Set;for(let{id:e}of t){let t=o(e);if(t){for(let i of t.structures){let t=l(n(i.x),n(i.z)),a=r.get(t),o={s:i,region:e};a?a.push(o):r.set(t,[o])}for(let e of t.places.values())for(let t of e.hub?.structures??[])t.kind===`statue`&&f.add(t);d.push(...le(t),...a(t));for(let i of t.spans.flatMap(s)){let t=l(n(i.x),n(i.z)),a=r.get(t),o={s:i,region:e};a?a.push(o):r.set(t,[o])}}}let[p]=c();if(p){let{box:e,strokes:t}=p,n=0;for(let e of t)for(let t=1;t<e.length&&n<72;t++)J.uFigure.value[n++].set(e[t-1].x,e[t-1].z,e[t].x,e[t].z);J.uFigureN.value=n,J.uFigureBox.value.set(e.x,e.z,e.hx,e.hz)}let m=(t,n)=>{let i=r.get(l(t,n))??[],a=e(t,n);if(i.length+a.length===0)return ae;for(let e of a){let t=de[e.kind];if(t){v.trodden++;for(let n of e.kind===`garden`?[-1.4,1.4]:[0])d.push({x:e.x+Math.cos(e.yaw)*n,z:e.z-Math.sin(e.yaw)*n,r:t,grade:e.kind===`statue`?1:.34})}}let o=i[0]?.region??u((t+.5)*64,(n+.5)*64)??`hollowdown`;return[...i,...a.map(e=>({s:e,region:o}))].flatMap(({s:e,region:t})=>{let n=f.has(e)||e.kind===`statue`&&a.includes(e)?ce[t]:void 0;return n?[{...e,look:n}]:function(e,t){let n=Q(e,t);return e.kind===`hedge`&&e.s>=ue?[n,{...n,seed:e.seed+1,y:(n.y??0)+.92}]:[n]}(e,te(t))})};return v.add({id:`realm`,structures:(e,t)=>{let n=l(e,t),r=i.get(n);return r||i.set(n,r=m(e,t)),r},yards:()=>d}),()=>{v.remove(`realm`),J.uFigureN.value=0}}export{J as a,K as c,I as d,ie as i,L as l,$ as n,q as o,Y as r,U as s,et as t,R as u};