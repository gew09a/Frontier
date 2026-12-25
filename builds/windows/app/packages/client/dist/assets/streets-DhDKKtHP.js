import{Bo as e,Ct as t,Dt as n,Et as r,Hi as i,Ii as a,Li as o,Ri as s,Tt as c,Wi as l,ao as u,ct as d,ni as f,zi as p}from"./icons-ZQDbKCmd.js";import{Br as m,Ci as h,Dr as g,Er as _,Mr as v,Qr as y,Yr as b,_r as x,ar as S,cr as C,dn as w,gr as T,jr as E,li as D,qn as O,r as k,wi as A}from"./index-5jXCZ58T.js";import{a as j,c as ee,n as M,o as te,r as N,s as ne}from"./feet-CNWaEp7M.js";import{l as P}from"./planting-DcvYzHol.js";var F=352,I=.5,L=F*I,R=26,z={uFeet:{value:null},uFeetAt:{value:new A(1e6,1e6,1/L,0)}},B=`
uniform sampler2D uFeet;
uniform vec4 uFeetAt;
vec3 feetAt( vec2 p ) {
  vec2 q = ( p - uFeetAt.xy ) * uFeetAt.z;
  if ( min( q.x, q.y ) < 0.004 || max( q.x, q.y ) > 0.996 ) return vec3( ${N.toFixed(1)}, 0.0, 0.0 );
  vec3 f = textureLod( uFeet, q, 0.0 ).rgb; return vec3( f.r * ${(M+N).toFixed(1)} - ${M.toFixed(1)}, f.g, f.b );
}
`;function re(e){let t=new Uint8Array(F*F*4),n=new Uint8Array(t.length),r=new v(n,F,F,D),i=z.uFeetAt.value;r.minFilter=r.magFilter=b,r.needsUpdate=!0,z.uFeet.value=r,i.set(1e6,1e6,1/L,0);let a=null,o=!0,s=0,c=0,l=(e,n,r)=>{let i=(e.round?e.hx:Math.hypot(e.hx,e.hz))+N,a=Math.cos(e.yaw),o=Math.sin(e.yaw),s=e.wild*255,c=Math.max(0,Math.floor((e.x-i-n)/I)),l=Math.min(351,Math.ceil((e.x+i-n)/I)),u=Math.max(0,Math.floor((e.z-i-r)/I)),d=Math.min(351,Math.ceil((e.z+i-r)/I));for(let i=u;i<=d;i++)for(let u=c;u<=l;u++){let c=n+(u+.5)*I,l=r+(i+.5)*I,d=(i*F+u)*4,f=Math.max(0,Math.min(255,Math.round((j(e,c,l)+M)/(M+N)*255)));if(f<t[d]&&(t[d]=f,t[d+1]=s),e.bare&&j(e,c,l)<e.bare&&(t[d+2]=255),e.door){let n=c-e.x,r=l-e.z,i=n*o+r*a-e.hz,s=Math.abs(n*a-r*o);i>-.6&&i<2.4&&s<e.door+.4&&(t[d+2]=Math.max(t[d+2],255*Math.min(1,(e.door+.4-s)/.4)))}}};function*u(n,r){let i=Math.round((n-L/2)/I)*I,a=Math.round((r-L/2)/I)*I,o=Math.floor((i-4)/64),s=Math.floor((i+L+4)/64),c=Math.floor((a-4)/64),u=Math.floor((a+L+4)/64);for(let e=0;e<t.length;e+=4)t[e]=255,t[e+1]=t[e+2]=0,t[e+3]=255;yield 0;let d=0;for(let t=c;t<=u;t++)for(let n=o;n<=s;n++){for(let r of e(n,t))l(ne(r),i,a),++d%24==0&&(yield .4);for(let e of k.all())for(let r of e.structures(n,t)){for(let e of te(r))l(e,i,a);++d%12==0&&(yield .7)}}return{x0:i,z0:a}}let d={update(e,t){s=e,c=t,!a&&(o||Math.abs(i.x+L/2-e)>R||Math.abs(i.y+L/2-t)>R)&&(o=!1,a=u(e,t))},work(e){for(;a;){let o=a.next();if(o.done&&(n.set(t),r.needsUpdate=!0,i.set(o.value.x0,o.value.z0,1/L,0),a=null,d.update(s,c)),performance.now()>e)return!0}return!1},stale(){o=!0},dispose(){r.dispose(),z.uFeet.value=null}};return d}var V={turf:[2.2,.05,.95,.1],litter:[2.8,.05,.95,.15],sand:[4.6,.075,1,.06],snow:[7.5,.16,.9,.12],gravel:[4.2,.17,.8,.32],crust:[5.2,.2,.95,.4],cracked:[4.4,.09,.85,.12],ice:[9,.1,1,1.1]},H=e=>P.map(t=>V[t][e].toFixed(4)).join(`, `),ie=P.map(e=>(V[e][1]*(T?.5:1)*512*.35/V[e][0]).toFixed(4)).join(`, `),U=P.length,W={uGrounds:{value:G(128,128,128,128)},uGroundsBump:{value:G(128,128,255,255)}};function G(e,t,n,r){let i=new E(new Uint8Array(Array.from({length:U},()=>[e,t,n,r]).flat()),1,1,U);return i.needsUpdate=!0,i}var ae=null;function oe(){return ae??=(T?C(new URL(`/assets/colour-BSAIkZBL.webp`,``+import.meta.url).href,new URL(`/assets/height-Dh-bVKWO.webp`,``+import.meta.url).href,U):C(new URL(`/assets/colour-Cj7JtHJT.webp`,``+import.meta.url).href,new URL(`/assets/height-BrUau_1w.webp`,``+import.meta.url).href,U)).then(({tint:e,bump:t})=>(W.uGrounds.value.dispose(),W.uGroundsBump.value.dispose(),W.uGrounds.value=e,W.uGroundsBump.value=t,!0),e=>(console.warn(`ground textures are missing, the land will look plain`,e),!1))}var K=`
uniform sampler2DArray uGrounds;
uniform sampler2DArray uGroundsBump;
const float GR_TILE[${U}] = float[]( ${H(0)} );
const float GR_STEEP[${U}] = float[]( ${ie} );
const float GR_COLOUR[${U}] = float[]( ${H(2)} );
const float GR_GLOSS[${U}] = float[]( ${P.map(e=>(V[e][3]*(T?.35:1)).toFixed(4)).join(`, `)} );
${P.map((e,t)=>`#define GR_${e.toUpperCase()} ${t}`).join(`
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
`,q={uEye:{value:new h},uReach:{value:88},uNear:{value:null},uNearAt:{value:new A(0,0,640,1/640)},uFar:{value:null},uUnder:{value:null},uUnderEnd:{value:700},uFigure:{value:Array.from({length:72},()=>new A)},uFigureN:{value:0},uFigureBox:{value:new A(1e6,1e6,1,1)},uHeat:{value:1}},J=`
uniform vec3 uEye;
uniform float uReach;
float slide( vec3 w, float cell ) { float end = cell * uReach; return smoothstep( end * 0.70, end * 0.96, distance( w, uEye ) ); }
`,se=`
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
${J}
vec3 landN;
`,ce=`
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
`,le=`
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
`,ue=`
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
  bool bank = min( vUp.y, side.y ) < ${x(`0.76`,`0.86`)} && dist < 320.0;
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
  ${T?`// Cracked earth lies open only here and there; in between dust has filled the joints.
  float dust = ( p0 == GR_CRACKED ? 1.0 : p1 == GR_CRACKED ? 0.6 : 0.0 ) * mix( 0.30, 1.0, smoothstep( 0.42, 0.66, n * 0.62 + wide * 0.46 ) );
  s.slope *= 1.0 - 0.78 * dust; s.tint = mix( s.tint, vec3( 1.0 ), 0.72 * dust ); s.open = mix( s.open, 1.0, 0.85 * dust );`:``}
  vec3 col = vTone * ( 0.70 + 0.42 * wide + 0.20 * vast );
  ${T?`// Snow, by its colour: light, and of no colour. In the sun it stays below white, or nothing on it could be read.
  float snowy_ = smoothstep( 0.34, 0.55, dot( vTone, vec3( 0.30, 0.56, 0.14 ) ) ) * smoothstep( 0.70, 0.84, min( vTone.r, min( vTone.g, vTone.b ) ) / max( vTone.r, max( vTone.g, max( vTone.b, 0.01 ) ) ) );
  col *= 1.0 - 0.11 * snowy_;`:``}
  ${T?`{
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
  float road = ( 1.0 - way.r ) * 8.0, settled = smoothstep( ${x(`0.12, 0.78`,`0.22, 0.72`)}, way.g ), grade = way.b, worn = max( ${x(`wayShare( road, n )`,`1.0 - smoothstep( 1.75, 3.15, road )`)}, settled );
  ${T?`{
    float tired = ( smoothstep( 4.6, 2.2, road + ( n - 0.5 ) * 2.0 ) + smoothstep( 0.02, 0.45, way.g ) ) * 0.5 * near_ * ( 1.0 - 0.8 * vMore.x );
    col = mix( col, col * vec3( 1.12, 1.03, 0.86 ), tired * 0.6 );
  }`:``}
  if ( worn > 0.0 ) {
    Surf soil = surfFlat( SURF_EARTH, wp, 1.2 );
    // Trodden earth has the colour of the country, darker, and a brown of its own.
    vec3 dirt = mix( vTone * vec3( 0.80, 0.70, 0.60 ), mix( vec3( 0.150, 0.108, 0.074 ), vec3( 0.262, 0.196, 0.138 ), clamp( n * 0.8 + wide * 0.4 - 0.1, 0.0, 1.0 ) ), 0.62 * ( 1.0 - vMore.x * 0.7 ) );
    float rut = ( 1.0 - smoothstep( 0.10, 0.42, abs( road - 0.92 - ( n - 0.5 ) * 0.5 ) ) ) * ( 1.0 - settled ) * ( 1.0 - smoothstep( 18.0, 60.0, dist ) );
    ${T?`// Dust of the country, as light as its own soil: pale on the downs, black in the Gloam.
    float day = clamp( dot( vTone, vec3( 0.30, 0.56, 0.14 ) ) * 5.2, 0.26, 1.15 );
    dirt = mix( vTone * vec3( 1.22, 0.98, 0.78 ), mix( vec3( 0.250, 0.182, 0.114 ), vec3( 0.440, 0.338, 0.220 ), clamp( n * 0.9 + wide * 0.4 - 0.15, 0.0, 1.0 ) ) * day, 0.58 * ( 1.0 - vMore.x * 0.7 ) );
    // Where the soil is all but black, a way is the paler for the feet on it, or nobody would find it.
    dirt *= 1.0 + 0.7 * ( 1.0 - smoothstep( 0.035, 0.12, day / 5.2 ) );
    // Over snow a road is trodden snow, grey, and only in the ruts a little of what lies below.
    dirt = mix( dirt, vTone * mix( vec3( 0.50, 0.53, 0.59 ), vec3( 0.42, 0.38, 0.34 ), rut * 0.6 + 0.35 * n ), snowy_ );`:``}
    dirt *= 1.0 - ${x(`0.20`,`0.34`)} * rut;
    float t = surfEdge( s, soil, worn, ${x(`0.34`,`0.22`)} ), wet = 0.5 + 0.3 * rut;
    Surf under = soil;
    if ( grade > ${x(`0.36`,`0.45`)} ) {
      Surf stones = surfFlat( SURF_COBBLE, wp, grade > 0.84 ? ${x(`1.25`,`1.7`)} : 1.0 );
      vec3 st = mix( vec3( 0.178, 0.160, 0.136 ), vec3( 0.262, 0.238, 0.203 ), smoothstep( 0.6, 1.0, grade ) ) * ( 0.84 + 0.32 * wide );
      float laid = smoothstep( ${x(`0.40, 0.64`,`0.45, 0.6`)}, grade + ${x(`( n - 0.5 ) * 0.16`,`0.0`)} ) * ( 1.0 - ${x(`0.5`,`0.8`)} * smoothstep( 0.62, 0.86, n ) ), up = surfEdge( soil, stones, ${x(`0.06 + 0.86`,`0.30 + 0.62`)} * laid, ${x(`0.36`,`0.10`)} );
      dirt = mix( dirt * ${x(`mix( 1.0, 0.86, smoothstep( 0.36, 0.60, grade ) )`,`0.8`)}, st, up ); under = surfOver( soil, stones, ${x(`0.06 + 0.86`,`0.30 + 0.62`)} * laid, ${x(`0.36`,`0.10`)} ); wet = mix( wet, 0.5, up );
    }
    col = mix( col, dirt, t ); s = surfOver( s, under, worn, ${x(`0.34`,`0.22`)} ); gloss = mix( gloss, wet, t ); landGlow *= 1.0 - t;
  }
  ${T?`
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
  ${T?`// Rain stands in the hollows of ways and yards, and here and there in the grass, and only where it is flat.
  #ifndef THRIFTY
  if ( uRained.x > 0.01 ) sPuddle = puddleAt( wp, max( worn, crusty * 0.5 ), vUp.y, dist ) * ( 1.0 - snowy_ );
  #endif`:``}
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
`;function de(){let e=O({key:`continent-ground`,surfaced:!1,patch:e=>{Object.assign(e.uniforms,q,W,T?z:{},{uNight:w.uNight,uShimmer:w.uShimmer,uSkyLow:w.uSkyLow}),e.vertexShader=e.vertexShader.replace(`attribute vec3 aFx;`,se).replace(/#include <beginnormal_vertex>[^\n]*\n[^\n]*/,`vec3 transformed;
${ce}
vec3 objectNormal = landN;`).replace(`#include <defaultnormal_vertex>`,`vec3 transformedNormal = ( viewMatrix * vec4( landN, 0.0 ) ).xyz;`).replace(`#include <begin_vertex>`,``),e.fragmentShader=e.fragmentShader.replace(`void main() {`,`${K}
${le}
${T?S+ee+B:``}
void main() {`).replace(`#include <color_fragment>`,ue).replace(`#include <opaque_fragment>`,`outgoingLight = mix( outgoingLight + landGlow, uSkyLow * 0.96, mirror * 0.8 );
#include <opaque_fragment>`)}});return e.vertexColors=!1,e}var et=`
attribute vec4 aWay;
attribute float aSort;
varying vec4 vWay;
varying float vSort;
varying vec3 vGround;
`,tt=`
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
  pTilt = vec3( s.to.x, 0.0, s.to.y ) * edge * 0.55 * fine;
  c *= 1.0 + ( s.id - 0.5 ) * vary * ( 0.35 + 0.65 * fine );
  c = mix( c, c * vec3( 1.05, 1.0, 0.92 ), step( 0.72, s.id ) * 0.7 );
  return c * mix( 0.93, mix( 0.62, 1.0, in_ ), fine );
}
`,nt=`
#include <color_fragment>
{
  vec2 wp = vGround.xz; float dist = vViewPosition.z, near_ = 1.0 - smoothstep( 26.0, 95.0, dist ), fine = 1.0 - smoothstep( 9.0, 42.0, dist );
  float n = pNoise( wp * 0.33 ), m = pNoise( wp * 1.7 + 4.0 ), wide = pNoise( wp * 0.071 + 9.0 ), sort = floor( vSort + 0.5 ), rag = pNoise( wp * 2.6 ) * 0.62 + pNoise( wp * 7.0 ) * 0.38;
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
    Stone s = cobble( wp + 0.07 * vec2( n, m ), 0.265 );
    float inn = - vWay.x + ( rag - 0.5 ) * 0.7; if ( s.id > smoothstep( -0.28, 0.62, inn ) + 0.02 ) discard;
    c = face( s, mix( vec3( 0.168, 0.150, 0.124 ), vec3( 0.224, 0.203, 0.170 ), 0.6 * n + 0.4 * wide ), 0.015, fine, 0.32 );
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
    Stone s = cobble( wp, 0.36 ); float up_ = step( 0.90, s.id + 0.34 * ( pNoise( wp * 0.5 + 7.0 ) - 0.5 ) ) * smoothstep( 0.02, 0.06, s.d ); if ( up_ > 0.0 ) { vec3 k = face( s, vec3( 0.198, 0.178, 0.146 ), 0.03, fine, 0.3 ); c = mix( c, k, up_ * 0.85 * near_ ); pTilt *= up_; }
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
    else if ( sort > 6.5 ) { Stone s = cobble( wp, 0.42 ); float there = smoothstep( 0.30, 0.52, 0.55 * n + 0.45 * wide + 0.25 * ( s.id - 0.5 ) ) * in_; vec3 k = pTilt; c = mix( earth, face( s, vec3( 0.206, 0.186, 0.154 ), 0.022, fine, 0.26 ), there ); pTilt = mix( k, pTilt, there ); }
  }
  if ( sort > 1.5 ) c *= vColor.rgb;
  c *= vec3( 1.13, 1.09, 1.03 ) * ( 0.90 + 0.20 * wide );
  // What lamps and fires throw on it, as on the ground beside it (ground.ts).
  vec2 q = ( wp - uNearAt.xy ) * uNearAt.w; if ( max( abs( q.x - 0.5 ), abs( q.y - 0.5 ) ) < 0.49 ) { float a = texture2D( uNear, q ).a; c += ( c + 0.012 ) * vec3( 2.6, 1.15, 0.24 ) * a * a * ( 0.7 + 3.4 * uNight ); }
  diffuseColor.rgb = c;
  sPos = vGround; sSlope = pTilt * near_; sGloss = gloss * 0.7;
}
`;function rt(){let e=O({key:`town-paving`,surfaced:!1,patch:e=>{Object.assign(e.uniforms,{uNear:q.uNear,uNearAt:q.uNearAt,uNight:w.uNight}),e.vertexShader=e.vertexShader.replace(`void main() {`,`${et}
void main() {`).replace(`#include <project_vertex>`,`vWay = aWay; vSort = aSort; vGround = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;
transformed.y += 0.42 * smoothstep( 90.0, 340.0, distance( vGround, cameraPosition ) );
#include <project_vertex>`),e.fragmentShader=e.fragmentShader.replace(`void main() {`,`${tt}
void main() {`).replace(`#include <color_fragment>`,nt)}});return e.polygonOffset=!0,e.polygonOffsetFactor=-1.5,e.polygonOffsetUnits=-4,e}var it=330,at=560,ot=2300,st=90,Y=.85,X=48,ct={desert:[1.3,1.06,.76],ash:[.8,.74,.72],north:[.98,1.03,1.1],jungle:[.92,1,.84],gloom:[.9,.9,.98]},lt=class{pos=[];nor=[];way=[];sort=[];col=[];idx=[];x0;z0;tone;constructor(e,t,n){this.x0=e,this.z0=t,this.tone=n}v(e,t,n,r,i,a=0,o=0,s=0,c=0,l=this.tone[0],u=this.tone[1],d=this.tone[2]){return this.pos.push(e-this.x0,t,n-this.z0),this.nor.push(r[0],r[1],r[2]),this.way.push(a,o,s,c),this.sort.push(i),this.col.push(l,u,d),this.sort.length-1}tri(e,t,n){this.idx.push(e,t,n)}},ut=[0,1,0];function dt(e,t){let n=[];for(let r=0;r<e.length;r++){let i=e[r],a=e[(r+1)%e.length],o=t(i),s=t(a);if(o<=0&&n.push(i),o<=0!=s<=0){let e=o/(o-s);n.push({x:i.x+(a.x-i.x)*e,z:i.z+(a.z-i.z)*e,e:i.e+(a.e-i.e)*e,o:i.o+(a.o-i.o)*e})}}return n}function*Z(t,r,c=u){let[d=``]=t.input.id.split(`:`),f=e.includes(d)&&ct[n(d).id]||[1,1,1],p=new m,h=new Map,v=(e,t)=>{let n=Math.floor(e/X),r=Math.floor(t/X),i=`${n},${r}`,a=h.get(i);return a||h.set(i,a=new lt((n+.5)*X,(r+.5)*X,f)),a},{stage:b}=t.input,x=(e,t)=>{let n=c(e+.8,t)-c(e-.8,t),r=c(e,t+.8)-c(e,t-.8),i=Math.hypot(n,r,1.6);return[-n/i,1.6/i,-r/i]},S=Math.ceil(r.reach*2/Y),C=r.x-r.reach,w=r.z-r.reach,T=S+1,E=(e,t)=>{let n=Math.sin(e*12.9898+t*78.233)*43758.5453;return n-Math.floor(n)},D=(e,t,n,r)=>{let i=0,a=[],o=null;e.forEach((s,l)=>{let u=e[Math.max(0,l-1)],d=e[Math.min(e.length-1,l+1)],f=Math.hypot(d.x-u.x,d.z-u.z)||1,p=(d.x-u.x)/f,m=(d.z-u.z)/f;if(l&&(i+=Math.hypot(s.x-e[l-1].x,s.z-e[l-1].z)),o??=v(s.x,s.z),a.push([-1.25,-.6,0,.6,1.25].map(e=>{let a=e*t,l=s.x+m*a,u=s.z-p*a,d=Math.abs(a)-t;return o.v(l,c(l,u)+r,u,x(l,u),n,d,i,0,0)})),l)for(let e=0;e<4;e++){let[t,n,r,i]=[a[l-1][e],a[l-1][e+1],a[l][e+1],a[l][e]];o.tri(t,n,r),o.tri(t,r,i),o.tri(t,r,n),o.tri(t,i,r)}l&&l%14==0&&(o=v(s.x,s.z),a[l]=[-1.25,-.6,0,.6,1.25].map(e=>{let a=e*t,l=s.x+m*a,u=s.z-p*a;return o.v(l,c(l,u)+r,u,x(l,u),n,Math.abs(a)-t,i,0,0)}))})},O=(e,t,n,r)=>{let i=[-1,-.93,-.7,-.35,0,.35,.7,.93,1],a=0,o=[],s=v(e[0].x,e[0].z),l=o=>{let l=e[o],u=e[Math.max(0,o-1)],d=e[Math.min(e.length-1,o+1)],f=Math.hypot(d.x-u.x,d.z-u.z)||1,p=(d.x-u.x)/f,m=(d.z-u.z)/f,h=Math.min(1,Math.min(o,e.length-1-o)/1.5);return i.map(e=>{let i=e*t*(.86+.14*h),o=l.x+m*i,u=l.z-p*i,d=r*Math.cos(e*1.5)*(.25+.75*h);return s.v(o,c(o,u)+.02+d,u,x(o,u),n,Math.max((Math.abs(e)-1)*t,h<1?-.1-h:-9),a,i,0)})};for(let t=0;t<e.length;t++){t&&(a+=Math.hypot(e[t].x-e[t-1].x,e[t].z-e[t-1].z));let n=l(t);if(t)for(let e=0;e+1<i.length;e++)s.tri(o[e],n[e+1],o[e+1]),s.tri(o[e],n[e],n[e+1]),s.tri(o[e],o[e+1],n[e+1]),s.tri(o[e],n[e+1],n[e]);o=n,t&&t%10==0&&(s=v(e[t].x,e[t].z),o=l(t))}},k=(e,t)=>{let n=[e[0]];for(let r=1;r<e.length;r++){let i=e[r-1],a=e[r],o=Math.max(1,Math.round(Math.hypot(a.x-i.x,a.z-i.z)/t));for(let e=1;e<=o;e++)n.push({x:i.x+(a.x-i.x)*e/o,z:i.z+(a.z-i.z)*e/o})}return n};{let e=new Float32Array(T*T),n=new Float32Array(T*T),a=new Float32Array(T*T),l=b>=5;for(let t=0;t<=S;t++){for(let i=0;i<=S;i++){let o=C+i*Y,s=w+t*Y,c=t*T+i;e[c]=r.worn(o,s),n[c]=l&&e[c]<6?r.stones(o,s):9,a[c]=e[c]<2?r.middle(o,s):9}t%12==11&&(yield .88)}let u=l?.95:.7,d=(e,t,n,r)=>{let i=dt(e,e=>e.e-t);if(i.length<3)return;let a=v(i[0].x,i[0].z),o=i.map(e=>a.v(e.x,c(e.x,e.z)+r(e.e),e.z,x(e.x,e.z),n,e.e-(n===9?u:0),e.o,0,0));for(let e=1;e+1<o.length;e++)a.tri(o[0],o[e+1],o[e])};for(let t=0;t<S;t++){for(let r=0;r<S;r++){let i=t*T+r,s=e=>{let n=C+r*Y,o=w+t*Y;return[{x:n,z:o,e:e[i],o:a[i]},{x:n+Y,z:o,e:e[i+1],o:a[i+1]},{x:n+Y,z:o+Y,e:e[i+T+1],o:a[i+T+1]},{x:n,z:o+Y,e:e[i+T],o:a[i+T]}]},c=e=>Math.min(e[i],e[i+1],e[i+T],e[i+T+1]);c(e)<u&&!(l&&(e=>Math.max(e[i],e[i+1],e[i+T],e[i+T+1]))(n)<-1.1)&&d(s(e),u,9,()=>.03),c(n)<.3&&d(s(n),.3,10,e=>.034+(o-.034)*Math.min(1,Math.max(0,-e/.5)))}t%10==9&&(yield .89)}if(l){for(let e of t.streets)if(s(e.kind,b)===`stones`){let n=[],r=()=>{n.length>3&&D(n,.3,11,o+.012),n=[]};for(let a=.8;a<e.line.length-.8;a+=1.2){let o=e.line.on(a),{ux:s,uz:c}=e.line.dir(a,5),l=.16*Math.sin(a*.21+e.id),u={x:o.x+c*l,z:o.z-s*l};t.streets.some(t=>t.id<e.id&&t.line.near(u).d<i(t,0)*.9)?r():n.push(u)}r()}}}for(let e of t.strips)O(k(e.points,2.4),e.half,e.crop===`stubble`||e.crop===`corn`?13:e.crop===`hay`||e.crop===`green`?14:12,e.crop===`hay`?.05:.15),yield .9;for(let e of t.paths)e.laid||D(k(e.points,1.1),e.half+.12,4,b>=5?.05:.04);yield .9;for(let e of t.paths)if(e.laid)for(let t=1;t<e.points.length;t++){let n=e.points[t-1],r=e.points[t],i=Math.hypot(r.x-n.x,r.z-n.z),o=(r.x-n.x)/i,s=(r.z-n.z)/i,l=Math.max(1,Math.round(i/.62));for(let t=0;t<l;t++){let r=e.half>.75,u=r?2:1;for(let d=0;d<u;d++){let u=E(n.x+t*3.1+d,n.z),f=i*(t+.5)/l,p=r?(d?1:-1)*e.half*.5:(u-.5)*.1,m=n.x+o*f+s*p,h=n.z+s*f-o*p,g=(r?e.half*.5:e.half)*(.9+u*.06),_=i/l/2*.93,y=(u-.5)*.08,b=Math.cos(y),x=Math.sin(y),S=v(m,h),C=.235+u*.05,w=c(m,h)+a+.012*u,T=[C,C*.93,C*.79],D=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([e,t])=>{let n=e*g*b-t*_*x,r=e*g*x+t*_*b,i=m+s*n+o*r,a=h-o*n+s*r;return{x:i,z:a,y:w+(c(i,a)-c(m,h))}}),O=D.map(e=>S.v(m+(e.x-m)*.95,e.y,h+(e.z-h)*.95,ut,1,0,0,0,0,...T)),k=D.map(e=>S.v(e.x,e.y-.07,e.z,[e.x-m,.5,e.z-h],1,0,0,0,0,T[0]*.55,T[1]*.52,T[2]*.46));S.tri(O[0],O[2],O[1]),S.tri(O[0],O[3],O[2]),S.tri(O[0],O[1],O[2]),S.tri(O[0],O[2],O[3]);for(let e=0;e<4;e++){let t=(e+1)%4;S.tri(O[e],k[e],k[t]),S.tri(O[e],k[t],O[t]),S.tri(O[e],k[t],k[e]),S.tri(O[e],O[t],k[t])}}}}yield .93;for(let e of t.patches){if(e.of===`lawn`)continue;let t=e.of===`yard`?7:e.of===`mud`?9:e.of===`gravel`?5:6,n=Math.max(2,Math.ceil(e.hx/.55)),r=Math.max(2,Math.ceil(e.hz/.55)),i=v(e.x,e.z),a=[];for(let o=0;o<=r;o++){a.push([]);for(let s=0;s<=n;s++){let u=(-1+2*s/n)*(e.hx+.2),d=(-1+2*o/r)*(e.hz+.2),f=l(e,u,d);if(a[o].push(i.v(f.x,c(f.x,f.z)+.025,f.z,x(f.x,f.z),t,Math.max(Math.abs(u)-e.hx,Math.abs(d)-e.hz),t===9?9:0,0,0)),s&&o){let[e,t,n,r]=[a[o-1][s-1],a[o-1][s],a[o][s],a[o][s-1]];i.tri(e,n,t),i.tri(e,r,n)}}}}yield .95;for(let e of t.structures)if(b>=5&&[`statue`,`fountain`,`well`].includes(e.kind)&&e.plot===void 0){let t=o,n=e.kind===`fountain`?4.3:e.kind===`statue`?3.3:2.5,r=v(e.x,e.z),i=[];for(let a=0;a<=7;a++)i.push(Array.from({length:41},(i,o)=>{let s=o/40*Math.PI*2,l=n*a/7,u=e.x+Math.sin(s)*l,d=e.z+Math.cos(s)*l;return r.v(u,c(u,d)+t+.035,d,ut,8,l,s*2.4,0,0)}));for(let e=0;e<7;e++)for(let t=0;t<40;t++){let[n,a,o,s]=[i[e][t],i[e][t+1],i[e+1][t+1],i[e+1][t]];r.tri(n,o,a),r.tri(n,s,o)}for(let i=0;i<40;i++){let a=[i/40*Math.PI*2,(i+1)/40*Math.PI*2].flatMap(i=>[t+.035,t-.06].map(t=>{let a=e.x+Math.sin(i)*n,o=e.z+Math.cos(i)*n;return r.v(a,c(a,o)+t,o,[Math.sin(i),.2,Math.cos(i)],1,0,0,0,0,.24,.222,.186)}));r.tri(a[0],a[1],a[3]),r.tri(a[0],a[3],a[2])}}for(let e of h.values()){if(!e.idx.length)continue;let t=new g,n=(e,t)=>new _(new Float32Array(e),t);t.setAttribute(`position`,n(e.pos,3)),t.setAttribute(`normal`,n(e.nor,3)),t.setAttribute(`aWay`,n(e.way,4)),t.setAttribute(`aSort`,n(e.sort,1)),t.setAttribute(`color`,n(e.col,3)),t.setIndex(e.sort.length>65535?new _(new Uint32Array(e.idx),1):new _(new Uint16Array(e.idx),1)),t.computeBoundingSphere();let r=new y(t);r.position.set(e.x0,0,e.z0),r.receiveShadow=!0,r.matrixAutoUpdate=!1,r.updateMatrix(),p.add(r),yield .97}return p}function*en(e,t){let n=new m,r=rt();n.name=`village ground`;for(let[i,a]of e.entries()){let o=Z(a,p(a),t),s;for(;;){let t=o.next();if(t.done){s=t.value;break}yield(i+t.value)/e.length}for(let e of s.children)e.material=r;n.add(s)}return{object:n,dispose(){for(let e of n.children)for(let t of e.children)t.geometry.dispose();r.dispose()}}}var Q=new Map,$=new Set;function tn(e,t,n){t&&n&&t.streets.length>0?Q.set(e,{town:t,surface:n}):Q.delete(e);for(let t of $)t(e)}function nn(){let e=new m,n=[],i=rt(),a=null,o=null;e.name=`streets`;for(let e of f)for(let t of d(e.id)?.places.values()??[])t.hub?.town&&n.push({hub:t.hub,x:t.hub.square.x,z:t.hub.square.z,r:t.hub.far??t.hub.r,made:null});let s=new h(1e9,0,0),l=e=>Math.hypot(e.x-s.x,e.z-s.z)-e.r,u=e=>{e.made?.removeFromParent();for(let t of e.made?.children??[])t.geometry.dispose();e.made=null},p=e=>{let t=n.findIndex(t=>t.id===e),r=n[t],i=Q.get(e);a&&r&&a.of===r&&(a=null),r&&(u(r),n.splice(t,1)),i&&n.push({id:e,x:i.town.x,z:i.town.z,r:i.town.out,made:null,laid:!0})};for(let e of Q.keys())p(e);return $.add(p),{object:e,look(e){s.copy(e);for(let e of n)e.made&&l(e)>at&&u(e)},work(s){do{let s=!a&&n.some(e=>!e.made&&l(e)<st);if(!a&&!o&&!s){let e=n.filter(e=>!e.laid&&l(e)<ot).sort((e,t)=>l(e)-l(t))[0];if(e?.hub){e.laid=!0;let n=t(e.hub);n&&(o={hub:e.hub,steps:n})}}if(o&&!a&&!s){o.steps.next().done&&(o=null);continue}if(!a){if(!n.length)return!1;let e=n.filter(e=>!e.made&&l(e)<it).sort((e,t)=>l(e)-l(t))[0];if(!e)return!1;let t=e.id===void 0?null:Q.get(e.id);a={of:e,steps:t?Z(t.town,t.surface):Z(r(e.hub),c(e.hub))}}let u=a.steps.next();if(u.done){for(let e of u.value.children)e.material=i;a.of.made=u.value,e.add(u.value),a=null}}while(performance.now()<s);return!0},wants:()=>n.some(e=>!e.made&&l(e)<st),dispose(){$.delete(p);for(let e of n)u(e);i.dispose()}}}export{de as a,W as c,re as d,z as f,J as i,oe as l,tn as n,q as o,en as r,K as s,nn as t,B as u};