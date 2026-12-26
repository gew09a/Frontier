import{Co as e,Ma as t,gs as n}from"./icons-DYA81cxz.js";import{Cr as r,Ei as i,Er as a,Jn as o,Pi as s,Ti as c,Wi as l,Wn as u,_i as d,_r as f,ei as p,hi as m,ki as h,li as g,oa as _,wi as v}from"./index-DvilNPrx.js";var y=7,b=18,x=460,S=260,C=720,w=170,T=12,E=`
attribute vec4 aPuff;
attribute vec4 aLook;
attribute vec4 aTint;
varying vec2 vP;
varying float vDeep;
flat varying vec4 vLook;
`,D=`
vP = position.xy * 1.08;
vLook = aLook;
vec3 puffRight = vec3( viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0] ), puffUp = vec3( viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1] );
transformed = aPuff.xyz + ( puffRight * position.x + puffUp * position.y ) * aPuff.w * 1.08;
#include <project_vertex>
vDeep = -mvPosition.z;
`,O=`
varying vec2 vP;
varying float vDeep;
flat varying vec4 vLook;
uniform vec4 uSeeThrough;
`,k=`
{
  // Six lobes: one in the middle, five round it, melted together so that a column reads as one
  // rolling mass and not as a string of beads.
  float turn = vLook.y + vLook.w, sum = 0.0;
  vec3 n = vec3( 0.0 );
  for ( int i = 0; i < 6; i ++ ) {
    float k = float( i ), h = fract( sin( vLook.y * 12.9898 + k * 78.233 ) * 43758.5453 ), a = turn + k * 1.2566 + h * 0.5;
    vec2 c = i == 5 ? vec2( 0.0 ) : vec2( cos( a ), sin( a ) ) * ( 0.34 + 0.16 * h );
    float r = i == 5 ? 0.66 : 0.34 + 0.16 * h;
    vec2 q = ( vP - c ) / r;
    float d = length( q ), w = exp( ( 1.0 - d ) * r * 13.0 );
    sum += w; n += w * vec3( q, sqrt( max( 0.0, 1.0 - d * d ) ) );
  }
  float cover = smoothstep( 0.02, 0.34, log( sum ) / 13.0 );
  n = normalize( n );
  vec3 sun = normalize( ( viewMatrix * vec4( -0.62, 0.72, 0.5, 0.0 ) ).xyz );
  float t = dot( n, sun ), tone3 = mix( mix( 0.84, 0.97, smoothstep( -0.30, -0.02, t ) ), 1.10, smoothstep( 0.42, 0.66, t ) );
  vec3 paint = diffuseColor.rgb * tone3;
  // Close to the fire the undersides glow.
  paint = mix( paint, vec3( 0.86, 0.23, 0.05 ), vLook.z * smoothstep( 0.05, 0.75, -n.y ) );
  outgoingLight = mix( outgoingLight * tone3, paint, 0.72 );
  // Nothing hangs in front of the lens or between the player and the eye.
  float near = smoothstep( 1.5, 8.0, vDeep );
  if ( uSeeThrough.w > 0.0 ) near = min( near, mix( 0.12, 1.0, smoothstep( 0.7, 1.35, vDeep / max( -uSeeThrough.z, 0.1 ) ) ) );
  diffuseColor.a = cover * vLook.x * near;
  if ( diffuseColor.a < 0.004 ) discard;
}
#include <opaque_fragment>`,A=new _;function j(){let e=new c,t=(e,t)=>new d(e,t);e.setAttribute(`position`,t([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3)),e.setAttribute(`normal`,t([0,1,0,0,1,0,0,1,0,0,1,0],3)),e.setAttribute(`color`,t(Array(12).fill(1),3)),e.setAttribute(`aFx`,t(Array(12).fill(0),3)),e.setIndex([0,1,2,0,2,3]);let n=new Float32Array(C*T),l=new i(n,T,1);l.setUsage(m);for(let[t,n]of[`aPuff`,`aLook`,`aTint`].entries())e.setAttribute(n,new h(l,4,t*4));let _=f({key:`smoke`,fogBase:.3,patch:e=>{e.uniforms.uSeeThrough=a.uSeeThrough,e.vertexShader=e.vertexShader.replace(`void main() {`,`${E}
void main() {`).replace(`#include <project_vertex>`,D).replace(`#include <color_vertex>`,`#include <color_vertex>
vColor.rgb *= aTint.rgb;`),e.fragmentShader=e.fragmentShader.replace(`void main() {`,`${O}
void main() {`).replace(`#include <opaque_fragment>`,k)}});_.transparent=!0,_.depthWrite=!1;let v=new s(e,_);v.name=`puffs`,v.frustumCulled=!1,v.receiveShadow=!1,e.instanceCount=0,v.onBeforeRender=(e,t,n)=>{A.setFromMatrixPosition(n.matrixWorld)};let j=new Float32Array(C*4),M=new Float32Array(C*4),N=new Float32Array(C*3),P=new Float32Array(C*7),F=new Float32Array(C),I=new Uint16Array(C),L=new Uint8Array(C),R=0,z=0,B=-1,V=0,H=p(`#efe6da`),U=p(`#e4eef0`),W=p(`#55495a`),G=p(`#c7a67c`),K=p(`#6f5f60`),q=new g,J=Array(35).fill(null),Y=new Float32Array(35),X=new Float32Array(C).fill(1),Z=(e,t,n,r,i,a,o,s,c,l=1)=>{X[e]=l,j[e*4]=t,j[e*4+1]=n,j[e*4+2]=r,j[e*4+3]=i,M[e*4]=a,M[e*4+1]=o,M[e*4+2]=s,M[e*4+3]=c,N[e*3]=q.r,N[e*3+1]=q.g,N[e*3+2]=q.b},Q=(e,t)=>{let n=e*4,r=M[n+3],i=M[n],a=M[n+1],s=M[n+2],c=r>0;if(r===0)return!1;let l=c?(t+j[n+3])%i:t-j[n+3];if(l<0||l>=i)return!1;let u=l/i,d=r>1.5,f=j[n]*.731+j[n+2]*.317+j[n+3]*1.7,p=(f-Math.floor(f))*6.283,m=e*7,h,g,_,v,y;if(c){let t=l*l*.045*s,n=.12*u*a;h=.55*t+Math.sin(p+l)*n,g=.22*t+Math.cos(p*1.7+l)*n,_=l*s,v=(.5+.5*o(0,.14,u))*(d?1.15+2.5*u:1+1.7*u),y=o(0,.06,u)*(1-o(d?.42:.25,1,u))*(d?.8:.5)*X[e]}else{let e=a*2.1*(1-Math.exp(-l*3.2));h=Math.cos(p)*e,g=Math.sin(p)*e,_=s*(1-Math.exp(-l*2.4)),v=u**.35*1.35,y=(1-o(.35,1,u))*.9}return P[m]=j[n]+h,P[m+1]=j[n+1]+_,P[m+2]=j[n+2]+g,P[m+3]=a*v,P[m+4]=y,P[m+5]=p,P[m+6]=d?.75*(1-o(.02,.2,u)):0,y>.004};return{mesh:v,assign(e,t,n,r=[]){let i=0,a=e=>{if(!e.plume||e.quiet)return;let r=u(e.x-t,e.z-n)/Math.max(1,e.plume.size*1.6);if(r>w||i===35&&r>=Y[i-1])return;let a=Math.min(i,34);for(;a>0&&Y[a-1]>r;)J[a]=J[a-1],Y[a]=Y[a-1],a--;J[a]=e,Y[a]=r,i<35&&i++};for(let e of r)a(e);for(let t of e)a(t);R=0;let o=i===35?Y[--i]:w;for(let e=0;e<i;e++){let t=Math.min(1,(o-Y[e])/(w*.3)),n=J[e],r=n.plume,i=(r.tall??1)>1.5,a=Math.min(x-R,i?b:y),s=Math.cos(n.yaw),c=Math.sin(n.yaw),l=r.at[0]*n.sx,u=r.at[2]*n.sz,d=n.x+l*s+u*c,f=n.y+r.at[1]*n.sy,p=n.z-l*c+u*s,m=r.tall??1,h=(4.6+r.size*2.4)*(.6+.4*m);q.copy(r.wet?U:H).lerp(W,r.soot);let g=Math.abs(n.x*7.3+n.z*3.1)%h;for(let e=0;e<a;e++)Z(R+e,d,f,p,e/a*h+g,h,r.size,(.62+r.size*.5)*(.4+.6*m),i?2:1,t);R+=a}J.fill(null);for(let e=R;e<x;e++)M[e*4+3]=0},dust(e,t,n,i,a){let o=r.uTime.value;q.copy(G).lerp(K,a),Z(x+z,e,t,n,o,1.1+i*.35,i,i*.9,-1),z=(z+1)%S,B=o+4},update(){let t=r.uTime.value,i=t<B?C:R,a=0,{x:o,y:s,z:c}=A,u=e=>{let t=e*7;F[e]=(P[t]-o)**2+(P[t+1]-s)**2+(P[t+2]-c)**2};for(let e=0;e<V;e++){let n=I[e];n<i&&Q(n,t)&&(u(n),I[a++]=n,L[n]=1)}for(let e=0;e<i;e++)L[e]?L[e]=0:Q(e,t)&&(u(e),I[a++]=e);V=a;for(let e=1;e<a;e++){let t=I[e],n=F[t],r=e-1;for(;r>=0&&F[I[r]]<n;)I[r+1]=I[r],r--;I[r+1]=t}for(let e=0;e<a;e++){let r=I[e],i=r*7,a=e*T,o=r*3;n[a]=P[i],n[a+1]=P[i+1],n[a+2]=P[i+2],n[a+3]=P[i+3],n[a+4]=P[i+4],n[a+5]=P[i+5],n[a+6]=P[i+6],n[a+7]=t*.12,n[a+8]=N[o],n[a+9]=N[o+1],n[a+10]=N[o+2]}e.instanceCount=a,a&&(l.clearUpdateRanges(),l.addUpdateRange(0,a*T),l.needsUpdate=!0)},dispose(){e.dispose(),_.dispose()}}}var M=6,N=Array.from({length:M},(e,t)=>Math.sin(t/M*Math.PI*2)),P=Array.from({length:M},(e,t)=>Math.cos(t/M*Math.PI*2)),F=new Float64Array(M);function I(e,t,n,r,i=1.3){let a=e(t,n),o=0,s=0,c=0;for(let i=0;i<M;i++){let a=F[i]=e(t+N[i]*r,n+P[i]*r);o+=N[i]*a,s+=P[i]*a,c+=a}o/=M/2*r,s/=M/2*r,c/=M;let l=Math.hypot(o,s),u=l>i?i/l:1,d=Math.min(a+.06,(a+c)/2)-(l-l*u)*r*.6,f=0;for(let e=0;e<M;e++){let t=d+(N[e]*o+P[e]*s)*u*r-F[e];t>f&&(f=t)}return{y:d-Math.min(.32*r,Math.max(0,f-.05*r)*.8),gx:o*u,gz:s*u}}var L=(e,t)=>Math.min(3.4,Math.max(.6,n(e).r*t*(n(e).h>5?2.3:1)));function R(e,t){let n=Math.hypot(e.gx,e.gz);if(!t||n<.62)return[0,0];let r=Math.min(.1,(n-.62)*.22)/n;return[e.gx*r,e.gz*r]}function z(e,t,n,r){return e.setFromAxisAngle(B,t).multiply(H.setFromUnitVectors(B,V.set(-n,1,-r).normalize()))}var B=new _(0,1,0),V=new _,H=new l,U={tall_fern:1.4};function W(n,r,i,a,o){let s=e[r];return!s||!t.test(r)?null:s.k===`circle`&&s.h>2.6?I(n,i,a,Math.min(7,s.r*o*1.9),.7):I(n,i,a,Math.max(.5,(U[r]??(s.k===`circle`?s.r:.7))*o),.7)}var G=5,K=13,q=2.4,J=.08,Y=.24,X=e=>Math.min(K,Math.max(1,Math.round(e/G))),Z=class{x=0;z=0;frame=0;planes=new Float64Array(24);right=new _;up=new _;ahead=new _;ex=0;ey=0;ez=0;open=!0;sights=new Map;look(e,t,n){this.x=e,this.z=t,this.frame++;let r=n;if(!(this.open=!r?.isPerspectiveCamera)){let{right:e,up:t,ahead:n,planes:i}=this,a=Math.tan(r.fov*Math.PI/360)/r.zoom,o=Math.atan(a*r.aspect),s=Math.atan(a);e.set(1,0,0).applyQuaternion(r.quaternion),t.set(0,1,0).applyQuaternion(r.quaternion),n.set(0,0,-1).applyQuaternion(r.quaternion),this.ex=r.position.x,this.ey=r.position.y,this.ez=r.position.z;let c=(e,t,r,a)=>{let o=r*Math.cos(a),s=Math.sin(a);i[e]=t.x*o+n.x*s,i[e+1]=t.y*o+n.y*s,i[e+2]=t.z*o+n.z*s,i[e+3]=Math.hypot(i[e],i[e+2])};for(let n=0;n<2;n++){let r=n?Y:J,i=Math.min(o+r,1.5);c(n*12,e,1,i),c(n*12+4,e,-1,i),c(n*12+8,t,1,Math.min(s+r,1.5))}}return this}sees(e,t,n,r){if(this.open)return!0;let i=e-this.ex,a=t-this.ez,o=5+Math.sqrt(i*i+a*a)*.5,s=this.planes;for(let e=r?12:0,t=e+12;e<t;e+=4)if(s[e]*i+s[e+2]*a-s[e+1]*2+s[e+3]*n+Math.abs(s[e+1])*o<0)return!1;return!0}squares(e,t,n){let r=e*1e3+t+Math.min(n,900)/1e3,i=X(e),a=this.sights.get(r);if(a||this.sights.set(r,a={seen:new Uint8Array(i*i),count:0,frame:-1}),a.frame===this.frame)return a;a.frame=this.frame,a.count=0;let o=e/i,s=o*.7072+q;for(let r=0;r<a.seen.length;r++){let c=(Math.floor(r/i)/i-.5)*e,l=(r%i/i-.5)*e,u=Math.floor((this.x-c)/e+.5),d=Math.floor((this.x-c-o)/e+.5),f=Math.floor((this.z-l)/e+.5),p=Math.floor((this.z-l-o)/e+.5),m=0;for(let r=d;r<=u&&m<2;r++)for(let i=p;i<=f&&m<2;i++){let a=c+o/2+r*e,u=l+o/2+i*e,d=Math.sqrt((a-this.x)**2+(u-this.z)**2);d-s-1>=n||d+s+1<=t||!this.sees(a,u,s,!0)||(m=d-s<n&&d+s>t&&this.sees(a,u,s,!1)?2:Math.max(m,1))}a.seen[r]=m,m===2&&a.count++}return a}},Q=100,$=8,ee=(e,t)=>Math.floor((e%6.2832+6.2832)%6.2832*Q)+Math.min(t/$,.9995),te=e=>e.replace(`void main() {`,`attribute vec4 aSpot;
#define USE_INSTANCING
void main() {
float spotS = fract( aSpot.w ) * ${$.toFixed(1)}, spotA = floor( aSpot.w ) / ${Q.toFixed(1)}, spotC = cos( spotA ) * spotS, spotN = sin( spotA ) * spotS;
mat4 instanceMatrix = mat4( spotC, 0.0, - spotN, 0.0, 0.0, spotS, 0.0, 0.0, spotN, 0.0, spotC, 0.0, aSpot.x, aSpot.z, aSpot.y, 1.0 );`);function ne(e,t,n,r,i=0,a=1/0){let o=n.length/4,l=X(r),u=l*l,d=e=>Math.min(l-1,Math.max(0,Math.floor((e/r+.5)*l))),f=new Uint32Array(u+1),p=new Uint32Array(o),h=new Float32Array(n.length),g=new Uint32Array(o);for(let e=0;e<o;e++)p[e]=d(n[e*4])*l+d(n[e*4+1]),f[p[e]+1]++;for(let e=0;e<u;e++)f[e+1]+=f[e];let _=f.slice();for(let e=0;e<o;e++){let t=_[p[e]]++,r=e*4;g[t]=e,h[t*4]=n[r],h[t*4+1]=n[r+1],h[t*4+2]=(e+.5)/o,h[t*4+3]=ee(n[r+2],n[r+3])}let y=new c,b=new Float32Array(o*4),x=new v(b,4),S=new s(y,t);y.setIndex(e.index);for(let[t,n]of Object.entries(e.attributes))y.setAttribute(t,n);y.setAttribute(`aSpot`,x),y.instanceCount=0,x.setUsage(m),S.frustumCulled=!1,S.receiveShadow=!0,S.matrixAutoUpdate=!1;let C=new Uint8Array(u),w=-1,T=0,E=(e,t)=>{let n=f[e],r=f[e+1];for(;n<r;){let e=n+r>>1;g[e]<t?n=e+1:r=e}return n-f[e]};return{mesh:S,places:x,show(e,t){if(S.visible=e>0,!e)return;let n=Math.max(1,o>>6),s=Math.min(o,Math.ceil(e/n)*n),c=t.squares(r,i,a),l=s===w&&c.count>T*.6;for(let e=0;e<u&&l;e++)l=c.seen[e]<2||C[e]===1;if(l)return;w=s,T=c.count;let d=0;for(let e=0;e<u;e++)if(C[e]=+!!c.seen[e],C[e])for(let t=f[e]*4,n=t+E(e,s)*4;t<n;t++)b[d++]=h[t];if(!d)for(;d<4;d++)b[d]=h[d];y.instanceCount=d/4,x.clearUpdateRanges(),x.addUpdateRange(0,d),x.needsUpdate=!0},dispose(){S.removeFromParent(),y.dispose()}}}export{R as a,z as c,L as i,j as l,ne as n,I as o,te as r,W as s,Z as t};