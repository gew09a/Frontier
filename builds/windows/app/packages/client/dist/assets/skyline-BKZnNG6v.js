import{lt as e,za as t}from"./icons-CtD0cJNT.js";import{Gr as n,Jr as r,Oi as i,Pn as a,Pr as o,Vr as s,Xn as c,bi as l,er as u,et as d,hn as f,ki as p,qr as ee,ri as m,rr as h,zr as te}from"./index-dushP23d.js";var g=new Map,_=0,v={set(e){g.clear();for(let t of e)g.set(t.def.id,t);_++},changed(){_++},clear(){g.clear(),_++}},y={watch:{h:190,w:9,soot:.78,light:17,up:11,far:.75},camp:{h:80,w:6,soot:.3,light:13,up:1.5,far:1},toll:{h:70,w:5,soot:.35,light:11,up:2,far:1},works:{h:170,w:15,soot:.85,light:22,up:6,far:.85},fort:{h:240,w:17,soot:.7,light:34,up:8,far:.75},stronghold:{h:420,w:34,soot:.85,light:64,up:16,far:.65},kiln:{h:3200,w:250,soot:1,light:2300,up:260,far:.34,over:-155}},b=16,ne=48,x=18,re=`
attribute vec4 aFoot; // where it comes out, and a seed
attribute vec4 aForm; // height, width, soot, 1 = the light and not the smoke
attribute vec3 aMore; // how much of it there is, how much of the haze it feels, whether clouds lie over it
varying vec3 vAt;
varying vec2 vP;
varying float vRise;
flat varying vec4 vForm;
flat varying vec4 vMore;
uniform float uTime;

void squeeze( float d ) { if ( d > 300.0 ) { float z0 = ( - projectionMatrix[2][2] * 300.0 + projectionMatrix[3][2] ) / 300.0; gl_Position.z = gl_Position.w * ( z0 + ( 0.99999 - z0 ) * min( 1.0, log( d / 300.0 ) / 4.1 ) ); } }
void main() {
  vForm = aForm; vMore = vec4( aMore.xy, aFoot.w, aMore.z ); vP = position.xy;
  vec3 at;
  if ( aForm.w > 0.5 ) {
    vec3 way = cameraPosition - aFoot.xyz; float d = length( way ); way /= d;
    // A light is never smaller than an eye can see, only fainter.
    float r = max( aForm.y, d * 0.0085 );
    vec3 right = normalize( cross( vec3( 0.0, 1.0, 0.0 ), way ) ), up = cross( way, right );
    // Towards the eye by some of its own size, or the ground would cut it in half; and up a little, over the trees.
    at = aFoot.xyz + vec3( 0.0, min( d * 0.016, 24.0 ), 0.0 ) + way * min( aForm.y > 300.0 ? 500.0 : r * 0.8, d * 0.5 ) + ( right * position.x + up * ( position.y * 2.0 - 1.0 ) ) * r;
    vRise = aForm.y / r;
    vMore.x *= smoothstep( min( aForm.y * 1.2, 300.0 ), min( aForm.y * 3.6, 1700.0 ), d );
  } else {
    float t = position.y, s = aFoot.w * 6.283, h = aForm.x;
    vec2 wind = normalize( vec2( 1.3 + 0.25 * sin( s ), 0.5 + 0.25 * cos( s * 1.7 ) ) );
    float big = step( 100.0, aForm.y ), over = mix( 0.52, 0.3, big ), lean = over * h * pow( t, 1.6 ), sway = sin( uTime * 0.07 + s + t * 5.0 ) * 0.035 * h * t;
    vec3 mid = aFoot.xyz + vec3( wind.x * lean - wind.y * sway, h * t * ( 1.0 - 0.16 * t ), wind.y * lean + wind.x * sway ), along = normalize( vec3( wind.x * over * 1.6 * pow( t, 0.6 ), 1.0 - 0.32 * t, wind.y * over * 1.6 * pow( t, 0.6 ) ) ), way = cameraPosition - mid;
    float d = length( way ), w = aForm.y * ( 0.24 + 1.5 * pow( t, 0.75 ) + big * 2.1 * t * t * t );
    at = mid + normalize( cross( along, way ) + 1e-4 ) * position.x * w;
    vRise = t;
    // Whoever is close sees the puffs of the fire itself; this is for the others.
    vMore.x *= smoothstep( min( 5.0 * aForm.y + 26.0, 240.0 ), min( 11.0 * aForm.y + 80.0, 620.0 ), d );
  }
  vAt = at;
  vec4 mv = viewMatrix * vec4( at, 1.0 );
  // The Kiln shows against the clouds that lie over the mountains: as far as depth is concerned it hangs just below them. What the land hides of it, see uRidge.
  vec3 to = at - cameraPosition; float whole = length( to );
  if ( aForm.y > 100.0 && cameraPosition.y < 250.0 && to.y > 0.0 ) mv.z *= min( 1.0, max( 260.0, ( 250.0 - cameraPosition.y ) * whole / to.y ) / whole );
  vec4 real = projectionMatrix * viewMatrix * vec4( at, 1.0 ); gl_Position = real; float z = - mv.z;
  gl_Position.z = ( z > 300.0 ? 0.0 : ( projectionMatrix[2][2] * mv.z + projectionMatrix[3][2] ) / z ) * real.w; squeeze( z );
}`,ie=`
varying vec3 vAt;
varying vec2 vP;
varying float vRise;
flat varying vec4 vForm;
flat varying vec4 vMore;
uniform float uTime, uNight, uRidge[ ${b} ];
uniform vec2 uAim;
uniform vec3 uLight, uShade, uFog, uSunDir;
${c}
float h2( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float n2( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( h2( i ), h2( i + vec2( 1, 0 ) ), f.x ), mix( h2( i + vec2( 0, 1 ) ), h2( i + vec2( 1, 1 ) ), f.x ), f.y ); }
float lump( vec2 p ) { float v = abs( n2( p ) * 2.0 - 1.0 ); return v * ( 2.0 - v ); }
float heaps( vec2 p ) { p += 0.35 * vec2( n2( p * 1.3 ), n2( p * 1.3 + 7.0 ) ); return lump( p ) * 0.6 + lump( p * 2.1 + 3.7 ) * 0.28 + lump( p * 4.6 + 1.9 ) * 0.12; }
void main() {
  if ( vMore.x < 0.004 ) discard;
  vec3 way = vAt - cameraPosition; float seen = 1.0;
  if ( vForm.y > 100.0 && cameraPosition.y < 250.0 ) {
    // Mountains in between: how steep the eye has to look to clear them, in this direction.
    float turn = atan( way.x, way.z ) - uAim.x; turn = clamp( ( mod( turn + 3.14159, 6.28318 ) - 3.14159 ) / uAim.y * 0.5 + 0.5, 0.0, 1.0 ) * ${15 .toFixed(1)};
    int i = int( min( turn, ${14 .toFixed(1)} ) ); float ridge = mix( uRidge[ i ], uRidge[ i + 1 ], turn - float( i ) );
    seen = smoothstep( ridge - 0.002, ridge + mix( 0.05, 0.02, uNight ), way.y / length( way.xz ) );
  } else if ( vForm.w < 0.5 ) seen = 1.0 - vMore.w * smoothstep( 222.0, 288.0, vAt.y );
  if ( seen < 0.004 ) discard; float thick = hazeOf( way, cameraPosition.y ), clear = pow( max( 1.0 - thick, 0.0 ), vMore.y );
  float beat = 0.86 + 0.14 * sin( uTime * ( 2.1 + vMore.z ) + vMore.z * 40.0 ) * sin( uTime * 3.7 + vMore.z * 9.0 );
  if ( vForm.w > 0.5 ) {
    float d = length( vec2( vP.x, vP.y * 2.0 - 1.0 ) ); if ( d > 1.0 ) discard;
    float soft = ( 1.0 - d ) * ( 1.0 - d ), core = smoothstep( 0.42, 0.0, d );
    // Next to nothing at noon. At night it is what one steers away from.
    float big = step( 300.0, vForm.y ), k = mix( mix( 0.0, 0.16, big ), mix( 0.95, 0.62, big ), uNight ) * beat * vMore.x * seen * clear * mix( 1.0, 0.55 + 0.45 * vRise, 1.0 - big );
    gl_FragColor = vec4( ( vec3( 1.0, 0.36, 0.09 ) * soft + vec3( 1.0, 0.68, 0.3 ) * core * core * ( 1.0 - big ) ) * k, 0.0 );
  } else {
    float t = vRise, big = step( 100.0, vForm.y ), width = 0.24 + 1.5 * pow( t, 0.75 ) + big * 2.1 * t * t * t, climb = mod( uTime, 3600.0 ) * ( 2.2 + 0.016 * vForm.x ) / vForm.y;
    // Heaps grow on the way up. The way itself is stretched, never the time: that would press them flat after an hour.
    vec2 p = vec2( vP.x * width * 1.5 / ( 0.55 + 0.75 * t ) + vMore.z * 31.0, log( 1.0 + 1.364 * t ) * 1.533 * vForm.x / vForm.y - climb * 2.0 ) * ( 1.0 + 0.9 * big );
    float a = heaps( p ), b = heaps( p + vec2( 0.16, 0.12 ) * ( uSunDir.x > 0.0 ? 1.0 : -1.0 ) ), body = 1.0 - abs( vP.x );
    float cover = smoothstep( 0.02, 0.4, body * 1.3 + ( a - 0.55 ) * ( 0.5 + 0.55 * t ) ) * smoothstep( 0.0, mix( 0.025, 0.07, big ), t ) * ( 1.0 - smoothstep( mix( 0.35, 0.62, big ), 1.0, t + ( 0.5 - a ) * 0.25 ) ) * ( 0.62 + 0.38 * vForm.z );
    // Three tones, like everything else here, a little softened because it is far away.
    float lit = ( a - b ) * 1.1 + 0.5 - 0.3 * vP.x * sign( uSunDir.x + 0.001 ), step3 = 0.5 * smoothstep( 0.22, 0.42, lit ) + 0.5 * smoothstep( 0.6, 0.84, lit );
    vec3 soot = mix( vec3( 0.96, 0.95, 0.93 ), vec3( 0.27, 0.23, 0.22 ), vForm.z * ( 1.0 - 0.4 * t ) ); soot *= soot;
    vec3 c = mix( uShade, uLight, 0.25 + 0.75 * step3 ) * soot;
    // Lit from below by whatever it comes out of.
    float low = ( vForm.y > 100.0 ? exp( - t * 13.0 ) * ( 0.32 + 0.3 * uNight ) + ( 1.0 - t ) * 0.1 * uNight : exp( - t * 26.0 ) * ( 0.35 + 0.65 * uNight ) ) * beat;
    c += vec3( 0.95, 0.27, 0.06 ) * low * ( 1.0 - 0.6 * step3 ) * smoothstep( 0.2, 0.9, vForm.z + 0.2 );
    float k = cover * vMore.x * seen * mix( 0.9, 0.96, vForm.z );
    gl_FragColor = vec4( c, 1.0 );
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    k *= smoothstep( 0.02, 0.2, clear );
    gl_FragColor = vec4( mix( hazeColour( uFog, way ), gl_FragColor.rgb, clear ) * k, k );
  }
}`,S=.88;function ae(e,t,n,r=5){return new Set(e.map(e=>({p:e,d:Math.hypot(e.x-t,e.z-n)*(e.shown>0?S:1)})).sort((e,t)=>e.d-t.d).slice(0,r).map(e=>e.p))}function C(e,t,n,r=5){let i=!1,a=0;for(let r of e)!t.has(r)&&r.shown>0&&(r.shown=Math.max(0,r.shown-n/5),i=!0);for(let t of e)t.shown>0&&a++;for(let o of e)if(t.has(o)&&o.shown<1){if(o.shown===0&&a>=r)continue;o.shown===0&&a++,o.shown=Math.min(1,o.shown+n/5),i=!0}return i}var w=1350,T=5e3,oe=1100,E=260;function D(c){let v=new n;v.name=`skyline`;let S=new r,D=[],O=[];for(let e=0;e<=x;e++){let t=(e/x)**1.25;if(D.push(-1,t,0,1,t,0),e){let t=e*2-2;O.push(t,t+1,t+3,t,t+3,t+2)}}S.setAttribute(`position`,new s(D,3)),S.setIndex(O);let k=e=>{let t=new ee(new Float32Array(E*2*e),e);return t.setUsage(te),t},A=k(4),j=k(4),M=k(3);S.setAttribute(`aFoot`,A),S.setAttribute(`aForm`,j),S.setAttribute(`aMore`,M),S.instanceCount=0;let N={uTime:h.uTime,uHaze:h.uHaze,uHazeSun:h.uHazeSun,uHazeDir:h.uHazeDir,uNight:f.uNight,uSunDir:f.uSunDir,uLight:{value:new o},uShade:{value:new o},uFog:{value:new o},uRidge:{value:new Float32Array(b).fill(-1)},uAim:{value:new i(0,.5)}},P=0,F=0,I=new p(1e9,0,0),L=new p(1e9,0,0),R=e=>N.uAim.value.x+(e/15*2-1)*N.uAim.value.y,z=(e,t,n)=>{let r=R(e),i=Math.sin(r),a=Math.cos(r),o=-1;for(let e=90;e<n;e+=ne)o=Math.max(o,(c(t.x+i*e,t.z+a*e)-t.y)/e);N.uRidge.value[e]=o},se=(e,t,n)=>{let r=Math.hypot(t-e.x,n-e.z),i=e.distanceToSquared(I)>25600,a=Math.min(1.4,2600/Math.max(r,1)),o=Math.atan2(t-e.x,n-e.z);if(i||Math.abs(Math.atan2(Math.sin(o-N.uAim.value.x),Math.cos(o-N.uAim.value.x)))>a*.12){N.uAim.value.set(o,a);for(let t=0;t<b;t++)z(t,e,r-120);I.copy(e),F=0}else(F>0||e.distanceToSquared(L)>1.5)&&(F===0&&(F=b,L.copy(e)),F--,P=(P+1)%b,z(P,e,r-120),P===0&&I.copy(e))},B=new l({name:`continent-skyline`,vertexShader:re,fragmentShader:ie,uniforms:N,transparent:!0,depthWrite:!1,side:2,blending:5,blendSrc:201,blendDst:205,blendSrcAlpha:201,blendDstAlpha:205}),V=new m(S,B);V.frustumCulled=!1,V.renderOrder=3.8,V.matrixAutoUpdate=!1,v.add(V);let H=[],U=-1,W=[],G=0,K=new p(1e9,0,0),q=new n,J=null,Y=!1,X=[],Z=new Set,Q=!0,$=new p(1e9,0,0);v.add(q),q.visible=!1;let ce=()=>{U=_;let e=new Map(H.map(e=>[e.s.def.id,e]));H=[...g.values()].slice(0,E).map((t,n)=>{let{x:r,z:i,kind:a}=t.def,o=e.get(t.def.id);if(o&&o.s.def===t.def)return o.s=t,o;let s=c(r,i)+y[a].up;return{s:t,x:r,y:s,z:i,tx:r,ty:s,tz:i,on:+!!t.held(),found:!1,shown:+(t.def.kind===`kiln`),seed:((n*.618+r*.0137)%1+1)%1}}),K.set(1e9,0,0),Q=!0,e.size||$.set(1e9,0,0)},le=t=>{if(t.found=!0,t.s.def.kind===`kiln`)return;let n=0;for(let r of e(t.s.def,`host`,3).structures){let e=d[r.kind],i=e?.plume?.(r.seed%e.variants);if(!i||i.size<=n)continue;n=i.size;let a=Math.cos(r.yaw),o=Math.sin(r.yaw),[s,l,u]=i.at;t.tx=r.x+(s*a+u*o)*r.s,t.tz=r.z+(u*a-s*o)*r.s,t.ty=c(r.x,r.z)+l*r.s}};function*ue(n){for(let r of e(n,`host`,3).structures){if(!r.kind.startsWith(`kiln_`))continue;let e=t[r.kind],n=e.k===`circle`?e.r:e.k===`none`?2:Math.max(e.hx,e.hz),i=c(r.x,r.z);for(let e=0;e<4;e++)i=Math.min(i,c(r.x+Math.sin(e*1.571+r.yaw)*n*.7,r.z+Math.cos(e*1.571+r.yaw)*n*.7)+.35);let o=d[r.kind],s=a(o.build(r.seed%o.variants,1),160),l=s();for(;!l;l=s())yield 0;let f=new m(l,u());f.position.set(r.x,i,r.z),f.rotation.y=r.yaw,f.scale.setScalar(r.s),f.matrixAutoUpdate=!1,f.updateMatrix(),f.receiveShadow=!1,q.add(f),yield 0}}return{object:v,work(e){for(;J;){if(performance.now()>e)return!0;J.next().done&&(J=null,Y=!0)}return!1},update(e,t,n,r,i,a){if(U!==_&&ce(),v.visible=H.length>0,!v.visible)return;N.uLight.value.copy(r),N.uShade.value.copy(i),N.uFog.value.copy(a).convertLinearToSRGB();let o=!1,s=!1,c=Math.min(1,e*.25);for(let t of H){let r=Math.hypot(t.x-n.x,t.z-n.z),i=+!!t.s.held();!t.found&&!s&&r<oe&&(le(t),s=!0),t.on!==i&&(t.on=i?Math.min(1,t.on+e/14):Math.max(0,t.on-e/9),o=!0),(t.x!==t.tx||t.z!==t.tz)&&(Math.hypot(t.x-t.tx,t.z-t.tz)<.1?(t.x=t.tx,t.y=t.ty,t.z=t.tz):(t.x+=(t.tx-t.x)*c,t.y+=(t.ty-t.y)*c,t.z+=(t.tz-t.z)*c),o=!0),t.s.def.kind===`kiln`&&(t.on>0&&n.y<250&&se(n,t.x,t.z),r<T&&!Y&&!J&&(J=ue(t.s.def)),q.visible=r>w&&r<T)}let l=n.distanceToSquared($)>4e4;if((l||Q||o||n.distanceToSquared($)>225)&&($.copy(n),Q=!1,X=H.filter(e=>e.s.def.kind!==`kiln`),Z=ae(X.filter(e=>e.on>0),n.x,n.z)),l){for(let e of X)e.shown=+!!Z.has(e);o=!0}else C(X,Z,e)&&(o=!0);if(G+=e,n.distanceToSquared(K)>3600||o&&G>.05){n.distanceToSquared(K)>3600&&(K.copy(n),W=H.slice().sort((e,t)=>Math.hypot(t.x-n.x,t.z-n.z)-Math.hypot(e.x-n.x,e.z-n.z))),G=0;let e=0;for(let n of[0,1])for(let r of W){if(r.on<=0||!n&&r.shown<=0)continue;let i=y[r.s.def.kind];A.setXYZW(e,r.x,r.y+(n?0:i.over??0),r.z,r.seed),j.setXYZW(e,i.h*(.86+.28*r.seed),n?i.light:i.w,i.soot,n),M.setXYZ(e,n?r.on:r.on*r.shown,i.far,t(r.x,r.z)),e++}S.instanceCount=e,A.needsUpdate=j.needsUpdate=M.needsUpdate=!0}},dispose(){v.removeFromParent(),S.dispose(),B.dispose();for(let e of q.children)e.geometry.dispose()}}}export{v as n,D as t};