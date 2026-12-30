import numpy as np, ctypes as C
from scipy import ndimage as nd
from PIL import Image, ImageDraw, ImageFont
from cont import *
D=np.load('c.npz'); h,sea,R,X,Y,land=[D[k] for k in ('h','sea','R','X','Y','land')]; n=len(h); m=h.shape[1]; dx=KM*1000/n
# Flow of the finished land
rec=np.zeros((n,m),np.int32); od=np.zeros((n,m),np.int32); acc=np.zeros((n,m),np.float32); fill=np.zeros((n,m),np.float32); c=C.c_int(0)
L.drain(n,m,np.ascontiguousarray(h),sea.astype(np.uint8),np.ascontiguousarray(R),rec,od,C.byref(c),acc,fill)
gy,gx=np.gradient(nd.gaussian_filter(h,.8),dx); slope=np.hypot(gx,gy); low=nd.gaussian_filter(h,3)
T=3.2+22*np.clip(Y*1.12-.02,0,1)-h/1000*8.5+noise(n,10,31,4)*1.1
wet=R*np.exp(.22*noise(n,14,32,4))+.35*np.clip(np.log10(np.maximum(nd.maximum_filter(acc,3),1))-3.6,0,1)*(slope<.05)
print('rain',[round(float(np.percentile(R[~sea],q)),2) for q in (5,25,50,75,95)],'T',[round(float(np.percentile(T[~sea],q)),1) for q in (5,25,50,75,95)])
near=nd.distance_transform_edt(~sea)*dx
marsh=(~sea)&(low<19+9*noise(n,40,77,3))&(slope<.05)&(nd.maximum_filter(np.where(sea,0,acc),31)>2600)&(R>.28)
def pick():
    b=np.full((n,m),4)                               # 4 grassland
    b[wet>.52]=3                                     # 3 broadleaf forest
    b[(wet<.30)]=5                                   # 5 dry steppe
    b[(T<9.5)&(wet>.33)]=2; b[(T<9.5)&(wet<=.33)]=5  # 2 conifer forest
    b[(T<4)]=1                                       # 1 tundra, bare heights
    b[(T<-2.5)]=0                                    # 0 snow
    hot=T>20.5; b[hot&(wet>.55)]=7; b[hot&(wet<=.55)]=6; b[(T>12.5)&(wet<.285)&(X>.8)]=8   # 7 jungle 6 savanna 8 desert
    b[(slope>.95)&(T>=-2.5)]=9                       # 9 rock
    b[marsh&(T>6)]=10
    return b
bio=pick()
COL=np.array([[236,240,243],[150,150,136],[58,86,68],[84,118,62],[142,154,84],[176,164,108],[186,164,84],[40,104,58],[208,170,116],[128,122,114],[92,122,92]],float)
NAMES=['Snow and ice','Tundra and bare heights','Conifer forest','Broadleaf forest','Grassland and farmland','Dry steppe','Savanna','Jungle','Desert','Rock','Marsh']
print({NAMES[k]:round(float((bio[~sea]==k).mean()*100),1) for k in range(11)})
def main():
    S=2; up=lambda a,o=1: nd.zoom(a.astype(np.float32),S,order=o)
    col=np.stack([nd.gaussian_filter(COL[bio][...,k],.7) for k in range(3)],-1); col+=noise(n,120,41,3)[...,None]*3.2
    H=up(h); gy,gx=np.gradient(H,dx/S); nz=1/np.sqrt(1+(gx*1.5)**2+(gy*1.5)**2); lx,ly,lz=-.55,-.55,.63; sh=np.clip((-gx*1.5*lx-gy*1.5*ly+lz)*nz,0,1)
    img=np.stack([up(col[...,k]) for k in range(3)],-1)*(.42+.95*sh)[...,None]
    SEA=up(land)<0; depth=np.clip(up(nd.distance_transform_edt(sea)*dx)/2600,0,1)+.0*H; deep=np.array([26,52,74.]); shal=np.array([72,118,132.])
    wat=shal*(1-depth[...,None]**.6)+deep*depth[...,None]**.6; img=np.where(SEA[...,None],wat,img)
    im=Image.fromarray(np.clip(img,0,255).astype(np.uint8)); d=ImageDraw.Draw(im,'RGBA')
    # Rivers: as wide as they carry water
    o=od.ravel()[:c.value]; a=acc.ravel(); r=rec.ravel(); s=sea.ravel()
    for i in o:
        if a[i]>1100 and not s[i] and r[i]!=i:
            w=min(5.5,.9+(a[i]/5200)**.5); y0,x0=divmod(int(i),m); y1,x1=divmod(int(r[i]),m); d.line([(x0*S+S/2,y0*S+S/2),(x1*S+S/2,y1*S+S/2)],fill=(74,120,142,255),width=max(1,round(w)))
    im.save('map.png'); np.savez('b.npz',bio=bio,acc=acc,rec=rec,T=T,wet=wet,slope=slope); im.resize((1500,1000),Image.LANCZOS).save('map.jpg',quality=88)

if __name__=='__main__': main()
