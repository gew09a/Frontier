import{lo as e}from"./icons-BfW4maNQ.js";import{At as t,Bi as n,Br as r,C as i,Ca as a,Di as o,E as s,Ei as c,Fi as l,Gi as u,H as d,Ii as f,M as p,Qi as m,Rr as h,U as g,W as _,X as v,Zi as y,ai as b,b as x,bi as S,ca as C,gn as w,hn as T,j as E,ki as D,kt as ee,ni as O,nr as k,pi as A,ri as j,rr as te,tr as M,vn as N,w as ne,wa as P,zr as F}from"./index-CVKvkmjz.js";import{t as re}from"./feet-DTCwJSE1.js";import{r as I}from"./structures-OQ7f_YPZ.js";import{t as L}from"./quickBatch-zAkuH0W6.js";var R=new Map,z=new Map;function*ie(e,t){let[n,i]=e.split(`:`),a=I[n],o=Number(i)+3,s=a.build(Number(i),0,!0);yield;let c=yield*T(s,n,t,o,0),l=a.build(Number(i),1);yield;let u=yield*T(l,n,t,o,1),d=[];for(let e of[c.prop,u.prop]){let t=r(e,160);for(let e=t();;e=t())if(yield,e){d.push(e);break}}return{near:d[0],far:d[1],plume:c.plume}}var ae=2,B=new Map;function oe(e,t,n){let r=`${e}:${t}`,i=z.get(r);if(i)return i;let a=B.get(r);a||(a=ie(e,t),B.set(r,a));for(let e=a.next(),t=performance.now()+ae;;e=a.next()){if(e.done)return B.delete(r),z.set(r,e.value),e.value;if(!n&&performance.now()>t)return null}}var se=2.65;function*V(e){let t=new Map;for(let[n,r]of e.entries()){let i=I[r];for(let a=0;a<i.variants;a++){let o=`${r}:${a}`,s=R.get(o);if(!s){let t=F(i.build(a,0));yield(n+(a+.5)/i.variants)/e.length,s={near:t,far:F(i.build(a,1)),plume:i.plume?.(a)??null},R.set(o,s),yield(n+(a+1)/i.variants)/e.length}t.set(o,s)}}return t}var H=new y,U=new P,W=new C,G=new P,ce=new l(0,0,0,`YXZ`),le=(e,t,n=0)=>v(K(e,t,n));function*K(e,t,n=0){let r=yield*V(t),i=0,a=0;for(let e of r.values())for(let t of[e.near,e.far])i+=t.getAttribute(`position`).count,a+=t.index.count;let o=new L(e,Math.ceil(i*(1+n)),Math.ceil(a*(1+n)),te());o.name=`world`,o.customDepthMaterial=k(),o.castShadow=o.receiveShadow=!0;let s=new Map;for(let[e,t]of r)s.set(e,{near:o.addGeometry(t.near),far:o.addGeometry(t.far),plume:t.plume}),s.size%12==0&&(yield s.size/r.size);let c=(e,t)=>t?`${e}:${t}`:e,l=(e,t,n)=>{if(s.has(c(e,t)))return;let r=oe(e,t,n);if(!r)return;let i=r.near.getAttribute(`position`).count+r.far.getAttribute(`position`).count,a=r.near.index.count+r.far.index.count,l=o.unusedVertexCount>=i&&o.unusedIndexCount>=a;s.set(c(e,t),l?{near:o.addGeometry(r.near),far:o.addGeometry(r.far),plume:r.plume}:s.get(c(e,t-1))??s.get(e))},u=new Set,d=0,f=0,p=e=>{let t=w(e.x-d,e.z-f),n=e.shown===1?5:0,r=t>e.hide?0:t<e.lod+n?1:2;r!==e.shown&&(r===0!=(e.shown===0)&&o.setVisibleAt(e.id,r!==0),r&&o.setGeometryIdAt(e.id,r===1?e.near:e.far),e.shown=r)},m=(e,t,n,r,i)=>{e.id<0||(H.compose(U.set(e.x,e.y-r,e.z),W.setFromEuler(ce.set(i,e.yaw,i*.6)),G.set(e.sx*n,Math.max(.001,e.sy*t),e.sz*n)),(e.lx||e.lz)&&(H.elements[4]+=e.lx*e.sy,H.elements[6]+=e.lz*e.sy),o.setMatrixAt(e.id,H,e))};return{mesh:o,items:u,pose:m,prepare:(e,t)=>l(e,t,!1),has:(e,t)=>s.has(c(e,t)),wound(e,t){if(e.id<0)return;l(e.key,t,!0);let n=s.get(c(e.key,t));e.near=n.near,e.far=n.far,e.plume=n.plume,e.harm=t,e.shown&&o.setGeometryIdAt(e.id,e.shown===1?e.near:e.far)},add(e,t,n,r,i,a,c,l,d,f,h,g,_){let v=`${e}:${t}`,y=s.get(v),b={id:o.addInstance(y.far),near:y.near,far:y.far,x:n,y:r,z:i,yaw:a,sx:c,sy:l,sz:d,gx:g?.gx??0,gz:g?.gz??0,lx:_?.[0]??0,lz:_?.[1]??0,lod:f,hide:h,shown:2,plume:y.plume,key:v,harm:0,quiet:!1};return u.add(b),m(b,1,1,0,0),p(b),b},lean(e,t,n){e.right=t,e.front=n;let r=Math.cos(e.yaw),i=Math.sin(e.yaw);e.gx=t*r+n*i,e.gz=n*r-t*i,m(e,1,1,0,0)},remove(e){e.id<0||(o.deleteInstance(e.id),u.delete(e),e.id=-1)},refresh(e,t){d=e,f=t;for(let e of u)p(e)},stats:()=>[...r].map(([e,t])=>[e,t.near.index.count/3,t.far.index.count/3]),dispose(){o.dispose(),u.clear()}}}var q={value:new a},ue=(e,t)=>`
uniform sampler2D uHeight, uGroundColor, uMask;
uniform vec4 uRect;
uniform vec2 uFocus;
${e.grass?`uniform vec4 uGrass;`:``}
uniform vec2 uBlades;
const float TILE = ${e.tile.toFixed(1)};
float hgt( vec2 p ) {
  // Exactly Heightfield.height(): same grid, same diagonal.
  vec2 g = clamp( ( p - uRect.xy ) / 2.5, vec2( 0.0 ), vec2( textureSize( uHeight, 0 ) ) - 1.0001 ), c = floor( g ), f = g - c;
  ivec2 i = ivec2( c );
  float a = texelFetch( uHeight, i, 0 ).r, b = texelFetch( uHeight, i + ivec2( 1, 0 ), 0 ).r, d = texelFetch( uHeight, i + ivec2( 0, 1 ), 0 ).r, e = texelFetch( uHeight, i + ivec2( 1, 1 ), 0 ).r;
  return f.x >= f.y ? a + ( b - a ) * f.x + ( e - b ) * f.y : a + ( e - d ) * f.x + ( d - a ) * f.y;
}
float h1( vec2 p ) { return fract( sin( dot( p, vec2( 41.3, 289.1 ) ) ) * 43758.5453 ); }
float n1( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( h1( i ), h1( i + vec2( 1, 0 ) ), f.x ), mix( h1( i + vec2( 0, 1 ) ), h1( i + vec2( 1, 1 ) ), f.x ), f.y ); }
${t}
vec3 vSpot;
vec3 vPos;
`,de=e=>`
{
  vec2 b = instanceMatrix[3].xz;
  b += floor( ( uFocus - b ) / TILE + 0.5 ) * TILE;
  vec2 uv = ( b - uRect.xy ) / uRect.zw;
  vec4 m = texture2D( uMask, uv ), gc = texture2D( uGroundColor, uv );
  float r = h1( floor( b * 3.0 ) + 0.5 ), alive;
  ${e.live}
  ${e.anywhere?``:`alive *= step( m.g, 0.4 ) * step( ( 1.0 - m.r ) * 8.0, 60.0 ) * step( 2.7 + r * 0.8, ( 1.0 - m.r ) * 8.0 );`}
  alive *= step( 0.0, uv.x ) * step( uv.x, 1.0 ) * step( 0.0, uv.y ) * step( uv.y, 1.0 );
  ${e.grass?`alive *= step( h1( b * 1.7 + 11.0 ) * 1.25, uGrass.y );`:``}
  // Shrink toward the edge of the tile, so nothing pops in.
  float edge = 1.0 - smoothstep( 0.36 * uBlades.y, 0.49 * uBlades.y, length( b - uFocus ) / TILE );
  vSpot = vec3( b, alive * edge );
  vPos = vec3( b.x, hgt( b ), b.y );
  ${e.tint}
  ${e.grass?`{
    // Pale at the tips where the wind goes over it.
    float up = smoothstep( 0.05, 0.34, position.y ), gust = smoothstep( 0.35, 1.0, sin( dot( b, vec2( 0.21, 0.09 ) ) - uTime * 1.1 + n1( b * 0.09 ) * 5.0 ) ) * smoothstep( 1.0, 2.0, uGrass.z );
    vColor.rgb = mix( vColor.rgb, vColor.rgb * vec3( 1.55, 1.38, 1.02 ) + vec3( 0.03, 0.03, 0.012 ), up * ( uGrass.w * 0.6 + gust * 0.55 ) );
  }`:``}
}
`,et=`float ashOf( vec2 p ) { float w = sin( p.x * 0.045 + 0.9 ) * 14.0 + sin( p.x * 0.013 - p.y * 0.02 ) * 12.0; return 1.0 - smoothstep( -95.0, 5.0, p.y + w ); }`,tt=[{name:`grass`,prop:g(3,.46,4),count:3500,tile:62,scale:[.75,1.6],live:`float ash = ashOf( b ); alive = step( r, gc.a * ( 1.0 - smoothstep( 0.25, 0.4, m.b ) ) );`,tint:`vColor.rgb = color.rgb * mix( gc.rgb * 1.32, vec3( 0.62, 0.55, 0.16 ), 0.18 * ( 1.0 - ash ) ) * ( 0.92 + 0.3 * h1( b ) );`},{name:`flower`,prop:d(9,`#ffffff`),count:280,tile:62,scale:[.85,1.35],live:`float ash = ashOf( b ); alive = step( 0.56, n1( b * 0.13 + 50.0 ) ) * step( ash, 0.12 ) * step( m.b, 0.1 );`,tint:`float q = n1( b * 0.05 ); vec3 pet = q < 0.4 ? vec3( 1.0, 0.87, 0.62 ) : q < 0.62 ? vec3( 0.87, 0.32, 0.17 ) : vec3( 0.34, 0.69, 0.62 ); vColor.rgb = color.g > 0.8 ? color.rgb * pet : color.rgb;`},{name:`pebble`,prop:_(5),count:190,tile:62,scale:[.6,2.2],live:`float ash = ashOf( b ); alive = step( r, 0.75 );`,tint:`vColor.rgb = color.rgb * mix( vec3( 0.95, 0.92, 0.88 ), gc.rgb * 1.5, 0.45 + 0.35 * ash ) * ( 0.75 + 0.4 * h1( b ) );`},{name:`cinderweed`,prop:function(){let t=e(6),n=[0,1,2,3].map(e=>({a:e*1.7+t(),h:.34+t()*.3,o:.05+t()*.08})),r=(e,t)=>Math.max(0,t)*.22;return n.flatMap(({a:e,h:t,o:n},i)=>{let a=Math.sin(e),o=Math.cos(e),s=[a*n*3,t,o*n*3],c=[h(A([[a*n,-.04,o*n],[a*n*1.6,t*.6,o*n*1.6],s],[.02,.013,.007],3),{c:S.coal,sway:r,v:.1})];return i%2==0&&c.push(h(A([[s[0],s[1]-.02,s[2]],[s[0]*1.15,s[1]+.07,s[2]*1.15]],[.026,.003],4),{c:S.ember,glow:.8,sway:r,v:0})),c})}(),count:420,tile:62,scale:[.7,1.7],live:`float ash = ashOf( b ); alive = step( r, ( smoothstep( 0.45, 0.85, ash ) + smoothstep( 0.3, 0.6, m.b ) ) * smoothstep( 0.35, 0.65, n1( b * 0.11 ) ) );`,tint:``}],nt=e=>J(e.uniforms,tt,et);function J(r,i,a){let o=new n,s=[];o.name=`foliage`;let c=e(31337),l=new y,d=new C,f=new P(0,1,0),p=new P,m=new P;for(let e of i){let n=M({key:`cover-${e.name}`,leafy:!0,patch:n=>{Object.assign(n.uniforms,r,{uFocus:q},t,O?{uGrass:b.uGrass}:{}),n.vertexShader=n.vertexShader.replace(`void main() {`,`${ue(e,a)}
void main() {`).replace(`#include <color_vertex>`,`#include <color_vertex>
${de(e)}`).replace(`#include <project_vertex>`,`vec3 wpos = mat3( instanceMatrix ) * transformed * vSpot.z${e.grass?` * vec3( uBlades.x, uGrass.x, uBlades.x )`:``} + vPos;
vec4 mvPosition = viewMatrix * vec4( wpos, 1.0 );
gl_Position = projectionMatrix * mvPosition;`).replace(`#include <worldpos_vertex>`,`vec4 worldPosition = vec4( wpos, 1.0 );`).replace(`vec3 wp = ( modelMatrix * instanceMatrix * vec4( transformed, 1.0 ) ).xyz;`,`vec3 wp = vPos + transformed;`),e.thin&&(n.fragmentShader=n.fragmentShader.replace(`#include <normal_fragment_begin>`,`float faceDirection = 1.0; vec3 normal = normalize( vNormal ); vec3 nonPerturbedNormal = normal;`))}});e.thin&&(n.side=2);let i=new u(F(e.prop),n,e.count);for(let t=0;t<e.count;t++){let n=e.scale[0]+(e.scale[1]-e.scale[0])*c()**1.5;i.setMatrixAt(t,l.compose(p.set((c()-.5)*e.tile,0,(c()-.5)*e.tile),d.setFromAxisAngle(f,c()*6.283),m.setScalar(n)))}i.frustumCulled=!1,i.receiveShadow=!0,i.name=e.name,o.add(i),s.push({mesh:i,mat:n,n:e.count,k:1,thin:e.thin===!0})}return{object:o,update(e,t,n){q.value.set(e,t);for(let e of s)e.mesh.count=Math.round(e.n*n*e.k*(e.thin?ee():1)),e.mesh.visible=e.mesh.count>0},share(e,t){s[e].k=t},dispose(){for(let e of s)e.mesh.geometry.dispose(),e.mesh.dispose(),e.mat.dispose()}}}var Y=`
float wayShare( float road, float n ) { return 1.0 - smoothstep( 1.30, 3.70, road + ( n - 0.5 ) * 1.5 ); }
`,rt=`
varying vec3 vWorld;
varying vec3 vUp;
varying float vAsh;
varying vec3 vGround;
uniform sampler2D uMask;
uniform vec4 uRect;
vec4 maskAt( vec2 p ) { return texture2D( uMask, ( p - uRect.xy ) / uRect.zw ); }
`,it=`
  {
    vec3 foot = feetAt( wp + ( vec2( n, drift.g ) - 0.5 ) * 0.5 ); float off = max( foot.x, 0.0 );
    if ( off < 3.4 ) {
      float tree = smoothstep( 0.55, 0.95, foot.y ), heap = ( 1.0 - smoothstep( 0.0, mix( 0.75, 1.9, tree ), off + ( soil.h - 0.5 ) * 0.5 ) ) * ( 1.0 - 0.8 * foot.z ), k = surfEdge( s, soil, heap * 0.82, 0.30 );
      vec3 heaped = mix( mix( vec3( 0.200, 0.162, 0.112 ), col * 0.8, 0.45 ), mix( vec3( 0.185, 0.128, 0.066 ), col * 0.75, 0.40 + 0.3 * n ), tree );
      // On paving only the joints fill up, and green.
      heaped = mix( heaped, mix( vec3( 0.120, 0.135, 0.058 ), col * 0.8, 0.45 ), smoothstep( 0.5, 0.65, grade ) * smoothstep( 0.4, 0.9, worn ) );
      col = mix( col, heaped, k ); s = surfOver( s, soil, heap * 0.82, 0.30 ); gloss *= 1.0 - 0.6 * k;
      col *= 1.0 - 0.40 * exp( - off * 4.2 ) - 0.20 * exp( - off * 1.1 );
    }
  }
`,at=`
#include <color_fragment>
{
  vec2 wp = vWorld.xz;
  float dist = vViewPosition.z;
  // The same pictures many times larger: slow drifts of tone, so that no meadow is a carpet.
  vec4 drift = texture( uSurfTint, vec3( wp / 29.0, float( SURF_EARTH ) ) );
  float n = drift.a, wide = texture( uSurfTint, vec3( wp.yx / 87.0 + 0.37, float( SURF_STONE ) ) ).a;
  // Every border wanders a little: nobody ever laid one with a ruler.
  vec4 m = maskAt( wp + ( vec2( n, drift.g ) - 0.5 ) * 2.2 );
  // Seen from above a picture of grass is right for a meadow. Down a bank it would run like paint, so there it is laid on from the side.
  // From which side: that is for the triangle to say. The rounded normal of a cliff two cells wide looks somewhere else, and the picture would be drawn out into hair.
  vec3 side = normalize( cross( dFdx( vWorld ), dFdy( vWorld ) ) ); side = side.y < 0.0 ? -side : side;
  bool bank = min( vUp.y, side.y ) < ${j(`0.76`,`0.86`)};
  Surf turf, soil, s;
  if ( bank ) { turf = surfRound( SURF_TURF, vWorld, side, 1.0 ); soil = surfRound( SURF_EARTH, vWorld, side, 1.2 ); }
  else { turf = surfFlat( SURF_TURF, wp, 1.0 ); soil = surfFlat( SURF_EARTH, wp, 1.2 ); }
  vec3 col = diffuseColor.rgb * ( 0.72 + 0.56 * wide ), mud = mix( vec3( 0.108, 0.082, 0.060 ), col * 0.62, 0.45 ) ; mud = mix( mud, col * vec3( 0.86, 0.80, 0.74 ), KIND );
  float gloss = 0.08, bare = smoothstep( 0.86, 1.22, n + wide * 0.75 );
  bare = surfEdge( turf, soil, bare, 0.16 ); s = surfOver( turf, soil, smoothstep( 0.86, 1.22, n + wide * 0.75 ), 0.16 );
  col = mix( col, mud, bare ); gloss = mix( gloss, 0.45, bare );

  // Corruption: violet-black crust with dull red veins. It never glows: glowing ground means danger.
  float rot = smoothstep( 0.24, 0.50, m.b + ( soil.h - 0.5 ) * 0.34 );
  if ( rot > 0.0 ) {
    vec3 crust = mix( vec3( 0.076, 0.070, 0.080 ), vec3( 0.118, 0.108, 0.120 ), soil.h );
    // Veins open only in patches, along the cracks of the soil.
    float vein = 0.7 * smoothstep( 0.24, 0.10, soil.h ) * smoothstep( 0.52, 0.72, sin( wp.x * 0.21 + 1.3 ) * sin( wp.y * 0.17 ) * 0.5 + 0.5 );
    col = mix( col, mix( crust, vec3( 0.170, 0.026, 0.032 ), vein ), rot * 0.94 );
    s = surfOver( s, soil, rot, 0.2 ); gloss = mix( gloss, 0.5, rot );
  }
  // SOIL

  float road = ( 1.0 - m.r ) * 8.0, way = ${j(`wayShare( road, n )`,`1.0 - smoothstep( 1.75, 3.15, road )`)}, settled = smoothstep( ${j(`0.12, 0.78`,`0.22, 0.72`)}, m.g ), grade = m.a;
  ${O?`{
    float tired = ( smoothstep( 4.6, 2.2, road + ( n - 0.5 ) * 2.0 ) + smoothstep( 0.02, 0.45, m.g ) ) * 0.5;
    col = mix( col, mix( col * vec3( 1.14, 1.04, 0.84 ), mud * 1.5, 0.30 * soil.h ), tired * 0.62 );
  }`:``}
  float worn = max( way, settled );
  if ( worn > 0.0 ) {
    float evil = smoothstep( 0.45, 0.6, m.b );
    vec3 dirt = mix( vec3( 0.135, 0.096, 0.066 ), vec3( 0.228, 0.168, 0.118 ), clamp( n * 0.8 + wide * 0.4 - 0.1, 0.0, 1.0 ) );
    dirt = mix( dirt, vec3( 0.110, 0.088, 0.086 ), smoothstep( 0.35, 0.8, vAsh ) * 0.8 );
    // DIRT
    dirt = mix( dirt, vec3( 0.070, 0.050, 0.068 ), evil * 0.85 );
    // Wheels have been here: two ruts, darker and always wet.
    float rut = ( 1.0 - smoothstep( ${j(`0.04, 0.50`,`0.10, 0.42`)}, abs( road - 0.92 - ( n - 0.5 ) * 0.5 ) ) ) * ( 1.0 - settled ) * ( 1.0 - smoothstep( 18.0, 50.0, dist ) );
    dirt *= 1.0 - ${j(`0.20`,`0.34`)} * rut;
    float t = surfEdge( s, soil, worn, ${j(`0.34`,`0.22`)} );
    Surf under = soil;
    float wet = 0.62 + 0.3 * rut;
    if ( grade > ${j(`0.36`,`0.5`)} ) {
      // Paving is the same stones, larger and better kept; soil swallows them where nobody sweeps.
      Surf stones = surfFlat( SURF_COBBLE, wp, grade > 0.84 ? ${j(`1.25`,`1.7`)} : 1.0 );
      vec3 st = mix( vec3( 0.178, 0.160, 0.136 ), vec3( 0.262, 0.238, 0.203 ), smoothstep( 0.6, 1.0, grade ) ) * ( 0.84 + 0.32 * wide );
      st = mix( st, st * vec3( 0.66, 0.62, 0.74 ), evil );
      float laid = smoothstep( ${j(`0.42, 0.66`,`0.5, 0.62`)}, grade + ${j(`( n - 0.5 ) * 0.16`,`0.0`)} ) * ( 1.0 - ${j(`0.5`,`0.8`)} * smoothstep( 0.62, 0.86, n ) ), up = surfEdge( soil, stones, ${j(`0.06 + 0.86`,`0.30 + 0.62`)} * laid, ${j(`0.36`,`0.10`)} );
      dirt = mix( dirt * ${j(`mix( 1.0, 0.86, smoothstep( 0.36, 0.60, grade ) )`,`0.8`)}, st, up ); under = surfOver( soil, stones, ${j(`0.06 + 0.86`,`0.30 + 0.62`)} * laid, ${j(`0.36`,`0.10`)} ); wet = mix( wet, 0.5, up );
    }
    col = mix( col, dirt, t ); s = surfOver( s, under, worn, ${j(`0.34`,`0.22`)} ); gloss = mix( gloss, wet, t );
    // Rain stands where the ground is low.
    float low = ( 0.5 - under.h ) * mix( 0.16, 0.6, smoothstep( 0.5, 0.62, grade ) );
    float pool = smoothstep( 0.625, 0.685, 1.0 - n + low + rut * 0.10 - ( 1.0 - vUp.y ) * 6.0 ) * smoothstep( 0.6, 1.0, worn ) * ( 1.0 - evil ) * WETNESS;
    if ( pool > 0.0 ) {
      vec3 eye = normalize( vViewPosition );
      float graze = pow( 1.0 - clamp( dot( eye, normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz ) ), 0.0, 1.0 ), 2.2 );
      col = mix( col, mix( col * 0.34, vec3( 0.200, 0.225, 0.240 ), graze ), pool );
      s.tint = mix( s.tint, vec3( 1.0 ), pool ); s.open = mix( s.open, 1.0, pool ); s.slope *= 1.0 - pool; gloss = mix( gloss, 1.0, pool );
    }
  }
  // Rock wherever it is too steep for anything to hold on.
  float steep = smoothstep( 0.80, 0.66, vUp.y + ( n - 0.5 ) * 0.12 );
  if ( steep > 0.0 ) {
    Surf crag = surfRound( SURF_STONE, vWorld * CRAG_AS, side, CRAG_TILE );
    float k = surfEdge( s, crag, steep, 0.2 );
    vec3 rock = vec3( 0.150, 0.138, 0.120 );
    float dye = 0.35;
    // CRAG
    col = mix( col, mix( rock, col, dye ), k ); s = surfOver( s, crag, steep, 0.2 ); gloss = mix( gloss, 0.4, k );
  }
  // FEET
  // Lamps, candles and fires: vGround.z says how near the closest one is.
  col += col * vec3( 2.6, 1.15, 0.24 ) * vGround.z * vGround.z * LAMPS;
  // LAMPWARM
  // Pictures blur into their average far away; the bumps would only shimmer.
  float near_ = 1.0 - smoothstep( 40.0, 110.0, dist );
  diffuseColor.rgb = col * mix( vec3( 1.0 ), s.tint * s.open, ( 0.45 + 0.55 * near_ ) * BITE );
  sPos = vWorld; sSlope = s.slope * near_; sGloss = gloss;
}
`;function ot(e,t){return M({key:t?`ground-${t.key}`:`ground`,patch:n=>{t?.dim&&(n.uniforms.uDimMap=e.uniforms[t.dim.map],n.uniforms.uDim=t.dim.much),n.uniforms.uMask=e.uniforms.uMask,n.uniforms.uRect=e.uniforms.uRect,n.vertexShader=n.vertexShader.replace(`attribute vec3 aFx;`,`attribute vec3 aGround;
varying vec3 vWorld;
varying vec3 vUp;
varying float vAsh;
varying vec3 vGround;
const vec3 aFx = vec3( 0.0 );`).replace(`#include <project_vertex>`,`#include <project_vertex>
vWorld = position; vUp = normal; vAsh = aGround.x; vGround = aGround;`),t?.lamps&&(n.uniforms.uLampK=t.lamps),O&&t?.feet&&(n.uniforms.uFeet=e.uniforms.uFeet);let r=at.replace(`// LAMPWARM`,t?.lamps?`col.gb *= 1.0 - vec2( 0.10, 0.80 ) * clamp( vGround.z * uLampK * 0.55, 0.0, 1.0 );`:``).replace(`LAMPS`,t?.lamps?`uLampK`:`1.5`).replace(`KIND`,(t?.kind??0).toFixed(2)).replace(`BITE`,(t?.bite??1).toFixed(2)).replace(`WETNESS`,(1-(t?.dry??0)).toFixed(2)).replace(`// SOIL`,t?.soil??``).replace(`// FEET`,O&&t?.feet?it:``).replace(`// DIRT`,t?.dirt??``).replace(`// CRAG`,t?.crag??``).replace(`CRAG_AS`,`vec3( 1.0, ${(t?.bed?.[1]??1).toFixed(2)}, 1.0 )`).replace(`CRAG_TILE`,(t?.bed?.[0]??1.6).toFixed(2));n.fragmentShader=n.fragmentShader.replace(`void main() {`,`${rt}
${O?Y:``}
${O&&t?.feet?re:``}
${t?.dim?`uniform sampler2D uDimMap;
uniform float uDim;`:``}${t?.lamps?`
uniform float uLampK;`:``}
void main() {`).replace(`#include <color_fragment>`,t?.dim?r.replace(`  sPos = vWorld;`,`  if ( uDim > 0.0 ) diffuseColor.rgb *= 1.0 - uDim * texture2D( uDimMap, ( wp - uRect.xy ) / uRect.zw ).b * vec3( 1.0, 0.92, 0.78 );
  sPos = vWorld;`):r)}})}function*st(e){let{data:t,cols:n,rows:r}=e.field.grid(),{minX:i,minZ:a}=e.field.bounds,o=e.field.cell,s=new D,c=new D,l=new Float32Array(n*r*3),u=new Float32Array(n*r*3),d=new Float32Array(n*r*3),f=(e,i)=>t[Math.min(r-1,Math.max(0,i))*n+Math.min(n-1,Math.max(0,e))];for(let t=0;t<r;t++){for(let r=0;r<n;r++){let p=(t*n+r)*3,m=i+r*o,h=a+t*o,g=f(r-1,t)-f(r+1,t),_=f(r,t-1)-f(r,t+1),v=Math.hypot(g,2*o,_);l[p]=g/v,l[p+1]=2*o/v,l[p+2]=_/v,e.tone(m,h,s,c),e.bare(m,h,1-l[p+1],s),s.multiplyScalar(1+N(m,h,3)*.05).toArray(u,p),e.extra(m,h,d,p)}t%8==7&&(yield t/r)}return{normal:l,color:u,extra:d}}function ct(e,t,n,r,i,a,s){let{data:l,cols:u}=e.field.grid(),{minX:d,minZ:f}=e.field.bounds,p=e.field.cell,m=i/s,h=a/s,g=m+1,_=h+1,v=s>1?(m+h)*2:0,y=g*_+v,b=new Float32Array(y*3),x=new Float32Array(y*3),S=new Float32Array(y*3),C=new Float32Array(y*3),w=[],T=(e,n,r,i)=>{let a=(r*u+n)*3,o=e*3;b[o]=d+n*p,b[o+1]=l[r*u+n]-i,b[o+2]=f+r*p;for(let e=0;e<3;e++)x[o+e]=t.normal[a+e],S[o+e]=t.color[a+e],C[o+e]=t.extra[a+e]};for(let e=0;e<_;e++)for(let t=0;t<g;t++)T(e*g+t,n+t*s,r+e*s,0);for(let e=0;e<h;e++)for(let t=0;t<m;t++){let n=e*g+t,r=n+1,i=n+g,a=i+1;w.push(n,a,r,n,i,a)}if(v){let e=[];for(let t=0;t<m;t++)e.push(t);for(let t=0;t<h;t++)e.push(t*g+m);for(let t=m;t>0;t--)e.push(h*g+t);for(let t=h;t>0;t--)e.push(t*g);e.forEach((e,t)=>T(g*_+t,n+e%g*s,r+Math.floor(e/g)*s,2.2)),e.forEach((t,n)=>{let r=(n+1)%e.length,i=e[r],a=g*_+n,o=g*_+r;w.push(t,i,o,t,o,a)})}let E=new o;return E.setAttribute(`position`,new c(b,3)),E.setAttribute(`normal`,new c(x,3)),E.setAttribute(`color`,new c(S,3)),E.setAttribute(`aGround`,new c(C,3)),E.setIndex(w),E.computeBoundingSphere(),E}function*X(e,t){let r=new n,i=ot(e,t.paint),{minX:a,minZ:o}=t.field.bounds,s=t.field.cell,c;r.name=`ground`;for(let e=st(t);;){let t=e.next();if(t.done){c=t.value;break}yield t.value*.6}let l=[],u=t.cols.length*t.rows.length,d=0;for(let e of t.rows){let n=0;for(let f of t.cols){let p=[];for(let[a,[o]]of t.lods.entries()){let s=new m(ct(t,c,n,d,f,e,o),i);s.receiveShadow=!0,s.matrixAutoUpdate=!1,s.name=`terrain`,r.add(s),p.push(s),yield .6+.4*(l.length+(a+1)/t.lods.length)/u}l.push({levels:p,x0:a+n*s,x1:a+(n+f)*s,z0:o+d*s,z1:o+(d+e)*s}),n+=f}d+=e}return{object:r,refresh(e,n){for(let r of l){let i=w(Math.max(r.x0-e,0,e-r.x1),Math.max(r.z0-n,0,n-r.z1)),a=0;for(;a+1<t.lods.length&&i>=t.lods[a][1];)a++;for(let e=0;e<r.levels.length;e++)r.levels[e].visible=e===a}},dispose(){for(let e of l)for(let t of e.levels)t.geometry.dispose();i.dispose()}}}var Z=(e,t,n)=>Math.hypot(Math.max(e.minX-t,0,t-e.maxX),Math.max(e.minZ-n,0,n-e.maxZ));function*lt({bounds:e,extent:t,height:n,paint:r,cell:i=10}){let a=(e,n)=>{let r=[],a=Math.round((n-e)/i);for(let t=0;t<=a;t++)r.push(e+(n-e)*t/a);for(let i=8,a=e,o=n;o<n+t;i=Math.min(24,i*1.2))a-=i,o+=i,r.unshift(a),r.push(o);return r},s=a(e.minX,e.maxX),l=a(e.minZ,e.maxZ),u=(t,r)=>{let i=s[t],a=l[r],o=Z(e,i,a);if(o>4){let e=Math.min(9,o*.3);i+=N(i,a,1)*e,a+=N(s[t],a,2)*e}return[i,n(i,a),a]},d=(e,t,n,r)=>e>=n-.01&&t<=r+.01,p=s.length,m=l.length,h=new D,g=new Float32Array(p*m*3),_=new Float32Array(p*m*3),v=new Float32Array(p*m*3);for(let e=0;e<m;e++){for(let t=0;t<p;t++)g.set(u(t,e),(e*p+t)*3);e%8==7&&(yield .4*e/m)}let y=[],b=(e.minX+e.maxX)/2;for(let t=0;t+1<m;t++)for(let n=0;n+1<p;n++){let r=t*p+n,i=r+1,a=r+p,o=a+1,c=N(s[n],l[t],4)>0?[r,a,o,r,o,i]:[r,a,i,i,a,o];for(let e=0;e<6;e+=3){let t=c[e]*3,n=c[e+1]*3,r=c[e+2]*3,i=g[n]-g[t],a=g[n+1]-g[t+1],o=g[n+2]-g[t+2],s=g[r]-g[t],l=g[r+1]-g[t+1],u=g[r+2]-g[t+2];for(let e of[t,n,r])_[e]+=a*u-o*l,_[e+1]+=o*s-i*u,_[e+2]+=i*l-a*s}d(s[n],s[n+1],e.minX,e.maxX)&&d(l[t],l[t+1],e.minZ,e.maxZ)||y.push([l[t+1]<=e.minZ+.01?`n`:l[t]>=e.maxZ-.01?`s`:s[n]<b?`w`:`e`,c])}yield .5;for(let e=0;e<p*m;e++){let t=e*3,n=Math.hypot(_[t],_[t+1],_[t+2])||1;_[t]/=n,_[t+1]/=n,_[t+2]/=n,r(g[t],g[t+1],g[t+2],1-_[t+1],h),h.multiplyScalar(1+N(g[t],g[t+2],3)*.06).toArray(v,t),e%(p*12)==0&&(yield .5+.3*e/(p*m))}let x=[];for(let e of[`n`,`s`,`w`,`e`]){let t=new Map,n=[],r=[],i=[],a=[];for(let[o,s]of y)if(o===e)for(let e of s){let o=t.get(e);if(o===void 0){o=t.size,t.set(e,o);let n=e*3;r.push(g[n],g[n+1],g[n+2]),i.push(_[n],_[n+1],_[n+2]),a.push(v[n],v[n+1],v[n+2])}n.push(o)}let s=new o;s.setAttribute(`position`,new f(r,3)),s.setAttribute(`normal`,new f(i,3)),s.setAttribute(`color`,new f(a,3)),s.setAttribute(`aFx`,new c(new Float32Array(r.length),3)),s.setIndex(n),s.computeBoundingSphere(),x.push([e,s]),yield .8+.05*x.length}return x}var ut=3,Q=new Map;function $(e,t){let n=`${e}:${t}`,r=Q.get(n);return r||(r=F(e===`pine`?E(i,500+t):p(e===`broad`?ne:e===`autumn`?x:s,520+t,e===`snag`)),Q.set(n,r)),r}function dt(e){let t=e.map(e=>$(e.kind,e.look%ut)),n=t[0]??$(`broad`,0),r=Object.keys(n.attributes),i=0,a=0;for(let e of t)i+=e.getAttribute(`position`).count,a+=e.index.count;let s=new o,l=new Uint32Array(a),u=r.map(e=>{let t=n.getAttribute(e);return{n:e,size:t.itemSize,data:new Float32Array(i*t.itemSize)}}),d=0,f=0;e.forEach((e,n)=>{let r=t[n],i=r.getAttribute(`position`).count,a=Math.cos(e.yaw),o=Math.sin(e.yaw);for(let{n:t,size:n,data:s}of u){let c=r.getAttribute(t),l=d*n;if(t!==`position`&&t!==`normal`){s.set(c.array,l);continue}let u=t===`position`?e.scale:1,f=c.array;for(let n=0;n<i*3;n+=3){let r=f[n]*u,i=f[n+2]*u;s[l+n]=r*a+i*o,s[l+n+1]=f[n+1]*u,s[l+n+2]=i*a-r*o,t===`position`&&(s[l+n]+=e.x,s[l+n+1]+=e.y,s[l+n+2]+=e.z)}}let s=r.index.array;for(let e=0;e<s.length;e++)l[f+e]=s[e]+d;d+=i,f+=s.length});for(let{n:e,size:t,data:n}of u)s.setAttribute(e,new c(n,t));return s.setIndex(new c(l,1)),s.computeBoundingSphere(),s}export{Y as a,se as c,K as d,X as i,le as l,Z as n,J as o,lt as r,nt as s,dt as t,V as u};