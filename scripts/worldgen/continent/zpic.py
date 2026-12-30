import numpy as np, json, sys
from scipy import ndimage as nd
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import cont
Z=np.load('z.npz'); h,sea,acc,rec,od=[Z[k] for k in ('h','sea','acc','rec','od')]; cx0,cx1,cy0,cy1=Z['crop']; ny,nx=h.shape; CELL=10.; S=3
W_=lambda s,c,o=4,g=.5: (cont.noise(max(ny,(nx*2+2)//3)+2,c,s,o,g)[:ny,:nx])
gy,gx=np.gradient(nd.gaussian_filter(h,1.2),CELL); slope=np.hypot(gx,gy); coast=nd.distance_transform_edt(~sea)*CELL
riv=(acc>2600)&~sea; dr=nd.distance_transform_edt(~riv)*CELL; big=(acc>30000)&~sea; db=nd.distance_transform_edt(~big)*CELL; hb=nd.gaussian_filter(h,14); low=h-nd.gaussian_filter(nd.minimum_filter(nd.gaussian_filter(h,2),footprint=np.hypot(*np.ogrid[-18:19,-18:19])<18.5),6)
marsh=(~sea)&(db<190+130*W_(31,20))&(low<7)&(h<26)&(slope<.09)
wood=W_(32,9,4)+.55*np.clip(slope/.18,0,1.6)+.45*np.exp(-(dr/70)**2)-.55*np.exp(-(coast/260)**2)+.30*np.clip((h-60)/120,0,1)
P=json.load(open('zplaces.json')) if len(sys.argv)>1 else []
farm=np.zeros((ny,nx))
for p in P:
    if p.get('farm'): farm=np.maximum(farm,np.exp(-(np.hypot(np.indices((ny,nx))[1]-cx0-p['x']/CELL,np.indices((ny,nx))[0]-cy0-p['z']/CELL)*CELL/p['farm'])**2))
wood-=1.5*farm; forest=(wood>.30)&~marsh&~sea; fir=forest&(h>165+40*W_(33,16)); rock=(slope>.62)&~sea; beach=(~sea)&(coast<55+20*W_(34,40))&(slope<.16); heath=(~forest)&(h>190+30*W_(35,14))&~sea; field=(farm*(1+.4*W_(36,30))>.42)&(slope<.13)&~forest&~marsh&~sea&~beach
col=np.zeros((ny,nx,3))+np.array([146,158,88]); n1=W_(41,90,3)[...,None]
def put(m,c): 
    a=nd.gaussian_filter(m.astype(float),.7)[...,None]; global col; col=col*(1-a)+np.array(c,float)*a
put(heath,(138,136,96)); put(field,(178,166,92)); put(marsh,(98,122,84)); put(fir,(56,84,62)); put(forest&~fir,(76,110,56)); put(beach,(206,190,146)); put(rock,(134,128,118)); col+=n1*4
if field.any():
    YY,XX=np.indices((ny,nx)); u=(XX*.86+YY*.5+5*W_(42,12))/13; v=(-XX*.5+YY*.86+5*W_(43,12))/9; cell=(np.floor(u)*7+np.floor(v)*13).astype(int)%5; tint=np.array([[186,170,96],[160,160,84],[196,184,118],[150,148,78],[172,150,92]],float)[cell]; edge=(np.abs(u-np.round(u))<.07)|(np.abs(v-np.round(v))<.09); tint[edge]=(112,120,66); a=nd.gaussian_filter(field.astype(float),.5)[...,None]*.85; col=col*(1-a)+tint*a
sl=np.s_[cy0:cy1,cx0:cx1]; up=lambda a,o=1: nd.zoom(a[sl].astype(np.float32),S,order=o)
Hh=up(h); bump=(up(forest.astype(float))*(1+.55*np.random.default_rng(3).standard_normal(Hh.shape)))*5; bump=nd.gaussian_filter(bump,1.1)*1.5; G=nd.gaussian_filter(Hh,1.5)+bump; gy,gx=np.gradient(G,CELL/S); ex=1.5; nz=1/np.sqrt(1+(gx*ex)**2+(gy*ex)**2); sh=np.clip((gx*ex*.55+gy*ex*.55+.63)*nz,0,1)
img=np.stack([up(col[...,q]) for q in range(3)],-1)*(.45+.92*sh)[...,None]; sd=up(Z['land'])
d_=up(nd.distance_transform_edt(sea)*CELL); wat=np.array([70,118,128.])*(1-np.clip(d_/900,0,1)[...,None]**.55)+np.array([30,60,82.])*np.clip(d_/900,0,1)[...,None]**.55; m=up(sea.astype(float))>.5; img=np.where(m[...,None],wat,img)
im=Image.fromarray(np.clip(img,0,255).astype(np.uint8)); d=ImageDraw.Draw(im,'RGBA'); A,R_=acc.ravel(),rec.ravel(); sr=sea.ravel()
cxy=lambda i:((i%nx-cx0+.5)*S,(i//nx-cy0+.5)*S)
# rivers as smooth lines, from the mouth up
done=set(); order=[i for i in od.ravel()[:int(Z['c'])] if A[i]>2600 and not sr[i]]; up_of={}
for i in order: up_of.setdefault(int(R_[i]),[]).append(int(i))
heads=[i for i in order if int(i) not in up_of]; heads.sort(key=lambda i:-A[i]); segs=[]
def lineof(i):
    q=[int(i)]; 
    while True:
        j=int(R_[q[-1]]); q.append(j); 
        if j in done or sr[j] or j==q[-2]: break
    return q
tops=sorted(heads,key=lambda i:0)
# longest first: walk from each head down until something already drawn
def length(i):
    k=0; j=int(i)
    while not sr[j] and int(R_[j])!=j: j=int(R_[j]); k+=1
    return k
for i in sorted(heads,key=length,reverse=True):
    q=lineof(i); done.update(q); 
    if len(q)<14: continue
    p=np.array([cxy(j) for j in q],float); w=np.array([min(A[j],A[q[-2]]) for j in q]); p=np.stack([nd.gaussian_filter1d(p[:,e],5,mode='nearest') for e in (0,1)],1); segs.append((p,w))
for wide,c in ((5,(52,74,62,150)),(0,(74,122,136,255))):
    for p,w in segs:
        for t in range(len(p)-1): d.line([tuple(p[t]),tuple(p[t+1])],fill=c,width=int(1.5+wide+(w[t]/2600)**.5*1.7))
        
if __name__=='__main__' and not P:
    im.save('zone.png'); im.resize((im.width*2//3,im.height*2//3),Image.LANCZOS).save('zone.jpg',quality=88); print(im.size,'forest',forest[sl][~sea[sl]].mean().round(2),'marsh',marsh[sl].mean().round(3),'rock',rock[sl].mean().round(3))
