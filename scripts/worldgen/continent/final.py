import numpy as np, json, sys
from scipy import ndimage as nd
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import draw as M, sites as Z
from plates import PLATES
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra, minimum_spanning_tree
n,m,h,sea,X,Y=M.n,M.m,M.h,M.sea,M.X,M.Y; S=2; noise=M.noise
FD='/usr/share/fonts/truetype/'; import glob
def font(sz,it=False,b=False):
    c=[f for f in glob.glob('/usr/share/fonts/**/*.ttf',recursive=True)]; w='LiberationSerif-'+('BoldItalic' if b and it else 'Bold' if b else 'Italic' if it else 'Regular')
    f=[q for q in c if w in q] or [q for q in c if 'DejaVuSerif' in q]; return ImageFont.truetype(f[0],sz)
# ── the regions out of the ordinary: name, middle, size, tint ──
WILD=[('Giant Forest',.545,.590,.062,.042,(14,66,44)),('Floating Mountains',.885,.590,.050,.040,(128,112,160)),('Fire Lands',1.022,.580,.050,.030,(170,74,48)),('Frozen Highlands',.90,.10,.075,.045,(206,226,240)),('Mist Lakes',.315,.265,.0,.0,(0,0,0)),('Mesa Desert',1.06,.50,.0,.0,(0,0,0)),('Great Marsh',.665,.405,.0,.0,(0,0,0))]
START=(.300,.500,.452,.622)
ROADS=[(0,6),(0,8),(8,4),(0,4),(4,7),(7,11),(4,11),(11,1),(1,3),(3,6),(6,9),(6,10),(10,5),(3,15),(15,14),(14,13),(13,2),(2,12),(14,5)]
CITY=json.load(open('cities2.json'))
def roads(pts):
    k=4; H=nd.zoom(h,1/k,order=1); W=nd.zoom(sea.astype(float),1/k,order=1)>.5; R=nd.zoom(nd.maximum_filter(np.where(sea,0,M.acc),k),1/k,order=0)>3500; a,b=H.shape; gy,gx=np.gradient(H,M.dx*k); sl=np.hypot(gx,gy)
    c=1+(sl/.10)**2+R*2.5; c[W]=1e5; idx=np.arange(a*b).reshape(a,b); r_,c_,v_=[],[],[]
    for dy,dx in ((0,1),(1,0),(1,1),(1,-1)):
        A=idx[:a-dy,max(0,-dx):b-max(0,dx)]; B=idx[dy:,max(0,dx):b-max(0,-dx)]; w=(c.ravel()[A]+c.ravel()[B])/2*np.hypot(dy,dx); r_.append(A.ravel()); c_.append(B.ravel()); v_.append(w.ravel())
    G=coo_matrix((np.concatenate(v_),(np.concatenate(r_),np.concatenate(c_))),(a*b,a*b)).tocsr(); src=[min(y//k,a-1)*b+min(x//k,b-1) for x,y in pts]; D,P=dijkstra(G,directed=False,indices=src,return_predecessors=True)
    E=ROADS
    out=[]
    for i,j in E:
        q=src[j]; path=[]
        while q!=src[i] and q>=0: path.append((q%b*k+k/2,q//b*k+k/2)); q=P[i,q]
        path.append(pts[i]); xs=nd.gaussian_filter1d(np.array(path,float),1.3,axis=0,mode='nearest'); out.append(xs)
    return out
def base(rivers=True):
    M.main(); return Image.open('map.png').convert('RGB')
def text(d,xy,s,f,fill=(246,238,214),edge=(20,24,26),w=3,anchor='mm'): d.text(xy,s,font=f,fill=fill,stroke_width=w,stroke_fill=edge,anchor=anchor)
if __name__=='__main__':
    im=base(); a=np.asarray(im).astype(float)
    for nm,cx,cy,rx,ry,t in WILD:
        if rx==0: continue
        r=((X-cx)/rx)**2+((Y-cy)/ry)**2+.5*noise(n,14,51,4); k=np.clip(1.25-r,0,1)*.50*(~sea); k=nd.zoom(k,S,order=1)[...,None]; lum=a.mean(-1,keepdims=True)/118; a=a*(1-k)+np.array(t)*lum*k
    # What nobody has seen: a blank sheet, with the coast running out into it.
    f=1.215+.030*noise(n,6,91,5)-X; g=np.clip(.5-f/.075,0,1); s_=.972+.012*noise(n,8,92,4)-Y; g=np.maximum(g,np.clip(.5-s_/.045,0,1)); g=g*g*(3-2*g); g=nd.zoom(g,S,order=1)[...,None]
    paper=np.array([112,106,92.])+nd.zoom(noise(n,60,93,4),S,order=1)[...,None]*3.2; a=a*(1-g)+paper*g
    im=Image.fromarray(np.clip(a,0,255).astype(np.uint8)); d=ImageDraw.Draw(im,'RGBA')
    pts=[(c[0],c[1]) for c in CITY]; forts=[(int(x*n),int(y*n)) for x,y in FORTS] if (FORTS:=json.load(open('forts.json'))) else []
    for p in roads(pts+forts):
        q=[(x*S,y*S) for x,y in p]; d.line(q,fill=(40,28,18,150),width=7,joint='curve'); d.line(q,fill=(216,190,140,255),width=3,joint='curve')
    f1,f2,f3,f4=font(30,b=True),font(24),font(34,it=True),font(46,b=True)
    N=json.load(open('names.json'))
    for i,c in enumerate(CITY):
        x,y=c[0]*S,c[1]*S; nm,kind=N[str(i)]; big=kind in('Capital',); r=13 if big else 9
        d.ellipse((x-r-3,y-r-3,x+r+3,y+r+3),fill=(24,20,16,255)); d.ellipse((x-r,y-r,x+r,y+r),fill=(226,70,52,255) if big else (244,232,204,255)); 
        ax='lm'; tx=x+r+9
        if nm.startswith('<'): ax='rm'; tx=x-r-9; nm=nm[1:]
        text(d,(tx,y-8),nm,f1,anchor=ax); text(d,(tx,y+19),kind,f2,fill=(214,206,184),anchor=ax,w=2)
    for x,y in forts: x*=S; y*=S; d.polygon([(x,y-12),(x+12,y+9),(x-12,y+9)],fill=(244,232,204,255),outline=(24,20,16,255)); text(d,(x+18,y),'Pass',f2,anchor='lm',w=2)
    for nm,cx,cy,rx,ry,t in WILD: text(d,(cx*n*S,cy*n*S),nm,f3,fill=(255,244,206))
    for nm,x,y in (('The Great Range',.865,.335),('Western Sea',.10,.80),('Northern Gulf',.752,.215),('Inner Sea',.86,.865),('Uncharted',1.35,.40),('Uncharted',1.02,.985)): text(d,(x*n*S,y*n*S),nm,font(54 if nm=='Uncharted' else 40,it=True),fill=(58,52,42) if nm=='Uncharted' else (206,216,216) if 'Sea' in nm or 'Gulf' in nm else (246,238,214),edge=(140,132,114) if nm=='Uncharted' else (20,24,26),w=2)
    x0,y0,x1,y1=[v*n*S for v in START]; d.rectangle((x0,y0,x1,y1),outline=(255,214,92,255),width=6); text(d,((x0+x1)/2,y0-28),'Starting zone, about 6 x 5 km',f1,fill=(255,220,110))
    im.save('final.png'); im.resize((1920,1280),Image.LANCZOS).save('final.jpg',quality=90)
