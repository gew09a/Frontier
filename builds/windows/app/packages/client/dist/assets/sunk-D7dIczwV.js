import{Us as e}from"./icons-DsoEgUfB.js";import{Ai as t,Bi as n,Ji as r,Ri as i,Si as a,Sr as o,Vi as s,Xn as c,Zn as l,ai as u,ci as d,cr as f,dr as p,gr as m,ji as h,lr as g,mi as _,oi as v,pi as y,pr as b,ra as x,si as S,sr as C,wi as w,xi as T,yi as E}from"./index-DStLC9Oi.js";var D=288e4,O=e=>(e%D+D)%D/D,k=(e,t,n)=>{let r=Math.min(1,Math.max(0,(n-e)/(t-e)));return r*r*(3-2*r)},A=e=>Math.max(1-k(.115,.19,e),k(.81,.885,e)),j=e=>e<.13||e>=.87?`night`:e<.36?`early`:e<.66?`day`:`late`,M=[];function N(e,t,n,r=4,i=.12){M.length<24&&M.push({x:e,y:t,z:n,n:r,wide:i})}var ee=140,te=`
attribute vec4 aAt;
varying vec2 vUv;
void main() { vUv = uv * 2.0 - 1.0; vec4 v = viewMatrix * vec4( aAt.xyz, 1.0 ); v.xy += position.xy * aAt.w; gl_Position = projectionMatrix * v; }`,ne=`
varying vec2 vUv;
uniform vec3 uTint;
void main() {
  float r = length( vUv ); if ( r > 1.0 ) discard;
  // A ring, thin below and bright above, and one glint.
  float ring = smoothstep( 0.62, 0.92, r ) * ( 0.45 + 0.55 * smoothstep( -0.6, 0.9, vUv.y ) ), glint = 1.0 - smoothstep( 0.10, 0.24, length( vUv - vec2( -0.34, 0.40 ) ) );
  gl_FragColor = vec4( mix( uTint, vec3( 1.0 ), 0.55 ), max( ring * 0.75, glint * 0.95 ) + 0.10 );
  #include <colorspace_fragment>
}`,P=16,F=`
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
}`,I=`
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
}`,L=8,R=4,ae=26,oe=2106;function z(e,t,n,r){let i=[],a=[],o=[],s=Math.cos(r),c=Math.sin(r);for(let r=0;r<=6;r++){let a=r/6,o=t/2*(r===6?.08:(.65+.6*a)*(1-a*a*.55)),l=n*a*a,u=e*a-.08;for(let e of[-1,1]){let t=e*o,n=l+e*.02*Math.sin(a*7);i.push(t*s+n*c,u,-t*c+n*s)}}for(let e=0;e<6;e++){let t=e*2;a.push(t,t+1,t+3,t,t+3,t+2),a.push(t,t+3,t+1,t,t+2,t+3),o.push(e,e,e,e)}return{p:i,f:a,g:o}}var B=[{share:.4,low:.7,high:1.5,geometry:()=>l([c(C(...[0,1,2,3,4,5,6].map(e=>z(1.2+e*7%5*.27,.085,.22+e%3*.17,e*.93))),{c:e=>e.y>1.4?`#8d9a4c`:e.y>.7?`#6f8443`:`#56703c`,v:.09,top:.1,line:0})])},{share:.44,low:.6,high:1.25,geometry:()=>l([c(C(...Array.from({length:9},(e,t)=>b(z(.5+t*5%4*.13,.07,.2+t%4*.07,t*2.4),{p:[Math.sin(t*2.4)*.13,0,Math.cos(t*2.4)*.13]}))),{c:e=>e.y>.35?`#6d8146`:`#47603a`,v:.1,top:.12,line:0})])},{share:.16,low:.6,high:1.2,geometry:()=>l([c(C(...Array.from({length:6},(e,t)=>{let n=t*1.05,r=.45+t%3*.14;return p([[0,-.05,0],[Math.sin(n)*.12,r*.45,Math.cos(n)*.12],[Math.sin(n)*.3,r,Math.cos(n)*.3]],[.05,.045,.03],5)})),{c:e=>e.y>.4?`#a5654f`:`#6f4240`,v:.08,top:.12})])},{share:.1,low:.5,high:1.9,still:!0,geometry:()=>l([c(C(b(g(e(21),.42,{detail:1,cuts:3,rough:.14,squash:[1.25,.62,1]}),{p:[0,.08,0]}),b(g(e(8),.2,{detail:1,cuts:2,rough:.12,squash:[1,.7,1.2]}),{p:[.46,.02,.24]})),{c:e=>e.ny>.45?`#77806a`:e.g%4==0?`#565e58`:`#676e66`,v:.09,top:.2})])}],V={value:new x},H=e=>m({key:e?`weed`:`bedstone`,surfaced:!1,patch:t=>{t.uniforms.uWho=V,t.vertexShader=t.vertexShader.replace(`void main() {`,`uniform vec3 uWho;
void main() {`).replace(`#include <project_vertex>`,`{ vec4 root = instanceMatrix * vec4( 0.0, 0.0, 0.0, 1.0 ); float up = max( 0.0, position.y ), ph = root.x * 0.35 + root.z * 0.27;
    vec2 ab = uWho.xz - cameraPosition.xz, ap = root.xz - cameraPosition.xz; float d = length( ap ), off = length( ap - ab * clamp( dot( ap, ab ) / max( dot( ab, ab ), 0.01 ), 0.0, 1.0 ) );
    float grown = smoothstep( 1.2, 3.6, d ) * mix( 0.22, 1.0, smoothstep( 0.6, 1.9, off ) ) * ( 1.0 - smoothstep( 24.0, 31.0, d ) ); transformed *= vec3( 0.5 + 0.5 * grown, grown, 0.5 + 0.5 * grown );
    ${e?``:`up = 0.0;`}
    transformed.x += ( sin( uTime * 0.75 + ph + up * 0.8 ) * 0.13 + sin( uTime * 0.31 + ph * 0.4 ) * 0.10 ) * up; transformed.z += cos( uTime * 0.62 + ph * 1.3 + up * 0.7 ) * 0.11 * up; }
#include <project_vertex>`)}});function se(e){let t=e.attributes.normal;for(let e=0;e<t.count;e++)t.setXYZ(e,t.getX(e)*.25,1,t.getZ(e)*.25);return e.normalizeNormals(),e}var U=(e,t,n)=>{let r=Math.imul(Math.floor(e)*374761393+Math.floor(t)*668265263+n*0x7fffffff,0x4bf19f61),i=Math.imul(r^r>>>13,0x41c64e6d);return((i^i>>>16)>>>0)/4294967296},ce=4,W=13,le=()=>l([c(b(f([{y:-.17,rx:.008,rz:.03},{y:-.08,rx:.02,rz:.042},{y:.03,rx:.028,rz:.06},{y:.12,rx:.022,rz:.045},{y:.17,rx:.006,rz:.012}],{n:7}),{r:[Math.PI/2,0,0]}),{c:e=>e.ny>.25?`#4c6560`:e.ny<-.25?`#e4e2cd`:`#a9b6a6`,v:.05,top:.05,line:0}),c(b(f([{y:0,rx:.004,rz:.012},{y:.09,rx:.003,rz:.07}],{n:4}),{p:[0,0,-.16],r:[-Math.PI/2,0,0]}),{c:`#6d7f72`,line:0})]),ue=()=>m({key:`minnow`,surfaced:!1,patch:e=>{e.vertexShader=e.vertexShader.replace(`#include <project_vertex>`,`transformed.x += sin( uTime * 13.0 + instanceMatrix[3].x * 3.0 + instanceMatrix[3].z * 5.0 - position.z * 14.0 ) * 0.045 * smoothstep( 0.10, - 0.2, position.z );
#include <project_vertex>`)}});function G(){let o=new E,c=e(90210),l={uTime:{value:0},uLevel:{value:0},uEye:{value:new x},uDown:{value:new x(0,-1,0)},uTint:{value:new d},uDay:{value:1},uPx:{value:700}},f=e=>Float32Array.from({length:e*4},()=>c()),p=new a;{let e=new i(1,1,1,4);p.index=e.index,p.setAttribute(`position`,e.attributes.position),p.setAttribute(`aSeed`,new T(f(P),4)),p.instanceCount=P}let m=new h(p,new r({name:`sunk-rays`,vertexShader:F,fragmentShader:I,uniforms:l,transparent:!0,depthWrite:!1,blending:2,side:2})),g=new v;g.setAttribute(`position`,new u(new Float32Array(720),3)),g.setAttribute(`aSeed`,new u(Float32Array.from({length:720},()=>c()),3));let b=new n(g,new r({name:`sunk-motes`,vertexShader:re,fragmentShader:ie,uniforms:l,transparent:!0,depthWrite:!1})),S=new a,C=new T(new Float32Array(560),4).setUsage(y);{let e=new i(2,2);S.index=e.index,S.setAttribute(`position`,e.attributes.position),S.setAttribute(`uv`,e.attributes.uv),S.setAttribute(`aAt`,C),S.instanceCount=0}let D=new h(S,new r({name:`sunk-bubbles`,vertexShader:te,fragmentShader:ne,uniforms:l,transparent:!0,depthWrite:!1})),O=H(!0),k=H(!1),A=B.map(e=>{let t=new w(e.still?e.geometry():se(e.geometry()),e.still?k:O,Math.ceil(oe*e.share*1.35));return t.count=0,t.instanceColor=new T(new Float32Array(t.instanceMatrix.count*3).fill(1),3),t}),j=new w(le(),ue(),52);for(let[e,t]of[[m,6],[b,7],[D,8]])e.renderOrder=t;for(let e of[m,b,D,...A,j])e.frustumCulled=!1,o.add(e);let N=[],z=Array.from({length:ce},()=>({x:0,y:0,z:0,tx:0,ty:0,tz:0,size:1,until:0,there:!1})),G=new t,K=new s,q=new x,J=new x,Y=new _(0,0,0,`YXZ`),X=new d,Z=NaN,Q=NaN,$=(e,t)=>{let n=Math.floor(e.x/L),r=Math.floor(e.z/L),i=A.map(()=>0);Z=n,Q=r;for(let e=n-R;e<=n+R;e++)for(let n=r-R;n<=r+R;n++)for(let r=0;r<ae;r++){let a=(e+U(e,n,r*3+1))*L,o=(n+U(e,n,r*3+2))*L,s=U(e,n,r*3+3),c=Math.sin(a*.13+1.3)*Math.cos(o*.115-.6)+.35*Math.sin(a*.41-o*.33),l=c<.3+s*.35;if(l&&s>.09)continue;let u=t.water(a,o);if(u===null||u.kind===`lava`||u.depth<1.1)continue;let{depth:d,level:f}=u,p=t.height(a,o),m=l?3:s<.4?d>2.6&&c>.72?0:1:s<.88?1:2,h=B[m],g=A[m];if(i[m]>=g.instanceMatrix.count)continue;let _=U(a*7,o*7,5),v=Math.min(h.low+(h.high-h.low)*_,(d-.4)/2.6+(m===0?0:1))*(m===0&&d>6?1.2:1);g.setMatrixAt(i[m],G.compose(q.set(a,Math.min(p,f),o),K.setFromEuler(Y.set(0,_*6.28,0)),J.set(v,v*(.85+.4*s),v))),g.setColorAt(i[m],X.setRGB(.82+.3*_,.86+.24*s,.78+.2*_)),i[m]++}A.forEach((e,t)=>{e.count=i[t],e.instanceMatrix.needsUpdate=!0,e.instanceColor.needsUpdate=!0})},et=(e,t,n,r,i)=>{let a=0;for(let o of z){let s=Math.hypot(o.x-n.x,o.z-n.z);if(!o.there||s>30||t>o.until){let e=c()*6.28,a=o.there&&s<30?4+c()*8:9+c()*9,l=(o.there&&s<30?o.x:n.x)+Math.sin(e)*a,u=(o.there&&s<30?o.z:n.z)+Math.cos(e)*a,d=i.water(l,u);o.until=t+3+c()*5,d&&d.depth>2&&d.kind!==`lava`?(o.tx=l,o.tz=u,o.ty=r-d.depth+.7+c()*Math.max(.2,d.depth-1.6),(!o.there||s>30)&&(o.x=l,o.y=o.ty,o.z=u,o.size=.8+c()*.9,o.there=!0)):s>30&&(o.there=!1)}let l=Math.hypot(o.x-n.x,o.y-n.y,o.z-n.z),u=1-Math.exp(-e*(l<3.5?1.8:.42));l<3.5&&(o.tx=o.x+(o.x-n.x)*2.2,o.tz=o.z+(o.z-n.z)*2.2,o.until=t+2),o.x+=(o.tx-o.x)*u,o.y+=(o.ty-o.y)*u,o.z+=(o.tz-o.z)*u;for(let e=0;e<W;e++,a++){if(!o.there){j.setMatrixAt(a,G.makeScale(0,0,0));continue}let n=e*2.39996,i=.35+e/W*1.25,s=.55+e%3*.08,c=t*s+n,l=Math.sin(c)*i,u=Math.sin(c*2)*i*.45+Math.cos(n)*i*.5,d=Math.sin(c*.7+n)*.35*i,f=Math.cos(c)*i*s+(o.tx-o.x)*.42,p=Math.cos(c*2)*i*.9*s+(o.tz-o.z)*.42,m=Math.cos(c*.7+n)*.25*i*s+(o.ty-o.y)*.42;q.set(o.x+l,Math.min(r-.25,o.y+d),o.z+u);let h=o.size*(.8+.4*(e*7%5)/5);j.setMatrixAt(a,G.compose(q,K.setFromEuler(Y.set(-Math.atan2(m,Math.hypot(f,p)),Math.atan2(f,p),0)),J.setScalar(h)))}}j.instanceMatrix.needsUpdate=!0};return{object:o,update(e,t,n,r,i,a,o,s,u,d){let f=Math.min(e,.1);V.value.copy(d),l.uTime.value=t,l.uLevel.value=r,l.uEye.value.copy(n),l.uDay.value=i===`swamp`?a*.35:a,l.uDown.value.set(-o.x*.5,-1,-o.z*.5).normalize(),l.uTint.value.copy(s).lerp(de,.45),l.uPx.value=globalThis.innerHeight??700,(Math.floor(n.x/L)!==Z||Math.floor(n.z/L)!==Q)&&$(n,u),et(f,t,n,r,u);for(let e of M.splice(0))for(let t=0;t<e.n&&N.length<ee;t++)N.push([e.x+(c()-.5)*e.wide*2,e.y+(c()-.5)*e.wide,e.z+(c()-.5)*e.wide*2,.018+c()*c()*.07,-t*.05,c()*6.28]);let p=C.array,m=0;for(let e=N.length-1;e>=0;e--){let t=N[e];t[4]+=f,t[4]>0&&(t[1]+=f*(.75+t[3]*11),t[0]+=Math.sin(t[4]*5+t[5])*f*.22,t[2]+=Math.cos(t[4]*4.3+t[5])*f*.22,t[3]*=1+f*.09),t[1]>r-.03||t[4]>14?(N[e]=N[N.length-1],N.pop()):t[4]<=0||(p[m*4]=t[0],p[m*4+1]=t[1],p[m*4+2]=t[2],p[m*4+3]=t[3],m++)}S.instanceCount=m,D.visible=m>0,C.needsUpdate=m>0},dispose(){o.removeFromParent();for(let e of[m,b,D])e.geometry.dispose(),e.material.dispose();for(let e of A)e.geometry.dispose(),e.dispose();j.geometry.dispose(),j.material.dispose(),j.dispose(),O.dispose(),k.dispose()}}}var de=new d(`#ffffff`),K=(e,t,n,r)=>({high:new d(e),low:new d(t),thick:n,murk:r}),q={lake:K(`#4b8a84`,`#1d4a54`,.036,.056),river:K(`#5b8b74`,`#1d4040`,.05,.075),sea:K(`#3f8f9c`,`#164459`,.026,.045),swamp:K(`#56602f`,`#1c2414`,.12,.17),lava:K(`#a8300a`,`#5a1204`,.4,.4)},J=24,Y=95,X=`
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
}`,Q={on:!1,depth:0};function $(){let e=new E,t={uTime:o.uTime,uThick:{value:.05},uDay:{value:1},uWater:{value:new d},uSky:{value:new d},uSunDir:{value:new x(0,1,0)}};e.name=`sunk`,e.visible=!1;let n=new h(new S(Y,48).rotateX(Math.PI/2),new r({name:`sunk`,vertexShader:X,fragmentShader:Z,uniforms:t,side:2,fog:!1}));n.frustumCulled=!1,n.name=`sunk`;let i=G();e.add(n,i.object);let a=new d,s=!1,c=0,l=!1;return{object:e,get on(){return s},get depth(){return c},update(r,{eye:u,water:d,day:f,mood:p,sun:m,hemi:h,over:g,ground:_,who:v}){if(s=d!==null&&u.y<d.level-.04,e.visible=Q.on=s,Q.depth=s&&d?d.level-u.y:0,!s||!d){if(l){l=!1;for(let e of g)e.visible=!0;o.uHaze.value.x=0,o.uSunk.value.set(0,0,0,0)}c=0;return}c=d.level-u.y;let y=q[d.kind],b=Math.min(1,c/J),x=(.17+.83*f)*(1-.3*b);a.copy(y.high).lerp(y.low,Math.sqrt(b)).multiplyScalar(x),t.uSky.value.copy(p.fog).lerp(p.sky,.4).multiplyScalar(.95),t.uWater.value.copy(a),t.uDay.value=f,t.uSunDir.value.copy(m.position).sub(m.target.position).normalize();let S=y.thick+(y.murk-y.thick)*b;t.uThick.value=S,n.position.set(u.x,d.level,u.z),p.fog.copy(a),p.sky.copy(a),p.fogNear=.05/S,p.fogFar=2.1/S,o.uHaze.value.set(S,0,0,0),o.uHazeSun.value.w=0,o.uSunk.value.set(f*(d.kind===`swamp`?.25:1),d.level,o.uTime.value,y.thick*1.7),i.update(r,o.uTime.value,u,d.level,d.kind,f,t.uSunDir.value,a,_,v),m.intensity*=1-.5*b,m.color.lerp(y.high,.35+.3*b),h.intensity*=1-.12*b,h.color.lerp(y.high,.5);for(let e of g)e.visible=!1;l=!0},dispose(){Q.on=!1,e.removeFromParent(),n.geometry.dispose(),n.material.dispose(),i.dispose(),l&&(o.uHaze.value.x=0,o.uSunk.value.set(0,0,0,0))}}}export{A as a,O as i,Q as n,j as o,N as r,$ as t};