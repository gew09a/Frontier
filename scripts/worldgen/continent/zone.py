"""The starting zone, cut out of the continent and worn on at 10 m."""
import numpy as np, ctypes as C
from scipy import ndimage as nd
from PIL import Image, ImageDraw
import cont; from cont import L, KM
import draw as M
CELL=10.; x0,x1,y0,y1=.262,.540,.415,.665; k=KM*1000/M.n/CELL
sl=np.s_[int(y0*1024):int(y1*1024),int(x0*1024):int(x1*1024)]
def up(a,o=1): return nd.zoom(a[sl].astype(np.float32),k,order=o)
H=up(M.h); ny,nx=H.shape; W_=lambda s,c,o=4,g=.5: (cont.noise(max(ny,(nx*2+2)//3)+2,c,s,o,g)[:ny,:nx])
YY,XX=np.indices(H.shape); a=26; H=nd.map_coordinates(H,[YY+a*W_(5,14),XX+a*W_(6,14)],order=1,mode='nearest'); land=nd.map_coordinates(up(M.land),[YY+a*W_(5,14)+7*W_(7,50),XX+a*W_(6,14)+7*W_(8,50)],order=1,mode='nearest'); sea=land<0
h=np.where(sea,0,np.maximum(nd.gaussian_filter(H,3)+W_(9,30,4)*4,.6)).astype(np.float32); 
gx_,gy_=np.meshgrid(x0+(np.arange(nx)+.5)*CELL/(KM*1000),y0+(np.arange(ny)+.5)*CELL/(KM*1000)); gx_=gx_+.0035*W_(21,24,4); gy_=gy_+.0035*W_(22,24,4)
from plates import BASIN
wall=np.min([cont.line(ny,q,gx_,gy_)[0] for q in BASIN],0)*KM*1000
rough=np.clip(.62+.55*W_(23,30,4),.12,1.5); crest=(np.exp(-(wall/(330*rough+90))**2)*(.45+.55*rough)).astype(np.float32); vale=np.exp(-(cont.line(ny,__import__('plates').RIVER,gx_-.0035*W_(21,24,4)+.0*gx_,gy_-.0035*W_(22,24,4))[0]*KM*1000/230)**2)*(gx_>.31); crest=(crest*(1-vale)).astype(np.float32)
K=np.exp(.5*W_(11,18))*(1+4*vale).astype(np.float32); up_=(.018+.10*np.clip(H/330,0,1)**1.2+.62*crest).astype(np.float32); R=np.ones_like(h)
h=np.ascontiguousarray(h); S_=np.ascontiguousarray(sea.astype(np.uint8)); sm=np.ascontiguousarray((.50+1.2*np.clip(crest*1.7-.25,0,1)).astype(np.float32)); L.erode(ny,nx,h,S_,R,np.ascontiguousarray(up_*8),np.ascontiguousarray(K*.022),CELL,1.0,44,.45,.03,.62,sm.ctypes.data)
h=np.where(sea,0,h); rec=np.zeros((ny,nx),np.int32); od=rec.copy(); acc=np.zeros((ny,nx),np.float32); fill=acc.copy(); c=C.c_int(0); L.drain(ny,nx,np.ascontiguousarray(h.astype(np.float32)),S_,R,rec,od,C.byref(c),acc,fill)
# crop to the zone
cx0,cx1,cy0,cy1=[int(round(v)) for v in ((.276-x0)*KM*100,(.500-x0)*KM*100,(.462-y0)*KM*100,(.630-y0)*KM*100)]
np.savez('z.npz',h=h,sea=sea,acc=acc,rec=rec,od=od,c=c.value,land=land,wall=wall,crop=(cx0,cx1,cy0,cy1)); q=h[cy0:cy1,cx0:cx1]; print(q.shape,'max',q.max(),[int(np.percentile(q[q>0],p)) for p in (10,50,90)])
gy,gx=np.gradient(nd.gaussian_filter(h,1),CELL); s=np.hypot(gx,gy); print('slope',[round(float(np.percentile(s[~sea],p)),2) for p in (50,75,90,97)])
