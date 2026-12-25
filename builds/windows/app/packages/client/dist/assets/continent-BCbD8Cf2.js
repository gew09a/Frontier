import{$ as e,Ai as t,Fa as n,Ft as r,Ga as i,Ka as a,La as o,Mi as s,Mt as c,Ni as l,Qa as u,Ra as d,Ri as f,Ro as p,So as m,St as h,Ua as g,Wa as _,Yr as v,cr as y,ct as b,dt as x,fa as S,ga as C,ji as w,lt as T,ot as E,tt as D,ut as ee,wo as te,xo as ne,yi as re,zo as O}from"./icons-D8LwfnR1.js";import{$i as k,$n as ie,$r as ae,Ai as A,At as oe,Bi as se,Br as j,Da as ce,Di as M,Ea as le,Ei as ue,Fi as de,Hi as fe,Hr as pe,Ii as me,Jr as he,Li as ge,Mi as _e,Ni as et,Oi as N,Pi as tt,Qi as nt,Qr as rt,Ri as it,Sa as at,Ta as P,Ui as ot,Ur as st,Vi as F,Vr as ct,Wi as lt,X as ut,Xi as dt,Yr as ft,Zi as pt,Zr as mt,_a as ht,ai as gt,bn as I,ca as _t,ci as L,da as en,dr as tn,ea as nn,ga as rn,gi as R,ha as z,ia as an,ir as on,jt as sn,kt as cn,la as ln,lr as un,ma as dn,ni as fn,nr as pn,oi as mn,or as hn,pa as gn,r as B,ra as _n,ri as V,rr as er,sr as H,ta as tr,tr as nr,ua as rr,ui as ir,ur as ar,wa as or,yn as sr,zr as cr}from"./index-CHTI9Dfl.js";import{a as lr,i as ur,n as dr,o as fr,r as pr,s as mr,t as hr}from"./crop-C6mY67lk.js";import{C as gr,S as _r,_ as ei,b as ti,g as ni,h as ri,m as ii,r as ai,t as oi,v as si,x as ci,y as li}from"./streets-DnwM_-ml.js";import{t as U}from"./light-D_-Rz57L.js";import{a as ui,c as di,i as fi,l as pi,n as mi,o as hi,r as W,s as gi,t as _i}from"./ground-CzmfO9H-.js";import{C as ea,D as ta,E as na,T as ra,c as ia,d as aa,f as oa,i as sa,o as ca,p as la,r as ua,u as da,w as fa}from"./structures-AH2eTAMs.js";import{A as pa,C as ma,D as ha,E as ga,S as _a,T as eo,a as to,b as no,c as ro,f as io,g as ao,h as oo,k as so,m as co,n as lo,r as uo,t as fo,v as po,w as mo,x as ho,y as go}from"./planting-qdCjdAwz.js";import{a as _o,i as es,n as ts,r as ns,t as rs}from"./shared-labour-W2pVKDi4.js";import{c as is}from"./feet-UXWh2Bqi.js";import{t as as}from"./quickBatch-BEzF1Xy3.js";import{t as os}from"./realm-B6VOm4j3.js";import{t as ss}from"./skyline-DiQIEmNf.js";var cs={haze:`#b6c3c4`,mid:`#9dbacb`,high:`#5788b4`,cloud:`#ece7da`,under:`#8d98a4`,sun:`#ffe9c6`,sky:`#b6cade`,soil:`#7d7752`,sunI:3,hemiI:2.5,cover:.42,sight:4600,mist:0,mistTop:30,keep:.82,tint:`#e2e4e6`,rain:0,snow:0,ember:0,sand:0,motes:.35,beams:0,aurora:0,wild:0,storm:0,heat:0,dusk:0,gold:1,wind:.8},G=e=>({...cs,...e}),ls={sea:G({haze:`#c0d2d8`,mid:`#9cc0d4`,high:`#4d82b4`,sunI:3.2,sight:5200,motes:0,wind:1}),hollowdown:G({haze:`#c8d5d1`,mid:`#a5c7db`,high:`#4b86b8`,cloud:`#fbf6ea`,under:`#9aa6b2`,sun:`#ffe6b4`,sky:`#bcd4ea`,soil:`#8d8a56`,sunI:3.85,cover:.42,sight:5200,mist:1900,mistTop:26,keep:.96,tint:`#f3f0e4`}),sallowfen:G({haze:`#c0c8a6`,mid:`#adbfae`,high:`#6b929c`,cloud:`#e4e0c4`,under:`#96a08e`,sun:`#ffecb2`,sky:`#c0d2b8`,soil:`#7f7e4e`,sunI:3.6,hemiI:3,cover:.6,sight:1900,mist:300,mistTop:13,keep:.82,tint:`#e8ead4`,motes:.7,wind:.5}),elderwood:G({haze:`#abc79d`,mid:`#a7caaf`,high:`#548c8a`,cloud:`#eff4d8`,under:`#9aaa94`,sun:`#ffeca2`,sky:`#bcdfb0`,soil:`#8a9c50`,sunI:4,hemiI:2.8,cover:.46,sight:2300,mist:560,mistTop:34,keep:.92,tint:`#e8eee0`,motes:1,beams:1,wind:.6}),skerrow:G({haze:`#bfcfd4`,mid:`#9db8c8`,high:`#5884a4`,cloud:`#eceeec`,under:`#8494a0`,sun:`#fff2d8`,sky:`#b6cddf`,soil:`#7e8268`,sunI:3.5,hemiI:2.8,cover:.62,sight:3100,mist:1e3,mistTop:40,keep:.82,tint:`#e4e9ea`,rain:.25,motes:0,gold:.8,wind:1.5}),dawnreach:G({haze:`#d2d9cb`,mid:`#abccdb`,high:`#4a86bc`,cloud:`#fdf6e6`,under:`#9ca6b0`,sun:`#ffe5b0`,sky:`#bdd6ea`,soil:`#968a56`,sunI:4.1,cover:.34,sight:5e3,mist:1700,mistTop:24,keep:.94,tint:`#f0ebde`}),highmarch:G({haze:`#c4d7e4`,mid:`#93bddb`,high:`#3a78b8`,cloud:`#fdfaf2`,under:`#9fafbf`,sun:`#ffefca`,sky:`#bcd8f0`,soil:`#8a9566`,sunI:4.3,hemiI:3,cover:.38,sight:7600,keep:.95,tint:`#ebeef0`,motes:.2,wind:1.3}),amberveldt:G({haze:`#dccfac`,mid:`#b8cac8`,high:`#568eb8`,cloud:`#fbf0d8`,under:`#a49c92`,sun:`#ffdfa6`,sky:`#c6d0d8`,soil:`#9c8456`,sunI:3.5,cover:.26,sight:5200,keep:.94,tint:`#f1e8d6`,gold:1.1,wind:1.4,heat:.2}),jadewater:G({haze:`#b9d3bc`,mid:`#98c8c6`,high:`#4896ae`,cloud:`#f8f8e8`,under:`#98aa9e`,sun:`#fff0b8`,sky:`#b2dcc8`,soil:`#7e9450`,sunI:3.7,hemiI:3,cover:.5,sight:2400,mist:520,mistTop:40,keep:.98,tint:`#e8f0e2`,motes:.9,beams:.7,rain:.15,wind:.5}),sunscar:G({haze:`#ecdab6`,mid:`#bcd3da`,high:`#4f97cc`,cloud:`#fff6e2`,sun:`#fff0d0`,sky:`#c6dcee`,soil:`#bd9c72`,sunI:3.5,hemiI:2.6,cover:.08,sight:3700,keep:.94,tint:`#f4ebdc`,sand:.5,motes:0,heat:1,wind:1}),frostmere:G({haze:`#c6d5e2`,mid:`#9dbcd4`,high:`#5386b4`,cloud:`#f8fafa`,under:`#93a3b4`,sun:`#fff0da`,sky:`#b8d0ea`,soil:`#8f9ba6`,sunI:2.9,hemiI:2.6,cover:.5,sight:3500,keep:.82,tint:`#e2eaf0`,snow:.5,motes:0,aurora:.8,gold:.9,wind:1}),gloamwood:G({haze:`#46567a`,mid:`#46547c`,high:`#20294a`,cloud:`#61709c`,under:`#2b3350`,sun:`#bccaea`,sky:`#a4b4d4`,soil:`#6a687c`,sunI:2.1,hemiI:3.5,cover:.66,sight:1050,mist:230,mistTop:16,keep:.86,tint:`#d8e0f4`,motes:1,dusk:1,gold:0,wind:.35}),palewaste:G({haze:`#ccdce9`,mid:`#a4c4de`,high:`#5f92c4`,cloud:`#fbfdff`,under:`#97a9bc`,sun:`#fff0e0`,sky:`#b4cfee`,soil:`#93a8bd`,sunI:2.1,hemiI:1.75,cover:.45,sight:2900,mist:800,mistTop:18,keep:.8,tint:`#e2eaf4`,snow:.9,motes:0,aurora:1,gold:.9,wind:1.6}),cinderlands:G({haze:`#a07460`,mid:`#86605a`,high:`#483c48`,cloud:`#b87a60`,under:`#44383a`,sun:`#ffbe90`,sky:`#c4a29c`,soil:`#a86248`,sunI:3.1,hemiI:2.9,cover:.88,sight:2100,mist:1e3,mistTop:60,keep:.9,tint:`#f0e2d8`,ember:1,motes:0,heat:.8,gold:.5,wind:.9}),stormcrown:G({haze:`#8a9ab2`,mid:`#6f829e`,high:`#3a4a66`,cloud:`#a8b6ca`,under:`#4a5664`,sun:`#dbe4f4`,sky:`#a6bad8`,soil:`#727a86`,sunI:2.8,hemiI:3.1,cover:.9,sight:3200,keep:.82,tint:`#e2e8f0`,rain:.6,motes:0,storm:1,gold:.4,wind:2}),wyrmspine:G({haze:`#cdb49c`,mid:`#b2aaaa`,high:`#5e7296`,cloud:`#f2dabe`,under:`#86787a`,sun:`#ffd8a4`,sky:`#c0bec8`,soil:`#a28264`,sunI:3.7,hemiI:2.6,cover:.48,sight:4200,keep:.9,tint:`#f0e7dc`,ember:.2,motes:0,wind:1.3}),riven:G({haze:`#9a8ab0`,mid:`#8276aa`,high:`#40387a`,cloud:`#d4aace`,under:`#544a78`,sun:`#ffded2`,sky:`#b6b0ca`,soil:`#80707a`,sunI:3.2,hemiI:2.6,cover:.56,sight:3e3,keep:.95,tint:`#ebe3f0`,ember:.3,motes:.6,wild:1,storm:.35,gold:.7,wind:1.6})},us={hollowdown:{keep:.86,tint:`#fbf5e6`,sunI:4},sallowfen:{keep:.8,tint:`#f4f1da`,haze:`#c4c79e`,mid:`#aebc9a`,sun:`#ffe698`,sunI:3.8},elderwood:{keep:.88,tint:`#eaf4e2`,haze:`#a0c292`,mid:`#9cc6a8`,sky:`#b0d8ae`},skerrow:{keep:.82,tint:`#e4eef2`,haze:`#b6cad3`,high:`#4c7ea5`,soil:`#788270`},dawnreach:{keep:.88,tint:`#fcf4e0`,haze:`#dadac2`,sun:`#ffdf9e`,sunI:4.3},highmarch:{keep:.86,tint:`#ecf4f7`,high:`#2f72b8`,haze:`#bcd3e4`},amberveldt:{keep:.8,tint:`#f6efdf`,haze:`#d8d2b6`,mid:`#aac8d2`,high:`#4886b6`,sun:`#ffe0aa`,sunI:3.8},jadewater:{keep:.8,tint:`#eef2e8`,haze:`#aecfc0`,mid:`#8ec2c0`,high:`#3a90a8`,sky:`#b4d6cc`,soil:`#7c8a58`},sunscar:{keep:.78,tint:`#f8eee0`,haze:`#ecd6ae`,high:`#3f90cc`,sunI:3.8},frostmere:{keep:.84,tint:`#e6eff8`,haze:`#bacee0`,mid:`#94b6d2`,sunI:3.1},gloamwood:{keep:.74,tint:`#e2e8ec`,haze:`#48626e`,mid:`#42596e`,high:`#1a2640`,sun:`#d2dae4`,sky:`#a8b8c0`,soil:`#6e6c70`,sunI:2.6,hemiI:3.9},palewaste:{keep:.86,tint:`#e6eefa`,haze:`#c2d8ea`,high:`#4c86c0`,sunI:2.3},cinderlands:{keep:.88,tint:`#f8e4d6`,haze:`#9a6048`,mid:`#7c5450`,high:`#40343f`},stormcrown:{keep:.84,sunI:2.3,tint:`#e4ecf6`,haze:`#8092ae`,mid:`#64789a`,high:`#2e4060`},wyrmspine:{keep:.84,tint:`#f4ede6`,haze:`#cdb29c`,mid:`#aeb0b8`,sun:`#ffdcb2`,sunI:3.9},riven:{keep:.92,tint:`#f0e6f7`,haze:`#9680b6`,mid:`#7a6cac`}},ds=V?Object.fromEntries(Object.entries(ls).map(([e,t])=>[e,{...t,...us[e]}])):ls,K=e=>({...ds.hollowdown,...e}),q=e=>({...ds.sallowfen,...e}),fs={"hollowdown:long_hedges":K({haze:`#bccfae`,mid:`#a4c8c4`,sky:`#bcd8c4`,cover:.36,sight:3400,motes:.85,wind:.35,tint:`#eef2de`}),"hollowdown:sheepwalks":K({mid:`#98c2de`,high:`#3f7fba`,cover:.3,sight:6400,mist:2600,motes:.15,wind:1.3}),"hollowdown:white_ewe":K({haze:`#d2dfdf`,mid:`#a2c6dc`,cover:.34,sight:6400,motes:.1,wind:1.5}),"hollowdown:nine_aunts":K({haze:`#c3c6d2`,mid:`#9fb2d2`,high:`#4d73ac`,under:`#8b90ac`,cover:.56,sunI:3.6,sight:3800,keep:.94,tint:`#eeeaf2`,wind:1.4}),"hollowdown:wether_tor":K({haze:`#b4c2ca`,mid:`#93afc4`,high:`#476f9a`,under:`#7c8898`,sun:`#fff0d4`,cover:.66,sunI:3.6,sight:3600,mist:1100,mistTop:60,keep:.86,tint:`#e6e9ea`,wind:1.7}),"hollowdown:millrace":K({cover:.5,wind:1.6}),"hollowdown:osiers":K({haze:`#cfd3ac`,mid:`#b2cbbc`,high:`#5c92ac`,sun:`#ffe7a6`,sky:`#c6d8bc`,sight:2800,mist:480,mistTop:9,motes:.75,wind:.6,tint:`#f2efd8`}),"hollowdown:gallows_rise":K({haze:`#b0b2ac`,mid:`#929ca4`,high:`#5b7086`,cloud:`#d6d2c6`,under:`#747a80`,sun:`#f6e2c2`,sky:`#b2bcc4`,cover:.78,sunI:3.3,hemiI:2.9,sight:2300,mist:900,mistTop:40,keep:.72,tint:`#dcdcd6`,motes:0,gold:.7,wind:1.3}),"hollowdown:barge_graves":K({haze:`#c2ccc0`,mid:`#a6bcbe`,high:`#5f8aa2`,cover:.6,sunI:3.5,hemiI:2.8,sight:2100,mist:300,mistTop:8,keep:.84,tint:`#e6eae0`,motes:.2,wind:.6}),"hollowdown:pennyfield":K({haze:`#c0c6c0`,mid:`#a0b6c4`,cover:.58,sunI:3.5,sight:2600,mist:460,mistTop:7,keep:.8,tint:`#e6e6de`,motes:.25,wind:.5}),"hollowdown:old_bed":K({haze:`#dccfa8`,mid:`#bccac0`,high:`#5a8cae`,sun:`#ffdf9c`,sky:`#cfd0bc`,soil:`#a08c58`,cover:.34,sight:2900,motes:.6,heat:.12,tint:`#f7ecd2`}),"hollowdown:abbey_water":K({haze:`#b0c8a8`,mid:`#a4c6b8`,high:`#5590a0`,sun:`#ffeaa8`,sky:`#bcdcb8`,sunI:4,hemiI:2.8,sight:2400,mist:600,mistTop:24,motes:1,beams:1,wind:.5,tint:`#ecf0e0`}),"hollowdown:home_farms":K({haze:`#dcd6b2`,mid:`#acc8d2`,sun:`#ffe0a0`,cover:.36,sunI:3.95,sight:4400,motes:.65,keep:1,tint:`#f9f1da`,wind:.6}),"hollowdown:prize_field":K({mid:`#9cc6e0`,high:`#4286c0`,cloud:`#fffaee`,cover:.26,sunI:4,sight:5600,keep:1,tint:`#faf4e4`,wind:1}),"sallowfen:drift":q({haze:`#d2d4c4`,mid:`#b8c8c4`,high:`#7ba0ac`,sun:`#fff0cc`,cover:.5,sight:1700,mist:220,mistTop:8,tint:`#eeeee0`}),"sallowfen:longreed":q({haze:`#d6cf98`,mid:`#bccaa4`,high:`#6f9a98`,sun:`#ffe49a`,sunI:3.9,cover:.42,sight:2200,mist:520,motes:1,keep:.92,tint:`#f2ecd0`,wind:.9}),"sallowfen:lantern_island":q({haze:`#8d9a78`,mid:`#7e967c`,high:`#46686c`,cloud:`#c8c69c`,sun:`#ffdc98`,sky:`#98b090`,sunI:2.9,hemiI:2.6,cover:.7,sight:1100,mist:200,mistTop:9,motes:1,dusk:.28,tint:`#dde2c4`,wind:.2}),"sallowfen:cuttings":q({haze:`#b2b4a8`,mid:`#9eacac`,high:`#627e88`,sun:`#f6e8cc`,cover:.74,sunI:3.3,sight:1700,mist:420,keep:.7,tint:`#e0e0d8`,motes:.1}),"sallowfen:folly":q({haze:`#c6d2c6`,mid:`#a6c2c4`,high:`#5b8ca4`,sun:`#fff2cc`,cover:.46,sunI:3.8,sight:3e3,mist:900,keep:.92,tint:`#eef0e2`,motes:.2,wind:1.2}),"sallowfen:bellwater":q({haze:`#a4beb2`,mid:`#8fb4b0`,high:`#4c8088`,sun:`#f2f0c4`,sky:`#aacfc0`,cover:.62,sunI:3.3,sight:1300,mist:150,mistTop:6,tint:`#dcebe0`,motes:.8,wind:.3}),"sallowfen:hurry_bend":q({haze:`#b4b09a`,mid:`#a0a89c`,high:`#5e7c84`,under:`#7f8678`,cover:.7,sunI:3.4,sight:1600,tint:`#e4e0cc`,motes:.2,wind:.9}),"sallowfen:give":q({haze:`#dcdcc8`,mid:`#c4d0c8`,high:`#7ea8b4`,cloud:`#f6f2de`,sunI:3.9,hemiI:3.2,cover:.52,sight:2100,mist:340,mistTop:5,keep:.8,tint:`#f2f0e0`,motes:.1,heat:.18,wind:.8}),"sallowfen:posts":q({haze:`#bccaa8`,mid:`#aac6b4`,high:`#5e949c`,sun:`#ffefb8`,cover:.5,sunI:3.7,sight:1800,mist:420,mistTop:7,keep:.9,motes:.9,tint:`#eaeed8`,wind:.3}),"sallowfen:standing_wood":q({haze:`#ccd2ce`,mid:`#b2c0c0`,high:`#7c9aa4`,cloud:`#eeeee8`,sun:`#fff6e0`,sky:`#c4d2d2`,cover:.66,sunI:3.4,hemiI:3.2,sight:1100,mist:180,mistTop:16,keep:.62,tint:`#eceeea`,motes:.6,beams:.7,wind:.2}),"sallowfen:stringtown":q({haze:`#d2d6ba`,mid:`#b2ceca`,high:`#5f9ab0`,cloud:`#fbf6e2`,sun:`#fff0c0`,cover:.38,sunI:4,sight:3200,mist:1200,keep:.98,tint:`#f6f2de`,motes:.2,wind:1.3}),"sallowfen:old_reedwick":q({haze:`#9cb0ac`,mid:`#8aa6ac`,high:`#4a7282`,cloud:`#d4d8cc`,sun:`#f4eac8`,sky:`#a8c2c0`,cover:.7,sunI:3.2,sight:1200,mist:140,mistTop:5,keep:.78,tint:`#dfe8e2`,motes:.4,wind:.3}),"sallowfen:keeping":q({haze:`#d0c094`,mid:`#b8bea0`,high:`#6e929a`,sun:`#ffd88c`,sky:`#ccc8a4`,cover:.46,sunI:3.8,sight:1700,mist:500,keep:.92,tint:`#f4ead0`,motes:1,beams:.5,wind:.1}),"sallowfen:the_bar":q({haze:`#d6e0de`,mid:`#a8c8d4`,high:`#5a94b8`,cloud:`#fdfaf0`,sun:`#fff4d8`,sky:`#c0d8e2`,cover:.3,sunI:3.9,sight:5200,mist:2400,keep:.94,tint:`#f6f4ea`,motes:0,wind:1.6}),"sallowfen:hundred_mouths":q({haze:`#a8b2ac`,mid:`#94a6aa`,high:`#4e6c7c`,cloud:`#d2d2c6`,under:`#6c7678`,cover:.8,sunI:3.2,sight:1700,mist:480,keep:.76,tint:`#dfe3dc`,motes:0,wind:1.4}),"sallowfen:swallow":q({haze:`#7e9490`,mid:`#708a90`,high:`#39555f`,cloud:`#b4bcb0`,under:`#4f5f62`,sun:`#e6e8c8`,sky:`#8eaaa6`,cover:.72,sunI:3.3,hemiI:2.6,sight:1300,mist:170,mistTop:12,keep:.68,tint:`#d2ddd6`,motes:.2,dusk:.1,wind:.8})},ps=new Set(Object.keys(fs).map(e=>e.slice(0,e.indexOf(`:`)))),ms=(e,t,n)=>{let r=ps.has(e)?E(e):null,i=r?x(r,t,n)?.row.id:void 0;return i&&i in fs?i:null},hs=[`haze`,`mid`,`high`,`cloud`,`under`,`sun`,`sky`,`soil`,`tint`],gs=[`sunI`,`hemiI`,`cover`,`sight`,`mist`,`mistTop`,`keep`,`rain`,`snow`,`ember`,`sand`,`motes`,`beams`,`aurora`,`wild`,`storm`,`heat`,`dusk`,`gold`,`wind`],_s=[`sea`,...ne,...Object.keys(fs)],ec=_s.length,tc=1+ne.length,nc=_s.map(e=>{let t=fs[e]??ds[e];return{colours:hs.map(e=>new A(t[e])),numbers:gs.map(e=>e===`sight`||e===`mist`?t[e]>0?1/t[e]:0:t[e])}}),rc=13,ic=7,ac=new Set([`broadleaf`,`oldgrowth`,`mangrove`,`conifer`,`taiga`,`jungle`]);function oc(e=_,t=n,r=ms){let i=new Float32Array(ec),a=new Float32Array(ec),o={};for(let e of hs)o[e]=new A;for(let e of gs)o[e]=0;let s=!1,c=1/0,l=1/0,u=null,d=0,f=0,p=(n,a,o)=>{i.fill(0);let s=130+o*1.2,c=0,l=0;for(let t=0;t<rc;t++){let r=t*2.39996,o=s*Math.sqrt(t/12),l=1-o/s*.55,u=e(n+Math.sin(r)*o,a+Math.cos(r)*o),d=u?_s.indexOf(u):0;i[d]+=l,c+=l}u=null;for(let e=0;e<tc;e++)i[e]/=c,e>0&&i[e]>l&&(l=i[e],u=_s[e]);if(i[0]>l&&(u=null),u){let e=_s.indexOf(u),t=i[e];for(let s=0;s<ic;s++){let c=s*2.39996,l=(60+o*.4)*Math.sqrt(s/6),d=r(u,n+Math.sin(c)*l,a+Math.cos(c)*l);d&&(i[_s.indexOf(d)]+=t/ic,i[e]-=t/ic)}}d=0;for(let e=0;e<8;e++)ac.has(t(n+Math.sin(e*2.4)*e*6,a+Math.cos(e*2.4)*e*6))&&(d+=1/8)};return{now:o,get home(){return u},get wood(){return f},update(e,t,n,r){Math.abs(t-c)+Math.abs(n-l)>12&&(c=t,l=n,p(t,n,r));let u=s?1-Math.exp(-e*.7):1;s=!0,f+=(d-f)*u;for(let e=0;e<ec;e++)a[e]+=(i[e]-a[e])*u;hs.forEach((e,t)=>{let n=o[e];n.setRGB(0,0,0);for(let e=0;e<ec;e++)if(a[e]>.001){let r=nc[e].colours[t],i=a[e];n.r+=r.r*i,n.g+=r.g*i,n.b+=r.b*i}}),gs.forEach((e,t)=>{let n=0;for(let e=0;e<ec;e++)n+=nc[e].numbers[t]*a[e];o[e]=n})}}}var sc=`
varying vec3 vDir;
void main() {
  vDir = position;
  vec4 p = projectionMatrix * mat4( mat3( viewMatrix ) ) * vec4( position, 1.0 );
  gl_Position = p.xyww;
}`,cc=`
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
${V?`// Clouds are painted as the leaves are: three tones with an edge between them, and the edge is made of round dabs.
float tones( float body, float dab ) { float b = body + dab * 0.14; return mix( body, 0.16 + smoothstep( 0.36, 0.48, b ) * 0.42 + smoothstep( 0.66, 0.76, b ) * 0.40, 0.55 ); }
`:``}void main() {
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
      ${V?`body = tones( body, ( n2( p * 9.0 + bend * 2.0 ) - 0.5 ) * 0.9 );`:``}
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
        ${V?`float dab = ball( q * 4.0 + vec2( 0.0, 2.3 ), P * 12.0 ) - 0.55; f += dab * 0.13 * ( 1.0 - smoothstep( 0.02, 0.26, rim_ ) );`:``}
        float dense = smoothstep( 0.0, ${V?`0.075 - 0.012 * float( k )`:`0.16 - 0.025 * float( k )`}, f ) * smoothstep( - 0.06, 0.05, high + ( r - 0.5 ) * 0.08 ) * smoothstep( 0.0, 0.14, lift );
        if ( dense < 0.004 ) continue;
        // Inside, light that rolls over large forms: bright on top and toward the sun, blue below, and nowhere a crease.
        float body = clamp( 0.28 + 0.58 * smoothstep( - 0.05, 0.85, high / max( lift, 0.25 ) ) + ( swell( q, P * 3.0 ) - swell( q + vec2( side * 0.55, 0.62 ), P * 3.0 ) ) * 0.85 + ( r - 0.45 ) * 0.16, 0.0, 1.0 ) * ( 1.0 - 0.45 * closed );
        ${V?`body = tones( body, dab );`:``}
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
}`;function lc(){let e=e=>({value:new A(e)}),t=(e=0)=>({value:e}),n=()=>({value:new P(0,1,0)}),r=new z({name:`continent-sky`,vertexShader:sc,fragmentShader:cc,side:1,depthWrite:!1,fog:!1,uniforms:{uTime:H.uTime,uHazeSun:H.uHazeSun,uHazeDir:H.uHazeDir,uSunCol:U.uSunCol,uNight:U.uNight,uCover:t(.4),uAurora:t(),uWild:t(),uStorm:t(),uGlow:t(),uFlash:t(),uDusk:t(),uEmber:t(),uHorizon:e(`#b6c3c4`),uMid:e(`#9dbacb`),uHigh:e(`#5788b4`),uCloud:e(`#ece7da`),uUnder:e(`#8d98a4`),uDawn:e(`#ff9a5a`),uSun:n(),uMoon:n(),uFlashDir:n()}}),i=new k(new ht(10,32,20),r);return i.name=`sky`,i.frustumCulled=!1,i.renderOrder=10,i.matrixAutoUpdate=!1,{mesh:i,u:r.uniforms,dispose(){i.geometry.dispose(),r.dispose()}}}var uc=34,dc=2048,fc={haze:new A(`#33446a`),mid:new A(`#2a3a63`),high:new A(`#111c3e`),cloud:new A(`#465480`),under:new A(`#1c2542`),moon:new A(`#b4caff`),sky:new A(`#90a8dc`),soil:new A(`#566180`)},pc=new A(`#ff9152`),mc=new A(`#e3a27c`),hc=new A(`#ff9d5c`),gc={haze:new A(`#f6c184`),mid:new A(`#edbb92`),high:new A(`#6f7dac`),cloud:new A(`#ffc690`),sun:new A(`#ffb266`),sky:new A(`#d8b8bc`)},_c={sun:.42,hemi:.22};function el(){let e=new F,t=lc(),n=oc(),r=ci(),i=t.u;e.name=`air`;let a=new tt(`#ffe7c4`,2.6),o=new fe(`#b3bde2`,`#a07f6c`,1.7),s=a.shadow.camera;a.castShadow=!0,a.shadow.mapSize.set(dc,dc),s.left=s.bottom=-34,s.right=s.top=uc,s.near=5,s.far=190,a.shadow.bias=-4e-4,a.shadow.normalBias=.04,a.shadow.radius=1.6,a.shadow.intensity=.78,e.add(t.mesh,a,a.target,o);let c={sky:new A,fog:new A,fogNear:60,fogFar:2e3,exposure:1,viewFar:14e3,viewNear:.2},l=new P,u=new P,d=new P(0,1,0),f=new A,p=new A,m=68/dc,h=0,g=6,_=1,v=-1e9,y=0,b=()=>(_=_*16807%0x7fffffff)/0x7fffffff,x=e=>{let t=r.light;l.crossVectors(d,t).normalize(),u.crossVectors(t,l);let n=Math.round(e.dot(l)/m)*m,i=Math.round(e.dot(u)/m)*m,o=e.dot(t);a.target.position.set(0,0,0).addScaledVector(l,n).addScaledVector(u,i).addScaledVector(t,o),a.position.copy(a.target.position).addScaledVector(t,95)};return{object:e,sky:t.mesh,sun:a,mood:c,mix:n,hour:r,cloud:i.uCloud.value,under:i.uUnder.value,update(e,t,s,l){let u=Math.max(0,s.y-l-20);v=v<-1e3?l:v+(l-v)*(1-Math.exp(-e*.35)),n.update(e,t.x,t.z,u),ti(li.now(),r);let d=n.now,m=d.dusk,_=(1-r.day)*(1-m*.6),S=r.glow*(1-m)*(1-d.cover*.45),C=Math.min(1,r.gold*d.gold)*(1-m)*(1-d.cover*.3)*(1-_),w=n.wood*(1-_*.5);if(U.uNight.value=_,H.uDark.value=_,U.uShimmer.value=Math.min(1,d.heat)*r.strength*(1-d.cover),f.copy(d.haze).lerp(gc.haze,C*.74).lerp(mc,S*.3).lerp(fc.haze,_*(1-m)*.93),i.uHorizon.value.copy(f),i.uMid.value.copy(d.mid).lerp(gc.mid,C*.66).lerp(fc.mid,_*.95),i.uHigh.value.copy(d.high).lerp(gc.high,C*.45).lerp(fc.high,_*.95),i.uCloud.value.copy(d.cloud).lerp(gc.cloud,C*.75).multiplyScalar(1-.18*S).lerp(fc.cloud,_*.95),i.uUnder.value.copy(d.under).lerp(fc.under,_*.95),i.uDawn.value.copy(pc),i.uGlow.value=S,i.uCover.value=d.cover,i.uDusk.value=m,i.uEmber.value=d.ember,i.uStorm.value=d.storm,i.uAurora.value=d.aurora,i.uWild.value=d.wild,i.uSun.value.copy(r.sun),i.uMoon.value.copy(r.moon),d.storm>.05&&(g-=e)<0){h=1,g=(3+b()*9)/d.storm;let e=b()*6.283;i.uFlashDir.value.set(Math.sin(e)*.9,.35,Math.cos(e)*.9).normalize()}h=Math.max(0,h-e*2.2);let T=h>0?h*(.35+.65*Math.abs(Math.sin(h*11))):0;i.uFlash.value=T*d.storm;let E=r.sun.y<-.03;a.color.copy(d.sun),E&&m<.5?a.color.copy(fc.moon):a.color.lerp(gc.sun,C*.72).lerp(hc,S*.35),a.intensity=d.sunI*(m+(1-m)*r.strength)*(1+_c.sun*w),o.color.copy(d.sky).lerp(gc.sky,C*.42).lerp(mc,S*.16).lerp(fc.sky,_*.9),o.groundColor.copy(d.soil).lerp(fc.soil,_*.85),o.intensity=d.hemiI*(1-.18*_)*(1-.1*S)*(1+_c.hemi*w)+T*d.storm*2.6,V&&(_r({fog:f,mid:i.uMid.value,high:i.uHigh.value},a,o,_,(1-.85*m)*(1-.6*d.storm)*(1-.65*d.ember)),i.uHorizon.value.copy(f),i.uCover.value=Math.min(1,d.cover+gt.gloom*.4*(1-_))),x(t),U.uSunDir.value.copy(E?r.moon:r.sun),U.uSunCol.value.copy(a.color).multiplyScalar(.36*a.intensity*(1-d.cover*.55)),U.uSkyLow.value.copy(f),U.uSkyHigh.value.copy(i.uHigh.value).lerp(i.uCloud.value,d.cover*.5),y+=e*9*Math.max(.3,d.wind),H.uShade.value.set(.5*r.strength*(1-m)*!E*I(.06,.24,d.cover)*(1-I(.72,.92,d.cover)),d.cover,y,y*.38);let D=H.uHaze.value,ee=V?gt.air[1]**-.7:1;D.set(d.sight/(1+u/700)*ee,d.mist*ee,1/Math.max(4,d.mistTop),Math.max(0,v)+1),p.copy(f).lerp(a.color,.55).multiplyScalar(1.05).convertLinearToSRGB(),H.uHazeSun.value.set(Math.min(1,p.r),Math.min(1,p.g),Math.min(1,p.b),(.34+.4*S)*(1-d.cover*.6)*(1-_*.7)*(1-m)),H.uHazeDir.value.copy(E?r.moon:r.sun),H.uPall.value.set(d.tint.r,d.tint.g,d.tint.b,d.keep),H.uWind.value.z=d.wind*(.7+.4*Math.sin(H.uTime.value*.31)+.2*Math.sin(H.uTime.value*.83)),V&&gr(),H.uFogLift.value=0,H.uFogNorth.value.w=0,c.fog.copy(f),c.sky.copy(f);let te=(d.sight+d.mist*.8)*ee;c.fogNear=.05/te,c.fogFar=2.1/te},dispose(){t.dispose(),a.shadow.map?.dispose(),a.dispose(),o.dispose(),e.removeFromParent()}}}var tl=1500,nl=9,rl={surf:`brick`,v:.05,top:.12,c:e=>e.g%5==0?st.stoneShade:st.stone,fade:[-9,-1,.5]},il={surf:`stone`,v:.07,top:.16,c:e=>e.g%4==0?st.stoneShade:`#857d6b`};function al(e,t,n,r){let i=Math.max(1,Math.round(e/nl)),a=e/i,o=[],s=[],c=[],l=[],u=Math.min(a*.38,3.6),d=-1-u;for(let f of[-1,1]){let p=f*t,m=f*(t-1.5);for(let n=0;n<i;n++){let i=(n+.5)*a-e/2,l=[],h=[],g=[],_=(e,t,n,r,i)=>{let a=l.length/3;l.push(...e,...t,...n,...r),f>0?h.push(a,a+1,a+2,a,a+2,a+3):h.push(a,a+2,a+1,a,a+3,a+2),g.push(i,i)},v=e=>{let t=Math.PI*(1-e/10);return[i+Math.cos(t)*u,d+Math.sin(t)*u]};for(let e=0;e<10;e++){let[t,n]=v(e),[r,i]=v(e+1);_([p,n,t],[p,0,t],[p,0,r],[p,i,r],e),_([p,n,t],[p,i,r],[m,i,r],[m,n,t],20+e)}_([p,-r,i-a/2],[p,0,i-a/2],[p,0,i-u],[p,-r,i-u],40),_([p,-r,i+u],[p,0,i+u],[p,0,i+a/2],[p,-r,i+a/2],41),_([p,-r,i-u],[p,d,i-u],[m,d,i-u],[m,-r,i-u],42),_([m,-r,i+u],[m,d,i+u],[p,d,i+u],[p,-r,i+u],43),o.push({p:l,f:h,g}),c.push(R(L(.06,r+-1+.2,u*2+.2,{bev:0,y0:0}),{p:[m,-r,i]}));for(let e=0;e<=8;e++){let t=Math.PI*e/8;s.push(R(L(.34,.62,u/3*.72,{bev:.05,y0:-.31}),{p:[p,d+Math.sin(t)*(u+.22),i-Math.cos(t)*(u+.22)],r:[t-Math.PI/2,0,0]}))}n>0&&s.push(R(L(1.7,r-1.6,1.7,{bev:.12,tx:.8,tz:.8}),{p:[f*(t+.15),-r,i-a/2],r:[0,Math.PI/4,0]}))}l.push(R(L(t-n+.5,.34,e+.6,{bev:.04,y0:-.31}),{p:[f*((t+n)/2+.05),0,0]}),R(L(.5,.24,e+.8,{bev:.05,y0:0}),{p:[f*(t-.1),.92,0]}));for(let n=0,r=Math.round(e/1.5);n<r;n++)l.push(R(L(.36,.92,e/r-.04,{bev:.03}),{p:[f*(t-.1),0,((n+.5)/r-.5)*e]}));for(let n of[-1,1])l.push(R(L(.9,1.6,.9,{bev:.07,tx:.88,tz:.88}),{p:[f*(t-.05),-.3,n*e/2]}),R(L(1.1,.26,1.1,{bev:.08,tx:.6,tz:.6}),{p:[f*(t-.05),1.28,n*e/2]}))}for(let t=0,r=Math.round(e/1.3),i=n*2;t<r;t++){let a=-n+i*(.3+t*7%5*.035),o=a+i*(.32+t*3%4*.03),s=e/r;for(let[i,c]of[[-n,a],[a,o],[o,n]])l.push(R(L(c-i-.04,.2,s-.04,{bev:.035,y0:-.2}),{p:[(i+c)/2,.035-(t*5+(i>0?2:0))%4*.007,((t+.5)/r-.5)*e]}))}return[cr(ir(...o),rl),cr(ir(...s,...l),il),cr(ir(...c),{c:`#0b0c0e`,surf:`none`,v:0,top:0})]}function ol(e,t,n){let r=new F,i=e.filter(e=>e.kind===`bridge`),a=e=>e.level===void 0?0:Math.abs(e.level-n(e.x,e.z)),o=i.filter((e,t)=>!i.some((n,r)=>n!==e&&Math.hypot(n.x-e.x,n.z-e.z)<9&&(a(n)<a(e)-.02||Math.abs(a(n)-a(e))<=.02&&r<t))).map(e=>({s:e,mesh:null,near:!1}));r.name=`bridges`;let s=e=>{let n=1e9,r=2.5;for(let i of t)for(let t of i.points){let a=(t.x-e.x)**2+(t.z-e.z)**2;a<n&&(n=a,r=i.half)}return r},c=null;function*l(e){let{s:t}=e,i=t.level??n(t.x,t.z),a=s(t),o=Math.cos(t.yaw),c=-Math.sin(t.yaw),l=i-3;for(let e of[-1,1])for(let r of[-.5,-.25,0,.25,.5])l=Math.min(l,n(t.x+o*e*(a+6)+Math.sin(t.yaw)*r*2*t.r,t.z+c*e*(a+6)+Math.cos(t.yaw)*r*2*t.r));let u=al(t.r*2+3,a+2.9,a+.35,i-l+1);yield .2;let d=ct(u),f=d();for(;!f;)yield .5,f=d();let p=f.getAttribute(`position`),m=Math.ceil(t.r+3),h=Math.ceil((a+3.4)*2),g=h*2+1,_=Math.sin(t.yaw),v=Math.cos(t.yaw),y=new Float32Array((m*2+1)*g);for(let e=0;e<=m*2;e++){let r=e-m,a=Math.max(-3,Math.min(3,n(t.x+_*r,t.z+v*r)-i));for(let o=0;o<g;o++){let s=(o-h)/2,c=n(t.x+_*r+v*s,t.z+v*r-_*s)-i;y[e*g+o]=Math.max(a,Math.min(a+.9,c))}yield .05}for(let e=0;e<p.count;e++){let t=Math.max(0,Math.min(m*2-.001,p.getZ(e)+m)),n=Math.max(0,Math.min(g-1.001,p.getX(e)*2+h)),r=Math.floor(t),i=Math.floor(n),a=t-r,o=n-i,s=r*g+i;p.setY(e,p.getY(e)+(y[s]*(1-o)+y[s+1]*o)*(1-a)+(y[s+g]*(1-o)+y[s+g+1]*o)*a)}let b=new k(f,on());b.position.set(t.x,i,t.z),b.rotation.y=t.yaw,b.castShadow=b.receiveShadow=!0,b.matrixAutoUpdate=!1,b.updateMatrix(),b.name=`bridge`,e.mesh=b,r.add(b)}return{object:r,look(e){for(let t of o)t.near=(t.s.x-e.x)**2+(t.s.z-e.z)**2<tl*tl,t.mesh&&(t.mesh.visible=t.near)},work(e){for(;;){if(!c){let e=o.find(e=>e.near&&!e.mesh);if(!e)return!1;c=l(e)}if(c.next().done&&(c=null),performance.now()>e)return!0}},dispose(){r.removeFromParent();for(let e of o)e.mesh?.geometry.dispose()}}}var sl=new Set(`topiary.rosette_post.straw_ewe.basket_heap.osier_rack.grave_light.harvest_wagon.ogre_table.old_stone.skull_gate.hung_flock.coal_sacks.stone_sled.drying_sail.campfire.tent.well.field.market.banner.statue.rubble.ruin_wall.ember_brazier.war_banner.bone_totem.cage.fountain.cart.haystack.scarecrow.fence.pelt_rack.log_pile.dock.rowboat.fish_rack.scaffold.ore_cart.burrow_hut.web_wall.bandit_tent.barricade.loot_pile.iron_fence.angel_statue.thorn_wall.hedge.lamp_post.signpost.garden.steps.low_wall.alley_arch.yard_gate.tree_ring.tavern_table.boat.crane.worksite.f_wagon.f_ribs.f_raft.f_shrine.f_idol.f_asking.f_mound.f_bones.f_ribbons.f_hive.f_carved.f_cairn.f_bell.f_nest.f_notice`.split(`.`)),cl=new Set([...Object.keys(C),`training_dummy`,`archery_butt`,`weapon_rack`,`notice_board`,`barrels`,`crates`,`flower_bed`,`candle_cluster`,`cocoon`,`bone_pile`,`gravestone`,`bench`,`f_spill`,`f_cloak`,`f_trapdoor`,`f_strongbox`,`f_dugout`,`f_lookout`,`f_page`,`f_grave`,`f_bottle`,`f_basin`,`f_snare`,`f_herb`,`f_ore`,`f_fruit`,`f_rod`,`f_goat`,`f_dice`]),ll=new Set([`f_pennant`]),ul=420,dl=1700,fl=1650,pl=1e3,ml=210,hl=115,gl=(e,t)=>(e+128)*256+t+128,_l=e=>{let t=e-1;return 1+2.9*t*t*t+1.9*t*t},eu=e=>`${e.look??e.kind}:${e.seed}:${e.x.toFixed(2)}:${e.z.toFixed(2)}`,tu=e=>{let t=S[e.kind];return!t||t.k===`none`?{w:2.5,h:1}:{w:(t.k===`circle`?t.r:Math.max(t.hx,t.hz))*e.s,h:t.h}},nu=/wall|fence|hedge|stakes|barricade|_rail|hurdle|palisade/,ru=/tent|market|awning|yurt|hut|pavilion|sail|rack/,iu=.2,au=.3,ou=new Set([`log_pile`,`cord_wood`,`duckboard`,`felled`,`cut_stones`,`host_dump`]),su=.04,cu={dock:.35,jetty:.35,boardwalk:.35,stilt_house:-.55,stilt_hut:-.55,rowboat:-.3,boat:-.3,spring_head:-.06};function lu(e,t){if(e.y!==void 0)return{y:e.y,right:e.lean??0,front:e.tilt??0,foot:0};let n=e.lift??0,r=e.kind,i=cu[r];if(i!==void 0){let o=f(r),s=-1/0;for(let t of[0,o[3]*.8,o[2]*.8]){let n=a(e.x+Math.sin(e.yaw)*t,e.z+Math.cos(e.yaw)*t);n&&(s=Math.max(s,n.level))}if(s>t(e.x,e.z)-1.2&&s>-1/0)return{y:s+i+n,right:0,front:0,foot:0}}let o=n||r===`field`||nu.test(r)?null:fr(t,r,e.x,e.z,e.s);if(o){let t=Math.cos(e.yaw),n=Math.sin(e.yaw),i=ou.has(r)?{...o,y:o.y-su}:o;return{y:i.y,right:o.gx*t-o.gz*n,front:o.gx*n+o.gz*t,foot:0,lie:i}}if(!w(r)){let i=r===`field`?s(e.x,e.z,e.yaw,-4*e.s,4*e.s,-3.4*e.s,3.4*e.s,.55,t):l(e,t);return{...i,y:i.y+n,foot:0}}let c=Math.cos(e.yaw),u=Math.sin(e.yaw),d=S[r]?.k===`box`?1:e.s,p=f(r),m=p[0]*e.s*.88,h=p[1]*e.s*.88,g=p[2]*d*.88,_=p[3]*d*.88,v=(n,r)=>t(e.x+n*c+r*u,e.z-n*u+r*c);if(ru.test(r)){let r=s(e.x,e.z,e.yaw,m,h,g,_,iu,t);return{...r,y:r.y+n,foot:0}}let y=1/0,b=-1/0;for(let e of[m,0,h])for(let t of[g,0,_]){let n=v(e,t);y=Math.min(y,n),b=Math.max(b,n)}if(ea(r)<0)return{y:Math.min(y+.13,Math.max(y,v(0,0)-.25))+n,right:0,front:0,foot:0};let x=v(0,_+.6),C=Math.max(x,Math.min(b,x+au))+.03;return{y:C+n,right:0,front:0,foot:Math.max(0,C-y)}}function uu(e,t,n=null){let r=new Map,i=[],a=[],o=new Set,s={x:1,y:1,z:1},c=new P(1e9,0,0),l=new Map,u=t=>{let n=l.get(t);n&&(e.remove(n),l.delete(t))},d=0,f=B.trodden,p=r=>{let i=r.look??r.kind,{h:a}=tu(r);ia(r,s);let[c,u]=ll.has(r.kind)?[70,ul]:cl.has(r.kind)?[28,hl]:sl.has(r.kind)?[40,ml]:[70,a>8?fl:pl],f=n?.put(r,c,u);if(f)return o.add(f),d++,f;let p=lu(r,t),m=e.add(i,r.seed%ua[i].variants,r.x,p.y,r.z,r.yaw,s.x,s.y,s.z,c,u,1,p.lie??null);return!p.lie&&(p.right||p.front)&&(m.lean=p.right,m.tilt=p.front,e.pose(m,1,1,0,0)),p.foot>.12&&l.set(m,e.add(fa(`footing`,r.style??ra(_(r.x,r.z)??`hollowdown`)),ea(r.kind),r.x,p.y-.02,r.z,r.yaw,s.x,1,1,c,u)),o.add(m),d++,m},m=(e,t)=>{let n=new Map;for(let r of B.all())for(let i of r.structures(e,t))n.set(eu(i),i);return n},h=(t,r)=>{let i=m(t.cx,t.cz);for(let[s,c]of t.things){if(i.has(s))continue;t.things.delete(s),o.delete(c.t),d++;let l=a.findIndex(e=>e.t===c.t);if(l>=0&&a.splice(l,1),n?.drop(c.t),u(c.t),!r){e.remove(c.t);continue}let{w:f,h:p}=tu(c.b);c.t.quiet=!0,a.push({t:c.t,k:-(c.b.seed%100/160),dur:.8+Math.min(1.5,p*.05),up:!1,dusted:!1,w:f,h:p,tilt:(c.b.seed%7-3)*.06})}for(let[n,o]of i){if(t.things.has(n))continue;let i=p(o),{w:s,h:c}=tu(o);t.things.set(n,{b:o,t:i}),r&&(e.pose(i,.001,1e-4,0,0),i.quiet=!0,a.push({t:i,k:-(.2+o.seed%100/90),dur:.6+Math.min(1.4,c*.05),up:!0,dusted:!1,w:s,h:c,tilt:0}))}},g=t=>{for(let r of t.things.values()){o.delete(r.t),n?.drop(r.t),u(r.t),e.remove(r.t);let t=a.findIndex(e=>e.t===r.t);t>=0&&a.splice(t,1)}t.things.clear(),r.delete(gl(t.cx,t.cz)),d++},v=B.watch(e=>{if(!e){for(let e of r.values())h(e,!1);y.onYards?.();return}let t=r.get(gl(e.cx,e.cz));if(!t)return;let n=Math.hypot((t.cx+.5)*64-c.x,(t.cz+.5)*64-c.z)<700;h(t,n),y.onClear?.(t.cx,t.cz),y.onYards?.()}),y={standing:o,onDust:null,onClear:null,onYards:null,get version(){return d},free(e,t,n){let r=Math.floor(e/64),i=Math.floor(t/64);for(let a of B.all())if(a.clears){for(let o=-1;o<=1;o++)for(let s=-1;s<=1;s++)for(let c of a.clears(r+s,i+o))if((c.x-e)**2+(c.z-t)**2<(c.r+n)**2)return!1}return!0},look(e){if((e.x-c.x)**2+(e.z-c.z)**2<1024)return;c.copy(e);let t=Math.ceil(dl/64),n=Math.floor(e.x/64),a=Math.floor(e.z/64);for(let e of[...r.values()])(e.cx-n)**2+(e.cz-a)**2>(t+2)**2&&g(e);i.length=0;for(let e=-t;e<=t;e++)for(let o=-t;o<=t;o++)o*o+e*e<=t*t&&!r.has(gl(n+o,a+e))&&i.push(gl(n+o,a+e));i.sort((e,t)=>du(t,n,a)-du(e,n,a))},wants(e){let t=i[i.length-1];return t!==void 0&&Math.sqrt(du(t,Math.floor(c.x/64),Math.floor(c.z/64)))*64<e},work(e){for(;i.length;){let t=i.pop(),n={cx:Math.floor(t/256)-128,cz:t%256-128,things:new Map};if(r.set(t,n),h(n,!1),performance.now()>e)return i.length>0}return f!==B.trodden&&(f=B.trodden,y.onYards?.()),!1},update(t){let n=0;for(let r of a){if(r.k+=t/(r.k<0?1:r.dur),r.k>=0&&!r.dusted){r.dusted=!0;for(let e=0,t=Math.min(6,2+Math.floor(r.w*1.2));e<t;e++){let n=e/t*6.283+r.t.yaw;y.onDust?.(r.t.x+Math.sin(n)*r.w*.8,r.t.y+.3,r.t.z+Math.cos(n)*r.w*.8,.42+r.w*.13)}}if(r.k>=1)r.up?(e.pose(r.t,1,1,0,0),r.t.quiet=!1):e.remove(r.t),d++;else{if(r.k>0){if(r.up)e.pose(r.t,_l(r.k),.9+.1*I(0,.6,r.k),0,0);else{let t=r.k*r.k;e.pose(r.t,1-.25*t,1+.06*t,t*(r.h*r.t.sy*.95+1.5),r.tilt*t*2)}}a[n++]=r}}a.length=n},dispose(){v();for(let e of[...r.values()])g(e);i.length=a.length=0}};return y}var du=(e,t,n)=>(Math.floor(e/256)-128-t)**2+(e%256-128-n)**2,fu=new Set([`townhouse`,`fine_house`,`inn`,`guildhall`,`store`,`cottage`]),pu=new Set([`townhouse`,`fine_house`,`inn`,`guildhall`,`store`]),mu=12.4,hu=(e,t,n)=>{let{s:r}=e,i=Math.cos(r.yaw),a=Math.sin(r.yaw),o=t*r.s;return[r.x+o*i+n*a,r.z-o*a+n*i]},gu=e=>[Math.sin(e.s.yaw),Math.cos(e.s.yaw)];function _u(e){let[t,n]=gu(e),r=null,i=21;for(let a of D()){let o=a.s.x-e.s.x,s=a.s.z-e.s.z,c=Math.hypot(o,s);if(a===e||c>i||c<8)continue;let[l,u]=gu(a);(o*t+s*n)/c<.86||l*t+u*n>-.6||!fu.has(a.s.kind)||(r=a,i=c)}return r}function ed(e,t,n,r){let i=(n[0]+r[0])/2,a=(n[1]+r[1])/2;return{kind:e,look:t,x:i,z:a,y:Math.max(o(i,a),(o(n[0],n[1])+o(r[0],r[1]))/2),yaw:Math.atan2(-(r[1]-n[1]),r[0]-n[0]),s:Math.hypot(r[0]-n[0],r[1]-n[1])/mu}}function td(e){let{s:t,front:n}=e,r=e=>(t.seed>>e)%97/97,i=[],a=S[t.kind],s=a.k===`box`?a.hx:3,[c,l]=e.room.door;if(!fu.has(t.kind))return i;if(e.drop<.3&&t.kind!==`store`&&r(3)<.62){let[a,s]=hu(e,c+(c>0?-1:1)*(l/2+.62),(t.kind===`inn`?4.4:n)+.42);i.push({kind:`planter`,look:Math.floor(r(5)*3),x:a,y:o(a,s),z:s,yaw:t.yaw,s:.92})}if(r(4)<.34&&t.kind!==`inn`){let[a,o]=hu(e,(c>0?-1:1)*(s-.55),n+.04);i.push({kind:`ivy`,look:Math.floor(r(6)*2),x:a,y:e.y,z:o,yaw:t.yaw,s:t.kind===`cottage`?.62:.9})}let u=_u(e);if(u&&(t.x<u.s.x||_u(u)!==e)&&d((t.x+u.s.x)/2,(t.z+u.s.z)/2)<5){let a=pu.has(t.kind)&&pu.has(u.s.kind);if(a||r(7)<.4){let t=ed(a?`bunting`:`washing`,Math.floor(r(8)*2),hu(e,.4,n),hu(u,-.4,u.front));t.s>.45&&t.s<1.3&&i.push(t)}}return i}var nd=46,rd=74,id=30,ad=15,od=.06,sd=.22,cd=new Set([`desert`,`ash`,`ice`,`north`,`drake`]),ld=t=>t.home?t.look??sa[t.kind]?.[0]??null:e(t)&&!t.look?sa[t.kind]?.[0]??null:null;function ud(t,n){let r=new Map,i={x:1,y:1,z:1},a=si(n),o=null,s=1/0,c=1/0,l=e=>{let{s:n,y:r}=e.h,a=sa[n.kind]?.[1];a&&!e.inner&&(ia(n,i),e.inner=t.add(`home_rooms`,ca(`home_rooms`,a,e.look),n.x-+Math.cos(n.yaw)*i.x,r-od,n.z+Math.sin(n.yaw)*1*i.x,n.yaw,i.x,i.y,i.z,ad,id),e.hidden&&(e.inner.hide=-1))},u=e=>{e.inner&&=(t.remove(e.inner),null)},d={put(n,a,o){let c=n.home??e(n),l=ld(n);if(!c||!l)return null;ia(n,i);let u=n.seed%ua[l].variants,d=Math.cos(n.yaw),f=Math.sin(n.yaw),[p,m]=c.room.core??[0,0],h=c.y-od,g=[],_=ea(n.kind),v=t.add(l,u,n.x+p*i.x*d+m*f,h,n.z-p*i.x*f+m*d,n.yaw,i.x,i.y,i.z,a,o);if(_>=0&&c.low<h-.3&&g.push(t.add(fa(`footing`,n.style??`vale`),_,n.x,h-.02,n.z,n.yaw,i.x,1,1,a,o)),c.drop>sd){let e=c.room.door[0]*i.x,r=c.front+.2;g.push(t.add(fa(`steps`,n.style??`vale`),0,n.x+e*d+r*f,h+od,n.z-e*f+r*d,n.yaw,1,1,1,60,260))}let y=ei(n);if(y){let[e,r,a,o]=y,s=e*i.x;g.push(t.add(`home_trim`,ca(`home_trim`,`shop_sign`,a),n.x+s*d+r*f,h,n.z-s*f+r*d,n.yaw,o,o,o,40,130))}if(!n.home||n.style)for(let e of td(c))e.kind===`ivy`&&cd.has(n.style??``)||g.push(t.add(`home_trim`,ca(`home_trim`,e.kind,e.look),e.x,e.y,e.z,e.yaw,e.s,e.s,e.s,e.kind===`ivy`?24:40,150));return r.set(v,{h:c,shell:v,look:u,more:g,inner:null,hidden:!1}),s=1/0,v},drop(e){let n=r.get(e);if(n){o===n&&(o=null,a.done()),u(n);for(let e of n.more)t.remove(e);r.delete(e)}},update(e,{x:t,z:i},d){if(Math.abs(t-s)+Math.abs(i-c)>5){s=t,c=i;for(let e of r.values()){let n=Math.hypot(e.h.s.x-t,e.h.s.z-i);n<nd?l(e):n>rd&&u(e)}}if(o&&!re(o.h.s,o.h.room,t,i,.25)&&(a.back(o.shell),o=null),d||!o)for(let e of r.values()){let{s:r,room:s}=e.h,c=r.x-t,l=r.z-i;if(c*c+l*l>900)continue;!o&&e.inner?.mesh&&Math.abs(c)<8&&Math.abs(l)<8&&re(r,s,t,i,-.35)&&(o=e,a.away(e.shell));let u=!1;if(d&&e!==o)for(let e=1;e<=8&&!u;e++){let n=e/8;u=re(r,s,t+(d.x-t)*n,i+(d.z-i)*n,.5)}u!==e.hidden&&(e.hidden=u,e.inner&&(e.inner.hide=u?-1:id,n()))}a.update(e)},ceiling:(e,t)=>o===null?1/0:re(o.h.s,o.h.room,e,t,.1)?o.h.y+o.h.room.top:-1/0,dispose(){a.done();for(let e of[...r.keys()])d.drop(e)}};return d}var dd=V?{...es,...oo}:es,fd=158,pd=92,md=120,hd=4,gd=(e,t)=>(e+128)*256+t+128;function _d(e,t,n,r,i){let a=new Map,o=[],s=new P(1e9,0,0),c=0,l=(e,n)=>uo(t,e,n),u=(e,n)=>{let r=Math.max(e*64-s.x,0,s.x-(e+1)*64),i=Math.max(n*64-s.z,0,s.z-(n+1)*64),a=Math.sqrt(r*r+i*i);if(a>fd)return a;let o=Math.max(0,s.y-45-uo(t,(e+.5)*64,(n+.5)*64));return Math.sqrt(a*a+o*o)},d=t=>{if(t)for(let n of t)e.remove(n);return null},f=t=>{let n=[],a=i().near;for(let i of r(t.cx,t.cz)){let t=lo(i),r=lr(l,i.x,i.z,pr(i.kind,i.s));n.push(e.add(i.kind,i.seed,i.x,r.y-.05,i.z,i.yaw,i.s,i.s,i.s,aa(i.kind,i.s)[0]*a,t||md,.88+(i.seed>>8)%48/200,r,ur(r,i.h>5)))}t.trees=n},p=(t,n)=>{let r=[],a=i().dress;for(let[t,i]of n.entries())if(t*.618%1<a){let t=lr(l,i.x,i.z,Math.max(.4,.7*i.s));r.push(e.add(i.kind,i.seed,i.x,t.y-.03,i.z,i.yaw,i.s,i.s,i.s,24,60+30*Math.min(1,i.s),.88+i.seed%48/200,t))}t.dress=r};return{get count(){return a.size},get waiting(){return o.length>0||c>0},look(e){s.copy(e);let t=Math.ceil(fd/64),n=Math.floor(e.x/64),r=Math.floor(e.z/64);for(let[e,t]of a){let n=u(t.cx,t.cz);t.dress&&n>116&&(t.dress=d(t.dress)),n>182&&(t.trees=d(t.trees),t.gone=!0,a.delete(e))}o.length=0;for(let e=-t;e<=t;e++)for(let i=-t;i<=t;i++){let t=n+i,s=r+e,c=u(t,s);if(c>fd||t<-80||s<-80||t>=80||s>=80)continue;let l=a.get(gd(t,s));l||a.set(gd(t,s),l={cx:t,cz:s,trees:null,dress:null,asked:0,gone:!1});let d=!l.dress&&c<pd;(!l.trees&&!l.asked||d&&l.asked<2)&&o.push({c:l,dress:d,d:c})}o.sort((e,t)=>t.d-e.d)},order(){for(;o.length&&c<hd;){let{c:e,dress:t}=o.pop();e.gone||(e.asked=t?2:1,c++,n.ask({k:`cell`,cx:e.cx,cz:e.cz,dress:t},n=>{c--,(t||e.asked===1)&&(e.asked=0),n.ground&&te(e.cx,e.cz,n.ground),e.gone||(e.trees||f(e),n.dress&&!e.dress&&p(e,n.dress))}))}return o.length>0||c>0},stir(e,t){let n=a.get(gd(e,t));if(!n)return;let r=n.dress!==null;n.trees=d(n.trees),n.dress=d(n.dress),o.push({c:n,dress:r,d:0})},dispose(){for(let e of a.values())d(e.trees),d(e.dress);a.clear(),o.length=0}}}var ef=312,J=40,tf=900,nf=`
uniform float uTime;
float h2( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float n2( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( h2( i ), h2( i + vec2( 1, 0 ) ), f.x ), mix( h2( i + vec2( 0, 1 ) ), h2( i + vec2( 1, 1 ) ), f.x ), f.y ); }
// Round on top, sharp where two heaps meet.
float lump( vec2 p ) { float v = abs( n2( p ) * 2.0 - 1.0 ); return v * ( 2.0 - v ); }
vec2 drift( vec2 w ) { return w + vec2( uTime * 1.3, uTime * 0.5 ); }
float broad( vec2 w ) { vec2 p = drift( w ); p += 60.0 * vec2( n2( p / 310.0 + 3.0 ), n2( p / 310.0 + 9.0 ) ); return lump( p / 330.0 ) * 0.58 + lump( p / 150.0 + 7.3 ) * 0.42; }
`,rf=`
attribute vec2 aRoom; // how much of the clouds is here, metres of air under them
varying vec3 vAt;
varying vec2 vRoom;
varying float vHeap;
varying vec2 vLean;
${nf}
void main() {
  vec4 w = modelMatrix * vec4( position, 1.0 );
  float tall = ${46 .toFixed(1)} * smoothstep( 0.1, 0.8, aRoom.x );
  vHeap = broad( w.xz );
  vLean = ( vec2( broad( w.xz + vec2( 30.0, 0.0 ) ), broad( w.xz + vec2( 0.0, 30.0 ) ) ) - vHeap ) * tall / 30.0;
  w.y += ( vHeap - 0.45 ) * tall;
  vAt = w.xyz; vRoom = vec2( aRoom.x, aRoom.y + w.y - ${ef.toFixed(1)} );
  vec4 mv = viewMatrix * w;
  gl_Position = projectionMatrix * mv;
  float d = - mv.z;
  if ( d > 300.0 ) { float z0 = ( - projectionMatrix[2][2] * 300.0 + projectionMatrix[3][2] ) / 300.0; gl_Position.z = gl_Position.w * ( z0 + ( 0.99999 - z0 ) * min( 1.0, log( d / 300.0 ) / 4.1 ) ); }
}`,af=`
varying vec3 vAt;
varying vec2 vRoom;
varying float vHeap;
varying vec2 vLean;
uniform vec3 uLight, uShade, uSunDir, uSunCol, uFog;
uniform float uVeil;
${ie}
${nf}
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
}`;function of(e){let t=new F;t.name=`cloudsea`;let n=Math.floor(10240/J)+1,r=[];for(let t=0;t<n;t++)for(let i=0;i<n;i++)e.region(-5120+i*J,-5120+t*J)===`stormcrown`&&r.push(i,t);if(!r.length)return{object:t,within:0,over:()=>0,update(){},dispose(){}};let i=n,a=0,o=n,s=0,c=Math.ceil(tf/J);for(let e=0;e<r.length;e+=2)i=Math.min(i,r[e]-c),a=Math.max(a,r[e]+c),o=Math.min(o,r[e+1]-c),s=Math.max(s,r[e+1]+c);i=Math.max(0,i),o=Math.max(0,o),a=Math.min(256,a),s=Math.min(256,s);let l=a-i+1,u=s-o+1,d=new Float32Array(l*u).fill(1e6),f=new Float32Array(l*u*3),p=new Float32Array(l*u*2),m=[];for(let e=0;e<r.length;e+=2)d[(r[e+1]-o)*l+r[e]-i]=0;let h=(e,t,n)=>{d[t]+n<d[e]&&(d[e]=d[t]+n)};for(let e=1;e<u;e++)for(let t=1;t<l-1;t++){let n=e*l+t;h(n,n-1,1),h(n,n-l,1),h(n,n-l-1,1.41),h(n,n-l+1,1.41)}for(let e=u-2;e>=0;e--)for(let t=l-2;t>0;t--){let n=e*l+t;h(n,n+1,1),h(n,n+l,1),h(n,n+l+1,1.41),h(n,n+l-1,1.41)}for(let t=0;t<u;t++)for(let n=0;n<l;n++){let r=t*l+n,a=-5120+(i+n)*J,s=-5120+(o+t)*J;f.set([a,0,s],r*3),p[r*2]=1-I(100,tf,d[r]*J),p[r*2+1]=ef-uo(e,a,s),n>0&&t>0&&Math.max(p[r*2],p[(r-1)*2],p[(r-l)*2],p[(r-l-1)*2])>.05&&m.push(r-l-1,r,r-l,r-l-1,r-1,r)}let g=new N;g.setAttribute(`position`,new M(f,3)),g.setAttribute(`aRoom`,new M(p,2)),g.setIndex(m),g.computeBoundingSphere();let _={uTime:H.uTime,uHaze:H.uHaze,uHazeSun:H.uHazeSun,uHazeDir:H.uHazeDir,uSunDir:U.uSunDir,uSunCol:U.uSunCol,uLight:{value:new A},uShade:{value:new A},uFog:{value:new A}},v=[0,1].map(e=>{let n=new k(g,new z({name:`continent-cloudsea`,vertexShader:rf,fragmentShader:af,defines:e?{VEIL:1}:{},transparent:!0,depthWrite:!e,side:2,uniforms:_}));return n.position.y=ef+e*34,n.matrixAutoUpdate=!1,n.updateMatrix(),t.add(n),n}),y=null,b=0;return{object:t,get within(){return b},over(e,t){let n=Math.round((e+5120)/J)-i,r=Math.round((t+5120)/J)-o;return n<0||r<0||n>=l||r>=u?0:I(.02,.2,p[(r*l+n)*2])},update(e,t,n,r){_.uLight.value.copy(t),_.uShade.value.copy(n),_.uFog.value.copy(r).convertLinearToSRGB();let a=e.y>332;a!==y&&(y=a,v.forEach((e,t)=>{e.renderOrder=a?3+t*.1:3.5-t*.1}));let s=Math.round((e.x+5120)/J)-i,c=Math.round((e.z+5120)/J)-o,d=c*l+s;b=s<0||c<0||s>=l||c>=u?0:I(.3,.8,p[d*2])*I(4,40,p[d*2+1])*(1-I(14,40,Math.abs(e.y-ef)))},dispose(){t.removeFromParent(),g.dispose();for(let e of v)e.material.dispose()}}}var sf=[{reach:64,cover:V?.7:.35,dress:.35,green:9e4,near:.5,cards:430,groves:1700,things:[.36,.55]},{reach:74,cover:.65,dress:.65,green:V?24e4:2e5,near:.65,cards:590,groves:2300,things:[.62,.75]},{reach:88,cover:1,dress:1,green:V?56e4:3e5,near:.8,cards:760,groves:3e3,things:[1,1]},{reach:104,cover:1,dress:1,green:V?9e5:62e4,near:1,cards:900,groves:3800,things:[1.2,1]}],Y=192,cf=22,X=[...new Set(Object.values(dd).flatMap(e=>e.map(e=>e.id)))],lf=new Map(X.map(e=>[e,Math.max(...Object.values(dd).flatMap(t=>t.filter(t=>t.id===e).map(e=>e.n)))])),uf=3,df=X.length*uf,ff=new Map(Object.entries(co).map(([e,t])=>[e,t.map(e=>new A(e))])),pf=V?X.indexOf(`flowers`):-1,mf={stones:{slot:X.indexOf(`pebbles`),dark:new A(`#6c685e`),light:new A(`#aca598`)},rushes:{slot:X.indexOf(`reeds`),dark:new A(`#58652f`),light:new A(`#a7a159`)}},hf=new Set([`hollowdown`,`sallowfen`,`elderwood`,`skerrow`,`dawnreach`,`highmarch`,`jadewater`,`amberveldt`]),gf=new Map;for(let[e,t]of Object.entries(dd))gf.set(e,t.map((e,t)=>({slot:X.indexOf(e.id),share:e.n/lf.get(e.id),dark:new A(e.tint[0]),light:new A(e.tint[1]),bloom:(e.bloom??[`#e8e0d0`]).map(e=>new A(e)),ground:e.ground??0,patch:e.patch??0,patchM:e.patchM??8,salt:60+t*5})));var _f={uPatchH:{value:null},uPatchC:{value:null},uPatchK:{value:null},uPatchAt:{value:new le(1e6,1e6,Y,1/Y)}};function ep(e,t){let n=new Float32Array(9409),r=new Uint8Array(37636),i=new Uint8Array(9604*df),a=new Float32Array(X.length),o=new Float32Array(X.length),s=g(),c=new Float32Array(2401),l=new Uint8Array(2401),d=(e,t)=>(e.minFilter=e.magFilter=t,e.needsUpdate=!0,e),f=new Float32Array(9409),p=new Uint8Array(r.length),m=new Uint8Array(i.length),h=d(new et(f,97,97,en,it),_n),v=d(new et(p,97,97,rr),dt),y=d(new _e(m,49,49,df),dt);_f.uPatchH.value=h,_f.uPatchC.value=v,_f.uPatchK.value=y;let b=_f.uPatchAt.value;b.set(1e6,1e6,Y,1/Y);let x=null,S=1e7,C=1e7,w=0,T=!1;function*E(a,d){let f=Math.round((a-Y/2)/4)*4,p=Math.round((d-Y/2)/4)*4,m=pa(0),h=9604;for(let i=0;i<97;i++){for(let a=0;a<97;a++){let o=f+a*2,s=p+i*2,c=Math.floor((o-go)/m),l=Math.floor((s-go)/m),u=t.arrays(ha(0,c,l)),d=i*97+a;if(u){let e=((s-go)/2-l*64)*65+(o-go)/2-c*64,t=u.n[e*4]/32767,i=u.n[e*4+1]/32767,a=Math.sqrt(Math.max(0,1-t*t-i*i));n[d]=u.h[e*2];for(let t=0;t<3;t++)r[d*4+t]=u.tone[e*4+t];r[d*4+3]=255*I(.7,.82,a)*(1-.92*(u.more[e*4]/255))}else n[d]=e.height(o,s),r[d*4]=r[d*4+1]=r[d*4+2]=90,r[d*4+3]=255}i%8==7&&(yield .2)}i.fill(0),o.fill(0),c.fill(-9),yield .25;for(let t=0;t<49;t++){for(let n=0;n<49;n++){let r=f+n*4,a=p+t*4,d=(t*49+n)*4,m=e.water(r,a),g=m?m.kind===`lava`?4:m.depth:-1;e.biomes(r,a,s);let v=V?_(r,a):null,y=v?ff.get(v):void 0;for(let e=0;e<3;e++){let t=e===0?s.wa:e===1?s.wb:s.wc,n=e===0?s.a:e===1?s.b:s.c;if(!(t<.02))for(let e of gf.get(n)){let n=u(r,a,e.patchM,e.salt),s=e.share*t*I(e.patch*.62-.14,e.patch*.62+.14,n+(1-e.patch)*.3),c=e.slot*uf*h+d,l=c+h,f=l+h,p=i[c+3]/255+s,m=p>0?s/p:1;np(i,c,e.dark,m),i[c+3]=Math.min(255,p*255),np(i,l,e.light,m),i[l+3]=i[l+3]+(e.ground*255-i[l+3])*m;let g=y&&e.slot===pf?y:e.bloom;m>=.5&&np(i,f,g[Math.floor(u(r,a,9,e.salt+3)*1.6*g.length)%g.length],1),o[e.slot]=Math.max(o[e.slot],s)}}V&&m&&(m.kind===`sea`||m.kind===`lake`||m.kind===`river`)&&(c[t*49+n]=g,l[t*49+n]=m.kind===`sea`?0:1);let b=Math.max(0,Math.min(255,128+g*64));for(let e=0;e<X.length;e++)i[(e*uf+2)*h+d+3]=b}yield .3+.7*t/49}if(V)for(let e=1;e<48;e++)for(let t=1;t<48;t++){let n=e*49+t,r=c[n]<0,a=r?-1:n;for(let e of[n-1,n+1,n-49,n+49])c[e]<0?r=!0:a=e;if(!r||a<0)continue;let s=f+t*4,d=p+e*4,m=_(s,d),g=(e,t)=>{let r=e.slot*uf*h+n*4,a=i[r+3]/255;if(t<=a)return;let s=1-a/t;np(i,r,e.dark,s),np(i,r+h,e.light,s),i[r+3]=t*255,i[r+h+3]=i[r+h+3]+(80-i[r+h+3])*s,o[e.slot]=Math.max(o[e.slot],t)};g(mf.stones,.5+.5*u(s,d,11,71)),l[a]&&m&&hf.has(m)&&g(mf.rushes,.7*I(.5,.7,u(s,d,17,72)))}return{x0:f,z0:p}}let D={there:a,get version(){return w},update(e,t){S=e,C=t,!x&&(T||Math.abs(b.x+Y/2-e)>cf||Math.abs(b.y+Y/2-t)>cf)&&(T=!1,x=E(e,t))},work(e){for(;x;){let t=x.next();if(t.done&&(f.set(n),p.set(r),m.set(i),h.needsUpdate=v.needsUpdate=y.needsUpdate=!0,a.set(o),b.set(t.value.x0,t.value.z0,Y,1/Y),w++,x=null,V&&tn(h,v,new le(b.x,b.y,b.w,b.w),2,!0),D.update(S,C)),performance.now()>e)return!0}return!1},stale(){T=!0},dispose(){ar(),h.dispose(),v.dispose(),y.dispose(),_f.uPatchH.value=_f.uPatchC.value=_f.uPatchK.value=null}};return D}var tp=e=>Math.sqrt(Math.max(0,e))*255;function np(e,t,n,r){e[t]=e[t]+(tp(n.r)-e[t])*r,e[t+1]=e[t+1]+(tp(n.g)-e[t+1])*r,e[t+2]=e[t+2]+(tp(n.b)-e[t+2])*r}var rp={value:new or},ip=new Set([`lawn`,`grass`,`turfgrass`,`tallgrass`,`plumes`]),ap={full:[62,0],near:[62,4],mid:[62,5],low:[62,6],wide:[132,1],lawn:[30,2],yard:[84,3]},op=7600,sp={full:[0,30.5],near:[0,19],mid:[14,30.5],low:[0,24],wide:[18,63],lawn:[0,14.6],yard:[6,41.5]},cp=new Set([`pebbles`,`moss`,`glowcaps`]),lp=new Set([`tallgrass`,`plumes`,`heather`,`fern`,`reeds`,`flowers`,`bells`,`spires`,`grass`]),up={reeds:[-.35,.7],seagrass:[-.1,1.6],...V?{pebbles:[-9,.3]}:{}},dp={lawn:[.75,1.4],grass:[.8,1.7],turfgrass:[.8,1.5],tallgrass:[.65,1.6],plumes:[.7,1.4],flowers:[.65,1.35],bells:[.8,1.4],spires:[.8,1.5],fern:[.8,1.9],heather:[.7,1.4],reeds:[.85,1.5],moss:[.8,2.1],clover:[.9,1.9],litter:[.7,1.5],pebbles:[.6,2.4],thornweed:[.7,1.5],cinderweed:[.7,1.6],seagrass:[.6,1.2],glowcaps:[.8,1.7]},fp=`#ff00ff`,pp=`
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
${V?`
uniform sampler2DArray uSurfTint;
uniform vec4 uGrass;
uniform float uGrassy;
/** Stones are dark where water has been over them. */
uniform float uStony;
uniform vec2 uBlades;
/** What share of the kind may stand. Whoever comes early in the list is there wherever little grows, so a kind that is rare here costs little. */
uniform float uKeep;
${is}
${gi}
vec2 awayFrom( vec2 p ) { vec2 g = vec2( feetAt( p + vec2( 0.5, 0.0 ) ).x - feetAt( p - vec2( 0.5, 0.0 ) ).x, feetAt( p + vec2( 0.0, 0.5 ) ).x - feetAt( p - vec2( 0.0, 0.5 ) ).x ); return g / max( length( g ), 0.05 ); }
/** Everything that grows in a country grows thicker round trunks and rocks, below them more than above, and along the foot of walls. Back comes how gladly; below nothing for whoever has been moved to a wall. */
float gather( inout vec2 p, float dice ) {
  vec3 f = feetAt( p );
  if ( f.y > 0.3 && f.x < 3.2 ) { vec2 g = awayFrom( p ); p -= g * ( f.x - 1.7 * ( 0.04 + 0.96 * clamp( f.x / 3.2, 0.0, 1.0 ) ) ); return 1.0 + clamp( ( coverH( p - g * 0.6 ) - coverH( p + g * 0.9 ) ) * 1.1, -0.45, 0.75 ); }
  if ( f.y <= 0.3 && f.x < 1.7 && dice < 0.6 ) { p -= awayFrom( p ) * ( f.x - 0.08 - 0.3 * dice ); return -1.0; }
  return 0.0;
}
`:``}
`,mp=`
{
  vec2 b = instanceMatrix[3].xz;
  b += floor( ( uCover - b ) / TILE + 0.5 ) * TILE;
  ${V?`float glad = gather( b, cHash( floor( b * 6.0 ) + 2.5 ) );`:``}
  vec2 q = ( b - uPatchAt.xy ) * uPatchAt.w, k = ( q * ${48 .toFixed(1)} + 0.5 ) / ${49 .toFixed(1)};
  vec4 dark = textureLod( uPatchK, vec3( k, SLOT ), 0.0 ), light = textureLod( uPatchK, vec3( k, SLOT + 1.0 ), 0.0 ), petal = textureLod( uPatchK, vec3( k, SLOT + 2.0 ), 0.0 );
  vec4 soil = textureLod( uPatchC, ( q * ${96 .toFixed(1)} + 0.5 ) / ${97 .toFixed(1)}, 0.0 ), way = textureLod( uNear, ( b - uNearAt.xy ) * uNearAt.w, 0.0 );
  float r = ${V?`instanceMatrix[3].y`:`cHash( floor( b * 5.0 ) + 0.5 )`}, dice = cHash( floor( b * 7.0 ) + 9.5 ), deep = ( petal.a * 255.0 - 128.0 ) / 64.0, d = length( b - uCover );
  float alive = ${V?`clamp( ( ( dark.a * 1.02 - 0.004 ) * ( 1.0 + 1.3 * max( glad, 0.0 ) + step( glad, -0.5 ) ) * uKeep - r ) * 30.0, 0.0, 1.0 )`:`step( r, ( dark.a * 1.02 - 0.004 ) )`} * step( dice, soil.a * 1.1 ) * step( WET.x, deep ) * step( deep, WET.y );
  float road = ( 1.0 - way.r ) * 8.0;
  ${V?`vec4 drift = textureLod( uSurfTint, vec3( b / 31.0, ${rt.indexOf(`earth`)}.0 ), 1.0 ); vec3 foot = feetAt( b );
  way = textureLod( uNear, ( b + ( vec2( drift.a, drift.g ) - 0.5 ) * 2.0 - uNearAt.xy ) * uNearAt.w, 0.0 ); road = ( 1.0 - way.r ) * 8.0;
  float worn = max( wayShare( road, drift.a ), smoothstep( 0.12, 0.78, way.g ) );
  // Between the stones of a street nothing gets up again; only right against a wall nobody treads on it.
  alive *= 1.0 - step( 0.4, way.g ) * step( 0.5, way.b ) * step( 0.4, foot.x );
  alive *= step( 0.05, foot.x ) * step( foot.z, 0.35 ) * ( glad < -0.5 ? step( wayShare( road, drift.a ), 0.6 ) * 0.85 : step( cHash( floor( b * 5.0 ) + 0.5 ) * 0.8 + 0.12, 1.0 - worn ) * ( 1.0 - 0.4 * worn ) * ( 1.0 + 0.25 * glad ) );`:`alive *= step( way.g, 0.36 + 0.1 * dice ) * step( 2.7 + r * 0.8, road );`}
  alive *= step( 0.0, q.x ) * step( q.x, 1.0 ) * step( 0.0, q.y ) * step( q.y, 1.0 );
  ${V?`d /= uBlades.y;`:``}
  // One tuft sinks where the other comes up, in the same place.
  if ( uWideCrop > 5.5 ) alive *= 1.0 - smoothstep( 16.5, 24.0, d );
  else if ( uWideCrop > 4.5 ) alive *= smoothstep( 14.0, 18.0, d ) * ( 1.0 - smoothstep( 23.0, 30.5, d ) );
  else if ( uWideCrop > 3.5 ) alive *= 1.0 - smoothstep( 15.0, 19.0, d );
  else if ( uWideCrop > 2.5 ) alive *= smoothstep( 7.0, 13.0, d ) * ( 1.0 - smoothstep( 31.0, 41.5, d ) );
  else if ( uWideCrop > 1.5 ) alive *= 1.0 - smoothstep( 10.5, 14.6, d );
  else if ( uWideCrop > 0.5 ) {
    // Where the full crop ends, fewer and larger ones carry it on.
    float keep = smoothstep( 19.0, 27.0, d ) * ( 1.0 - smoothstep( 44.0, 63.0, d ) ), size = 1.35 + 0.35 * dice;
    // Each one grows as he comes closer and sinks again behind him: none is there all at once.
    alive *= ${V?`smoothstep( 0.0, 0.16, keep - dice * 0.84 )`:`step( dice, keep )`} * size;
  } else {
    // Shrink toward the edge of the tile, so nothing pops in.
    alive *= 1.0 - smoothstep( 23.0, 30.5, d );
  }
  ${V?`// Along water the stones are larger ones.
  alive *= 1.0 + uStony * 1.9 * dice * dice * smoothstep( -0.75, -0.2, deep );`:``}
  vSpot = vec3( b, alive );
  vPos = vec3( b.x, coverH( b ), b.y );
  float shade = cHash( floor( b * 3.0 ) + 4.5 );
  vec3 paint = mix( dark.rgb * dark.rgb, light.rgb * light.rgb, shade * 0.7 + 0.3 * cHash( floor( b * 0.16 ) ) );
  paint = mix( paint, soil.rgb * soil.rgb * ( 1.05 + 0.3 * shade ), ${V?`max( light.a, uGrassy * 0.42 )`:`light.a`} );
  ${V?`paint *= 1.0 - 0.42 * uStony * smoothstep( -0.42, -0.06, deep );
  {
    float off = max( foot.x, 0.0 ), wide = textureLod( uSurfTint, vec3( b.yx / 97.0 + 0.37, ${rt.indexOf(`stone`)}.0 ), 1.0 ).a; paint *= ( 1.0 - 0.34 * exp( - off * 4.2 ) - 0.18 * exp( - off * 1.1 ) ) * mix( 1.0, 0.78 + 0.44 * wide, uGrassy );
    // Pale at the tips where the wind goes over it.
    float up = smoothstep( 0.05, 0.34, position.y ), gust = smoothstep( 0.35, 1.0, sin( dot( b, vec2( 0.21, 0.09 ) ) - uTime * 1.1 + cHash( floor( b * 0.08 ) ) * 3.0 ) ) * smoothstep( 1.0, 2.0, uGrass.z );
    paint = mix( paint, paint * vec3( 1.55, 1.38, 1.02 ) + vec3( 0.03, 0.03, 0.012 ), up * uGrassy * ( uGrass.w * 0.6 + gust * 0.5 ) );
  }`:``}
  if ( color.r > 0.55 && color.g < 0.12 && color.b > 0.55 ) vColor.rgb = petal.rgb * petal.rgb * color.r;
  else if ( min( color.r, min( color.g, color.b ) ) > 0.28 ) vColor.rgb = color.rgb * paint;
  else vColor.rgb = color.rgb;
  vCoverPetal = petal.rgb;
}
`;function hp(e){let t=new F,n=new hr,r=[],i=[];t.name=`foliage`;let a=new nt,o=new ln,s=new P(0,1,0),c=new P,l=new P,u=new Map;X.forEach((e,t)=>{for(let n of e===`lawn`?[`lawn`,`yard`]:lp.has(e)?V?[`near`,`mid`,`wide`]:[`full`,`wide`]:[V?`low`:`full`])i.push({slot:t,wide:n})});let d=1,f=!1,p=(e,n)=>{let i=X[e],[d,f]=ap[n],p=n===`lawn`?ao:n===`yard`?op:Math.round(lf.get(i)*(n===`wide`?1.5:1)),m=O(31337+e*97+(f>3?0:f)*11),[h,g]=dp[i],_={value:1},[v,y]=up[i]??[-9,.02],b=new le(d,v,y,e*3),x=nr({key:`continent-cover`,leafy:!0,patch:e=>{Object.assign(e.uniforms,_f,{uCover:rp,uNear:W.uNear,uNearAt:W.uNearAt,uCrop:{value:b},uWideCrop:{value:f}},V?{uKeep:_,uStony:{value:+!!cp.has(i)},...pi,...oe,uGrass:mn.uGrass,uGrassy:{value:i===`plumes`?.45:i===`tallgrass`?.75:+!!ip.has(i)}}:{}),V&&(e.fragmentShader=e.fragmentShader.replace(`#include <normal_fragment_begin>`,`float faceDirection = 1.0; vec3 normal = normalize( vNormal ); vec3 nonPerturbedNormal = normal;`)),e.vertexShader=e.vertexShader.replace(`void main() {`,`${pp}
vec3 vCoverPetal;
void main() {`).replace(`#include <color_vertex>`,`#include <color_vertex>
${mp}`).replace(`vTex = aTex; vTexN = aTexN;`,`vTex = aTex; vTexN = aTexN; if ( aTexN.w > ${(ft-.5).toFixed(1)} ) vTexN.xyz = max( vCoverPetal * 127.0, vec3( 1.0 ) );`).replace(`#include <project_vertex>`,`vec3 wpos = mat3( instanceMatrix ) * transformed * vSpot.z${V?` * vec3( uBlades.x, mix( 1.0, uGrass.x, uGrassy ), uBlades.x )`:``} + vPos;
vec4 mvPosition = viewMatrix * vec4( wpos, 1.0 );
gl_Position = projectionMatrix * mvPosition;`).replace(`#include <worldpos_vertex>`,`vec4 worldPosition = vec4( wpos, 1.0 );`).replace(`vec3 wp = ( modelMatrix * instanceMatrix * vec4( transformed, 1.0 ) ).xyz;`,`vec3 wp = vPos + transformed;`)}});V&&(x.side=2);let S=V&&(n===`yard`||n===`wide`||n===`mid`),C=`${i}${S?`:far`:``}`,w=u.get(C);w||(w=j(la(i,fp,S)),u.set(C,w));let T=new Float32Array(p*16);for(let e=0;e<p;e++)a.compose(c.set((m()-.5)*d,0,(m()-.5)*d),o.setFromAxisAngle(s,m()*6.283),l.setScalar(h+(g-h)*m()**1.5)).toArray(T,e*16);let E=dr(w,x,T,d,...sp[n]);E.mesh.name=`cover-${i}`,t.add(E.mesh),r.push({crop:E,mat:x,n:p,slot:e,keep:_,tris:(w.index?.count??w.getAttribute(`position`).count)/3,blades:V&&!cp.has(i),lawn:i===`lawn`,twin:n===`mid`})};return{object:t,update(a,o,s,c,l){if(rp.value.set(a,o),n.look(a,o,l),t.visible=s>.01,!t.visible)return;for(let t=0;t<i.length;t++)if(e.there[i[t].slot]>.02){let e=i.splice(t,1)[0];p(e.slot,e.wide);break}let u=0,m=0,h=t=>{let n=e.there[t.slot];return n<=.02?0:V?Math.min(1,n*1.9):1};for(let e of r)e.lawn?m+=e.n*e.tris*h(e):e.twin||(u+=e.n*e.tris*h(e));let g=Math.min(1,Math.max(c*.3,c-m)/Math.max(1,u));f?d+=(g-d)*(d>g?.08:.02):(d=g,f=!0);for(let e of r){let t=s*(e.lawn?Math.min(1,c*.7/Math.max(1,m)):d)*(e.blades?cn():1);e.keep.value=t,e.crop.show(Math.round(e.n*h(e)*t),n)}},ripen(){for(let t=i.length-1;t>=0;t--)if(e.there[i[t].slot]>.02){let e=i.splice(t,1)[0];p(e.slot,e.wide)}f=!1},dispose(){t.removeFromParent();for(let e of r)e.crop.mesh.dispose(),e.mat.dispose();for(let e of u.values())e.dispose()}}}var gp=128,_p=16,em=2048,tm=[.06,.66,1.3],nm=tm.length,rm=Math.floor(256/nm),im=`
in vec3 aFx, aTex; in vec4 aTexN;
#ifdef TINTED
in vec3 aTint;
#endif
out vec3 vN, vC, vTex, vP; out vec4 vTexN;
void main() {
  vN = normalize( mat3( viewMatrix ) * normal ); vC = color; vTex = aTex; vTexN = aTexN; vP = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,am=`
in vec3 vN, vC, vTex, vP; in vec4 vTexN;
layout( location = 0 ) out vec4 oColour;
layout( location = 1 ) out vec4 oNormal;
vec3 vViewPosition = vec3( 0.0 );
${V?`uniform vec4 uPaint;`:``}
${ae}
void main() {
  vec3 c = vC;
  if ( vTexN.w > 0.5 && dot( vTexN.xyz, vTexN.xyz ) > 100.0 ) {
    if ( vTexN.w > CARDS_FROM ) { vec3 k = cardAt( vTex ); if ( k.y < 0.0 ) discard; c *= k.x; if ( vTexN.w > CARDS_FROM + 1.0 ) { vec3 b = vTexN.xyz / 127.0; c = mix( c, b * b * ( 0.35 + 0.5 * k.x ), k.z ); } }
    else { Surf f = surfRound( int( vTexN.w - 0.5 ), vTex, vTexN.xyz, 1.0 ); c *= f.tint * f.open; }
  }
  // Square roots, or everything dark would be one of ten steps.
  oColour = vec4( sqrt( clamp( c, 0.0, 1.0 ) ), 1.0 );
  oNormal = vec4( normalize( vN ) * 0.5 + 0.5, 1.0 );
}`,om=(e,t)=>{let n=oa(e);return n?n.build(t%n.variants,2):da[e](t)};function sm(e){let t=new ce(em,em,{count:2,depthBuffer:!0,generateMipmaps:!1,minFilter:pt,magFilter:dt});for(let e of t.textures)e.minFilter=pt,e.colorSpace=``;let n=new Float32Array(rm*4),r=new et(n,rm,1,rr,it);r.needsUpdate=!0;let i=new z({glslVersion:se,vertexShader:im,fragmentShader:am,vertexColors:!0,defines:{CARDS_FROM:e.toFixed(1)},uniforms:{...fn}}),a=new dn,o=new an(-1,1,1,-1,.1,400),s=new k(new N,i);s.frustumCulled=!1,a.add(s),a.matrixWorldAutoUpdate=!0;let c=new Map,l=Array(rm).fill(null),u=[],d=[],f=null,p=0,m=0,h=new le,g=new le,_=new A,v=(e,t)=>{let n=c.get(e);return n||(n={slot:-1,half:1,mid:0,used:p,key:e},c.set(e,n),u.push({p:n,make:t})),n.used=p,n};function*y(e,t){let n=ua[e].build(t,1);yield 0;let r=ct(n,160);for(let e=r();;e=r()){if(e)return e;yield 0}}function*b(e){let t=O(911),n=he(!1),r=ro(e),i=r.reduce((e,t)=>e+t[1],0);for(let e=0;e<9;e++){let a=t()*i,o=r[0];for(let e of r){if(a<e[1]){o=e;break}a-=e[1]}let s=e*2.39996+t()*.6,c=13*Math.sqrt((e+.3)/9)*.86;pe(n,om(o[0],Math.floor(t()*3)),{p:[Math.sin(s)*c,-.4,Math.cos(s)*c],yaw:t()*6.283,scale:o[2]*(.6+.58*t()**.8)}),yield 0}return n.build(!1)}let x=()=>{for(let e=0;e<rm;e++)if(!l[e])return e;let e=0;for(let t=1;t<rm;t++)l[t].used<l[e].used&&(e=t);let t=l[e];return t.used>=p?-1:(t.slot=-1,c.delete(t.key),l[e]=null,e)},S={uniforms:{uSheet:{value:t.textures[0]},uSheetN:{value:t.textures[1]},uFrames:{value:r}},onReady:null,get made(){return m},get waiting(){return d.length>0&&!f&&!u.length},tree:(e,t)=>{let n=t%Math.min(2,ua[e].variants);return v(`${e}:${n}`,()=>y(e,n))},grove:e=>v(`grove-${e}`,()=>b(e)),tick(){p++},touch(e){e.used=p},work(e){for(;;){if(!f){let e=u.shift();if(!e)return!1;f={p:e.p,steps:e.make()}}let t=f.steps.next();if(t.done&&(d.push({p:f.p,g:t.value}),f=null),performance.now()>e)return!0}},paint(e){if(!d.length)return;let i=e.getRenderTarget(),u=e.shadowMap.autoUpdate,f=e.autoClear,v=e.getClearAlpha();e.getClearColor(_),e.getViewport(h),e.getScissor(g),e.shadowMap.autoUpdate=!1,e.autoClear=!0,e.setClearColor(0,0);let y=d.splice(0,6);for(let{p:r,g:i}of y){i.computeBoundingBox();let u=i.boundingBox,d=Math.max(u.max.x,-u.min.x,u.max.z,-u.min.z),f=u.max.y;r.mid=f/2,r.half=Math.hypot(d*.82,f/2)*1.02,r.half=Math.max(f/2,d,r.half*.92)*1.1400000000000001;let h=x();if(h<0)c.delete(r.key),i.dispose();else{l[h]=r,m++,s.geometry=i,o.left=o.bottom=-r.half,o.right=o.top=r.half,o.updateProjectionMatrix();for(let n=0;n<nm;n++){let i=h*nm+n,s=tm[n],c=i%_p*gp,l=Math.floor(i/_p)*gp;o.position.set(0,r.mid+Math.sin(s)*200,Math.cos(s)*200),o.up.set(0,1,0),o.lookAt(0,r.mid,0),o.updateMatrixWorld(),t.viewport.set(c,l,gp,gp),t.scissor.set(c,l,gp,gp),t.scissorTest=!0,e.setRenderTarget(t),e.render(a,o)}n.set([r.half,r.mid,h*nm,0],h*4),r.slot=h,r.used=p,i.dispose()}}s.geometry=cm,s.visible=!1,e.autoClear=!1;for(let e of t.textures)e.generateMipmaps=!0;e.setRenderTarget(t),e.render(a,o);for(let e of t.textures)e.generateMipmaps=!1;s.visible=!0,r.needsUpdate=!0,e.setRenderTarget(i),e.setClearColor(_,v),e.shadowMap.autoUpdate=u,e.autoClear=f,i||(e.setViewport(h),e.setScissor(g)),S.onReady?.()},dispose(){t.dispose(),r.dispose(),i.dispose();for(let e of d)e.g.dispose();u.length=d.length=0,f=null,c.clear()}};return S}var cm=new N;cm.setAttribute(`position`,new M(new Float32Array(9),3));var lm=`
const float TILES = ${_p.toFixed(1)};
vec2 tileAt( float t, vec2 uv ) { return ( vec2( mod( t, TILES ), floor( t / TILES + 0.001 ) ) + uv ) / TILES; }
`,um=em,dm={lamp_post:{at:[0,2.95,0],size:.95,warm:1,k:.9,reach:8},candle_cluster:{at:[0,.75,0],size:1.25,warm:1,k:1,reach:7.5},campfire:{at:[0,.7,0],size:1.3,warm:1,k:1,reach:9},ember_brazier:{at:[0,1.7,0],size:1.1,warm:1,k:.9,reach:8},mage_tower:{at:[.35,10.4,3.2],size:2.1,warm:0,k:.9,reach:0},waystone:{at:[0,2.4,0],size:1.4,warm:0,k:.6,reach:7},mine_entrance:{at:[2.1,3,1.2],size:.7,warm:1,k:1,reach:6},burrow_hut:{at:[0,.9,1.5],size:.9,warm:1,k:.8,reach:5},crypt:{at:[0,1.4,3.5],size:1,warm:0,k:.7,reach:5},throne_ruin:{at:[0,3.9,.4],size:1.6,warm:0,k:.8,reach:8},lava_forge:{at:[0,2,1],size:1.4,warm:1,k:1,reach:8},smithy:{at:[0,1.4,1.8],size:.9,warm:1,k:.8,reach:7},inn:{at:[0,2.2,4.4],size:1.5,warm:1,k:.45,reach:11},cottage:{at:[0,1.7,2.6],size:.9,warm:1,k:.35,reach:7},longhouse:{at:[0,1.8,3.2],size:1.1,warm:1,k:.35,reach:8},townhouse:{at:[0,2.2,3],size:1.1,warm:1,k:.4,reach:8},guildhall:{at:[0,2.6,4],size:1.5,warm:1,k:.4,reach:10},store:{at:[0,2,3.4],size:1,warm:1,k:.4,reach:8},chapel:{at:[0,2.6,4],size:1.1,warm:1,k:.35,reach:8},lane_arch:{at:[0,2.5,0],size:.7,warm:1,k:.9,reach:7},alley_arch:{at:[0,2.3,0],size:.6,warm:1,k:.8,reach:5.5},mark_door:{at:[1.2,3.02,.1],size:.7,warm:1,k:.9,reach:7},mark_stump:{at:[0,1.72,1],size:.6,warm:1,k:.7,reach:5},mark_hearth:{at:[0,.85,.2],size:1.6,warm:1,k:1,reach:11},mark_candle:{at:[0,4,0],size:2,warm:1,k:1,reach:13},mark_jug:{at:[0,3.5,0],size:1,warm:1,k:.8,reach:7},mark_anvil:{at:[-.3,2.4,0],size:1.1,warm:0,k:.7,reach:0},mark_half:{at:[0,2.8,0],size:1.5,warm:0,k:.6,reach:0},...ni,...ta,...na},fm=e=>{let t=e.slice(e.indexOf(`.`)+1);return dm[t]??(t.endsWith(`_open`)?dm[t.slice(0,-5)]:void 0)},pm=`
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
}`,mm=`
varying vec4 vGlow;
void main() {
  float r = length( gl_PointCoord - 0.5 ) * 2.0, a = pow( max( 0.0, 1.0 - r ), 2.0 ) * 0.42 + ( 1.0 - smoothstep( 0.12, 0.36, r ) ) * 0.22;
  if ( a * vGlow.a < 0.006 ) discard;
  gl_FragColor = vec4( vGlow.rgb, a * vGlow.a );
  #include <colorspace_fragment>
}`,hm=600;function gm(){let e=new Float32Array(hm*3),t=new Float32Array(hm*4),n=new N,r=new M(e,3),i=new M(t,4);n.setAttribute(`position`,r),n.setAttribute(`aLamp`,i),n.setDrawRange(0,0);let a=new z({name:`continent-lamps`,vertexShader:pm,fragmentShader:mm,transparent:!0,depthWrite:!1,blending:2,uniforms:{uTime:H.uTime,uNight:U.uNight}}),o=new _t(n,a);return o.name=`drift`,o.frustumCulled=!1,o.renderOrder=10,o.matrixAutoUpdate=!1,o.visible=!1,{object:o,light(a){let s=[],c=0;for(let n of a){let r=fm(n.kind);if(!r||n.quiet||c>=hm)continue;let i=Math.cos(n.yaw),a=Math.sin(n.yaw),o=n.x+r.at[0]*i+r.at[2]*a,l=n.z-r.at[0]*a+r.at[2]*i;e.set([o,n.y+r.at[1],l],c*3),t.set([r.size,(n.x*7.3+n.z*3.1)%100/100,r.warm,r.k],c*4),c++,r.reach&&r.warm&&s.push({x:o,z:l,r:r.reach})}return n.setDrawRange(0,c),r.needsUpdate=i.needsUpdate=!0,o.visible=c>0,s},dispose(){o.removeFromParent(),n.dispose(),a.dispose()}}}var _m=10,eh=26e5,th=270,nh=160,rh=new nt,ih=new P,ah=new ln,oh=new P,sh=new me(0,0,0,`YXZ`),ch=new A;function*lh(e,t,n){let r=ua[e].build(t,n);yield 0;let i=ct(r,nh);for(let e=i();;e=i()){if(e)return e;yield 0}}function uh(){let e=new F,t=new Map,n=[],r=new Set,i={kinds:0,items:0,vertices:0};e.name=`things`;let a=null,o=0,s=1,c=1,l=new P(1e9,0,0),u=e=>{if(!e.mesh)return;let t=e.x-l.x,n=e.y-l.y,r=e.z-l.z,i=Math.sqrt(t*t+n*n+r*r),a=e.shown===1?4:0,o=i>(e.made&&e.hide<th?e.hide*c:e.hide)?0:i<(e.made?e.lod*s:e.lod)+a?1:2;o!==e.shown&&(o===0!=(e.shown===0)&&e.mesh.setVisibleAt(e.id,o!==0),o&&e.mesh.setGeometryIdAt(e.id,o===1?e.near:e.far),e.shown=o)},d=(e,t,n,r,i)=>{e.mesh&&(rh.compose(ih.set(e.x,e.y-r,e.z),ah.setFromEuler(sh.set(i,e.yaw,i*.6)),oh.set(e.sx*n,Math.max(.001,e.sy*t),e.sz*n)),(e.lean||e.tilt)&&(rh.elements[1]+=e.lean*e.sx*n,rh.elements[9]+=e.tilt*e.sz*n),(e.lx||e.lz)&&(rh.elements[4]+=e.lx*e.sy,rh.elements[6]+=e.lz*e.sy),e.mesh.setMatrixAt(e.id,rh,e))},f=(e,t)=>{let n=e.mesh;n.instanceCount>=e.room&&(e.room=Math.ceil(e.room*1.7)+16,n.setInstanceCount(e.room)),t.near=e.near[t.variant],t.far=e.far[t.variant],t.mesh=n,t.shown=2,t.id=n.addInstance(t.far),n.setColorAt(t.id,ch.setScalar(t.shade)),n.visible=!0,d(t,1,1,0,0),u(t)};function*p(t){let n=ua[t.kind].variants,r=[],a=[];for(let e=0;e<n;e++)r.push(yield*lh(t.kind,e,0)),a.push(yield*lh(t.kind,e,1));let o=0,s=0;for(let e of[...r,...a])o+=e.getAttribute(`position`).count,s+=e.index.count;t.room=Math.max(24,t.items.size+16),t.vertices=o;let c=new as(t.room,o,s,er());c.name=`things-${t.kind}`,c.customDepthMaterial=pn(),c.castShadow=c.receiveShadow=!0,yield 0;for(let e of r)t.near.push(c.addGeometry(e)),e.dispose(),yield 0;for(let e of a)t.far.push(c.addGeometry(e)),e.dispose(),yield 0;t.mesh=c,i.vertices+=o,i.kinds++,c.visible=!1,e.add(c);for(let e of t.items)f(t,e)}let m=e=>{e.mesh&&(e.mesh.removeFromParent(),e.mesh.dispose(),i.vertices-=e.vertices,i.kinds--),t.delete(e.kind);let r=n.indexOf(e);r>=0&&n.splice(r,1)},h=()=>{let e=[];for(let n of t.values())n.items.size?n.used=o:n.mesh&&e.push(n);for(e.sort((e,t)=>e.used-t.used);e.length>_m||e.length&&i.vertices>eh;)m(e.shift())};return{object:e,items:r,pose:d,stats:i,get waiting(){return a!==null||n.length>0},add(e,a,s,c,l,u,d,p,m,h,g,_=1,v,y){let b=t.get(e);b||(b={kind:e,mesh:null,near:[],far:[],room:0,items:new Set,used:o,vertices:0},t.set(e,b),n.push(b));let x=a%ua[e].variants,S={kind:e,variant:x,shade:_,lean:0,tilt:0,mesh:null,id:0,near:0,far:0,x:s,y:c,z:l,yaw:u,sx:d,sy:p,sz:m,gx:v?.gx??0,gz:v?.gz??0,lx:y?.[0]??0,lz:y?.[1]??0,lod:h,hide:g,shown:0,plume:ua[e].plume?.(x)??null,key:`${e}:${x}`,harm:0,quiet:!1,made:_===1&&e!==`home_rooms`};return b.items.add(S),r.add(S),i.items=r.size,b.mesh&&f(b,S),S},remove(e){if(e.id<0)return;let n=t.get(e.kind);e.mesh&&e.mesh.deleteInstance(e.id),n?.items.delete(e),r.delete(e),i.items=r.size,e.id=-1,e.mesh=null},finesse(e,t){s=e,c=t},refresh(e){l.copy(e),o++;for(let e of r)u(e);o%16==0&&h()},work(e){for(;;){if(!a){let e=n.shift();for(;e&&!e.items.size;)t.delete(e.kind),e=n.shift();if(!e)return!1;a=p(e)}if(a.next().done&&(a=null),performance.now()>e)return!0}},dispose(){e.removeFromParent();for(let e of[...t.values()])m(e);r.clear(),n.length=0,a=null}}}var dh=[],fh=e=>{let t=ee(e);return t?{...e,...t}:e},ph=new Set([`herb`,`ore`,`fruit`,`bees`,`raft`,`fishing`,`snare`,`bones`,`hollow`,`cache`,`mound`,`eyrie`,`page`,`chart`,`heart`]);function mh(){let e=c.filter(e=>!ph.has(e.kind)).map(e=>({x:e.x,z:e.z,r:Math.min(y[e.kind].calm?4.2:3,b(e)*.7),grade:.3}));return B.add({id:`finds`,yards:()=>e,structures:(e,t)=>{let{structures:n}=T(e,t);return n.length?n.map(fh):dh}}),()=>{B.remove(`finds`)}}var hh=new Map,gh=0,_h=new Map,eg={set(e){hh=e,gh++},hush(e,t){_h.set(e,performance.now()+t),gh++},get version(){return gh},state:e=>hh.get(e),quiet:e=>(_h.get(e)??0)>performance.now()},tg=560,ng=420,rg=460,ig=170,ag=460,og=`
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
}`,sg=`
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
}`,cg=`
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
}`,lg=`
varying vec4 vCol; varying float vSeed;
void main() {
  vec2 q = ( gl_PointCoord - 0.5 ) * 2.0; float s = vSeed * 40.0, r = length( q ) + 0.10 * sin( atan( q.y, q.x ) * 5.0 + s ) + 0.06 * sin( atan( q.y, q.x ) * 9.0 - s ), a = ( 1.0 - smoothstep( 0.35, 0.95, r ) ) * vCol.a;
  if ( a < 0.006 ) discard;
  gl_FragColor = vec4( vCol.rgb * ( 1.04 - 0.16 * smoothstep( -0.4, 0.7, q.y ) ), a );
  #include <colorspace_fragment>
}`,ug=`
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
}`,dg=`
varying float vA;
void main() { if ( vA < 0.02 ) discard; gl_FragColor = vec4( 0.055, 0.05, 0.055, vA * 0.92 );
#include <colorspace_fragment>
}`,fg={shrine:1.45,idol:2.2,riddle:1.2,dicer:1.6},pg={smoke:[0,1.15,24,16],thin_smoke:[1,.75,17,12],dark_smoke:[2,1.3,30,18],steam:[3,.8,8,10]};function mg(e){let t=new F;t.name=`finds`;let n={uTime:H.uTime,uNight:U.uNight},i=(e,r,i,a,o)=>{let s=new Float32Array(e*3),c=new Float32Array(e*4),l=new N,u=new M(s,3),d=new M(c,4);l.setAttribute(`position`,u),l.setAttribute(`aSign`,d),l.setDrawRange(0,0);let f=new z({vertexShader:r,fragmentShader:i,transparent:!0,depthWrite:!1,blending:a,uniforms:n,blendSrc:201,blendDst:205}),p=new _t(l,f);p.frustumCulled=!1,p.renderOrder=o,p.matrixAutoUpdate=!1,t.add(p);let m=0;return{begin(){m=0},add(t,n,r,i){m>=e||(s.set([t,n,r],m*3),c.set(i,m*4),m++)},end(){l.setDrawRange(0,m),u.needsUpdate=d.needsUpdate=!0,p.visible=m>0},dispose(){l.dispose(),f.dispose()}}},o=i(ng,og,sg,5,11),s=i(rg,cg,lg,1,9),c=new lt,l=new ot(new Float32Array(680),4),u=new ot(new Float32Array(680),4);c.setAttribute(`position`,new ge([0,0,.22,0,0,-.12,.28,0,.1,.24,0,-.1,.62,0,-.14,-.28,0,.1,-.24,0,-.1,-.62,0,-.14,.07,0,-.34,-.07,0,-.34],3)),c.setIndex([0,2,1,1,2,3,2,4,3,0,1,5,1,6,5,5,6,7,1,8,9]),c.setAttribute(`aRound`,l),c.setAttribute(`aBird`,u),c.instanceCount=0;let d=new z({vertexShader:ug,fragmentShader:dg,transparent:!0,depthWrite:!1,side:2,uniforms:n}),f=new k(c,d);f.frustumCulled=!1,f.matrixAutoUpdate=!1,f.renderOrder=8,t.add(f);let m=new Float32Array(ag*18),h=new N,g=new M(m,3),_=[];for(let e=0;e<ag;e++){let t=e*6;_.push(t,t+1,t+2,t,t+2,t+3,t,t+3,t+4,t,t+4,t+5)}h.setAttribute(`position`,g),h.setIndex(_),h.setDrawRange(0,0);let v=new nn({color:`#1d1611`,transparent:!0,opacity:.46,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-3,polygonOffsetUnits:-3}),b=new k(h,v);b.frustumCulled=!1,b.matrixAutoUpdate=!1,b.renderOrder=2,t.add(b);let x=new P(1e9,0,0),S=-1,C=(t,n)=>{let r=O(p(`${t.id} tracks`)),i=r()*6.283,o=[];for(let n=0;n<4;n++){let s=[],c=t.x,l=t.z,u=i+n*1.571;for(let n=0;n<74&&(u+=Math.sin(n*.23+i*3)*.05+(r()-.5)*.06,c+=Math.sin(u)*.92,l+=Math.cos(u)*.92,!(a(c,l)||Math.abs(e(c,l)-e(t.x,t.z))>14));n++)n>2&&s.push({x:c,z:l,a:u+Math.PI});if(s.length>o.length&&(o=s),o.length>66)break}let s=n;return o.forEach((t,n)=>{if(s>=ag||n%19==7)return;let r=Math.cos(t.a),i=Math.sin(t.a),a=n%2?.17:-.17;[[0,.19],[.075,.1],[.07,-.14],[0,-.19],[-.07,-.14],[-.075,.1]].forEach(([n,o],c)=>{let l=n*1.15+a,u=o*1.15,d=t.x+l*r+u*i,f=t.z-l*i+u*r;m.set([d,e(d,f)+.045,f],(s*6+c)*3)}),s++}),s};return{object:t,look(t){if(S===eg.version&&(t.x-x.x)**2+(t.z-x.z)**2<576)return;S=eg.version,x.copy(t),o.begin(),s.begin();let n=0,i=0,d=r(t.x,t.z,tg).sort((e,n)=>(e.x-t.x)**2+(e.z-t.z)**2-(n.x-t.x)**2-(n.z-t.z)**2);for(let r of d){let{sign:c,again:d}=y[r.kind],f=eg.state(r.id)??0,m=c===`smoke`||c===`light`&&r.kind===`shrine`||c===`steam`||c===`bees`||r.kind===`fishing`;if(f>=2&&!m&&(!d||eg.quiet(r.id)))continue;let h=Math.hypot(r.x-t.x,r.z-t.z),g=Math.max(e(r.x,r.z),a(r.x,r.z)?.level??-1e9),_=O(p(r.id)),v=pg[c];if(v){let[e,t,n,i]=v;for(let a=0;a<i;a++)s.add(r.x,g+.7,r.z,[e,(a+_()*.5)/i,t*(.8+_()*.4),n*(.85+_()*.3)])}if(c===`light`)o.add(r.x,g+(fg[r.kind]??1.8),r.z,[0,_(),1.7,1]);else if(c===`glint`&&h<230)for(let e=0;e<2;e++)o.add(r.x+(_()-.5)*.7,g+.9+_()*.9,r.z+(_()-.5)*.7,[1,_(),1.5,.8+_()*.4]);else if(c===`motes`&&h<180)for(let e=0;e<12;e++)o.add(r.x+(_()-.5)*1.6,g+.15,r.z+(_()-.5)*1.6,[2,_(),.1+_()*.07,.8+_()*.7]);else if(c===`bees`&&h<150)for(let e=0;e<16;e++)o.add(r.x,g+1.7,r.z+.4,[3,_(),.075,.9+_()*.7]);else if(c===`birds`&&n+5<ig)for(let e=0,t=r.kind===`fishing`?4:5;e<t;e++,n++)l.setXYZW(n,r.x,g,r.z,6+_()*7),u.setXYZW(n,_(),(.34+_()*.2)*(e%4==3?-1:1),(r.kind===`fishing`?7:13)+_()*8,2.3+_()*1.1);else c===`tracks`&&h<190&&i+74<ag&&(i=C(r,i))}o.end(),s.end(),c.instanceCount=n,f.visible=n>0,l.needsUpdate=u.needsUpdate=!0,h.setDrawRange(0,i*12),b.visible=i>0,g.needsUpdate=!0},dispose(){t.removeFromParent(),o.dispose(),s.dispose(),c.dispose(),d.dispose(),h.dispose(),v.dispose()}}}var Z=128;function hg(){let e=new Float32Array(16384),t=new Uint8Array(65536),n=new Float32Array(1024).map((e,t)=>Math.sin(t/1024*Math.PI*2)),r=7,i=()=>(r=r*16807%0x7fffffff)/0x7fffffff;for(let t=0;t<26;t++){let r=1+Math.floor(t/2.4),a=i()*Math.PI*2,o=Math.round(Math.cos(a)*r*1.3),s=Math.round(Math.sin(a)*r),c=Math.floor(i()*1024),l=1/Math.max(1,Math.hypot(o,s))**1.15;if(o||s)for(let t=0;t<Z;t++)for(let r=0;r<Z;r++)e[t*Z+r]+=n[Math.round((o*r+s*t)/Z*1024)+c&1023]*l}let a=0;for(let t of e)a=Math.max(a,Math.abs(t));for(let t=0;t<e.length;t++)e[t]=(e[t]/a*.5+.5)**1.35;let o=(t,n)=>e[(n&127)*Z+(t&127)],s=e=>128+Math.max(-127,Math.min(127,e*460));for(let e=0;e<Z;e++)for(let n=0;n<Z;n++){let r=(e*Z+n)*4;t[r]=s(o(n+1,e)-o(n-1,e)),t[r+1]=s(o(n,e+1)-o(n,e-1)),t[r+2]=o(n,e)*255,t[r+3]=255}let c=new et(t,Z,Z,rr,at);return c.wrapS=c.wrapT=gn,c.minFilter=pt,c.magFilter=dt,c.generateMipmaps=!0,c.anisotropy=4,c.needsUpdate=!0,c}var gg=null,_g=`
attribute vec2 aH;
attribute vec2 aLevel;
attribute vec4 aFlow;
const vec3 aFx = vec3( 0.0 );
varying vec3 vWater;
varying vec3 vRun; // which way it runs in m/s, how white
varying float vDeep;
flat varying float vKind;
${_i}
uniform float uSwell;
`,e_=`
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
`,t_=`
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
`,n_=`#define RIBBON
uniform vec3 uEye;
uniform float uReach;
`,r_=`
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
    ${V?`// Water has a colour of its own even where it mirrors: grey sky does not make a grey lake.
    if ( ! swamp ) sky *= mix( vec3( 0.66, 0.84, 0.92 ), vec3( 0.55, 0.85, 0.86 ), south );`:``}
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
    ${V?`// Laid on with a brush: a white lip with a clean edge that breathes along the shore, a second line that comes in and thins out, white water in
    // strokes and not in crumbs, and the depth in steps one can count.
    if ( ! swamp ) {
      foam = smoothstep( 0.34, 0.52, foam ) * 0.92;
      float aa = clamp( fwidth( lip ), 0.05, 1.5 ), torn = wNoise( p * 0.9 + uTime * 0.05 ) * 0.6 + wNoise( p * 2.7 - uTime * 0.07 ) * 0.4, lap = 0.5 + 0.5 * sin( uTime * 0.7 + wNoise( p * 0.07 ) * 9.0 ), much = sea ? 1.0 : 0.36;
      float brim = ( 0.45 + 0.8 * lap ) * much, line = lip + ( torn - 0.5 ) * 1.7 * much, next = brim + ( 1.7 + 1.5 * ( 1.0 - lap ) ) * much;
      float lace = max( 1.0 - smoothstep( brim - aa, brim + aa, line ), ( 1.0 - smoothstep( 0.0, aa + 0.05, abs( line - next ) - 0.16 * much ) ) * smoothstep( 0.40, 0.50, torn ) * ( 0.35 + 0.45 * lap ) );
      foam = max( foam * ( sea ? 0.8 : 1.0 ), lace * ( 1.0 - smoothstep( 90.0, 240.0, dist ) ) * ( 1.0 - fall ) );
      float steps = murk * 3.5; murk = mix( murk, ( floor( steps ) + smoothstep( 0.30, 0.70, fract( steps ) ) ) / 3.5, 0.65 );
      body = mix( shoal * vec3( 1.15, 1.45, 1.30 ), abyss * vec3( 0.95, 1.15, 1.15 ), murk ) * ( 0.92 + 0.16 * w1.z );
      // Light on the small waves, in long dabs.
      body += uSkyLow * 0.16 * smoothstep( 0.60, 0.66, w2.z * 0.62 + w1.z * 0.46 + ( gust - 0.5 ) * 0.22 ) * close * ( 1.0 - foam );
    }`:``}
    foam = clamp( foam, 0.0, 1.0 );

    diffuseColor.rgb = mix( body, ${V?`vec3( 0.80, 0.84, 0.82 )`:`vec3( 0.62, 0.66, 0.66 )`}, foam );
    float mirror = graze * ( 1.0 - foam * 0.85 ) * ( 1.0 - fall * 0.7 );
    waterShine = sky * mirror + uSunCol * ( glint * ( sea ? 1.1 : 0.7 ) + spark * 0.35 * close ) * ( 1.0 - foam ) * ( 1.0 - fall );
    waterFlat = mirror;
    float edge = smoothstep( 0.0, 0.12, d );
    diffuseColor.a = max( max( mix( 0.30, 1.0, smoothstep( 0.05, 0.96, murk ) ), mirror ), max( foam, fall * 0.75 ) ) * mix( edge, 1.0, foam * step( 0.02, d ) );
    // From far away nobody sees the bottom, and nothing may shimmer through.
    diffuseColor.a = mix( diffuseColor.a, 1.0, smoothstep( 260.0, 1100.0, dist ) * step( 0.0, vDeep ) );
  }
}
`,i_={uSwell:{value:.32}};function a_(e=!1){let t=nr({key:e?`continent-river`:`continent-water`,surfaced:!1,pall:!1,patch:t=>{Object.assign(t.uniforms,W,ui,U,i_,{uRipples:{value:gg??=hg()}}),t.vertexShader=t.vertexShader.replace(`attribute vec3 aFx;`,_g).replace(/#include <beginnormal_vertex>[^\n]*\n[^\n]*/,`vec3 transformed;
${e_}
vec3 objectNormal = vec3( 0.0, 1.0, 0.0 );`).replace(`#include <defaultnormal_vertex>`,`vec3 transformedNormal = ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz;`).replace(`#include <begin_vertex>`,``),t.fragmentShader=`#undef DOUBLE_SIDED
${t.fragmentShader}`.replace(`void main() {`,`${e?n_:``}${fi}
${t_}
void main() {`).replace(`#include <color_fragment>`,r_).replace(`#include <opaque_fragment>`,`outgoingLight = outgoingLight * ( 1.0 - waterFlat ) + waterShine;
#include <opaque_fragment>`)}});return t.vertexColors=!1,t.transparent=!0,t.depthWrite=!0,t.side=2,t.forceSinglePass=!0,t}var o_=[-1.06,-.55,0,.55,1.06],s_=700,c_=2048;function l_(e){let t=new F,n=a_(!0),r=[],i=o_.length,a=new Map,o=new P;t.name=`rivers`;for(let t of e)for(let e=0;e+1<t.points.length;){let n=e+1,r=0;for(;n<t.points.length-1&&r<s_;)r+=Math.hypot(t.points[n].x-t.points[n-1].x,t.points[n].z-t.points[n-1].z),n++;let s=n-e+1,c=t.points[e+n>>1],l=Math.floor(c.x/c_)*64+Math.floor(c.z/c_),u=a.get(l);u||a.set(l,u={pos:[],level:[],height:[],flow:[],idx:[],box:new ue});let{pos:d,level:f,height:p,flow:m,idx:h,box:g}=u,_=d.length/3;for(let n=0;n<s;n++){let r=t.points[e+n],a=t.points[Math.max(0,e+n-1)],s=t.points[Math.min(t.points.length-1,e+n+1)],c=Math.hypot(s.x-a.x,s.z-a.z)||1,l=(s.x-a.x)/c,u=(s.z-a.z)/c,v=Math.max(0,(a.level-s.level)/c),y=t.kind===`lava`?.35:.5+4.5*Math.sqrt(Math.min(.6,v)),b=.4+Math.min(3.6,.13*r.half),x=Math.min(1,Math.max(0,(v-.05)/.25));o_.forEach((e,a)=>{let s=_+n*i+a,c=r.x-u*e*r.half,v=r.z+l*e*r.half,S=r.level-b*Math.max(.04,1-e*e);d.push(c,.01,v),f.push(r.level,r.level),p.push(S,S),m.push(l*y*127/8,u*y*127/8,t.kind===`lava`?80:40,1+x*126),g.expandByPoint(o.set(c,r.level,v)),n>0&&a>0&&h.push(s-i-1,s-1,s,s-i-1,s,s-i)})}e=n}for(let{pos:e,level:i,height:o,flow:s,idx:c,box:l}of a.values()){let a=new N;a.setAttribute(`position`,new M(new Float32Array(e),3)),a.setAttribute(`aLevel`,new M(new Float32Array(i),2)),a.setAttribute(`aH`,new M(new Float32Array(o),2)),a.setAttribute(`aFlow`,new M(new Int8Array(s),4)),a.setIndex(c),a.boundingSphere=l.getBoundingSphere(new rn),r.push(a);let u=new k(a,n);u.name=`water`,u.renderOrder=-1,u.matrixAutoUpdate=!1,t.add(u)}return{object:t,dispose(){t.removeFromParent();for(let e of r)e.dispose();n.dispose()}}}var u_=(e,t)=>_a(e)*t,d_=1024;function f_(e){let t=new Float32Array(po),n=new Float32Array(po),r=new Uint8Array(po),i=new Uint32Array(po),a=new Float32Array(po),o=new Int32Array(d_),s=new Int32Array(d_),c=new Float32Array(d_),l=0,u=0,d=0,f=0,p=0,m=0,h=0,g=(e,t,n)=>{let r=(8-t)*1e5+n;if(u===d_)return;let i=u++;for(;i>0&&c[i-1]>r;)c[i]=c[i-1],s[i]=s[i-1],i--;c[i]=r,s[i]=e},_=(e,t,n,r,i)=>{let a=pa(e),o=go+t*a,s=go+n*a,c=Math.max(o-f,0,f-o-a),l=Math.max(r-p,0,p-i),u=Math.max(s-m,0,m-s-a);return Math.sqrt(c*c+l*l+u*u)},v=(e,s,c,u)=>{if(e>0&&a[u]<u_(e-1,h)){let o=!0,l=t[u],f=n[u];for(let u=0;u<4;u++){let p=s*2+(u&1),m=c*2+(u>>1),h=ha(e-1,p,m);i[h]=d,a[h]=r[h]?_(e-1,p,m,t[h],n[h]):_(e-1,p,m,l,f),r[h]||(o=!1,g(h,e-1,a[h]))}if(o){for(let t=0;t<4;t++){let n=s*2+(t&1),r=c*2+(t>>1);v(e-1,n,r,ha(e-1,n,r))}return}}l<d_&&(o[l++]=u)};return{drawn:o,wanted:s,touched:i,get count(){return l},get wantedCount(){return u},get run(){return d},built(e,i,a){r[e]=1,t[e]=i,n[e]=a},gone(e){r[e]=0},isBuilt:e=>r[e]===1,distance:e=>a[e],update(o,s,c){f=o,p=s,m=c,l=u=0,d++,h=Math.max(64,e());let y=ho(7);for(let e=0;e<y;e++)for(let o=0;o<y;o++){let s=ha(7,o,e);i[s]=d,a[s]=_(7,o,e,t[s],n[s]),r[s]?v(7,o,e,s):g(s,7,0)}}}}var p_=176,m_=3,h_=[[`aH`,`h`,2],[`aN`,`n`,4],[`aTone`,`tone`,4],[`aRock`,`rock`,4],[`aShareA`,`a`,4],[`aShareB`,`b`,4],[`aCrown`,`crown`,4],[`aMore`,`more`,4]];function g_(e){let t=new F,n=mi(),r=a_(),i=f_(()=>W.uReach.value);t.name=`land`;let a=new M(mo(),1),o=Array.from({length:8},(e,t)=>new M(ma(t),3)),s=[],c=[],l=new Int16Array(po).fill(-1),u=new P(1e9,0,0),d=new P,f=Array.from({length:m_},ns),p=new Set,m={slots:0,ponds:0,built:0},h=!1,g=!1,_=()=>{let e=function(){let{h:e,n:t,tone:n,rock:r,a:i,b:a,crown:o,more:s}=ns();return{h:e,n:t,tone:n,rock:r,a:i,b:a,crown:o,more:s}}(),r=new N;r.setIndex(a);for(let[t,n,i]of h_){let a=new M(e[n],i,n!==`h`);a.setUsage(de),r.setAttribute(t,a)}r.boundingSphere=new rn;let i=new k(r,n);i.name=`terrain`,i.receiveShadow=!0,i.matrixAutoUpdate=!1,i.visible=!1,t.add(i);let o={id:-1,arrays:e,sunk:!1,land:i,geo:r,pond:null};return s.push(o),m.slots=s.length,o},v=e=>{let n=c.find(e=>e.free);if(!n){let e=new N,i=e=>e.setUsage(de),a=i(new M(new Float32Array(no*2),2)),o=i(new M(new Int8Array(no*4),4,!1)),s=i(new M(new Uint16Array(f[0]?.pools.length??24576),1));e.setAttribute(`aLevel`,a),e.setAttribute(`aFlow`,o),e.setIndex(s),e.boundingSphere=new rn;let l=new k(e,r);l.name=`water`,l.renderOrder=-1,l.receiveShadow=!0,l.matrixAutoUpdate=!1,l.visible=!1,t.add(l),n={geo:e,mesh:l,level:a,flow:o,index:s,free:!0},c.push(n),m.ponds=c.length}return n.free=!1,e.pond=n,n},y=e=>{e.id<0||(w.onChunk?.(e.id,!1),i.gone(e.id),l[e.id]=-1,e.id=-1,e.land.visible=!1,e.pond&&=(e.pond.mesh.visible=!1,e.pond.free=!0,null))},b=()=>{for(let e of s)if(e.id<0)return e;if(s.length<p_)return _();let e=null,t=i.run;for(let n of s){if(n.id<0)continue;let r=i.touched[n.id];r<t&&ga(n.id)<7&&(t=r,e=n)}return e&&y(e),e},x=(e,t,n)=>{let r=ga(t),a=pa(r),c=go+eo(t,r)*a,u=go+so(t,r)*a;e.id=t,l[t]=s.indexOf(e),e.sunk=n.sunk,e.geo.setAttribute(`position`,o[r]);for(let[t,r]of h_){let i=e.geo.getAttribute(t),a=e.arrays[r],o=n;e.arrays[r]=i.array=o[r],o[r]=a,i.needsUpdate=!0}let d=a*.05,f=Math.hypot(a,a,n.hi-n.lo+d)/2;if(e.geo.boundingSphere.center.set(a/2,(n.lo+n.hi-d)/2,a/2),e.geo.boundingSphere.radius=f,__(e.land,c,u),n.wet){let t=v(e);t.level.array.set(n.level),t.flow.array.set(n.flow),t.index.array.set(n.pools.subarray(0,n.wet)),t.level.needsUpdate=t.flow.needsUpdate=t.index.needsUpdate=!0,t.geo.setAttribute(`position`,o[r]),t.geo.setAttribute(`aH`,e.geo.getAttribute(`aH`)),t.geo.setDrawRange(0,n.wet),t.geo.boundingSphere.copy(e.geo.boundingSphere),__(t.mesh,c,u)}i.built(t,n.lo,n.hi),m.built++,w.onChunk?.(t,!0)},S=()=>{for(let e of s)e.land.visible=!1,e.pond&&(e.pond.mesh.visible=!1);for(let e=0;e<i.count;e++){let t=s[l[i.drawn[e]]];t.land.visible=!t.sunk,t.pond&&(t.pond.mesh.visible=!0)}},C=()=>{i.update(d.x,d.y,d.z),W.uEye.value.copy(d),u.copy(d),S(),h=!1},w={object:t,selection:i,onChunk:null,stats:m,wants(e){for(let t=0;t<i.wantedCount;t++)if(i.distance(i.wanted[t])<e)return!0;return!1},water:r,get ready(){return i.run?1-i.wantedCount/Math.max(1,i.wantedCount+i.count):0},arrays(e){let t=l[e];return t<0?null:s[t].arrays},look(e){d.copy(e),(h||d.distanceToSquared(u)>25)&&C()},order(){h&&C();for(let t=0;t<i.wantedCount&&p.size<m_;t++){let n=i.wanted[t];l[n]>=0||p.has(n)||(p.add(n),e.ask({k:`chunk`,id:n,out:f.pop()},e=>{if(p.delete(n),g)return;let t=l[n]<0?b():null;t&&(x(t,n,e),h=!0),f.push(e)}))}return p.size>0||i.wantedCount>0||h},dispose(){g=!0,t.removeFromParent();for(let e of s)e.geo.dispose();for(let e of c)e.geo.dispose();n.dispose(),r.dispose(),s.length=c.length=0}};return w}function __(e,t,n){e.position.set(t,0,n),e.updateMatrix(),e.matrixWorldNeedsUpdate=!0}var e1=[`rabbit`,`sparrow`,`crow`,`deer`],t1=[`squirrel`,`jay`,`deer`,`rabbit`],n1=[`frog`,`crow`,`jay`],r1=[`gull`],i1=[`rabbit`,`crow`,`deer`],a1=[`sparrow`,`rabbit`,`crow`,`deer`],o1=[`crow`],s1=[`cow`,`goose`,`hen`],c1=[`hen`,`goose`,`sparrow`],l1=[`pigeon`,`hen`,`sparrow`],u1=[],d1={meadow:e1,downs:e1,broadleaf:t1,oldgrowth:t1,marsh:n1,mangrove:n1,beach:r1,seacliff:r1,heath:e1,alpine:i1,conifer:t1,taiga:i1,tundra:i1,glacier:u1,scree:o1,snowpeak:u1,steppe:a1,scrub:a1,savanna:a1,dunes:o1,mesa:o1,saltflat:r1,oasis:[`frog`,`sparrow`,`jay`],jungle:[`jay`,`frog`,`squirrel`],gloam:o1,blight:o1,ashland:u1,lavafield:u1,stormrock:u1,badlands:o1,rift:u1},f1=`
if ( aFx.z > 1.5 ) {
  float ph = uTime * 15.0 + batchingMatrix[3].x * 1.3 + batchingMatrix[3].z * 2.1;
  transformed.y += abs( position.x ) * sin( ph ) * ( aFx.z - 1.0 );
  transformed.x *= 1.0 - 0.22 * abs( sin( ph ) );
} else if ( aFx.z < 0.0 ) {
  bool other = aFx.z < -9.9;
  float hip = -aFx.z - ( other ? 10.0 : 0.0 );
  transformed.z += max( 0.0, hip - position.y ) * sin( uTime * 13.0 + ( other ? 3.1416 : 0.0 ) ) * 0.75;
}
`,p1=.7,m1=.5;function h1(e,n,r){let i=[...new Set(Object.values(ii).flatMap(e=>[e.still,e.low,e.moving]))],a=i.map(e=>j(ai[e]())),o={},s=nr({key:`smalls`,patch:e=>{e.vertexShader=e.vertexShader.replace(`#include <project_vertex>`,`${f1}
#include <project_vertex>`)}}),c=new as(42,a.reduce((e,t)=>e+t.getAttribute(`position`).count,0),a.reduce((e,t)=>e+t.index.count,0),s);c.customDepthMaterial=new tr,c.name=`smalls`,c.castShadow=c.receiveShadow=!0,a.forEach((e,t)=>{o[i[t]]=c.addGeometry(e),e.dispose()});let l=null,u=(e,n)=>{let r=(l??=v.flatMap(e=>[...E(e.id)?.places.values()??[]].flatMap(e=>e.hub?[e.hub]:[]))).find(t=>(t.square.x-e)**2+(t.square.z-n)**2<t.r*t.r);if(!r)return null;let i=r.town&&r.town.stage<=4?h(r):null;return i?i.market&&t(i.market.rim,e,n)?s1:c1:l1},d=ri(c,o,{height:e.height,who:(t,n)=>e.water(t,n)===null?u(t,n)??d1[e.biome(t,n)]:u1,clear(t,i,a){return e.road(t,i)<1.5||!r(t,i,a)||e.water(t,i)!==null||Math.hypot(e.height(t+1.5,i)-e.height(t-1.5,i),e.height(t,i+1.5)-e.height(t,i-1.5))>p1*3?!1:n(Math.floor(t/64),Math.floor(i/64)).every(e=>(e.x-t)**2+(e.z-i)**2>(e.r+a+m1)**2)}});return{mesh:c,update:(e,t,n,r)=>{d.update(e,t,n,r)},dispose(){c.dispose(),s.dispose()}}}var g1=8,_1=2.45,e0=2048,t0=10240/e0,n0=512,Q=1.25,$=n0*Q,r0=110;function i0(e,t,n,r,i,a,o,s,c,l){let u=c-_1,d=g1+u,f=s.x-o.x,p=s.z-o.z,m=f*f+p*p||1,h=Math.max(0,Math.floor((Math.min(o.x,s.x)-d-r)/n)),g=Math.min(t-1,Math.ceil((Math.max(o.x,s.x)+d-r)/n)),_=Math.max(0,Math.floor((Math.min(o.z,s.z)-d-i)/n)),v=Math.min(t-1,Math.ceil((Math.max(o.z,s.z)+d-i)/n));for(let s=_;s<=v;s++)for(let c=h;c<=g;c++){let d=r+(c+.5)*n,h=i+(s+.5)*n,g=Math.max(0,Math.min(1,((d-o.x)*f+(h-o.z)*p)/m)),_=d-o.x-f*g,v=h-o.z-p*g,y=255*Math.min(1,Math.max(0,1-(Math.sqrt(_*_+v*v)-u)/g1)),b=(s*t+c)*a;y>e[b]&&(e[b]=y,a>2&&l&&(e[b+2]=Math.max(e[b+2],178)))}}function a0(e,t,n,r,i,a,o,s){for(let c=o;c<=s;c++)for(let o=i;o<=a;o++){let i=n+(o+.5)*Q,a=r+(c+.5)*Q,s=i-t.x,l=a-t.z,u=Math.sqrt(s*s+l*l),d=(c*n0+o)*4;if(t.sharp){let n=t.box,r=n?Math.max(Math.abs(s*Math.cos(n.yaw)-l*Math.sin(n.yaw))-n.hx,Math.abs(s*Math.sin(n.yaw)+l*Math.cos(n.yaw))-n.hz):u-t.r,i=I(.7,-.9,r);i*255>e[d+1]&&(e[d+1]=i*255),i>.02&&(e[d+2]=Math.max(e[d+2],255*t.grade));continue}let f=((sr(i*.14,a*.14)-.5)*7+(sr(i*.45,a*.45)-.5)*2)*Math.min(1,t.r/10),p=I(2.5,-2.5,u-t.r+f);p*255>e[d+1]&&(e[d+1]=p*255),p>.02&&(e[d+2]=Math.max(e[d+2],255*t.grade))}}function o0(e,t,n,r){let i=Math.max(0,Math.floor((t.x-t.r-n)/Q)),a=Math.min(511,Math.ceil((t.x+t.r-n)/Q)),o=Math.max(0,Math.floor((t.z-t.r-r)/Q)),s=Math.min(511,Math.ceil((t.z+t.r-r)/Q));for(let c=o;c<=s;c++)for(let o=i;o<=a;o++){let i=n+(o+.5)*Q-t.x,a=r+(c+.5)*Q-t.z,s=Math.sqrt(i*i+a*a)/t.r,l=(c*n0+o)*4+3;s<1&&(e[l]=Math.max(e[l],255*(1-s)*(1-s*.4)))}}var s0=9,c0=(e,t,n,r)=>e.x+e.r+t>=n&&e.x-e.r-t<=n+$&&e.z+e.r+t>=r&&e.z-e.r-t<=r+$,l0=(e,t,n,r)=>e.filter(e=>c0(e,t,n,r)),u0=(e,t)=>e.length===t.length&&e.every((e,n)=>e===t[n]||e.x===t[n].x&&e.z===t[n].z&&e.r===t[n].r&&e.grade===t[n].grade),d0=600,f0=4e3;function p0(e){let t=new Uint8Array(e0*e0);for(let n of e)for(let e=0;e+1<n.points.length;e++)i0(t,e0,t0,-5120,-5120,1,n.points[e],n.points[e+1],Math.max(3.4,n.half),!1);let n=new et(t,e0,e0,en,at);n.minFilter=pt,n.magFilter=dt,n.generateMipmaps=!0,n.anisotropy=4,n.needsUpdate=!0;let r=new Uint8Array(n0*n0*4),i=new Uint8Array(r.length),a=new et(r,n0,n0,rr,at);a.minFilter=a.magFilter=dt,a.needsUpdate=!0,W.uFar.value=n,W.uNear.value=a;let o=W.uNearAt.value;o.set(1e6,1e6,$,1/$);let s=[],c=[],l=1e6,u=1e6,d=null,f=!0,p=0,m=0,h=[],g=[],_={x:1e6,z:1e6},v=()=>{let e=performance.now();f||(p=e),f=!0,m=e};function*y(t,n){let r=Math.round((t-$/2)/Q)*Q,a=Math.round((n-$/2)/Q)*Q,o=r+$,l=a+$;_.x=r,_.z=a,h=l0(s,s0,r,a),g=l0(c,0,r,a),i.fill(0),yield 0;let u=0;for(let t of e)for(let e=0;e+1<t.points.length;e++){let n=t.points[e],s=t.points[e+1],c=g1+t.half;Math.max(n.x,s.x)+c<r||Math.min(n.x,s.x)-c>o||Math.max(n.z,s.z)+c<a||Math.min(n.z,s.z)-c>l||(i0(i,n0,Q,r,a,4,n,s,t.half,t.paved),++u%6==0&&(yield .4))}for(let e of h){let t=e.r+s0,n=Math.max(0,Math.floor((e.x-t-r)/Q)),o=Math.min(511,Math.ceil((e.x+t-r)/Q)),s=Math.max(0,Math.floor((e.z-t-a)/Q)),c=Math.min(511,Math.ceil((e.z+t-a)/Q));for(let t=s;t<=c;t+=24)a0(i,e,r,a,n,o,t,Math.min(c,t+23)),yield .7}for(let e of g)o0(i,e,r,a);return{x0:r,z0:a}}let b=()=>{d=y(l,u),f=!1};return{update(e,t){if(l=e,u=t,d)return;let n=performance.now();(Math.abs(o.x+$/2-e)>r0||Math.abs(o.y+$/2-t)>r0||f&&(n-m>d0||n-p>f0))&&b()},work(e,t=!1){for(t&&f&&!d&&l<1e5&&b();d;){let n=d.next();if(n.done&&(r.set(i),a.needsUpdate=!0,o.set(n.value.x0,n.value.z0,$,1/$),d=null,this.update(l,u),t&&f&&!d&&b()),performance.now()>e)return!0}return!1},setYards(e){s=e,u0(h,l0(e,s0,_.x,_.z))||v()},setLamps(e){c=e,u0(g,l0(e,0,_.x,_.z))||v()},dispose(){n.dispose(),a.dispose(),W.uFar.value=W.uNear.value=null}}}var m0=`
uniform float uTime, uGust;
uniform vec3 uAir; // the eye
vec3 wrapped( vec3 p, float box ) { return p + floor( ( uAir - p ) / box + 0.5 ) * box; }
`,h0=`
attribute vec4 aSeed; // where in the box, dice
uniform vec4 uFall; // rain, snow, ash, sand
varying vec4 vCol;
varying vec2 vP;
varying float vLong;
${m0}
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
  float streak = rain * ${V?`0.85`:`0.55`} + sand * 0.9, wide = rain * ${V?`0.009`:`0.006`} + snow * ( 0.022 + 0.022 * r ) + ash * ( 0.020 + 0.03 * r ) + sand * 0.012, near = -mv.z;
  // To the right of where it falls: to the left, a streak would turn its back to the eye and never be drawn.
  vec2 dir = normalize( along.xy + 1e-4 ), side = vec2( dir.y, - dir.x );
  // Never thinner than a pixel, or it would flicker instead of falling.
  float w = max( wide, near * 0.0011 );
  mv.xy += ( streak > 0.0 ? dir : vec2( 0.0, 1.0 ) ) * position.y * max( streak * 0.5, w ) + ( streak > 0.0 ? side : vec2( 1.0, 0.0 ) ) * position.x * w;
  gl_Position = projectionMatrix * mv;
  float fade = smoothstep( 0.6, 2.4, near ) * ( 1.0 - smoothstep( box * 0.36, box * 0.5, distance( p, uAir ) ) ) * ( wide / w );
  vCol = vec4( rain * vec3( 0.62, 0.68, 0.76 ) + snow * vec3( 0.92, 0.95, 1.0 ) + ash * vec3( 0.30, 0.28, 0.28 ) + sand * vec3( 0.86, 0.70, 0.46 ), on * fade * ( rain * ${V?`0.62`:`0.42`} + snow * 0.85 + ash * 0.75 + sand * 0.30 ) );
  vP = position.xy; vLong = step( 0.001, streak );
}`,g0=`
varying vec4 vCol;
varying vec2 vP;
varying float vLong;
uniform float uLit;
void main() {
  float a = mix( 1.0 - smoothstep( 0.45, 1.0, length( vP ) ), ( 1.0 - vP.x * vP.x ) * ( 1.0 - vP.y * vP.y ), vLong ) * vCol.a;
  if ( a < 0.01 ) discard;
  gl_FragColor = vec4( vCol.rgb * uLit, a );
  #include <colorspace_fragment>
}`,_0=`
attribute vec4 aSeed;
uniform vec3 uGlowMix; // embers, motes, fireflies
uniform float uNight;
varying vec4 vCol;
varying vec2 vP;
${m0}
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
}`,ev=`
varying vec4 vCol;
varying vec2 vP;
void main() {
  float r = length( vP ), a = ( 1.0 - smoothstep( 0.30, 1.0, r ) ) * vCol.a;
  if ( a < 0.01 ) discard;
  gl_FragColor = vec4( vCol.rgb, a );
  #include <colorspace_fragment>
}`,tv=110,nv=`
attribute vec4 aSeed; // x, z on the tile, width, phase
uniform sampler2D uPatchH;
uniform mediump sampler2DArray uPatchK;
uniform vec4 uPatchAt;
uniform vec3 uSunDir, uAir;
uniform float uTime, uBeams;
varying vec2 vP;
varying float vA;
void main() {
  vec2 b = aSeed.xy; b += floor( ( uAir.xz - b ) / ${tv.toFixed(1)} + 0.5 ) * ${tv.toFixed(1)};
  vec2 q = ( b - uPatchAt.xy ) * uPatchAt.w;
  float in_ = step( 0.0, min( q.x, q.y ) ) * step( max( q.x, q.y ), 1.0 ), wood = texture( uPatchK, vec3( ( q * ${48 .toFixed(1)} + 0.5 ) / ${49 .toFixed(1)}, WOOD_LAYER ) ).a;
  vec3 foot = vec3( b.x, texelFetch( uPatchH, ivec2( clamp( q, 0.0, 1.0 ) * ${96 .toFixed(1)} ), 0 ).r, b.y );
  float tall = 26.0 + 12.0 * aSeed.z, d = distance( uAir.xz, b );
  vec3 at = foot + uSunDir * ( position.y * tall / max( uSunDir.y, 0.35 ) ), side = normalize( cross( uSunDir, uAir - at ) );
  float on = in_ * smoothstep( 0.02, 0.12, wood ) * uBeams;
  vA = on * smoothstep( 5.0, 16.0, d ) * ( 1.0 - smoothstep( 38.0, 54.0, d ) ) * ( 0.65 + 0.35 * sin( uTime * 0.23 + aSeed.w * 6.283 ) );
  gl_Position = projectionMatrix * viewMatrix * vec4( at + side * position.x * ( 0.5 + 1.4 * aSeed.z ) * step( 0.001, on ), 1.0 );
  vP = position.xy;
}`,rv=`
uniform vec3 uSunCol;
varying vec2 vP;
varying float vA;
void main() {
  float edge = 1.0 - vP.x * vP.x, a = edge * edge * smoothstep( 0.0, 0.16, vP.y ) * ( 1.0 - smoothstep( 0.45, 1.0, vP.y ) ) * vA;
  if ( a < 0.004 ) discard;
  gl_FragColor = vec4( uSunCol, a );
  #include <colorspace_fragment>
}`;function iv(){let e=new F,t=O(4242),n={value:new P},r={value:1};e.name=`drift`;let i=(e,t,n=-1)=>{let r=new lt,i=new Float32Array(e*4);for(let n=0;n<e;n++)i.set(t(),n*4);return r.setAttribute(`position`,new ge([-1,n,0,1,n,0,1,1,0,-1,1,0],3)),r.setIndex([0,1,2,0,2,3]),r.setAttribute(`aSeed`,new ot(i,4)),r.instanceCount=e,r},a=V?2800:1500,o=0,s=0,c=new k(i(a,()=>[t()-.5,t()-.5,t()-.5,(o+++.5)/a]),new z({name:`continent-falling`,vertexShader:h0,fragmentShader:g0,transparent:!0,depthWrite:!1,uniforms:{uTime:H.uTime,uGust:r,uAir:n,uFall:{value:new le},uLit:{value:1}}})),l=new k(i(420,()=>[t()-.5,t()-.5,t()-.5,(s+++.5)/420]),new z({name:`continent-glowing`,vertexShader:_0,fragmentShader:ev,transparent:!0,depthWrite:!1,blending:2,uniforms:{uTime:H.uTime,uGust:r,uAir:n,uGlowMix:{value:new P},uNight:U.uNight}})),u=new k(i(90,()=>[(t()-.5)*tv,(t()-.5)*tv,t(),t()],0),new z({name:`continent-beams`,vertexShader:nv.replace(`WOOD_LAYER`,(X.indexOf(`litter`)*3).toFixed(1)),fragmentShader:rv,transparent:!0,depthWrite:!1,side:2,blending:2,uniforms:{..._f,uTime:H.uTime,uAir:n,uSunDir:U.uSunDir,uSunCol:U.uSunCol,uBeams:{value:0}}}));for(let[t,n]of[u,c,l].entries())n.frustumCulled=!1,n.renderOrder=11+t,n.matrixAutoUpdate=!1,e.add(n);let d=c.material.uniforms,f=l.material.uniforms,p=u.material.uniforms;return{object:e,update(e,t,i,a){let o=e.y-i;n.value.copy(e),r.value=t.wind;let s=t.ember*.4,m=Math.max(1,t.rain+t.snow+s+t.sand);d.uFall.value.set(t.rain/m,t.snow/m,s/m,(o<14?t.sand*.5:0)/m),V&&(fn.uWet.value=.6+.9*t.rain),d.uLit.value=1-.72*U.uNight.value,c.visible=t.rain+t.snow+s+t.sand>.02,f.uGlowMix.value.set(t.ember*.55,o<14?t.motes*.42:0,0),l.visible=t.ember+t.motes>.02,p.uBeams.value=t.beams*a*.3,u.visible=t.beams*a>.03&&o<40},dispose(){V&&(fn.uWet.value=.6),e.removeFromParent();for(let e of[c,l,u])e.geometry.dispose(),e.material.dispose()}}}var av=2,ov={uWoodEye:{value:new P},uWoodEnd:{value:new or(760,3e3)}},sv=`
attribute vec4 aAt; // foot of the tree, scale
attribute vec4 aWhat; // portrait, dice, brightness, from how many metres on (in fours)
const vec3 aFx = vec3( 0.0 );
uniform sampler2D uFrames;
uniform vec3 uWoodEye;
uniform vec2 uWoodEnd;
varying vec2 vUvA;
varying vec3 vR, vU, vF;
varying float vShade;
${lm}
${_i}
#ifdef GROVES
attribute vec2 aFoot; // height there on squares of 32 and of 64 metres
#endif
`,cv=`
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
`,lv=`
#include <color_fragment>
vec2 cardPx = fwidth( vUvA ) * ${um.toFixed(1)};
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
`;function uv(e,t,n,r){let i=new F,a=new Map,o={near:[],far:[]},s=new P(1e9,0,0),c=[!1,!0].map(e=>Array.from({length:av},()=>to(e)));i.name=`woods`;let l={near:0,far:0,cards:0},u=e=>{let t=nr({key:e?`continent-groves`:`continent-trees`,surfaced:!1,patch:t=>{Object.assign(t.uniforms,ov,n.uniforms,{uEye:W.uEye,uReach:W.uReach}),t.vertexShader=(e?`#define GROVES
`:``)+t.vertexShader.replace(`attribute vec3 aFx;`,sv).replace(/#include <beginnormal_vertex>[^\n]*\n[^\n]*/,`vec3 transformed;
${cv}
vec3 objectNormal = vF;`).replace(`#include <begin_vertex>`,``),t.fragmentShader=t.fragmentShader.replace(`void main() {`,`uniform sampler2D uSheet, uSheetN;
varying vec2 vUvA;
varying vec3 vR, vU, vF;
varying float vShade;
void main() {`).replace(`#include <color_fragment>`,lv).replace(`#include <normal_fragment_maps>`,`vec3 cardN = normalize( textureLod( uSheetN, vUvA, cardRead ).rgb / max( pic.a, 0.01 ) * 2.0 - 1.0 );
normal = normalize( ( viewMatrix * vec4( vR * cardN.x + vU * cardN.y + vF * cardN.z, 0.0 ) ).xyz );`)}});return t.vertexColors=!1,t.side=2,t},d=[u(!1),u(!0)],f=new M(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3),p=new M(new Float32Array([0,0,1,0,0,1,0,0,1,0,0,1]),3),m=new M(new Uint16Array([0,1,2,0,2,3]),1),h=new _e(new Uint8Array(2359296),192,192,64);h.format=en,h.minFilter=h.magFilter=dt,h.needsUpdate=!0,W.uUnder.value=h;let g=new Float64Array(64).fill(-1),_=(e,t)=>{let n=(e.i&7)+(e.j&7)*8,r=h.image.data,i=n*192*192;if(t)r.set(t,i),g[n]=e.key;else if(g[n]===e.key)r.fill(0,i,i+36864),g[n]=-1;else return;h.addLayerUpdate(n),h.needsUpdate=!0},v=e=>{let t=to(e),n=new lt,r=new ot(t.at,4),a=new ot(t.what,4),o=new ot(t.foot,2);o.setUsage(de),e&&n.setAttribute(`aFoot`,o),r.setUsage(de),a.setUsage(de),n.setAttribute(`position`,f),n.setAttribute(`normal`,p),n.setIndex(m),n.setAttribute(`aAt`,r),n.setAttribute(`aWhat`,a),n.instanceCount=0,n.boundingSphere=new rn;let s=new k(n,d[+!!e]);return s.name=e?`groves`:`trees`,s.matrixAutoUpdate=!1,s.visible=!1,s.receiveShadow=!1,i.add(s),{far:e,key:0,i:0,j:0,mesh:s,geo:n,at:r,what:a,foot:o,owners:[],own:new Uint8Array(t.what.length/4),count:0,stale:!0,busy:!1,gone:!1}},y=(e,t,n)=>+!!e+((t+64)*256+n+64)*2,b=(t,n,r)=>{let i=Math.max(n*t-s.x,0,s.x-(n+1)*t),a=Math.max(r*t-s.z,0,s.z-(r+1)*t),o=Math.max(0,s.y-60-Math.max(0,uo(e,(n+.5)*t,(r+.5)*t)));return Math.sqrt(i*i+a*a+o*o)},x=[],S=!1,C=(e,t)=>{let i=e.at.array,a=e.what.array,o=e.foot.array,s=e.far?fo:256,c=t.count;e.at.array=t.at,e.what.array=t.what,e.foot.array=t.foot,t.at=i,t.what=a,t.foot=o,e.far||_(e,t.shade),l.cards+=c-e.count,e.count=c,e.busy=!1;for(let r of t.subjects)e.owners.push(`grove`in r?n.grove(r.grove):n.tree(r.kind,r.variant));let u=e.at.array,d=e.what.array;for(let t=0;t<c;t++)e.own[t]=e.far||r(u[t*4],u[t*4+2],1)?d[t*4]:255;c?(e.geo.boundingSphere.center.set((e.i+.5)*s,(t.lo+t.hi)/2,(e.j+.5)*s),e.geo.boundingSphere.radius=Math.hypot(s,s,t.hi-t.lo)/2+20,e.at.clearUpdateRanges(),e.at.addUpdateRange(0,c*4),e.at.needsUpdate=!0,e.far&&(e.foot.clearUpdateRanges(),e.foot.addUpdateRange(0,c*2),e.foot.needsUpdate=!0),w(e)):e.mesh.visible=!1},w=e=>{if(e.stale||e.busy||!e.count)return;let t=e.what.array;for(let n=0;n<e.count;n++){let r=e.owners[e.own[n]];t[n*4]=r?T(r):255}e.what.clearUpdateRanges(),e.what.addUpdateRange(0,e.count*4),e.what.needsUpdate=!0,e.geo.instanceCount=e.count,e.mesh.visible=!0},T=e=>e.slot<0?255:e.slot;n.onReady=()=>{for(let e of a.values())w(e)};let E=e=>{!e.far&&!e.stale&&_(e,null),a.delete(e.key),e.mesh.visible=!1,e.gone=!0,l.cards-=e.count,e.count=0,e.owners.length=0,o[e.far?`far`:`near`].push(e)};return{object:i,stats:l,wants(e){for(let t of x)if(t.d<e)return!0;for(let t of a.values())if(t.busy&&!t.far&&b(256,t.i,t.j)<e)return!0;return!1},look(e){s.copy(e),ov.uWoodEye.value.copy(e),n.tick();let[t,r]=[ov.uWoodEnd.value.x*1.05,ov.uWoodEnd.value.y];W.uUnderEnd.value=t*.92;for(let e of[...a.values()])!e.busy&&b(e.far?1024:256,e.i,e.j)>(e.far?r:t)+(e.far?300:90)&&E(e);x=[];for(let e of[!1,!0]){let i=e?fo:256,o=e?r:t,c=Math.floor((s.x-o)/i),l=Math.floor((s.x+o)/i),u=Math.floor((s.z-o)/i),d=Math.floor((s.z+o)/i),f=5120/i;for(let r=Math.max(-f,u);r<=Math.min(f-1,d);r++)for(let u=Math.max(-f,c);u<=Math.min(f-1,l);u++){let c=b(i,u,r),l=a.get(y(e,u,r));if(!(c>o||e&&Math.hypot(Math.max(Math.abs(s.x-u*i),Math.abs(s.x-(u+1)*i)),Math.max(Math.abs(s.z-r*i),Math.abs(s.z-(r+1)*i)))<t*.85)){if(l&&!l.stale)for(let e of l.owners)n.touch(e);else l?.busy||x.push({far:e,i:u,j:r,d:c*(e?.5:1)})}}}x.sort((e,t)=>t.d-e.d)},order(){for(;;){let e=x[x.length-1];if(!e||t.under(`near`)+t.under(`far`)>=av)break;x.pop();let n=a.get(y(e.far,e.i,e.j));if(n||(n=o[e.far?`far`:`near`].pop()??v(e.far),n.far=e.far,n.i=e.i,n.j=e.j,n.key=y(e.far,e.i,e.j),n.gone=!1,n.owners.length=0,a.set(n.key,n)),n.busy)continue;let r=n,i=r.stale&&r.count>0;r.busy=!0,t.ask({k:e.far?`far`:`near`,i:e.i,j:e.j,out:c[+!!e.far].pop()},e=>{S||(i&&(r.owners.length=0),r.stale=!1,r.gone?(r.busy=!1,o[r.far?`far`:`near`].push(r)):C(r,e),c[+!!r.far].push(e))}),l.near=l.far=0;for(let e of a.values())e.far?l.far++:l.near++}return x.length>0||t.under(`near`)+t.under(`far`)>0},stir(e,t){let n=a.get(y(!1,Math.floor(e/256),Math.floor(t/256)));n&&!n.busy&&(n.stale=!0,x.push({far:!1,i:n.i,j:n.j,d:0}))},dispose(){S=!0,i.removeFromParent();for(let e of[...a.values(),...o.near,...o.far])e.geo.dispose();for(let e of d)e.dispose();h.dispose(),W.uUnder.value=null,a.clear(),n.onReady=null}}}var dv=1.8,fv=.14,pv=320,mv=420,hv={sea:new A(`#1b5663`),lake:new A(`#1f5a5c`),river:new A(`#2b5a50`),swamp:new A(`#38411f`),lava:new A(`#a8300a`)},gv=26,_v=400,ey=()=>({land:i(),trees:(e,t)=>m(e,t).scatter,labour:rs()});function*ty(e,t=ey()){let n=new F,{land:r}=t,a=new P(1e9,0,0),o=sf[2],s=2;n.name=`env:${e.id}`,io(V);let c=(e,t)=>uo(r,e,t),l=t.labour??_o(ts(r,t.trees),null),u=g_(l),d=l_(r.rivers),f=ol(r.sites,r.roads,c);yield .02;let p=p0(r.roads);yield .05;let m=el(),h=uh(),g=sm(mt-.5),_=ud(h,()=>{a.set(1e9,0,0)}),v=uu(h,c,_),y=mr(),b=(e,n)=>{let r=t.trees(e,n);return r.some(e=>!v.free(e.x,e.z,e.r))?r.filter(e=>v.free(e.x,e.z,e.r)):r},x=_d(h,r,l,b,()=>o),S=uv(r,l,g,v.free),C=ep(r,u),w=hp(C),T=V?di(b):null,E=iv(),D=of(r),ee=gm(),te=r===i()?os():null,ne=r===i()?mh():null,re=mg(c),O=r===i()?oi():null,ie=ss(c);n.add(u.object,d.object,f.object,w.object,h.object,S.object,y.mesh,m.object,E.object,D.object,ee.object,re.object,ie.object),O&&n.add(O.object);let ae=h1(r,b,v.free);n.add(ae.mesh);let A=new F,oe=new N;oe.setAttribute(`position`,new M(new Float32Array(9),3)),A.visible=!1,A.name=`samples`;for(let e of[u.water,on()])A.add(new k(oe,e));n.add(A),m.sky.onBeforeRender=e=>{g.paint(e)};let se=()=>{let e=[];for(let t of B.all())t.yards&&e.push(...t.yards());p.setYards(e)};se(),v.onYards=se,v.onDust=(e,t,n,r)=>y.dust(e,t,n,r,.2),v.onClear=(e,t)=>{T?.stale(),x.stir(e,t),S.stir((e+.5)*64,(t+.5)*64)};let j=new P,ce=new P,le=-1,ue=0,de=null,fe=null,pe=1,me=()=>{a.copy(j),de=r.water(j.x,j.z),v.look(j),f.look(j),O?.look(j),x.look(j),S.look(j),h.refresh(j),re.look(j),y.assign(v.standing,j.x,j.z),le!==v.version&&(p.setLamps(ee.light(v.standing)),T?.stale()),le=v.version},he=(e,t)=>{let n=u.order(),r=x.order(),i=S.order(),a=p.work(e,t)||C.work(e)||(T?.work(e)??!1)||h.work(e)||v.work(e)||(O?.work(e)??!1)||f.work(e)||g.work(e)||ie.work(e);return l.work(e,t)||a||n||r||i},ge={object:n,terrain:u,air:m,models:h,woods:S,portraits:g,labour:l,sun:m.sun,mood:m.mood,get arrived(){return pe},ceiling:_.ceiling,setDetail(e){e!==s&&(s=e,o=sf[e],W.uReach.value=o.reach,ov.uWoodEnd.value.set(o.cards,o.groves),h.finesse(...o.things),a.set(1e9,0,0))},update(e,t,n,i){H.uTime.value=t,hn.on=!0,hn.x=n.x,hn.z=n.z,i?j.copy(i.position):j.set(n.x,n.y+3,n.z),u.look(j),p.update(n.x,n.z),(ue+=e)>fv&&j.distanceToSquared(a)>25||le!==v.version?(ue=0,me()):re.look(j);let s=1-Math.min(1,Math.max(0,(j.y-r.height(j.x,j.z)-26)/22));if(s>0&&(C.update(j.x,j.z),T?.update(j.x,j.z)),ae.mesh.visible=s>0,s>0&&ae.update(e,t,n.x,n.z),w.update(j.x,j.z,s*o.cover,o.green,i??null),V&&un(n.x,n.z,e),Math.hypot(n.x-ce.x,n.z-ce.z)>pv&&(fe=ge.settle(n.clone(),j.clone(),mv),pe=0),ce.copy(n),!fe)he(performance.now()+dv,!1);else for(let t=performance.now()+Math.min(_v,Math.max(gv,e*500));performance.now()<t;){let e=fe.next();if(e.done){fe=null,pe=1;break}pe=Math.min(.99,e.value)}v.update(e),_.update(e,n,i?i.position:null),y.update();let c=Math.max(0,r.height(n.x,n.z));m.update(e,n,j,c),E.update(j,m.mix.now,c,m.hour.strength*(1-m.mix.now.cover*.5)),D.update(j,m.cloud,m.under,m.mood.fog),ie.update(e,D.over,j,m.cloud,m.under,m.mood.fog);let l=de!==null&&j.y<de.level-.05;if(m.sky.visible=!l,l){let e=hv[de.kind],t=.12+.88*m.hour.day;m.mood.fog.copy(e).multiplyScalar(t),m.mood.sky.copy(m.mood.fog),H.uHaze.value.set(.075,0,0,0),H.uHazeSun.value.w=0}D.within>0&&(H.uHaze.value.x+=D.within*.035)},*settle(e,t,n=1/0){j.copy(t),ce.copy(e),p.update(e.x,e.z),u.look(j),me(),t.y-r.height(t.x,t.z)<48&&C.update(t.x,t.z);let i=!1;for(;;){let e=he(0,!0)&&(n===1/0||u.wants(n)||x.waiting||S.wants(n)||v.wants(n)||h.waiting);if(!e&&!i)i=!0,C.stale(),T?.stale(),t.y-r.height(t.x,t.z)<48&&(C.update(t.x,t.z),T?.update(t.x,t.z));else if(!e)break;yield Math.min(.99,u.ready)}h.refresh(j),w.ripen()},dispose(){hn.on=!1,H.uHaze.value.set(0,0,0,0),H.uHazeSun.value.set(0,0,0,0),H.uShade.value.x=0,H.uPall.value.set(.86,.88,.92,.66),n.removeFromParent(),t.labour||l.dispose(),fe=null,ge.setDetail(2),te?.(),ne?.(),ae.dispose(),re.dispose(),oe.dispose(),w.dispose(),C.dispose(),T?.dispose(),E.dispose(),D.dispose(),ee.dispose(),ie.dispose(),d.dispose(),f.dispose(),_.dispose(),v.dispose(),x.dispose(),S.dispose(),h.dispose(),g.dispose(),u.dispose(),p.dispose(),y.dispose(),m.dispose()}},_e=new P(e.spawn.x,r.height(e.spawn.x,e.spawn.z),e.spawn.z),et=ge.settle(_e,_e.clone().setY(_e.y+4),mv);for(let e=et.next();!e.done;e=et.next())yield .1+.88*e.value;return ge}var ny=(e,t)=>ut(ty(e,t));async function ry(){return await Promise.all([hi(),sn()]),e=>ty(e)}export{ty as continentSteps,ny as createContinent,eg as findBook,ry as loadContinent,B as structureFeed};