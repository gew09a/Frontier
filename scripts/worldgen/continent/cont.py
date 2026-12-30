import numpy as np, ctypes as C, sys
from scipy import ndimage as nd
from PIL import Image
L=C.CDLL('./flow.so'); F=np.ctypeslib.ndpointer(np.float32,flags='C'); B=np.ctypeslib.ndpointer(np.uint8,flags='C'); I=np.ctypeslib.ndpointer(np.int32,flags='C')
L.erode.argtypes=[C.c_int,C.c_int,F,B,F,F,F,C.c_float,C.c_float,C.c_int,C.c_float,C.c_float,C.c_float,C.c_void_p]; L.drain.argtypes=[C.c_int,C.c_int,F,B,F,I,I,C.POINTER(C.c_int),F,F]
KM=40.96
def grid(n):
    m=n*3//2; return np.meshgrid((np.arange(m)+.5)/n,(np.arange(n)+.5)/n)
def noise(n,cells,seed,oct=5,gain=.5):
    """n rows, half as many columns again."""
    m=n*3//2; r=np.random.default_rng(seed); out=np.zeros((n,m)); a=1; tot=0
    for o in range(oct):
        c=cells*2**o
        if c>n/2: break
        w=c*3//2; g=r.standard_normal((c+4,w+4)); X,Y=np.meshgrid(np.linspace(1,1+c*1.5,m,endpoint=False),np.linspace(1,c+1,n,endpoint=False))
        out+=a*nd.map_coordinates(g,[Y,X],order=3); tot+=a*a; a*=gain
    return (out/np.sqrt(tot)/.75).astype(np.float32)
def line(n,pts,X,Y):
    """Distance to a polyline and how far along it one is."""
    d=np.full(X.shape,9.); at=np.zeros(X.shape); P=np.array(pts)[:,:2]; S=len(P)-1
    for i in range(S):
        a,b=P[i],P[i+1]; v=b-a; t=np.clip(((X-a[0])*v[0]+(Y-a[1])*v[1])/(v@v),0,1); e=np.hypot(X-a[0]-t*v[0],Y-a[1]-t*v[1]); m=e<d; d[m]=e[m]; at[m]=(i+t[m])/S
    return d,at
def rain_of(h,sea,n,T=None):
    """Westerlies in the north and the middle, trade winds from the east in the south, still and dry air between them. What rises over a range rains out; behind it lies a dry country."""
    m=h.shape[1]; s=nd.gaussian_filter(np.where(sea,0,h),n*.006); dx=KM*1000/n
    def blow(s,sea,turn):
        wet=np.ones(n); P=np.zeros((n,m))
        for j in range(m):
            wet=nd.shift(wet,turn,order=1,mode='nearest'); rise=np.clip((s[:,j]-s[:,max(j-1,0)])/dx,0,None); f=np.where(sea[:,j],0,np.clip((.42+13*rise)*dx/9000,0,.5)); P[:,j]=wet*f*9000/dx; wet=np.where(sea[:,j],wet+(1-wet)*dx/2600,wet*(1-f)+.13*dx/9000)
        return P
    lat=(np.arange(n)+.5)[:,None]/n; e=1/(1+np.exp(-(lat-.70)/.035))
    P=blow(s,sea,-.25)*(1-e)+blow(s[:,::-1],sea[:,::-1],.2)[:,::-1]*e
    P=nd.gaussian_filter(P,n*.012); belt=1-.50*np.exp(-((lat-.69)/.07)**2)+.25*np.clip((lat-.80)/.12,0,1)-.25*np.clip((.2-lat)/.2,0,1); return np.clip((.06+P**.7)*belt,.04,1.6)
def build(n0=512,n=1024):
    from plates import fields
    h=None
    for N,steps,dt in ((256,330,1.0),(n0,75,1.0),(n,30,1.0)):
        X,Y,x,y,land,up,K,pl=fields(N); sea=(land<0); dx=KM*1000/N
        if h is None: h=np.where(sea,0,20+noise(N,20,3,3)*6).astype(np.float32)
        else:
            q=N/h.shape[0]; H=np.asarray(nd.zoom(h,q,order=1),np.float32); a=N*.0065; YY,XX=np.indices(H.shape)
            H=nd.map_coordinates(H,[YY+a*noise(N,26,71+N,3),XX+a*noise(N,26,72+N,3)],order=1,mode='nearest'); h=(nd.gaussian_filter(H,1.2)+noise(N,60,4,3)*2.5).astype(np.float32)
        h=np.where(sea,0,np.maximum(h,.5)).astype(np.float32); S=sea.astype(np.uint8); R=np.ones(h.shape,np.float32); T=None
        for part in range(3):
            if part or N>256: R=rain_of(h,sea,N,T).astype(np.float32)
            h=np.ascontiguousarray(h,np.float32); L.erode(N,N*3//2,h,S,np.ascontiguousarray(R,np.float32),up*7.5,np.ascontiguousarray(K*.034,np.float32),dx,dt,steps//3,.5,.012,1.0,None)
        print(N,round(float(h.max())),flush=True)
    return X,Y,x,y,land,sea,h,R,pl
if __name__=='__main__':
    X,Y,x,y,land,sea,h,R,pl=build(); np.savez('c.npz',X=X,Y=Y,x=x,y=y,land=land,sea=sea,h=h,R=R,**pl); print('max',h.max(),'median',np.median(h[~sea]),[round(float(np.percentile(h[~sea],q))) for q in (10,25,50,75,90,99)],'land',(~sea).mean())
