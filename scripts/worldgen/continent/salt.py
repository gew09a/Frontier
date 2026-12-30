"""The Saltmouth Coast cut out of the continent, at the size of the game: 8 x 8 km, 10 m cells, worn on, with its borders as rock. Writes salt.npz: everything the land maker of the second world needs."""
import numpy as np, ctypes as C
from scipy import ndimage as nd
import cont; from cont import L
import draw as M
SC=32768.; CX,CY=.3135,.533; CELL=10.; n=851            # metres to one map height; the middle of the window; points
who=np.load('who.npy'); l=[q for q in open('zones.py').read().split('\n') if q.startswith('Z=[')][0]; Z=eval(l[2:]); me=[z[0] for z in Z].index('Saltmouth Coast')
g=(np.arange(n)-(n-1)/2)*CELL; X,Z_=np.meshgrid(g,g); U,V=X/SC+CX,Z_/SC+CY
NN=n; W_=lambda s,c,o=4,g=.5: cont.noise(NN,c,s,o,g)[:, :NN]
N=1024; smp=lambda a,u=U,v=V,o=1: nd.map_coordinates(a.astype(np.float32),[v*N-.5,u*N-.5],order=o,mode='nearest')
du,dv=.0042*W_(5,9),.0042*W_(6,9); fu,fv=.0011*W_(7,40),.0011*W_(8,40)
H=smp(nd.gaussian_filter(M.h,.8),U+du,V+dv); land=smp(M.land,U+du+fu,V+dv+fv); sea=land<0
mine=smp(nd.gaussian_filter((who==me).astype(np.float32),2.2),U+du,V+dv)
lnd=nd.gaussian_filter((~sea).astype(float),3)
# the border on land: metres to the line between this zone and the others (within: positive)
oth=smp(nd.gaussian_filter(((who>=0)&(who!=me)).astype(np.float32),2.2),U+du,V+dv); m0=(mine>oth)&(mine+oth>.03)&(Z_>-3860+60*W_(24,12,3)); d_in=nd.distance_transform_edt(m0)*CELL-nd.distance_transform_edt(~m0)*CELL
edge=(nd.binary_dilation(m0)&~m0)&((oth>.12)|(Z_<-3600))&(nd.gaussian_filter((~sea).astype(np.float32),2)>.05)
wall=nd.distance_transform_edt(~edge)*CELL
rough=np.clip(.75+.45*W_(23,14,4),.35,1.4); crest=np.exp(-(wall/(250*rough+120))**2)*(.6+.4*rough)
# the river gap in the east: where the water comes through, and the three other ways out
river0=None
h=np.where(sea,0,np.maximum(H,.8)); lowl=np.exp(-np.maximum(h-20,0)/60)
K=np.exp(.5*W_(11,16)); R=np.ones((n,n),np.float32)
A=smp(np.log(np.maximum(np.where(M.sea,0,M.acc),1))); vale=np.exp(-np.maximum(9.6-A,0)/.9)*(1-0*A)
up_=(.012+.075*np.clip(H/300,0,1)**1.2+.52*crest*(1-.96*np.clip(vale,0,1)**.5)); K=K*(1+3*vale); sm=.42+1.15*np.clip(crest*1.5-.25,0,1)
f=lambda a: np.ascontiguousarray(a.astype(np.float32)); h=f(nd.gaussian_filter(h,2)+np.where(sea,0,W_(9,26,4)*3+.5)); h[sea]=0; h=np.maximum(h,0); S=np.ascontiguousarray(sea.astype(np.uint8)); smf=f(sm)
L.erode(n,n,h,S,R,f(up_*8),f(K*.030),CELL,1.,46,.45,.03,.6,smf.ctypes.data)
h=np.where(sea,0,h).astype(np.float32); rec=np.zeros((n,n),np.int32); od=rec.copy(); acc=np.zeros((n,n),np.float32); fill=acc.copy(); c=C.c_int(0); L.drain(n,n,f(h),S,R,rec,od,C.byref(c),acc,fill)
np.savez('salt.npz',h=h,land=land*SC,sea=sea,mine=mine,d_in=d_in,wall=wall,edge=edge,acc=acc,rec=rec,od=od,c=c.value,X0=g[0],CELL=CELL,crest=crest)
q=h[(d_in>0)&~sea]; print('inside km2',round(q.size*CELL**2/1e6,1),'heights',[int(np.percentile(q,p)) for p in (10,50,90,99)],'bounds x',X[(d_in>0)&~sea].min(),X[(d_in>0)&~sea].max(),'z',Z_[(d_in>0)&~sea].min(),Z_[(d_in>0)&~sea].max())
if __name__=='__main__':
    from PIL import Image, ImageDraw
    gy,gx=np.gradient(nd.gaussian_filter(h,.7),CELL); s=np.hypot(gx,gy); st=[0,10,25,50,90,150,240,400]; cs=np.array([[120,150,110],[128,158,100],[146,166,102],[166,172,108],[172,158,108],[152,134,106],[140,128,116],[196,194,192]],float); col=np.stack([np.interp(h,st,cs[:,i]) for i in range(3)],-1); col[s>.7]=(124,118,110); nz=1/np.sqrt(1+(gx*1.4)**2+(gy*1.4)**2); sh=np.clip((gx*1.4*.55+gy*1.4*.55+.63)*nz,0,1); img=col*(.45+.92*sh)[...,None]; img[sea]=(44,82,104); img[(acc>1500)&~sea]=(70,130,170); img[(acc>9000)&~sea]=(40,100,170); img[edge]=(200,40,40); im=Image.fromarray(np.clip(img,0,255).astype(np.uint8)).resize((1702,1702),Image.BICUBIC); d=ImageDraw.Draw(im)
    for k in range(-4000,4001,500): p=(k-g[0])/CELL*2; d.line((p,0,p,1702),fill=(255,255,255) if k%1000==0 else (150,150,150)); d.line((0,p,1702,p),fill=(255,255,255) if k%1000==0 else (150,150,150)); d.text((p+3,3),str(k),fill=(255,255,0)); d.text((3,p+3),str(k),fill=(255,255,0))
    import saltplaces as Q
    for k,(x,z) in Q.AT.items(): p=((x-g[0])/CELL*2,(z-g[0])/CELL*2); d.ellipse((p[0]-9,p[1]-9,p[0]+9,p[1]+9),fill=(255,80,60),outline=(0,0,0)); d.text((p[0]+12,p[1]-6),k,fill=(255,255,255),stroke_width=2,stroke_fill=(0,0,0))
    for a,b in Q.LINKS: d.line([((v-g[0])/CELL*2) for v in (*Q.AT[a],*Q.AT[b])],fill=(255,230,160)); print(a,b,round(float(np.hypot(*(np.subtract(Q.AT[a],Q.AT[b]))))),end='; ')
    im.save('salt.jpg',quality=88)
    s_=nd.gaussian_filter(s,3); print(); print({k:(round(float(nd.gaussian_filter(h,4)[int((z-g[0])/CELL),int((x-g[0])/CELL)]),1),round(float(s_[int((z-g[0])/CELL),int((x-g[0])/CELL)]),2)) for k,(x,z) in Q.AT.items()})
