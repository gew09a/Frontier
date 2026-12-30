import json,sys
PL=[('Portal Camp','ours',338,418,0),('Greenfield','village',505,352,520),('Saltmouth','port',300,722,300),('Northwatch','fort',690,182,0),('Northwood Mill','works',862,318,0),('Longbridge','village',676,600,380),('Southwood Camp','works',470,935,0),('Stonehill Quarry','works',800,862,0),('Riverwatch','fort',1040,345,0),('Highridge Mine','works',1310,398,0),('Eastbrook','village',1010,560,330),('Vhar War Camp','camp',1178,770,0),('Southford','village',765,1090,420),('Eastgate','fortress',1440,545,0)]
json.dump([dict(name=n,kind=k,x=x*5.,z=y*5.,farm=f) for n,k,x,y,f in PL],open('zplaces.json','w')); sys.argv=['x','1']
import numpy as np
from zpic import *
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
E=[(0,1),(0,2),(1,2),(1,3),(1,5),(1,4),(3,4),(4,8),(4,5),(2,5),(2,6),(5,6),(5,7),(5,10),(6,12),(7,12),(7,10),(8,9),(8,10),(10,11),(9,13),(10,13),(11,13),(11,12)]
k=2; Hh2=h[::k,::k]; a,b=Hh2.shape; gy2,gx2=np.gradient(nd.gaussian_filter(h,1.5),CELL); sl2=np.hypot(gx2,gy2)[::k,::k]; w2=nd.maximum_filter(riv,3)[::k,::k]; c=1+(sl2/.11)**2+w2*7+nd.gaussian_filter(marsh.astype(float),2)[::k,::k]*2.2; c[sea[::k,::k]]=1e4; c[sl2>.75]=4e3
idx=np.arange(a*b).reshape(a,b); r_,c_,v_=[],[],[]
for dy,dx in ((0,1),(1,0),(1,1),(1,-1),(1,2),(2,1),(1,-2),(2,-1)):
    A_=idx[:a-dy,max(0,-dx):b-max(0,dx)]; B_=idx[dy:,max(0,dx):b-max(0,-dx)]; w=(c.ravel()[A_]+c.ravel()[B_])/2*np.hypot(dy,dx); r_.append(A_.ravel()); c_.append(B_.ravel()); v_.append(w.ravel())
v=np.concatenate(v_); r_=np.concatenate(r_); c_=np.concatenate(c_)
def cell(x,z): return int((z/CELL+cy0)//k)*b+int((x/CELL+cx0)//k)
pos=[(p['x'],p['z']) for p in P]+[(2150,30),(7780,2860)]; E+= [(1,14),(13,15)]; paths=[]; cc=np.ones(a*b)
for i,j in sorted(E,key=lambda e:np.hypot(pos[e[0]][0]-pos[e[1]][0],pos[e[0]][1]-pos[e[1]][1])):
    G=coo_matrix((v*np.minimum(cc[r_],cc[c_]),(r_,c_)),(a*b,a*b)).tocsr(); D,Q=dijkstra(G,directed=False,indices=cell(*pos[i]),return_predecessors=True); q=cell(*pos[j]); path=[]
    while q>=0: path.append(q); q=Q[q]
    cc[path]=.35; pp=np.array([((q%b*k-cx0+1)*S,(q//b*k-cy0+1)*S) for q in path],float); pp=np.stack([nd.gaussian_filter1d(pp[:,e],3,mode='nearest') for e in (0,1)],1); paths.append((i,j,pp))
np.save('zroads.npy',np.array([(i,j,pp) for i,j,pp in paths],dtype=object),allow_pickle=True)
for wd,cl in ((11,(48,36,22,190)),(6,(206,182,134,255))):
    for i,j,pp in paths: d.line([tuple(q) for q in pp],fill=cl,width=wd,joint='curve')
import glob
def font(sz,s='Bold'): return ImageFont.truetype(glob.glob('/usr/share/fonts/**/LiberationSerif-'+s+'.ttf',recursive=True)[0],sz)
def text(xy,s,f,fill=(248,240,218),anchor='mm',w=4): d.text(xy,s,font=f,fill=fill,stroke_width=w,stroke_fill=(20,22,20),anchor=anchor)
KC={'ours':(86,150,226),'village':(240,226,190),'port':(240,226,190),'works':(214,166,92),'fort':(208,72,54),'camp':(208,72,54),'fortress':(208,72,54)}; KN={'ours':'our camp','village':'village','port':'port town','works':'','fort':'enemy watch','camp':'main enemy camp','fortress':'enemy fortress'}
for p in P:
    x,y=p['x']/CELL*S,p['z']/CELL*S; r=22 if p['kind'] in('fortress','ours','port') else 16; d.ellipse((x-r-5,y-r-5,x+r+5,y+r+5),fill=(24,22,18,255)); d.ellipse((x-r,y-r,x+r,y+r),fill=KC[p['kind']]+(255,)); 
    left=p['name'] in('Eastgate',); X_=x-r-16 if left else x+r+14; text((X_,y-8),p['name'],font(46),anchor='rm' if left else 'lm'); 
    if KN[p['kind']]: text((X_,y+30),KN[p['kind']],font(32,'Italic'),anchor='rm' if left else 'lm',w=3,fill=(222,214,192))
for s,x,y in (('Western Sea',150,1240),('Portal Bay',215,560),('North gate',300,235),('East gate',2235,905),('Marsh',1075,690),('Marsh',1130,1030)): 
    if x: text((x,y),s,font(44,'Italic'),fill=(214,224,226))
km=1000/CELL*S; d.line((60,im.height-60,60+km,im.height-60),fill=(250,246,232,255),width=8); text((60+km/2,im.height-92),'1 km',font(36))
# Does the border hold? Walk from the camp wherever it is not too steep, and see whether one gets out other than by the two gates.
gyb,gxb=np.gradient(nd.gaussian_filter(h,.6),CELL); ok=(np.hypot(gxb,gyb)<.84)&~sea; z0=np.indices(h.shape); gate=np.zeros_like(sea)
for X_,Y_ in ((330*S/2*0+525,262),(2262,850)): d.rectangle((X_-26,Y_-9,X_+26,Y_+9),fill=(150,40,32,255),outline=(20,18,16,255),width=4)
for x,z in ((1600,750),(7300,2760)): gate|=np.hypot((z0[1]-cx0)*CELL-x,(z0[0]-cy0)*CELL-z)<260
im.save('zonemap.png'); im.resize((im.width*2//3,im.height*2//3),Image.LANCZOS).save('zonemap.jpg',quality=90)
lab,_=nd.label(ok&~gate); me=lab[int(cy0+P[0]['z']/CELL),int(cx0+P[0]['x']/CELL)]; got=lab==me; out=got.copy(); out[cy0:cy1,cx0:cx1]=False; print('gets out:',int(out.sum()),'reaches of 14:',sum(got[int(cy0+p['z']/CELL),int(cx0+p['x']/CELL)] for p in P)); np.save('got.npy',got)
g=np.asarray(im.convert('RGB')).copy()[::3,::3]; t=got[cy0:cy1,cx0:cx1]; g[~t]=g[~t]*.35; Image.fromarray(g).save('got.jpg')
