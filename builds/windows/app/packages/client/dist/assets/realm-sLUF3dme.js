import{Aa as e,Ao as t,Dt as n,La as r,Q as i,Tt as a,Z as o,_t as s,aa as c,at as l,gt as u,ht as d,it as f,mt as p,oi as m,rt as h,wt as g,xt as _,yt as v}from"./icons-Cl3wBhHu.js";import{Ea as y,Mi as b,Ni as x,Ta as ee,Xi as te,ei as S,ii as C,r as w,ri as T,tr as E,ua as ne}from"./index-JIIBc68R.js";import{C as re,T as D,i as ie,l as ae,o as O,r as k,w as A}from"./structures-kLNRBw54.js";import{a as oe,c as se,n as j,o as ce,r as M,s as le}from"./feet-BGSmraGo.js";import{l as N}from"./planting-jDsrjj4v.js";import{t as P}from"./light-DxcKqhUo.js";var F=352,I=.5,L=F*I,R=26,z={uFeet:{value:null},uFeetAt:{value:new y(1e6,1e6,1/L,0)}},B=`
uniform sampler2D uFeet;
uniform vec4 uFeetAt;
vec3 feetAt( vec2 p ) {
  vec2 q = ( p - uFeetAt.xy ) * uFeetAt.z;
  if ( min( q.x, q.y ) < 0.004 || max( q.x, q.y ) > 0.996 ) return vec3( ${M.toFixed(1)}, 0.0, 0.0 );
  vec3 f = textureLod( uFeet, q, 0.0 ).rgb; return vec3( f.r * ${(j+M).toFixed(1)} - ${j.toFixed(1)}, f.g, f.b );
}
`;function ue(e){let t=new Uint8Array(F*F*4),n=new Uint8Array(t.length),r=new x(n,F,F,ne),i=z.uFeetAt.value;r.minFilter=r.magFilter=te,r.needsUpdate=!0,z.uFeet.value=r,i.set(1e6,1e6,1/L,0);let a=null,o=!0,s=0,c=0,l=(e,n,r)=>{let i=(e.round?e.hx:Math.hypot(e.hx,e.hz))+M,a=Math.cos(e.yaw),o=Math.sin(e.yaw),s=e.wild*255,c=Math.max(0,Math.floor((e.x-i-n)/I)),l=Math.min(351,Math.ceil((e.x+i-n)/I)),u=Math.max(0,Math.floor((e.z-i-r)/I)),d=Math.min(351,Math.ceil((e.z+i-r)/I));for(let i=u;i<=d;i++)for(let u=c;u<=l;u++){let c=n+(u+.5)*I,l=r+(i+.5)*I,d=(i*F+u)*4,f=Math.max(0,Math.min(255,Math.round((oe(e,c,l)+j)/(j+M)*255)));if(f<t[d]&&(t[d]=f,t[d+1]=s),e.door){let n=c-e.x,r=l-e.z,i=n*o+r*a-e.hz,s=Math.abs(n*a-r*o);i>-.6&&i<2.4&&s<e.door+.4&&(t[d+2]=Math.max(t[d+2],255*Math.min(1,(e.door+.4-s)/.4)))}}};function*u(n,r){let i=Math.round((n-L/2)/I)*I,a=Math.round((r-L/2)/I)*I,o=Math.floor((i-4)/64),s=Math.floor((i+L+4)/64),c=Math.floor((a-4)/64),u=Math.floor((a+L+4)/64);for(let e=0;e<t.length;e+=4)t[e]=255,t[e+1]=t[e+2]=0,t[e+3]=255;yield 0;let d=0;for(let t=c;t<=u;t++)for(let n=o;n<=s;n++){for(let r of e(n,t))l(le(r),i,a),++d%24==0&&(yield .4);for(let e of w.all())for(let r of e.structures(n,t)){for(let e of ce(r))l(e,i,a);++d%12==0&&(yield .7)}}return{x0:i,z0:a}}let d={update(e,t){s=e,c=t,!a&&(o||Math.abs(i.x+L/2-e)>R||Math.abs(i.y+L/2-t)>R)&&(o=!1,a=u(e,t))},work(e){for(;a;){let o=a.next();if(o.done&&(n.set(t),r.needsUpdate=!0,i.set(o.value.x0,o.value.z0,1/L,0),a=null,d.update(s,c)),performance.now()>e)return!0}return!1},stale(){o=!0},dispose(){r.dispose(),z.uFeet.value=null}};return d}var V={turf:[2.2,.05,.95,.1],litter:[2.8,.05,.95,.15],sand:[4.6,.075,1,.06],snow:[7.5,.16,.9,.12],gravel:[4.2,.17,.8,.32],crust:[5.2,.2,.95,.4],cracked:[4.4,.09,.85,.12],ice:[9,.1,1,1.1]},H=e=>N.map(t=>V[t][e].toFixed(4)).join(`, `),U=N.map(e=>(V[e][1]*(T?.5:1)*512*.35/V[e][0]).toFixed(4)).join(`, `),W=N.length,G={uGrounds:{value:K(128,128,128,128)},uGroundsBump:{value:K(128,128,255,255)}};function K(e,t,n,r){let i=new b(new Uint8Array(Array.from({length:W},()=>[e,t,n,r]).flat()),1,1,W);return i.needsUpdate=!0,i}var de=null;function et(){return de??=(T?S(new URL(`/assets/colour-BSAIkZBL.webp`,``+import.meta.url).href,new URL(`/assets/height-Dh-bVKWO.webp`,``+import.meta.url).href,W):S(new URL(`/assets/colour-Cj7JtHJT.webp`,``+import.meta.url).href,new URL(`/assets/height-BrUau_1w.webp`,``+import.meta.url).href,W)).then(({tint:e,bump:t})=>(G.uGrounds.value.dispose(),G.uGroundsBump.value.dispose(),G.uGrounds.value=e,G.uGroundsBump.value=t,!0),e=>(console.warn(`ground textures are missing, the land will look plain`,e),!1))}var q=`
uniform sampler2DArray uGrounds;
uniform sampler2DArray uGroundsBump;
const float GR_TILE[${W}] = float[]( ${H(0)} );
const float GR_STEEP[${W}] = float[]( ${U} );
const float GR_COLOUR[${W}] = float[]( ${H(2)} );
const float GR_GLOSS[${W}] = float[]( ${N.map(e=>(V[e][3]*(T?.35:1)).toFixed(4)).join(`, `)} );
${N.map((e,t)=>`#define GR_${e.toUpperCase()} ${t}`).join(`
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
`,J={uEye:{value:new ee},uReach:{value:88},uNear:{value:null},uNearAt:{value:new y(0,0,640,1/640)},uFar:{value:null},uUnder:{value:null},uUnderEnd:{value:700},uFigure:{value:Array.from({length:72},()=>new y)},uFigureN:{value:0},uFigureBox:{value:new y(1e6,1e6,1,1)},uHeat:{value:1}},Y=`
uniform vec3 uEye;
uniform float uReach;
float slide( vec3 w, float cell ) { float end = cell * uReach; return smoothstep( end * 0.70, end * 0.96, distance( w, uEye ) ); }
`,tt=`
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
`,X=`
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
`,nt=`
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
`,rt=`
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
  bool bank = min( vUp.y, side.y ) < ${C(`0.76`,`0.86`)} && dist < 320.0;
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
  float road = ( 1.0 - way.r ) * 8.0, settled = smoothstep( ${C(`0.12, 0.78`,`0.22, 0.72`)}, way.g ), grade = way.b, worn = max( ${C(`wayShare( road, n )`,`1.0 - smoothstep( 1.75, 3.15, road )`)}, settled );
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
    dirt *= 1.0 - ${C(`0.20`,`0.34`)} * rut;
    float t = surfEdge( s, soil, worn, ${C(`0.34`,`0.22`)} ), wet = 0.5 + 0.3 * rut;
    Surf under = soil;
    if ( grade > ${C(`0.36`,`0.45`)} ) {
      Surf stones = surfFlat( SURF_COBBLE, wp, grade > 0.84 ? ${C(`1.25`,`1.7`)} : 1.0 );
      vec3 st = mix( vec3( 0.178, 0.160, 0.136 ), vec3( 0.262, 0.238, 0.203 ), smoothstep( 0.6, 1.0, grade ) ) * ( 0.84 + 0.32 * wide );
      float laid = smoothstep( ${C(`0.40, 0.64`,`0.45, 0.6`)}, grade + ${C(`( n - 0.5 ) * 0.16`,`0.0`)} ) * ( 1.0 - ${C(`0.5`,`0.8`)} * smoothstep( 0.62, 0.86, n ) ), up = surfEdge( soil, stones, ${C(`0.06 + 0.86`,`0.30 + 0.62`)} * laid, ${C(`0.36`,`0.10`)} );
      dirt = mix( dirt * ${C(`mix( 1.0, 0.86, smoothstep( 0.36, 0.60, grade ) )`,`0.8`)}, st, up ); under = surfOver( soil, stones, ${C(`0.06 + 0.86`,`0.30 + 0.62`)} * laid, ${C(`0.36`,`0.10`)} ); wet = mix( wet, 0.5, up );
    }
    col = mix( col, dirt, t ); s = surfOver( s, under, worn, ${C(`0.34`,`0.22`)} ); gloss = mix( gloss, wet, t ); landGlow *= 1.0 - t;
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
`;function it(){let e=E({key:`continent-ground`,surfaced:!1,patch:e=>{Object.assign(e.uniforms,J,G,T?z:{},{uNight:P.uNight,uShimmer:P.uShimmer,uSkyLow:P.uSkyLow}),e.vertexShader=e.vertexShader.replace(`attribute vec3 aFx;`,tt).replace(/#include <beginnormal_vertex>[^\n]*\n[^\n]*/,`vec3 transformed;
${X}
vec3 objectNormal = landN;`).replace(`#include <defaultnormal_vertex>`,`vec3 transformedNormal = ( viewMatrix * vec4( landN, 0.0 ) ).xyz;`).replace(`#include <begin_vertex>`,``),e.fragmentShader=e.fragmentShader.replace(`void main() {`,`${q}
${nt}
${T?se+B:``}
void main() {`).replace(`#include <color_fragment>`,rt).replace(`#include <opaque_fragment>`,`outgoingLight = mix( outgoingLight + landGlow, uSkyLow * 0.96, mirror * 0.8 );
#include <opaque_fragment>`)}});return e.vertexColors=!1,e}var at=new Set([`gable_house`,`high_house`,`townhouse`,`fine_house`,`cottage`,`longhouse`,`inn`,`guildhall`,`store`,`armory`]),Z=new Set([`cottage`,`longhouse`]),ot=new Set([`desert`,`ash`,`ice`,`north`,`drake`,`steppe`]),st=12.4,ct={bunting:6.1,washing:5.3},lt={bunting:5.6,washing:5.3},ut={bunting:6.5,washing:8};function dt(n,r){let a=_(n);if(!a)return[];let{stage:o}=a.input,s=[],l=[],u=n.structures.filter(e=>[`lane_arch`,`stone_gate`,`palisade_gate`,`statue`,`market`,`keep`,`mage_tower`,`tolbooth`].includes(e.kind));n.structures.forEach((e,n)=>{let r=c[e.kind];if(!at.has(e.kind)||r.k!==`box`)return;let i=Math.sin(e.yaw),o=Math.cos(e.yaw),s=a.structures[n]?.plot;l.push({s:e,x:e.x+i*r.hz,z:e.z+o*r.hz,ox:i,oz:o,hx:r.hx*e.s,address:a.plots.find(e=>e.id===s)?.address??`lane`,dice:t(`${Math.round(e.x*10)} ${Math.round(e.z*10)} hung`)%1e3/1e3})});let d=(e,t,n,r,i,a,o)=>{s.push({kind:`flower_bed`,look:`home_trim`,seed:O(`home_trim`,e,t),x:n,z:r,y:i,yaw:a,s:o})};if(o>=5){let t=[];for(let n of[...l].sort((e,t)=>e.dice-t.dice)){let r=n.address===`market`||n.address===`main`,i=r?`bunting`:`washing`;if(Z.has(n.s.kind)||n.dice>(r?.62:o>=6?.5:.3))continue;let a=null,s=1/0;for(let e of l){if(e===n||Z.has(e.s.kind)||n.ox*e.ox+n.oz*e.oz>-.6)continue;let t=e.x-n.x,i=e.z-n.z,o=t*n.ox+i*n.oz,c=Math.abs(t*n.oz-i*n.ox);if(o<3.4||o>13||c>9)continue;let l=r?Math.abs(c-5.5)+Math.abs(o-6)*.3:c*2+o*.4;l<s&&(s=l,a=e)}if(!a)continue;let c=(n.x+a.x)/2,f=(n.z+a.z)/2,p=Math.hypot(a.x-n.x,a.z-n.z)/st;if(p>1.25||t.some(e=>Math.hypot(e.x-c,e.z-f)<ut[i])||u.some(e=>Math.hypot(e.x-c,e.z-f)<5.5)||l.some(e=>e!==n&&e!==a&&Math.hypot(e.s.x-c,e.s.z-f)<4))continue;t.push({x:c,z:f});let m=Math.max(e(c,f),(e(n.x,n.z)+e(a.x,a.z))/2);d(i,Math.floor(n.dice*100),c,f,m+lt[i]-ct[i]*p,Math.atan2(-(a.z-n.z),a.x-n.x),p)}}for(let t of l){if(i(t.s)||t.s.kind===`guildhall`)continue;let n=t.s.seed%2?1:-1,a=(e,n)=>[t.x+e*t.oz+n*t.ox,t.z-e*t.ox+n*t.oz],o=t.dice*7.3%1,s=t.dice*13.7%1;if(o<.26&&!ot.has(r)){let[r,i]=a(-n*(t.hx-.5),.04);d(`ivy`,Math.floor(o*50),r,i,e(r,i)-.05,t.s.yaw,Z.has(t.s.kind)?.62:.86)}if(s<(t.address===`lane`?.2:.42)&&t.s.kind===`gable_house`&&t.s.seed%8!=5){let[r,i]=a(n*.42,.42);d(`planter`,Math.floor(s*90),r,i,e(r,i)+v(r,i),t.s.yaw,.88)}}return s}var en=[],tn={hollowdown:`mark_sheep`,sallowfen:`mark_door`,elderwood:`mark_stump`,skerrow:`mark_gannet`,dawnreach:`mark_bell`,highmarch:`mark_step`,amberveldt:`mark_horse`,jadewater:`mark_carp`,sunscar:`mark_scales`,frostmere:`mark_hearth`,gloamwood:`mark_candle`,palewaste:`mark_ladle`,cinderlands:`mark_jug`,stormcrown:`mark_anvil`,wyrmspine:`mark_whelp`,riven:`mark_half`};function nn(t,n){let r=c[t.kind];if(r.k!==`box`)return[Q(t,n)];let i=Math.cos(t.yaw),a=Math.sin(t.yaw),o=r.hx*t.s,s=(e,n)=>[t.x+e*i+n*a,t.z-e*a+n*i],l=-1/0,u=1/0;for(let t of[-1,0,1])for(let n of[-1,0,1]){let i=e(...s(t*o,n*r.hz));l=Math.max(l,i),u=Math.min(u,i)}let d=s(0,r.hz+.7),f=e(...d)+v(...d),p=re(t.kind),m=A(t.kind,n);l=Math.max(l+.02,f+.06);let h=[{...t,y:l,style:n,...m!==t.kind&&m in k?{look:m}:{}}];if(p>=0&&l-u>.2&&h.push({...t,look:A(`footing`,n),seed:p,y:l-.02}),l-f>.24){let e=rn[t.kind],[i,a]=s((e?.[t.seed%e.length]??0)*t.s,r.hz+.05);h.push({...t,x:i,z:a,s:1,look:A(`steps`,n),y:l})}return h}var rn={cottage:[-1.3,1.4,-1.3],townhouse:[-.95,1.1,-.95],fine_house:[-.95,1.05,-.95],gable_house:[-1.45,1.45],high_house:[-1.45,1.45]};function Q(e,t){let n=i(e),r=n?ie[e.kind]?.[0]:void 0,a=A(r??e.kind,t),o=a in k?a:r;if(n&&o)return{...e,look:o,home:n,style:t};let s=o&&o!==e.kind?{...e,look:o}:e;return e.kind===`field`?{...s,look:`grain`}:s}function*$(e,t){let n=Math.cos(e.yaw),r=Math.sin(e.yaw);for(let[i,a,o,s]of t.floor){let t=a-i,c=s-o,l=Math.max(t,c),u=Math.min(t,c),d=Math.max(1,Math.round(l/u));for(let f=0;f<d;f++){let p=((f+.5)/d-.5)*l,m=((i+a)/2+(t>=c?p:0))*e.s,h=(o+s)/2+(t>=c?0:p);yield{x:e.x+m*n+h*r,z:e.z-m*r+h*n,r:Math.hypot(u,l/d)/2+2.6,grade:.34}}}}function*an(e){let t=_(e),r=t.input.stage;for(let e of t.streets){let t=e.line;for(let n=0;n<=t.length;n+=2){let i=t.on(n);yield{x:i.x,z:i.z,r:a(e,n)+(r>=5?.5:.25),grade:g(e.kind,r)===`stones`?.7:.34}}}if(t.market&&!t.market.green){let{rim:e,x:r,z:i,hx:a}=t.market;for(let t=-a-6;t<=a+6;t+=2.6)for(let o=-a;o<=a;o+=2.6){let a={x:r+t,z:i+o};n(e,a)<-.4&&(yield{...a,r:2.2,grade:.7})}}for(let e of t.strips)if(e.crop!==`hay`)for(let t=1;t<e.points.length;t++){let n=e.points[t-1],r=e.points[t],i=Math.hypot(r.x-n.x,r.z-n.z);yield{x:(n.x+r.x)/2,z:(n.z+r.z)/2,r:i/2+e.half,box:{hx:e.half-.25,hz:i/2+.1,yaw:Math.atan2(r.x-n.x,r.z-n.z)},grade:.34,sharp:!0}}for(let e of t.patches)e.of!==`lawn`&&(yield{x:e.x,z:e.z,r:Math.hypot(e.hx,e.hz),box:{hx:e.hx-.3,hz:e.hz-.3,yaw:e.yaw},grade:.34,sharp:!0});for(let e of t.small)(e.kind===`veg_bed`||e.kind===`cold_frame`)&&(yield{x:e.x,z:e.z,r:2,box:{hx:1.7*e.s,hz:.6,yaw:e.yaw},grade:.3,sharp:!0});for(let e of t.paths)for(let t=1;t<e.points.length;t++){let n=e.points[t-1],r=e.points[t],i=Math.hypot(r.x-n.x,r.z-n.z);yield{x:(n.x+r.x)/2,z:(n.z+r.z)/2,r:i/2+e.half,box:{hx:e.half,hz:i/2,yaw:Math.atan2(r.x-n.x,r.z-n.z)},grade:.34,sharp:!0}}for(let t of e.structures){let e=i(t);e&&(yield*$(t,e.room))}}function*on(e){for(let t of e.places.values()){if(!t.hub||t.hub.town)continue;let e=t.hub.r>48;if(yield{...t.hub.square,r:e?12:8,grade:e?.7:.34},e)for(let e of t.hub.structures)(e.kind===`statue`||e.kind===`fountain`)&&(yield{x:e.x,z:e.z,r:e.kind===`fountain`?5.6:4.2,grade:1});for(let n of t.hub.lanes)yield{...n,grade:e?.7:.34};for(let e of t.hub.structures){let t=i(e);t&&(yield*$(e,t.room))}for(let n of t.hub.doors.values())yield{x:n.x,z:n.z,r:3.4,grade:e?.5:.34}}for(let t of e.worn)yield{...t,grade:.34};if(e.hearts.length>0){let t=new Set([...e.places.values()].flatMap(e=>e.hub?.structures??[]));for(let n of e.structures){let e=i(n);e&&!t.has(n)&&(yield*$(n,e.room))}}}var sn=new Set([`cottage`,`townhouse`,`fine_house`,`longhouse`,`lodge`,`barn`,`inn`,`store`,`smithy`,`armory`,`chapel`,`guildhall`,`storehouse`,`warehouse`,`stables`,`watch_house`,`harbour_house`,`gable_house`,`high_house`,`byre`,`tithe_barn`]),cn=new Set([`veg_bed`,`flower_border`,`bean_row`,`fruit_wall`,`wash_line`,`wattle`,`corn`,`herb_patch`]),ln=t=>{let n=Math.cos(t.yaw),r=Math.sin(t.yaw),i=(i,a)=>e(t.x+i*n+a*r,t.z-i*r+a*n);return{y:e(t.x,t.z),lean:(i(1.4,0)-i(-1.4,0))/2.8,tilt:(i(0,.6)-i(0,-.6))/1.2}},un=2.1,dn={garden:2.5,gravestone:1.6,alley_arch:1.9,yard_gate:2,bench:1.4,tavern_table:2,tree_ring:3.4,statue:4.2,cart:1.8,crates:1.4,barrels:1.4,log_pile:1.6,campfire:2.6,haystack:1.8,net_rack:1.8,fish_rack:1.8,pelt_rack:1.7,horse_line:2.6,training_dummy:1.5,archery_butt:1.6,weapon_rack:1.7,awning:2.6,rune_stone:1.5,ore_cart:1.9,candle_cluster:1.5,hedge_arch:3,topiary:1.9,barge:3.4,mill_wheel:3,grand_stand:4.4,rosette_post:1.6,basket_heap:2.6,osier_rack:2.4,horn_arch:3.2,straw_ewe:1.7,ogre_table:5,aunt_stone:3,triple_tree:5,wheel_post:2.2,penny_hand:4,hay_cover:4.2,harvest_wagon:3.4,tread_crane:4,tor_stack:9,skull_gate:3,grave_light:1.3,stone_shepherd:2.4};function er(){let t=new Map,n=new Map,a=[],c=new Set,g=new Set,_=[],y=new Map;for(let{id:e}of m){let n=l(e);if(n){for(let r of n.structures){let n=h(f(r.x),f(r.z)),i=t.get(n),a={s:r,region:e};i?i.push(a):t.set(n,[a])}for(let e of n.places.values())for(let t of e.hub?.structures??[])t.kind===`statue`&&c.add(t);for(let e of n.places.values())if(e.hub?.town){_.push(e.hub);for(let t of e.hub.structures)g.add(t)}a.push(...on(n),...p(n));for(let r of n.spans.flatMap(u)){let n=h(f(r.x),f(r.z)),i=t.get(n),a={s:r,region:e};i?i.push(a):t.set(n,[a])}}}let[b]=d();if(b){let{box:e,strokes:t}=b,n=0;for(let e of t)for(let t=1;t<e.length&&n<72;t++)J.uFigure.value[n++].set(e[t-1].x,e[t-1].z,e[t].x,e[t].z);J.uFigureN.value=n,J.uFigureBox.value.set(e.x,e.z,e.hx,e.hz)}let x=(n,l)=>{let u=t.get(h(n,l))??[],d=o(n,l);if(u.length+d.length===0)return en;for(let e of d){let t=dn[e.kind];if(t&&!s(e.x,e.z)){w.trodden++;for(let n of e.kind===`garden`?[-1.4,1.4]:[0])a.push({x:e.x+Math.cos(e.yaw)*n,z:e.z-Math.sin(e.yaw)*n,r:t,grade:e.kind===`statue`?1:.34})}}for(let e=_.length-1;e>=0;e--){let t=_[e];if(!(Math.hypot(t.square.x-(n+.5)*64,t.square.z-(l+.5)*64)>(t.far??t.r)+64)){a.push(...an(t)),w.trodden++,_.splice(e,1);for(let e of dt(t,D(r(t.square.x,t.square.z)??`hollowdown`))){let t=h(f(e.x),f(e.z)),n=y.get(t);n?n.push(e):y.set(t,[e])}}}let p=u[0]?.region??r((n+.5)*64,(l+.5)*64)??`hollowdown`;return[...y.get(h(n,l))??[],...[...u,...d.map(e=>({s:e,region:p}))].flatMap(({s:t,region:n})=>{let r=c.has(t)||t.kind===`statue`&&d.includes(t)?tn[n]:void 0;if(r)return[{...t,look:r,lift:v(t.x,t.z)}];let a=ae(t.kind,t.seed),o=v(t.x,t.z),s=D(n);if(t.kind===`pond`)return[{...t,look:`town_bits`,seed:a,y:Math.max(e(t.x,t.z),...[0,1,2,3,4,5,6,7].map(n=>e(t.x+Math.sin(n*.785)*3.6*t.s,t.z+Math.cos(n*.785)*3.2*t.s)-.06))}];if(a>=0)return[{...t,look:`town_bits`,seed:a,...o?{lift:o}:{},...cn.has(t.kind)?ln(t):{}}];if(g.has(t)&&!i(t)&&sn.has(t.kind))return nn(t,s);let l=function(e,t){let n=Q(e,t);return e.kind===`hedge`&&e.s>=un?[n,{...n,seed:e.seed+1,lift:.92}]:[n]}(t,s);return o>0?l.map(e=>e.home||e.y!==void 0?e:{...e,lift:o}):l})]};return w.add({id:`realm`,structures:(e,t)=>{let r=h(e,t),i=n.get(r);return i||n.set(r,i=x(e,t)),i},yards:()=>a}),()=>{w.remove(`realm`),J.uFigureN.value=0}}export{J as a,et as c,z as d,it as i,B as l,$ as n,q as o,Y as r,G as s,er as t,ue as u};