import{ps as e}from"./icons-31A6jFx9.js";import{$n as t,$t as n,Ar as r,Br as i,Cr as a,Di as o,Dn as s,Ei as c,Kn as l,M as u,Mn as d,N as f,Nn as p,Nr as m,Pn as h,Qn as g,Qt as _,Tn as v,Wr as y,Zn as b,an as x,br as S,en as C,et as w,fi as T,in as E,jr as D,k as ee,lr as te,ni as ne,nn as O,on as k,rn as A,ti as j,tn as M,wn as N,wr as P,xr as F,zr as re}from"./index-rMuVf-ku.js";import{n as ie,t as ae}from"./crop-BZ_U63wM.js";import{c as oe,t as se}from"./feet-CfD9yWqi.js";import{t as ce}from"./quickBatch-CQ_5tC8p.js";var I=new Map,L=new Map;function*R(e,t){let[n,r]=e.split(`:`),i=w[n],a=Number(r)+3,o=i.build(Number(r),0,!0);yield;let s=yield*N(o,n,t,a,0),c=i.build(Number(r),1);yield;let l=yield*N(c,n,t,a,1),u=[];for(let e of[s.prop,l.prop]){let t=h(e,160);for(let e=t();;e=t())if(yield,e){u.push(e);break}}return{near:u[0],far:u[1],plume:s.plume}}var z=2,B=new Map;function V(e,t,n){let r=`${e}:${t}`,i=L.get(r);if(i)return i;let a=B.get(r);a||(a=R(e,t),B.set(r,a));for(let e=a.next(),t=performance.now()+z;;e=a.next()){if(e.done)return B.delete(r),L.set(r,e.value),e.value;if(!n&&performance.now()>t)return null}}var H=2.65;function*U(e){let t=new Map;for(let[n,r]of e.entries()){let i=w[r];for(let a=0;a<i.variants;a++){let o=`${r}:${a}`,s=I.get(o);if(!s){let t=p(i.build(a,0));yield(n+(a+.5)/i.variants)/e.length,s={near:t,far:p(i.build(a,1)),plume:i.plume?.(a)??null},I.set(o,s),yield(n+(a+1)/i.variants)/e.length}t.set(o,s)}}return t}var W=new j,G=new o,le=new T,ue=new o,de=new re(0,0,0,`YXZ`),K=8,et=(e,t,n=0)=>ee(q(e,t,n));function*q(e,n,r=0){let i=yield*U(n),a=0,o=0;for(let e of i.values())for(let t of[e.near,e.far])a+=t.getAttribute(`position`).count,o+=t.index.count;let s=new ce(e,Math.ceil(a*(1+r)),Math.ceil(o*(1+r)),t());s.name=`world`,s.customDepthMaterial=g(),s.castShadow=s.receiveShadow=!0;let c=new Map;for(let[e,t]of i)c.set(e,{near:s.addGeometry(t.near),far:s.addGeometry(t.far),plume:t.plume}),c.size%12==0&&(yield c.size/i.size);for(let e of c.values())s.rougher.set(e.near,e.far);let l=(e,t)=>t?`${e}:${t}`:e,u=(e,t,n)=>{if(c.has(l(e,t)))return;let r=V(e,t,n);if(!r)return;let i=r.near.getAttribute(`position`).count+r.far.getAttribute(`position`).count,a=r.near.index.count+r.far.index.count,o=s.unusedVertexCount>=i&&s.unusedIndexCount>=a;c.set(l(e,t),o?{near:s.addGeometry(r.near),far:s.addGeometry(r.far),plume:r.plume}:c.get(l(e,t-1))??c.get(e))},d=new Set,f=e=>s.setRange(e.id,e.near,e.far,e.lod+K,e.hide<0?-1:e.hide+K),p=(e,t,n,r,i)=>{e.id<0||(W.compose(G.set(e.x,e.y-r,e.z),le.setFromEuler(de.set(i,e.yaw,i*.6)),ue.set(e.sx*n,Math.max(.001,e.sy*t),e.sz*n)),(e.lx||e.lz)&&(W.elements[4]+=e.lx*e.sy,W.elements[6]+=e.lz*e.sy),s.setMatrixAt(e.id,W,e))};return{mesh:s,items:d,pose:p,prepare:(e,t)=>u(e,t,!1),has:(e,t)=>c.has(l(e,t)),wound(e,t){if(e.id<0)return;u(e.key,t,!0);let n=c.get(l(e.key,t));e.near=n.near,e.far=n.far,e.plume=n.plume,e.harm=t,f(e)},add(e,t,n,r,i,a,o,l,u,m,h,g,_){let v=`${e}:${t}`,y=c.get(v),b={id:s.addInstance(y.far),near:y.near,far:y.far,x:n,y:r,z:i,yaw:a,sx:o,sy:l,sz:u,gx:g?.gx??0,gz:g?.gz??0,lx:_?.[0]??0,lz:_?.[1]??0,lod:m,hide:h,plume:y.plume,key:v,harm:0,quiet:!1};return d.add(b),p(b,1,1,0,0),f(b),b},lean(e,t,n){e.right=t,e.front=n;let r=Math.cos(e.yaw),i=Math.sin(e.yaw);e.gx=t*r+n*i,e.gz=n*r-t*i,p(e,1,1,0,0)},remove(e){e.id<0||(s.deleteInstance(e.id),d.delete(e),e.id=-1)},refresh(){for(let e of d)f(e)},stats:()=>[...i].map(([e,t])=>[e,t.near.index.count/3,t.far.index.count/3]),dispose(){s.dispose(),d.clear()}}}var J={value:new c},tt=(e,t)=>`
uniform sampler2D uHeight, uGroundColor, uMask;
uniform vec4 uRect;
uniform vec2 uFocus;
${e.grass?`uniform vec4 uGrass;`:``}
uniform vec2 uBlades;
uniform float uMuch;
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
`,nt=e=>`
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
  // Where less grows, the last ones in the list (their place in it stands in the matrix, see crop.ts) are small, and smaller, and then gone.
  alive *= clamp( ( uMuch * 1.1 - instanceMatrix[3].y ) * 10.0, 0.0, 1.0 );
  // Shrink toward the edge of the tile, so nothing pops in.
  float edge = 1.0 - smoothstep( ${e.from?`0.32`:`0.36`} * uBlades.y, 0.49 * uBlades.y, length( b - uFocus ) / TILE );
  ${e.from?`// Each comes up at another moment where the thick of it ends, and sinks at another where nobody can tell a tuft from the ground any more.
  edge = smoothstep( 0.0, 0.3, edge * smoothstep( ${(e.from*.33).toFixed(1)}, ${(e.from*.47).toFixed(1)}, length( b - uFocus ) / uBlades.y ) - 0.7 * h1( b * 2.3 + 7.0 ) ) * 1.5;`:``}
  vSpot = vec3( b, alive * edge );
  vPos = vec3( b.x, hgt( b ), b.y );
  ${e.tint}
  ${e.grass?`{
    // Pale at the tips where the wind goes over it.
    float up = smoothstep( 0.05, 0.34, position.y ), gust = smoothstep( 0.35, 1.0, sin( dot( b, vec2( 0.21, 0.09 ) ) - uTime * 1.1 + n1( b * 0.09 ) * 5.0 ) ) * smoothstep( 1.0, 2.0, uGrass.z );
    vColor.rgb = mix( vColor.rgb, vColor.rgb * vec3( 1.55, 1.38, 1.02 ) + vec3( 0.03, 0.03, 0.012 ), up * ( uGrass.w * 0.6 + gust * 0.55 ) );
  }`:``}
}
`,rt=`float ashOf( vec2 p ) { float w = sin( p.x * 0.045 + 0.9 ) * 14.0 + sin( p.x * 0.013 - p.y * 0.02 ) * 12.0; return 1.0 - smoothstep( -95.0, 5.0, p.y + w ); }`,it=[{name:`grass`,prop:n(3,.46,4),count:3500,tile:62,scale:[.75,1.6],live:`float ash = ashOf( b ); alive = step( r, gc.a * ( 1.0 - smoothstep( 0.25, 0.4, m.b ) ) );`,tint:`vColor.rgb = color.rgb * mix( gc.rgb * 1.32, vec3( 0.62, 0.55, 0.16 ), 0.18 * ( 1.0 - ash ) ) * ( 0.92 + 0.3 * h1( b ) );`},{name:`flower`,prop:_(9,`#ffffff`),count:280,tile:62,scale:[.85,1.35],live:`float ash = ashOf( b ); alive = step( 0.56, n1( b * 0.13 + 50.0 ) ) * step( ash, 0.12 ) * step( m.b, 0.1 );`,tint:`float q = n1( b * 0.05 ); vec3 pet = q < 0.4 ? vec3( 1.0, 0.87, 0.62 ) : q < 0.62 ? vec3( 0.87, 0.32, 0.17 ) : vec3( 0.34, 0.69, 0.62 ); vColor.rgb = color.g > 0.8 ? color.rgb * pet : color.rgb;`},{name:`pebble`,prop:C(5),count:190,tile:62,scale:[.6,2.2],live:`float ash = ashOf( b ); alive = step( r, 0.75 );`,tint:`vColor.rgb = color.rgb * mix( vec3( 0.95, 0.92, 0.88 ), gc.rgb * 1.5, 0.45 + 0.35 * ash ) * ( 0.75 + 0.4 * h1( b ) );`},{name:`cinderweed`,prop:function(){let t=e(6),n=[0,1,2,3].map(e=>({a:e*1.7+t(),h:.34+t()*.3,o:.05+t()*.08})),r=(e,t)=>Math.max(0,t)*.22;return n.flatMap(({a:e,h:t,o:n},i)=>{let a=Math.sin(e),o=Math.cos(e),s=[a*n*3,t,o*n*3],c=[d(l([[a*n,-.04,o*n],[a*n*1.6,t*.6,o*n*1.6],s],[.02,.013,.007],3),{c:P.coal,sway:r,v:.1})];return i%2==0&&c.push(d(l([[s[0],s[1]-.02,s[2]],[s[0]*1.15,s[1]+.07,s[2]*1.15]],[.026,.003],4),{c:P.ember,glow:.8,sway:r,v:0})),c})}(),count:420,tile:62,scale:[.7,1.7],live:`float ash = ashOf( b ); alive = step( r, ( smoothstep( 0.45, 0.85, ash ) + smoothstep( 0.3, 0.6, m.b ) ) * smoothstep( 0.35, 0.65, n1( b * 0.11 ) ) );`,tint:``}],at=170,ot=.012,st=e=>Y(e.uniforms,it,rt);function Y(t,n,r){let i=new y,s=new ae,c=[];i.name=`foliage`;let l=e(31337),d=new j,m=new T,h=new o(0,1,0),g=new o,_=new o,v=0,x=[...n.map(e=>({k:e,of:-1})),...n.flatMap((e,t)=>e.far?[{k:{...e,name:`${e.name}-far`,count:e.far,tile:at,from:e.tile},of:t}]:[])];for(let{k:e,of:n}of x){let o={value:1},s=b({key:`cover-${e.name}`,leafy:!0,patch:n=>{Object.assign(n.uniforms,t,{uFocus:J,uMuch:o},f,S?{uGrass:a.uGrass}:{}),n.vertexShader=n.vertexShader.replace(`void main() {`,`${tt(e,r)}
void main() {`).replace(`#include <color_vertex>`,`#include <color_vertex>
${nt(e)}`).replace(`#include <project_vertex>`,`vec3 wpos = mat3( instanceMatrix ) * transformed * vSpot.z${e.grass?` * vec3( uBlades.x, uGrass.x, uBlades.x )`:``} + vPos;
vec4 mvPosition = viewMatrix * vec4( wpos, 1.0 );
gl_Position = projectionMatrix * mvPosition;`).replace(`#include <worldpos_vertex>`,`vec4 worldPosition = vec4( wpos, 1.0 );`).replace(`vec3 wp = ( modelMatrix * instanceMatrix * vec4( transformed, 1.0 ) ).xyz;`,`vec3 wp = vPos + transformed;`),e.thin&&(n.fragmentShader=n.fragmentShader.replace(`#include <normal_fragment_begin>`,`float faceDirection = 1.0; vec3 normal = normalize( vNormal ); vec3 nonPerturbedNormal = normal;`))}});e.thin&&(s.side=2);let u=new Float32Array(e.count*16);for(let t=0;t<e.count;t++){let n=e.scale[0]+(e.scale[1]-e.scale[0])*l()**1.5;d.compose(g.set((l()-.5)*e.tile,0,(l()-.5)*e.tile),m.setFromAxisAngle(h,l()*6.283),_.setScalar(n)).toArray(u,t*16)}let v=ie(p(e.prop),s,u,e.tile,e.from?e.from*.33*.72:0,e.tile*.49);v.mesh.name=e.name,i.add(v.mesh),c.push({crop:v,mat:s,n:e.count,k:1,now:-1,much:o,thin:e.thin===!0,of:n})}return{object:i,update(e,t,n,r){J.value.set(e,t),s.look(e,t,r);for(let e of c){let t=e.of<0?e.k:c[e.of].k*v;e.now=e.now<0?t:e.now+Math.max(-.012,Math.min(ot,t-e.now)),e.much.value=n*e.now*(e.thin?u():1),e.crop.show(Math.min(e.n,Math.round(e.n*e.much.value*1.1)),s)}},share(e,t){c[e].k=t},beyond(e){v=e},dispose(){for(let e of c)e.crop.mesh.geometry.dispose(),e.crop.mesh.dispose(),e.mat.dispose()}}}var ct=`
varying vec3 vWorld;
varying vec3 vUp;
varying float vAsh;
varying vec3 vGround;
uniform sampler2D uMask;
uniform vec4 uRect;
vec4 maskAt( vec2 p ) { return texture2D( uMask, ( p - uRect.xy ) / uRect.zw ); }
`,lt=`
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
`,ut=`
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
  bool bank = min( vUp.y, side.y ) < ${F(`0.76`,`0.86`)};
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

  float road = ( 1.0 - m.r ) * 8.0, way = ${F(`wayShare( road, n )`,`1.0 - smoothstep( 1.75, 3.15, road )`)}, settled = smoothstep( ${F(`0.12, 0.78`,`0.22, 0.72`)}, m.g ), grade = m.a;
  ${S?`{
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
    float rut = ( 1.0 - smoothstep( ${F(`0.04, 0.50`,`0.10, 0.42`)}, abs( road - 0.92 - ( n - 0.5 ) * 0.5 ) ) ) * ( 1.0 - settled ) * ( 1.0 - smoothstep( 18.0, 50.0, dist ) );
    dirt *= 1.0 - ${F(`0.20`,`0.34`)} * rut;
    float t = surfEdge( s, soil, worn, ${F(`0.34`,`0.22`)} );
    Surf under = soil;
    float wet = 0.62 + 0.3 * rut;
    if ( grade > ${F(`0.36`,`0.5`)} ) {
      // Paving is the same stones, larger and better kept; soil swallows them where nobody sweeps.
      Surf stones = surfFlat( SURF_COBBLE, wp, grade > 0.84 ? ${F(`1.25`,`1.7`)} : 1.0 );
      vec3 st = mix( vec3( 0.178, 0.160, 0.136 ), vec3( 0.262, 0.238, 0.203 ), smoothstep( 0.6, 1.0, grade ) ) * ( 0.84 + 0.32 * wide );
      st = mix( st, st * vec3( 0.66, 0.62, 0.74 ), evil );
      float laid = smoothstep( ${F(`0.42, 0.66`,`0.5, 0.62`)}, grade + ${F(`( n - 0.5 ) * 0.16`,`0.0`)} ) * ( 1.0 - ${F(`0.5`,`0.8`)} * smoothstep( 0.62, 0.86, n ) ), up = surfEdge( soil, stones, ${F(`0.06 + 0.86`,`0.30 + 0.62`)} * laid, ${F(`0.36`,`0.10`)} );
      dirt = mix( dirt * ${F(`mix( 1.0, 0.86, smoothstep( 0.36, 0.60, grade ) )`,`0.8`)}, st, up ); under = surfOver( soil, stones, ${F(`0.06 + 0.86`,`0.30 + 0.62`)} * laid, ${F(`0.36`,`0.10`)} ); wet = mix( wet, 0.5, up );
    }
    col = mix( col, dirt, t ); s = surfOver( s, under, worn, ${F(`0.34`,`0.22`)} ); gloss = mix( gloss, wet, t );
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
  ${S?`
  #ifndef THRIFTY
  if ( uRained.x > 0.01 ) sPuddle = puddleAt( wp, max( way, settled ), vUp.y, dist );
  #endif`:``}
  sPos = vWorld; sSlope = s.slope * near_; sGloss = gloss;
}
`;function dt(e,t){return b({key:t?`ground-${t.key}`:`ground`,patch:n=>{t?.dim&&(n.uniforms.uDimMap=e.uniforms[t.dim.map],n.uniforms.uDim=t.dim.much),n.uniforms.uMask=e.uniforms.uMask,n.uniforms.uRect=e.uniforms.uRect,n.vertexShader=n.vertexShader.replace(`attribute vec3 aFx;`,`attribute vec3 aGround;
varying vec3 vWorld;
varying vec3 vUp;
varying float vAsh;
varying vec3 vGround;
const vec3 aFx = vec3( 0.0 );`).replace(`#include <project_vertex>`,`#include <project_vertex>
vWorld = position; vUp = normal; vAsh = aGround.x; vGround = aGround;`),t?.lamps&&(n.uniforms.uLampK=t.lamps),S&&t?.feet&&(n.uniforms.uFeet=e.uniforms.uFeet);let r=ut.replace(`// LAMPWARM`,t?.lamps?`col.gb *= 1.0 - vec2( 0.10, 0.80 ) * clamp( vGround.z * uLampK * 0.55, 0.0, 1.0 );`:``).replace(`LAMPS`,t?.lamps?`uLampK`:`1.5`).replace(`KIND`,(t?.kind??0).toFixed(2)).replace(`BITE`,(t?.bite??1).toFixed(2)).replace(`WETNESS`,(1-(t?.dry??0)).toFixed(2)).replace(`// SOIL`,t?.soil??``).replace(`// FEET`,S&&t?.feet?lt:``).replace(`// DIRT`,t?.dirt??``).replace(`// CRAG`,t?.crag??``).replace(`CRAG_AS`,`vec3( 1.0, ${(t?.bed?.[1]??1).toFixed(2)}, 1.0 )`).replace(`CRAG_TILE`,(t?.bed?.[0]??1.6).toFixed(2));n.fragmentShader=n.fragmentShader.replace(`void main() {`,`${ct}
${S?te+oe:``}
${S&&t?.feet?se:``}
${t?.dim?`uniform sampler2D uDimMap;
uniform vec2 uDim;`:``}${t?.lamps?`
uniform float uLampK;`:``}
void main() {`).replace(`#include <color_fragment>`,t?.dim?r.replace(`  sPos = vWorld;`,`  float dim_ = max( uDim.x, 0.5 * smoothstep( uDim.y - 9.0, uDim.y + 7.0, distance( vWorld, cameraPosition ) ) ); if ( dim_ > 0.0 ) diffuseColor.rgb *= 1.0 - dim_ * texture2D( uDimMap, ( wp - uRect.xy ) / uRect.zw ).b * vec3( 1.0, 0.92, 0.78 );
  sPos = vWorld;`):r)}})}function*X(e){let{data:t,cols:n,rows:r}=e.field.grid(),{minX:i,minZ:a}=e.field.bounds,o=e.field.cell,c=new m,l=new m,u=new Float32Array(n*r*3),d=new Float32Array(n*r*3),f=new Float32Array(n*r*3),p=(e,i)=>t[Math.min(r-1,Math.max(0,i))*n+Math.min(n-1,Math.max(0,e))];for(let t=0;t<r;t++){for(let r=0;r<n;r++){let m=(t*n+r)*3,h=i+r*o,g=a+t*o,_=p(r-1,t)-p(r+1,t),v=p(r,t-1)-p(r,t+1),y=Math.hypot(_,2*o,v);u[m]=_/y,u[m+1]=2*o/y,u[m+2]=v/y,e.tone(h,g,c,l),e.bare(h,g,1-u[m+1],c),c.multiplyScalar(1+s(h,g,3)*.05).toArray(d,m),e.extra(h,g,f,m)}t%8==7&&(yield t/r)}return{normal:u,color:d,extra:f}}function en(e,t,n,i,a,o,s){let{data:c,cols:l}=e.field.grid(),{minX:u,minZ:d}=e.field.bounds,f=e.field.cell,p=a/s,m=o/s,h=p+1,g=m+1,_=s>1?(p+m)*2:0,v=h*g+_,y=new Float32Array(v*3),b=new Float32Array(v*3),x=new Float32Array(v*3),S=new Float32Array(v*3),C=[],w=(e,n,r,i)=>{let a=(r*l+n)*3,o=e*3;y[o]=u+n*f,y[o+1]=c[r*l+n]-i,y[o+2]=d+r*f;for(let e=0;e<3;e++)b[o+e]=t.normal[a+e],x[o+e]=t.color[a+e],S[o+e]=t.extra[a+e]};for(let e=0;e<g;e++)for(let t=0;t<h;t++)w(e*h+t,n+t*s,i+e*s,0);for(let e=0;e<m;e++)for(let t=0;t<p;t++){let n=e*h+t,r=n+1,i=n+h,a=i+1;C.push(n,a,r,n,i,a)}if(_){let e=[];for(let t=0;t<p;t++)e.push(t);for(let t=0;t<m;t++)e.push(t*h+p);for(let t=p;t>0;t--)e.push(m*h+t);for(let t=m;t>0;t--)e.push(t*h);e.forEach((e,t)=>w(h*g+t,n+e%h*s,i+Math.floor(e/h)*s,2.2)),e.forEach((t,n)=>{let r=(n+1)%e.length,i=e[r],a=h*g+n,o=h*g+r;C.push(t,i,o,t,o,a)})}let T=new D;return T.setAttribute(`position`,new r(y,3)),T.setAttribute(`normal`,new r(b,3)),T.setAttribute(`color`,new r(x,3)),T.setAttribute(`aGround`,new r(S,3)),T.setIndex(C),T.computeBoundingSphere(),T}function*tn(e,t){let n=new y,r=dt(e,t.paint),{minX:i,minZ:a}=t.field.bounds,o=t.field.cell,s;n.name=`ground`;for(let e=X(t);;){let t=e.next();if(t.done){s=t.value;break}yield t.value*.6}let c=[],l=t.cols.length*t.rows.length,u=0;for(let e of t.rows){let d=0;for(let f of t.cols){let p=[];for(let[i,[a]]of t.lods.entries()){let o=new ne(en(t,s,d,u,f,e,a),r);o.receiveShadow=!0,o.matrixAutoUpdate=!1,o.name=`terrain`,n.add(o),p.push(o),yield .6+.4*(c.length+(i+1)/t.lods.length)/l}c.push({levels:p,x0:i+d*o,x1:i+(d+f)*o,z0:a+u*o,z1:a+(u+e)*o}),d+=f}u+=e}return{object:n,refresh(e,n,r=1){for(let i of c){let a=v(Math.max(i.x0-e,0,e-i.x1),Math.max(i.z0-n,0,n-i.z1)),o=0;for(;o+1<t.lods.length&&a>=t.lods[o][1]*r;)o++;for(let e=0;e<i.levels.length;e++)i.levels[e].visible=e===o}},dispose(){for(let e of c)for(let t of e.levels)t.geometry.dispose();r.dispose()}}}var Z=(e,t,n)=>Math.hypot(Math.max(e.minX-t,0,t-e.maxX),Math.max(e.minZ-n,0,n-e.maxZ));function*nn({bounds:e,extent:t,height:n,paint:a,cell:o=10}){let c=(e,n)=>{let r=[],i=Math.round((n-e)/o);for(let t=0;t<=i;t++)r.push(e+(n-e)*t/i);for(let i=8,a=e,o=n;o<n+t;i=Math.min(24,i*1.2))a-=i,o+=i,r.unshift(a),r.push(o);return r},l=c(e.minX,e.maxX),u=c(e.minZ,e.maxZ),d=(t,r)=>{let i=l[t],a=u[r],o=Z(e,i,a);if(o>4){let e=Math.min(9,o*.3);i+=s(i,a,1)*e,a+=s(l[t],a,2)*e}return[i,n(i,a),a]},f=(e,t,n,r)=>e>=n-.01&&t<=r+.01,p=l.length,h=u.length,g=new m,_=new Float32Array(p*h*3),v=new Float32Array(p*h*3),y=new Float32Array(p*h*3);for(let e=0;e<h;e++){for(let t=0;t<p;t++)_.set(d(t,e),(e*p+t)*3);e%8==7&&(yield .4*e/h)}let b=[],x=(e.minX+e.maxX)/2;for(let t=0;t+1<h;t++)for(let n=0;n+1<p;n++){let r=t*p+n,i=r+1,a=r+p,o=a+1,c=s(l[n],u[t],4)>0?[r,a,o,r,o,i]:[r,a,i,i,a,o];for(let e=0;e<6;e+=3){let t=c[e]*3,n=c[e+1]*3,r=c[e+2]*3,i=_[n]-_[t],a=_[n+1]-_[t+1],o=_[n+2]-_[t+2],s=_[r]-_[t],l=_[r+1]-_[t+1],u=_[r+2]-_[t+2];for(let e of[t,n,r])v[e]+=a*u-o*l,v[e+1]+=o*s-i*u,v[e+2]+=i*l-a*s}f(l[n],l[n+1],e.minX,e.maxX)&&f(u[t],u[t+1],e.minZ,e.maxZ)||b.push([u[t+1]<=e.minZ+.01?`n`:u[t]>=e.maxZ-.01?`s`:l[n]<x?`w`:`e`,c])}yield .5;for(let e=0;e<p*h;e++){let t=e*3,n=Math.hypot(v[t],v[t+1],v[t+2])||1;v[t]/=n,v[t+1]/=n,v[t+2]/=n,a(_[t],_[t+1],_[t+2],1-v[t+1],g),g.multiplyScalar(1+s(_[t],_[t+2],3)*.06).toArray(y,t),e%(p*12)==0&&(yield .5+.3*e/(p*h))}let S=[];for(let e of[`n`,`s`,`w`,`e`]){let t=new Map,n=[],a=[],o=[],s=[];for(let[r,i]of b)if(r===e)for(let e of i){let r=t.get(e);if(r===void 0){r=t.size,t.set(e,r);let n=e*3;a.push(_[n],_[n+1],_[n+2]),o.push(v[n],v[n+1],v[n+2]),s.push(y[n],y[n+1],y[n+2])}n.push(r)}let c=new D;c.setAttribute(`position`,new i(a,3)),c.setAttribute(`normal`,new i(o,3)),c.setAttribute(`color`,new i(s,3)),c.setAttribute(`aFx`,new r(new Float32Array(a.length),3)),c.setIndex(n),c.computeBoundingSphere(),S.push([e,c]),yield .8+.05*S.length}return S}var rn=3,Q=new Map;function $(e,t){let n=`${e}:${t}`,r=Q.get(n);return r||(r=p(e===`pine`?x(O,500+t):k(e===`broad`?A:e===`autumn`?M:E,520+t,e===`snag`)),Q.set(n,r)),r}function an(e){let t=e.map(e=>$(e.kind,e.look%rn)),n=t[0]??$(`broad`,0),i=Object.keys(n.attributes),a=0,o=0;for(let e of t)a+=e.getAttribute(`position`).count,o+=e.index.count;let s=new D,c=new Uint32Array(o),l=i.map(e=>{let t=n.getAttribute(e);return{n:e,size:t.itemSize,data:new Float32Array(a*t.itemSize)}}),u=0,d=0;e.forEach((e,n)=>{let r=t[n],i=r.getAttribute(`position`).count,a=Math.cos(e.yaw),o=Math.sin(e.yaw);for(let{n:t,size:n,data:s}of l){let c=r.getAttribute(t),l=u*n;if(t!==`position`&&t!==`normal`){s.set(c.array,l);continue}let d=t===`position`?e.scale:1,f=c.array;for(let n=0;n<i*3;n+=3){let r=f[n]*d,i=f[n+2]*d;s[l+n]=r*a+i*o,s[l+n+1]=f[n+1]*d,s[l+n+2]=i*a-r*o,t===`position`&&(s[l+n]+=e.x,s[l+n+1]+=e.y,s[l+n+2]+=e.z)}}let s=r.index.array;for(let e=0;e<s.length;e++)c[d+e]=s[e]+u;u+=i,d+=s.length});for(let{n:e,size:t,data:n}of l)s.setAttribute(e,new r(n,t));return s.setIndex(new r(c,1)),s.computeBoundingSphere(),s}export{Y as a,et as c,tn as i,U as l,Z as n,st as o,nn as r,H as s,an as t,q as u};