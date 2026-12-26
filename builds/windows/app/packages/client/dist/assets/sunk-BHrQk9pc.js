import{vs as e}from"./icons-CtD0cJNT.js";import{Br as t,Gn as n,Gr as r,Jn as i,Jr as a,Kn as o,Mn as s,Mr as c,Nn as l,Nr as u,Pr as d,Un as f,Wn as p,Xr as m,Zn as h,bi as g,fi as _,jr as v,ki as y,ni as b,pi as x,qr as S,ri as C,rr as w,ui as T,zr as ee}from"./index-dushP23d.js";var E=288e4,D=e=>(e%E+E)%E/E,O=(e,t,n)=>{let r=Math.min(1,Math.max(0,(n-e)/(t-e)));return r*r*(3-2*r)},k=e=>Math.max(1-O(.115,.19,e),O(.81,.885,e)),A=e=>e<.13||e>=.87?`night`:e<.36?`early`:e<.66?`day`:`late`,j=[];function M(e,t,n,r=4,i=.12){j.length<24&&j.push({x:e,y:t,z:n,n:r,wide:i})}var te=140,N=`
attribute vec4 aAt;
varying vec2 vUv;
void main() { vUv = uv * 2.0 - 1.0; vec4 v = viewMatrix * vec4( aAt.xyz, 1.0 ); v.xy += position.xy * aAt.w; gl_Position = projectionMatrix * v; }`,P=`
varying vec2 vUv;
uniform vec3 uTint;
void main() {
  float r = length( vUv ); if ( r > 1.0 ) discard;
  // A ring, thin below and bright above, and one glint.
  float ring = smoothstep( 0.62, 0.92, r ) * ( 0.45 + 0.55 * smoothstep( -0.6, 0.9, vUv.y ) ), glint = 1.0 - smoothstep( 0.10, 0.24, length( vUv - vec2( -0.34, 0.40 ) ) );
  gl_FragColor = vec4( mix( uTint, vec3( 1.0 ), 0.55 ), max( ring * 0.75, glint * 0.95 ) + 0.10 );
  #include <colorspace_fragment>
}`,F=16,I=`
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
}`,ne=`
varying vec2 vRay; varying float vK;
uniform vec3 uTint; uniform float uDay;
void main() {
  float a = ( 1.0 - vRay.x * vRay.x ); a *= a;
  a *= smoothstep( 0.0, 0.06, vRay.y ) * pow( 1.0 - vRay.y, 1.4 ) * max( vK, 0.0 ) * uDay * 0.20;
  gl_FragColor = vec4( uTint, a );
  #include <colorspace_fragment>
}`,re=`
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
}`,ie=`
varying float vK;
uniform vec3 uTint;
void main() {
  float r = length( gl_PointCoord - 0.5 ) * 2.0; if ( r > 1.0 || vK <= 0.0 ) discard;
  gl_FragColor = vec4( mix( uTint, vec3( 1.0 ), 0.25 ), ( 1.0 - r * r ) * vK * 0.5 );
  #include <colorspace_fragment>
}`,L=8,R=4,ae=26,oe=2106;function z(e,t,n,r){let i=[],a=[],o=[],s=Math.cos(r),c=Math.sin(r);for(let r=0;r<=6;r++){let a=r/6,o=t/2*(r===6?.08:(.65+.6*a)*(1-a*a*.55)),l=n*a*a,u=e*a-.08;for(let e of[-1,1]){let t=e*o,n=l+e*.02*Math.sin(a*7);i.push(t*s+n*c,u,-t*c+n*s)}}for(let e=0;e<6;e++){let t=e*2;a.push(t,t+1,t+3,t,t+3,t+2),a.push(t,t+3,t+1,t,t+2,t+3),o.push(e,e,e,e)}return{p:i,f:a,g:o}}var B=[{share:.4,low:.7,high:1.5,geometry:()=>l([s(f(...[0,1,2,3,4,5,6].map(e=>z(1.2+e*7%5*.27,.085,.22+e%3*.17,e*.93))),{c:e=>e.y>1.4?`#8d9a4c`:e.y>.7?`#6f8443`:`#56703c`,v:.09,top:.1,line:0})])},{share:.44,low:.6,high:1.25,geometry:()=>l([s(f(...Array.from({length:9},(e,t)=>i(z(.5+t*5%4*.13,.07,.2+t%4*.07,t*2.4),{p:[Math.sin(t*2.4)*.13,0,Math.cos(t*2.4)*.13]}))),{c:e=>e.y>.35?`#6d8146`:`#47603a`,v:.1,top:.12,line:0})])},{share:.16,low:.6,high:1.2,geometry:()=>l([s(f(...Array.from({length:6},(e,t)=>{let n=t*1.05,r=.45+t%3*.14;return o([[0,-.05,0],[Math.sin(n)*.12,r*.45,Math.cos(n)*.12],[Math.sin(n)*.3,r,Math.cos(n)*.3]],[.05,.045,.03],5)})),{c:e=>e.y>.4?`#a5654f`:`#6f4240`,v:.08,top:.12})])},{share:.1,low:.5,high:1.9,still:!0,geometry:()=>l([s(f(i(n(e(21),.42,{detail:1,cuts:3,rough:.14,squash:[1.25,.62,1]}),{p:[0,.08,0]}),i(n(e(8),.2,{detail:1,cuts:2,rough:.12,squash:[1,.7,1.2]}),{p:[.46,.02,.24]})),{c:e=>e.ny>.45?`#77806a`:e.g%4==0?`#565e58`:`#676e66`,v:.09,top:.2})])}],V={value:new y},H=e=>h({key:e?`weed`:`bedstone`,surfaced:!1,patch:t=>{t.uniforms.uWho=V,t.vertexShader=t.vertexShader.replace(`void main() {`,`uniform vec3 uWho;
void main() {`).replace(`#include <project_vertex>`,`{ vec4 root = instanceMatrix * vec4( 0.0, 0.0, 0.0, 1.0 ); float up = max( 0.0, position.y ), ph = root.x * 0.35 + root.z * 0.27;
    vec2 ab = uWho.xz - cameraPosition.xz, ap = root.xz - cameraPosition.xz; float d = length( ap ), off = length( ap - ab * clamp( dot( ap, ab ) / max( dot( ab, ab ), 0.01 ), 0.0, 1.0 ) );
    float grown = smoothstep( 1.2, 3.6, d ) * mix( 0.22, 1.0, smoothstep( 0.6, 1.9, off ) ) * ( 1.0 - smoothstep( 24.0, 31.0, d ) ); transformed *= vec3( 0.5 + 0.5 * grown, grown, 0.5 + 0.5 * grown );
    ${e?``:`up = 0.0;`}
    transformed.x += ( sin( uTime * 0.75 + ph + up * 0.8 ) * 0.13 + sin( uTime * 0.31 + ph * 0.4 ) * 0.10 ) * up; transformed.z += cos( uTime * 0.62 + ph * 1.3 + up * 0.7 ) * 0.11 * up; }
#include <project_vertex>`)}});function se(e){let t=e.attributes.normal;for(let e=0;e<t.count;e++)t.setXYZ(e,t.getX(e)*.25,1,t.getZ(e)*.25);return e.normalizeNormals(),e}var U=(e,t,n)=>{let r=Math.imul(Math.floor(e)*374761393+Math.floor(t)*668265263+n*0x7fffffff,0x4bf19f61),i=Math.imul(r^r>>>13,0x41c64e6d);return((i^i>>>16)>>>0)/4294967296},ce=4,W=13,le=()=>l([s(i(p([{y:-.17,rx:.008,rz:.03},{y:-.08,rx:.02,rz:.042},{y:.03,rx:.028,rz:.06},{y:.12,rx:.022,rz:.045},{y:.17,rx:.006,rz:.012}],{n:7}),{r:[Math.PI/2,0,0]}),{c:e=>e.ny>.25?`#4c6560`:e.ny<-.25?`#e4e2cd`:`#a9b6a6`,v:.05,top:.05,line:0}),s(i(p([{y:0,rx:.004,rz:.012},{y:.09,rx:.003,rz:.07}],{n:4}),{p:[0,0,-.16],r:[-Math.PI/2,0,0]}),{c:`#6d7f72`,line:0})]),ue=()=>h({key:`minnow`,surfaced:!1,patch:e=>{e.vertexShader=e.vertexShader.replace(`#include <project_vertex>`,`transformed.x += sin( uTime * 13.0 + instanceMatrix[3].x * 3.0 + instanceMatrix[3].z * 5.0 - position.z * 14.0 ) * 0.045 * smoothstep( 0.10, - 0.2, position.z );
#include <project_vertex>`)}});function G(){let n=new r,i=e(90210),o={uTime:{value:0},uLevel:{value:0},uEye:{value:new y},uDown:{value:new y(0,-1,0)},uTint:{value:new d},uDay:{value:1},uPx:{value:700}},s=e=>Float32Array.from({length:e*4},()=>i()),l=new a;{let e=new T(1,1,1,4);l.index=e.index,l.setAttribute(`position`,e.attributes.position),l.setAttribute(`aSeed`,new S(s(F),4)),l.instanceCount=F}let u=new C(l,new g({name:`sunk-rays`,vertexShader:I,fragmentShader:ne,uniforms:o,transparent:!0,depthWrite:!1,blending:2,side:2})),f=new c;f.setAttribute(`position`,new v(new Float32Array(720),3)),f.setAttribute(`aSeed`,new v(Float32Array.from({length:720},()=>i()),3));let p=new _(f,new g({name:`sunk-motes`,vertexShader:re,fragmentShader:ie,uniforms:o,transparent:!0,depthWrite:!1})),h=new a,w=new S(new Float32Array(560),4).setUsage(ee);{let e=new T(2,2);h.index=e.index,h.setAttribute(`position`,e.attributes.position),h.setAttribute(`uv`,e.attributes.uv),h.setAttribute(`aAt`,w),h.instanceCount=0}let E=new C(h,new g({name:`sunk-bubbles`,vertexShader:N,fragmentShader:P,uniforms:o,transparent:!0,depthWrite:!1})),D=H(!0),O=H(!1),k=B.map(e=>{let t=new m(e.still?e.geometry():se(e.geometry()),e.still?O:D,Math.ceil(oe*e.share*1.35));return t.count=0,t.instanceColor=new S(new Float32Array(t.instanceMatrix.count*3).fill(1),3),t}),A=new m(le(),ue(),52);for(let[e,t]of[[u,6],[p,7],[E,8]])e.renderOrder=t;for(let e of[u,p,E,...k,A])e.frustumCulled=!1,n.add(e);let M=[],z=Array.from({length:ce},()=>({x:0,y:0,z:0,tx:0,ty:0,tz:0,size:1,until:0,there:!1})),G=new b,K=new x,q=new y,J=new y,Y=new t(0,0,0,`YXZ`),X=new d,Z=NaN,Q=NaN,$=(e,t)=>{let n=Math.floor(e.x/L),r=Math.floor(e.z/L),i=k.map(()=>0);Z=n,Q=r;for(let e=n-R;e<=n+R;e++)for(let n=r-R;n<=r+R;n++)for(let r=0;r<ae;r++){let a=(e+U(e,n,r*3+1))*L,o=(n+U(e,n,r*3+2))*L,s=U(e,n,r*3+3),c=Math.sin(a*.13+1.3)*Math.cos(o*.115-.6)+.35*Math.sin(a*.41-o*.33),l=c<.3+s*.35;if(l&&s>.09)continue;let u=t.water(a,o);if(u===null||u.kind===`lava`||u.depth<1.1)continue;let{depth:d,level:f}=u,p=t.height(a,o),m=l?3:s<.4?d>2.6&&c>.72?0:1:s<.88?1:2,h=B[m],g=k[m];if(i[m]>=g.instanceMatrix.count)continue;let _=U(a*7,o*7,5),v=Math.min(h.low+(h.high-h.low)*_,(d-.4)/2.6+(m===0?0:1))*(m===0&&d>6?1.2:1);g.setMatrixAt(i[m],G.compose(q.set(a,Math.min(p,f),o),K.setFromEuler(Y.set(0,_*6.28,0)),J.set(v,v*(.85+.4*s),v))),g.setColorAt(i[m],X.setRGB(.82+.3*_,.86+.24*s,.78+.2*_)),i[m]++}k.forEach((e,t)=>{e.count=i[t],e.instanceMatrix.needsUpdate=!0,e.instanceColor.needsUpdate=!0})},et=(e,t,n,r,a)=>{let o=0;for(let s of z){let c=Math.hypot(s.x-n.x,s.z-n.z);if(!s.there||c>30||t>s.until){let e=i()*6.28,o=s.there&&c<30?4+i()*8:9+i()*9,l=(s.there&&c<30?s.x:n.x)+Math.sin(e)*o,u=(s.there&&c<30?s.z:n.z)+Math.cos(e)*o,d=a.water(l,u);s.until=t+3+i()*5,d&&d.depth>2&&d.kind!==`lava`?(s.tx=l,s.tz=u,s.ty=r-d.depth+.7+i()*Math.max(.2,d.depth-1.6),(!s.there||c>30)&&(s.x=l,s.y=s.ty,s.z=u,s.size=.8+i()*.9,s.there=!0)):c>30&&(s.there=!1)}let l=Math.hypot(s.x-n.x,s.y-n.y,s.z-n.z),u=1-Math.exp(-e*(l<3.5?1.8:.42));l<3.5&&(s.tx=s.x+(s.x-n.x)*2.2,s.tz=s.z+(s.z-n.z)*2.2,s.until=t+2),s.x+=(s.tx-s.x)*u,s.y+=(s.ty-s.y)*u,s.z+=(s.tz-s.z)*u;for(let e=0;e<W;e++,o++){if(!s.there){A.setMatrixAt(o,G.makeScale(0,0,0));continue}let n=e*2.39996,i=.35+e/W*1.25,a=.55+e%3*.08,c=t*a+n,l=Math.sin(c)*i,u=Math.sin(c*2)*i*.45+Math.cos(n)*i*.5,d=Math.sin(c*.7+n)*.35*i,f=Math.cos(c)*i*a+(s.tx-s.x)*.42,p=Math.cos(c*2)*i*.9*a+(s.tz-s.z)*.42,m=Math.cos(c*.7+n)*.25*i*a+(s.ty-s.y)*.42;q.set(s.x+l,Math.min(r-.25,s.y+d),s.z+u);let h=s.size*(.8+.4*(e*7%5)/5);A.setMatrixAt(o,G.compose(q,K.setFromEuler(Y.set(-Math.atan2(m,Math.hypot(f,p)),Math.atan2(f,p),0)),J.setScalar(h)))}}A.instanceMatrix.needsUpdate=!0};return{object:n,update(e,t,n,r,a,s,c,l,u,d){let f=Math.min(e,.1);V.value.copy(d),o.uTime.value=t,o.uLevel.value=r,o.uEye.value.copy(n),o.uDay.value=a===`swamp`?s*.35:s,o.uDown.value.set(-c.x*.5,-1,-c.z*.5).normalize(),o.uTint.value.copy(l).lerp(de,.45),o.uPx.value=globalThis.innerHeight??700,(Math.floor(n.x/L)!==Z||Math.floor(n.z/L)!==Q)&&$(n,u),et(f,t,n,r,u);for(let e of j.splice(0))for(let t=0;t<e.n&&M.length<te;t++)M.push([e.x+(i()-.5)*e.wide*2,e.y+(i()-.5)*e.wide,e.z+(i()-.5)*e.wide*2,.018+i()*i()*.07,-t*.05,i()*6.28]);let p=w.array,m=0;for(let e=M.length-1;e>=0;e--){let t=M[e];t[4]+=f,t[4]>0&&(t[1]+=f*(.75+t[3]*11),t[0]+=Math.sin(t[4]*5+t[5])*f*.22,t[2]+=Math.cos(t[4]*4.3+t[5])*f*.22,t[3]*=1+f*.09),t[1]>r-.03||t[4]>14?(M[e]=M[M.length-1],M.pop()):t[4]<=0||(p[m*4]=t[0],p[m*4+1]=t[1],p[m*4+2]=t[2],p[m*4+3]=t[3],m++)}h.instanceCount=m,E.visible=m>0,w.needsUpdate=m>0},dispose(){n.removeFromParent();for(let e of[u,p,E])e.geometry.dispose(),e.material.dispose();for(let e of k)e.geometry.dispose(),e.dispose();A.geometry.dispose(),A.material.dispose(),A.dispose(),D.dispose(),O.dispose()}}}var de=new d(`#ffffff`),K=(e,t,n,r)=>({high:new d(e),low:new d(t),thick:n,murk:r}),q={lake:K(`#4b8a84`,`#1d4a54`,.036,.056),river:K(`#5b8b74`,`#1d4040`,.05,.075),sea:K(`#3f8f9c`,`#164459`,.026,.045),swamp:K(`#56602f`,`#1c2414`,.12,.17),lava:K(`#a8300a`,`#5a1204`,.4,.4)},J=24,Y=95,X=`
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
}`,Q={on:!1,depth:0};function $(){let e=new r,t={uTime:w.uTime,uThick:{value:.05},uDay:{value:1},uWater:{value:new d},uSky:{value:new d},uSunDir:{value:new y(0,1,0)}};e.name=`sunk`,e.visible=!1;let n=new C(new u(Y,48).rotateX(Math.PI/2),new g({name:`sunk`,vertexShader:X,fragmentShader:Z,uniforms:t,side:2,fog:!1}));n.frustumCulled=!1,n.name=`sunk`;let i=G();e.add(n,i.object);let a=new d,o=!1,s=0,c=!1;return{object:e,get on(){return o},get depth(){return s},update(r,{eye:l,water:u,day:d,mood:f,sun:p,hemi:m,over:h,ground:g,who:_}){if(o=u!==null&&l.y<u.level-.04,e.visible=Q.on=o,Q.depth=o&&u?u.level-l.y:0,!o||!u){if(c){c=!1;for(let e of h)e.visible=!0;w.uHaze.value.x=0,w.uSunk.value.set(0,0,0,0)}s=0;return}s=u.level-l.y;let v=q[u.kind],y=Math.min(1,s/J),b=(.17+.83*d)*(1-.3*y);a.copy(v.high).lerp(v.low,Math.sqrt(y)).multiplyScalar(b),t.uSky.value.copy(f.fog).lerp(f.sky,.4).multiplyScalar(.95),t.uWater.value.copy(a),t.uDay.value=d,t.uSunDir.value.copy(p.position).sub(p.target.position).normalize();let x=v.thick+(v.murk-v.thick)*y;t.uThick.value=x,n.position.set(l.x,u.level,l.z),f.fog.copy(a),f.sky.copy(a),f.fogNear=.05/x,f.fogFar=2.1/x,w.uHaze.value.set(x,0,0,0),w.uHazeSun.value.w=0,w.uSunk.value.set(d*(u.kind===`swamp`?.25:1),u.level,w.uTime.value,v.thick*1.7),i.update(r,w.uTime.value,l,u.level,u.kind,d,t.uSunDir.value,a,g,_),p.intensity*=1-.5*y,p.color.lerp(v.high,.35+.3*y),m.intensity*=1-.12*y,m.color.lerp(v.high,.5);for(let e of h)e.visible=!1;c=!0},dispose(){Q.on=!1,e.removeFromParent(),n.geometry.dispose(),n.material.dispose(),i.dispose(),c&&(w.uHaze.value.x=0,w.uSunk.value.set(0,0,0,0))}}}export{k as a,D as i,Q as n,A as o,M as r,$ as t};