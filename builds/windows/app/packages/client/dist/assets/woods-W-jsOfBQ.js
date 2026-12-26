import{xc as e}from"./icons-CsS9JqMH.js";import{$n as t,$r as n,Br as r,Kn as i,L as a,Ni as o,P as s,Pi as c,Qn as l,R as u,Un as d,Ur as f,Vr as p,Wi as m,Wn as h,Zn as g,_i as _,_r as v,aa as y,an as b,at as x,cn as S,dn as C,fn as w,fr as T,gi as ee,in as E,kr as D,li as O,ln as te,oa as k,oi as A,on as j,pn as M,si as N,un as ne,vr as re,xi as P,yr as ie}from"./index-FXE5gLpN.js";import{c as ae,n as oe,r as se,t as ce}from"./crop-7bjA-MJ3.js";import{t as le}from"./quickBatch-CdfAN2JJ.js";import{c as ue,t as F}from"./feet-DRxQ5EdU.js";var I=new Map,L=new Map;function*R(e,n){let[r,i]=e.split(`:`),a=x[r],o=Number(i)+3,s=a.build(Number(i),0,!0);yield;let c=yield*d(s,r,n,o,0),l=a.build(Number(i),1);yield;let u=yield*d(l,r,n,o,1),f=[];for(let e of[c.prop,u.prop]){let n=t(e,160);for(let e=n();;e=n())if(yield,e){f.push(e);break}}return{near:f[0],far:f[1],plume:c.plume}}var z=2,B=new Map;function V(e,t,n){let r=`${e}:${t}`,i=L.get(r);if(i)return i;let a=B.get(r);a||(a=R(e,t),B.set(r,a));for(let e=a.next(),t=performance.now()+z;;e=a.next()){if(e.done)return B.delete(r),L.set(r,e.value),e.value;if(!n&&performance.now()>t)return null}}var H=2.65;function*U(e){let t=new Map;for(let[n,r]of e.entries()){let i=x[r];for(let a=0;a<i.variants;a++){let o=`${r}:${a}`,s=I.get(o);if(!s){let t=l(i.build(a,0));yield(n+(a+.5)/i.variants)/e.length,s={near:t,far:l(i.build(a,1)),plume:i.plume?.(a)??null},I.set(o,s),yield(n+(a+1)/i.variants)/e.length}t.set(o,s)}}return t}var W=new o,de=new k,G=new m,et=new k,tt=new ee(0,0,0,`YXZ`),K=8,nt=(e,t,n=0)=>s(q(e,t,n));function*q(e,t,n=0){let r=yield*U(t),i=0,a=0;for(let e of r.values())for(let t of[e.near,e.far])i+=t.getAttribute(`position`).count,a+=t.index.count;let o=new le(e,Math.ceil(i*(1+n)),Math.ceil(a*(1+n)),ie());o.name=`world`,o.customDepthMaterial=re(),o.castShadow=o.receiveShadow=!0;let s=new Map;for(let[e,t]of r)s.set(e,{near:o.addGeometry(t.near),far:o.addGeometry(t.far),plume:t.plume}),s.size%12==0&&(yield s.size/r.size);for(let e of s.values())o.rougher.set(e.near,e.far);let c=(e,t)=>t?`${e}:${t}`:e,l=(e,t,n)=>{if(s.has(c(e,t)))return;let r=V(e,t,n);if(!r)return;let i=r.near.getAttribute(`position`).count+r.far.getAttribute(`position`).count,a=r.near.index.count+r.far.index.count,l=o.unusedVertexCount>=i&&o.unusedIndexCount>=a;s.set(c(e,t),l?{near:o.addGeometry(r.near),far:o.addGeometry(r.far),plume:r.plume}:s.get(c(e,t-1))??s.get(e))},u=new Set,d=e=>o.setRange(e.id,e.near,e.far,e.lod+K,e.hide<0?-1:e.hide+K),f=(e,t,n,r,i)=>{e.id<0||(W.compose(de.set(e.x,e.y-r,e.z),e.stiff?ae(G,e.yaw,e.right??0,e.front??0):G.setFromEuler(tt.set(i,e.yaw,i*.6)),et.set(e.sx*n,Math.max(.001,e.sy*t),e.sz*n)),(e.lx||e.lz)&&(W.elements[4]+=e.lx*e.sy,W.elements[6]+=e.lz*e.sy),o.setMatrixAt(e.id,W,e))};return{mesh:o,items:u,pose:f,prepare:(e,t)=>l(e,t,!1),has:(e,t)=>s.has(c(e,t)),wound(e,t){if(e.id<0)return;l(e.key,t,!0);let n=s.get(c(e.key,t));e.near=n.near,e.far=n.far,e.plume=n.plume,e.harm=t,d(e)},add(e,t,n,r,i,a,c,l,p,m,h,g,_){let v=`${e}:${t}`,y=s.get(v),b={id:o.addInstance(y.far),near:y.near,far:y.far,x:n,y:r,z:i,yaw:a,sx:c,sy:l,sz:p,gx:g?.gx??0,gz:g?.gz??0,lx:_?.[0]??0,lz:_?.[1]??0,lod:m,hide:h,plume:y.plume,key:v,harm:0,quiet:!1};return u.add(b),f(b,1,1,0,0),d(b),b},lean(e,t,n,r=!1){if(e.right=t,e.front=n,e.stiff=r,r){e.gx=e.gz=0,f(e,1,1,0,0);return}let i=Math.cos(e.yaw),a=Math.sin(e.yaw);e.gx=t*i+n*a,e.gz=n*i-t*a,f(e,1,1,0,0)},remove(e){e.id<0||(o.deleteInstance(e.id),u.delete(e),e.id=-1)},refresh(){for(let e of u)d(e)},stats:()=>[...r].map(([e,t])=>[e,t.near.index.count/3,t.far.index.count/3]),dispose(){o.dispose(),u.clear()}}}var J={value:new y},rt=(e,t)=>`
uniform sampler2D uHeight, uGroundColor, uMask;
uniform vec4 uRect;
uniform vec2 uFocus;
${e.grass?`uniform vec4 uGrass;`:``}
uniform vec2 uBlades;
uniform float uMuch;
uniform float uTile, uFrom;
#define TILE uTile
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
`,it=e=>`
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
  edge = smoothstep( 0.0, 0.3, edge * smoothstep( 0.33 * uFrom, 0.47 * uFrom, length( b - uFocus ) / uBlades.y ) - 0.7 * h1( b * 2.3 + 7.0 ) ) * 1.5;`:``}
  vSpot = vec3( b, alive * edge );
  vPos = vec3( b.x, hgt( b ), b.y );
  ${e.tint}
  ${e.grass?`{
    // Pale at the tips where the wind goes over it.
    float up = smoothstep( 0.05, 0.34, position.y ), gust = smoothstep( 0.35, 1.0, sin( dot( b, vec2( 0.21, 0.09 ) ) - uTime * 1.1 + n1( b * 0.09 ) * 5.0 ) ) * smoothstep( 1.0, 2.0, uGrass.z );
    vColor.rgb = mix( vColor.rgb, vColor.rgb * vec3( 1.55, 1.38, 1.02 ) + vec3( 0.03, 0.03, 0.012 ), up * ( uGrass.w * 0.6 + gust * 0.55 ) );
  }`:``}
}
`,at=`float ashOf( vec2 p ) { float w = sin( p.x * 0.045 + 0.9 ) * 14.0 + sin( p.x * 0.013 - p.y * 0.02 ) * 12.0; return 1.0 - smoothstep( -95.0, 5.0, p.y + w ); }`,ot=[{name:`grass`,prop:b(3,.46,4),count:3500,tile:62,scale:[.75,1.6],live:`float ash = ashOf( b ); alive = step( r, gc.a * ( 1.0 - smoothstep( 0.25, 0.4, m.b ) ) );`,tint:`vColor.rgb = color.rgb * mix( gc.rgb * 1.32, vec3( 0.62, 0.55, 0.16 ), 0.18 * ( 1.0 - ash ) ) * ( 0.92 + 0.3 * h1( b ) );`},{name:`flower`,prop:E(9,`#ffffff`),count:280,tile:62,scale:[.85,1.35],live:`float ash = ashOf( b ); alive = step( 0.56, n1( b * 0.13 + 50.0 ) ) * step( ash, 0.12 ) * step( m.b, 0.1 );`,tint:`float q = n1( b * 0.05 ); vec3 pet = q < 0.4 ? vec3( 1.0, 0.87, 0.62 ) : q < 0.62 ? vec3( 0.87, 0.32, 0.17 ) : vec3( 0.34, 0.69, 0.62 ); vColor.rgb = color.g > 0.8 ? color.rgb * pet : color.rgb;`},{name:`pebble`,prop:j(5),count:190,tile:62,scale:[.6,2.2],live:`float ash = ashOf( b ); alive = step( r, 0.75 );`,tint:`vColor.rgb = color.rgb * mix( vec3( 0.95, 0.92, 0.88 ), gc.rgb * 1.5, 0.45 + 0.35 * ash ) * ( 0.75 + 0.4 * h1( b ) );`},{name:`cinderweed`,prop:function(){let t=e(6),r=[0,1,2,3].map(e=>({a:e*1.7+t(),h:.34+t()*.3,o:.05+t()*.08})),i=(e,t)=>Math.max(0,t)*.22;return r.flatMap(({a:e,h:t,o:r},a)=>{let o=Math.sin(e),s=Math.cos(e),c=[o*r*3,t,s*r*3],l=[g(T([[o*r,-.04,s*r],[o*r*1.6,t*.6,s*r*1.6],c],[.02,.013,.007],3),{c:n.coal,sway:i,v:.1})];return a%2==0&&l.push(g(T([[c[0],c[1]-.02,c[2]],[c[0]*1.15,c[1]+.07,c[2]*1.15]],[.026,.003],4),{c:n.ember,glow:.8,sway:i,v:0})),l})}(),count:420,tile:62,scale:[.7,1.7],live:`float ash = ashOf( b ); alive = step( r, ( smoothstep( 0.45, 0.85, ash ) + smoothstep( 0.3, 0.6, m.b ) ) * smoothstep( 0.35, 0.65, n1( b * 0.11 ) ) );`,tint:``}],st=170,ct=104,lt=.012,ut=e=>Y(e.uniforms,ot,at);function Y(t,n,i){let o=new P,s=new ce,c=[];o.name=`foliage`;let d=e(31337),p=0,m=1,h=!0,g=[],_=e=>Math.max(1,Math.min(m,ct/e)),y=()=>{let e=g.shift();e.of<0?(e.crop.dispose(),Object.assign(e,e.plant(_(e.side)))):e.from.value=c[e.of].side*_(c[e.of].side)},b=[...n.map(e=>({k:e,of:-1})),...n.flatMap((e,t)=>e.far?[{k:{...e,name:`${e.name}-far`,count:e.far,tile:st,from:e.tile},of:t}]:[])];for(let{k:e,of:n}of b){let a={value:1},s={value:e.tile},p={value:e.from??0},m=v({key:`cover-${e.name}`,leafy:!0,patch:n=>{Object.assign(n.uniforms,t,{uFocus:J,uMuch:a,uTile:s,uFrom:p},u,r?{uGrass:f.uGrass}:{}),n.vertexShader=se(n.vertexShader).replace(`void main() {`,`${rt(e,i)}
void main() {`).replace(`#include <color_vertex>`,`#include <color_vertex>
${it(e)}`).replace(`#include <project_vertex>`,`vec3 wpos = mat3( instanceMatrix ) * transformed * vSpot.z${e.grass?` * vec3( uBlades.x, uGrass.x, uBlades.x )`:``} + vPos;
vec4 mvPosition = viewMatrix * vec4( wpos, 1.0 );
gl_Position = projectionMatrix * mvPosition;`).replace(`#include <worldpos_vertex>`,`vec4 worldPosition = vec4( wpos, 1.0 );`).replace(`vec3 wp = ( modelMatrix * instanceMatrix * vec4( transformed, 1.0 ) ).xyz;`,`vec3 wp = vPos + transformed;`),e.thin&&(n.fragmentShader=n.fragmentShader.replace(`#include <normal_fragment_begin>`,`float faceDirection = 1.0; vec3 normal = normalize( vNormal ); vec3 nonPerturbedNormal = normal;`))}});e.thin&&(m.side=2);let h=l(e.prop),g=t=>{let n=Math.round(e.count*t*t),r=s.value=e.tile*t,i=new Float32Array(n*4);for(let t=0;t<n;t++){let n=e.scale[0]+(e.scale[1]-e.scale[0])*d()**1.5;i.set([(d()-.5)*r,(d()-.5)*r,d()*6.283,n],t*4)}let a=oe(h,m,i,r,e.from?e.from*.33*.72:0,r*.49);return a.mesh.name=e.name,o.add(a.mesh),{crop:a,n}};c.push({...g(1),mat:m,k:1,now:-1,much:a,thin:e.thin===!0,of:n,side:e.tile,from:p,plant:g,geo:h})}return{object:o,update(e,t,n,r){if(J.value.set(e,t),s.look(e,t,r),h)for(;g.length;)y();else g.length&&y();h=!1;for(let e of c){let t=e.of<0?e.k:c[e.of].k*p;e.now=e.now<0?t:e.now+Math.max(-.012,Math.min(lt,t-e.now)),e.much.value=n*e.now*(e.thin?a():1),e.crop.show(Math.min(e.n,Math.round(e.n*e.much.value*1.1)),s)}},share(e,t){c[e].k=t},beyond(e){p=e},span(e){e!==m&&(m=e,g.length=0,g.push(...c))},dispose(){for(let e of c)e.crop.dispose(),e.geo.dispose(),e.mat.dispose()}}}var dt=`
varying vec3 vWorld;
varying vec3 vUp;
varying float vAsh;
varying vec3 vGround;
uniform sampler2D uMask;
uniform vec4 uRect;
vec4 maskAt( vec2 p ) { return texture2D( uMask, ( p - uRect.xy ) / uRect.zw ); }
`,X=`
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
`,en=`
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
  bool bank = min( vUp.y, side.y ) < ${p(`0.76`,`0.86`)};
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

  float road = ( 1.0 - m.r ) * 8.0, way = ${p(`wayShare( road, n )`,`1.0 - smoothstep( 1.75, 3.15, road )`)}, settled = smoothstep( ${p(`0.12, 0.78`,`0.22, 0.72`)}, m.g ), grade = m.a;
  ${r?`{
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
    float rut = ( 1.0 - smoothstep( ${p(`0.04, 0.50`,`0.10, 0.42`)}, abs( road - 0.92 - ( n - 0.5 ) * 0.5 ) ) ) * ( 1.0 - settled ) * ( 1.0 - smoothstep( 18.0, 50.0, dist ) );
    dirt *= 1.0 - ${p(`0.20`,`0.34`)} * rut;
    float t = surfEdge( s, soil, worn, ${p(`0.34`,`0.22`)} );
    Surf under = soil;
    float wet = 0.62 + 0.3 * rut;
    if ( grade > ${p(`0.36`,`0.5`)} ) {
      // Paving is the same stones, larger and better kept; soil swallows them where nobody sweeps.
      Surf stones = surfFlat( SURF_COBBLE, wp, grade > 0.84 ? ${p(`1.25`,`1.7`)} : 1.0 );
      vec3 st = mix( vec3( 0.178, 0.160, 0.136 ), vec3( 0.262, 0.238, 0.203 ), smoothstep( 0.6, 1.0, grade ) ) * ( 0.84 + 0.32 * wide );
      st = mix( st, st * vec3( 0.66, 0.62, 0.74 ), evil );
      float laid = smoothstep( ${p(`0.42, 0.66`,`0.5, 0.62`)}, grade + ${p(`( n - 0.5 ) * 0.16`,`0.0`)} ) * ( 1.0 - ${p(`0.5`,`0.8`)} * smoothstep( 0.62, 0.86, n ) ), up = surfEdge( soil, stones, ${p(`0.06 + 0.86`,`0.30 + 0.62`)} * laid, ${p(`0.36`,`0.10`)} );
      dirt = mix( dirt * ${p(`mix( 1.0, 0.86, smoothstep( 0.36, 0.60, grade ) )`,`0.8`)}, st, up ); under = surfOver( soil, stones, ${p(`0.06 + 0.86`,`0.30 + 0.62`)} * laid, ${p(`0.36`,`0.10`)} ); wet = mix( wet, 0.5, up );
    }
    col = mix( col, dirt, t ); s = surfOver( s, under, worn, ${p(`0.34`,`0.22`)} ); gloss = mix( gloss, wet, t );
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
  ${r?`
  #ifndef THRIFTY
  if ( uRained.x > 0.01 ) sPuddle = puddleAt( wp, max( way, settled ), vUp.y, dist );
  #endif`:``}
  sPos = vWorld; sSlope = s.slope * near_; sGloss = gloss;
}
`;function tn(e,t){return v({key:t?`ground-${t.key}`:`ground`,patch:n=>{t?.dim&&(n.uniforms.uDimMap=e.uniforms[t.dim.map],n.uniforms.uDim=t.dim.much),n.uniforms.uMask=e.uniforms.uMask,n.uniforms.uRect=e.uniforms.uRect,n.vertexShader=n.vertexShader.replace(`attribute vec3 aFx;`,`attribute vec3 aGround;
varying vec3 vWorld;
varying vec3 vUp;
varying float vAsh;
varying vec3 vGround;
const vec3 aFx = vec3( 0.0 );`).replace(`#include <project_vertex>`,`#include <project_vertex>
vWorld = position; vUp = normal; vAsh = aGround.x; vGround = aGround;`),t?.lamps&&(n.uniforms.uLampK=t.lamps),r&&t?.feet&&(n.uniforms.uFeet=e.uniforms.uFeet);let i=en.replace(`// LAMPWARM`,t?.lamps?`col.gb *= 1.0 - vec2( 0.10, 0.80 ) * clamp( vGround.z * uLampK * 0.55, 0.0, 1.0 );`:``).replace(`LAMPS`,t?.lamps?`uLampK`:`1.5`).replace(`KIND`,(t?.kind??0).toFixed(2)).replace(`BITE`,(t?.bite??1).toFixed(2)).replace(`WETNESS`,(1-(t?.dry??0)).toFixed(2)).replace(`// SOIL`,t?.soil??``).replace(`// FEET`,r&&t?.feet?X:``).replace(`// DIRT`,t?.dirt??``).replace(`// CRAG`,t?.crag??``).replace(`CRAG_AS`,`vec3( 1.0, ${(t?.bed?.[1]??1).toFixed(2)}, 1.0 )`).replace(`CRAG_TILE`,(t?.bed?.[0]??1.6).toFixed(2));n.fragmentShader=n.fragmentShader.replace(`void main() {`,`${dt}
${r?D+ue:``}
${r&&t?.feet?F:``}
${t?.dim?`uniform sampler2D uDimMap;
uniform vec2 uDim;`:``}${t?.lamps?`
uniform float uLampK;`:``}
void main() {`).replace(`#include <color_fragment>`,t?.dim?i.replace(`  sPos = vWorld;`,`  float dim_ = max( uDim.x, 0.5 * smoothstep( uDim.y - 9.0, uDim.y + 7.0, distance( vWorld, cameraPosition ) ) ); if ( dim_ > 0.0 ) diffuseColor.rgb *= 1.0 - dim_ * texture2D( uDimMap, ( wp - uRect.xy ) / uRect.zw ).b * vec3( 1.0, 0.92, 0.78 );
  sPos = vWorld;`):i)}})}function*nn(e){let{data:t,cols:n,rows:r}=e.field.grid(),{minX:a,minZ:o}=e.field.bounds,s=e.field.cell,c=new O,l=new O,u=new Float32Array(n*r*3),d=new Float32Array(n*r*3),f=new Float32Array(n*r*3),p=(e,i)=>t[Math.min(r-1,Math.max(0,i))*n+Math.min(n-1,Math.max(0,e))];for(let t=0;t<r;t++){for(let r=0;r<n;r++){let m=(t*n+r)*3,h=a+r*s,g=o+t*s,_=p(r-1,t)-p(r+1,t),v=p(r,t-1)-p(r,t+1),y=Math.hypot(_,2*s,v);u[m]=_/y,u[m+1]=2*s/y,u[m+2]=v/y,e.tone(h,g,c,l),e.bare(h,g,1-u[m+1],c),c.multiplyScalar(1+i(h,g,3)*.05).toArray(d,m),e.extra(h,g,f,m)}t%8==7&&(yield t/r)}return{normal:u,color:d,extra:f}}function rn(e,t,n,r,i,a,o){let{data:s,cols:c}=e.field.grid(),{minX:l,minZ:u}=e.field.bounds,d=e.field.cell,f=i/o,p=a/o,m=f+1,h=p+1,g=o>1?(f+p)*2:0,_=m*h+g,v=new Float32Array(_*3),y=new Float32Array(_*3),b=new Float32Array(_*3),x=new Float32Array(_*3),S=[],C=(e,n,r,i)=>{let a=(r*c+n)*3,o=e*3;v[o]=l+n*d,v[o+1]=s[r*c+n]-i,v[o+2]=u+r*d;for(let e=0;e<3;e++)y[o+e]=t.normal[a+e],b[o+e]=t.color[a+e],x[o+e]=t.extra[a+e]};for(let e=0;e<h;e++)for(let t=0;t<m;t++)C(e*m+t,n+t*o,r+e*o,0);for(let e=0;e<p;e++)for(let t=0;t<f;t++){let n=e*m+t,r=n+1,i=n+m,a=i+1;S.push(n,a,r,n,i,a)}if(g){let e=[];for(let t=0;t<f;t++)e.push(t);for(let t=0;t<p;t++)e.push(t*m+f);for(let t=f;t>0;t--)e.push(p*m+t);for(let t=p;t>0;t--)e.push(t*m);e.forEach((e,t)=>C(m*h+t,n+e%m*o,r+Math.floor(e/m)*o,2.2)),e.forEach((t,n)=>{let r=(n+1)%e.length,i=e[r],a=m*h+n,o=m*h+r;S.push(t,i,o,t,o,a)})}let w=new N;return w.setAttribute(`position`,new A(v,3)),w.setAttribute(`normal`,new A(y,3)),w.setAttribute(`color`,new A(b,3)),w.setAttribute(`aGround`,new A(x,3)),w.setIndex(S),w.computeBoundingSphere(),w}function*an(e,t){let n=new P,r=tn(e,t.paint),{minX:i,minZ:a}=t.field.bounds,o=t.field.cell,s;n.name=`ground`;for(let e=nn(t);;){let t=e.next();if(t.done){s=t.value;break}yield t.value*.6}let l=[],u=t.cols.length*t.rows.length,d=0;for(let e of t.rows){let f=0;for(let p of t.cols){let m=[];for(let[i,[a]]of t.lods.entries()){let o=new c(rn(t,s,f,d,p,e,a),r);o.receiveShadow=!0,o.matrixAutoUpdate=!1,o.name=`terrain`,n.add(o),m.push(o),yield .6+.4*(l.length+(i+1)/t.lods.length)/u}l.push({levels:m,x0:i+f*o,x1:i+(f+p)*o,z0:a+d*o,z1:a+(d+e)*o}),f+=p}d+=e}return{object:n,refresh(e,n,r=1){for(let i of l){let a=h(Math.max(i.x0-e,0,e-i.x1),Math.max(i.z0-n,0,n-i.z1)),o=0;for(;o+1<t.lods.length&&a>=t.lods[o][1]*r;)o++;for(let e=0;e<i.levels.length;e++)i.levels[e].visible=e===o}},dispose(){for(let e of l)for(let t of e.levels)t.geometry.dispose();r.dispose()}}}var Z=(e,t,n)=>Math.hypot(Math.max(e.minX-t,0,t-e.maxX),Math.max(e.minZ-n,0,n-e.maxZ));function*on({bounds:e,extent:t,height:n,paint:r,cell:a=10}){let o=(e,n)=>{let r=[],i=Math.round((n-e)/a);for(let t=0;t<=i;t++)r.push(e+(n-e)*t/i);for(let i=8,a=e,o=n;o<n+t;i=Math.min(24,i*1.2))a-=i,o+=i,r.unshift(a),r.push(o);return r},s=o(e.minX,e.maxX),c=o(e.minZ,e.maxZ),l=(t,r)=>{let a=s[t],o=c[r],l=Z(e,a,o);if(l>4){let e=Math.min(9,l*.3);a+=i(a,o,1)*e,o+=i(s[t],o,2)*e}return[a,n(a,o),o]},u=(e,t,n,r)=>e>=n-.01&&t<=r+.01,d=s.length,f=c.length,p=new O,m=new Float32Array(d*f*3),h=new Float32Array(d*f*3),g=new Float32Array(d*f*3);for(let e=0;e<f;e++){for(let t=0;t<d;t++)m.set(l(t,e),(e*d+t)*3);e%8==7&&(yield .4*e/f)}let v=[],y=(e.minX+e.maxX)/2;for(let t=0;t+1<f;t++)for(let n=0;n+1<d;n++){let r=t*d+n,a=r+1,o=r+d,l=o+1,f=i(s[n],c[t],4)>0?[r,o,l,r,l,a]:[r,o,a,a,o,l];for(let e=0;e<6;e+=3){let t=f[e]*3,n=f[e+1]*3,r=f[e+2]*3,i=m[n]-m[t],a=m[n+1]-m[t+1],o=m[n+2]-m[t+2],s=m[r]-m[t],c=m[r+1]-m[t+1],l=m[r+2]-m[t+2];for(let e of[t,n,r])h[e]+=a*l-o*c,h[e+1]+=o*s-i*l,h[e+2]+=i*c-a*s}u(s[n],s[n+1],e.minX,e.maxX)&&u(c[t],c[t+1],e.minZ,e.maxZ)||v.push([c[t+1]<=e.minZ+.01?`n`:c[t]>=e.maxZ-.01?`s`:s[n]<y?`w`:`e`,f])}yield .5;for(let e=0;e<d*f;e++){let t=e*3,n=Math.hypot(h[t],h[t+1],h[t+2])||1;h[t]/=n,h[t+1]/=n,h[t+2]/=n,r(m[t],m[t+1],m[t+2],1-h[t+1],p),p.multiplyScalar(1+i(m[t],m[t+2],3)*.06).toArray(g,t),e%(d*12)==0&&(yield .5+.3*e/(d*f))}let b=[];for(let e of[`n`,`s`,`w`,`e`]){let t=new Map,n=[],r=[],i=[],a=[];for(let[o,s]of v)if(o===e)for(let e of s){let o=t.get(e);if(o===void 0){o=t.size,t.set(e,o);let n=e*3;r.push(m[n],m[n+1],m[n+2]),i.push(h[n],h[n+1],h[n+2]),a.push(g[n],g[n+1],g[n+2])}n.push(o)}let o=new N;o.setAttribute(`position`,new _(r,3)),o.setAttribute(`normal`,new _(i,3)),o.setAttribute(`color`,new _(a,3)),o.setAttribute(`aFx`,new A(new Float32Array(r.length),3)),o.setIndex(n),o.computeBoundingSphere(),b.push([e,o]),yield .8+.05*b.length}return b}var sn=3,Q=new Map;function $(e,t){let n=`${e}:${t}`,r=Q.get(n);return r||(r=l(e===`pine`?w(te,500+t):M(e===`broad`?ne:e===`autumn`?S:C,520+t,e===`snag`)),Q.set(n,r)),r}function cn(e){let t=e.map(e=>$(e.kind,e.look%sn)),n=t[0]??$(`broad`,0),r=Object.keys(n.attributes),i=0,a=0;for(let e of t)i+=e.getAttribute(`position`).count,a+=e.index.count;let o=new N,s=new Uint32Array(a),c=r.map(e=>{let t=n.getAttribute(e);return{n:e,size:t.itemSize,data:new Float32Array(i*t.itemSize)}}),l=0,u=0;e.forEach((e,n)=>{let r=t[n],i=r.getAttribute(`position`).count,a=Math.cos(e.yaw),o=Math.sin(e.yaw);for(let{n:t,size:n,data:s}of c){let c=r.getAttribute(t),u=l*n;if(t!==`position`&&t!==`normal`){s.set(c.array,u);continue}let d=t===`position`?e.scale:1,f=c.array;for(let n=0;n<i*3;n+=3){let r=f[n]*d,i=f[n+2]*d;s[u+n]=r*a+i*o,s[u+n+1]=f[n+1]*d,s[u+n+2]=i*a-r*o,t===`position`&&(s[u+n]+=e.x,s[u+n+1]+=e.y,s[u+n+2]+=e.z)}}let d=r.index.array;for(let e=0;e<d.length;e++)s[u+e]=d[e]+l;l+=i,u+=d.length});for(let{n:e,size:t,data:n}of c)o.setAttribute(e,new A(n,t));return o.setIndex(new A(s,1)),o.computeBoundingSphere(),o}export{Y as a,nt as c,an as i,U as l,Z as n,ut as o,on as r,H as s,cn as t,q as u};