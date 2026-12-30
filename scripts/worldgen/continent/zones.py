"""The continent in zones: everybody belongs to the middle he reaches most easily, so that borders fall on ridges, great rivers and edges of forest, marsh and desert."""
import numpy as np, json, glob
from scipy import ndimage as nd
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
from PIL import Image, ImageDraw, ImageFont
import draw as M
n,m=M.n,M.m; h,sea,bio,slope=M.h,M.sea,M.bio,M.slope; acc=np.where(sea,0,M.acc); X,Y=M.X,M.Y
Z=[('Western Cape',.125,.395),('Mist Lakes',.285,.285),('Norhaven Woods',.40,.17),('Pinewatch Highlands',.525,.15),('North Coast',.635,.215),('Northmouth',.715,.315),('Western Moors',.385,.385),('Saltmouth Coast',.335,.545),('Eastwood Vale',.435,.55),('Southwest Cape',.345,.69),('Giant Forest',.535,.60),('Central Plains',.545,.36),('Kingsford Fields',.60,.49),('Great Marsh',.69,.42),('Southport Coast',.655,.70),('Range Foothills',.775,.47),('Frozen Highlands',.87,.12),('High Peaks',.865,.42),('Floating Mountains',.875,.60),('Stonebridge',.925,.73),('Western Steppe',.965,.27),('Frosthaven Woods',1.055,.105),('Drywater Steppe',1.17,.262),('Eastwatch',1.10,.36),('Mesa Desert',1.085,.50),('Dry Hills',.965,.43),('Fire Lands',1.015,.585),('Redcliff Coast',1.11,.70),('Icebay',1.15,.035),('Eastern Woods',1.165,.565)]
k=2; f=lambda a: a[::k,::k]; hs=nd.gaussian_filter(h,2.5); tpi=hs-nd.gaussian_filter(h,14); big=nd.maximum_filter(acc,3)
kind=np.array([0,0,1,2,3,3,3,4,5,0,6])[bio]; kind=nd.median_filter(kind,9); edge=(nd.maximum_filter(kind,3)!=nd.minimum_filter(kind,3))&~sea
c=1+(slope/.16)**2+np.clip(tpi/30,0,9)+14*np.clip((np.log10(np.maximum(big,1))-3.75)/.5,0,1)+3.5*edge; c[sea]=60
C=f(nd.maximum_filter(c,2)); a,b=C.shape; idx=np.arange(a*b).reshape(a,b); r_,c_,v_=[],[],[]
for dy,dx in ((0,1),(1,0),(1,1),(1,-1)):
    A=idx[:a-dy,max(0,-dx):b-max(0,dx)]; B=idx[dy:,max(0,dx):b-max(0,-dx)]; w=(C.ravel()[A]+C.ravel()[B])/2*np.hypot(dy,dx); r_.append(A.ravel()); c_.append(B.ravel()); v_.append(w.ravel())
G=coo_matrix((np.concatenate(v_),(np.concatenate(r_),np.concatenate(c_))),(a*b,a*b)).tocsr(); src=[int(y*n)//k*b+int(x*n)//k for _,x,y in Z]
D,P,S=dijkstra(G,directed=False,indices=src,return_predecessors=True,min_only=True); who=np.array([src.index(int(s)) if s>=0 else -1 for s in S]).reshape(a,b)

hl=f(nd.gaussian_filter(h,5)); xx,yy=f(X)+.012*f(M.noise(n,16,301,4)),f(Y)+.012*f(M.noise(n,16,302,4)); ix=lambda q:[z[0] for z in Z].index(q)
who[(hl>470)&(xx>.785)&(xx<.935)&(yy>.215)&(yy<.545)]=ix('High Peaks')
who[((xx-.885)/.055)**2+((yy-.600)/.045)**2<1]=ix('Floating Mountains'); who[((xx-1.022)/.058)**2+((yy-.585)/.038)**2<1]=ix('Fire Lands')
who=np.where(f(sea)&(who>=0),who,who); votes=np.stack([nd.gaussian_filter((who==i).astype(np.float32),3.2) for i in range(len(Z))]); who=votes.argmax(0); who=np.kron(who,np.ones((k,k),int)); who=np.where(sea,-1,who)
np.save('who.npy',who); T=2; W=np.kron(who,np.ones((T,T),int))
# what each border is made of
ridge=(tpi>16)|(slope>.32); water=nd.maximum_filter(acc,9)>4200; wet=nd.maximum_filter((bio==10),9); em=nd.maximum_filter(edge,9)
rows={}; B=np.zeros((n,m),np.uint8)
for dy,dx in ((0,1),(1,0)):
    p,q=who[:n-dy,:m-dx],who[dy:,dx:]; e=(p!=q)&(p>=0)&(q>=0); ys,xs=np.nonzero(e)
    for y,x in zip(ys,xs):
        t=1 if ridge[y,x] else 2 if water[y,x] else 3 if wet[y,x] else 4 if em[y,x] else 5
        B[y,x]=t; key=tuple(sorted((int(p[y,x]),int(q[y,x])))); rows.setdefault(key,[0]*6)[t]+=1
coastn=[0]*len(Z); ce=(~sea)&nd.binary_dilation(sea)
for i in range(len(Z)): coastn[i]=int((ce&(who==i)).sum())
area=[float((who==i).sum())*(M.dx/1000)**2 for i in range(len(Z))]; out=[]
for i,(nm,_,_) in enumerate(Z):
    t=np.sum([v for q,v in rows.items() if i in q] or [[0]*6],0); s=t.sum()+coastn[i]; out.append((nm,round(area[i]),[round(100*coastn[i]/s)]+[round(100*int(v)/s) for v in t[1:]]))
for o in out: print(f'{o[0]:22s} {o[1]:4d} km2  sea {o[2][0]:3d}  ridge {o[2][1]:3d}  river {o[2][2]:3d}  marsh {o[2][3]:3d}  edge {o[2][4]:3d}  open {o[2][5]:3d}')
np.save('B.npy',B); json.dump(out,open('zones.json','w'))

# ── the picture ──
import final as F_
im=Image.open('map.png').convert('RGB'); a_=np.asarray(im).astype(float); pal=np.random.default_rng(5).permutation(len(Z)); import colorsys
t=np.array([[v*255 for v in colorsys.hls_to_rgb((pal[i]*.381)%1,.52,.42)] for i in range(len(Z))]); W2=np.kron(who,np.ones((2,2),int)); tint=t[np.maximum(W2,0)]; al=np.where(W2>=0,.17,0)[...,None]; a_=a_*(1-al)+tint*al
fg=1.215+.030*M.noise(n,6,91,5)-X; g_=np.clip(.5-fg/.075,0,1); s_=.972+.012*M.noise(n,8,92,4)-Y; g_=np.maximum(g_,np.clip(.5-s_/.045,0,1)); g_=nd.zoom(g_*g_*(3-2*g_),2,order=1)[...,None]
paper=np.array([112,106,92.])+nd.zoom(M.noise(n,60,93,4),2,order=1)[...,None]*3.2
CO={1:(74,44,26),2:(38,120,196),3:(60,120,96),4:(226,206,120),5:(236,92,72)}; WD={1:9,2:9,3:7,4:6,5:7}
BB=np.zeros((2*n,2*m),np.uint8)
B2=nd.maximum_filter(B,3); lab=B.copy()
# the kind of a stretch is what most of it is
near=np.stack([nd.gaussian_filter((B==t_).astype(np.float32),9) for t_ in range(1,6)]); near[4]*=.8; kindb=near.argmax(0)+1
e=(B>0); e2=nd.zoom(nd.gaussian_filter(e.astype(np.float32),1.1),2,order=1); k2=np.kron(kindb,np.ones((2,2),np.uint8)); line=e2>.16; rim=e2>.09
a_[rim]=a_[rim]*.45; 
for t_,c_ in CO.items(): a_[line&(k2==t_)]=c_
a_=a_*(1-g_)+paper*g_; im=Image.fromarray(np.clip(a_,0,255).astype(np.uint8)); d=ImageDraw.Draw(im,'RGBA')
st=[q[0] for q in Z].index('Saltmouth Coast'); ms=(W2==st); ol=nd.binary_dilation(ms,iterations=5)&~nd.binary_erosion(ms,iterations=5); arr=np.asarray(im).copy(); arr[ol]=(255,214,92); im=Image.fromarray(arr); d=ImageDraw.Draw(im,'RGBA')
fnt=F_.font(30,b=True); size=np.bincount(who[(who>=0)&(X<1.2)&(Y<.96)],minlength=len(Z))
for i,(nm,x,y) in enumerate(Z):
    if size[i]<4000: continue
    mk=(who==i)&(X<1.19)&(Y<.955); dd=nd.distance_transform_edt(mk); dd=nd.gaussian_filter(dd,4); q=int(np.argmax(dd)); yy_,xx_=divmod(q,m); w=nm.split(' '); s1=nm if len(nm)<10 else None
    if s1: F_.text(d,(xx_*2,yy_*2),nm,fnt)
    else:
        h1=' '.join(w[:-1]); F_.text(d,(xx_*2,yy_*2-16),h1,fnt); F_.text(d,(xx_*2,yy_*2+16),w[-1],fnt)
    if i==st: F_.text(d,(xx_*2,yy_*2+48),'(start)',F_.font(28),fill=(255,220,110))
y0=2*n-70; x0=40
for t_,nm in ((1,'mountains or cliffs'),(2,'river'),(3,'marsh'),(4,'edge of a different landscape'),(5,'open, needs a border')):
    d.line((x0,y0,x0+60,y0),fill=CO[t_]+(255,),width=12); F_.text(d,(x0+74,y0),nm,F_.font(28),anchor='lm'); x0+=110+int(d.textlength(nm,font=F_.font(28)))
F_.text(d,(1350*2,400*2),'Uncharted',F_.font(54,it=True),fill=(58,52,42),edge=(140,132,114)); im.save('zones.png'); im.resize((1920,1280),Image.LANCZOS).save('zones.jpg',quality=90)
