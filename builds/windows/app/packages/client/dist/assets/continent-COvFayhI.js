import{Ct as e,Da as t,Et as n,Ja as r,Ur as i,Vi as a,Ya as o,Za as s,_a as c,at as l,ba as u,da as d,do as f,et as p,fa as m,fo as h,it as g,la as _,lt as v,nr as y,nt as b,rt as x,si as S,ut as C,va as w,xa as T}from"./icons-BXoxfgLU.js";import{$i as E,$n as ee,At as te,Bi as D,Br as ne,Ca as re,Di as O,Ea as ie,Ei as k,Fi as ae,Gi as oe,Hi as A,Hr as se,Ii as ce,Jr as j,Li as le,Mi as M,Ni as ue,Pi as N,Qi as P,Qr as de,Rr as fe,Ta as pe,Ti as me,Ui as he,Vi as ge,Vr as _e,X as et,Xi as tt,Xr as nt,Yi as rt,Zi as it,Zr as at,ai as ot,bn as F,ca as st,ea as ct,fa as lt,ga as ut,ha as dt,hi as ft,ii as pt,ir as mt,ji as ht,jt as gt,ki as I,kt as _t,la as en,li as tn,lr as nn,ma as L,na as rn,ni as R,nr as an,or as on,pa as sn,qr as cn,r as z,ra as ln,rr as un,sa as dn,si as B,sr as V,ti as fn,tr as pn,ua as mn,ur as hn,wa as H,xa as gn,yn as _n,zi as er,zr as tr}from"./index-Jt0j-291.js";import{a as nr,i as rr,n as ir,r as ar,t as or}from"./lie-DixhTrEx.js";import{_ as sr,b as cr,f as lr,g as ur,h as dr,m as fr,p as pr,t as mr,v as hr,x as gr,y as _r}from"./life-Cs47PzUJ.js";import{t as U}from"./light-C2VJ5ZOh.js";import{C as ei,S as ti,T as ni,c as ri,d as ii,f as ai,i as oi,l as si,o as ci,r as li,u as ui}from"./structures-DO_O-rXl.js";import{A as di,C as fi,D as pi,E as mi,S as hi,T as gi,a as _i,b as ea,c as ta,f as na,g as ra,h as ia,k as aa,m as oa,n as sa,r as ca,t as la,v as ua,w as da,x as fa,y as pa}from"./planting-DfVgJHTz.js";import{a as ma,i as ha,n as ga,r as _a,t as eo}from"./shared-labour-CFtpauRk.js";import{c as to}from"./feet-DOLWtOPv.js";import{a as W,c as no,d as ro,i as io,l as ao,o as oo,r as so,s as co,t as lo,u as uo}from"./realm-8eEVjDbN.js";import{t as fo}from"./quickBatch-shWwaOXa.js";import{t as po}from"./skyline-BUor_xe-.js";var mo={haze:`#b6c3c4`,mid:`#9dbacb`,high:`#5788b4`,cloud:`#ece7da`,under:`#8d98a4`,sun:`#ffe9c6`,sky:`#b6cade`,soil:`#7d7752`,sunI:3,hemiI:2.5,cover:.42,sight:4600,mist:0,mistTop:30,keep:.82,tint:`#e2e4e6`,rain:0,snow:0,ember:0,sand:0,motes:.35,beams:0,aurora:0,wild:0,storm:0,heat:0,dusk:0,gold:1,wind:.8},G=e=>({...mo,...e}),ho={sea:G({haze:`#c0d2d8`,mid:`#9cc0d4`,high:`#4d82b4`,sunI:3.2,sight:5200,motes:0,wind:1}),hollowdown:G({haze:`#c8d5d1`,mid:`#a5c7db`,high:`#4b86b8`,cloud:`#fbf6ea`,under:`#9aa6b2`,sun:`#ffe6b4`,sky:`#bcd4ea`,soil:`#8d8a56`,sunI:3.85,cover:.42,sight:5200,mist:1900,mistTop:26,keep:.96,tint:`#f3f0e4`}),sallowfen:G({haze:`#c0c8a6`,mid:`#adbfae`,high:`#6b929c`,cloud:`#e4e0c4`,under:`#96a08e`,sun:`#ffecb2`,sky:`#c0d2b8`,soil:`#7f7e4e`,sunI:3.6,hemiI:3,cover:.6,sight:1900,mist:300,mistTop:13,keep:.82,tint:`#e8ead4`,motes:.7,wind:.5}),elderwood:G({haze:`#abc79d`,mid:`#a7caaf`,high:`#548c8a`,cloud:`#eff4d8`,under:`#9aaa94`,sun:`#ffeca2`,sky:`#bcdfb0`,soil:`#8a9c50`,sunI:4,hemiI:2.8,cover:.46,sight:2300,mist:560,mistTop:34,keep:.92,tint:`#e8eee0`,motes:1,beams:1,wind:.6}),skerrow:G({haze:`#bfcfd4`,mid:`#9db8c8`,high:`#5884a4`,cloud:`#eceeec`,under:`#8494a0`,sun:`#fff2d8`,sky:`#b6cddf`,soil:`#7e8268`,sunI:3.5,hemiI:2.8,cover:.62,sight:3100,mist:1e3,mistTop:40,keep:.82,tint:`#e4e9ea`,rain:.25,motes:0,gold:.8,wind:1.5}),dawnreach:G({haze:`#d2d9cb`,mid:`#abccdb`,high:`#4a86bc`,cloud:`#fdf6e6`,under:`#9ca6b0`,sun:`#ffe5b0`,sky:`#bdd6ea`,soil:`#968a56`,sunI:4.1,cover:.34,sight:5e3,mist:1700,mistTop:24,keep:.94,tint:`#f0ebde`}),highmarch:G({haze:`#c4d7e4`,mid:`#93bddb`,high:`#3a78b8`,cloud:`#fdfaf2`,under:`#9fafbf`,sun:`#ffefca`,sky:`#bcd8f0`,soil:`#8a9566`,sunI:4.3,hemiI:3,cover:.38,sight:7600,keep:.95,tint:`#ebeef0`,motes:.2,wind:1.3}),amberveldt:G({haze:`#dccfac`,mid:`#b8cac8`,high:`#568eb8`,cloud:`#fbf0d8`,under:`#a49c92`,sun:`#ffdfa6`,sky:`#c6d0d8`,soil:`#9c8456`,sunI:3.5,cover:.26,sight:5200,keep:.94,tint:`#f1e8d6`,gold:1.1,wind:1.4,heat:.2}),jadewater:G({haze:`#b9d3bc`,mid:`#98c8c6`,high:`#4896ae`,cloud:`#f8f8e8`,under:`#98aa9e`,sun:`#fff0b8`,sky:`#b2dcc8`,soil:`#7e9450`,sunI:3.7,hemiI:3,cover:.5,sight:2400,mist:520,mistTop:40,keep:.98,tint:`#e8f0e2`,motes:.9,beams:.7,rain:.15,wind:.5}),sunscar:G({haze:`#ecdab6`,mid:`#bcd3da`,high:`#4f97cc`,cloud:`#fff6e2`,sun:`#fff0d0`,sky:`#c6dcee`,soil:`#bd9c72`,sunI:3.5,hemiI:2.6,cover:.08,sight:3700,keep:.94,tint:`#f4ebdc`,sand:.5,motes:0,heat:1,wind:1}),frostmere:G({haze:`#c6d5e2`,mid:`#9dbcd4`,high:`#5386b4`,cloud:`#f8fafa`,under:`#93a3b4`,sun:`#fff0da`,sky:`#b8d0ea`,soil:`#8f9ba6`,sunI:2.9,hemiI:2.6,cover:.5,sight:3500,keep:.82,tint:`#e2eaf0`,snow:.5,motes:0,aurora:.8,gold:.9,wind:1}),gloamwood:G({haze:`#46567a`,mid:`#46547c`,high:`#20294a`,cloud:`#61709c`,under:`#2b3350`,sun:`#bccaea`,sky:`#a4b4d4`,soil:`#6a687c`,sunI:2.1,hemiI:3.5,cover:.66,sight:1050,mist:230,mistTop:16,keep:.86,tint:`#d8e0f4`,motes:1,dusk:1,gold:0,wind:.35}),palewaste:G({haze:`#ccdce9`,mid:`#a4c4de`,high:`#5f92c4`,cloud:`#fbfdff`,under:`#97a9bc`,sun:`#fff0e0`,sky:`#b4cfee`,soil:`#93a8bd`,sunI:2.1,hemiI:1.75,cover:.45,sight:2900,mist:800,mistTop:18,keep:.8,tint:`#e2eaf4`,snow:.9,motes:0,aurora:1,gold:.9,wind:1.6}),cinderlands:G({haze:`#a07460`,mid:`#86605a`,high:`#483c48`,cloud:`#b87a60`,under:`#44383a`,sun:`#ffbe90`,sky:`#c4a29c`,soil:`#a86248`,sunI:3.1,hemiI:2.9,cover:.88,sight:2100,mist:1e3,mistTop:60,keep:.9,tint:`#f0e2d8`,ember:1,motes:0,heat:.8,gold:.5,wind:.9}),stormcrown:G({haze:`#8a9ab2`,mid:`#6f829e`,high:`#3a4a66`,cloud:`#a8b6ca`,under:`#4a5664`,sun:`#dbe4f4`,sky:`#a6bad8`,soil:`#727a86`,sunI:2.8,hemiI:3.1,cover:.9,sight:3200,keep:.82,tint:`#e2e8f0`,rain:.6,motes:0,storm:1,gold:.4,wind:2}),wyrmspine:G({haze:`#cdb49c`,mid:`#b2aaaa`,high:`#5e7296`,cloud:`#f2dabe`,under:`#86787a`,sun:`#ffd8a4`,sky:`#c0bec8`,soil:`#a28264`,sunI:3.7,hemiI:2.6,cover:.48,sight:4200,keep:.9,tint:`#f0e7dc`,ember:.2,motes:0,wind:1.3}),riven:G({haze:`#9a8ab0`,mid:`#8276aa`,high:`#40387a`,cloud:`#d4aace`,under:`#544a78`,sun:`#ffded2`,sky:`#b6b0ca`,soil:`#80707a`,sunI:3.2,hemiI:2.6,cover:.56,sight:3e3,keep:.95,tint:`#ebe3f0`,ember:.3,motes:.6,wild:1,storm:.35,gold:.7,wind:1.6})},go={hollowdown:{keep:.86,tint:`#fbf5e6`,sunI:4},sallowfen:{keep:.8,tint:`#f4f1da`,haze:`#c4c79e`,mid:`#aebc9a`,sun:`#ffe698`,sunI:3.8},elderwood:{keep:.88,tint:`#eaf4e2`,haze:`#a0c292`,mid:`#9cc6a8`,sky:`#b0d8ae`},skerrow:{keep:.82,tint:`#e4eef2`,haze:`#b6cad3`,high:`#4c7ea5`,soil:`#788270`},dawnreach:{keep:.88,tint:`#fcf4e0`,haze:`#dadac2`,sun:`#ffdf9e`,sunI:4.3},highmarch:{keep:.86,tint:`#ecf4f7`,high:`#2f72b8`,haze:`#bcd3e4`},amberveldt:{keep:.8,tint:`#f6efdf`,haze:`#d8d2b6`,mid:`#aac8d2`,high:`#4886b6`,sun:`#ffe0aa`,sunI:3.8},jadewater:{keep:.8,tint:`#eef2e8`,haze:`#aecfc0`,mid:`#8ec2c0`,high:`#3a90a8`,sky:`#b4d6cc`,soil:`#7c8a58`},sunscar:{keep:.78,tint:`#f8eee0`,haze:`#ecd6ae`,high:`#3f90cc`,sunI:3.8},frostmere:{keep:.84,tint:`#e6eff8`,haze:`#bacee0`,mid:`#94b6d2`,sunI:3.1},gloamwood:{keep:.74,tint:`#e2e8ec`,haze:`#48626e`,mid:`#42596e`,high:`#1a2640`,sun:`#d2dae4`,sky:`#a8b8c0`,soil:`#6e6c70`,sunI:2.6,hemiI:3.9},palewaste:{keep:.86,tint:`#e6eefa`,haze:`#c2d8ea`,high:`#4c86c0`,sunI:2.3},cinderlands:{keep:.88,tint:`#f8e4d6`,haze:`#9a6048`,mid:`#7c5450`,high:`#40343f`},stormcrown:{keep:.84,sunI:2.3,tint:`#e4ecf6`,haze:`#8092ae`,mid:`#64789a`,high:`#2e4060`},wyrmspine:{keep:.84,tint:`#f4ede6`,haze:`#cdb29c`,mid:`#aeb0b8`,sun:`#ffdcb2`,sunI:3.9},riven:{keep:.92,tint:`#f0e6f7`,haze:`#9680b6`,mid:`#7a6cac`}},_o=R?Object.fromEntries(Object.entries(ho).map(([e,t])=>[e,{...t,...go[e]}])):ho,K=e=>({..._o.hollowdown,...e}),es={"hollowdown:long_hedges":K({haze:`#bccfae`,mid:`#a4c8c4`,sky:`#bcd8c4`,cover:.36,sight:3400,motes:.85,wind:.35,tint:`#eef2de`}),"hollowdown:sheepwalks":K({mid:`#98c2de`,high:`#3f7fba`,cover:.3,sight:6400,mist:2600,motes:.15,wind:1.3}),"hollowdown:white_ewe":K({haze:`#d2dfdf`,mid:`#a2c6dc`,cover:.34,sight:6400,motes:.1,wind:1.5}),"hollowdown:nine_aunts":K({haze:`#c3c6d2`,mid:`#9fb2d2`,high:`#4d73ac`,under:`#8b90ac`,cover:.56,sunI:3.6,sight:3800,keep:.94,tint:`#eeeaf2`,wind:1.4}),"hollowdown:wether_tor":K({haze:`#b4c2ca`,mid:`#93afc4`,high:`#476f9a`,under:`#7c8898`,sun:`#fff0d4`,cover:.66,sunI:3.6,sight:3600,mist:1100,mistTop:60,keep:.86,tint:`#e6e9ea`,wind:1.7}),"hollowdown:millrace":K({cover:.5,wind:1.6}),"hollowdown:osiers":K({haze:`#cfd3ac`,mid:`#b2cbbc`,high:`#5c92ac`,sun:`#ffe7a6`,sky:`#c6d8bc`,sight:2800,mist:480,mistTop:9,motes:.75,wind:.6,tint:`#f2efd8`}),"hollowdown:gallows_rise":K({haze:`#b0b2ac`,mid:`#929ca4`,high:`#5b7086`,cloud:`#d6d2c6`,under:`#747a80`,sun:`#f6e2c2`,sky:`#b2bcc4`,cover:.78,sunI:3.3,hemiI:2.9,sight:2300,mist:900,mistTop:40,keep:.72,tint:`#dcdcd6`,motes:0,gold:.7,wind:1.3}),"hollowdown:barge_graves":K({haze:`#c2ccc0`,mid:`#a6bcbe`,high:`#5f8aa2`,cover:.6,sunI:3.5,hemiI:2.8,sight:2100,mist:300,mistTop:8,keep:.84,tint:`#e6eae0`,motes:.2,wind:.6}),"hollowdown:pennyfield":K({haze:`#c0c6c0`,mid:`#a0b6c4`,cover:.58,sunI:3.5,sight:2600,mist:460,mistTop:7,keep:.8,tint:`#e6e6de`,motes:.25,wind:.5}),"hollowdown:old_bed":K({haze:`#dccfa8`,mid:`#bccac0`,high:`#5a8cae`,sun:`#ffdf9c`,sky:`#cfd0bc`,soil:`#a08c58`,cover:.34,sight:2900,motes:.6,heat:.12,tint:`#f7ecd2`}),"hollowdown:abbey_water":K({haze:`#b0c8a8`,mid:`#a4c6b8`,high:`#5590a0`,sun:`#ffeaa8`,sky:`#bcdcb8`,sunI:4,hemiI:2.8,sight:2400,mist:600,mistTop:24,motes:1,beams:1,wind:.5,tint:`#ecf0e0`}),"hollowdown:home_farms":K({haze:`#dcd6b2`,mid:`#acc8d2`,sun:`#ffe0a0`,cover:.36,sunI:3.95,sight:4400,motes:.65,keep:1,tint:`#f9f1da`,wind:.6}),"hollowdown:prize_field":K({mid:`#9cc6e0`,high:`#4286c0`,cloud:`#fffaee`,cover:.26,sunI:4,sight:5600,keep:1,tint:`#faf4e4`,wind:1})},ts=(e,t,n)=>{let r=e===`hollowdown`?v(e):null,i=r?C(r,t,n)?.row.id:void 0;return i&&i in es?i:null},ns=[`haze`,`mid`,`high`,`cloud`,`under`,`sun`,`sky`,`soil`,`tint`],rs=[`sunI`,`hemiI`,`cover`,`sight`,`mist`,`mistTop`,`keep`,`rain`,`snow`,`ember`,`sand`,`motes`,`beams`,`aurora`,`wild`,`storm`,`heat`,`dusk`,`gold`,`wind`],is=[`sea`,...r,...Object.keys(es)],as=is.length,os=1+r.length,ss=is.map(e=>{let t=es[e]??_o[e];return{colours:ns.map(e=>new I(t[e])),numbers:rs.map(e=>e===`sight`||e===`mist`?t[e]>0?1/t[e]:0:t[e])}}),cs=13,ls=7,us=new Set([`broadleaf`,`oldgrowth`,`mangrove`,`conifer`,`taiga`,`jungle`]);function ds(e=w,t=_,n=ts){let r=new Float32Array(as),i=new Float32Array(as),a={};for(let e of ns)a[e]=new I;for(let e of rs)a[e]=0;let o=!1,s=1/0,c=1/0,l=null,u=0,d=0,f=(i,a,o)=>{r.fill(0);let s=130+o*1.2,c=0,d=0;for(let t=0;t<cs;t++){let n=t*2.39996,o=s*Math.sqrt(t/12),l=1-o/s*.55,u=e(i+Math.sin(n)*o,a+Math.cos(n)*o),d=u?is.indexOf(u):0;r[d]+=l,c+=l}l=null;for(let e=0;e<os;e++)r[e]/=c,e>0&&r[e]>d&&(d=r[e],l=is[e]);if(r[0]>d&&(l=null),l){let e=is.indexOf(l),t=r[e];for(let s=0;s<ls;s++){let c=s*2.39996,u=(60+o*.4)*Math.sqrt(s/6),d=n(l,i+Math.sin(c)*u,a+Math.cos(c)*u);d&&(r[is.indexOf(d)]+=t/ls,r[e]-=t/ls)}}u=0;for(let e=0;e<8;e++)us.has(t(i+Math.sin(e*2.4)*e*6,a+Math.cos(e*2.4)*e*6))&&(u+=1/8)};return{now:a,get home(){return l},get wood(){return d},update(e,t,n,l){Math.abs(t-s)+Math.abs(n-c)>12&&(s=t,c=n,f(t,n,l));let p=o?1-Math.exp(-e*.7):1;o=!0,d+=(u-d)*p;for(let e=0;e<as;e++)i[e]+=(r[e]-i[e])*p;ns.forEach((e,t)=>{let n=a[e];n.setRGB(0,0,0);for(let e=0;e<as;e++)if(i[e]>.001){let r=ss[e].colours[t],a=i[e];n.r+=r.r*a,n.g+=r.g*a,n.b+=r.b*a}}),rs.forEach((e,t)=>{let n=0;for(let e=0;e<as;e++)n+=ss[e].numbers[t]*i[e];a[e]=n})}}}var fs=`
varying vec3 vDir;
void main() {
  vDir = position;
  vec4 p = projectionMatrix * mat4( mat3( viewMatrix ) ) * vec4( position, 1.0 );
  gl_Position = p.xyww;
}`,ps=`
varying vec3 vDir;
uniform float uTime, uCover, uAurora, uWild, uStorm, uNight, uGlow, uFlash, uDusk, uEmber;
uniform vec3 uHorizon, uMid, uHigh, uCloud, uUnder, uSunCol, uDawn;
uniform vec3 uSun, uMoon, uFlashDir;
uniform vec4 uHazeSun;
uniform vec3 uHazeDir;
float h2( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float n2( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( h2( i ), h2( i + vec2( 1, 0 ) ), f.x ), mix( h2( i + vec2( 0, 1 ) ), h2( i + vec2( 1, 1 ) ), f.x ), f.y ); }
float fbm( vec2 p ) { return n2( p ) * 0.50 + n2( p * 2.1 + 3.1 ) * 0.27 + n2( p * 4.4 - 7.0 ) * 0.15 + n2( p * 9.1 + 1.7 ) * 0.08; }
// The same noise bent round the horizon: P squares, and the last one fits the first.
float ring( vec2 p, float P ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); float a = mod( i.x, P ), b = mod( i.x + 1.0, P ); return mix( mix( h2( vec2( a, i.y ) ), h2( vec2( b, i.y ) ), f.x ), mix( h2( vec2( a, i.y + 1.0 ) ), h2( vec2( b, i.y + 1.0 ) ), f.x ), f.y ); }
float ball( vec2 p, float P ) { float v = abs( ring( p, P ) * 2.0 - 1.0 ); return v * ( 2.0 - v ); }
float swell( vec2 p, float P ) { return ring( p + vec2( 0.0, 31.0 ), P ) * 0.38 + ring( vec2( p.x * 0.5, p.y * 0.5 + 20.0 ), P * 0.5 ) * 0.62; }
void main() {
  vec3 d = normalize( vDir );
  float up = max( d.y, 0.0 );
  vec3 col = mix( uHorizon, uMid, smoothstep( 0.0, 0.20, up ) );
  col = mix( col, uHigh, smoothstep( 0.10, 0.72, up ) );
  // Evening and morning: fire along the edge of the world where the sun is, and a rose of it all around.
  float s = max( dot( d, uSun ), 0.0 ), side = dot( normalize( d.xz + 1e-5 ), normalize( uSun.xz + 1e-5 ) ) * 0.5 + 0.5;
  col = mix( col, uDawn, uGlow * exp( - up * 5.5 ) * ( 0.22 + 0.70 * side * side * side ) );

  // Stars, fixed to the turning sky, and a band of them.
  float dark = uNight * smoothstep( 0.02, 0.22, up );
  if ( dark > 0.01 ) {
    vec3 q = d * 150.0, c = floor( q ); vec3 f = fract( q ) - 0.5;
    float dice = h2( c.xy + c.z * 17.3 ), size = h2( c.yz + c.x * 7.1 );
    float star = step( 0.982, dice ) * smoothstep( 0.34 * size + 0.12, 0.0, length( f ) ) * ( 0.65 + 0.35 * sin( uTime * ( 1.0 + size * 3.0 ) + dice * 90.0 ) );
    float band = smoothstep( 0.34, 0.0, abs( dot( d, normalize( vec3( 0.62, 0.42, 0.66 ) ) ) ) ) * fbm( d.xz * 5.0 + 9.0 );
    col += ( vec3( 0.80, 0.88, 1.0 ) * star * ( 0.35 + size ) + vec3( 0.055, 0.060, 0.090 ) * band ) * dark;
  }
  // The moon: a pale disc with seas on it.
  float m = dot( d, uMoon );
  if ( m > 0.999 && uNight > 0.01 ) col = mix( col, vec3( 0.80, 0.83, 0.90 ) * ( 0.72 + 0.36 * n2( d.xy * 90.0 + d.z * 40.0 ) ), smoothstep( 0.99945, 0.99955, m ) * uNight );
  col += vec3( 0.20, 0.25, 0.38 ) * pow( max( m, 0.0 ), 90.0 ) * uNight * 0.5;

  // The sun, and the shine of the air around it.
  float shine = ( 1.0 - uDusk ) * ( 1.0 - uNight * 0.9 );
  col += uSunCol * ( pow( s, 6.0 ) * 0.07 + pow( s, 48.0 ) * 0.20 + pow( s, 600.0 ) * 0.5 ) * shine;

  // Curtains of light in the north.
  if ( uAurora > 0.01 && d.y > 0.02 ) {
    vec2 a = d.xz / ( d.y + 0.22 );
    float wave_ = a.x * 0.9 + 0.55 * sin( a.y * 1.3 + uTime * 0.05 ) + 0.5 * n2( vec2( a.x * 1.1 + uTime * 0.03, a.y * 0.7 ) );
    float fold = abs( fract( a.y * 0.34 + 0.22 * sin( wave_ * 1.7 + uTime * 0.07 ) + 0.12 * n2( vec2( wave_ * 2.0, uTime * 0.06 ) ) ) - 0.5 );
    float ray = 0.55 + 0.45 * n2( vec2( wave_ * 9.0, uTime * 0.22 ) ), veil = smoothstep( 0.16, 0.0, fold ) * ray + smoothstep( 0.30, 0.0, fold ) * 0.35;
    float north = smoothstep( 0.55, -0.35, d.z ) * smoothstep( 0.02, 0.22, d.y ) * smoothstep( 0.95, 0.45, d.y );
    col += mix( vec3( 0.06, 0.55, 0.32 ), vec3( 0.36, 0.14, 0.60 ), smoothstep( 0.25, 0.75, d.y + 0.25 * n2( a * 1.4 ) ) ) * veil * north * uAurora * ( 0.10 + 0.90 * uNight );
  }

  // A sky torn open: slow whirls, and through the rents something that is not a sky.
  if ( uWild > 0.01 && d.y > 0.0 ) {
    vec2 a = d.xz / ( d.y + 0.20 ); float r = length( a - vec2( 0.4, -0.3 ) ), t = uTime * 0.03, turn = 2.4 / ( 0.5 + r ) + t;
    a = mat2( cos( turn ), - sin( turn ), sin( turn ), cos( turn ) ) * ( a - vec2( 0.4, -0.3 ) );
    float w = fbm( a * 1.2 + fbm( a * 0.8 + t ) * 1.6 ), rent = smoothstep( 0.045, 0.0, abs( w - 0.5 ) ) * smoothstep( 0.02, 0.2, d.y );
    vec3 tone = mix( vec3( 0.95, 0.34, 0.16 ), vec3( 0.20, 0.72, 0.86 ), smoothstep( 0.3, 0.7, n2( a * 0.7 + 4.0 ) ) );
    col = mix( col, mix( uHigh * 0.7, vec3( 0.42, 0.20, 0.52 ), w ), 0.55 * uWild * smoothstep( 0.0, 0.3, d.y ) );
    col += tone * rent * uWild * ( 0.75 + 0.25 * sin( uTime * 0.6 + r * 3.0 ) );
  }

  if ( d.y > 0.0 ) {
    vec2 uv = d.xz / ( d.y + 0.11 ), drift = vec2( uTime * 0.0050, uTime * 0.0018 );
    vec3 lit = uCloud + uSunCol * ( 0.05 + 0.36 * pow( s, 4.0 ) ) * shine; lit = mix( lit, lit * ( 0.45 + 0.8 * uDawn ), uGlow * 0.75 );
    // Thin streaks, very high.
    float streak = smoothstep( 0.50, 0.86, fbm( vec2( uv.x * 0.30 + uv.y * 0.16, uv.y * 1.35 - uv.x * 0.2 ) + drift * 1.7 + 40.0 ) ) * smoothstep( 0.05, 0.3, d.y );
    col = mix( col, lit, streak * 0.42 * ( 1.0 - uCover * 0.6 ) );
    vec3 flare = uFlash * vec3( 0.55, 0.60, 0.85 ) * pow( max( dot( d, uFlashDir ), 0.0 ), 5.0 );
    float closed = smoothstep( 0.52, 0.82, uCover );
    if ( closed > 0.0 ) {
      // A lid from edge to edge: a broad shape first, then everything that crumbles off it.
      vec2 p = uv * 0.78 + drift, bend = vec2( n2( p * 1.3 + 5.0 ), n2( p * 1.3 + 17.0 ) ) - 0.5;
      float crumbs = fbm( p * 3.1 + bend - drift * 1.4 ), c = fbm( p * 0.62 + bend * 0.35 + 11.0 ) + ( crumbs - 0.5 ) * 0.34;
      float toSun = fbm( ( p + uHazeDir.xz * 0.20 ) * 0.62 + bend * 0.35 + 11.0 ) + ( crumbs - 0.5 ) * 0.20;
      float dense = smoothstep( 0.24, 0.52, c ), body = clamp( 0.62 + ( c - toSun ) * 3.0 - ( c - 0.24 ) * 1.15, 0.0, 1.0 );
      vec3 heap = mix( uUnder, lit, smoothstep( 0.05, 0.85, body ) * 0.85 ) + flare * ( 0.4 + body );
      // Smoke is lit from below by what burns.
      heap = mix( heap, vec3( 0.62, 0.17, 0.05 ), uEmber * exp( - up * 5.0 ) * smoothstep( 0.35, 0.8, c ) * 0.55 );
      col = mix( col, heap, dense * closed * smoothstep( 0.012, 0.16, d.y ) * 0.96 );
    }
    // Heaps in three rows round the horizon, the far ones first: flat below, and above one ball upon another.
    if ( d.y < 0.55 && uDusk < 0.99 ) {
      float az = atan( d.x, d.z ) / 6.2831853 + 0.5, side = sin( atan( uSun.x, uSun.z ) - atan( d.x, d.z ) );
      for ( int k = 0; k < 3; k ++ ) {
        vec4 row = k == 0 ? vec4( 0.024, 0.070, 30.0, 0.50 ) : k == 1 ? vec4( 0.050, 0.135, 16.0, 0.25 ) : vec4( 0.095, 0.270, 8.0, 0.06 ); // foot, height, how many round, air before it
        float high = ( d.y - row.x ) / row.y;
        if ( high < - 0.06 || high > 1.5 ) continue;
        float P = row.z, u = az * P + uTime * 0.0022 * float( k + 1 );
        float lift = smoothstep( mix( 0.66, 0.16, uCover ), mix( 1.0, 0.72, uCover ), ring( vec2( u * 0.5, P ), P * 0.5 ) * 0.62 + ring( vec2( u, 3.0 + P ), P ) * 0.38 );
        if ( lift < 0.01 ) continue;
        // The outline: round heads, the big ones carrying small ones, and crumbs only at the very edge.
        vec2 q = vec2( u * 3.0, high * 1.7 + P );
        float r = ball( q, P * 3.0 ) * 0.62 + ball( q * 2.0 + vec2( 1.0, 3.7 ), P * 6.0 ) * 0.26, rim_ = lift * 1.12 + ( r - 0.42 ) * 0.60 * smoothstep( 0.02, 0.40, high ) - high;
        float f = rim_ + ( ball( q * 5.0 + vec2( 0.0, 4.0 ), P * 15.0 ) * 0.10 + ball( q * 11.0 + vec2( 0.0, 6.0 ), P * 33.0 ) * 0.05 - 0.07 ) * ( 1.0 - smoothstep( 0.05, 0.30, rim_ ) );
        float dense = smoothstep( 0.0, 0.16 - 0.025 * float( k ), f ) * smoothstep( - 0.06, 0.05, high + ( r - 0.5 ) * 0.08 ) * smoothstep( 0.0, 0.14, lift );
        if ( dense < 0.004 ) continue;
        // Inside, light that rolls over large forms: bright on top and toward the sun, blue below, and nowhere a crease.
        float body = clamp( 0.28 + 0.58 * smoothstep( - 0.05, 0.85, high / max( lift, 0.25 ) ) + ( swell( q, P * 3.0 ) - swell( q + vec2( side * 0.55, 0.62 ), P * 3.0 ) ) * 0.85 + ( r - 0.45 ) * 0.16, 0.0, 1.0 ) * ( 1.0 - 0.45 * closed );
        vec3 heap = mix( uUnder, lit, smoothstep( 0.05, 0.95, body ) ) + uSunCol * ( 0.08 * smoothstep( 0.7, 1.0, body ) + pow( s, 10.0 ) * ( 1.0 - smoothstep( 0.0, 0.3, f ) ) * 0.7 ) * shine + flare * ( 0.3 + body );
        heap = mix( heap, vec3( 0.62, 0.17, 0.05 ), uEmber * ( 1.0 - smoothstep( 0.0, 0.5, high ) ) * 0.5 );
        col = mix( col, mix( heap, mix( uHorizon, uMid, 0.4 ), row.w ), dense * 0.97 );
      }
    }
  }
  // At the horizon the sky is the haze: the land fades into exactly this.
  float seam = 1.0 - smoothstep( - 0.01, 0.075, d.y );
  gl_FragColor = vec4( col, 1.0 );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  vec4 air = linearToOutputTexel( vec4( uHorizon, 1.0 ) );
  gl_FragColor.rgb = mix( gl_FragColor.rgb, mix( air.rgb, uHazeSun.rgb, uHazeSun.a * pow( max( dot( d, uHazeDir ), 0.0 ), 6.0 ) ), seam * seam );
}`;function ms(){let e=e=>({value:new I(e)}),t=(e=0)=>({value:e}),n=()=>({value:new H(0,1,0)}),r=new L({name:`continent-sky`,vertexShader:fs,fragmentShader:ps,side:1,depthWrite:!1,fog:!1,uniforms:{uTime:V.uTime,uHazeSun:V.uHazeSun,uHazeDir:V.uHazeDir,uSunCol:U.uSunCol,uNight:U.uNight,uCover:t(.4),uAurora:t(),uWild:t(),uStorm:t(),uGlow:t(),uFlash:t(),uDusk:t(),uEmber:t(),uHorizon:e(`#b6c3c4`),uMid:e(`#9dbacb`),uHigh:e(`#5788b4`),uCloud:e(`#ece7da`),uUnder:e(`#8d98a4`),uDawn:e(`#ff9a5a`),uSun:n(),uMoon:n(),uFlashDir:n()}}),i=new P(new ut(10,32,20),r);return i.name=`sky`,i.frustumCulled=!1,i.renderOrder=10,i.matrixAutoUpdate=!1,{mesh:i,u:r.uniforms,dispose(){i.geometry.dispose(),r.dispose()}}}var hs=34,gs=2048,_s={haze:new I(`#33446a`),mid:new I(`#2a3a63`),high:new I(`#111c3e`),cloud:new I(`#465480`),under:new I(`#1c2542`),moon:new I(`#b4caff`),sky:new I(`#90a8dc`),soil:new I(`#566180`)},ec=new I(`#ff9152`),tc=new I(`#e3a27c`),nc=new I(`#ff9d5c`),rc={haze:new I(`#f6c184`),mid:new I(`#edbb92`),high:new I(`#6f7dac`),cloud:new I(`#ffc690`),sun:new I(`#ffb266`),sky:new I(`#d8b8bc`)},ic={sun:.42,hemi:.22};function ac(){let e=new D,t=ms(),n=ds(),r=_r(),i=t.u;e.name=`air`;let a=new ue(`#ffe7c4`,2.6),o=new ge(`#b3bde2`,`#a07f6c`,1.7),s=a.shadow.camera;a.castShadow=!0,a.shadow.mapSize.set(gs,gs),s.left=s.bottom=-34,s.right=s.top=hs,s.near=5,s.far=190,a.shadow.bias=-4e-4,a.shadow.normalBias=.04,a.shadow.radius=1.6,a.shadow.intensity=.78,e.add(t.mesh,a,a.target,o);let c={sky:new I,fog:new I,fogNear:60,fogFar:2e3,exposure:1,viewFar:14e3,viewNear:.2},l=new H,u=new H,d=new H(0,1,0),f=new I,p=new I,m=68/gs,h=0,g=6,_=1,v=-1e9,y=0,b=()=>(_=_*16807%0x7fffffff)/0x7fffffff,x=e=>{let t=r.light;l.crossVectors(d,t).normalize(),u.crossVectors(t,l);let n=Math.round(e.dot(l)/m)*m,i=Math.round(e.dot(u)/m)*m,o=e.dot(t);a.target.position.set(0,0,0).addScaledVector(l,n).addScaledVector(u,i).addScaledVector(t,o),a.position.copy(a.target.position).addScaledVector(t,95)};return{object:e,sky:t.mesh,sun:a,mood:c,mix:n,hour:r,cloud:i.uCloud.value,under:i.uUnder.value,update(e,t,s,l){let u=Math.max(0,s.y-l-20);v=v<-1e3?l:v+(l-v)*(1-Math.exp(-e*.35)),n.update(e,t.x,t.z,u),hr(sr.now(),r);let d=n.now,m=d.dusk,_=(1-r.day)*(1-m*.6),S=r.glow*(1-m)*(1-d.cover*.45),C=Math.min(1,r.gold*d.gold)*(1-m)*(1-d.cover*.3)*(1-_),w=n.wood*(1-_*.5);if(U.uNight.value=_,V.uDark.value=_,U.uShimmer.value=Math.min(1,d.heat)*r.strength*(1-d.cover),f.copy(d.haze).lerp(rc.haze,C*.74).lerp(tc,S*.3).lerp(_s.haze,_*(1-m)*.93),i.uHorizon.value.copy(f),i.uMid.value.copy(d.mid).lerp(rc.mid,C*.66).lerp(_s.mid,_*.95),i.uHigh.value.copy(d.high).lerp(rc.high,C*.45).lerp(_s.high,_*.95),i.uCloud.value.copy(d.cloud).lerp(rc.cloud,C*.75).multiplyScalar(1-.18*S).lerp(_s.cloud,_*.95),i.uUnder.value.copy(d.under).lerp(_s.under,_*.95),i.uDawn.value.copy(ec),i.uGlow.value=S,i.uCover.value=d.cover,i.uDusk.value=m,i.uEmber.value=d.ember,i.uStorm.value=d.storm,i.uAurora.value=d.aurora,i.uWild.value=d.wild,i.uSun.value.copy(r.sun),i.uMoon.value.copy(r.moon),d.storm>.05&&(g-=e)<0){h=1,g=(3+b()*9)/d.storm;let e=b()*6.283;i.uFlashDir.value.set(Math.sin(e)*.9,.35,Math.cos(e)*.9).normalize()}h=Math.max(0,h-e*2.2);let T=h>0?h*(.35+.65*Math.abs(Math.sin(h*11))):0;i.uFlash.value=T*d.storm;let E=r.sun.y<-.03;a.color.copy(d.sun),E&&m<.5?a.color.copy(_s.moon):a.color.lerp(rc.sun,C*.72).lerp(nc,S*.35),a.intensity=d.sunI*(m+(1-m)*r.strength)*(1+ic.sun*w),o.color.copy(d.sky).lerp(rc.sky,C*.42).lerp(tc,S*.16).lerp(_s.sky,_*.9),o.groundColor.copy(d.soil).lerp(_s.soil,_*.85),o.intensity=d.hemiI*(1-.18*_)*(1-.1*S)*(1+ic.hemi*w)+T*d.storm*2.6,R&&(cr({fog:f,mid:i.uMid.value,high:i.uHigh.value},a,o,_,(1-.85*m)*(1-.6*d.storm)*(1-.65*d.ember)),i.uHorizon.value.copy(f),i.uCover.value=Math.min(1,d.cover+pt.gloom*.4*(1-_))),x(t),U.uSunDir.value.copy(E?r.moon:r.sun),U.uSunCol.value.copy(a.color).multiplyScalar(.36*a.intensity*(1-d.cover*.55)),U.uSkyLow.value.copy(f),U.uSkyHigh.value.copy(i.uHigh.value).lerp(i.uCloud.value,d.cover*.5),y+=e*9*Math.max(.3,d.wind),V.uShade.value.set(.5*r.strength*(1-m)*!E*F(.06,.24,d.cover)*(1-F(.72,.92,d.cover)),d.cover,y,y*.38);let ee=V.uHaze.value,te=R?pt.air[1]**-.7:1;ee.set(d.sight/(1+u/700)*te,d.mist*te,1/Math.max(4,d.mistTop),Math.max(0,v)+1),p.copy(f).lerp(a.color,.55).multiplyScalar(1.05).convertLinearToSRGB(),V.uHazeSun.value.set(Math.min(1,p.r),Math.min(1,p.g),Math.min(1,p.b),(.34+.4*S)*(1-d.cover*.6)*(1-_*.7)*(1-m)),V.uHazeDir.value.copy(E?r.moon:r.sun),V.uPall.value.set(d.tint.r,d.tint.g,d.tint.b,d.keep),V.uWind.value.z=d.wind*(.7+.4*Math.sin(V.uTime.value*.31)+.2*Math.sin(V.uTime.value*.83)),R&&gr(),V.uFogLift.value=0,V.uFogNorth.value.w=0,c.fog.copy(f),c.sky.copy(f);let D=(d.sight+d.mist*.8)*te;c.fogNear=.05/D,c.fogFar=2.1/D},dispose(){t.dispose(),a.shadow.map?.dispose(),a.dispose(),o.dispose(),e.removeFromParent()}}}var oc=1500,sc=9,cc={surf:`brick`,v:.05,top:.12,c:e=>e.g%5==0?se.stoneShade:se.stone,fade:[-9,-1,.5]},lc={surf:`stone`,v:.07,top:.16,c:e=>e.g%4==0?se.stoneShade:`#857d6b`};function uc(e,t,n,r){let i=Math.max(1,Math.round(e/sc)),a=e/i,o=[],s=[],c=[],l=[],u=Math.min(a*.38,3.6),d=-1-u;for(let f of[-1,1]){let p=f*t,m=f*(t-1.5);for(let n=0;n<i;n++){let i=(n+.5)*a-e/2,l=[],h=[],g=[],_=(e,t,n,r,i)=>{let a=l.length/3;l.push(...e,...t,...n,...r),f>0?h.push(a,a+1,a+2,a,a+2,a+3):h.push(a,a+2,a+1,a,a+3,a+2),g.push(i,i)},v=e=>{let t=Math.PI*(1-e/10);return[i+Math.cos(t)*u,d+Math.sin(t)*u]};for(let e=0;e<10;e++){let[t,n]=v(e),[r,i]=v(e+1);_([p,n,t],[p,0,t],[p,0,r],[p,i,r],e),_([p,n,t],[p,i,r],[m,i,r],[m,n,t],20+e)}_([p,-r,i-a/2],[p,0,i-a/2],[p,0,i-u],[p,-r,i-u],40),_([p,-r,i+u],[p,0,i+u],[p,0,i+a/2],[p,-r,i+a/2],41),_([p,-r,i-u],[p,d,i-u],[m,d,i-u],[m,-r,i-u],42),_([m,-r,i+u],[m,d,i+u],[p,d,i+u],[p,-r,i+u],43),o.push({p:l,f:h,g}),c.push(ft(B(.06,r+-1+.2,u*2+.2,{bev:0,y0:0}),{p:[m,-r,i]}));for(let e=0;e<=8;e++){let t=Math.PI*e/8;s.push(ft(B(.34,.62,u/3*.72,{bev:.05,y0:-.31}),{p:[p,d+Math.sin(t)*(u+.22),i-Math.cos(t)*(u+.22)],r:[t-Math.PI/2,0,0]}))}n>0&&s.push(ft(B(1.7,r-1.6,1.7,{bev:.12,tx:.8,tz:.8}),{p:[f*(t+.15),-r,i-a/2],r:[0,Math.PI/4,0]}))}l.push(ft(B(t-n+.5,.34,e+.6,{bev:.04,y0:-.31}),{p:[f*((t+n)/2+.05),0,0]}),ft(B(.5,.24,e+.8,{bev:.05,y0:0}),{p:[f*(t-.1),.92,0]}));for(let n=0,r=Math.round(e/1.5);n<r;n++)l.push(ft(B(.36,.92,e/r-.04,{bev:.03}),{p:[f*(t-.1),0,((n+.5)/r-.5)*e]}));for(let n of[-1,1])l.push(ft(B(.9,1.6,.9,{bev:.07,tx:.88,tz:.88}),{p:[f*(t-.05),-.3,n*e/2]}),ft(B(1.1,.26,1.1,{bev:.08,tx:.6,tz:.6}),{p:[f*(t-.05),1.28,n*e/2]}))}return[fe(tn(...o),cc),fe(tn(...s,...l),lc),fe(tn(...c),{c:`#0b0c0e`,surf:`none`,v:0,top:0})]}function dc(e,t,n){let r=new D,i=e.filter(e=>e.kind===`bridge`).map(e=>({s:e,mesh:null,near:!1}));r.name=`bridges`;let a=e=>{let n=1e9,r=2.5;for(let i of t)for(let t of i.points){let a=(t.x-e.x)**2+(t.z-e.z)**2;a<n&&(n=a,r=i.half)}return r},o=null;function*s(e){let{s:t}=e,i=t.level??n(t.x,t.z),o=a(t),s=Math.cos(t.yaw),c=-Math.sin(t.yaw),l=i-3;for(let e of[-1,1])for(let r of[-.5,-.25,0,.25,.5])l=Math.min(l,n(t.x+s*e*(o+6)+Math.sin(t.yaw)*r*2*t.r,t.z+c*e*(o+6)+Math.cos(t.yaw)*r*2*t.r));let u=uc(t.r*2+3,o+2.9,o+.35,i-l+1);yield .2;let d=ne(u),f=d();for(;!f;)yield .5,f=d();let p=new P(f,mt());p.position.set(t.x,i,t.z),p.rotation.y=t.yaw,p.castShadow=p.receiveShadow=!0,p.matrixAutoUpdate=!1,p.updateMatrix(),p.name=`bridge`,e.mesh=p,r.add(p)}return{object:r,look(e){for(let t of i)t.near=(t.s.x-e.x)**2+(t.s.z-e.z)**2<oc*oc,t.mesh&&(t.mesh.visible=t.near)},work(e){for(;;){if(!o){let e=i.find(e=>e.near&&!e.mesh);if(!e)return!1;o=s(e)}if(o.next().done&&(o=null),performance.now()>e)return!0}},dispose(){r.removeFromParent();for(let e of i)e.mesh?.geometry.dispose()}}}var fc=new Set(`topiary.rosette_post.straw_ewe.basket_heap.osier_rack.grave_light.harvest_wagon.ogre_table.old_stone.skull_gate.hung_flock.coal_sacks.stone_sled.drying_sail.campfire.tent.well.field.market.banner.statue.rubble.ruin_wall.ember_brazier.war_banner.bone_totem.cage.fountain.cart.haystack.scarecrow.fence.pelt_rack.log_pile.dock.rowboat.fish_rack.scaffold.ore_cart.burrow_hut.web_wall.bandit_tent.barricade.loot_pile.iron_fence.angel_statue.thorn_wall.hedge.lamp_post.signpost.garden.steps.low_wall.alley_arch.yard_gate.tree_ring.tavern_table.boat.crane.worksite.f_wagon.f_ribs.f_raft.f_shrine.f_idol.f_asking.f_mound.f_bones.f_ribbons.f_hive.f_carved.f_cairn.f_bell.f_nest.f_notice`.split(`.`)),pc=new Set(`training_dummy.archery_butt.weapon_rack.notice_board.barrels.crates.flower_bed.candle_cluster.cocoon.bone_pile.gravestone.bench.f_spill.f_cloak.f_trapdoor.f_strongbox.f_dugout.f_lookout.f_page.f_grave.f_bottle.f_basin.f_snare.f_herb.f_ore.f_fruit.f_rod.f_goat.f_dice`.split(`.`)),mc=new Set([`f_pennant`]),hc=420,gc=1700,_c=1650,el=1e3,tl=210,nl=115,rl=(e,t)=>(e+128)*256+t+128,il=e=>{let t=e-1;return 1+2.9*t*t*t+1.9*t*t},al=e=>`${e.look??e.kind}:${e.seed}:${e.x.toFixed(2)}:${e.z.toFixed(2)}`;function ol(e,t,n=null){let r=new Map,i=[],o=[],s=new Set,c={x:1,y:1,z:1},l=new H(1e9,0,0),u=0,d=z.trodden,f=(e,n)=>{let r=t(e.x,e.z);if(n>1.5)for(let i=0;i<4;i++)r=Math.min(r,t(e.x+Math.sin(i*1.571+e.yaw)*n*.7,e.z+Math.cos(i*1.571+e.yaw)*n*.7)+.35);return r+(e.lift??0)},p=e=>{let t=a[e.kind];return!t||t.k===`none`?{w:2.5,h:1}:{w:(t.k===`circle`?t.r:Math.max(t.hx,t.hz))*e.s,h:t.h}},m=r=>{let i=r.look??r.kind,{w:a,h:o}=p(r);ri(r,c);let[l,d]=mc.has(r.kind)?[70,hc]:pc.has(r.kind)?[28,nl]:fc.has(r.kind)?[40,tl]:[70,o>8?_c:el],m=n?.put(r,l,d);if(m)return s.add(m),u++,m;let h=r.y===void 0&&!r.lean&&!r.tilt?rr(t,r.kind,r.x,r.z,r.s):null,g=e.add(i,r.seed%li[i].variants,r.x,r.y??h?.y??f(r,a),r.z,r.yaw,c.x,c.y,c.z,l,d,1,h);return(r.lean||r.tilt)&&(g.lean=r.lean??0,g.tilt=r.tilt??0,e.pose(g,1,1,0,0)),s.add(g),u++,g},h=(e,t)=>{let n=new Map;for(let r of z.all())for(let i of r.structures(e,t))n.set(al(i),i);return n},g=(t,r)=>{let i=h(t.cx,t.cz);for(let[a,c]of t.things){if(i.has(a))continue;t.things.delete(a),s.delete(c.t),u++;let l=o.findIndex(e=>e.t===c.t);if(l>=0&&o.splice(l,1),n?.drop(c.t),!r){e.remove(c.t);continue}let{w:d,h:f}=p(c.b);c.t.quiet=!0,o.push({t:c.t,k:-(c.b.seed%100/160),dur:.8+Math.min(1.5,f*.05),up:!1,dusted:!1,w:d,h:f,tilt:(c.b.seed%7-3)*.06})}for(let[n,a]of i){if(t.things.has(n))continue;let i=m(a),{w:s,h:c}=p(a);t.things.set(n,{b:a,t:i}),r&&(e.pose(i,.001,1e-4,0,0),i.quiet=!0,o.push({t:i,k:-(.2+a.seed%100/90),dur:.6+Math.min(1.4,c*.05),up:!0,dusted:!1,w:s,h:c,tilt:0}))}},_=t=>{for(let r of t.things.values()){s.delete(r.t),n?.drop(r.t),e.remove(r.t);let t=o.findIndex(e=>e.t===r.t);t>=0&&o.splice(t,1)}t.things.clear(),r.delete(rl(t.cx,t.cz)),u++},v=z.watch(e=>{if(!e){for(let e of r.values())g(e,!1);y.onYards?.();return}let t=r.get(rl(e.cx,e.cz));if(!t)return;let n=Math.hypot((t.cx+.5)*64-l.x,(t.cz+.5)*64-l.z)<700;g(t,n),y.onClear?.(t.cx,t.cz),y.onYards?.()}),y={standing:s,onDust:null,onClear:null,onYards:null,get version(){return u},free(e,t,n){let r=Math.floor(e/64),i=Math.floor(t/64);for(let a of z.all())if(a.clears){for(let o=-1;o<=1;o++)for(let s=-1;s<=1;s++)for(let c of a.clears(r+s,i+o))if((c.x-e)**2+(c.z-t)**2<(c.r+n)**2)return!1}return!0},look(e){if((e.x-l.x)**2+(e.z-l.z)**2<1024)return;l.copy(e);let t=Math.ceil(gc/64),n=Math.floor(e.x/64),a=Math.floor(e.z/64);for(let e of[...r.values()])(e.cx-n)**2+(e.cz-a)**2>(t+2)**2&&_(e);i.length=0;for(let e=-t;e<=t;e++)for(let o=-t;o<=t;o++)o*o+e*e<=t*t&&!r.has(rl(n+o,a+e))&&i.push(rl(n+o,a+e));i.sort((e,t)=>sl(t,n,a)-sl(e,n,a))},wants(e){let t=i[i.length-1];return t!==void 0&&Math.sqrt(sl(t,Math.floor(l.x/64),Math.floor(l.z/64)))*64<e},work(e){for(;i.length;){let t=i.pop(),n={cx:Math.floor(t/256)-128,cz:t%256-128,things:new Map};if(r.set(t,n),g(n,!1),performance.now()>e)return i.length>0}return d!==z.trodden&&(d=z.trodden,y.onYards?.()),!1},update(t){let n=0;for(let r of o){if(r.k+=t/(r.k<0?1:r.dur),r.k>=0&&!r.dusted){r.dusted=!0;for(let e=0,t=Math.min(6,2+Math.floor(r.w*1.2));e<t;e++){let n=e/t*6.283+r.t.yaw;y.onDust?.(r.t.x+Math.sin(n)*r.w*.8,r.t.y+.3,r.t.z+Math.cos(n)*r.w*.8,.42+r.w*.13)}}if(r.k>=1)r.up?(e.pose(r.t,1,1,0,0),r.t.quiet=!1):e.remove(r.t),u++;else{if(r.k>0){if(r.up)e.pose(r.t,il(r.k),.9+.1*F(0,.6,r.k),0,0);else{let t=r.k*r.k;e.pose(r.t,1-.25*t,1+.06*t,t*(r.h*r.t.sy*.95+1.5),r.tilt*t*2)}}o[n++]=r}}o.length=n},dispose(){v();for(let e of[...r.values()])_(e);i.length=o.length=0}};return y}var sl=(e,t,n)=>(Math.floor(e/256)-128-t)**2+(e%256-128-n)**2,cl=new Set([`townhouse`,`fine_house`,`inn`,`guildhall`,`store`,`cottage`]),ll=new Set([`townhouse`,`fine_house`,`inn`,`guildhall`,`store`]),ul=12.4,dl=(e,t,n)=>{let{s:r}=e,i=Math.cos(r.yaw),a=Math.sin(r.yaw),o=t*r.s;return[r.x+o*i+n*a,r.z-o*a+n*i]},fl=e=>[Math.sin(e.s.yaw),Math.cos(e.s.yaw)];function pl(e){let[t,n]=fl(e),r=null,i=21;for(let a of b()){let o=a.s.x-e.s.x,s=a.s.z-e.s.z,c=Math.hypot(o,s);if(a===e||c>i||c<8)continue;let[l,u]=fl(a);(o*t+s*n)/c<.86||l*t+u*n>-.6||!cl.has(a.s.kind)||(r=a,i=c)}return r}function ml(e,t,n,r){let i=(n[0]+r[0])/2,a=(n[1]+r[1])/2;return{kind:e,look:t,x:i,z:a,y:Math.max(d(i,a),(d(n[0],n[1])+d(r[0],r[1]))/2),yaw:Math.atan2(-(r[1]-n[1]),r[0]-n[0]),s:Math.hypot(r[0]-n[0],r[1]-n[1])/ul}}function hl(e){let{s:t,front:n}=e,r=e=>(t.seed>>e)%97/97,i=[],o=a[t.kind],s=o.k===`box`?o.hx:3,[c,l]=e.room.door;if(!cl.has(t.kind))return i;if(e.drop<.3&&t.kind!==`store`&&r(3)<.62){let[a,o]=dl(e,c+(c>0?-1:1)*(l/2+.62),(t.kind===`inn`?4.4:n)+.42);i.push({kind:`planter`,look:Math.floor(r(5)*3),x:a,y:d(a,o),z:o,yaw:t.yaw,s:.92})}if(r(4)<.34&&t.kind!==`inn`){let[a,o]=dl(e,(c>0?-1:1)*(s-.55),n+.04);i.push({kind:`ivy`,look:Math.floor(r(6)*2),x:a,y:e.y,z:o,yaw:t.yaw,s:t.kind===`cottage`?.62:.9})}let u=pl(e);if(u&&(t.x<u.s.x||pl(u)!==e)&&m((t.x+u.s.x)/2,(t.z+u.s.z)/2)<5){let a=ll.has(t.kind)&&ll.has(u.s.kind);if(a||r(7)<.4){let t=ml(a?`bunting`:`washing`,Math.floor(r(8)*2),dl(e,.4,n),dl(u,-.4,u.front));t.s>.45&&t.s<1.3&&i.push(t)}}return i}var gl=46,_l=74,eu=30,tu=15,nu=.06,ru=.22,iu=new Set([`desert`,`ash`,`ice`,`north`,`drake`]),au=e=>e.home?e.look??oi[e.kind]?.[0]??null:p(e)&&!e.look?oi[e.kind]?.[0]??null:null;function ou(e,t){let n=new Map,r={x:1,y:1,z:1},i=ur(t),a=null,o=1/0,s=1/0,c=t=>{let{s:n,y:i}=t.h,a=oi[n.kind]?.[1];a&&!t.inner&&(ri(n,r),t.inner=e.add(`home_rooms`,ci(`home_rooms`,a,t.look),n.x-+Math.cos(n.yaw)*r.x,i-nu,n.z+Math.sin(n.yaw)*1*r.x,n.yaw,r.x,r.y,r.z,tu,eu),t.hidden&&(t.inner.hide=-1))},l=t=>{t.inner&&=(e.remove(t.inner),null)},u={put(t,i,a){let s=t.home??p(t),c=au(t);if(!s||!c)return null;ri(t,r);let l=t.seed%li[c].variants,u=Math.cos(t.yaw),d=Math.sin(t.yaw),[f,m]=s.room.core??[0,0],h=s.y-nu,g=[],_=ti(t.kind),v=e.add(c,l,t.x+f*r.x*u+m*d,h,t.z-f*r.x*d+m*u,t.yaw,r.x,r.y,r.z,i,a);if(_>=0&&s.low<h-.3&&g.push(e.add(ei(`footing`,t.style??`vale`),_,t.x,h-.02,t.z,t.yaw,r.x,1,1,i,a)),s.drop>ru){let n=s.room.door[0]*r.x,i=s.front+.2;g.push(e.add(ei(`steps`,t.style??`vale`),0,t.x+n*u+i*d,h+nu,t.z-n*d+i*u,t.yaw,1,1,1,60,260))}let y=dr(t);if(y){let[n,i,a,o]=y,s=n*r.x;g.push(e.add(`home_trim`,ci(`home_trim`,`shop_sign`,a),t.x+s*u+i*d,h,t.z-s*d+i*u,t.yaw,o,o,o,40,130))}if(!t.home||t.style)for(let n of hl(s))n.kind===`ivy`&&iu.has(t.style??``)||g.push(e.add(`home_trim`,ci(`home_trim`,n.kind,n.look),n.x,n.y,n.z,n.yaw,n.s,n.s,n.s,n.kind===`ivy`?24:40,150));return n.set(v,{h:s,shell:v,look:l,more:g,inner:null,hidden:!1}),o=1/0,v},drop(t){let r=n.get(t);if(r){a===r&&(a=null,i.done()),l(r);for(let t of r.more)e.remove(t);n.delete(t)}},update(e,{x:r,z:u},d){if(Math.abs(r-o)+Math.abs(u-s)>5){o=r,s=u;for(let e of n.values()){let t=Math.hypot(e.h.s.x-r,e.h.s.z-u);t<gl?c(e):t>_l&&l(e)}}if(a&&!S(a.h.s,a.h.room,r,u,.25)&&(i.back(a.shell),a=null),d||!a)for(let e of n.values()){let{s:n,room:o}=e.h,s=n.x-r,c=n.z-u;if(s*s+c*c>900)continue;!a&&e.inner?.mesh&&Math.abs(s)<8&&Math.abs(c)<8&&S(n,o,r,u,-.35)&&(a=e,i.away(e.shell));let l=!1;if(d&&e!==a)for(let e=1;e<=8&&!l;e++){let t=e/8;l=S(n,o,r+(d.x-r)*t,u+(d.z-u)*t,.5)}l!==e.hidden&&(e.hidden=l,e.inner&&(e.inner.hide=l?-1:eu,t()))}i.update(e)},ceiling:(e,t)=>a===null?1/0:S(a.h.s,a.h.room,e,t,.1)?a.h.y+a.h.room.top:-1/0,dispose(){i.done();for(let e of[...n.keys()])u.drop(e)}};return u}var su=R?{...ha,...ia}:ha,cu=158,lu=92,uu=120,du=4,fu=(e,t)=>(e+128)*256+t+128;function pu(e,t,n,r,i){let a=new Map,o=[],c=new H(1e9,0,0),l=0,u=(e,n)=>ca(t,e,n),d=(e,n)=>{let r=Math.max(e*64-c.x,0,c.x-(e+1)*64),i=Math.max(n*64-c.z,0,c.z-(n+1)*64),a=Math.sqrt(r*r+i*i);if(a>cu)return a;let o=Math.max(0,c.y-45-ca(t,(e+.5)*64,(n+.5)*64));return Math.sqrt(a*a+o*o)},f=t=>{if(t)for(let n of t)e.remove(n);return null},p=t=>{let n=[],a=i().near;for(let i of r(t.cx,t.cz)){let t=sa(i),r=ar(u,i.x,i.z,or(i.kind,i.s));n.push(e.add(i.kind,i.seed,i.x,r.y-.05,i.z,i.yaw,i.s,i.s,i.s,ui(i.kind,i.s)[0]*a,t||uu,.88+(i.seed>>8)%48/200,r,ir(r,i.h>5)))}t.trees=n},m=(t,n)=>{let r=[],a=i().dress;for(let[t,i]of n.entries())if(t*.618%1<a){let t=ar(u,i.x,i.z,Math.max(.4,.7*i.s));r.push(e.add(i.kind,i.seed,i.x,t.y-.03,i.z,i.yaw,i.s,i.s,i.s,24,60+30*Math.min(1,i.s),.88+i.seed%48/200,t))}t.dress=r};return{get count(){return a.size},get waiting(){return o.length>0||l>0},look(e){c.copy(e);let t=Math.ceil(cu/64),n=Math.floor(e.x/64),r=Math.floor(e.z/64);for(let[e,t]of a){let n=d(t.cx,t.cz);t.dress&&n>116&&(t.dress=f(t.dress)),n>182&&(t.trees=f(t.trees),t.gone=!0,a.delete(e))}o.length=0;for(let e=-t;e<=t;e++)for(let i=-t;i<=t;i++){let t=n+i,s=r+e,c=d(t,s);if(c>cu||t<-80||s<-80||t>=80||s>=80)continue;let l=a.get(fu(t,s));l||a.set(fu(t,s),l={cx:t,cz:s,trees:null,dress:null,asked:0,gone:!1});let u=!l.dress&&c<lu;(!l.trees&&!l.asked||u&&l.asked<2)&&o.push({c:l,dress:u,d:c})}o.sort((e,t)=>t.d-e.d)},order(){for(;o.length&&l<du;){let{c:e,dress:t}=o.pop();e.gone||(e.asked=t?2:1,l++,n.ask({k:`cell`,cx:e.cx,cz:e.cz,dress:t},n=>{l--,(t||e.asked===1)&&(e.asked=0),n.ground&&s(e.cx,e.cz,n.ground),e.gone||(e.trees||p(e),n.dress&&!e.dress&&m(e,n.dress))}))}return o.length>0||l>0},stir(e,t){let n=a.get(fu(e,t));if(!n)return;let r=n.dress!==null;n.trees=f(n.trees),n.dress=f(n.dress),o.push({c:n,dress:r,d:0})},dispose(){for(let e of a.values())f(e.trees),f(e.dress);a.clear(),o.length=0}}}var mu=312,q=40,hu=900,gu=`
uniform float uTime;
float h2( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float n2( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( h2( i ), h2( i + vec2( 1, 0 ) ), f.x ), mix( h2( i + vec2( 0, 1 ) ), h2( i + vec2( 1, 1 ) ), f.x ), f.y ); }
// Round on top, sharp where two heaps meet.
float lump( vec2 p ) { float v = abs( n2( p ) * 2.0 - 1.0 ); return v * ( 2.0 - v ); }
vec2 drift( vec2 w ) { return w + vec2( uTime * 1.3, uTime * 0.5 ); }
float broad( vec2 w ) { vec2 p = drift( w ); p += 60.0 * vec2( n2( p / 310.0 + 3.0 ), n2( p / 310.0 + 9.0 ) ); return lump( p / 330.0 ) * 0.58 + lump( p / 150.0 + 7.3 ) * 0.42; }
`,_u=`
attribute vec2 aRoom; // how much of the clouds is here, metres of air under them
varying vec3 vAt;
varying vec2 vRoom;
varying float vHeap;
varying vec2 vLean;
${gu}
void main() {
  vec4 w = modelMatrix * vec4( position, 1.0 );
  float tall = ${46 .toFixed(1)} * smoothstep( 0.1, 0.8, aRoom.x );
  vHeap = broad( w.xz );
  vLean = ( vec2( broad( w.xz + vec2( 30.0, 0.0 ) ), broad( w.xz + vec2( 0.0, 30.0 ) ) ) - vHeap ) * tall / 30.0;
  w.y += ( vHeap - 0.45 ) * tall;
  vAt = w.xyz; vRoom = vec2( aRoom.x, aRoom.y + w.y - ${mu.toFixed(1)} );
  vec4 mv = viewMatrix * w;
  gl_Position = projectionMatrix * mv;
  float d = - mv.z;
  if ( d > 300.0 ) { float z0 = ( - projectionMatrix[2][2] * 300.0 + projectionMatrix[3][2] ) / 300.0; gl_Position.z = gl_Position.w * ( z0 + ( 0.99999 - z0 ) * min( 1.0, log( d / 300.0 ) / 4.1 ) ); }
}`,ed=`
varying vec3 vAt;
varying vec2 vRoom;
varying float vHeap;
varying vec2 vLean;
uniform vec3 uLight, uShade, uSunDir, uSunCol, uFog;
uniform float uVeil;
${ee}
${gu}
// far: 1 near by, 0 where small lumps would only flicker.
float fine( vec2 w, float far ) { vec2 p = drift( w ) + 14.0 * vec2( n2( w / 60.0 ), n2( w / 60.0 + 5.0 ) ); return lump( p / 62.0 + 2.1 ) * 9.0 * ( 0.35 + 0.65 * far ) + lump( p / 27.0 + 4.4 ) * 4.2 * far + lump( p / 11.0 ) * 1.6 * far * far; }
void main() {
  vec3 way = vAt - cameraPosition; float d = length( way );
  // Whoever is about to enter sees them give way, not end in a wall.
  float near_ = smoothstep( 8.0, 90.0, d ), sharp = 1.0 - smoothstep( 500.0, 2600.0, d );
  #ifdef VEIL
    float torn = n2( drift( vAt.xz ) / 210.0 + 40.0 ) * 0.6 + n2( drift( vAt.xz ) / 80.0 + 11.0 ) * 0.28 + n2( drift( vAt.xz ) / 31.0 ) * 0.12;
    float a = smoothstep( 0.52, 0.86, torn ) * 0.5 * near_ * smoothstep( 0.25, 0.8, vRoom.x ) * smoothstep( 0.0, 30.0, vRoom.y );
    if ( a < 0.01 ) discard;
    vec3 col = mix( uShade, uLight, 0.86 );
  #else
    float f0 = fine( vAt.xz, sharp ), e = 5.0 + 9.0 * ( 1.0 - sharp );
    vec2 g = vec2( fine( vAt.xz + vec2( e, 0.0 ), sharp ) - f0, fine( vAt.xz + vec2( 0.0, e ), sharp ) - f0 ) / e;
    vec3 n = normalize( vec3( - vLean.x - g.x, 1.0, - vLean.y - g.y ) );
    // Around the rock and at the edge they come apart in rags.
    float rag = vHeap * 0.5 + f0 / 30.0, a = smoothstep( 0.10, 0.42, vRoom.x * 1.15 - 0.55 + rag ) * smoothstep( - 3.0, 26.0, vRoom.y + ( rag - 0.5 ) * 26.0 ) * near_;
    if ( a < 0.01 ) discard;
    float lit = clamp( dot( n, uSunDir ) * 0.72 + 0.28, 0.0, 1.0 ), deep = smoothstep( 0.05, 0.62, vHeap + f0 * 0.018 );
    vec3 col = mix( uShade * 0.92, uLight * 0.97, clamp( lit * 1.05 + 0.02, 0.0, 1.0 ) * mix( 0.45, 1.0, deep ) ) + uSunCol * 0.20 * lit * lit * deep;
    // The light comes through where they are thin and stand against it.
    col += uSunCol * 0.35 * pow( max( dot( way / d, uSunDir ), 0.0 ), 5.0 ) * ( 1.0 - deep * 0.5 );
    // From below they are a dark ceiling; from some way off, a white collar round the mountain.
    if ( ! gl_FrontFacing ) col = mix( mix( uShade, uLight, 0.55 + 0.3 * deep ), mix( uShade * 0.8, uShade * 1.25, deep ), smoothstep( 0.10, 0.45, abs( way.y ) / d ) );
  #endif
  gl_FragColor = vec4( col, a );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb = mix( gl_FragColor.rgb, hazeColour( uFog, way ), hazeOf( way, cameraPosition.y ) );
}`;function td(e){let t=new D;t.name=`cloudsea`;let n=Math.floor(10240/q)+1,r=[];for(let t=0;t<n;t++)for(let i=0;i<n;i++)e.region(-5120+i*q,-5120+t*q)===`stormcrown`&&r.push(i,t);if(!r.length)return{object:t,within:0,over:()=>0,update(){},dispose(){}};let i=n,a=0,o=n,s=0,c=Math.ceil(hu/q);for(let e=0;e<r.length;e+=2)i=Math.min(i,r[e]-c),a=Math.max(a,r[e]+c),o=Math.min(o,r[e+1]-c),s=Math.max(s,r[e+1]+c);i=Math.max(0,i),o=Math.max(0,o),a=Math.min(256,a),s=Math.min(256,s);let l=a-i+1,u=s-o+1,d=new Float32Array(l*u).fill(1e6),f=new Float32Array(l*u*3),p=new Float32Array(l*u*2),m=[];for(let e=0;e<r.length;e+=2)d[(r[e+1]-o)*l+r[e]-i]=0;let h=(e,t,n)=>{d[t]+n<d[e]&&(d[e]=d[t]+n)};for(let e=1;e<u;e++)for(let t=1;t<l-1;t++){let n=e*l+t;h(n,n-1,1),h(n,n-l,1),h(n,n-l-1,1.41),h(n,n-l+1,1.41)}for(let e=u-2;e>=0;e--)for(let t=l-2;t>0;t--){let n=e*l+t;h(n,n+1,1),h(n,n+l,1),h(n,n+l+1,1.41),h(n,n+l-1,1.41)}for(let t=0;t<u;t++)for(let n=0;n<l;n++){let r=t*l+n,a=-5120+(i+n)*q,s=-5120+(o+t)*q;f.set([a,0,s],r*3),p[r*2]=1-F(100,hu,d[r]*q),p[r*2+1]=mu-ca(e,a,s),n>0&&t>0&&Math.max(p[r*2],p[(r-1)*2],p[(r-l)*2],p[(r-l-1)*2])>.05&&m.push(r-l-1,r,r-l,r-l-1,r-1,r)}let g=new O;g.setAttribute(`position`,new k(f,3)),g.setAttribute(`aRoom`,new k(p,2)),g.setIndex(m),g.computeBoundingSphere();let _={uTime:V.uTime,uHaze:V.uHaze,uHazeSun:V.uHazeSun,uHazeDir:V.uHazeDir,uSunDir:U.uSunDir,uSunCol:U.uSunCol,uLight:{value:new I},uShade:{value:new I},uFog:{value:new I}},v=[0,1].map(e=>{let n=new P(g,new L({name:`continent-cloudsea`,vertexShader:_u,fragmentShader:ed,defines:e?{VEIL:1}:{},transparent:!0,depthWrite:!e,side:2,uniforms:_}));return n.position.y=mu+e*34,n.matrixAutoUpdate=!1,n.updateMatrix(),t.add(n),n}),y=null,b=0;return{object:t,get within(){return b},over(e,t){let n=Math.round((e+5120)/q)-i,r=Math.round((t+5120)/q)-o;return n<0||r<0||n>=l||r>=u?0:F(.02,.2,p[(r*l+n)*2])},update(e,t,n,r){_.uLight.value.copy(t),_.uShade.value.copy(n),_.uFog.value.copy(r).convertLinearToSRGB();let a=e.y>332;a!==y&&(y=a,v.forEach((e,t)=>{e.renderOrder=a?3+t*.1:3.5-t*.1}));let s=Math.round((e.x+5120)/q)-i,c=Math.round((e.z+5120)/q)-o,d=c*l+s;b=s<0||c<0||s>=l||c>=u?0:F(.3,.8,p[d*2])*F(4,40,p[d*2+1])*(1-F(14,40,Math.abs(e.y-mu)))},dispose(){t.removeFromParent(),g.dispose();for(let e of v)e.material.dispose()}}}var nd=[{reach:64,cover:.35,dress:.35,green:9e4,near:.5,cards:430,groves:1700,things:[.36,.55]},{reach:74,cover:.65,dress:.65,green:R?24e4:2e5,near:.65,cards:590,groves:2300,things:[.62,.75]},{reach:88,cover:1,dress:1,green:R?56e4:3e5,near:.8,cards:760,groves:3e3,things:[1,1]},{reach:104,cover:1,dress:1,green:R?9e5:62e4,near:1,cards:900,groves:3800,things:[1.2,1]}],J=192,rd=22,Y=[...new Set(Object.values(su).flatMap(e=>e.map(e=>e.id)))],id=new Map(Y.map(e=>[e,Math.max(...Object.values(su).flatMap(t=>t.filter(t=>t.id===e).map(e=>e.n)))])),ad=3,od=Y.length*ad,sd=new Map(Object.entries(oa).map(([e,t])=>[e,t.map(e=>new I(e))])),cd=R?Y.indexOf(`flowers`):-1,ld=new Map;for(let[e,t]of Object.entries(su))ld.set(e,t.map((e,t)=>({slot:Y.indexOf(e.id),share:e.n/id.get(e.id),dark:new I(e.tint[0]),light:new I(e.tint[1]),bloom:(e.bloom??[`#e8e0d0`]).map(e=>new I(e)),ground:e.ground??0,patch:e.patch??0,patchM:e.patchM??8,salt:60+t*5})));var X={uPatchH:{value:null},uPatchC:{value:null},uPatchK:{value:null},uPatchAt:{value:new pe(1e6,1e6,J,1/J)}};function ud(e,n){let r=new Float32Array(9409),i=new Uint8Array(37636),a=new Uint8Array(9604*od),o=new Float32Array(Y.length),s=new Float32Array(Y.length),l=c(),u=(e,t)=>(e.minFilter=e.magFilter=t,e.needsUpdate=!0,e),d=new Float32Array(9409),f=new Uint8Array(i.length),p=new Uint8Array(a.length),m=u(new M(d,97,97,mn,le),rn),h=u(new M(f,97,97,en),rt),g=u(new ht(p,49,49,od),rt);X.uPatchH.value=m,X.uPatchC.value=h,X.uPatchK.value=g;let _=X.uPatchAt.value;_.set(1e6,1e6,J,1/J);let v=null,y=1e7,b=1e7,x=0,S=!1;function*C(o,c){let u=Math.round((o-J/2)/4)*4,d=Math.round((c-J/2)/4)*4,f=di(0),p=9604;for(let t=0;t<97;t++){for(let a=0;a<97;a++){let o=u+a*2,s=d+t*2,c=Math.floor((o-pa)/f),l=Math.floor((s-pa)/f),p=n.arrays(pi(0,c,l)),m=t*97+a;if(p){let e=((s-pa)/2-l*64)*65+(o-pa)/2-c*64,t=p.n[e*4]/32767,n=p.n[e*4+1]/32767,a=Math.sqrt(Math.max(0,1-t*t-n*n));r[m]=p.h[e*2];for(let t=0;t<3;t++)i[m*4+t]=p.tone[e*4+t];i[m*4+3]=255*F(.7,.82,a)*(1-.92*(p.more[e*4]/255))}else r[m]=e.height(o,s),i[m*4]=i[m*4+1]=i[m*4+2]=90,i[m*4+3]=255}t%8==7&&(yield .2)}a.fill(0),s.fill(0),yield .25;for(let n=0;n<49;n++){for(let r=0;r<49;r++){let i=u+r*4,o=d+n*4,c=(n*49+r)*4,f=e.water(i,o),m=f?f.kind===`lava`?4:f.depth:-1;e.biomes(i,o,l);let h=R?w(i,o):null,g=h?sd.get(h):void 0;for(let e=0;e<3;e++){let n=e===0?l.wa:e===1?l.wb:l.wc,r=e===0?l.a:e===1?l.b:l.c;if(!(n<.02))for(let e of ld.get(r)){let r=t(i,o,e.patchM,e.salt),l=e.share*n*F(e.patch*.62-.14,e.patch*.62+.14,r+(1-e.patch)*.3),u=e.slot*ad*p+c,d=u+p,f=d+p,m=a[u+3]/255+l,h=m>0?l/m:1;fd(a,u,e.dark,h),a[u+3]=Math.min(255,m*255),fd(a,d,e.light,h),a[d+3]=a[d+3]+(e.ground*255-a[d+3])*h;let _=g&&e.slot===cd?g:e.bloom;h>=.5&&fd(a,f,_[Math.floor(t(i,o,9,e.salt+3)*1.6*_.length)%_.length],1),s[e.slot]=Math.max(s[e.slot],l)}}let _=Math.max(0,Math.min(255,128+m*64));for(let e=0;e<Y.length;e++)a[(e*ad+2)*p+c+3]=_}yield .3+.7*n/49}return{x0:u,z0:d}}let T={there:o,get version(){return x},update(e,t){y=e,b=t,!v&&(S||Math.abs(_.x+J/2-e)>rd||Math.abs(_.y+J/2-t)>rd)&&(S=!1,v=C(e,t))},work(e){for(;v;){let t=v.next();if(t.done&&(d.set(r),f.set(i),p.set(a),m.needsUpdate=h.needsUpdate=g.needsUpdate=!0,o.set(s),_.set(t.value.x0,t.value.z0,J,1/J),x++,v=null,R&&hn(m,h,new pe(_.x,_.y,_.w,_.w),2,!0),T.update(y,b)),performance.now()>e)return!0}return!1},stale(){S=!0},dispose(){nn(),m.dispose(),h.dispose(),g.dispose(),X.uPatchH.value=X.uPatchC.value=X.uPatchK.value=null}};return T}var dd=e=>Math.sqrt(Math.max(0,e))*255;function fd(e,t,n,r){e[t]=e[t]+(dd(n.r)-e[t])*r,e[t+1]=e[t+1]+(dd(n.g)-e[t+1])*r,e[t+2]=e[t+2]+(dd(n.b)-e[t+2])*r}var pd={value:new re},md=new Set([`lawn`,`grass`,`turfgrass`,`tallgrass`,`plumes`]),hd={full:[62,0],wide:[132,1],lawn:[30,2],yard:[84,3]},gd=7600,_d=new Set([`pebbles`,`moss`,`glowcaps`]),ef=new Set([`tallgrass`,`plumes`,`heather`,`fern`,`reeds`,`flowers`,`bells`,`spires`,`grass`]),tf={reeds:[-.35,.7],seagrass:[-.1,1.6]},nf={lawn:[.75,1.4],grass:[.8,1.7],turfgrass:[.8,1.5],tallgrass:[.65,1.6],plumes:[.7,1.4],flowers:[.65,1.35],bells:[.8,1.4],spires:[.8,1.5],fern:[.8,1.9],heather:[.7,1.4],reeds:[.85,1.5],moss:[.8,2.1],clover:[.9,1.9],litter:[.7,1.5],pebbles:[.6,2.4],thornweed:[.7,1.5],cinderweed:[.7,1.6],seagrass:[.6,1.2],glowcaps:[.8,1.7]},rf=`#ff00ff`,af=`
uniform sampler2D uPatchH, uPatchC, uNear;
uniform mediump sampler2DArray uPatchK;
uniform vec4 uPatchAt, uNearAt;
uniform vec2 uCover;
uniform vec4 uCrop; // side of the tile, least and greatest depth of water, first layer of its patches
uniform float uWideCrop;
#define TILE uCrop.x
#define WET uCrop.yz
#define SLOT uCrop.w
float coverH( vec2 p ) {
  // Exactly the ground's own triangles.
  vec2 g = clamp( ( p - uPatchAt.xy ) / 2.0, vec2( 0.0 ), vec2( ${95.999.toFixed(3)} ) ), c = floor( g ), f = g - c;
  ivec2 i = ivec2( c );
  float a = texelFetch( uPatchH, i, 0 ).r, b = texelFetch( uPatchH, i + ivec2( 1, 0 ), 0 ).r, d = texelFetch( uPatchH, i + ivec2( 0, 1 ), 0 ).r, e = texelFetch( uPatchH, i + ivec2( 1, 1 ), 0 ).r;
  return f.x >= f.y ? a + ( b - a ) * f.x + ( e - b ) * f.y : a + ( e - d ) * f.x + ( d - a ) * f.y;
}
float cHash( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
vec3 vSpot;
vec3 vPos;
${R?`
uniform sampler2DArray uSurfTint;
uniform vec4 uGrass;
uniform float uGrassy;
uniform vec2 uBlades;
/** One over how many tufts of the kind there are at most, and what share of them may stand. Whoever comes early in the list is there wherever little grows, so a kind that is rare here costs little. */
uniform vec2 uKeep;
${to}
${ao}
vec2 awayFrom( vec2 p ) { vec2 g = vec2( feetAt( p + vec2( 0.5, 0.0 ) ).x - feetAt( p - vec2( 0.5, 0.0 ) ).x, feetAt( p + vec2( 0.0, 0.5 ) ).x - feetAt( p - vec2( 0.0, 0.5 ) ).x ); return g / max( length( g ), 0.05 ); }
/** Everything that grows in a country grows thicker round trunks and rocks, below them more than above, and along the foot of walls. Back comes how gladly; below nothing for whoever has been moved to a wall. */
float gather( inout vec2 p, float dice ) {
  vec3 f = feetAt( p );
  if ( f.y > 0.3 && f.x < 3.2 ) { vec2 g = awayFrom( p ); p -= g * ( f.x - 1.7 * ( 0.04 + 0.96 * clamp( f.x / 3.2, 0.0, 1.0 ) ) ); return 1.0 + clamp( ( coverH( p - g * 0.6 ) - coverH( p + g * 0.9 ) ) * 1.1, -0.45, 0.75 ); }
  if ( f.y <= 0.3 && f.x < 1.7 && dice < 0.6 ) { p -= awayFrom( p ) * ( f.x - 0.08 - 0.3 * dice ); return -1.0; }
  return 0.0;
}
`:``}
`,of=`
{
  vec2 b = instanceMatrix[3].xz;
  b += floor( ( uCover - b ) / TILE + 0.5 ) * TILE;
  ${R?`float glad = gather( b, cHash( floor( b * 6.0 ) + 2.5 ) );`:``}
  vec2 q = ( b - uPatchAt.xy ) * uPatchAt.w, k = ( q * ${48 .toFixed(1)} + 0.5 ) / ${49 .toFixed(1)};
  vec4 dark = textureLod( uPatchK, vec3( k, SLOT ), 0.0 ), light = textureLod( uPatchK, vec3( k, SLOT + 1.0 ), 0.0 ), petal = textureLod( uPatchK, vec3( k, SLOT + 2.0 ), 0.0 );
  vec4 soil = textureLod( uPatchC, ( q * ${96 .toFixed(1)} + 0.5 ) / ${97 .toFixed(1)}, 0.0 ), way = textureLod( uNear, ( b - uNearAt.xy ) * uNearAt.w, 0.0 );
  float r = ${R?`( float( gl_InstanceID ) + 0.5 ) * uKeep.x`:`cHash( floor( b * 5.0 ) + 0.5 )`}, dice = cHash( floor( b * 7.0 ) + 9.5 ), deep = ( petal.a * 255.0 - 128.0 ) / 64.0, d = length( b - uCover );
  float alive = step( r, ( dark.a * 1.02 - 0.004 ) ${R?`* ( 1.0 + 1.3 * max( glad, 0.0 ) + step( glad, -0.5 ) ) * uKeep.y`:``} ) * step( dice, soil.a * 1.1 ) * step( WET.x, deep ) * step( deep, WET.y );
  float road = ( 1.0 - way.r ) * 8.0;
  ${R?`vec4 drift = textureLod( uSurfTint, vec3( b / 31.0, ${at.indexOf(`earth`)}.0 ), 1.0 ); vec3 foot = feetAt( b );
  way = textureLod( uNear, ( b + ( vec2( drift.a, drift.g ) - 0.5 ) * 2.0 - uNearAt.xy ) * uNearAt.w, 0.0 ); road = ( 1.0 - way.r ) * 8.0;
  float worn = max( wayShare( road, drift.a ), smoothstep( 0.12, 0.78, way.g ) );
  alive *= step( 0.05, foot.x ) * step( foot.z, 0.35 ) * ( glad < -0.5 ? step( wayShare( road, drift.a ), 0.6 ) * 0.85 : step( cHash( floor( b * 5.0 ) + 0.5 ) * 0.8 + 0.12, 1.0 - worn ) * ( 1.0 - 0.4 * worn ) * ( 1.0 + 0.25 * glad ) );`:`alive *= step( way.g, 0.36 + 0.1 * dice ) * step( 2.7 + r * 0.8, road );`}
  alive *= step( 0.0, q.x ) * step( q.x, 1.0 ) * step( 0.0, q.y ) * step( q.y, 1.0 );
  ${R?`d /= uBlades.y;`:``}
  if ( uWideCrop > 2.5 ) alive *= smoothstep( 7.0, 13.0, d ) * ( 1.0 - smoothstep( 31.0, 41.5, d ) );
  else if ( uWideCrop > 1.5 ) alive *= 1.0 - smoothstep( 10.5, 14.6, d );
  else if ( uWideCrop > 0.5 ) {
    // Where the full crop ends, fewer and larger ones carry it on.
    float keep = smoothstep( 19.0, 27.0, d ) * ( 1.0 - smoothstep( 44.0, 63.0, d ) ), size = 1.35 + 0.35 * dice;
    alive *= step( dice, keep ) * size;
  } else {
    // Shrink toward the edge of the tile, so nothing pops in.
    alive *= 1.0 - smoothstep( 23.0, 30.5, d );
  }
  vSpot = vec3( b, alive );
  vPos = vec3( b.x, coverH( b ), b.y );
  float shade = cHash( floor( b * 3.0 ) + 4.5 );
  vec3 paint = mix( dark.rgb * dark.rgb, light.rgb * light.rgb, shade * 0.7 + 0.3 * cHash( floor( b * 0.16 ) ) );
  paint = mix( paint, soil.rgb * soil.rgb * ( 1.05 + 0.3 * shade ), ${R?`max( light.a, uGrassy * 0.42 )`:`light.a`} );
  ${R?`{
    float off = max( foot.x, 0.0 ), wide = textureLod( uSurfTint, vec3( b.yx / 97.0 + 0.37, ${at.indexOf(`stone`)}.0 ), 1.0 ).a; paint *= ( 1.0 - 0.34 * exp( - off * 4.2 ) - 0.18 * exp( - off * 1.1 ) ) * mix( 1.0, 0.78 + 0.44 * wide, uGrassy );
    // Pale at the tips where the wind goes over it.
    float up = smoothstep( 0.05, 0.34, position.y ), gust = smoothstep( 0.35, 1.0, sin( dot( b, vec2( 0.21, 0.09 ) ) - uTime * 1.1 + cHash( floor( b * 0.08 ) ) * 3.0 ) ) * smoothstep( 1.0, 2.0, uGrass.z );
    paint = mix( paint, paint * vec3( 1.55, 1.38, 1.02 ) + vec3( 0.03, 0.03, 0.012 ), up * uGrassy * ( uGrass.w * 0.6 + gust * 0.5 ) );
  }`:``}
  if ( color.r > 0.55 && color.g < 0.12 && color.b > 0.55 ) vColor.rgb = petal.rgb * petal.rgb * color.r;
  else if ( min( color.r, min( color.g, color.b ) ) > 0.28 ) vColor.rgb = color.rgb * paint;
  else vColor.rgb = color.rgb;
  vCoverPetal = petal.rgb;
}
`;function sf(e){let t=new D,n=[],r=[];t.name=`foliage`;let i=new it,a=new st,o=new H(0,1,0),s=new H,c=new H,l=new Map;Y.forEach((e,t)=>{for(let n of e===`lawn`?[`lawn`,`yard`]:ef.has(e)?[`full`,`wide`]:[`full`])r.push({slot:t,wide:n})});let u=1,d=!1,f=(e,r)=>{let u=Y[e],[d,f]=hd[r],p=r===`lawn`?ra:r===`yard`?gd:Math.round(id.get(u)*(r===`wide`?1.5:1)),m=h(31337+e*97+f*11),[g,_]=nf[u],v=new re(1/p,1),[y,b]=tf[u]??[-9,.02],x=new pe(d,y,b,e*3),S=pn({key:`continent-cover`,leafy:!0,patch:e=>{Object.assign(e.uniforms,X,{uCover:pd,uNear:W.uNear,uNearAt:W.uNearAt,uCrop:{value:x},uWideCrop:{value:f}},R?{uKeep:{value:v},...ro,...te,uGrass:ot.uGrass,uGrassy:{value:u===`plumes`?.45:u===`tallgrass`?.75:+!!md.has(u)}}:{}),R&&(e.fragmentShader=e.fragmentShader.replace(`#include <normal_fragment_begin>`,`float faceDirection = 1.0; vec3 normal = normalize( vNormal ); vec3 nonPerturbedNormal = normal;`)),e.vertexShader=e.vertexShader.replace(`void main() {`,`${af}
vec3 vCoverPetal;
void main() {`).replace(`#include <color_vertex>`,`#include <color_vertex>
${of}`).replace(`vTex = aTex; vTexN = aTexN;`,`vTex = aTex; vTexN = aTexN; if ( aTexN.w > ${(j-.5).toFixed(1)} ) vTexN.xyz = max( vCoverPetal * 127.0, vec3( 1.0 ) );`).replace(`#include <project_vertex>`,`vec3 wpos = mat3( instanceMatrix ) * transformed * vSpot.z${R?` * vec3( uBlades.x, mix( 1.0, uGrass.x, uGrassy ), uBlades.x )`:``} + vPos;
vec4 mvPosition = viewMatrix * vec4( wpos, 1.0 );
gl_Position = projectionMatrix * mvPosition;`).replace(`#include <worldpos_vertex>`,`vec4 worldPosition = vec4( wpos, 1.0 );`).replace(`vec3 wp = ( modelMatrix * instanceMatrix * vec4( transformed, 1.0 ) ).xyz;`,`vec3 wp = vPos + transformed;`)}});R&&(S.side=2);let C=R&&(r===`yard`||r===`wide`),w=`${u}${C?`:far`:``}`,T=l.get(w);T||(T=tr(ai(u,rf,C)),l.set(w,T));let E=new oe(T,S,p);for(let e=0;e<p;e++)E.setMatrixAt(e,i.compose(s.set((m()-.5)*d,0,(m()-.5)*d),a.setFromAxisAngle(o,m()*6.283),c.setScalar(g+(_-g)*m()**1.5)));E.frustumCulled=!1,E.receiveShadow=!0,E.name=`cover-${u}`,E.matrixAutoUpdate=!1,t.add(E),n.push({mesh:E,mat:S,n:p,slot:e,keep:v,tris:(T.index?.count??T.getAttribute(`position`).count)/3,blades:R&&!_d.has(u),lawn:u===`lawn`})};return{object:t,update(i,a,o,s){if(pd.value.set(i,a),t.visible=o>.01,!t.visible)return;for(let t=0;t<r.length;t++)if(e.there[r[t].slot]>.02){let e=r.splice(t,1)[0];f(e.slot,e.wide);break}let c=0,l=0,p=t=>{let n=e.there[t.slot];return n<=.02?0:R?Math.min(1,n*1.9):1};for(let e of n)e.lawn?l+=e.n*e.tris*p(e):c+=e.n*e.tris*p(e);let m=Math.min(1,Math.max(s*.3,s-l)/Math.max(1,c));d?u+=(m-u)*(u>m?.08:.02):(u=m,d=!0);for(let e of n){let t=o*(e.lawn?Math.min(1,s*.7/Math.max(1,l)):u)*(e.blades?_t():1);e.keep.y=R?t:1,e.mesh.count=Math.round(e.n*p(e)*t),e.mesh.visible=e.mesh.count>0}},ripen(){for(let t=r.length-1;t>=0;t--)if(e.there[r[t].slot]>.02){let e=r.splice(t,1)[0];f(e.slot,e.wide)}d=!1},dispose(){t.removeFromParent();for(let e of n)e.mesh.dispose(),e.mat.dispose();for(let e of l.values())e.dispose()}}}var cf=128,lf=16,uf=2048,df=[.06,.66,1.3],ff=df.length,pf=Math.floor(256/ff),mf=`
in vec3 aFx, aTex; in vec4 aTexN;
#ifdef TINTED
in vec3 aTint;
#endif
out vec3 vN, vC, vTex, vP; out vec4 vTexN;
void main() {
  vN = normalize( mat3( viewMatrix ) * normal ); vC = color; vTex = aTex; vTexN = aTexN; vP = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,hf=`
in vec3 vN, vC, vTex, vP; in vec4 vTexN;
layout( location = 0 ) out vec4 oColour;
layout( location = 1 ) out vec4 oNormal;
vec3 vViewPosition = vec3( 0.0 );
${R?`uniform vec4 uPaint;`:``}
${de}
void main() {
  vec3 c = vC;
  if ( vTexN.w > 0.5 && dot( vTexN.xyz, vTexN.xyz ) > 100.0 ) {
    if ( vTexN.w > CARDS_FROM ) { vec3 k = cardAt( vTex ); if ( k.y < 0.0 ) discard; c *= k.x; if ( vTexN.w > CARDS_FROM + 1.0 ) { vec3 b = vTexN.xyz / 127.0; c = mix( c, b * b * ( 0.35 + 0.5 * k.x ), k.z ); } }
    else { Surf f = surfRound( int( vTexN.w - 0.5 ), vTex, vTexN.xyz, 1.0 ); c *= f.tint * f.open; }
  }
  // Square roots, or everything dark would be one of ten steps.
  oColour = vec4( sqrt( clamp( c, 0.0, 1.0 ) ), 1.0 );
  oNormal = vec4( normalize( vN ) * 0.5 + 0.5, 1.0 );
}`,gf=(e,t)=>{let n=ii(e);return n?n.build(t%n.variants,2):si[e](t)};function _f(e){let t=new ie(uf,uf,{count:2,depthBuffer:!0,generateMipmaps:!1,minFilter:tt,magFilter:rt});for(let e of t.textures)e.minFilter=tt,e.colorSpace=``;let n=new Float32Array(pf*4),r=new M(n,pf,1,en,le);r.needsUpdate=!0;let i=new L({glslVersion:er,vertexShader:mf,fragmentShader:hf,vertexColors:!0,defines:{CARDS_FROM:e.toFixed(1)},uniforms:{...fn}}),a=new sn,o=new ln(-1,1,1,-1,.1,400),s=new P(new O,i);s.frustumCulled=!1,a.add(s),a.matrixWorldAutoUpdate=!0;let c=new Map,l=Array(pf).fill(null),u=[],d=[],f=null,p=0,m=0,g=new pe,_=new pe,v=new I,y=(e,t)=>{let n=c.get(e);return n||(n={slot:-1,half:1,mid:0,used:p,key:e},c.set(e,n),u.push({p:n,make:t})),n.used=p,n};function*b(e,t){let n=li[e].build(t,1);yield 0;let r=ne(n,160);for(let e=r();;e=r()){if(e)return e;yield 0}}function*x(e){let t=h(911),n=cn(!1),r=ta(e),i=r.reduce((e,t)=>e+t[1],0);for(let e=0;e<9;e++){let a=t()*i,o=r[0];for(let e of r){if(a<e[1]){o=e;break}a-=e[1]}let s=e*2.39996+t()*.6,c=13*Math.sqrt((e+.3)/9)*.86;_e(n,gf(o[0],Math.floor(t()*3)),{p:[Math.sin(s)*c,-.4,Math.cos(s)*c],yaw:t()*6.283,scale:o[2]*(.6+.58*t()**.8)}),yield 0}return n.build(!1)}let S=()=>{for(let e=0;e<pf;e++)if(!l[e])return e;let e=0;for(let t=1;t<pf;t++)l[t].used<l[e].used&&(e=t);let t=l[e];return t.used>=p?-1:(t.slot=-1,c.delete(t.key),l[e]=null,e)},C={uniforms:{uSheet:{value:t.textures[0]},uSheetN:{value:t.textures[1]},uFrames:{value:r}},onReady:null,get made(){return m},get waiting(){return d.length>0&&!f&&!u.length},tree:(e,t)=>{let n=t%Math.min(2,li[e].variants);return y(`${e}:${n}`,()=>b(e,n))},grove:e=>y(`grove-${e}`,()=>x(e)),tick(){p++},touch(e){e.used=p},work(e){for(;;){if(!f){let e=u.shift();if(!e)return!1;f={p:e.p,steps:e.make()}}let t=f.steps.next();if(t.done&&(d.push({p:f.p,g:t.value}),f=null),performance.now()>e)return!0}},paint(e){if(!d.length)return;let i=e.getRenderTarget(),u=e.shadowMap.autoUpdate,f=e.autoClear,h=e.getClearAlpha();e.getClearColor(v),e.getViewport(g),e.getScissor(_),e.shadowMap.autoUpdate=!1,e.autoClear=!0,e.setClearColor(0,0);let y=d.splice(0,6);for(let{p:r,g:i}of y){i.computeBoundingBox();let u=i.boundingBox,d=Math.max(u.max.x,-u.min.x,u.max.z,-u.min.z),f=u.max.y;r.mid=f/2,r.half=Math.hypot(d*.82,f/2)*1.02,r.half=Math.max(f/2,d,r.half*.92)*1.1400000000000001;let h=S();if(h<0)c.delete(r.key),i.dispose();else{l[h]=r,m++,s.geometry=i,o.left=o.bottom=-r.half,o.right=o.top=r.half,o.updateProjectionMatrix();for(let n=0;n<ff;n++){let i=h*ff+n,s=df[n],c=i%lf*cf,l=Math.floor(i/lf)*cf;o.position.set(0,r.mid+Math.sin(s)*200,Math.cos(s)*200),o.up.set(0,1,0),o.lookAt(0,r.mid,0),o.updateMatrixWorld(),t.viewport.set(c,l,cf,cf),t.scissor.set(c,l,cf,cf),t.scissorTest=!0,e.setRenderTarget(t),e.render(a,o)}n.set([r.half,r.mid,h*ff,0],h*4),r.slot=h,r.used=p,i.dispose()}}s.geometry=ep,s.visible=!1,e.autoClear=!1;for(let e of t.textures)e.generateMipmaps=!0;e.setRenderTarget(t),e.render(a,o);for(let e of t.textures)e.generateMipmaps=!1;s.visible=!0,r.needsUpdate=!0,e.setRenderTarget(i),e.setClearColor(v,h),e.shadowMap.autoUpdate=u,e.autoClear=f,i||(e.setViewport(g),e.setScissor(_)),C.onReady?.()},dispose(){t.dispose(),r.dispose(),i.dispose();for(let e of d)e.g.dispose();u.length=d.length=0,f=null,c.clear()}};return C}var ep=new O;ep.setAttribute(`position`,new k(new Float32Array(9),3));var tp=`
const float TILES = ${lf.toFixed(1)};
vec2 tileAt( float t, vec2 uv ) { return ( vec2( mod( t, TILES ), floor( t / TILES + 0.001 ) ) + uv ) / TILES; }
`,np=uf,rp={lamp_post:{at:[0,2.95,0],size:.95,warm:1,k:.9,reach:8},candle_cluster:{at:[0,.75,0],size:1.25,warm:1,k:1,reach:7.5},campfire:{at:[0,.7,0],size:1.3,warm:1,k:1,reach:9},ember_brazier:{at:[0,1.7,0],size:1.1,warm:1,k:.9,reach:8},mage_tower:{at:[.35,10.4,3.2],size:2.1,warm:0,k:.9,reach:0},waystone:{at:[0,2.4,0],size:1.4,warm:0,k:.6,reach:7},mine_entrance:{at:[2.1,3,1.2],size:.7,warm:1,k:1,reach:6},burrow_hut:{at:[0,.9,1.5],size:.9,warm:1,k:.8,reach:5},crypt:{at:[0,1.4,3.5],size:1,warm:0,k:.7,reach:5},throne_ruin:{at:[0,3.9,.4],size:1.6,warm:0,k:.8,reach:8},lava_forge:{at:[0,2,1],size:1.4,warm:1,k:1,reach:8},smithy:{at:[0,1.4,1.8],size:.9,warm:1,k:.8,reach:7},inn:{at:[0,2.2,4.4],size:1.5,warm:1,k:.45,reach:11},cottage:{at:[0,1.7,2.6],size:.9,warm:1,k:.35,reach:7},longhouse:{at:[0,1.8,3.2],size:1.1,warm:1,k:.35,reach:8},townhouse:{at:[0,2.2,3],size:1.1,warm:1,k:.4,reach:8},guildhall:{at:[0,2.6,4],size:1.5,warm:1,k:.4,reach:10},store:{at:[0,2,3.4],size:1,warm:1,k:.4,reach:8},chapel:{at:[0,2.6,4],size:1.1,warm:1,k:.35,reach:8},alley_arch:{at:[0,2.3,0],size:.6,warm:1,k:.8,reach:5.5},mark_door:{at:[1.2,3.02,.1],size:.7,warm:1,k:.9,reach:7},mark_stump:{at:[0,1.72,1],size:.6,warm:1,k:.7,reach:5},mark_hearth:{at:[0,.85,.2],size:1.6,warm:1,k:1,reach:11},mark_candle:{at:[0,4,0],size:2,warm:1,k:1,reach:13},mark_jug:{at:[0,3.5,0],size:1,warm:1,k:.8,reach:7},mark_anvil:{at:[-.3,2.4,0],size:1.1,warm:0,k:.7,reach:0},mark_half:{at:[0,2.8,0],size:1.5,warm:0,k:.6,reach:0},...fr,...ni},ip=e=>{let t=e.slice(e.indexOf(`.`)+1);return rp[t]??(t.endsWith(`_open`)?rp[t.slice(0,-5)]:void 0)},ap=`
attribute vec4 aLamp; // size, phase, warm 1 .. cold 0, strength
uniform float uTime, uNight;
varying vec4 vGlow;
void main() {
  vec4 mv = viewMatrix * vec4( position, 1.0 );
  gl_Position = projectionMatrix * mv;
  float d = -mv.z, flick = 0.9 + 0.1 * sin( uTime * 7.0 + aLamp.y * 30.0 ) * sin( uTime * 4.3 + aLamp.y * 11.0 ), px = aLamp.x * ( 1.0 + 0.7 * uNight ) * flick * projectionMatrix[1][1] * 420.0 / max( 0.5, d );
  // At night a light is seen from very far, as a point.
  gl_PointSize = clamp( px, 1.6, 240.0 );
  vGlow = vec4( mix( vec3( 0.42, 0.55, 1.0 ), vec3( 1.0, 0.60, 0.20 ), aLamp.z ), aLamp.w * ( 0.55 + 0.75 * uNight ) * smoothstep( 1.5, 6.0, d ) * ( 1.0 - smoothstep( mix( 90.0, 700.0, uNight ), mix( 170.0, 1500.0, uNight ), d ) ) );
}`,op=`
varying vec4 vGlow;
void main() {
  float r = length( gl_PointCoord - 0.5 ) * 2.0, a = pow( max( 0.0, 1.0 - r ), 2.0 ) * 0.42 + ( 1.0 - smoothstep( 0.12, 0.36, r ) ) * 0.22;
  if ( a * vGlow.a < 0.006 ) discard;
  gl_FragColor = vec4( vGlow.rgb, a * vGlow.a );
  #include <colorspace_fragment>
}`,sp=600;function cp(){let e=new Float32Array(sp*3),t=new Float32Array(sp*4),n=new O,r=new k(e,3),i=new k(t,4);n.setAttribute(`position`,r),n.setAttribute(`aLamp`,i),n.setDrawRange(0,0);let a=new L({name:`continent-lamps`,vertexShader:ap,fragmentShader:op,transparent:!0,depthWrite:!1,blending:2,uniforms:{uTime:V.uTime,uNight:U.uNight}}),o=new dn(n,a);return o.name=`drift`,o.frustumCulled=!1,o.renderOrder=10,o.matrixAutoUpdate=!1,o.visible=!1,{object:o,light(a){let s=[],c=0;for(let n of a){let r=ip(n.kind);if(!r||n.quiet||c>=sp)continue;let i=Math.cos(n.yaw),a=Math.sin(n.yaw),o=n.x+r.at[0]*i+r.at[2]*a,l=n.z-r.at[0]*a+r.at[2]*i;e.set([o,n.y+r.at[1],l],c*3),t.set([r.size,(n.x*7.3+n.z*3.1)%100/100,r.warm,r.k],c*4),c++,r.reach&&r.warm&&s.push({x:o,z:l,r:r.reach})}return n.setDrawRange(0,c),r.needsUpdate=i.needsUpdate=!0,o.visible=c>0,s},dispose(){o.removeFromParent(),n.dispose(),a.dispose()}}}var lp=10,up=26e5,dp=270,fp=160,pp=new it,mp=new H,hp=new st,gp=new H,_p=new ae(0,0,0,`YXZ`),em=new I;function*tm(e,t,n){let r=li[e].build(t,n);yield 0;let i=ne(r,fp);for(let e=i();;e=i()){if(e)return e;yield 0}}function nm(){let e=new D,t=new Map,n=[],r=new Set,i={kinds:0,items:0,vertices:0};e.name=`things`;let a=null,o=0,s=1,c=1,l=new H(1e9,0,0),u=e=>{if(!e.mesh)return;let t=e.x-l.x,n=e.y-l.y,r=e.z-l.z,i=Math.sqrt(t*t+n*n+r*r),a=e.shown===1?4:0,o=i>(e.made&&e.hide<dp?e.hide*c:e.hide)?0:i<(e.made?e.lod*s:e.lod)+a?1:2;o!==e.shown&&(o===0!=(e.shown===0)&&e.mesh.setVisibleAt(e.id,o!==0),o&&e.mesh.setGeometryIdAt(e.id,o===1?e.near:e.far),e.shown=o)},d=(e,t,n,r,i)=>{e.mesh&&(pp.compose(mp.set(e.x,e.y-r,e.z),hp.setFromEuler(_p.set(i,e.yaw,i*.6)),gp.set(e.sx*n,Math.max(.001,e.sy*t),e.sz*n)),(e.lean||e.tilt)&&(pp.elements[1]+=e.lean*e.sx*n,pp.elements[9]+=e.tilt*e.sz*n),(e.lx||e.lz)&&(pp.elements[4]+=e.lx*e.sy,pp.elements[6]+=e.lz*e.sy),e.mesh.setMatrixAt(e.id,pp,e))},f=(e,t)=>{let n=e.mesh;n.instanceCount>=e.room&&(e.room=Math.ceil(e.room*1.7)+16,n.setInstanceCount(e.room)),t.near=e.near[t.variant],t.far=e.far[t.variant],t.mesh=n,t.shown=2,t.id=n.addInstance(t.far),n.setColorAt(t.id,em.setScalar(t.shade)),n.visible=!0,d(t,1,1,0,0),u(t)};function*p(t){let n=li[t.kind].variants,r=[],a=[];for(let e=0;e<n;e++)r.push(yield*tm(t.kind,e,0)),a.push(yield*tm(t.kind,e,1));let o=0,s=0;for(let e of[...r,...a])o+=e.getAttribute(`position`).count,s+=e.index.count;t.room=Math.max(24,t.items.size+16),t.vertices=o;let c=new fo(t.room,o,s,un());c.name=`things-${t.kind}`,c.customDepthMaterial=an(),c.castShadow=c.receiveShadow=!0,yield 0;for(let e of r)t.near.push(c.addGeometry(e)),e.dispose(),yield 0;for(let e of a)t.far.push(c.addGeometry(e)),e.dispose(),yield 0;t.mesh=c,i.vertices+=o,i.kinds++,c.visible=!1,e.add(c);for(let e of t.items)f(t,e)}let m=e=>{e.mesh&&(e.mesh.removeFromParent(),e.mesh.dispose(),i.vertices-=e.vertices,i.kinds--),t.delete(e.kind);let r=n.indexOf(e);r>=0&&n.splice(r,1)},h=()=>{let e=[];for(let n of t.values())n.items.size?n.used=o:n.mesh&&e.push(n);for(e.sort((e,t)=>e.used-t.used);e.length>lp||e.length&&i.vertices>up;)m(e.shift())};return{object:e,items:r,pose:d,stats:i,get waiting(){return a!==null||n.length>0},add(e,a,s,c,l,u,d,p,m,h,g,_=1,v,y){let b=t.get(e);b||(b={kind:e,mesh:null,near:[],far:[],room:0,items:new Set,used:o,vertices:0},t.set(e,b),n.push(b));let x=a%li[e].variants,S={kind:e,variant:x,shade:_,lean:0,tilt:0,mesh:null,id:0,near:0,far:0,x:s,y:c,z:l,yaw:u,sx:d,sy:p,sz:m,gx:v?.gx??0,gz:v?.gz??0,lx:y?.[0]??0,lz:y?.[1]??0,lod:h,hide:g,shown:0,plume:li[e].plume?.(x)??null,key:`${e}:${x}`,harm:0,quiet:!1,made:_===1&&e!==`home_rooms`};return b.items.add(S),r.add(S),i.items=r.size,b.mesh&&f(b,S),S},remove(e){if(e.id<0)return;let n=t.get(e.kind);e.mesh&&e.mesh.deleteInstance(e.id),n?.items.delete(e),r.delete(e),i.items=r.size,e.id=-1,e.mesh=null},finesse(e,t){s=e,c=t},refresh(e){l.copy(e),o++;for(let e of r)u(e);o%16==0&&h()},work(e){for(;;){if(!a){let e=n.shift();for(;e&&!e.items.size;)t.delete(e.kind),e=n.shift();if(!e)return!1;a=p(e)}if(a.next().done&&(a=null),performance.now()>e)return!0}},dispose(){e.removeFromParent();for(let e of[...t.values()])m(e);r.clear(),n.length=0,a=null}}}var rm=[],im=e=>{let t=l(e);return t?{...e,...t}:e},am=new Set([`herb`,`ore`,`fruit`,`bees`,`raft`,`fishing`,`snare`,`bones`,`hollow`,`cache`,`mound`,`eyrie`,`page`,`chart`,`heart`]);function om(){let t=e.filter(e=>!am.has(e.kind)).map(e=>({x:e.x,z:e.z,r:Math.min(y[e.kind].calm?4.2:3,x(e)*.7),grade:.3}));return z.add({id:`finds`,yards:()=>t,structures:(e,t)=>{let{structures:n}=g(e,t);return n.length?n.map(im):rm}}),()=>{z.remove(`finds`)}}var sm=new Map,cm=0,lm=new Map,um={set(e){sm=e,cm++},hush(e,t){lm.set(e,performance.now()+t),cm++},get version(){return cm},state:e=>sm.get(e),quiet:e=>(lm.get(e)??0)>performance.now()},dm=560,fm=420,pm=460,mm=170,hm=460,gm=`
attribute vec4 aSign; // kind, phase, size, speed
uniform float uTime, uNight;
varying vec4 vCol; varying float vStar;
void main() {
  vec3 p = position; float kind = aSign.x, ph = aSign.y, t = uTime * aSign.w + ph * 17.0, a = 1.0, size = aSign.z, reach = 260.0;
  vec3 c = vec3( 1.0, 0.72, 0.34 ); vStar = 0.0;
  // What calls somebody from eighty metres may not shrink to a dot on the way: from afar everything has a smallest size, and rises higher.
  float away = distance( cameraPosition, position ), far = smoothstep( 18.0, 70.0, away );
  if ( kind < 0.5 ) { size *= 0.92 + 0.08 * sin( uTime * 7.0 + ph * 30.0 ); a = 0.8 + 0.4 * uNight; size = max( size, away * 0.034 ); reach = mix( 300.0, 900.0, uNight ); }
  else if ( kind < 1.5 ) { float s = max( 0.0, sin( t * 1.9 ) ); a = pow( s, 6.0 ) * 1.5; size = max( size, away * 0.032 ) * ( 0.55 + 0.45 * s ); c = mix( vec3( 1.0, 0.93, 0.66 ), vec3( 0.92, 0.97, 1.0 ), uNight ); vStar = 1.0; reach = 210.0; }
  else if ( kind < 2.5 ) { float life = fract( t * 0.11 + ph ); p += vec3( sin( t * 0.6 + ph * 20.0 ) * 0.9, life * mix( 3.4, 6.5, far ), cos( t * 0.5 + ph * 33.0 ) * 0.9 ); size = max( size, away * 0.0085 ); a = sin( 3.14159 * life ) * 0.95; c = mix( vec3( 1.0, 0.76, 0.22 ), vec3( 1.0, 0.90, 0.52 ), uNight ); reach = 170.0; }
  else { float r = 0.5 + 0.5 * fract( ph * 7.3 ); p += vec3( sin( t * 2.3 + ph * 20.0 ) * r, sin( t * 3.1 + ph * 9.0 ) * 0.45, cos( t * 2.0 + ph * 41.0 ) * r ) * mix( 1.0, 2.6, far ); size = max( size, away * 0.0062 ); c = vec3( 0.95, 0.62, 0.12 ); a = 0.9; reach = 140.0; }
  vec4 mv = viewMatrix * vec4( p, 1.0 ); float d = -mv.z;
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp( size * projectionMatrix[1][1] * 420.0 / max( 0.5, d ), 1.8, 190.0 );
  vCol = vec4( c, a * smoothstep( 0.8, 3.0, d ) * ( 1.0 - smoothstep( reach * 0.72, reach, d ) ) );
}`,_m=`
varying vec4 vCol; varying float vStar; uniform float uNight;
void main() {
  vec2 q = abs( gl_PointCoord - 0.5 ) * 2.0; float r = length( q ), glow = pow( max( 0.0, 1.0 - r ), 2.2 ) * 0.55 + ( 1.0 - smoothstep( 0.1, 0.34, r ) ) * 0.5;
  float star = max( ( 1.0 - q.x ) * ( 1.0 - smoothstep( 0.0, 0.09, q.y * ( 1.0 + q.x * 3.0 ) ) ), ( 1.0 - q.y ) * ( 1.0 - smoothstep( 0.0, 0.09, q.x * ( 1.0 + q.y * 3.0 ) ) ) ) + pow( max( 0.0, 1.0 - r * 2.2 ), 2.0 );
  float a = mix( glow, star, vStar ) * vCol.a;
  if ( a < 0.008 ) discard;
  gl_FragColor = vec4( vCol.rgb, min( a, 1.0 ) );
  #include <colorspace_fragment>
  // Light is added at night. By day, over snow and sand, there is nothing left to add: there it covers.
  gl_FragColor = vec4( gl_FragColor.rgb * a, gl_FragColor.a * 0.85 * ( 1.0 - uNight ) );
}`,eh=`
attribute vec4 aSign; // tint 0..3, phase, size, height it rises to
uniform float uTime, uNight;
varying vec4 vCol; varying float vSeed;
void main() {
  float life = fract( uTime * ( 0.052 + 0.02 * fract( aSign.y * 5.1 ) ) + aSign.y ), k = aSign.x; vec3 p = position;
  p.y += life * aSign.w; p.x += life * life * aSign.w * 0.34 + sin( life * 7.0 + aSign.y * 30.0 ) * 0.4 * life; p.z += life * life * aSign.w * 0.12 + cos( life * 6.0 + aSign.y * 19.0 ) * 0.4 * life;
  vec4 mv = viewMatrix * vec4( p, 1.0 ); float d = -mv.z;
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp( aSign.z * ( 0.45 + 2.3 * life ) * projectionMatrix[1][1] * 420.0 / max( 0.5, d ), 1.5, 230.0 );
  vec3 c = k < 0.5 ? vec3( 0.83, 0.82, 0.79 ) : k < 1.5 ? vec3( 0.72, 0.73, 0.74 ) : k < 2.5 ? vec3( 0.20, 0.18, 0.18 ) : vec3( 0.94, 0.97, 0.98 );
  vCol = vec4( c * ( 1.0 - 0.78 * uNight ), smoothstep( 0.0, 0.1, life ) * ( 1.0 - smoothstep( 0.45, 1.0, life ) ) * ( k < 0.5 ? 0.42 : k < 1.5 ? 0.3 : k < 2.5 ? 0.55 : 0.4 ) * smoothstep( 2.0, 9.0, d ) * ( 1.0 - smoothstep( 400.0, 560.0, d ) ) );
  vSeed = aSign.y;
}`,th=`
varying vec4 vCol; varying float vSeed;
void main() {
  vec2 q = ( gl_PointCoord - 0.5 ) * 2.0; float s = vSeed * 40.0, r = length( q ) + 0.10 * sin( atan( q.y, q.x ) * 5.0 + s ) + 0.06 * sin( atan( q.y, q.x ) * 9.0 - s ), a = ( 1.0 - smoothstep( 0.35, 0.95, r ) ) * vCol.a;
  if ( a < 0.006 ) discard;
  gl_FragColor = vec4( vCol.rgb * ( 1.04 - 0.16 * smoothstep( -0.4, 0.7, q.y ) ), a );
  #include <colorspace_fragment>
}`,nh=`
attribute vec4 aRound; // middle, how wide it circles
attribute vec4 aBird; // phase, speed, height, size
uniform float uTime, uNight;
varying float vA;
void main() {
  float t = uTime * aBird.y + aBird.x * 6.283, s = sin( t ), c = cos( t ), w = aRound.w * ( 0.82 + 0.18 * sin( t * 0.7 + aBird.x * 9.0 ) );
  vec3 mid = aRound.xyz + vec3( s * w, aBird.z + sin( t * 1.3 + aBird.x * 5.0 ) * 0.9, c * w ), p = position * aBird.w;
  // Mostly they sail; now and then they remember to beat their wings.
  float beat = sin( uTime * 9.0 + aBird.x * 40.0 ) * smoothstep( 0.15, 0.75, sin( uTime * 0.8 + aBird.x * 21.0 ) );
  p.y += abs( position.x ) * aBird.w * ( 0.18 + 0.75 * beat );
  // Nose along the circle, leaning into it.
  vec3 f = vec3( c, 0.0, -s ), r = vec3( -s, 0.0, -c ); p.y += position.x * 0.22 * aBird.w;
  vec4 mv = viewMatrix * vec4( mid + r * p.x + vec3( 0.0, p.y, 0.0 ) + f * p.z, 1.0 );
  gl_Position = projectionMatrix * mv; float d = -mv.z;
  vA = ( 1.0 - 0.6 * uNight ) * ( 1.0 - smoothstep( 330.0, 470.0, d ) );
}`,rh=`
varying float vA;
void main() { if ( vA < 0.02 ) discard; gl_FragColor = vec4( 0.055, 0.05, 0.055, vA * 0.92 );
#include <colorspace_fragment>
}`,ih={shrine:1.45,idol:2.2,riddle:1.2,dicer:1.6},ah={smoke:[0,1.15,24,16],thin_smoke:[1,.75,17,12],dark_smoke:[2,1.3,30,18],steam:[3,.8,8,10]};function oh(e){let t=new D;t.name=`finds`;let r={uTime:V.uTime,uNight:U.uNight},i=(e,n,i,a,o)=>{let s=new Float32Array(e*3),c=new Float32Array(e*4),l=new O,u=new k(s,3),d=new k(c,4);l.setAttribute(`position`,u),l.setAttribute(`aSign`,d),l.setDrawRange(0,0);let f=new L({vertexShader:n,fragmentShader:i,transparent:!0,depthWrite:!1,blending:a,uniforms:r,blendSrc:201,blendDst:205}),p=new dn(l,f);p.frustumCulled=!1,p.renderOrder=o,p.matrixAutoUpdate=!1,t.add(p);let m=0;return{begin(){m=0},add(t,n,r,i){m>=e||(s.set([t,n,r],m*3),c.set(i,m*4),m++)},end(){l.setDrawRange(0,m),u.needsUpdate=d.needsUpdate=!0,p.visible=m>0},dispose(){l.dispose(),f.dispose()}}},a=i(fm,gm,_m,5,11),o=i(pm,eh,th,1,9),s=new he,c=new A(new Float32Array(680),4),l=new A(new Float32Array(680),4);s.setAttribute(`position`,new ce([0,0,.22,0,0,-.12,.28,0,.1,.24,0,-.1,.62,0,-.14,-.28,0,.1,-.24,0,-.1,-.62,0,-.14,.07,0,-.34,-.07,0,-.34],3)),s.setIndex([0,2,1,1,2,3,2,4,3,0,1,5,1,6,5,5,6,7,1,8,9]),s.setAttribute(`aRound`,c),s.setAttribute(`aBird`,l),s.instanceCount=0;let u=new L({vertexShader:nh,fragmentShader:rh,transparent:!0,depthWrite:!1,side:2,uniforms:r}),d=new P(s,u);d.frustumCulled=!1,d.matrixAutoUpdate=!1,d.renderOrder=8,t.add(d);let p=new Float32Array(hm*18),m=new O,g=new k(p,3),_=[];for(let e=0;e<hm;e++){let t=e*6;_.push(t,t+1,t+2,t,t+2,t+3,t,t+3,t+4,t,t+4,t+5)}m.setAttribute(`position`,g),m.setIndex(_),m.setDrawRange(0,0);let v=new E({color:`#1d1611`,transparent:!0,opacity:.46,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-3,polygonOffsetUnits:-3}),b=new P(m,v);b.frustumCulled=!1,b.matrixAutoUpdate=!1,b.renderOrder=2,t.add(b);let x=new H(1e9,0,0),S=-1,C=(t,n)=>{let r=h(f(`${t.id} tracks`)),i=r()*6.283,a=[];for(let n=0;n<4;n++){let o=[],s=t.x,c=t.z,l=i+n*1.571;for(let n=0;n<74&&(l+=Math.sin(n*.23+i*3)*.05+(r()-.5)*.06,s+=Math.sin(l)*.92,c+=Math.cos(l)*.92,!(T(s,c)||Math.abs(e(s,c)-e(t.x,t.z))>14));n++)n>2&&o.push({x:s,z:c,a:l+Math.PI});if(o.length>a.length&&(a=o),a.length>66)break}let o=n;return a.forEach((t,n)=>{if(o>=hm||n%19==7)return;let r=Math.cos(t.a),i=Math.sin(t.a),a=n%2?.17:-.17;[[0,.19],[.075,.1],[.07,-.14],[0,-.19],[-.07,-.14],[-.075,.1]].forEach(([n,s],c)=>{let l=n*1.15+a,u=s*1.15,d=t.x+l*r+u*i,f=t.z-l*i+u*r;p.set([d,e(d,f)+.045,f],(o*6+c)*3)}),o++}),o};return{object:t,look(t){if(S===um.version&&(t.x-x.x)**2+(t.z-x.z)**2<576)return;S=um.version,x.copy(t),a.begin(),o.begin();let r=0,i=0,u=n(t.x,t.z,dm).sort((e,n)=>(e.x-t.x)**2+(e.z-t.z)**2-(n.x-t.x)**2-(n.z-t.z)**2);for(let n of u){let{sign:s,again:u}=y[n.kind],d=um.state(n.id)??0,p=s===`smoke`||s===`light`&&n.kind===`shrine`||s===`steam`||s===`bees`||n.kind===`fishing`;if(d>=2&&!p&&(!u||um.quiet(n.id)))continue;let m=Math.hypot(n.x-t.x,n.z-t.z),g=Math.max(e(n.x,n.z),T(n.x,n.z)?.level??-1e9),_=h(f(n.id)),v=ah[s];if(v){let[e,t,r,i]=v;for(let a=0;a<i;a++)o.add(n.x,g+.7,n.z,[e,(a+_()*.5)/i,t*(.8+_()*.4),r*(.85+_()*.3)])}if(s===`light`)a.add(n.x,g+(ih[n.kind]??1.8),n.z,[0,_(),1.7,1]);else if(s===`glint`&&m<230)for(let e=0;e<2;e++)a.add(n.x+(_()-.5)*.7,g+.9+_()*.9,n.z+(_()-.5)*.7,[1,_(),1.5,.8+_()*.4]);else if(s===`motes`&&m<180)for(let e=0;e<12;e++)a.add(n.x+(_()-.5)*1.6,g+.15,n.z+(_()-.5)*1.6,[2,_(),.1+_()*.07,.8+_()*.7]);else if(s===`bees`&&m<150)for(let e=0;e<16;e++)a.add(n.x,g+1.7,n.z+.4,[3,_(),.075,.9+_()*.7]);else if(s===`birds`&&r+5<mm)for(let e=0,t=n.kind===`fishing`?4:5;e<t;e++,r++)c.setXYZW(r,n.x,g,n.z,6+_()*7),l.setXYZW(r,_(),(.34+_()*.2)*(e%4==3?-1:1),(n.kind===`fishing`?7:13)+_()*8,2.3+_()*1.1);else s===`tracks`&&m<190&&i+74<hm&&(i=C(n,i))}a.end(),o.end(),s.instanceCount=r,d.visible=r>0,c.needsUpdate=l.needsUpdate=!0,m.setDrawRange(0,i*12),b.visible=i>0,g.needsUpdate=!0},dispose(){t.removeFromParent(),a.dispose(),o.dispose(),s.dispose(),u.dispose(),m.dispose(),v.dispose()}}}var Z=128;function sh(){let e=new Float32Array(16384),t=new Uint8Array(65536),n=new Float32Array(1024).map((e,t)=>Math.sin(t/1024*Math.PI*2)),r=7,i=()=>(r=r*16807%0x7fffffff)/0x7fffffff;for(let t=0;t<26;t++){let r=1+Math.floor(t/2.4),a=i()*Math.PI*2,o=Math.round(Math.cos(a)*r*1.3),s=Math.round(Math.sin(a)*r),c=Math.floor(i()*1024),l=1/Math.max(1,Math.hypot(o,s))**1.15;if(o||s)for(let t=0;t<Z;t++)for(let r=0;r<Z;r++)e[t*Z+r]+=n[Math.round((o*r+s*t)/Z*1024)+c&1023]*l}let a=0;for(let t of e)a=Math.max(a,Math.abs(t));for(let t=0;t<e.length;t++)e[t]=(e[t]/a*.5+.5)**1.35;let o=(t,n)=>e[(n&127)*Z+(t&127)],s=e=>128+Math.max(-127,Math.min(127,e*460));for(let e=0;e<Z;e++)for(let n=0;n<Z;n++){let r=(e*Z+n)*4;t[r]=s(o(n+1,e)-o(n-1,e)),t[r+1]=s(o(n,e+1)-o(n,e-1)),t[r+2]=o(n,e)*255,t[r+3]=255}let c=new M(t,Z,Z,en,gn);return c.wrapS=c.wrapT=lt,c.minFilter=tt,c.magFilter=rt,c.generateMipmaps=!0,c.anisotropy=4,c.needsUpdate=!0,c}var ch=null,lh=`
attribute vec2 aH;
attribute vec2 aLevel;
attribute vec4 aFlow;
const vec3 aFx = vec3( 0.0 );
varying vec3 vWater;
varying vec3 vRun; // which way it runs in m/s, how white
varying float vDeep;
flat varying float vKind;
${so}
uniform float uSwell;
`,uh=`
{
  float cell = abs( position.y );
  vec3 w = vec3( modelMatrix[3][0] + position.x, aLevel.x, modelMatrix[3][2] + position.z );
  float k = slide( w, cell );
  w.y = mix( aLevel.x, aLevel.y, k );
  vDeep = w.y - mix( aH.x, aH.y, k );
  vRun = vec3( aFlow.xy * ( 8.0 / 127.0 ), max( 0.0, aFlow.w - 1.0 ) / 126.0 );
  vKind = floor( aFlow.z / 20.0 + 0.5 );
  // The open sea breathes. Not where it touches land, or the shore would swim.
  if ( vKind < 0.5 ) w.y += uSwell * smoothstep( 1.0, 9.0, vDeep ) * ( 1.0 - smoothstep( 120.0, 420.0, distance( w, uEye ) ) ) * ( sin( uTime * 0.62 + w.x * 0.071 + w.z * 0.031 ) * 0.6 + sin( uTime * 0.83 - w.x * 0.043 + w.z * 0.096 ) * 0.4 );
  transformed = vec3( position.x, w.y, position.z );
  vWater = w;
}
`,dh=`
varying vec3 vWater;
varying vec3 vRun;
varying float vDeep;
flat varying float vKind;
uniform float uTime;
uniform sampler2D uRipples;
uniform vec3 uSunDir, uSunCol, uSkyLow, uSkyHigh;
uniform float uHeat, uNight;
vec3 waterShine = vec3( 0.0 );
float waterFlat = 0.0;
vec3 waveAt( vec2 p ) { vec4 t = texture2D( uRipples, p ); return vec3( ( t.rg - 0.50196 ) * 2.0, t.b ); }
float wHash( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float wNoise( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( wHash( i ), wHash( i + vec2( 1, 0 ) ), f.x ), mix( wHash( i + vec2( 0, 1 ) ), wHash( i + vec2( 1, 1 ) ), f.x ), f.y ); }
/** Waves that drift with the water: two copies, half a beat apart, fading into each other before either has been dragged out of shape. */
vec3 carried( vec2 p, vec2 v, float scale ) {
  float beat = 2.6, a = fract( uTime / beat ), b = fract( uTime / beat + 0.5 ), k = abs( a * 2.0 - 1.0 );
  return mix( waveAt( ( p - v * a * beat ) * scale ), waveAt( ( p - v * b * beat ) * scale + 0.37 ), k );
}
`,fh=`#define RIBBON
uniform vec3 uEye;
uniform float uReach;
`,ph=`
#include <color_fragment>
#ifdef RIBBON
if ( distance( vWater, uEye ) < uReach * ${4 .toFixed(1)} * 0.985 ) discard;
#endif
{
  vec2 p = vWater.xz;
  float dist = length( vViewPosition ), speed = length( vRun.xy );
  vec3 eye = normalize( ( vec4( vViewPosition, 0.0 ) * viewMatrix ).xyz ); // from the water to the eye, in the world
  // How steep the sheet itself hangs.
  vec3 hang = normalize( cross( dFdx( vWater ), dFdy( vWater ) ) ); hang *= hang.y < 0.0 ? - 1.0 : 1.0;
  float fall = smoothstep( 0.90, 0.62, hang.y );
  bool sea = vKind < 0.5, lava = vKind > 3.5, swamp = vKind > 2.5 && ! lava;
  float close = 1.0 - smoothstep( 40.0, 260.0, dist ), mid_ = 1.0 - smoothstep( 300.0, 2200.0, dist );

  if ( lava ) {
    // Plates of crust carried along on what is still liquid; it opens where it runs fast and along the banks.
    vec3 c = carried( p, vRun.xy * 0.5, 0.055 );
    vec2 q = p - vRun.xy * uTime * 0.12;
    Surf a = groundFlat( GR_CRUST, q * 0.62 + c.xy * 0.35 ), b = groundFlat( GR_CRUST, q * 0.17 + 9.0 );
    float skin = smoothstep( 0.10, 0.42, a.h * 0.62 + b.h * 0.5 - 0.10 - c.z * 0.22 + 0.10 * ( 1.0 - speed ) );
    skin *= smoothstep( 0.05, 0.9, vDeep ) * ( 1.0 - fall );
    float pulse = 0.82 + 0.18 * sin( uTime * 0.9 + p.x * 0.05 + p.y * 0.04 );
    vec3 hot = mix( vec3( 0.80, 0.085, 0.010 ), vec3( 1.0, 0.50, 0.10 ), clamp( ( 1.0 - skin ) * 0.9 + ( c.z - 0.5 ) * 0.7, 0.0, 1.0 ) );
    vec3 crust = mix( vec3( 0.028, 0.020, 0.020 ), vec3( 0.085, 0.060, 0.056 ), a.h );
    diffuseColor = vec4( crust, 1.0 );
    waterShine = hot * pulse * uHeat * ( 1.0 - skin * 0.94 ) + vec3( 0.25, 0.03, 0.004 ) * skin * 0.35;
    waterFlat = 1.0 - skin;
  } else {
    // ── The surface: long waves and short ones, sliding over one another; in a river they travel with it. ──
    vec3 w1, w2;
    if ( speed > 0.15 ) { w1 = carried( p, vRun.xy, 0.075 ); w2 = carried( p + 3.7, vRun.xy * 1.15, 0.21 ); }
    else { w1 = waveAt( p * ( sea ? 0.021 : 0.045 ) + vec2( uTime * 0.0115, uTime * 0.0074 ) ); w2 = waveAt( p * 0.13 + vec2( - uTime * 0.021, uTime * 0.016 ) ); }
    vec3 w0 = waveAt( p * 0.0034 + vec2( uTime * 0.0021, - uTime * 0.0013 ) );
    float gust = smoothstep( 0.25, 0.8, w0.z ), rough = sea ? 0.115 : swamp ? 0.018 : 0.045 + 0.05 * min( speed, 3.0 );
    vec2 lean = w1.xy * 1.0 + w2.xy * 0.75 * close + w0.xy * ( sea ? 0.8 : 0.2 );
    lean *= rough * mix( 0.55, 1.25, gust ) * mix( 0.55, 1.0, mid_ );
    vec3 nor = normalize( hang + vec3( - lean.x, 0.0, - lean.y ) );

    // ── Its body: clear at the edge, and then the colour of its own depth. ──
    float south = smoothstep( 1500.0, 4200.0, p.y ), cold = smoothstep( -1800.0, -3800.0, p.y );
    vec3 shoal = mix( vec3( 0.070, 0.150, 0.135 ), vec3( 0.085, 0.265, 0.235 ), south ), abyss = mix( vec3( 0.012, 0.044, 0.066 ), vec3( 0.010, 0.070, 0.098 ), south );
    shoal = mix( shoal, vec3( 0.095, 0.150, 0.160 ), cold ); abyss = mix( abyss, vec3( 0.022, 0.048, 0.066 ), cold );
    if ( ! sea ) { shoal = mix( shoal, vec3( 0.075, 0.105, 0.080 ), 0.7 ); abyss = mix( abyss, vec3( 0.020, 0.042, 0.042 ), 0.7 ); }
    if ( swamp ) { shoal = vec3( 0.062, 0.066, 0.030 ); abyss = vec3( 0.026, 0.030, 0.016 ); }
    float d = max( 0.0, vDeep ), murk = 1.0 - exp( - d * ( sea ? 0.24 : swamp ? 2.2 : 0.75 ) );
    vec3 body = mix( shoal, abyss, murk ) * ( 0.86 + 0.28 * w1.z );

    // ── What it mirrors: sky, sun, and the dark of the land where one looks along it. ──
    float face = max( dot( nor, eye ), 0.0 ), graze = 0.02 + 0.98 * pow( 1.0 - face, 5.0 );
    graze *= swamp ? 0.55 : 0.82;
    vec3 back = reflect( - eye, nor ); back.y = abs( back.y );
    vec3 sky = mix( uSkyLow, uSkyHigh, smoothstep( 0.0, 0.62, back.y ) );
    float glint = pow( max( dot( back, uSunDir ), 0.0 ), mix( 60.0, 420.0, close ) );
    // Sparks where a small wave happens to stand right.
    float spark = smoothstep( 0.80, 0.98, w2.z * 0.6 + w1.z * 0.55 ) * pow( max( dot( back, uSunDir ), 0.0 ), 14.0 );

    // ── Foam: a lip at the shore that breathes, lines of surf further out, and white water. ──
    float foam = 0.0, rag = wNoise( p * 1.7 + uTime * 0.12 ) * 0.6 + wNoise( p * 4.3 - uTime * 0.2 ) * 0.4;
    float slope = max( length( vec2( dFdx( vDeep ), dFdy( vDeep ) ) ) / max( length( vec4( dFdx( p ), dFdy( p ) ) ) * 0.7071, 1e-3 ), 0.02 );
    float lip = d / slope; // metres from the shore, about
    if ( sea ) {
      float set_ = 0.5 + 0.5 * sin( uTime * 0.23 + p.x * 0.011 + p.y * 0.013 ), beat = uTime * 0.12 + wNoise( p * 0.021 ) * 4.0;
      for ( int i = 0; i < 3; i ++ ) {
        float t = fract( beat + float( i ) / 3.0 ), at = mix( 26.0, 0.0, t * ( 2.0 - t ) ), wide = mix( 0.7, 3.2, t );
        foam = max( foam, ( 1.0 - smoothstep( 0.0, wide, abs( lip - at ) ) ) * smoothstep( 0.0, 0.25, t ) * ( 0.35 + 0.65 * set_ ) * smoothstep( 0.95 - t * 0.7, 1.0 - t * 0.25, rag + t * 0.45 ) );
      }
      foam = max( foam, ( 1.0 - smoothstep( 0.6, 2.6 + set_ * 2.0, lip ) ) * smoothstep( 0.18, 0.5, rag ) );
      // Out at sea a few crests break.
      foam = max( foam, smoothstep( 0.86, 0.97, w1.z ) * smoothstep( 0.55, 0.9, w0.z ) * smoothstep( 0.35, 0.65, rag ) * 0.75 * mid_ );
    } else if ( ! swamp ) foam = ( 1.0 - smoothstep( 0.05, 0.55 + speed * 0.12, lip ) ) * smoothstep( 0.35, 0.6, rag ) * 0.7;
    float white = max( vRun.z, smoothstep( 2.2, 5.0, speed ) * 0.75 );
    if ( white > 0.01 ) {
      vec3 f1 = carried( p, vRun.xy * 1.3, 0.16 ), f2 = carried( p + 5.1, vRun.xy * 1.6, 0.47 );
      foam = max( foam, smoothstep( 0.98 - white * 0.62, 1.12 - white * 0.5, f1.z * 0.55 + f2.z * 0.5 + rag * 0.12 ) );
    }
    if ( fall > 0.0 ) {
      // Streaks that fall faster than the eye can follow, and a veil between them.
      // Along whichever axis of the land the sheet is wide: measured across the stream itself, its slightest bend would tear them.
      float turn = smoothstep( 0.35, 0.65, abs( hang.x ) / max( abs( hang.x ) + abs( hang.z ), 1e-3 ) );
      float t1 = vWater.y * 0.16 + uTime * 2.1, t2 = vWater.y * 0.42 + uTime * 3.4;
      float s1 = mix( wNoise( vec2( p.x * 1.9, t1 ) ), wNoise( vec2( p.y * 1.9, t1 ) ), turn ), s2 = mix( wNoise( vec2( p.x * 5.3, t2 ) ), wNoise( vec2( p.y * 5.3, t2 ) ), turn );
      foam = mix( foam, 0.42 + 0.58 * smoothstep( 0.25, 0.75, s1 * 0.6 + s2 * 0.45 ), fall );
    }
    if ( swamp ) {
      // Duckweed, pushed together by nothing in particular.
      float weed = smoothstep( 0.54, 0.62, wNoise( p * 0.11 ) * 0.6 + wNoise( p * 0.47 + 7.0 ) * 0.3 + rag * 0.12 );
      body = mix( body, vec3( 0.105, 0.135, 0.040 ) * ( 0.7 + 0.6 * rag ), weed * 0.85 ); graze *= 1.0 - weed * 0.8; glint *= 1.0 - weed; murk = max( murk, weed );
    }
    foam = clamp( foam, 0.0, 1.0 );

    diffuseColor.rgb = mix( body, vec3( 0.62, 0.66, 0.66 ), foam );
    float mirror = graze * ( 1.0 - foam * 0.85 ) * ( 1.0 - fall * 0.7 );
    waterShine = sky * mirror + uSunCol * ( glint * ( sea ? 1.1 : 0.7 ) + spark * 0.35 * close ) * ( 1.0 - foam ) * ( 1.0 - fall );
    waterFlat = mirror;
    float edge = smoothstep( 0.0, 0.12, d );
    diffuseColor.a = max( max( mix( 0.30, 1.0, smoothstep( 0.05, 0.96, murk ) ), mirror ), max( foam, fall * 0.75 ) ) * mix( edge, 1.0, foam * step( 0.02, d ) );
    // From far away nobody sees the bottom, and nothing may shimmer through.
    diffuseColor.a = mix( diffuseColor.a, 1.0, smoothstep( 260.0, 1100.0, dist ) * step( 0.0, vDeep ) );
  }
}
`,mh={uSwell:{value:.32}};function hh(e=!1){let t=pn({key:e?`continent-river`:`continent-water`,surfaced:!1,pall:!1,patch:t=>{Object.assign(t.uniforms,W,co,U,mh,{uRipples:{value:ch??=sh()}}),t.vertexShader=t.vertexShader.replace(`attribute vec3 aFx;`,lh).replace(/#include <beginnormal_vertex>[^\n]*\n[^\n]*/,`vec3 transformed;
${uh}
vec3 objectNormal = vec3( 0.0, 1.0, 0.0 );`).replace(`#include <defaultnormal_vertex>`,`vec3 transformedNormal = ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz;`).replace(`#include <begin_vertex>`,``),t.fragmentShader=`#undef DOUBLE_SIDED
${t.fragmentShader}`.replace(`void main() {`,`${e?fh:``}${oo}
${dh}
void main() {`).replace(`#include <color_fragment>`,ph).replace(`#include <opaque_fragment>`,`outgoingLight = outgoingLight * ( 1.0 - waterFlat ) + waterShine;
#include <opaque_fragment>`)}});return t.vertexColors=!1,t.transparent=!0,t.depthWrite=!0,t.side=2,t.forceSinglePass=!0,t}var gh=[-1.06,-.55,0,.55,1.06],_h=700,eg=2048;function tg(e){let t=new D,n=hh(!0),r=[],i=gh.length,a=new Map,o=new H;t.name=`rivers`;for(let t of e)for(let e=0;e+1<t.points.length;){let n=e+1,r=0;for(;n<t.points.length-1&&r<_h;)r+=Math.hypot(t.points[n].x-t.points[n-1].x,t.points[n].z-t.points[n-1].z),n++;let s=n-e+1,c=t.points[e+n>>1],l=Math.floor(c.x/eg)*64+Math.floor(c.z/eg),u=a.get(l);u||a.set(l,u={pos:[],level:[],height:[],flow:[],idx:[],box:new me});let{pos:d,level:f,height:p,flow:m,idx:h,box:g}=u,_=d.length/3;for(let n=0;n<s;n++){let r=t.points[e+n],a=t.points[Math.max(0,e+n-1)],s=t.points[Math.min(t.points.length-1,e+n+1)],c=Math.hypot(s.x-a.x,s.z-a.z)||1,l=(s.x-a.x)/c,u=(s.z-a.z)/c,v=Math.max(0,(a.level-s.level)/c),y=t.kind===`lava`?.35:.5+4.5*Math.sqrt(Math.min(.6,v)),b=.4+Math.min(3.6,.13*r.half),x=Math.min(1,Math.max(0,(v-.05)/.25));gh.forEach((e,a)=>{let s=_+n*i+a,c=r.x-u*e*r.half,v=r.z+l*e*r.half,S=r.level-b*Math.max(.04,1-e*e);d.push(c,.01,v),f.push(r.level,r.level),p.push(S,S),m.push(l*y*127/8,u*y*127/8,t.kind===`lava`?80:40,1+x*126),g.expandByPoint(o.set(c,r.level,v)),n>0&&a>0&&h.push(s-i-1,s-1,s,s-i-1,s,s-i)})}e=n}for(let{pos:e,level:i,height:o,flow:s,idx:c,box:l}of a.values()){let a=new O;a.setAttribute(`position`,new k(new Float32Array(e),3)),a.setAttribute(`aLevel`,new k(new Float32Array(i),2)),a.setAttribute(`aH`,new k(new Float32Array(o),2)),a.setAttribute(`aFlow`,new k(new Int8Array(s),4)),a.setIndex(c),a.boundingSphere=l.getBoundingSphere(new dt),r.push(a);let u=new P(a,n);u.name=`water`,u.renderOrder=-1,u.matrixAutoUpdate=!1,t.add(u)}return{object:t,dispose(){t.removeFromParent();for(let e of r)e.dispose();n.dispose()}}}var ng=(e,t)=>hi(e)*t,rg=1024;function ig(e){let t=new Float32Array(ua),n=new Float32Array(ua),r=new Uint8Array(ua),i=new Uint32Array(ua),a=new Float32Array(ua),o=new Int32Array(rg),s=new Int32Array(rg),c=new Float32Array(rg),l=0,u=0,d=0,f=0,p=0,m=0,h=0,g=(e,t,n)=>{let r=(8-t)*1e5+n;if(u===rg)return;let i=u++;for(;i>0&&c[i-1]>r;)c[i]=c[i-1],s[i]=s[i-1],i--;c[i]=r,s[i]=e},_=(e,t,n,r,i)=>{let a=di(e),o=pa+t*a,s=pa+n*a,c=Math.max(o-f,0,f-o-a),l=Math.max(r-p,0,p-i),u=Math.max(s-m,0,m-s-a);return Math.sqrt(c*c+l*l+u*u)},v=(e,s,c,u)=>{if(e>0&&a[u]<ng(e-1,h)){let o=!0,l=t[u],f=n[u];for(let u=0;u<4;u++){let p=s*2+(u&1),m=c*2+(u>>1),h=pi(e-1,p,m);i[h]=d,a[h]=r[h]?_(e-1,p,m,t[h],n[h]):_(e-1,p,m,l,f),r[h]||(o=!1,g(h,e-1,a[h]))}if(o){for(let t=0;t<4;t++){let n=s*2+(t&1),r=c*2+(t>>1);v(e-1,n,r,pi(e-1,n,r))}return}}l<rg&&(o[l++]=u)};return{drawn:o,wanted:s,touched:i,get count(){return l},get wantedCount(){return u},get run(){return d},built(e,i,a){r[e]=1,t[e]=i,n[e]=a},gone(e){r[e]=0},isBuilt:e=>r[e]===1,distance:e=>a[e],update(o,s,c){f=o,p=s,m=c,l=u=0,d++,h=Math.max(64,e());let y=fa(7);for(let e=0;e<y;e++)for(let o=0;o<y;o++){let s=pi(7,o,e);i[s]=d,a[s]=_(7,o,e,t[s],n[s]),r[s]?v(7,o,e,s):g(s,7,0)}}}}var ag=176,og=3,sg=[[`aH`,`h`,2],[`aN`,`n`,4],[`aTone`,`tone`,4],[`aRock`,`rock`,4],[`aShareA`,`a`,4],[`aShareB`,`b`,4],[`aCrown`,`crown`,4],[`aMore`,`more`,4]];function cg(e){let t=new D,n=io(),r=hh(),i=ig(()=>W.uReach.value);t.name=`land`;let a=new k(da(),1),o=Array.from({length:8},(e,t)=>new k(fi(t),3)),s=[],c=[],l=new Int16Array(ua).fill(-1),u=new H(1e9,0,0),d=new H,f=Array.from({length:og},_a),p=new Set,m={slots:0,ponds:0,built:0},h=!1,g=!1,_=()=>{let e=function(){let{h:e,n:t,tone:n,rock:r,a:i,b:a,crown:o,more:s}=_a();return{h:e,n:t,tone:n,rock:r,a:i,b:a,crown:o,more:s}}(),r=new O;r.setIndex(a);for(let[t,n,i]of sg){let a=new k(e[n],i,n!==`h`);a.setUsage(N),r.setAttribute(t,a)}r.boundingSphere=new dt;let i=new P(r,n);i.name=`terrain`,i.receiveShadow=!0,i.matrixAutoUpdate=!1,i.visible=!1,t.add(i);let o={id:-1,arrays:e,sunk:!1,land:i,geo:r,pond:null};return s.push(o),m.slots=s.length,o},v=e=>{let n=c.find(e=>e.free);if(!n){let e=new O,i=e=>e.setUsage(N),a=i(new k(new Float32Array(ea*2),2)),o=i(new k(new Int8Array(ea*4),4,!1)),s=i(new k(new Uint16Array(f[0]?.pools.length??24576),1));e.setAttribute(`aLevel`,a),e.setAttribute(`aFlow`,o),e.setIndex(s),e.boundingSphere=new dt;let l=new P(e,r);l.name=`water`,l.renderOrder=-1,l.receiveShadow=!0,l.matrixAutoUpdate=!1,l.visible=!1,t.add(l),n={geo:e,mesh:l,level:a,flow:o,index:s,free:!0},c.push(n),m.ponds=c.length}return n.free=!1,e.pond=n,n},y=e=>{e.id<0||(w.onChunk?.(e.id,!1),i.gone(e.id),l[e.id]=-1,e.id=-1,e.land.visible=!1,e.pond&&=(e.pond.mesh.visible=!1,e.pond.free=!0,null))},b=()=>{for(let e of s)if(e.id<0)return e;if(s.length<ag)return _();let e=null,t=i.run;for(let n of s){if(n.id<0)continue;let r=i.touched[n.id];r<t&&mi(n.id)<7&&(t=r,e=n)}return e&&y(e),e},x=(e,t,n)=>{let r=mi(t),a=di(r),c=pa+gi(t,r)*a,u=pa+aa(t,r)*a;e.id=t,l[t]=s.indexOf(e),e.sunk=n.sunk,e.geo.setAttribute(`position`,o[r]);for(let[t,r]of sg){let i=e.geo.getAttribute(t),a=e.arrays[r],o=n;e.arrays[r]=i.array=o[r],o[r]=a,i.needsUpdate=!0}let d=a*.05,f=Math.hypot(a,a,n.hi-n.lo+d)/2;if(e.geo.boundingSphere.center.set(a/2,(n.lo+n.hi-d)/2,a/2),e.geo.boundingSphere.radius=f,lg(e.land,c,u),n.wet){let t=v(e);t.level.array.set(n.level),t.flow.array.set(n.flow),t.index.array.set(n.pools.subarray(0,n.wet)),t.level.needsUpdate=t.flow.needsUpdate=t.index.needsUpdate=!0,t.geo.setAttribute(`position`,o[r]),t.geo.setAttribute(`aH`,e.geo.getAttribute(`aH`)),t.geo.setDrawRange(0,n.wet),t.geo.boundingSphere.copy(e.geo.boundingSphere),lg(t.mesh,c,u)}i.built(t,n.lo,n.hi),m.built++,w.onChunk?.(t,!0)},S=()=>{for(let e of s)e.land.visible=!1,e.pond&&(e.pond.mesh.visible=!1);for(let e=0;e<i.count;e++){let t=s[l[i.drawn[e]]];t.land.visible=!t.sunk,t.pond&&(t.pond.mesh.visible=!0)}},C=()=>{i.update(d.x,d.y,d.z),W.uEye.value.copy(d),u.copy(d),S(),h=!1},w={object:t,selection:i,onChunk:null,stats:m,wants(e){for(let t=0;t<i.wantedCount;t++)if(i.distance(i.wanted[t])<e)return!0;return!1},water:r,get ready(){return i.run?1-i.wantedCount/Math.max(1,i.wantedCount+i.count):0},arrays(e){let t=l[e];return t<0?null:s[t].arrays},look(e){d.copy(e),(h||d.distanceToSquared(u)>25)&&C()},order(){h&&C();for(let t=0;t<i.wantedCount&&p.size<og;t++){let n=i.wanted[t];l[n]>=0||p.has(n)||(p.add(n),e.ask({k:`chunk`,id:n,out:f.pop()},e=>{if(p.delete(n),g)return;let t=l[n]<0?b():null;t&&(x(t,n,e),h=!0),f.push(e)}))}return p.size>0||i.wantedCount>0||h},dispose(){g=!0,t.removeFromParent();for(let e of s)e.geo.dispose();for(let e of c)e.geo.dispose();n.dispose(),r.dispose(),s.length=c.length=0}};return w}function lg(e,t,n){e.position.set(t,0,n),e.updateMatrix(),e.matrixWorldNeedsUpdate=!0}var ug=[`rabbit`,`sparrow`,`crow`,`deer`],dg=[`squirrel`,`jay`,`deer`,`rabbit`],fg=[`frog`,`crow`,`jay`],pg=[`gull`],mg=[`rabbit`,`crow`,`deer`],hg=[`sparrow`,`rabbit`,`crow`,`deer`],gg=[`crow`],_g=[`pigeon`,`hen`,`sparrow`],e_=[],t_={meadow:ug,downs:ug,broadleaf:dg,oldgrowth:dg,marsh:fg,mangrove:fg,beach:pg,seacliff:pg,heath:ug,alpine:mg,conifer:dg,taiga:mg,tundra:mg,glacier:e_,scree:gg,snowpeak:e_,steppe:hg,scrub:hg,savanna:hg,dunes:gg,mesa:gg,saltflat:pg,oasis:[`frog`,`sparrow`,`jay`],jungle:[`jay`,`frog`,`squirrel`],gloam:gg,blight:gg,ashland:e_,lavafield:e_,stormrock:e_,badlands:gg,rift:e_},n_=`
if ( aFx.z > 1.5 ) {
  float ph = uTime * 15.0 + batchingMatrix[3].x * 1.3 + batchingMatrix[3].z * 2.1;
  transformed.y += abs( position.x ) * sin( ph ) * ( aFx.z - 1.0 );
  transformed.x *= 1.0 - 0.22 * abs( sin( ph ) );
} else if ( aFx.z < 0.0 ) {
  bool other = aFx.z < -9.9;
  float hip = -aFx.z - ( other ? 10.0 : 0.0 );
  transformed.z += max( 0.0, hip - position.y ) * sin( uTime * 13.0 + ( other ? 3.1416 : 0.0 ) ) * 0.75;
}
`,r_=.7,i_=.5;function a_(e,t,n){let r=[...new Set(Object.values(lr).flatMap(e=>[e.still,e.low,e.moving]))],a=r.map(e=>tr(mr[e]())),o={},s=pn({key:`smalls`,patch:e=>{e.vertexShader=e.vertexShader.replace(`#include <project_vertex>`,`${n_}
#include <project_vertex>`)}}),c=new fo(42,a.reduce((e,t)=>e+t.getAttribute(`position`).count,0),a.reduce((e,t)=>e+t.index.count,0),s);c.customDepthMaterial=new ct,c.name=`smalls`,c.castShadow=c.receiveShadow=!0,a.forEach((e,t)=>{o[r[t]]=c.addGeometry(e),e.dispose()});let l=null,u=(e,t)=>(l??=i.flatMap(e=>[...v(e.id)?.places.values()??[]].flatMap(e=>e.hub?[{...e.hub.square,r:e.hub.r}]:[]))).some(n=>(n.x-e)**2+(n.z-t)**2<n.r*n.r),d=pr(c,o,{height:e.height,who:(t,n)=>e.water(t,n)===null?u(t,n)?_g:t_[e.biome(t,n)]:e_,clear(r,i,a){return e.road(r,i)<1.5||!n(r,i,a)||e.water(r,i)!==null||Math.hypot(e.height(r+1.5,i)-e.height(r-1.5,i),e.height(r,i+1.5)-e.height(r,i-1.5))>r_*3?!1:t(Math.floor(r/64),Math.floor(i/64)).every(e=>(e.x-r)**2+(e.z-i)**2>(e.r+a+i_)**2)}});return{mesh:c,update:(e,t,n,r)=>{d.update(e,t,n,r)},dispose(){c.dispose(),s.dispose()}}}var o_=8,s_=2.45,c_=2048,l_=10240/c_,u_=512,Q=1.25,$=u_*Q,d_=110;function f_(e,t,n,r,i,a,o,s,c,l){let u=c-s_,d=o_+u,f=s.x-o.x,p=s.z-o.z,m=f*f+p*p||1,h=Math.max(0,Math.floor((Math.min(o.x,s.x)-d-r)/n)),g=Math.min(t-1,Math.ceil((Math.max(o.x,s.x)+d-r)/n)),_=Math.max(0,Math.floor((Math.min(o.z,s.z)-d-i)/n)),v=Math.min(t-1,Math.ceil((Math.max(o.z,s.z)+d-i)/n));for(let s=_;s<=v;s++)for(let c=h;c<=g;c++){let d=r+(c+.5)*n,h=i+(s+.5)*n,g=Math.max(0,Math.min(1,((d-o.x)*f+(h-o.z)*p)/m)),_=d-o.x-f*g,v=h-o.z-p*g,y=255*Math.min(1,Math.max(0,1-(Math.sqrt(_*_+v*v)-u)/o_)),b=(s*t+c)*a;y>e[b]&&(e[b]=y,a>2&&l&&(e[b+2]=Math.max(e[b+2],178)))}}function p_(e,t,n,r,i,a,o,s){for(let c=o;c<=s;c++)for(let o=i;o<=a;o++){let i=n+(o+.5)*Q,a=r+(c+.5)*Q,s=i-t.x,l=a-t.z,u=Math.sqrt(s*s+l*l),d=(c*u_+o)*4,f=((_n(i*.14,a*.14)-.5)*7+(_n(i*.45,a*.45)-.5)*2)*Math.min(1,t.r/10),p=F(2.5,-2.5,u-t.r+f);p*255>e[d+1]&&(e[d+1]=p*255),p>.02&&(e[d+2]=Math.max(e[d+2],255*t.grade))}}function m_(e,t,n,r){let i=Math.max(0,Math.floor((t.x-t.r-n)/Q)),a=Math.min(511,Math.ceil((t.x+t.r-n)/Q)),o=Math.max(0,Math.floor((t.z-t.r-r)/Q)),s=Math.min(511,Math.ceil((t.z+t.r-r)/Q));for(let c=o;c<=s;c++)for(let o=i;o<=a;o++){let i=n+(o+.5)*Q-t.x,a=r+(c+.5)*Q-t.z,s=Math.sqrt(i*i+a*a)/t.r,l=(c*u_+o)*4+3;s<1&&(e[l]=Math.max(e[l],255*(1-s)*(1-s*.4)))}}var h_=9,g_=(e,t,n,r)=>e.x+e.r+t>=n&&e.x-e.r-t<=n+$&&e.z+e.r+t>=r&&e.z-e.r-t<=r+$,__=(e,t,n,r)=>e.filter(e=>g_(e,t,n,r)),e1=(e,t)=>e.length===t.length&&e.every((e,n)=>e===t[n]||e.x===t[n].x&&e.z===t[n].z&&e.r===t[n].r&&e.grade===t[n].grade),t1=600,n1=4e3;function r1(e){let t=new Uint8Array(c_*c_);for(let n of e)for(let e=0;e+1<n.points.length;e++)f_(t,c_,l_,-5120,-5120,1,n.points[e],n.points[e+1],Math.max(3.4,n.half),!1);let n=new M(t,c_,c_,mn,gn);n.minFilter=tt,n.magFilter=rt,n.generateMipmaps=!0,n.anisotropy=4,n.needsUpdate=!0;let r=new Uint8Array(u_*u_*4),i=new Uint8Array(r.length),a=new M(r,u_,u_,en,gn);a.minFilter=a.magFilter=rt,a.needsUpdate=!0,W.uFar.value=n,W.uNear.value=a;let o=W.uNearAt.value;o.set(1e6,1e6,$,1/$);let s=[],c=[],l=1e6,u=1e6,d=null,f=!0,p=0,m=0,h=[],g=[],_={x:1e6,z:1e6},v=()=>{let e=performance.now();f||(p=e),f=!0,m=e};function*y(t,n){let r=Math.round((t-$/2)/Q)*Q,a=Math.round((n-$/2)/Q)*Q,o=r+$,l=a+$;_.x=r,_.z=a,h=__(s,h_,r,a),g=__(c,0,r,a),i.fill(0),yield 0;let u=0;for(let t of e)for(let e=0;e+1<t.points.length;e++){let n=t.points[e],s=t.points[e+1],c=o_+t.half;Math.max(n.x,s.x)+c<r||Math.min(n.x,s.x)-c>o||Math.max(n.z,s.z)+c<a||Math.min(n.z,s.z)-c>l||(f_(i,u_,Q,r,a,4,n,s,t.half,t.paved),++u%6==0&&(yield .4))}for(let e of h){let t=e.r+h_,n=Math.max(0,Math.floor((e.x-t-r)/Q)),o=Math.min(511,Math.ceil((e.x+t-r)/Q)),s=Math.max(0,Math.floor((e.z-t-a)/Q)),c=Math.min(511,Math.ceil((e.z+t-a)/Q));for(let t=s;t<=c;t+=24)p_(i,e,r,a,n,o,t,Math.min(c,t+23)),yield .7}for(let e of g)m_(i,e,r,a);return{x0:r,z0:a}}let b=()=>{d=y(l,u),f=!1};return{update(e,t){if(l=e,u=t,d)return;let n=performance.now();(Math.abs(o.x+$/2-e)>d_||Math.abs(o.y+$/2-t)>d_||f&&(n-m>t1||n-p>n1))&&b()},work(e,t=!1){for(t&&f&&!d&&l<1e5&&b();d;){let n=d.next();if(n.done&&(r.set(i),a.needsUpdate=!0,o.set(n.value.x0,n.value.z0,$,1/$),d=null,this.update(l,u),t&&f&&!d&&b()),performance.now()>e)return!0}return!1},setYards(e){s=e,e1(h,__(e,h_,_.x,_.z))||v()},setLamps(e){c=e,e1(g,__(e,0,_.x,_.z))||v()},dispose(){n.dispose(),a.dispose(),W.uFar.value=W.uNear.value=null}}}var i1=`
uniform float uTime, uGust;
uniform vec3 uAir; // the eye
vec3 wrapped( vec3 p, float box ) { return p + floor( ( uAir - p ) / box + 0.5 ) * box; }
`,a1=`
attribute vec4 aSeed; // where in the box, dice
uniform vec4 uFall; // rain, snow, ash, sand
varying vec4 vCol;
varying vec2 vP;
varying float vLong;
${i1}
void main() {
  float d = aSeed.w, r = fract( d * 91.7 ), box = ${34 .toFixed(1)};
  vec4 to = vec4( uFall.x, uFall.x + uFall.y, uFall.x + uFall.y + uFall.z, uFall.x + uFall.y + uFall.z + uFall.w );
  float rain = step( d, to.x ), snow = step( to.x, d ) * step( d, to.y ), ash = step( to.y, d ) * step( d, to.z ), sand = step( to.z, d ) * step( d, to.w ), on = rain + snow + ash + sand;
  vec3 v = rain * vec3( 5.0 * uGust, -24.0 - 5.0 * r, 1.5 * uGust ) + snow * vec3( 2.6 * uGust, -1.5 - r, 0.9 * uGust ) + ash * vec3( 1.1 * uGust, -0.7 - 0.5 * r, 0.4 * uGust ) + sand * vec3( 15.0 * uGust * ( 0.7 + 0.6 * r ), 0.25, 5.0 * uGust );
  vec3 p = aSeed.xyz * box + v * uTime;
  p += ( snow + ash ) * vec3( sin( uTime * 0.9 + d * 40.0 ), 0.0, cos( uTime * 0.7 + d * 70.0 ) ) * 0.7;
  // Sand keeps low.
  p = wrapped( p, box ); p.y = mix( p.y, uAir.y - 2.6 + fract( aSeed.y + 0.5 ) * 3.4, sand );
  vec4 mv = viewMatrix * vec4( p, 1.0 );
  vec3 along = normalize( ( viewMatrix * vec4( v, 0.0 ) ).xyz );
  float streak = rain * 0.55 + sand * 0.9, wide = rain * 0.006 + snow * ( 0.022 + 0.022 * r ) + ash * ( 0.020 + 0.03 * r ) + sand * 0.012, near = -mv.z;
  vec2 dir = normalize( along.xy + 1e-4 ), side = vec2( - dir.y, dir.x );
  // Never thinner than a pixel, or it would flicker instead of falling.
  float w = max( wide, near * 0.0011 );
  mv.xy += ( streak > 0.0 ? dir : vec2( 0.0, 1.0 ) ) * position.y * max( streak * 0.5, w ) + ( streak > 0.0 ? side : vec2( 1.0, 0.0 ) ) * position.x * w;
  gl_Position = projectionMatrix * mv;
  float fade = smoothstep( 0.6, 2.4, near ) * ( 1.0 - smoothstep( box * 0.36, box * 0.5, distance( p, uAir ) ) ) * ( wide / w );
  vCol = vec4( rain * vec3( 0.62, 0.68, 0.76 ) + snow * vec3( 0.92, 0.95, 1.0 ) + ash * vec3( 0.30, 0.28, 0.28 ) + sand * vec3( 0.86, 0.70, 0.46 ), on * fade * ( rain * 0.42 + snow * 0.85 + ash * 0.75 + sand * 0.30 ) );
  vP = position.xy; vLong = step( 0.001, streak );
}`,o1=`
varying vec4 vCol;
varying vec2 vP;
varying float vLong;
uniform float uLit;
void main() {
  float a = mix( 1.0 - smoothstep( 0.45, 1.0, length( vP ) ), ( 1.0 - vP.x * vP.x ) * ( 1.0 - vP.y * vP.y ), vLong ) * vCol.a;
  if ( a < 0.01 ) discard;
  gl_FragColor = vec4( vCol.rgb * uLit, a );
  #include <colorspace_fragment>
}`,s1=`
attribute vec4 aSeed;
uniform vec3 uGlowMix; // embers, motes, fireflies
uniform float uNight;
varying vec4 vCol;
varying vec2 vP;
${i1}
void main() {
  float d = aSeed.w, r = fract( d * 77.3 ), box = ${46 .toFixed(1)}, t = uTime * ( 0.6 + 0.8 * r ) + d * 60.0;
  float ember = step( d, uGlowMix.x ), mote = step( uGlowMix.x, d ) * step( d, uGlowMix.x + uGlowMix.y ), fly = mote * uNight, on = ember + mote;
  vec3 p = aSeed.xyz * box;
  p += ember * vec3( uTime * 1.6 * uGust + sin( t * 1.7 ) * 0.8, uTime * ( 0.9 + r ), cos( t * 1.3 ) * 0.8 ) + mote * ( vec3( sin( t * 0.6 ), sin( t * 0.7 ) * 0.4, cos( t * 0.47 ) ) * 1.1 + fly * vec3( sin( t * 1.9 ), sin( t * 1.3 + 2.0 ) * 0.7, cos( t * 1.6 ) ) * 0.8 );
  p = wrapped( p, box );
  // What lives by the light of the ground stays near it.
  p.y = mix( p.y, uAir.y - 2.4 + fract( aSeed.y + 0.5 ) * 4.2, mote );
  vec4 mv = viewMatrix * vec4( p, 1.0 );
  float near = - mv.z, size = ember * ( 0.018 + 0.02 * r ) + mote * mix( 0.016 + 0.012 * r, 0.05, fly ), w = max( size, near * 0.0012 );
  mv.xy += position.xy * w;
  gl_Position = projectionMatrix * mv;
  float blink = mix( 0.35 + 0.3 * sin( t * 1.3 ), pow( max( 0.0, sin( t * 1.4 + r * 9.0 ) ), 2.0 ) * 1.5, fly ), fade = smoothstep( 0.8, 2.6, near ) * ( 1.0 - smoothstep( box * 0.34, box * 0.5, distance( p, uAir ) ) ) * ( size / w );
  vCol = vec4( ember * mix( vec3( 1.0, 0.30, 0.06 ), vec3( 1.0, 0.62, 0.22 ), 0.5 + 0.5 * sin( t * 6.0 ) ) + mote * mix( vec3( 1.0, 0.94, 0.70 ) * 0.7, vec3( 0.72, 1.0, 0.30 ), fly ), on * fade * mix( blink, 1.0, ember ) );
  vP = position.xy;
}`,c1=`
varying vec4 vCol;
varying vec2 vP;
void main() {
  float r = length( vP ), a = ( 1.0 - smoothstep( 0.30, 1.0, r ) ) * vCol.a;
  if ( a < 0.01 ) discard;
  gl_FragColor = vec4( vCol.rgb, a );
  #include <colorspace_fragment>
}`,l1=110,u1=`
attribute vec4 aSeed; // x, z on the tile, width, phase
uniform sampler2D uPatchH;
uniform mediump sampler2DArray uPatchK;
uniform vec4 uPatchAt;
uniform vec3 uSunDir, uAir;
uniform float uTime, uBeams;
varying vec2 vP;
varying float vA;
void main() {
  vec2 b = aSeed.xy; b += floor( ( uAir.xz - b ) / ${l1.toFixed(1)} + 0.5 ) * ${l1.toFixed(1)};
  vec2 q = ( b - uPatchAt.xy ) * uPatchAt.w;
  float in_ = step( 0.0, min( q.x, q.y ) ) * step( max( q.x, q.y ), 1.0 ), wood = texture( uPatchK, vec3( ( q * ${48 .toFixed(1)} + 0.5 ) / ${49 .toFixed(1)}, WOOD_LAYER ) ).a;
  vec3 foot = vec3( b.x, texelFetch( uPatchH, ivec2( clamp( q, 0.0, 1.0 ) * ${96 .toFixed(1)} ), 0 ).r, b.y );
  float tall = 26.0 + 12.0 * aSeed.z, d = distance( uAir.xz, b );
  vec3 at = foot + uSunDir * ( position.y * tall / max( uSunDir.y, 0.35 ) ), side = normalize( cross( uSunDir, uAir - at ) );
  float on = in_ * smoothstep( 0.02, 0.12, wood ) * uBeams;
  vA = on * smoothstep( 5.0, 16.0, d ) * ( 1.0 - smoothstep( 38.0, 54.0, d ) ) * ( 0.65 + 0.35 * sin( uTime * 0.23 + aSeed.w * 6.283 ) );
  gl_Position = projectionMatrix * viewMatrix * vec4( at + side * position.x * ( 0.5 + 1.4 * aSeed.z ) * step( 0.001, on ), 1.0 );
  vP = position.xy;
}`,d1=`
uniform vec3 uSunCol;
varying vec2 vP;
varying float vA;
void main() {
  float edge = 1.0 - vP.x * vP.x, a = edge * edge * smoothstep( 0.0, 0.16, vP.y ) * ( 1.0 - smoothstep( 0.45, 1.0, vP.y ) ) * vA;
  if ( a < 0.004 ) discard;
  gl_FragColor = vec4( uSunCol, a );
  #include <colorspace_fragment>
}`;function f1(){let e=new D,t=h(4242),n={value:new H},r={value:1};e.name=`drift`;let i=(e,t,n=-1)=>{let r=new he,i=new Float32Array(e*4);for(let n=0;n<e;n++)i.set(t(),n*4);return r.setAttribute(`position`,new ce([-1,n,0,1,n,0,1,1,0,-1,1,0],3)),r.setIndex([0,1,2,0,2,3]),r.setAttribute(`aSeed`,new A(i,4)),r.instanceCount=e,r},a=1500,o=0,s=0,c=new P(i(a,()=>[t()-.5,t()-.5,t()-.5,(o+++.5)/a]),new L({name:`continent-falling`,vertexShader:a1,fragmentShader:o1,transparent:!0,depthWrite:!1,uniforms:{uTime:V.uTime,uGust:r,uAir:n,uFall:{value:new pe},uLit:{value:1}}})),l=new P(i(420,()=>[t()-.5,t()-.5,t()-.5,(s+++.5)/420]),new L({name:`continent-glowing`,vertexShader:s1,fragmentShader:c1,transparent:!0,depthWrite:!1,blending:2,uniforms:{uTime:V.uTime,uGust:r,uAir:n,uGlowMix:{value:new H},uNight:U.uNight}})),u=new P(i(90,()=>[(t()-.5)*l1,(t()-.5)*l1,t(),t()],0),new L({name:`continent-beams`,vertexShader:u1.replace(`WOOD_LAYER`,(Y.indexOf(`litter`)*3).toFixed(1)),fragmentShader:d1,transparent:!0,depthWrite:!1,side:2,blending:2,uniforms:{...X,uTime:V.uTime,uAir:n,uSunDir:U.uSunDir,uSunCol:U.uSunCol,uBeams:{value:0}}}));for(let[t,n]of[u,c,l].entries())n.frustumCulled=!1,n.renderOrder=11+t,n.matrixAutoUpdate=!1,e.add(n);let d=c.material.uniforms,f=l.material.uniforms,p=u.material.uniforms;return{object:e,update(e,t,i,a){let o=e.y-i;n.value.copy(e),r.value=t.wind;let s=t.ember*.4,m=Math.max(1,t.rain+t.snow+s+t.sand);d.uFall.value.set(t.rain/m,t.snow/m,s/m,(o<14?t.sand*.5:0)/m),d.uLit.value=1-.72*U.uNight.value,c.visible=t.rain+t.snow+s+t.sand>.02,f.uGlowMix.value.set(t.ember*.55,o<14?t.motes*.42:0,0),l.visible=t.ember+t.motes>.02,p.uBeams.value=t.beams*a*.3,u.visible=t.beams*a>.03&&o<40},dispose(){e.removeFromParent();for(let e of[c,l,u])e.geometry.dispose(),e.material.dispose()}}}var p1=2,m1={uWoodEye:{value:new H},uWoodEnd:{value:new re(760,3e3)}},h1=`
attribute vec4 aAt; // foot of the tree, scale
attribute vec4 aWhat; // portrait, dice, brightness, from how many metres on (in fours)
const vec3 aFx = vec3( 0.0 );
uniform sampler2D uFrames;
uniform vec3 uWoodEye;
uniform vec2 uWoodEnd;
varying vec2 vUvA;
varying vec3 vR, vU, vF;
varying float vShade;
${tp}
${so}
#ifdef GROVES
attribute vec2 aFoot; // height there on squares of 32 and of 64 metres
#endif
`,g1=`
{
  vec4 frame = texelFetch( uFrames, ivec2( int( aWhat.x ), 0 ), 0 );
  vec3 c = aAt.xyz + vec3( 0.0, frame.y * aAt.w, 0.0 );
  float dice = aWhat.y / 255.0, d = distance( aAt.xyz, uWoodEye ), known = 1.0 - step( 250.0, aWhat.x );
  #ifdef GROVES
    // They stand on the ground as it is drawn at that distance, and sink and rise with it.
    c.y += mix( mix( aAt.y, aFoot.x, slide( aAt.xyz, 16.0 ) ), aFoot.y, slide( aAt.xyz, 32.0 ) ) - aAt.y;
    // Fewer and larger ones in the distance: the wood stays as dense and costs less.
    float thin = smoothstep( uWoodEnd.x * 1.6, uWoodEnd.y, d ), begin = uWoodEnd.x * ( 0.90 + 0.14 * dice );
    float alive = step( begin, d ) * step( d, uWoodEnd.y * ( 0.92 + 0.08 * dice ) ) * step( thin * 0.55, fract( dice * 7.0 ) );
    float size = aAt.w * ( 1.0 + 0.42 * thin );
  #else
    float alive = step( aWhat.w * 4.0, d ) * step( d, uWoodEnd.x * ( 0.90 + 0.14 * dice ) );
    float size = aAt.w;
    // The ground gets coarser with the distance, so the foot goes a little deeper into it.
    c.y -= 0.55 * smoothstep( 170.0, 640.0, d );
  #endif
  vec3 f = normalize( cameraPosition - c ), r = normalize( vec3( f.z, 0.0, - f.x ) + vec3( 1e-5, 0.0, 0.0 ) ), u = cross( f, r );
  // The picture that was taken from nearest to this height; every tree turns to the next one a little earlier or later than its neighbour.
  float high = asin( clamp( f.y, -1.0, 1.0 ) ) + ( dice - 0.5 ) * 0.16, view = high < 0.36 ? 0.0 : high < 0.98 ? 1.0 : 2.0, side = fract( dice * 13.0 ) < 0.5 ? - 1.0 : 1.0;
  transformed = c + ( r * position.x + u * position.y ) * frame.x * size * alive * known;
  vUvA = tileAt( frame.z + view, vec2( position.x * side, position.y ) * 0.5 + 0.5 );
  vR = r * side; vU = u; vF = f; vShade = aWhat.z / 200.0;
}
`,_1=`
#include <color_fragment>
vec2 cardPx = fwidth( vUvA ) * ${np.toFixed(1)};
float cardLod = log2( max( max( cardPx.x, cardPx.y ), 1.0 ) );
float cardRead = min( cardLod, ${3 .toFixed(1)} );
vec4 pic = textureLod( uSheet, vUvA, cardRead );
{
  // Far away the holes between the leaves close: the edge moves with the size.
  float blurred = clamp( cardLod / 4.0, 0.0, 1.0 );
  if ( pic.a < mix( 0.48, 0.22, blurred ) ) discard;
  vec3 c = pic.rgb / max( pic.a, 0.01 );
  diffuseColor.rgb = c * c * vShade;
}
`;function e0(e,t,n,r){let i=new D,a=new Map,o={near:[],far:[]},s=new H(1e9,0,0),c=[!1,!0].map(e=>Array.from({length:p1},()=>_i(e)));i.name=`woods`;let l={near:0,far:0,cards:0},u=e=>{let t=pn({key:e?`continent-groves`:`continent-trees`,surfaced:!1,patch:t=>{Object.assign(t.uniforms,m1,n.uniforms,{uEye:W.uEye,uReach:W.uReach}),t.vertexShader=(e?`#define GROVES
`:``)+t.vertexShader.replace(`attribute vec3 aFx;`,h1).replace(/#include <beginnormal_vertex>[^\n]*\n[^\n]*/,`vec3 transformed;
${g1}
vec3 objectNormal = vF;`).replace(`#include <begin_vertex>`,``),t.fragmentShader=t.fragmentShader.replace(`void main() {`,`uniform sampler2D uSheet, uSheetN;
varying vec2 vUvA;
varying vec3 vR, vU, vF;
varying float vShade;
void main() {`).replace(`#include <color_fragment>`,_1).replace(`#include <normal_fragment_maps>`,`vec3 cardN = normalize( textureLod( uSheetN, vUvA, cardRead ).rgb / max( pic.a, 0.01 ) * 2.0 - 1.0 );
normal = normalize( ( viewMatrix * vec4( vR * cardN.x + vU * cardN.y + vF * cardN.z, 0.0 ) ).xyz );`)}});return t.vertexColors=!1,t.side=2,t},d=[u(!1),u(!0)],f=new k(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3),p=new k(new Float32Array([0,0,1,0,0,1,0,0,1,0,0,1]),3),m=new k(new Uint16Array([0,1,2,0,2,3]),1),h=new ht(new Uint8Array(2359296),192,192,64);h.format=mn,h.minFilter=h.magFilter=rt,h.needsUpdate=!0,W.uUnder.value=h;let g=new Float64Array(64).fill(-1),_=(e,t)=>{let n=(e.i&7)+(e.j&7)*8,r=h.image.data,i=n*192*192;if(t)r.set(t,i),g[n]=e.key;else if(g[n]===e.key)r.fill(0,i,i+36864),g[n]=-1;else return;h.addLayerUpdate(n),h.needsUpdate=!0},v=e=>{let t=_i(e),n=new he,r=new A(t.at,4),a=new A(t.what,4),o=new A(t.foot,2);o.setUsage(N),e&&n.setAttribute(`aFoot`,o),r.setUsage(N),a.setUsage(N),n.setAttribute(`position`,f),n.setAttribute(`normal`,p),n.setIndex(m),n.setAttribute(`aAt`,r),n.setAttribute(`aWhat`,a),n.instanceCount=0,n.boundingSphere=new dt;let s=new P(n,d[+!!e]);return s.name=e?`groves`:`trees`,s.matrixAutoUpdate=!1,s.visible=!1,s.receiveShadow=!1,i.add(s),{far:e,key:0,i:0,j:0,mesh:s,geo:n,at:r,what:a,foot:o,owners:[],own:new Uint8Array(t.what.length/4),count:0,stale:!0,busy:!1,gone:!1}},y=(e,t,n)=>+!!e+((t+64)*256+n+64)*2,b=(t,n,r)=>{let i=Math.max(n*t-s.x,0,s.x-(n+1)*t),a=Math.max(r*t-s.z,0,s.z-(r+1)*t),o=Math.max(0,s.y-60-Math.max(0,ca(e,(n+.5)*t,(r+.5)*t)));return Math.sqrt(i*i+a*a+o*o)},x=[],S=!1,C=(e,t)=>{let i=e.at.array,a=e.what.array,o=e.foot.array,s=e.far?la:256,c=t.count;e.at.array=t.at,e.what.array=t.what,e.foot.array=t.foot,t.at=i,t.what=a,t.foot=o,e.far||_(e,t.shade),l.cards+=c-e.count,e.count=c,e.busy=!1;for(let r of t.subjects)e.owners.push(`grove`in r?n.grove(r.grove):n.tree(r.kind,r.variant));let u=e.at.array,d=e.what.array;for(let t=0;t<c;t++)e.own[t]=e.far||r(u[t*4],u[t*4+2],1)?d[t*4]:255;c?(e.geo.boundingSphere.center.set((e.i+.5)*s,(t.lo+t.hi)/2,(e.j+.5)*s),e.geo.boundingSphere.radius=Math.hypot(s,s,t.hi-t.lo)/2+20,e.at.clearUpdateRanges(),e.at.addUpdateRange(0,c*4),e.at.needsUpdate=!0,e.far&&(e.foot.clearUpdateRanges(),e.foot.addUpdateRange(0,c*2),e.foot.needsUpdate=!0),w(e)):e.mesh.visible=!1},w=e=>{if(e.stale||e.busy||!e.count)return;let t=e.what.array;for(let n=0;n<e.count;n++){let r=e.owners[e.own[n]];t[n*4]=r?T(r):255}e.what.clearUpdateRanges(),e.what.addUpdateRange(0,e.count*4),e.what.needsUpdate=!0,e.geo.instanceCount=e.count,e.mesh.visible=!0},T=e=>e.slot<0?255:e.slot;n.onReady=()=>{for(let e of a.values())w(e)};let E=e=>{!e.far&&!e.stale&&_(e,null),a.delete(e.key),e.mesh.visible=!1,e.gone=!0,l.cards-=e.count,e.count=0,e.owners.length=0,o[e.far?`far`:`near`].push(e)};return{object:i,stats:l,wants(e){for(let t of x)if(t.d<e)return!0;for(let t of a.values())if(t.busy&&!t.far&&b(256,t.i,t.j)<e)return!0;return!1},look(e){s.copy(e),m1.uWoodEye.value.copy(e),n.tick();let[t,r]=[m1.uWoodEnd.value.x*1.05,m1.uWoodEnd.value.y];W.uUnderEnd.value=t*.92;for(let e of[...a.values()])!e.busy&&b(e.far?1024:256,e.i,e.j)>(e.far?r:t)+(e.far?300:90)&&E(e);x=[];for(let e of[!1,!0]){let i=e?la:256,o=e?r:t,c=Math.floor((s.x-o)/i),l=Math.floor((s.x+o)/i),u=Math.floor((s.z-o)/i),d=Math.floor((s.z+o)/i),f=5120/i;for(let r=Math.max(-f,u);r<=Math.min(f-1,d);r++)for(let u=Math.max(-f,c);u<=Math.min(f-1,l);u++){let c=b(i,u,r),l=a.get(y(e,u,r));if(!(c>o||e&&Math.hypot(Math.max(Math.abs(s.x-u*i),Math.abs(s.x-(u+1)*i)),Math.max(Math.abs(s.z-r*i),Math.abs(s.z-(r+1)*i)))<t*.85)){if(l&&!l.stale)for(let e of l.owners)n.touch(e);else l?.busy||x.push({far:e,i:u,j:r,d:c*(e?.5:1)})}}}x.sort((e,t)=>t.d-e.d)},order(){for(;;){let e=x[x.length-1];if(!e||t.under(`near`)+t.under(`far`)>=p1)break;x.pop();let n=a.get(y(e.far,e.i,e.j));if(n||(n=o[e.far?`far`:`near`].pop()??v(e.far),n.far=e.far,n.i=e.i,n.j=e.j,n.key=y(e.far,e.i,e.j),n.gone=!1,n.owners.length=0,a.set(n.key,n)),n.busy)continue;let r=n,i=r.stale&&r.count>0;r.busy=!0,t.ask({k:e.far?`far`:`near`,i:e.i,j:e.j,out:c[+!!e.far].pop()},e=>{S||(i&&(r.owners.length=0),r.stale=!1,r.gone?(r.busy=!1,o[r.far?`far`:`near`].push(r)):C(r,e),c[+!!r.far].push(e))}),l.near=l.far=0;for(let e of a.values())e.far?l.far++:l.near++}return x.length>0||t.under(`near`)+t.under(`far`)>0},stir(e,t){let n=a.get(y(!1,Math.floor(e/256),Math.floor(t/256)));n&&!n.busy&&(n.stale=!0,x.push({far:!1,i:n.i,j:n.j,d:0}))},dispose(){S=!0,i.removeFromParent();for(let e of[...a.values(),...o.near,...o.far])e.geo.dispose();for(let e of d)e.dispose();h.dispose(),W.uUnder.value=null,a.clear(),n.onReady=null}}}var t0=1.8,n0=.14,r0=320,i0=420,a0={sea:new I(`#1b5663`),lake:new I(`#1f5a5c`),river:new I(`#2b5a50`),swamp:new I(`#38411f`),lava:new I(`#a8300a`)},o0=26,s0=400,c0=()=>({land:u(),trees:(e,t)=>o(e,t).scatter,labour:eo()});function*l0(e,t=c0()){let n=new D,{land:r}=t,i=new H(1e9,0,0),a=nd[2],o=2;n.name=`env:${e.id}`,na(R);let s=(e,t)=>ca(r,e,t),c=t.labour??ma(ga(r,t.trees),null),l=cg(c),d=tg(r.rivers),f=dc(r.sites,r.roads,s);yield .02;let p=r1(r.roads);yield .05;let m=ac(),h=nm(),g=_f(nt-.5),_=ou(h,()=>{i.set(1e9,0,0)}),v=ol(h,s,_),y=nr(),b=(e,n)=>{let r=t.trees(e,n);return r.some(e=>!v.free(e.x,e.z,e.r))?r.filter(e=>v.free(e.x,e.z,e.r)):r},x=pu(h,r,c,b,()=>a),S=e0(r,c,g,v.free),C=ud(r,l),w=sf(C),T=R?uo(b):null,E=f1(),ee=td(r),te=cp(),ne=r===u()?lo():null,re=r===u()?om():null,ie=oh(s),ae=po(s);n.add(l.object,d.object,f.object,w.object,h.object,S.object,y.mesh,m.object,E.object,ee.object,te.object,ie.object,ae.object);let oe=a_(r,b,v.free);n.add(oe.mesh);let A=new D,se=new O;se.setAttribute(`position`,new k(new Float32Array(9),3)),A.visible=!1,A.name=`samples`;for(let e of[l.water,mt()])A.add(new P(se,e));n.add(A),m.sky.onBeforeRender=e=>{g.paint(e)};let ce=()=>{let e=[];for(let t of z.all())t.yards&&e.push(...t.yards());p.setYards(e)};ce(),v.onYards=ce,v.onDust=(e,t,n,r)=>y.dust(e,t,n,r,.2),v.onClear=(e,t)=>{T?.stale(),x.stir(e,t),S.stir((e+.5)*64,(t+.5)*64)};let j=new H,le=new H,M=-1,ue=0,N=null,de=null,fe=1,pe=()=>{i.copy(j),N=r.water(j.x,j.z),v.look(j),f.look(j),x.look(j),S.look(j),h.refresh(j),ie.look(j),y.assign(v.standing,j.x,j.z),M!==v.version&&(p.setLamps(te.light(v.standing)),T?.stale()),M=v.version},me=(e,t)=>{let n=l.order(),r=x.order(),i=S.order(),a=p.work(e,t)||C.work(e)||(T?.work(e)??!1)||h.work(e)||v.work(e)||f.work(e)||g.work(e)||ae.work(e);return c.work(e,t)||a||n||r||i},he={object:n,terrain:l,air:m,models:h,woods:S,portraits:g,labour:c,sun:m.sun,mood:m.mood,get arrived(){return fe},ceiling:_.ceiling,setDetail(e){e!==o&&(o=e,a=nd[e],W.uReach.value=a.reach,m1.uWoodEnd.value.set(a.cards,a.groves),h.finesse(...a.things),i.set(1e9,0,0))},update(e,t,n,o){V.uTime.value=t,on.on=!0,on.x=n.x,on.z=n.z,o?j.copy(o.position):j.set(n.x,n.y+3,n.z),l.look(j),p.update(n.x,n.z),(ue+=e)>n0&&j.distanceToSquared(i)>25||M!==v.version?(ue=0,pe()):ie.look(j);let s=1-Math.min(1,Math.max(0,(j.y-r.height(j.x,j.z)-26)/22));if(s>0&&(C.update(j.x,j.z),T?.update(j.x,j.z)),oe.mesh.visible=s>0,s>0&&oe.update(e,t,n.x,n.z),w.update(j.x,j.z,s*a.cover,a.green),Math.hypot(n.x-le.x,n.z-le.z)>r0&&(de=he.settle(n.clone(),j.clone(),i0),fe=0),le.copy(n),!de)me(performance.now()+t0,!1);else for(let t=performance.now()+Math.min(s0,Math.max(o0,e*500));performance.now()<t;){let e=de.next();if(e.done){de=null,fe=1;break}fe=Math.min(.99,e.value)}v.update(e),_.update(e,n,o?o.position:null),y.update();let c=Math.max(0,r.height(n.x,n.z));m.update(e,n,j,c),E.update(j,m.mix.now,c,m.hour.strength*(1-m.mix.now.cover*.5)),ee.update(j,m.cloud,m.under,m.mood.fog),ae.update(e,ee.over,j,m.cloud,m.under,m.mood.fog);let u=N!==null&&j.y<N.level-.05;if(m.sky.visible=!u,u){let e=a0[N.kind],t=.12+.88*m.hour.day;m.mood.fog.copy(e).multiplyScalar(t),m.mood.sky.copy(m.mood.fog),V.uHaze.value.set(.075,0,0,0),V.uHazeSun.value.w=0}ee.within>0&&(V.uHaze.value.x+=ee.within*.035)},*settle(e,t,n=1/0){j.copy(t),le.copy(e),p.update(e.x,e.z),l.look(j),pe(),t.y-r.height(t.x,t.z)<48&&C.update(t.x,t.z);let i=!1;for(;;){let e=me(0,!0)&&(n===1/0||l.wants(n)||x.waiting||S.wants(n)||v.wants(n)||h.waiting);if(!e&&!i)i=!0,C.stale(),T?.stale(),t.y-r.height(t.x,t.z)<48&&(C.update(t.x,t.z),T?.update(t.x,t.z));else if(!e)break;yield Math.min(.99,l.ready)}h.refresh(j),w.ripen()},dispose(){on.on=!1,V.uHaze.value.set(0,0,0,0),V.uHazeSun.value.set(0,0,0,0),V.uShade.value.x=0,V.uPall.value.set(.86,.88,.92,.66),n.removeFromParent(),t.labour||c.dispose(),de=null,he.setDetail(2),ne?.(),re?.(),oe.dispose(),ie.dispose(),se.dispose(),w.dispose(),C.dispose(),T?.dispose(),E.dispose(),ee.dispose(),te.dispose(),ae.dispose(),d.dispose(),f.dispose(),_.dispose(),v.dispose(),x.dispose(),S.dispose(),h.dispose(),g.dispose(),l.dispose(),p.dispose(),y.dispose(),m.dispose()}},ge=new H(e.spawn.x,r.height(e.spawn.x,e.spawn.z),e.spawn.z),_e=he.settle(ge,ge.clone().setY(ge.y+4),i0);for(let e=_e.next();!e.done;e=_e.next())yield .1+.88*e.value;return he}var u0=(e,t)=>et(l0(e,t));async function d0(){return await Promise.all([no(),gt()]),e=>l0(e)}export{l0 as continentSteps,u0 as createContinent,um as findBook,d0 as loadContinent,z as structureFeed};