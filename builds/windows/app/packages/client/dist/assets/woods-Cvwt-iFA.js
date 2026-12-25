import{$o as e}from"./icons-B2r83FkU.js";import{$t as t,A as n,C as r,Cr as i,Dr as a,Jt as o,Kt as s,Ln as c,Mn as l,Rn as u,Rr as d,Sr as f,Xt as p,Y as m,Yr as h,Yt as g,Zt as _,bn as v,dn as y,en as b,gr as x,ir as S,j as C,li as w,mr as T,or as E,pn as D,pr as O,qn as k,qt as ee,rr as A,sr as j,tn as te,ui as M,un as N,vn as P,yn as F,zn as ne,zr as I}from"./index-DmiCtqxh.js";import{n as L,t as re}from"./crop-gATRdS3O.js";import{c as ie,t as ae}from"./feet-CuNDMJxW.js";import{t as oe}from"./quickBatch-Do58879h.js";var R=new Map,z=new Map;function*B(e,t){let[n,r]=e.split(`:`),i=m[n],a=Number(r)+3,o=i.build(Number(r),0,!0);yield;let s=yield*N(o,n,t,a,0),c=i.build(Number(r),1);yield;let l=yield*N(c,n,t,a,1),u=[];for(let e of[s.prop,l.prop]){let t=v(e,160);for(let e=t();;e=t())if(yield,e){u.push(e);break}}return{near:u[0],far:u[1],plume:s.plume}}var V=2,H=new Map;function U(e,t,n){let r=`${e}:${t}`,i=z.get(r);if(i)return i;let a=H.get(r);a||(a=B(e,t),H.set(r,a));for(let e=a.next(),t=performance.now()+V;;e=a.next()){if(e.done)return H.delete(r),z.set(r,e.value),e.value;if(!n&&performance.now()>t)return null}}var W=2.65;function*G(e){let t=new Map;for(let[n,r]of e.entries()){let i=m[r];for(let a=0;a<i.variants;a++){let o=`${r}:${a}`,s=R.get(o);if(!s){let t=F(i.build(a,0));yield(n+(a+.5)/i.variants)/e.length,s={near:t,far:F(i.build(a,1)),plume:i.plume?.(a)??null},R.set(o,s),yield(n+(a+1)/i.variants)/e.length}t.set(o,s)}}return t}var K=new d,q=new M,se=new h,ce=new M,le=new f(0,0,0,`YXZ`),ue=(e,t,n=0)=>r(J(e,t,n));function*J(e,t,n=0){let r=yield*G(t),i=0,a=0;for(let e of r.values())for(let t of[e.near,e.far])i+=t.getAttribute(`position`).count,a+=t.index.count;let o=new oe(e,Math.ceil(i*(1+n)),Math.ceil(a*(1+n)),ne());o.name=`world`,o.customDepthMaterial=u(),o.castShadow=o.receiveShadow=!0;let s=new Map;for(let[e,t]of r)s.set(e,{near:o.addGeometry(t.near),far:o.addGeometry(t.far),plume:t.plume}),s.size%12==0&&(yield s.size/r.size);for(let e of s.values())o.rougher.set(e.near,e.far);let c=(e,t)=>t?`${e}:${t}`:e,l=(e,t,n)=>{if(s.has(c(e,t)))return;let r=U(e,t,n);if(!r)return;let i=r.near.getAttribute(`position`).count+r.far.getAttribute(`position`).count,a=r.near.index.count+r.far.index.count,l=o.unusedVertexCount>=i&&o.unusedIndexCount>=a;s.set(c(e,t),l?{near:o.addGeometry(r.near),far:o.addGeometry(r.far),plume:r.plume}:s.get(c(e,t-1))??s.get(e))},d=new Set,f=0,p=0,m=e=>{let t=y(e.x-f,e.z-p),n=e.shown===1?5:0,r=t>e.hide?0:t<e.lod+n?1:2;r!==e.shown&&(r===0!=(e.shown===0)&&o.setVisibleAt(e.id,r!==0),r&&o.setGeometryIdAt(e.id,r===1?e.near:e.far),e.shown=r)},h=(e,t,n,r,i)=>{e.id<0||(K.compose(q.set(e.x,e.y-r,e.z),se.setFromEuler(le.set(i,e.yaw,i*.6)),ce.set(e.sx*n,Math.max(.001,e.sy*t),e.sz*n)),(e.lx||e.lz)&&(K.elements[4]+=e.lx*e.sy,K.elements[6]+=e.lz*e.sy),o.setMatrixAt(e.id,K,e))};return{mesh:o,items:d,pose:h,prepare:(e,t)=>l(e,t,!1),has:(e,t)=>s.has(c(e,t)),wound(e,t){if(e.id<0)return;l(e.key,t,!0);let n=s.get(c(e.key,t));e.near=n.near,e.far=n.far,e.plume=n.plume,e.harm=t,e.shown&&o.setGeometryIdAt(e.id,e.shown===1?e.near:e.far)},add(e,t,n,r,i,a,c,l,u,f,p,g,_){let v=`${e}:${t}`,y=s.get(v),b={id:o.addInstance(y.far),near:y.near,far:y.far,x:n,y:r,z:i,yaw:a,sx:c,sy:l,sz:u,gx:g?.gx??0,gz:g?.gz??0,lx:_?.[0]??0,lz:_?.[1]??0,lod:f,hide:p,shown:2,plume:y.plume,key:v,harm:0,quiet:!1};return d.add(b),h(b,1,1,0,0),m(b),b},lean(e,t,n){e.right=t,e.front=n;let r=Math.cos(e.yaw),i=Math.sin(e.yaw);e.gx=t*r+n*i,e.gz=n*r-t*i,h(e,1,1,0,0)},remove(e){e.id<0||(o.deleteInstance(e.id),d.delete(e),e.id=-1)},refresh(e,t){f=e,p=t;for(let e of d)m(e)},stats:()=>[...r].map(([e,t])=>[e,t.near.index.count/3,t.far.index.count/3]),dispose(){o.dispose(),d.clear()}}}var Y={value:new w},de=(e,t)=>`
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
`,et=e=>`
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
`,tt=`float ashOf( vec2 p ) { float w = sin( p.x * 0.045 + 0.9 ) * 14.0 + sin( p.x * 0.013 - p.y * 0.02 ) * 12.0; return 1.0 - smoothstep( -95.0, 5.0, p.y + w ); }`,nt=[{name:`grass`,prop:b(3,.46,4),count:3500,tile:62,scale:[.75,1.6],live:`float ash = ashOf( b ); alive = step( r, gc.a * ( 1.0 - smoothstep( 0.25, 0.4, m.b ) ) );`,tint:`vColor.rgb = color.rgb * mix( gc.rgb * 1.32, vec3( 0.62, 0.55, 0.16 ), 0.18 * ( 1.0 - ash ) ) * ( 0.92 + 0.3 * h1( b ) );`},{name:`flower`,prop:t(9,`#ffffff`),count:280,tile:62,scale:[.85,1.35],live:`float ash = ashOf( b ); alive = step( 0.56, n1( b * 0.13 + 50.0 ) ) * step( ash, 0.12 ) * step( m.b, 0.1 );`,tint:`float q = n1( b * 0.05 ); vec3 pet = q < 0.4 ? vec3( 1.0, 0.87, 0.62 ) : q < 0.62 ? vec3( 0.87, 0.32, 0.17 ) : vec3( 0.34, 0.69, 0.62 ); vColor.rgb = color.g > 0.8 ? color.rgb * pet : color.rgb;`},{name:`pebble`,prop:te(5),count:190,tile:62,scale:[.6,2.2],live:`float ash = ashOf( b ); alive = step( r, 0.75 );`,tint:`vColor.rgb = color.rgb * mix( vec3( 0.95, 0.92, 0.88 ), gc.rgb * 1.5, 0.45 + 0.35 * ash ) * ( 0.75 + 0.4 * h1( b ) );`},{name:`cinderweed`,prop:function(){let t=e(6),n=[0,1,2,3].map(e=>({a:e*1.7+t(),h:.34+t()*.3,o:.05+t()*.08})),r=(e,t)=>Math.max(0,t)*.22;return n.flatMap(({a:e,h:t,o:n},i)=>{let a=Math.sin(e),o=Math.cos(e),s=[a*n*3,t,o*n*3],c=[P(l([[a*n,-.04,o*n],[a*n*1.6,t*.6,o*n*1.6],s],[.02,.013,.007],3),{c:j.coal,sway:r,v:.1})];return i%2==0&&c.push(P(l([[s[0],s[1]-.02,s[2]],[s[0]*1.15,s[1]+.07,s[2]*1.15]],[.026,.003],4),{c:j.ember,glow:.8,sway:r,v:0})),c})}(),count:420,tile:62,scale:[.7,1.7],live:`float ash = ashOf( b ); alive = step( r, ( smoothstep( 0.45, 0.85, ash ) + smoothstep( 0.3, 0.6, m.b ) ) * smoothstep( 0.35, 0.65, n1( b * 0.11 ) ) );`,tint:``}],rt=e=>X(e.uniforms,nt,tt);function X(t,r,i){let o=new a,s=new re,l=[];o.name=`foliage`;let u=e(31337),f=new d,p=new h,m=new M(0,1,0),g=new M,_=new M;for(let e of r){let n=c({key:`cover-${e.name}`,leafy:!0,patch:n=>{Object.assign(n.uniforms,t,{uFocus:Y},C,A?{uGrass:E.uGrass}:{}),n.vertexShader=n.vertexShader.replace(`void main() {`,`${de(e,i)}
void main() {`).replace(`#include <color_vertex>`,`#include <color_vertex>
${et(e)}`).replace(`#include <project_vertex>`,`vec3 wpos = mat3( instanceMatrix ) * transformed * vSpot.z${e.grass?` * vec3( uBlades.x, uGrass.x, uBlades.x )`:``} + vPos;
vec4 mvPosition = viewMatrix * vec4( wpos, 1.0 );
gl_Position = projectionMatrix * mvPosition;`).replace(`#include <worldpos_vertex>`,`vec4 worldPosition = vec4( wpos, 1.0 );`).replace(`vec3 wp = ( modelMatrix * instanceMatrix * vec4( transformed, 1.0 ) ).xyz;`,`vec3 wp = vPos + transformed;`),e.thin&&(n.fragmentShader=n.fragmentShader.replace(`#include <normal_fragment_begin>`,`float faceDirection = 1.0; vec3 normal = normalize( vNormal ); vec3 nonPerturbedNormal = normal;`))}});e.thin&&(n.side=2);let r=new Float32Array(e.count*16);for(let t=0;t<e.count;t++){let n=e.scale[0]+(e.scale[1]-e.scale[0])*u()**1.5;f.compose(g.set((u()-.5)*e.tile,0,(u()-.5)*e.tile),p.setFromAxisAngle(m,u()*6.283),_.setScalar(n)).toArray(r,t*16)}let a=L(F(e.prop),n,r,e.tile,0,e.tile*.49);a.mesh.name=e.name,o.add(a.mesh),l.push({crop:a,mat:n,n:e.count,k:1,thin:e.thin===!0})}return{object:o,update(e,t,r,i){Y.value.set(e,t),s.look(e,t,i);for(let e of l)e.crop.show(Math.round(e.n*r*e.k*(e.thin?n():1)),s)},share(e,t){l[e].k=t},dispose(){for(let e of l)e.crop.mesh.geometry.dispose(),e.crop.mesh.dispose(),e.mat.dispose()}}}var it=`
varying vec3 vWorld;
varying vec3 vUp;
varying float vAsh;
varying vec3 vGround;
uniform sampler2D uMask;
uniform vec4 uRect;
vec4 maskAt( vec2 p ) { return texture2D( uMask, ( p - uRect.xy ) / uRect.zw ); }
`,at=`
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
`,ot=`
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
  bool bank = min( vUp.y, side.y ) < ${S(`0.76`,`0.86`)};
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

  float road = ( 1.0 - m.r ) * 8.0, way = ${S(`wayShare( road, n )`,`1.0 - smoothstep( 1.75, 3.15, road )`)}, settled = smoothstep( ${S(`0.12, 0.78`,`0.22, 0.72`)}, m.g ), grade = m.a;
  ${A?`{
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
    float rut = ( 1.0 - smoothstep( ${S(`0.04, 0.50`,`0.10, 0.42`)}, abs( road - 0.92 - ( n - 0.5 ) * 0.5 ) ) ) * ( 1.0 - settled ) * ( 1.0 - smoothstep( 18.0, 50.0, dist ) );
    dirt *= 1.0 - ${S(`0.20`,`0.34`)} * rut;
    float t = surfEdge( s, soil, worn, ${S(`0.34`,`0.22`)} );
    Surf under = soil;
    float wet = 0.62 + 0.3 * rut;
    if ( grade > ${S(`0.36`,`0.5`)} ) {
      // Paving is the same stones, larger and better kept; soil swallows them where nobody sweeps.
      Surf stones = surfFlat( SURF_COBBLE, wp, grade > 0.84 ? ${S(`1.25`,`1.7`)} : 1.0 );
      vec3 st = mix( vec3( 0.178, 0.160, 0.136 ), vec3( 0.262, 0.238, 0.203 ), smoothstep( 0.6, 1.0, grade ) ) * ( 0.84 + 0.32 * wide );
      st = mix( st, st * vec3( 0.66, 0.62, 0.74 ), evil );
      float laid = smoothstep( ${S(`0.42, 0.66`,`0.5, 0.62`)}, grade + ${S(`( n - 0.5 ) * 0.16`,`0.0`)} ) * ( 1.0 - ${S(`0.5`,`0.8`)} * smoothstep( 0.62, 0.86, n ) ), up = surfEdge( soil, stones, ${S(`0.06 + 0.86`,`0.30 + 0.62`)} * laid, ${S(`0.36`,`0.10`)} );
      dirt = mix( dirt * ${S(`mix( 1.0, 0.86, smoothstep( 0.36, 0.60, grade ) )`,`0.8`)}, st, up ); under = surfOver( soil, stones, ${S(`0.06 + 0.86`,`0.30 + 0.62`)} * laid, ${S(`0.36`,`0.10`)} ); wet = mix( wet, 0.5, up );
    }
    col = mix( col, dirt, t ); s = surfOver( s, under, worn, ${S(`0.34`,`0.22`)} ); gloss = mix( gloss, wet, t );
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
  ${A?`if ( uRained.x > 0.01 ) sPuddle = puddleAt( wp, max( way, settled ), vUp.y, dist );`:``}
  sPos = vWorld; sSlope = s.slope * near_; sGloss = gloss;
}
`;function st(e,t){return c({key:t?`ground-${t.key}`:`ground`,patch:n=>{t?.dim&&(n.uniforms.uDimMap=e.uniforms[t.dim.map],n.uniforms.uDim=t.dim.much),n.uniforms.uMask=e.uniforms.uMask,n.uniforms.uRect=e.uniforms.uRect,n.vertexShader=n.vertexShader.replace(`attribute vec3 aFx;`,`attribute vec3 aGround;
varying vec3 vWorld;
varying vec3 vUp;
varying float vAsh;
varying vec3 vGround;
const vec3 aFx = vec3( 0.0 );`).replace(`#include <project_vertex>`,`#include <project_vertex>
vWorld = position; vUp = normal; vAsh = aGround.x; vGround = aGround;`),t?.lamps&&(n.uniforms.uLampK=t.lamps),A&&t?.feet&&(n.uniforms.uFeet=e.uniforms.uFeet);let r=ot.replace(`// LAMPWARM`,t?.lamps?`col.gb *= 1.0 - vec2( 0.10, 0.80 ) * clamp( vGround.z * uLampK * 0.55, 0.0, 1.0 );`:``).replace(`LAMPS`,t?.lamps?`uLampK`:`1.5`).replace(`KIND`,(t?.kind??0).toFixed(2)).replace(`BITE`,(t?.bite??1).toFixed(2)).replace(`WETNESS`,(1-(t?.dry??0)).toFixed(2)).replace(`// SOIL`,t?.soil??``).replace(`// FEET`,A&&t?.feet?at:``).replace(`// DIRT`,t?.dirt??``).replace(`// CRAG`,t?.crag??``).replace(`CRAG_AS`,`vec3( 1.0, ${(t?.bed?.[1]??1).toFixed(2)}, 1.0 )`).replace(`CRAG_TILE`,(t?.bed?.[0]??1.6).toFixed(2));n.fragmentShader=n.fragmentShader.replace(`void main() {`,`${it}
${A?k+ie:``}
${A&&t?.feet?ae:``}
${t?.dim?`uniform sampler2D uDimMap;
uniform float uDim;`:``}${t?.lamps?`
uniform float uLampK;`:``}
void main() {`).replace(`#include <color_fragment>`,t?.dim?r.replace(`  sPos = vWorld;`,`  if ( uDim > 0.0 ) diffuseColor.rgb *= 1.0 - uDim * texture2D( uDimMap, ( wp - uRect.xy ) / uRect.zw ).b * vec3( 1.0, 0.92, 0.78 );
  sPos = vWorld;`):r)}})}function*ct(e){let{data:t,cols:n,rows:r}=e.field.grid(),{minX:i,minZ:a}=e.field.bounds,o=e.field.cell,s=new x,c=new x,l=new Float32Array(n*r*3),u=new Float32Array(n*r*3),d=new Float32Array(n*r*3),f=(e,i)=>t[Math.min(r-1,Math.max(0,i))*n+Math.min(n-1,Math.max(0,e))];for(let t=0;t<r;t++){for(let r=0;r<n;r++){let p=(t*n+r)*3,m=i+r*o,h=a+t*o,g=f(r-1,t)-f(r+1,t),_=f(r,t-1)-f(r,t+1),v=Math.hypot(g,2*o,_);l[p]=g/v,l[p+1]=2*o/v,l[p+2]=_/v,e.tone(m,h,s,c),e.bare(m,h,1-l[p+1],s),s.multiplyScalar(1+D(m,h,3)*.05).toArray(u,p),e.extra(m,h,d,p)}t%8==7&&(yield t/r)}return{normal:l,color:u,extra:d}}function lt(e,t,n,r,i,a,o){let{data:s,cols:c}=e.field.grid(),{minX:l,minZ:u}=e.field.bounds,d=e.field.cell,f=i/o,p=a/o,m=f+1,h=p+1,g=o>1?(f+p)*2:0,_=m*h+g,v=new Float32Array(_*3),y=new Float32Array(_*3),b=new Float32Array(_*3),x=new Float32Array(_*3),S=[],C=(e,n,r,i)=>{let a=(r*c+n)*3,o=e*3;v[o]=l+n*d,v[o+1]=s[r*c+n]-i,v[o+2]=u+r*d;for(let e=0;e<3;e++)y[o+e]=t.normal[a+e],b[o+e]=t.color[a+e],x[o+e]=t.extra[a+e]};for(let e=0;e<h;e++)for(let t=0;t<m;t++)C(e*m+t,n+t*o,r+e*o,0);for(let e=0;e<p;e++)for(let t=0;t<f;t++){let n=e*m+t,r=n+1,i=n+m,a=i+1;S.push(n,a,r,n,i,a)}if(g){let e=[];for(let t=0;t<f;t++)e.push(t);for(let t=0;t<p;t++)e.push(t*m+f);for(let t=f;t>0;t--)e.push(p*m+t);for(let t=p;t>0;t--)e.push(t*m);e.forEach((e,t)=>C(m*h+t,n+e%m*o,r+Math.floor(e/m)*o,2.2)),e.forEach((t,n)=>{let r=(n+1)%e.length,i=e[r],a=m*h+n,o=m*h+r;S.push(t,i,o,t,o,a)})}let w=new T;return w.setAttribute(`position`,new O(v,3)),w.setAttribute(`normal`,new O(y,3)),w.setAttribute(`color`,new O(b,3)),w.setAttribute(`aGround`,new O(x,3)),w.setIndex(S),w.computeBoundingSphere(),w}function*ut(e,t){let n=new a,r=st(e,t.paint),{minX:i,minZ:o}=t.field.bounds,s=t.field.cell,c;n.name=`ground`;for(let e=ct(t);;){let t=e.next();if(t.done){c=t.value;break}yield t.value*.6}let l=[],u=t.cols.length*t.rows.length,d=0;for(let e of t.rows){let a=0;for(let f of t.cols){let p=[];for(let[i,[o]]of t.lods.entries()){let s=new I(lt(t,c,a,d,f,e,o),r);s.receiveShadow=!0,s.matrixAutoUpdate=!1,s.name=`terrain`,n.add(s),p.push(s),yield .6+.4*(l.length+(i+1)/t.lods.length)/u}l.push({levels:p,x0:i+a*s,x1:i+(a+f)*s,z0:o+d*s,z1:o+(d+e)*s}),a+=f}d+=e}return{object:n,refresh(e,n){for(let r of l){let i=y(Math.max(r.x0-e,0,e-r.x1),Math.max(r.z0-n,0,n-r.z1)),a=0;for(;a+1<t.lods.length&&i>=t.lods[a][1];)a++;for(let e=0;e<r.levels.length;e++)r.levels[e].visible=e===a}},dispose(){for(let e of l)for(let t of e.levels)t.geometry.dispose();r.dispose()}}}var Z=(e,t,n)=>Math.hypot(Math.max(e.minX-t,0,t-e.maxX),Math.max(e.minZ-n,0,n-e.maxZ));function*dt({bounds:e,extent:t,height:n,paint:r,cell:a=10}){let o=(e,n)=>{let r=[],i=Math.round((n-e)/a);for(let t=0;t<=i;t++)r.push(e+(n-e)*t/i);for(let i=8,a=e,o=n;o<n+t;i=Math.min(24,i*1.2))a-=i,o+=i,r.unshift(a),r.push(o);return r},s=o(e.minX,e.maxX),c=o(e.minZ,e.maxZ),l=(t,r)=>{let i=s[t],a=c[r],o=Z(e,i,a);if(o>4){let e=Math.min(9,o*.3);i+=D(i,a,1)*e,a+=D(s[t],a,2)*e}return[i,n(i,a),a]},u=(e,t,n,r)=>e>=n-.01&&t<=r+.01,d=s.length,f=c.length,p=new x,m=new Float32Array(d*f*3),h=new Float32Array(d*f*3),g=new Float32Array(d*f*3);for(let e=0;e<f;e++){for(let t=0;t<d;t++)m.set(l(t,e),(e*d+t)*3);e%8==7&&(yield .4*e/f)}let _=[],v=(e.minX+e.maxX)/2;for(let t=0;t+1<f;t++)for(let n=0;n+1<d;n++){let r=t*d+n,i=r+1,a=r+d,o=a+1,l=D(s[n],c[t],4)>0?[r,a,o,r,o,i]:[r,a,i,i,a,o];for(let e=0;e<6;e+=3){let t=l[e]*3,n=l[e+1]*3,r=l[e+2]*3,i=m[n]-m[t],a=m[n+1]-m[t+1],o=m[n+2]-m[t+2],s=m[r]-m[t],c=m[r+1]-m[t+1],u=m[r+2]-m[t+2];for(let e of[t,n,r])h[e]+=a*u-o*c,h[e+1]+=o*s-i*u,h[e+2]+=i*c-a*s}u(s[n],s[n+1],e.minX,e.maxX)&&u(c[t],c[t+1],e.minZ,e.maxZ)||_.push([c[t+1]<=e.minZ+.01?`n`:c[t]>=e.maxZ-.01?`s`:s[n]<v?`w`:`e`,l])}yield .5;for(let e=0;e<d*f;e++){let t=e*3,n=Math.hypot(h[t],h[t+1],h[t+2])||1;h[t]/=n,h[t+1]/=n,h[t+2]/=n,r(m[t],m[t+1],m[t+2],1-h[t+1],p),p.multiplyScalar(1+D(m[t],m[t+2],3)*.06).toArray(g,t),e%(d*12)==0&&(yield .5+.3*e/(d*f))}let y=[];for(let e of[`n`,`s`,`w`,`e`]){let t=new Map,n=[],r=[],a=[],o=[];for(let[i,s]of _)if(i===e)for(let e of s){let i=t.get(e);if(i===void 0){i=t.size,t.set(e,i);let n=e*3;r.push(m[n],m[n+1],m[n+2]),a.push(h[n],h[n+1],h[n+2]),o.push(g[n],g[n+1],g[n+2])}n.push(i)}let s=new T;s.setAttribute(`position`,new i(r,3)),s.setAttribute(`normal`,new i(a,3)),s.setAttribute(`color`,new i(o,3)),s.setAttribute(`aFx`,new O(new Float32Array(r.length),3)),s.setIndex(n),s.computeBoundingSphere(),y.push([e,s]),yield .8+.05*y.length}return y}var en=3,Q=new Map;function $(e,t){let n=`${e}:${t}`,r=Q.get(n);return r||(r=F(e===`pine`?p(ee,500+t):_(e===`broad`?o:e===`autumn`?s:g,520+t,e===`snag`)),Q.set(n,r)),r}function tn(e){let t=e.map(e=>$(e.kind,e.look%en)),n=t[0]??$(`broad`,0),r=Object.keys(n.attributes),i=0,a=0;for(let e of t)i+=e.getAttribute(`position`).count,a+=e.index.count;let o=new T,s=new Uint32Array(a),c=r.map(e=>{let t=n.getAttribute(e);return{n:e,size:t.itemSize,data:new Float32Array(i*t.itemSize)}}),l=0,u=0;e.forEach((e,n)=>{let r=t[n],i=r.getAttribute(`position`).count,a=Math.cos(e.yaw),o=Math.sin(e.yaw);for(let{n:t,size:n,data:s}of c){let c=r.getAttribute(t),u=l*n;if(t!==`position`&&t!==`normal`){s.set(c.array,u);continue}let d=t===`position`?e.scale:1,f=c.array;for(let n=0;n<i*3;n+=3){let r=f[n]*d,i=f[n+2]*d;s[u+n]=r*a+i*o,s[u+n+1]=f[n+1]*d,s[u+n+2]=i*a-r*o,t===`position`&&(s[u+n]+=e.x,s[u+n+1]+=e.y,s[u+n+2]+=e.z)}}let d=r.index.array;for(let e=0;e<d.length;e++)s[u+e]=d[e]+l;l+=i,u+=d.length});for(let{n:e,size:t,data:n}of c)o.setAttribute(e,new O(n,t));return o.setIndex(new O(s,1)),o.computeBoundingSphere(),o}export{X as a,ue as c,ut as i,G as l,Z as n,rt as o,dt as r,W as s,tn as t,J as u};