import numpy as np, pickle, glob, sys
from scipy import ndimage as nd
from PIL import Image, ImageDraw, ImageFont
import cont, campaign as K
w=pickle.load(open('campaign.pkl','rb')); n,m,who,sea,Z,num=[w[k] for k in ('n','m','who','sea','Z','num')]; S=3; names=[z[0] for z in Z]
FS={}
def font(sz,s='Bold'):
    if (sz,s) not in FS: FS[sz,s]=ImageFont.truetype(glob.glob('/usr/share/fonts/**/LiberationSerif-'+s+'.ttf',recursive=True)[0],sz)
    return FS[sz,s]
_l,_=nd.label(who>=0,np.ones((3,3))); _b=np.bincount(_l.ravel()); _b[0]=0; who=np.where(_l==_b.argmax(),who,-1)
Y,X=np.meshgrid((np.arange(n)+.5)/n,(np.arange(m)+.5)/n,indexing='ij'); up=lambda a,o=1: nd.zoom(a.astype(np.float32),S,order=o)
base=np.asarray(Image.open('map.png').convert('RGB').resize((m*S,n*S),Image.LANCZOS)).astype(float)
f=1.222+.024*cont.noise(n,6,91,5)-X; g=np.clip(.5-f/.06,0,1); g=np.maximum(g,np.clip(.5-(.972+.012*cont.noise(n,8,92,4)-Y)/.045,0,1)); g=up(g*g*(3-2*g))[...,None]
paper=np.array([112,106,92.])+up(cont.noise(n,60,93,4))[...,None]*3.2
TIER=[None,(92,160,84),(134,178,82),(180,190,80),(214,186,76),(222,156,66),(218,122,60),(206,88,56),(180,60,62),(140,46,82),(92,34,92)]
def start(fill):
    a=base.copy(); W=np.kron(who,np.ones((S,S),int)); vis=W>=0
    if fill:
        t=np.array([TIER[K.ZONES[z][0]] for z in names],float)[np.maximum(W,0)]; lum=a.mean(-1,keepdims=True)/125; a=np.where(vis[...,None],a*.40+t*lum*.60,a*.8)
    else: a=np.where(vis[...,None],a*.90+18,a*.92)
    e=np.zeros((n*S,m*S),bool); e[:,1:]|=(W[:,1:]!=W[:,:-1])&vis[:,1:]&vis[:,:-1]; e[1:]|=(W[1:]!=W[:-1])&vis[1:]&vis[:-1]; s=nd.gaussian_filter(e.astype(np.float32),3); k=np.clip(s*9,0,1)[...,None]*(.75 if fill else .55); a=a*(1-k)+np.array([34,26,20.])*k
    a=a*(1-g)+paper*g; im=Image.fromarray(np.clip(a,0,255).astype(np.uint8)); return im,ImageDraw.Draw(im,'RGBA')
boxes=[]
def text(d,x,y,s,f,fill=(250,243,222),edge=(18,18,18),w_=4,anchor='mm'): d.text((x,y),s,font=f,fill=fill,stroke_width=w_,stroke_fill=edge,anchor=anchor)
def hit(b): return sum(max(0,min(b[2],q[2])-max(b[0],q[0]))*max(0,min(b[3],q[3])-max(b[1],q[1])) for q in boxes)
def label(d,x,y,lines,r,must=True):
    """lines: (text, font, colour). Beside its mark, wherever it covers least."""
    W_=max(d.textlength(t,font=f) for t,f,_ in lines)+8; hs=[f.size*1.02 for _,f,_ in lines]; H_=sum(hs); best=None
    for k,(ax,ay) in enumerate(((1,0),(-1,0),(0,1),(0,-1),(1,1),(1,-1),(-1,1),(-1,-1))):
        for far in (r+4,r+16):
            bx=x+far if ax>0 else x-far-W_ if ax<0 else x-W_/2; by=y+far*(.8 if ax else 1) if ay>0 else y-far*(.8 if ax else 1)-H_ if ay<0 else y-H_/2
            b=(bx,by,bx+W_,by+H_); o=hit(b)+k*14+(far-r)*4+(1e5 if bx<8 or by<8 or by+H_>n*S-8 or bx+W_>m*S-8 else 0)
            if best is None or o<best[0]: best=(o,b,ax)
    o,b,ax=best
    if not must and o>1500: return False
    boxes.append(b); yy=b[1]
    for (t,f,c),h_ in zip(lines,hs): text(d,b[0]+4 if ax>0 else b[2]-4 if ax<0 else (b[0]+b[2])/2,yy+h_/2,t,f,c,anchor='lm' if ax>0 else 'rm' if ax<0 else 'mm'); yy+=h_
    return True
def smooth(P,s=2.2):
    p=np.array(P,float); q=np.stack([nd.gaussian_filter1d(p[:,e],s,mode='nearest') for e in (0,1)],1); q[0],q[-1]=p[0],p[-1]; return [(x*S,y*S) for x,y in q]
def dashed(d,P,fill,width,on=22,off=14):
    p=np.array(P,float); seg=np.hypot(*np.diff(p,axis=0).T); t=np.concatenate([[0],np.cumsum(seg)]); q=0
    while q<t[-1]:
        u=np.linspace(q,min(q+on,t[-1]),6); d.line([(np.interp(v,t,p[:,0]),np.interp(v,t,p[:,1])) for v in u],fill=fill,width=width); q+=on+off
def curve(P,k=24):
    p=np.array(P,float)*n*S; t=np.arange(len(p)); u=np.linspace(0,len(p)-1,len(p)*k); return [(x,y) for x,y in zip(nd.gaussian_filter1d(np.interp(u,t,p[:,0]),k*.45,mode='nearest'),nd.gaussian_filter1d(np.interp(u,t,p[:,1]),k*.45,mode='nearest'))]
RC={3:((52,20,14),(228,120,84),13,7),2:((46,34,20),(236,208,150),10,5),1:((46,34,20),(214,192,146),7,3),0:((46,34,20),(206,186,146),5,2)}
def roads(d,least=0):
    for lay in (0,1):
        for r in sorted(w['roads'],key=lambda r:r['link'][4]):
            c=r['link'][4]
            if c<least: continue
            P=smooth(r['pts']); d.line(P,fill=RC[c][lay]+(255 if lay else 200,),width=RC[c][2+lay],joint='curve')
def seat(d,x,y,big,cap=False):
    r=20 if cap else 13 if big else 10
    if cap:
        p=[(x+np.sin(i*np.pi/5)*(30 if i%2==0 else 13),y-np.cos(i*np.pi/5)*(30 if i%2==0 else 13)) for i in range(10)]; d.polygon(p,fill=(214,44,40,255),outline=(20,12,10,255),width=4); return 30
    d.rectangle((x-r-3,y-r-3,x+r+3,y+r+3),fill=(20,16,14,255)); d.rectangle((x-r,y-r,x+r,y+r),fill=(214,60,48,255) if big else (246,236,210,255)); return r+4
HQ={v[1] for v in K.COMMAND.values()}
def gate(d,x,y,k):
    if k in('pass','gate'): d.polygon([(x,y-17),(x+17,y+12),(x-17,y+12)],fill=(20,16,14,255)); d.polygon([(x,y-10),(x+10,y+8),(x-10,y+8)],fill=(240,176,64,255) if k=='pass' else (236,92,60,255)); return 15
    if k in('bridge','causeway'): d.rounded_rectangle((x-18,y-9,x+18,y+9),6,fill=(20,16,14,255)); d.rounded_rectangle((x-14,y-5,x+14,y+5),4,fill=(120,190,226,255) if k=='bridge' else (120,186,140,255)); return 15
    d.ellipse((x-8,y-8,x+8,y+8),fill=(20,16,14,255)); d.ellipse((x-5,y-5,x+5,y+5),fill=(236,226,196,255)); return 8
def legend(d,items,x,y,dx=0):
    for draw,t in items: draw(x+34,y); text(d,x+84,y,t,font(28,'Regular'),anchor='lm',w_=3); y+=44
def heart(z):
    mk=(who==num[z])&(X<1.185)&(Y<.955); d_=nd.gaussian_filter(nd.distance_transform_edt(mk),3); q=int(d_.argmax()); return q%m*S,q//m*S
# ── one: how one gets about ──
def ways():
    global boxes; boxes=[]; im,d=start(False)
    for nm,P in K.SEA: dashed(d,curve(P),(196,220,230,210),5)
    for nm,P in w['barges']: Q=smooth(P,3); d.line(Q,fill=(20,48,84,200),width=15,joint='curve'); d.line(Q,fill=(96,176,232,255),width=8,joint='curve')
    roads(d); marks=[]
    for r in w['roads']:
        for x,y in r['pts'][::5]: boxes.append((x*S-7,y*S-7,x*S+7,y*S+7)) if r['link'][4]>1 else None
    for z,(x,y) in w['seats'].items(): boxes.append((x*S-16,y*S-16,x*S+16,y*S+16))
    for r in w['roads']:
        if r['at']: x,y=r['at'][0]*S,r['at'][1]*S; boxes.append((x-18,y-18,x+18,y+18)); marks.append((x,y,r['link']))
    for z,t,x,y in w['towns']: x*=S;y*=S; d.ellipse((x-7,y-7,x+7,y+7),fill=(20,16,14,255)); d.ellipse((x-4,y-4,x+4,y+4),fill=(246,236,210,255)); boxes.append((x-8,y-8,x+8,y+8))
    for x,y,l in marks: gate(d,x,y,l[3])
    sq=[(z,x*S,y*S,seat(d,x*S,y*S,K.ZONES[z][1] in HQ,K.ZONES[z][1]=='Vharrak')) for z,(x,y) in w['seats'].items()]
    for z,x,y,r in sorted(sq,key=lambda q:K.ZONES[q[0]][1] not in HQ): v=K.ZONES[z]; label(d,x,y,[(v[1],font(44 if v[1]=='Vharrak' else 36),(255,226,150) if v[1] in HQ else (252,246,228))],r)
    for x,y,l in sorted(marks,key=lambda q:-q[2][4]):
        if l[3]!='road': label(d,x,y,[(l[2],font(23,'Italic'),(255,214,176))],15)
    for z,t,x,y in w['towns']: label(d,x*S,y*S,[(t,font(21,'Regular'),(226,220,200))],8,must=False)
    for z in names:
        v=K.ZONES[z]
        if v[1]==z: continue
        mk=(who==num[z])&(X<1.185)&(Y<.955); dt=nd.distance_transform_edt(mk); best=None; f_=font(30,'BoldItalic'); L=z.split(' '); L=[' '.join(L[:-1]),L[-1]] if len(z)>11 else [z]; W_=max(d.textlength(t,font=f_) for t in L); H_=32*len(L)
        ys,xs=np.nonzero(dt>5); st=max(1,len(ys)//900)
        for y,x in zip(ys[::st],xs[::st]):
            b=(x*S-W_/2,y*S-H_/2,x*S+W_/2,y*S+H_/2); o=hit(b)-dt[y,x]*26
            if best is None or o<best[0]: best=(o,b)
        b=best[1]; boxes.append(b)
        for i,t in enumerate(L): text(d,(b[0]+b[2])/2,b[1]+16+32*i,t,f_,(190,226,170),w_=3)
    L_=lambda c: (lambda x,y:(d.line((x-34,y,x+34,y),fill=RC[c][0]+(255,),width=RC[c][2]),d.line((x-34,y,x+34,y),fill=RC[c][1]+(255,),width=RC[c][3])))
    legend(d,[(L_(3),'Emperor\'s road'),(L_(2),'main road'),(L_(1),'small road'),(lambda x,y:(d.line((x-34,y,x+34,y),fill=(20,48,84,255),width=15),d.line((x-34,y,x+34,y),fill=(96,176,232,255),width=8)),'river, barges can use it'),(lambda x,y:dashed(d,[(x-34,y),(x+34,y)],(196,220,230,255),5,18,8),'sea lane')],40,n*S-430)
    legend(d,[(lambda x,y:seat(d,x,y,True),'army command'),(lambda x,y:seat(d,x,y,False),'seat of a zone'),(lambda x,y:gate(d,x,y,'gate'),'fortress gate'),(lambda x,y:gate(d,x,y,'pass'),'mountain pass'),(lambda x,y:gate(d,x,y,'bridge'),'bridge'),(lambda x,y:gate(d,x,y,'causeway'),'causeway')],470,n*S-430)
    text(d,1.335*n*S,.50*n*S,'Uncharted',font(84,'Italic'),(58,52,42),(140,132,114),2); return im
# ── two: the war ──
def war():
    global boxes; boxes=[]; im,d=start(True)
    LC=[(222,180,255),(130,204,250),(255,255,255),(255,120,96)]
    for (nm,a,b),c in zip(K.LINES,LC):
        A,B=np.isin(who,[num[z] for z in a]),np.isin(who,[num[z] for z in b]); e=nd.binary_dilation(A,iterations=2)&nd.binary_dilation(B,iterations=2); s=up(nd.gaussian_filter(e.astype(np.float32),1.2)); arr=np.asarray(im).astype(float); k=np.clip((s-.18)*6,0,1)[...,None]; k2=np.clip((up(nd.gaussian_filter(e.astype(np.float32),2.2))-.10)*7,0,1)[...,None]*.8; arr=arr*(1-k2)+np.array([20,16,16.])*k2; arr=arr*(1-k)+np.array(c)*k; im=Image.fromarray(arr.astype(np.uint8))
    d=ImageDraw.Draw(im,'RGBA'); roads(d,3); AC=[(120,214,255),(255,255,255),(255,206,110)]; seats=w['seats']; graph={}
    for r in w['roads']:
        if r['at']: graph[r['link'][0],r['link'][1]]=r['pts']; graph[r['link'][1],r['link'][0]]=r['pts'][::-1]
    for (nm,rt),c,off in zip(K.ROUTES,AC,(-5,0,5)):
        P=[]
        for a,b in zip(rt,rt[1:]):
            if (a,b) in graph: P+=graph[a,b]
            else: print('no road',nm,a,b)
        p=np.array(P,float); p=np.stack([nd.gaussian_filter1d(p[:,e],5,mode='nearest') for e in (0,1)],1)*S+off; q=[tuple(v) for v in p]; d.line(q,fill=(14,14,18,220),width=19,joint='curve'); d.line(q,fill=c+(255,),width=11,joint='curve')
        t=np.concatenate([[0],np.cumsum(np.hypot(*np.diff(p,axis=0).T))])
        for v in np.arange(170,t[-1]-60,330):
            i=int(np.searchsorted(t,v)); i=min(max(i,4),len(p)-5); u=p[i+4]-p[i-4]; u=u/(np.hypot(*u)+1e-6); o=p[i]; nrm=np.array([-u[1],u[0]]); d.polygon([tuple(o+u*24),tuple(o-u*14+nrm*20),tuple(o-u*14-nrm*20)],fill=c+(255,),outline=(14,14,18,255),width=3)
    for z,(x,y) in seats.items(): seat(d,x*S,y*S,K.ZONES[z][1] in HQ,K.ZONES[z][1]=='Vharrak'); boxes.append((x*S-22,y*S-22,x*S+22,y*S+22))
    x,y=.287*n*S,.492*n*S; d.ellipse((x-24,y-24,x+24,y+24),fill=(14,14,18,255)); d.ellipse((x-18,y-18,x+18,y+18),fill=(70,150,240,255)); boxes.append((x-24,y-24,x+24,y+24)); label(d,x,y,[('Portal Camp',font(36),(190,224,255))],24)
    for z in sorted(names,key=lambda z:K.ZONES[z][1]!='Vharrak'):
        v=K.ZONES[z]; mk=(who==num[z])&(X<1.185)&(Y<.955); dt=nd.distance_transform_edt(mk); L=z.split(' '); L=[' '.join(L[:-1]),L[-1]] if len(z)>12 else [z]; big=v[1]=='Vharrak'; f1,f2=font(34),font(29,'Regular'); rows=[(t,f1,(255,248,226)) for t in L]+[(K.step(v[0]),f2,(255,226,150))]; W_=max(d.textlength(t,font=f) for t,f,_ in rows); H_=34*len(rows); best=None; ys,xs=np.nonzero(dt>3); st=max(1,len(ys)//900)
        for y,x in zip(ys[::st],xs[::st]):
            q=(x*S-W_/2,y*S-H_/2,x*S+W_/2,y*S+H_/2); o=hit(q)*1.5-dt[y,x]*30
            if best is None or o<best[0]: best=(o,q)
        q=best[1]; boxes.append(q)
        for i,(t,f_,c) in enumerate(rows): text(d,(q[0]+q[2])/2,q[1]+17+34*i,t,f_,c)
    for z,(x,y) in seats.items():
        v=K.ZONES[z]
        if v[1] in HQ: label(d,x*S,y*S,[(v[1],font(44 if v[1]=='Vharrak' else 33),(255,190,160)),({'Kingsford':'Western Command','Northmouth':'Northern Command','High Pass':'Range Command','Eastwatch':'Eastern Command','Vharrak':'capital, final target'}[v[1]],font(25,'Italic'),(255,214,190))],30 if v[1]=='Vharrak' else 18)
    ln=lambda c:(lambda x,y:(d.line((x-36,y,x+36,y),fill=(20,16,16,255),width=16),d.line((x-36,y,x+36,y),fill=c+(255,),width=9)))
    legend(d,[(ln(c),nm) for (nm,_,_),c in zip(K.LINES,LC)],40,n*S-360)
    def ar(c): 
        def go(x,y): ln(c)(x,y); d.polygon([(x+30,y),(x-6,y-20),(x-6,y+20)],fill=c+(255,),outline=(14,14,18,255),width=3)
        return go
    legend(d,[(ar(c),'Easiest way: '+nm.split(' ')[0].lower()) for (nm,_),c in zip(K.ROUTES,AC)],620,n*S-360)
    text(d,1.335*n*S,.50*n*S,'Uncharted',font(84,'Italic'),(58,52,42),(140,132,114),2); text(d,40,46,'The steps are the order of difficulty, 1 at the portal, 10 at the capital',font(34,'Italic'),anchor='lm'); return im
# ── three: supply ──
def supply():
    global boxes; boxes=[]; im,d=start(False); arr=np.asarray(im).astype(float); W=np.kron(who,np.ones((S,S),int)); inl=np.isin(W,[num[q[0]] for q in K.INLAND]); lum=arr.mean(-1,keepdims=True); arr=np.where((W>=0)[...,None],arr*.55+lum*.30,arr); arr=np.where(inl[...,None],arr*.86+np.array([60,34,20.])*.30,arr); arr=arr*(1-g)+paper*g; im=Image.fromarray(np.clip(arr,0,255).astype(np.uint8)); d=ImageDraw.Draw(im,'RGBA')
    GC={'grain':(250,206,84),'weapons':(240,104,84),'timber':(150,214,120),'barge':(110,196,250),'sea':(206,230,240)}; graph={}
    for r in w['roads']:
        if r['at']: graph[r['link'][0],r['link'][1]]=r['pts']; graph[r['link'][1],r['link'][0]]=r['pts'][::-1]
    def arrows(p,c,wd,step=260):
        t=np.concatenate([[0],np.cumsum(np.hypot(*np.diff(p,axis=0).T))]); d.line([tuple(v) for v in p],fill=(14,14,18,230),width=wd+7,joint='curve'); d.line([tuple(v) for v in p],fill=c+(255,),width=wd,joint='curve')
        for v in np.arange(min(130,t[-1]*.5),t[-1]-20,step):
            i=min(max(int(np.searchsorted(t,v)),3),len(p)-4); u=p[i+3]-p[i-3]; u=u/(np.hypot(*u)+1e-6); o=p[i]; q=np.array([-u[1],u[0]]); d.polygon([tuple(o+u*22),tuple(o-u*12+q*17),tuple(o-u*12-q*17)],fill=c+(255,),outline=(14,14,18,255),width=3)
    for nm,P in K.SEA: dashed(d,curve(P),GC['sea']+(230,),6)
    for nm,P in w['barges']:
        if nm in('Saltmouth River','Lake River'): continue
        arrows(np.array(smooth(P[::-1],3)),GC['barge'],10)
    seen={}
    for good,zs in K.FLOWS:
        P=[]
        for a,b in zip(zs,zs[1:]):
            assert (a,b) in graph,(a,b); P+=graph[a,b]
        k=sum(1 for v in seen.values() if v&set(zip(zs,zs[1:]))|v&{(b,a) for a,b in zip(zs,zs[1:])}); seen[good,tuple(zs)]=set(zip(zs,zs[1:])); p=np.array(P,float); p=np.stack([nd.gaussian_filter1d(p[:,e],3,mode='nearest') for e in (0,1)],1)*S+k*13; arrows(p,GC[good],8)
    for z,(x,y) in w['seats'].items(): boxes.append((x*S-20,y*S-20,x*S+20,y*S+20))
    cuts=[r for r in w['roads'] if r['at'] and any(r['link'][2] in q[2] or (r['link'][2] in('West Gate of the High Pass','East Gate of the High Pass') and 'both gates' in q[2]) for q in K.INLAND)]
    for r in cuts: x,y=r['at'][0]*S,r['at'][1]*S; boxes.append((x-20,y-20,x+20,y+20)); d.ellipse((x-19,y-19,x+19,y+19),fill=(16,14,14,255)); d.line((x-10,y-10,x+10,y+10),fill=(255,240,230,255),width=7); d.line((x-10,y+10,x+10,y-10),fill=(255,240,230,255),width=7)
    for z,(x,y) in sorted(w['seats'].items(),key=lambda q:K.ZONES[q[0]][1] not in HQ):
        v=K.ZONES[z]; r=seat(d,x*S,y*S,v[1] in HQ,v[1]=='Vharrak'); inn=z in [q[0] for q in K.INLAND]; label(d,x*S,y*S,[(v[1],font(44 if v[1]=='Vharrak' else 34),(252,246,228)),(v[7] if v[7]!='nothing' else 'no goods',font(24,'Italic'),(255,222,150))],r)
    for r in cuts: label(d,r['at'][0]*S,r['at'][1]*S,[(r['link'][2],font(24,'Italic'),(255,206,190))],20)
    ln=lambda c:(lambda x,y:(d.line((x-36,y,x+36,y),fill=(14,14,18,255),width=16),d.line((x-36,y,x+36,y),fill=c+(255,),width=9)))
    legend(d,[(ln(GC['barge']),'barges upriver'),(ln(GC['grain']),'grain'),(ln(GC['weapons']),'iron and weapons'),(ln(GC['timber']),'timber'),(lambda x,y:dashed(d,[(x-34,y),(x+34,y)],GC['sea']+(255,),6,18,8),'ships')],40,n*S-430)
    def cross(x,y): d.ellipse((x-19,y-19,x+19,y+19),fill=(16,14,14,255)); d.line((x-10,y-10,x+10,y+10),fill=(255,240,230,255),width=7); d.line((x-10,y+10,x+10,y-10),fill=(255,240,230,255),width=7)
    legend(d,[(cross,'where a zone without a coast can be cut off'),(lambda x,y:d.rectangle((x-34,y-14,x+34,y+14),fill=(112,84,62,255),outline=(20,16,14,255),width=3),'zone without a coast')],520,n*S-430)
    text(d,40,46,'Under each city: what its zone gives the empire',font(34,'Italic'),anchor='lm'); text(d,1.335*n*S,.50*n*S,'Uncharted',font(84,'Italic'),(58,52,42),(140,132,114),2); return im
if __name__=='__main__':
    for nm,fn in (('ways',ways),('war',war),('supply',supply)):
        if len(sys.argv)<2 or nm in sys.argv: im=fn(); im.save(nm+'.png'); im.resize((1920,1280),Image.LANCZOS).save(nm+'.jpg',quality=90)
