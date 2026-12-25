import{ps as e}from"./icons-rV_x4RTY.js";import{Dn as t,Dr as n,Er as r,Hr as i,Kn as a,Nr as o,On as s,Or as c,Pr as l,Qn as u,Rn as d,Si as f,Tr as p,Un as m,Vn as h,Vr as g,Wr as _,Xr as v,Zr as y,ii as b,oi as x,pi as S,si as ee,zn as C,zr as w}from"./index-DLkyah3X.js";var T=288e4,E=e=>(e%T+T)%T/T,D=(e,t,n)=>{let r=Math.min(1,Math.max(0,(n-e)/(t-e)));return r*r*(3-2*r)},O=e=>Math.max(1-D(.115,.19,e),D(.81,.885,e)),k=e=>e<.13||e>=.87?`night`:e<.36?`early`:e<.66?`day`:`late`,A=[];function j(e,t,n,r=4,i=.12){A.length<24&&A.push({x:e,y:t,z:n,n:r,wide:i})}var te=140,ne=`
attribute vec4 aAt;
varying vec2 vUv;
void main() { vUv = uv * 2.0 - 1.0; vec4 v = viewMatrix * vec4( aAt.xyz, 1.0 ); v.xy += position.xy * aAt.w; gl_Position = projectionMatrix * v; }`,M=`
varying vec2 vUv;
uniform vec3 uTint;
void main() {
  float r = length( vUv ); if ( r > 1.0 ) discard;
  // A ring, thin below and bright above, and one glint.
  float ring = smoothstep( 0.62, 0.92, r ) * ( 0.45 + 0.55 * smoothstep( -0.6, 0.9, vUv.y ) ), glint = 1.0 - smoothstep( 0.10, 0.24, length( vUv - vec2( -0.34, 0.40 ) ) );
  gl_FragColor = vec4( mix( uTint, vec3( 1.0 ), 0.55 ), max( ring * 0.75, glint * 0.95 ) + 0.10 );
  #include <colorspace_fragment>
}`,N=16,P=`
attribute vec4 aSeed;
uniform float uTime, uLevel;
uniform vec3 uEye, uDown;
varying vec2 vRay; varying float vK;
void main() {
  // One shaft every nine metres or so, wherever the lens goes; each wanders a little and comes and goes.
  vec2 cell = vec2( 34.0 ), at = mod( aSeed.xy * cell + vec2( sin( uTime * 0.05 + aSeed.z * 6.0 ), cos( uTime * 0.043 + aSeed.w * 6.0 ) ) * 1.6 - uEye.xz, cell ) - cell * 0.5 + uEye.xz;
  float along = 0.5 - position.y, wide = 0.35 + 1.3 * aSeed.z;
  vec3 p = vec3( at.x, uLevel, at.y ) + uDown * along * ${17 .toFixed(1)};
  vec3 side = normalize( cross( uDown, p - uEye ) );
  p += side * position.x * wide * ( 1.0 + along * 0.9 );
  vRay = vec2( position.x * 2.0, along );
  float d = length( p - uEye );
  vK = ( 0.35 + 0.65 * sin( uTime * ( 0.21 + 0.17 * aSeed.w ) + aSeed.z * 40.0 ) ) * smoothstep( 1.2, 4.5, d ) * ( 1.0 - smoothstep( 11.0, 17.0, d ) );
  gl_Position = projectionMatrix * viewMatrix * vec4( p, 1.0 );
}`,F=`
varying vec2 vRay; varying float vK;
uniform vec3 uTint; uniform float uDay;
void main() {
  float a = ( 1.0 - vRay.x * vRay.x ); a *= a;
  a *= smoothstep( 0.0, 0.06, vRay.y ) * pow( 1.0 - vRay.y, 1.4 ) * max( vK, 0.0 ) * uDay * 0.20;
  gl_FragColor = vec4( uTint, a );
  #include <colorspace_fragment>
}`,I=`
attribute vec3 aSeed;
uniform float uTime, uLevel, uPx;
uniform vec3 uEye;
varying float vK;
void main() {
  vec3 box = vec3( 22.0, 13.0, 22.0 ), way = vec3( sin( uTime * 0.11 + aSeed.y * 9.0 ) * 0.7 + uTime * 0.09, sin( uTime * 0.17 + aSeed.x * 11.0 ) * 0.4 - uTime * 0.05, cos( uTime * 0.13 + aSeed.z * 7.0 ) * 0.7 );
  vec3 p = mod( aSeed * box + way - uEye, box ) - box * 0.5 + uEye;
  vec4 v = viewMatrix * vec4( p, 1.0 );
  vK = p.y > uLevel - 0.1 ? 0.0 : ( 1.0 - smoothstep( 5.0, 10.5, length( p - uEye ) ) ) * smoothstep( 0.4, 1.4, - v.z );
  gl_Position = projectionMatrix * v;
  gl_PointSize = clamp( uPx * ( 0.010 + 0.018 * fract( aSeed.x * 37.0 ) ) / max( 0.4, - v.z ), 1.0, 9.0 );
}`,L=`
varying float vK;
uniform vec3 uTint;
void main() {
  float r = length( gl_PointCoord - 0.5 ) * 2.0; if ( r > 1.0 || vK <= 0.0 ) discard;
  gl_FragColor = vec4( mix( uTint, vec3( 1.0 ), 0.25 ), ( 1.0 - r * r ) * vK * 0.5 );
  #include <colorspace_fragment>
}`,R=8,z=4,re=26,ie=2106;function B(e,t,n,r){let i=[],a=[],o=[],s=Math.cos(r),c=Math.sin(r);for(let r=0;r<=6;r++){let a=r/6,o=t/2*(r===6?.08:(.65+.6*a)*(1-a*a*.55)),l=n*a*a,u=e*a-.08;for(let e of[-1,1]){let t=e*o,n=l+e*.02*Math.sin(a*7);i.push(t*s+n*c,u,-t*c+n*s)}}for(let e=0;e<6;e++){let t=e*2;a.push(t,t+1,t+3,t,t+3,t+2),a.push(t,t+3,t+1,t,t+2,t+3),o.push(e,e,e,e)}return{p:i,f:a,g:o}}var V=[{share:.4,low:.7,high:1.5,geometry:()=>s([t(d(...[0,1,2,3,4,5,6].map(e=>B(1.2+e*7%5*.27,.085,.22+e%3*.17,e*.93))),{c:e=>e.y>1.4?`#8d9a4c`:e.y>.7?`#6f8443`:`#56703c`,v:.09,top:.1,line:0})])},{share:.44,low:.6,high:1.25,geometry:()=>s([t(d(...Array.from({length:9},(e,t)=>m(B(.5+t*5%4*.13,.07,.2+t%4*.07,t*2.4),{p:[Math.sin(t*2.4)*.13,0,Math.cos(t*2.4)*.13]}))),{c:e=>e.y>.35?`#6d8146`:`#47603a`,v:.1,top:.12,line:0})])},{share:.16,low:.6,high:1.2,geometry:()=>s([t(d(...Array.from({length:6},(e,t)=>{let n=t*1.05,r=.45+t%3*.14;return h([[0,-.05,0],[Math.sin(n)*.12,r*.45,Math.cos(n)*.12],[Math.sin(n)*.3,r,Math.cos(n)*.3]],[.05,.045,.03],5)})),{c:e=>e.y>.4?`#a5654f`:`#6f4240`,v:.08,top:.12})])}],H={value:new f},ae=()=>a({key:`weed`,surfaced:!1,patch:e=>{e.uniforms.uWho=H,e.vertexShader=e.vertexShader.replace(`void main() {`,`uniform vec3 uWho;
void main() {`).replace(`#include <project_vertex>`,`{ vec4 root = instanceMatrix * vec4( 0.0, 0.0, 0.0, 1.0 ); float up = max( 0.0, position.y ), ph = root.x * 0.35 + root.z * 0.27;
    vec2 ab = uWho.xz - cameraPosition.xz, ap = root.xz - cameraPosition.xz; float d = length( ap ), off = length( ap - ab * clamp( dot( ap, ab ) / max( dot( ab, ab ), 0.01 ), 0.0, 1.0 ) );
    float grown = smoothstep( 1.2, 3.6, d ) * mix( 0.22, 1.0, smoothstep( 0.6, 1.9, off ) ) * ( 1.0 - smoothstep( 24.0, 31.0, d ) ); transformed *= vec3( 0.5 + 0.5 * grown, grown, 0.5 + 0.5 * grown );
    transformed.x += ( sin( uTime * 0.75 + ph + up * 0.8 ) * 0.13 + sin( uTime * 0.31 + ph * 0.4 ) * 0.10 ) * up; transformed.z += cos( uTime * 0.62 + ph * 1.3 + up * 0.7 ) * 0.11 * up; }
#include <project_vertex>`)}});function oe(e){let t=e.attributes.normal;for(let e=0;e<t.count;e++)t.setXYZ(e,t.getX(e)*.25,1,t.getZ(e)*.25);return e.normalizeNormals(),e}var U=(e,t,n)=>{let r=Math.imul(Math.floor(e)*374761393+Math.floor(t)*668265263+n*0x7fffffff,0x4bf19f61),i=Math.imul(r^r>>>13,0x41c64e6d);return((i^i>>>16)>>>0)/4294967296},se=4,W=13,ce=()=>s([t(m(C([{y:-.17,rx:.008,rz:.03},{y:-.08,rx:.02,rz:.042},{y:.03,rx:.028,rz:.06},{y:.12,rx:.022,rz:.045},{y:.17,rx:.006,rz:.012}],{n:7}),{r:[Math.PI/2,0,0]}),{c:e=>e.ny>.25?`#4c6560`:e.ny<-.25?`#e4e2cd`:`#a9b6a6`,v:.05,top:.05,line:0}),t(m(C([{y:0,rx:.004,rz:.012},{y:.09,rx:.003,rz:.07}],{n:4}),{p:[0,0,-.16],r:[-Math.PI/2,0,0]}),{c:`#6d7f72`,line:0})]),le=()=>a({key:`minnow`,surfaced:!1,patch:e=>{e.vertexShader=e.vertexShader.replace(`#include <project_vertex>`,`transformed.x += sin( uTime * 13.0 + instanceMatrix[3].x * 3.0 + instanceMatrix[3].z * 5.0 - position.z * 14.0 ) * 0.045 * smoothstep( 0.10, - 0.2, position.z );
#include <project_vertex>`)}});function G(){let t=new w,n=e(90210),a={uTime:{value:0},uLevel:{value:0},uEye:{value:new f},uDown:{value:new f(0,-1,0)},uTint:{value:new c},uDay:{value:1},uPx:{value:700}},s=e=>Float32Array.from({length:e*4},()=>n()),u=new i;{let e=new b(1,1,1,4);u.index=e.index,u.setAttribute(`position`,e.attributes.position),u.setAttribute(`aSeed`,new g(s(N),4)),u.instanceCount=N}let d=new y(u,new S({name:`sunk-rays`,vertexShader:P,fragmentShader:F,uniforms:a,transparent:!0,depthWrite:!1,blending:2,side:2})),m=new r;m.setAttribute(`position`,new p(new Float32Array(720),3)),m.setAttribute(`aSeed`,new p(Float32Array.from({length:720},()=>n()),3));let h=new x(m,new S({name:`sunk-motes`,vertexShader:I,fragmentShader:L,uniforms:a,transparent:!0,depthWrite:!1})),C=new i,T=new g(new Float32Array(560),4).setUsage(o);{let e=new b(2,2);C.index=e.index,C.setAttribute(`position`,e.attributes.position),C.setAttribute(`uv`,e.attributes.uv),C.setAttribute(`aAt`,T),C.instanceCount=0}let E=new y(C,new S({name:`sunk-bubbles`,vertexShader:ne,fragmentShader:M,uniforms:a,transparent:!0,depthWrite:!1})),D=ae(),O=V.map(e=>{let t=new _(oe(e.geometry()),D,Math.ceil(ie*e.share*1.35));return t.count=0,t.instanceColor=new g(new Float32Array(t.instanceMatrix.count*3).fill(1),3),t}),k=new _(ce(),le(),52);for(let[e,t]of[[d,6],[h,7],[E,8]])e.renderOrder=t;for(let e of[d,h,E,...O,k])e.frustumCulled=!1,t.add(e);let j=[],B=Array.from({length:se},()=>({x:0,y:0,z:0,tx:0,ty:0,tz:0,size:1,until:0,there:!1})),G=new v,K=new ee,q=new f,J=new f,Y=new l(0,0,0,`YXZ`),X=new c,Z=NaN,Q=NaN,$=(e,t)=>{let n=Math.floor(e.x/R),r=Math.floor(e.z/R),i=O.map(()=>0);Z=n,Q=r;for(let e=n-z;e<=n+z;e++)for(let n=r-z;n<=r+z;n++)for(let r=0;r<re;r++){let a=(e+U(e,n,r*3+1))*R,o=(n+U(e,n,r*3+2))*R,s=U(e,n,r*3+3);if(Math.sin(a*.19+1.3)*Math.cos(o*.16-.6)+.4*Math.sin(a*.47-o*.39)<s*1.5-.75)continue;let c=t.water(a,o);if(c===null||c.kind===`lava`||c.depth<1.1)continue;let{depth:l,level:u}=c,d=t.height(a,o),f=s<.42?l>2.6?0:1:s<.86?1:2,p=V[f],m=O[f];if(i[f]>=m.instanceMatrix.count)continue;let h=U(a*7,o*7,5),g=Math.min(p.low+(p.high-p.low)*h,(l-.4)/2.6+(f===0?0:1))*(f===0&&l>6?1.2:1);m.setMatrixAt(i[f],G.compose(q.set(a,Math.min(d,u),o),K.setFromEuler(Y.set(0,h*6.28,0)),J.set(g,g*(.85+.4*s),g))),m.setColorAt(i[f],X.setRGB(.82+.3*h,.86+.24*s,.78+.2*h)),i[f]++}O.forEach((e,t)=>{e.count=i[t],e.instanceMatrix.needsUpdate=!0,e.instanceColor.needsUpdate=!0})},de=(e,t,r,i,a)=>{let o=0;for(let s of B){let c=Math.hypot(s.x-r.x,s.z-r.z);if(!s.there||c>30||t>s.until){let e=n()*6.28,o=s.there&&c<30?4+n()*8:9+n()*9,l=(s.there&&c<30?s.x:r.x)+Math.sin(e)*o,u=(s.there&&c<30?s.z:r.z)+Math.cos(e)*o,d=a.water(l,u);s.until=t+3+n()*5,d&&d.depth>2&&d.kind!==`lava`?(s.tx=l,s.tz=u,s.ty=i-d.depth+.7+n()*Math.max(.2,d.depth-1.6),(!s.there||c>30)&&(s.x=l,s.y=s.ty,s.z=u,s.size=.8+n()*.9,s.there=!0)):c>30&&(s.there=!1)}let l=Math.hypot(s.x-r.x,s.y-r.y,s.z-r.z),u=1-Math.exp(-e*(l<3.5?1.8:.42));l<3.5&&(s.tx=s.x+(s.x-r.x)*2.2,s.tz=s.z+(s.z-r.z)*2.2,s.until=t+2),s.x+=(s.tx-s.x)*u,s.y+=(s.ty-s.y)*u,s.z+=(s.tz-s.z)*u;for(let e=0;e<W;e++,o++){if(!s.there){k.setMatrixAt(o,G.makeScale(0,0,0));continue}let n=e*2.39996,r=.35+e/W*1.25,a=.55+e%3*.08,c=t*a+n,l=Math.sin(c)*r,u=Math.sin(c*2)*r*.45+Math.cos(n)*r*.5,d=Math.sin(c*.7+n)*.35*r,f=Math.cos(c)*r*a+(s.tx-s.x)*.42,p=Math.cos(c*2)*r*.9*a+(s.tz-s.z)*.42,m=Math.cos(c*.7+n)*.25*r*a+(s.ty-s.y)*.42;q.set(s.x+l,Math.min(i-.25,s.y+d),s.z+u);let h=s.size*(.8+.4*(e*7%5)/5);k.setMatrixAt(o,G.compose(q,K.setFromEuler(Y.set(-Math.atan2(m,Math.hypot(f,p)),Math.atan2(f,p),0)),J.setScalar(h)))}}k.instanceMatrix.needsUpdate=!0};return{object:t,update(e,t,r,i,o,s,c,l,u,d){let f=Math.min(e,.1);H.value.copy(d),a.uTime.value=t,a.uLevel.value=i,a.uEye.value.copy(r),a.uDay.value=o===`swamp`?s*.35:s,a.uDown.value.set(-c.x*.5,-1,-c.z*.5).normalize(),a.uTint.value.copy(l).lerp(ue,.45),a.uPx.value=globalThis.innerHeight??700,(Math.floor(r.x/R)!==Z||Math.floor(r.z/R)!==Q)&&$(r,u),de(f,t,r,i,u);for(let e of A.splice(0))for(let t=0;t<e.n&&j.length<te;t++)j.push([e.x+(n()-.5)*e.wide*2,e.y+(n()-.5)*e.wide,e.z+(n()-.5)*e.wide*2,.018+n()*n()*.07,-t*.05,n()*6.28]);let p=T.array,m=0;for(let e=j.length-1;e>=0;e--){let t=j[e];t[4]+=f,t[4]>0&&(t[1]+=f*(.75+t[3]*11),t[0]+=Math.sin(t[4]*5+t[5])*f*.22,t[2]+=Math.cos(t[4]*4.3+t[5])*f*.22,t[3]*=1+f*.09),t[1]>i-.03||t[4]>14?(j[e]=j[j.length-1],j.pop()):t[4]<=0||(p[m*4]=t[0],p[m*4+1]=t[1],p[m*4+2]=t[2],p[m*4+3]=t[3],m++)}C.instanceCount=m,E.visible=m>0,T.needsUpdate=m>0},dispose(){t.removeFromParent();for(let e of[d,h,E])e.geometry.dispose(),e.material.dispose();for(let e of O)e.geometry.dispose(),e.dispose();k.geometry.dispose(),k.material.dispose(),k.dispose(),D.dispose()}}}var ue=new c(`#ffffff`),K=(e,t,n,r)=>({high:new c(e),low:new c(t),thick:n,murk:r}),q={lake:K(`#4b8a84`,`#14363f`,.036,.062),river:K(`#5b8b74`,`#1d4040`,.05,.075),sea:K(`#3f8f9c`,`#0d2f40`,.026,.05),swamp:K(`#56602f`,`#1c2414`,.12,.17),lava:K(`#a8300a`,`#5a1204`,.4,.4)},J=16,Y=95,X=`
varying vec3 vAt;
void main() { vec4 w = modelMatrix * vec4( position, 1.0 ); vAt = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,Z=`
varying vec3 vAt;
uniform float uTime, uThick, uDay;
uniform vec3 uWater, uSky, uSunDir;
float h2( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float n2( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( h2( i ), h2( i + vec2( 1, 0 ) ), f.x ), mix( h2( i + vec2( 0, 1 ) ), h2( i + vec2( 1, 1 ) ), f.x ), f.y ); }
void main() {
  vec3 way = vAt - cameraPosition; float d = length( way ); way /= d;
  vec2 p = vAt.xz;
  // Slopes of the waves, seen from below: they bend the edge of the window and break the light into pieces.
  float a = n2( p * 0.55 + uTime * 0.22 ), b = n2( p * 1.3 - uTime * 0.31 + 7.0 ), swell = a * 0.62 + b * 0.38 - 0.5;
  float up = way.y + swell * 0.24;
  // Steeper than this one looks out into the sky; flatter, and the surface is a mirror of the deep.
  float window = smoothstep( 0.60, 0.74, up );
  float net = 1.0 - abs( n2( p * 0.9 + vec2( uTime * 0.28, 0.0 ) ) - n2( p * 0.9 - vec2( 0.0, uTime * 0.24 ) + 3.0 ) ) * 3.2, lines = smoothstep( 0.66, 0.92, net );
  vec3 sky = mix( uSky, vec3( 1.0 ), 0.10 * lines ) * ( 0.86 + 0.3 * swell );
  vec3 mirror = mix( uWater * 1.10, uSky, 0.10 + 0.15 * lines );
  vec3 col = mix( mirror, sky, window );
  float sun = pow( max( dot( way, uSunDir ), 0.0 ), 26.0 ) * uDay;
  col += vec3( 1.0, 0.95, 0.80 ) * sun * ( 0.4 + 0.6 * lines ) * 0.55;
  col = mix( uWater, col, exp( - d * uThick * 0.85 ) );
  gl_FragColor = vec4( col, 1.0 );
  #include <colorspace_fragment>
}`,Q={on:!1,depth:0};function $(){let e=new w,t={uTime:u.uTime,uThick:{value:.05},uDay:{value:1},uWater:{value:new c},uSky:{value:new c},uSunDir:{value:new f(0,1,0)}};e.name=`sunk`,e.visible=!1;let r=new y(new n(Y,48).rotateX(Math.PI/2),new S({name:`sunk`,vertexShader:X,fragmentShader:Z,uniforms:t,side:2,fog:!1}));r.frustumCulled=!1,r.name=`sunk`;let i=G();e.add(r,i.object);let a=new c,o=!1,s=0,l=!1;return{object:e,get on(){return o},get depth(){return s},update(n,{eye:c,water:d,day:f,mood:p,sun:m,hemi:h,over:g,ground:_,who:v}){if(o=d!==null&&c.y<d.level-.04,e.visible=Q.on=o,Q.depth=o&&d?d.level-c.y:0,!o||!d){if(l){l=!1;for(let e of g)e.visible=!0;u.uHaze.value.x=0,u.uSunk.value.set(0,0,0,0)}s=0;return}s=d.level-c.y;let y=q[d.kind],b=Math.min(1,s/J),x=(.1+.9*f)*(1-.45*b);a.copy(y.high).lerp(y.low,Math.sqrt(b)).multiplyScalar(x),t.uSky.value.copy(p.fog).lerp(p.sky,.4).multiplyScalar(.95),t.uWater.value.copy(a),t.uDay.value=f,t.uSunDir.value.copy(m.position).sub(m.target.position).normalize();let S=y.thick+(y.murk-y.thick)*b;t.uThick.value=S,r.position.set(c.x,d.level,c.z),p.fog.copy(a),p.sky.copy(a),p.fogNear=.05/S,p.fogFar=2.1/S,u.uHaze.value.set(S,0,0,0),u.uHazeSun.value.w=0,u.uSunk.value.set(f*(d.kind===`swamp`?.25:1),d.level,u.uTime.value,y.thick*1.7),i.update(n,u.uTime.value,c,d.level,d.kind,f,t.uSunDir.value,a,_,v),m.intensity*=1-.62*b,m.color.lerp(y.high,.35+.3*b),h.intensity*=1-.3*b,h.color.lerp(y.high,.5);for(let e of g)e.visible=!1;l=!0},dispose(){Q.on=!1,e.removeFromParent(),r.geometry.dispose(),r.material.dispose(),i.dispose(),l&&(u.uHaze.value.x=0,u.uSunk.value.set(0,0,0,0))}}}export{O as a,E as i,Q as n,k as o,j as r,$ as t};