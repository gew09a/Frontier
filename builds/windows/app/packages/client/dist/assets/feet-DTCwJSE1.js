import{Aa as e,Ri as t}from"./icons-BfW4maNQ.js";import{Ii as n,Pi as r,Qi as i,Ui as a,Wi as o,bn as s,cr as c,gn as l,ki as u,qi as d,sr as f,tr as p,u as m,wa as h,xi as g}from"./index-CVKvkmjz.js";var _=7,v=18,y=34,b=460,x=260,S=720,C=12,w=`
attribute vec4 aPuff;
attribute vec4 aLook;
attribute vec4 aTint;
varying vec2 vP;
varying float vDeep;
flat varying vec4 vLook;
`,T=`
vP = position.xy * 1.08;
vLook = aLook;
vec3 puffRight = vec3( viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0] ), puffUp = vec3( viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1] );
transformed = aPuff.xyz + ( puffRight * position.x + puffUp * position.y ) * aPuff.w * 1.08;
#include <project_vertex>
vDeep = -mvPosition.z;
`,E=`
varying vec2 vP;
varying float vDeep;
flat varying vec4 vLook;
uniform vec4 uSeeThrough;
`,D=`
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
#include <opaque_fragment>`,O=new h;function k(){let e=new a,t=(e,t)=>new n(e,t);e.setAttribute(`position`,t([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3)),e.setAttribute(`normal`,t([0,1,0,0,1,0,0,1,0,0,1,0],3)),e.setAttribute(`color`,t(Array(12).fill(1),3)),e.setAttribute(`aFx`,t(Array(12).fill(0),3)),e.setIndex([0,1,2,0,2,3]);let m=new Float32Array(S*C),h=new o(m,C,1);h.setUsage(r);for(let[t,n]of[`aPuff`,`aLook`,`aTint`].entries())e.setAttribute(n,new d(h,4,t*4));let k=p({key:`smoke`,fogBase:.3,patch:e=>{e.uniforms.uSeeThrough=c.uSeeThrough,e.vertexShader=e.vertexShader.replace(`void main() {`,`${w}
void main() {`).replace(`#include <project_vertex>`,T).replace(`#include <color_vertex>`,`#include <color_vertex>
vColor.rgb *= aTint.rgb;`),e.fragmentShader=e.fragmentShader.replace(`void main() {`,`${E}
void main() {`).replace(`#include <opaque_fragment>`,D)}});k.transparent=!0,k.depthWrite=!1;let A=new i(e,k);A.name=`puffs`,A.frustumCulled=!1,A.receiveShadow=!1,e.instanceCount=0,A.onBeforeRender=(e,t,n)=>{O.setFromMatrixPosition(n.matrixWorld)};let j=new Float32Array(S*4),M=new Float32Array(S*4),N=new Float32Array(S*3),P=new Float32Array(S*7),F=new Float32Array(S),I=new Uint16Array(S),L=new Uint8Array(S),R=0,z=0,B=-1,V=0,H=g(`#efe6da`),U=g(`#55495a`),W=g(`#c7a67c`),G=g(`#6f5f60`),K=new u,q=Array(y).fill(null),J=new Float32Array(y),Y=(e,t,n,r,i,a,o,s,c)=>{j[e*4]=t,j[e*4+1]=n,j[e*4+2]=r,j[e*4+3]=i,M[e*4]=a,M[e*4+1]=o,M[e*4+2]=s,M[e*4+3]=c,N[e*3]=K.r,N[e*3+1]=K.g,N[e*3+2]=K.b},X=(e,t)=>{let n=e*4,r=M[n+3],i=M[n],a=M[n+1],o=M[n+2],c=r>0;if(r===0)return!1;let l=c?(t+j[n+3])%i:t-j[n+3];if(l<0||l>=i)return!1;let u=l/i,d=r>1.5,f=j[n]*.731+j[n+2]*.317+j[n+3]*1.7,p=(f-Math.floor(f))*6.283,m=e*7,h,g,_,v,y;if(c){let e=l*l*.045*o,t=.12*u*a;h=.55*e+Math.sin(p+l)*t,g=.22*e+Math.cos(p*1.7+l)*t,_=l*o,v=(.5+.5*s(0,.14,u))*(d?1.15+2.5*u:1+1.7*u),y=s(0,.06,u)*(1-s(d?.42:.25,1,u))*(d?.8:.5)}else{let e=a*2.1*(1-Math.exp(-l*3.2));h=Math.cos(p)*e,g=Math.sin(p)*e,_=o*(1-Math.exp(-l*2.4)),v=u**.35*1.35,y=(1-s(.35,1,u))*.9}return P[m]=j[n]+h,P[m+1]=j[n+1]+_,P[m+2]=j[n+2]+g,P[m+3]=a*v,P[m+4]=y,P[m+5]=p,P[m+6]=d?.75*(1-s(.02,.2,u)):0,y>.004};return{mesh:A,assign(e,t,n,r=[]){let i=0;for(let a of[r,e])for(let e of a){if(!e.plume||e.quiet)continue;let r=l(e.x-t,e.z-n)/Math.max(1,e.plume.size*1.6);if(r>150||i===y&&r>=J[i-1])continue;let a=Math.min(i,33);for(;a>0&&J[a-1]>r;)q[a]=q[a-1],J[a]=J[a-1],a--;q[a]=e,J[a]=r,i<y&&i++}R=0;for(let e=0;e<i;e++){let t=q[e],n=t.plume,r=(n.tall??1)>1.5,i=Math.min(b-R,r?v:_),a=Math.cos(t.yaw),o=Math.sin(t.yaw),s=n.at[0]*t.sx,c=n.at[2]*t.sz,l=t.x+s*a+c*o,u=t.y+n.at[1]*t.sy,d=t.z-s*o+c*a,f=n.tall??1,p=(4.6+n.size*2.4)*(.6+.4*f);K.copy(H).lerp(U,n.soot);let m=Math.abs(t.x*7.3+t.z*3.1)%p;for(let e=0;e<i;e++)Y(R+e,l,u,d,e/i*p+m,p,n.size,(.62+n.size*.5)*(.4+.6*f),r?2:1);R+=i}q.fill(null);for(let e=R;e<b;e++)M[e*4+3]=0},dust(e,t,n,r,i){let a=f.uTime.value;K.copy(W).lerp(G,i),Y(b+z,e,t,n,a,1.1+r*.35,r,r*.9,-1),z=(z+1)%x,B=a+4},update(){let t=f.uTime.value,n=t<B?S:R,r=0,{x:i,y:a,z:o}=O,s=e=>{let t=e*7;F[e]=(P[t]-i)**2+(P[t+1]-a)**2+(P[t+2]-o)**2};for(let e=0;e<V;e++){let i=I[e];i<n&&X(i,t)&&(s(i),I[r++]=i,L[i]=1)}for(let e=0;e<n;e++)L[e]?L[e]=0:X(e,t)&&(s(e),I[r++]=e);V=r;for(let e=1;e<r;e++){let t=I[e],n=F[t],r=e-1;for(;r>=0&&F[I[r]]<n;)I[r+1]=I[r],r--;I[r+1]=t}for(let e=0;e<r;e++){let n=I[e],r=n*7,i=e*C,a=n*3;m[i]=P[r],m[i+1]=P[r+1],m[i+2]=P[r+2],m[i+3]=P[r+3],m[i+4]=P[r+4],m[i+5]=P[r+5],m[i+6]=P[r+6],m[i+7]=t*.12,m[i+8]=N[a],m[i+9]=N[a+1],m[i+10]=N[a+2]}e.instanceCount=r,r&&(h.clearUpdateRanges(),h.addUpdateRange(0,r*C),h.needsUpdate=!0)},dispose(){e.dispose(),k.dispose()}}}var A=6,j=Array.from({length:A},(e,t)=>Math.sin(t/A*Math.PI*2)),M=Array.from({length:A},(e,t)=>Math.cos(t/A*Math.PI*2)),N=new Float64Array(A);function P(e,t,n,r,i=1.3){let a=e(t,n),o=0,s=0,c=0;for(let i=0;i<A;i++){let a=N[i]=e(t+j[i]*r,n+M[i]*r);o+=j[i]*a,s+=M[i]*a,c+=a}o/=A/2*r,s/=A/2*r,c/=A;let l=Math.hypot(o,s),u=l>i?i/l:1,d=Math.min(a+.06,(a+c)/2)-(l-l*u)*r*.6,f=0;for(let e=0;e<A;e++){let t=d+(j[e]*o+M[e]*s)*u*r-N[e];t>f&&(f=t)}return{y:d-Math.min(.32*r,Math.max(0,f-.05*r)*.8),gx:o*u,gz:s*u}}var F=(t,n)=>Math.min(3.4,Math.max(.6,e(t).r*n*(e(t).h>5?2.3:1)));function I(e,t){let n=Math.hypot(e.gx,e.gz);if(!t||n<.62)return[0,0];let r=Math.min(.1,(n-.62)*.22)/n;return[e.gx*r,e.gz*r]}var L=new Set([`well`,`market`,`statue`,`fountain`,`banner`,`war_banner`,`lamp_post`,`signpost`,`notice_board`,`angel_statue`,`gibbet`,`scarecrow`,`dock`,`jetty`,`boardwalk`,`bridge`,`stone_bridge`,`plank_bridge`,`throne_ruin`]);function R(e,n,r,i,a){let o=t[n];if(L.has(n)||!o)return null;let s=o.k===`none`?.7:o.k===`circle`?o.r:o.k===`box`?Math.max(o.hx,o.hz):9,c=o.k===`none`?1:o.k===`gate`?9:o.h;return s*a>2.7||c*a>2.6?null:P(e,r,i,Math.max(.5,s*a),.36)}var z=.5,B=.5,V=3.5,H=/house|cottage|store|lodge|barn|inn|smithy|chapel|stables|hall|armory|windmill|keep|tower|hut/;function U(e){let n=t[e.kind],r=e.s,i={yaw:e.yaw,wild:0,door:0};if(n.k===`none`)return[];if(n.k===`circle`)return[{...i,x:e.x,z:e.z,hx:n.r*r*.94,hz:n.r*r*.94,round:!0,door:H.test(e.kind)?1.3:0}];if(n.k===`box`)return[{...i,x:e.x,z:e.z,hx:n.hx*r,hz:n.hz*r,round:!1,door:H.test(e.kind)?1.4:0}];let a=(n.hx-n.open)/2,o=(n.open+a)*r,s=Math.cos(e.yaw),c=Math.sin(e.yaw);return[-1,1].map(t=>({...i,x:e.x+s*o*t,z:e.z-c*o*t,hx:a*r,hz:n.hz*r,round:!1}))}var W=e=>{let t=e.kind===`boulder`||e.kind===`obsidian`;return{x:e.x,z:e.z,yaw:e.yaw,hx:e.r*(t?.92:.78),hz:e.r*(t?.92:.78),round:!0,wild:t?.5:1,door:0}};function G(e,t,n){let r=t-e.x,i=n-e.z;if(e.round)return Math.hypot(r,i)-e.hx;let a=Math.cos(e.yaw),o=Math.sin(e.yaw),s=Math.abs(r*a-i*o)-e.hx,c=Math.abs(r*o+i*a)-e.hz;return s>0&&c>0?Math.hypot(s,c):Math.max(s,c)}function K(e,t,n=z){let r=Math.round((e.maxX-e.minX)/n),i=Math.round((e.maxZ-e.minZ)/n),a=new Uint8Array(r*i*4);for(let e=0;e<a.length;e+=4)a[e]=255;for(let o of t){let t=(o.round?o.hx:Math.hypot(o.hx,o.hz))+V,s=Math.cos(o.yaw),c=Math.sin(o.yaw),l=Math.max(0,Math.floor((o.x-t-e.minX)/n)),u=Math.min(r-1,Math.ceil((o.x+t-e.minX)/n)),d=Math.max(0,Math.floor((o.z-t-e.minZ)/n)),f=Math.min(i-1,Math.ceil((o.z+t-e.minZ)/n));for(let t=d;t<=f;t++)for(let i=l;i<=u;i++){let l=e.minX+(i+.5)*n,u=e.minZ+(t+.5)*n,d=Math.max(0,Math.min(255,Math.round((G(o,l,u)+B)/4*255))),f=(t*r+i)*4;if(d<a[f]&&(a[f]=d,a[f+1]=o.wild*255),o.door){let e=l-o.x,t=u-o.z,n=e*c+t*s-o.hz,r=Math.abs(e*s-t*c);n>-.6&&n<2.4&&r<o.door+.4&&(a[f+2]=Math.max(a[f+2],255*Math.min(1,(o.door+.4-r)/.4)))}}}return m(a,r,i)}var q=`
uniform sampler2D uFeet;
vec3 feetAt( vec2 p ) { vec3 f = texture2D( uFeet, ( p - uRect.xy ) / uRect.zw ).rgb; return vec3( f.r * ${4 .toFixed(1)} - ${B.toFixed(1)}, f.g, f.b ); }
`;export{F as a,R as c,W as i,k as l,K as n,I as o,U as r,P as s,q as t};