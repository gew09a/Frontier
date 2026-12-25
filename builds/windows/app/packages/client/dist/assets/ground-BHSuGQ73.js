import"./icons-BZEzBA5s.js";import{Ir as e,Ln as t,Xn as n,Xr as r,di as i,ir as a,qn as o,r as s,rn as c,rr as l,ui as u,vr as d,yr as f}from"./index-CYqpKhqt.js";import{l as p}from"./planting-C5cbYRYQ.js";import{a as m,c as h,n as g,o as _,r as v,s as y}from"./feet-B6eTQwSh.js";var b=352,x=.5,S=b*x,C=26,w={uFeet:{value:null},uFeetAt:{value:new i(1e6,1e6,1/S,0)}},T=`
uniform sampler2D uFeet;
uniform vec4 uFeetAt;
vec3 feetAt( vec2 p ) {
  vec2 q = ( p - uFeetAt.xy ) * uFeetAt.z;
  if ( min( q.x, q.y ) < 0.004 || max( q.x, q.y ) > 0.996 ) return vec3( ${v.toFixed(1)}, 0.0, 0.0 );
  vec3 f = textureLod( uFeet, q, 0.0 ).rgb; return vec3( f.r * ${(g+v).toFixed(1)} - ${g.toFixed(1)}, f.g, f.b );
}
`;function E(t){let n=new Uint8Array(b*b*4),i=new Uint8Array(n.length),a=new f(i,b,b,r),o=w.uFeetAt.value;a.minFilter=a.magFilter=e,a.needsUpdate=!0,w.uFeet.value=a,o.set(1e6,1e6,1/S,0);let c=null,l=!0,u=0,d=0,p=(e,t,r)=>{let i=(e.round?e.hx:Math.hypot(e.hx,e.hz))+v,a=Math.cos(e.yaw),o=Math.sin(e.yaw),s=e.wild*255,c=Math.max(0,Math.floor((e.x-i-t)/x)),l=Math.min(351,Math.ceil((e.x+i-t)/x)),u=Math.max(0,Math.floor((e.z-i-r)/x)),d=Math.min(351,Math.ceil((e.z+i-r)/x));for(let i=u;i<=d;i++)for(let u=c;u<=l;u++){let c=t+(u+.5)*x,l=r+(i+.5)*x,d=(i*b+u)*4,f=Math.max(0,Math.min(255,Math.round((m(e,c,l)+g)/(g+v)*255)));if(f<n[d]&&(n[d]=f,n[d+1]=s),e.door){let t=c-e.x,r=l-e.z,i=t*o+r*a-e.hz,s=Math.abs(t*a-r*o);i>-.6&&i<2.4&&s<e.door+.4&&(n[d+2]=Math.max(n[d+2],255*Math.min(1,(e.door+.4-s)/.4)))}}};function*h(e,r){let i=Math.round((e-S/2)/x)*x,a=Math.round((r-S/2)/x)*x,o=Math.floor((i-4)/64),c=Math.floor((i+S+4)/64),l=Math.floor((a-4)/64),u=Math.floor((a+S+4)/64);for(let e=0;e<n.length;e+=4)n[e]=255,n[e+1]=n[e+2]=0,n[e+3]=255;yield 0;let d=0;for(let e=l;e<=u;e++)for(let n=o;n<=c;n++){for(let r of t(n,e))p(y(r),i,a),++d%24==0&&(yield .4);for(let t of s.all())for(let r of t.structures(n,e)){for(let e of _(r))p(e,i,a);++d%12==0&&(yield .7)}}return{x0:i,z0:a}}let T={update(e,t){u=e,d=t,!c&&(l||Math.abs(o.x+S/2-e)>C||Math.abs(o.y+S/2-t)>C)&&(l=!1,c=h(e,t))},work(e){for(;c;){let t=c.next();if(t.done&&(i.set(n),a.needsUpdate=!0,o.set(t.value.x0,t.value.z0,1/S,0),c=null,T.update(u,d)),performance.now()>e)return!0}return!1},stale(){l=!0},dispose(){a.dispose(),w.uFeet.value=null}};return T}var D={turf:[2.2,.05,.95,.1],litter:[2.8,.05,.95,.15],sand:[4.6,.075,1,.06],snow:[7.5,.16,.9,.12],gravel:[4.2,.17,.8,.32],crust:[5.2,.2,.95,.4],cracked:[4.4,.09,.85,.12],ice:[9,.1,1,1.1]},O=e=>p.map(t=>D[t][e].toFixed(4)).join(`, `),k=p.map(e=>(D[e][1]*(l?.5:1)*512*.35/D[e][0]).toFixed(4)).join(`, `),A=p.length,j={uGrounds:{value:M(128,128,128,128)},uGroundsBump:{value:M(128,128,255,255)}};function M(e,t,n,r){let i=new d(new Uint8Array(Array.from({length:A},()=>[e,t,n,r]).flat()),1,1,A);return i.needsUpdate=!0,i}var N=null;function P(){return N??=(l?n(new URL(`/assets/colour-BSAIkZBL.webp`,``+import.meta.url).href,new URL(`/assets/height-Dh-bVKWO.webp`,``+import.meta.url).href,A):n(new URL(`/assets/colour-Cj7JtHJT.webp`,``+import.meta.url).href,new URL(`/assets/height-BrUau_1w.webp`,``+import.meta.url).href,A)).then(({tint:e,bump:t})=>(j.uGrounds.value.dispose(),j.uGroundsBump.value.dispose(),j.uGrounds.value=e,j.uGroundsBump.value=t,!0),e=>(console.warn(`ground textures are missing, the land will look plain`,e),!1))}var F=`
uniform sampler2DArray uGrounds;
uniform sampler2DArray uGroundsBump;
const float GR_TILE[${A}] = float[]( ${O(0)} );
const float GR_STEEP[${A}] = float[]( ${k} );
const float GR_COLOUR[${A}] = float[]( ${O(2)} );
const float GR_GLOSS[${A}] = float[]( ${p.map(e=>(D[e][3]*(l?.35:1)).toFixed(4)).join(`, `)} );
${p.map((e,t)=>`#define GR_${e.toUpperCase()} ${t}`).join(`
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
`,I={uEye:{value:new u},uReach:{value:88},uNear:{value:null},uNearAt:{value:new i(0,0,640,1/640)},uFar:{value:null},uUnder:{value:null},uUnderEnd:{value:700},uFigure:{value:Array.from({length:72},()=>new i)},uFigureN:{value:0},uFigureBox:{value:new i(1e6,1e6,1,1)},uHeat:{value:1}},L=`
uniform vec3 uEye;
uniform float uReach;
float slide( vec3 w, float cell ) { float end = cell * uReach; return smoothstep( end * 0.70, end * 0.96, distance( w, uEye ) ); }
`,R=`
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
${L}
vec3 landN;
`,z=`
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
`,B=`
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
`,V=`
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
  bool bank = min( vUp.y, side.y ) < ${a(`0.76`,`0.86`)} && dist < 320.0;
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
  ${l?`// Cracked earth lies open only here and there; in between dust has filled the joints.
  float dust = ( p0 == GR_CRACKED ? 1.0 : p1 == GR_CRACKED ? 0.6 : 0.0 ) * mix( 0.30, 1.0, smoothstep( 0.42, 0.66, n * 0.62 + wide * 0.46 ) );
  s.slope *= 1.0 - 0.78 * dust; s.tint = mix( s.tint, vec3( 1.0 ), 0.72 * dust ); s.open = mix( s.open, 1.0, 0.85 * dust );`:``}
  vec3 col = vTone * ( 0.70 + 0.42 * wide + 0.20 * vast );
  ${l?`// Snow, by its colour: light, and of no colour. In the sun it stays below white, or nothing on it could be read.
  float snowy_ = smoothstep( 0.34, 0.55, dot( vTone, vec3( 0.30, 0.56, 0.14 ) ) ) * smoothstep( 0.70, 0.84, min( vTone.r, min( vTone.g, vTone.b ) ) / max( vTone.r, max( vTone.g, max( vTone.b, 0.01 ) ) ) );
  col *= 1.0 - 0.11 * snowy_;`:``}
  ${l?`{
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
  float road = ( 1.0 - way.r ) * 8.0, settled = smoothstep( ${a(`0.12, 0.78`,`0.22, 0.72`)}, way.g ), grade = way.b, worn = max( ${a(`wayShare( road, n )`,`1.0 - smoothstep( 1.75, 3.15, road )`)}, settled );
  ${l?`{
    float tired = ( smoothstep( 4.6, 2.2, road + ( n - 0.5 ) * 2.0 ) + smoothstep( 0.02, 0.45, way.g ) ) * 0.5 * near_ * ( 1.0 - 0.8 * vMore.x );
    col = mix( col, col * vec3( 1.12, 1.03, 0.86 ), tired * 0.6 );
  }`:``}
  if ( worn > 0.0 ) {
    Surf soil = surfFlat( SURF_EARTH, wp, 1.2 );
    // Trodden earth has the colour of the country, darker, and a brown of its own.
    vec3 dirt = mix( vTone * vec3( 0.80, 0.70, 0.60 ), mix( vec3( 0.150, 0.108, 0.074 ), vec3( 0.262, 0.196, 0.138 ), clamp( n * 0.8 + wide * 0.4 - 0.1, 0.0, 1.0 ) ), 0.62 * ( 1.0 - vMore.x * 0.7 ) );
    float rut = ( 1.0 - smoothstep( 0.10, 0.42, abs( road - 0.92 - ( n - 0.5 ) * 0.5 ) ) ) * ( 1.0 - settled ) * ( 1.0 - smoothstep( 18.0, 60.0, dist ) );
    ${l?`// Dust of the country, as light as its own soil: pale on the downs, black in the Gloam.
    float day = clamp( dot( vTone, vec3( 0.30, 0.56, 0.14 ) ) * 5.2, 0.26, 1.15 );
    dirt = mix( vTone * vec3( 1.22, 0.98, 0.78 ), mix( vec3( 0.250, 0.182, 0.114 ), vec3( 0.440, 0.338, 0.220 ), clamp( n * 0.9 + wide * 0.4 - 0.15, 0.0, 1.0 ) ) * day, 0.58 * ( 1.0 - vMore.x * 0.7 ) );
    // Where the soil is all but black, a way is the paler for the feet on it, or nobody would find it.
    dirt *= 1.0 + 0.7 * ( 1.0 - smoothstep( 0.035, 0.12, day / 5.2 ) );
    // Over snow a road is trodden snow, grey, and only in the ruts a little of what lies below.
    dirt = mix( dirt, vTone * mix( vec3( 0.50, 0.53, 0.59 ), vec3( 0.42, 0.38, 0.34 ), rut * 0.6 + 0.35 * n ), snowy_ );`:``}
    dirt *= 1.0 - ${a(`0.20`,`0.34`)} * rut;
    float t = surfEdge( s, soil, worn, ${a(`0.34`,`0.22`)} ), wet = 0.5 + 0.3 * rut;
    Surf under = soil;
    if ( grade > ${a(`0.36`,`0.45`)} ) {
      Surf stones = surfFlat( SURF_COBBLE, wp, grade > 0.84 ? ${a(`1.25`,`1.7`)} : 1.0 );
      vec3 st = mix( vec3( 0.178, 0.160, 0.136 ), vec3( 0.262, 0.238, 0.203 ), smoothstep( 0.6, 1.0, grade ) ) * ( 0.84 + 0.32 * wide );
      float laid = smoothstep( ${a(`0.40, 0.64`,`0.45, 0.6`)}, grade + ${a(`( n - 0.5 ) * 0.16`,`0.0`)} ) * ( 1.0 - ${a(`0.5`,`0.8`)} * smoothstep( 0.62, 0.86, n ) ), up = surfEdge( soil, stones, ${a(`0.06 + 0.86`,`0.30 + 0.62`)} * laid, ${a(`0.36`,`0.10`)} );
      dirt = mix( dirt * ${a(`mix( 1.0, 0.86, smoothstep( 0.36, 0.60, grade ) )`,`0.8`)}, st, up ); under = surfOver( soil, stones, ${a(`0.06 + 0.86`,`0.30 + 0.62`)} * laid, ${a(`0.36`,`0.10`)} ); wet = mix( wet, 0.5, up );
    }
    col = mix( col, dirt, t ); s = surfOver( s, under, worn, ${a(`0.34`,`0.22`)} ); gloss = mix( gloss, wet, t ); landGlow *= 1.0 - t;
  }
  ${l?`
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
  ${l?`// Rain stands in the hollows of ways and yards, and here and there in the grass, and only where it is flat.
  if ( uRained.x > 0.01 ) sPuddle = puddleAt( wp, max( worn, crusty * 0.5 ), vUp.y, dist ) * ( 1.0 - snowy_ );`:``}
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
`;function H(){let e=t({key:`continent-ground`,surfaced:!1,patch:e=>{Object.assign(e.uniforms,I,j,l?w:{},{uNight:c.uNight,uShimmer:c.uShimmer,uSkyLow:c.uSkyLow}),e.vertexShader=e.vertexShader.replace(`attribute vec3 aFx;`,R).replace(/#include <beginnormal_vertex>[^\n]*\n[^\n]*/,`vec3 transformed;
${z}
vec3 objectNormal = landN;`).replace(`#include <defaultnormal_vertex>`,`vec3 transformedNormal = ( viewMatrix * vec4( landN, 0.0 ) ).xyz;`).replace(`#include <begin_vertex>`,``),e.fragmentShader=e.fragmentShader.replace(`void main() {`,`${F}
${B}
${l?o+h+T:``}
void main() {`).replace(`#include <color_fragment>`,V).replace(`#include <opaque_fragment>`,`outgoingLight = mix( outgoingLight + landGlow, uSkyLow * 0.96, mirror * 0.8 );
#include <opaque_fragment>`)}});return e.vertexColors=!1,e}export{j as a,E as c,F as i,w as l,H as n,P as o,I as r,T as s,L as t};