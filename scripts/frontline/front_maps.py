"""Draws what front-evening.ts has written: maps of the front as it stands at certain moments, or all outposts with their names.

  python3 scripts/frontline/front_maps.py names [out.jpg]                 the whole land, every outpost with its name
  python3 scripts/frontline/front_maps.py captions.json out.jpg           a sheet with six maps, one for each moment in SNAPS

captions.json: {"box": [x0, z0, x1, z1] in metres, "title", "sub", "maps": [[head, text], ...]}. The folder of front-evening.ts (OUT) is $FRONT, or /tmp/front."""
import json,math,os,sys
import numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
D=os.environ.get('FRONT','/tmp/front')+'/'; S=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','packages/client/src/ui/atlas/sheets/')
F=next((p for p in ('/usr/share/fonts/truetype/google-fonts/ofl/sourcesans3/SourceSans3[wght].ttf','/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf') if os.path.exists(p)),None)
def font(px,w=500):
    f=ImageFont.truetype(F,px) if F else ImageFont.load_default(px)
    try: f.set_variation_by_axes([w])
    except Exception: pass
    return f
net=json.load(open(D+'net.json')); fl=net['field']; n=fl['n']; sites=net['sites']
owner=np.fromfile(D+'owner.bin',dtype=np.int16).reshape(n,n)
OURS=(86,214,226); THEIRS=(240,98,58); HELD=(255,214,92); INK=(18,20,22)
SS=2
def sheet(x0,z0,x1,z1,W,H):
    c=Image.open(S+'saltmouth.webp').convert('RGB'); im=c.crop((int((x0+8000)/5),int((z0+4400)/5),int((x1+8000)/5),int((z1+4400)/5))).resize((W,H),Image.LANCZOS)
    for r in (0,1):
        for q in (0,1):
            p=Image.open(S+f'saltmouth-{r}{q}.webp').convert('RGB'); X,Z=-3500+q*p.size[0]*2.5,-4100+r*p.size[1]*2.5
            kx,kz=W/(x1-x0),H/(z1-z0); w,h=int(p.size[0]*2.5*kx),int(p.size[1]*2.5*kz)
            im.paste(p.resize((w,h),Image.LANCZOS),(int((X-x0)*kx),int((Z-z0)*kz)))
    return im
def post(d,x,y,v,c,u,P=None,k=1):
    g=v['built']; bar=v.get('bar')
    if v.get('trace') and g<1.5:
        for a in range(0,360,45):
            r=math.radians(a+12); d.line((x+math.cos(r)*8*u,y+math.sin(r)*8*u,x+math.cos(r)*12*u,y+math.sin(r)*12*u),fill=(226,206,168,235),width=int(1.8*u))
    if bar and g>=1.55 and P:
        X,Y=P((bar['x'],bar['z'])); a=bar['yaw']; cx,cy=math.cos(a),-math.sin(a); l=max(9*u,bar['wide']*k*.5+4*u); d.line((X-cx*l,Y-cy*l,X+cx*l,Y+cy*l),fill=INK+(255,),width=int(7*u)); d.line((X-cx*(l-1.4*u),Y-cy*(l-1.4*u),X+cx*(l-1.4*u),Y+cy*(l-1.4*u)),fill=(222,178,112,255),width=int(3.6*u))
    if v['held']:
        d.ellipse((x-13*u,y-13*u,x+13*u,y+13*u),outline=INK+(255,),width=int(5*u)); d.ellipse((x-12*u,y-12*u,x+12*u,y+12*u),outline=HELD+(255,),width=int(2.6*u))
    fill=c+(255,)
    if g>=3.9: d.rectangle((x-9*u,y-7*u,x+9*u,y+9*u),fill=fill,outline=INK+(255,),width=int(2*u)); d.rectangle((x-3*u,y-14*u,x+3*u,y+2*u),fill=INK+(255,)); d.rectangle((x-2*u,y-13*u,x+2*u,y-8*u),fill=fill)
    elif g>=1.55:
        if g>=2.6:
            for a in range(200,341,28): r=math.radians(a); d.line((x+math.cos(r)*11*u,y+2*u+math.sin(r)*11*u,x+math.cos(r)*16*u,y+2*u+math.sin(r)*16*u),fill=INK+(255,),width=int(4*u)); d.line((x+math.cos(r)*11.6*u,y+2*u+math.sin(r)*11.6*u,x+math.cos(r)*15.4*u,y+2*u+math.sin(r)*15.4*u),fill=fill,width=int(2.2*u))
        t=[(x,y-8*u),(x-9*u,y+6*u),(x+9*u,y+6*u)]; d.polygon(t,fill=fill); d.line(t+[t[0],t[1]],fill=INK+(255,),width=int(1.8*u),joint='curve'); d.line((x,y-1*u,x,y+6*u),fill=INK+(255,),width=int(1.8*u))
    elif v['men']>=.5 or v['held']: d.ellipse((x-4.8*u,y-4.8*u,x+4.8*u,y+4.8*u),fill=fill,outline=INK+(255,),width=int(1.6*u)); d.ellipse((x-1.7*u,y-1.7*u,x+1.7*u,y+1.7*u),fill=(255,236,170,255))
    else: d.ellipse((x-2.4*u,y-2.4*u,x+2.4*u,y+2.4*u),fill=(0,0,0,110),outline=c+(190,),width=int(1.1*u))
    if v.get('strip'):
        d.line((x+12*u,y-9*u,x+12*u,y+3*u),fill=INK+(255,),width=int(5*u)); d.line((x+12*u,y-9*u,x+12*u,y+3*u),fill=(255,250,236,255),width=int(2.2*u)); d.polygon([(x+7.5*u,y+2*u),(x+16.5*u,y+2*u),(x+12*u,y+9*u)],fill=(255,250,236,255),outline=INK+(255,))
    if v.get('fight'):
        for q,wd in ((INK,4.4),((255,255,255),2)): d.line((x-10*u,y-10*u,x+10*u,y+10*u),fill=q+(255,),width=int(wd*u)); d.line((x-10*u,y+10*u,x+10*u,y-10*u),fill=q+(255,),width=int(wd*u))
def one(snap,box,W,H,ids=False,names=True):
    x0,z0,x1,z1=box; w,h=W*SS,H*SS; k=w/(x1-x0); im=sheet(x0,z0,x1,z1,w,h); im=Image.blend(im,Image.new('RGB',im.size,(20,24,26)),.28)
    P=lambda p:((p[0]-x0)*k,(p[1]-z0)*k)
    # whose ground: a light tint, and one thin line where it changes
    side=np.array([{'ours':1,'theirs':2}.get(s['side'],3 if s['held'] else 0) for s in snap['sites']]+[0]); g=side[owner]; ext=((x0-fl['x0'])/16+.5,(z0-fl['z0'])/16+.5,(x1-fl['x0'])/16+.5,(z1-fl['z0'])/16+.5); soft={}
    for v,c,al in ((1,OURS,.27),(2,THEIRS,.13),(3,HELD,.36)):
        m=Image.fromarray(((g==v)*255).astype('uint8')).transform((w,h),Image.EXTENT,ext,Image.BILINEAR).filter(ImageFilter.GaussianBlur(9*SS)); f=np.clip((np.asarray(m,dtype=np.float32)/255-.5)*5+.5,0,1); soft[v]=f
        im=Image.composite(Image.new('RGB',im.size,c),im,Image.fromarray((f*al*255).astype('uint8')))
    f=np.maximum(soft[1],soft[3])*1.0; land=np.clip(soft[1]+soft[2]+soft[3],0,1)
    m=Image.fromarray((f*255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.2*SS)); q=np.asarray(m,dtype=np.float32)/255; edge=np.clip(1-np.abs(q-.5)*3.2,0,1)*(np.asarray(Image.fromarray((soft[2]*255).astype('uint8')).filter(ImageFilter.GaussianBlur(5*SS)),dtype=np.float32)/255>.12)
    im=Image.composite(Image.new('RGB',im.size,(250,240,214)),im,Image.fromarray((edge*150).astype('uint8')))
    d=ImageDraw.Draw(im,'RGBA')
    # places
    for i,s in enumerate(sites):
        if s.get('lie'): continue
        x,y=P((s['x'],s['z'])); r=(s['room'])*k; v=snap['sites'][i]; c=OURS if v['side']=='ours' else THEIRS
        if -r<x<w+r and -r<y<h+r:
            d.ellipse((x-r*.8,y-r*.8,x+r*.8,y+r*.8),fill=c+(70,),outline=INK+(220,),width=2*SS); d.rectangle((x-7*SS,y-6*SS,x+7*SS,y+6*SS),fill=c+(255,),outline=INK+(255,),width=int(1.5*SS)); d.polygon([(x-9*SS,y-6*SS),(x,y-14*SS),(x+9*SS,y-6*SS)],fill=c+(255,),outline=INK+(255,))
    # men on the road
    for b in snap['bands']:
        pts=b['pts']; at=b['at']; acc=0; pos=pts[0]; rest=[]
        for i in range(1,len(pts)):
            l=math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1])
            if acc+l>=at and not rest:
                t=(at-acc)/(l or 1); pos=(pts[i-1][0]+(pts[i][0]-pts[i-1][0])*t,pts[i-1][1]+(pts[i][1]-pts[i-1][1])*t); rest=[pos]
            if rest: rest.append(pts[i])
            acc+=l
        c=OURS if b['side']=='ours' else THEIRS
        if b['job']=='home' and b['load']<1: continue
        q=[P(p) for p in rest]; run=0
        for i in range(1,len(q)):
            (ax,ay),(bx,by)=q[i-1],q[i]; l=math.hypot(bx-ax,by-ay); s=0
            while s<l:
                if int((run+s)//(5*SS))%2==0: e=min(l,s+2.5*SS); d.line((ax+(bx-ax)*s/l,ay+(by-ay)*s/l,ax+(bx-ax)*e/l,ay+(by-ay)*e/l),fill=c+(235,),width=int(1.8*SS))
                s+=2.5*SS
            run+=l
        x,y=P(pos); m=max(1,round(b['men'])); mins=max(1,round(b['left']))
        if b['job'] in ('join','take') and 0<x<w and 0<y<h: d.text((x+(13+m*.6)*SS,y-13*SS),f"{mins} min",font=font(17*SS,650),fill=c+(255,),stroke_width=2*SS,stroke_fill=INK,anchor='lm')
        if b['job']=='haul' or (b['job']=='home' and b['load']>=1):
            u=SS*1.2; d.rectangle((x-9*u,y-7*u,x+9*u,y+2*u),fill=(196,150,92,255),outline=INK+(255,),width=int(1.6*u)); d.line((x-9*u,y-7*u,x+9*u,y-7*u),fill=c+(255,),width=int(2.6*u))
            for e in (-5,5): d.ellipse((x+e*u-3.6*u,y-.6*u,x+e*u+3.6*u,y+6.6*u),fill=(60,42,26,255),outline=c+(255,),width=int(1.5*u))
            continue
        for j in range(min(m,8)):
            a=j*2.4; r=math.sqrt(j)*4.4*SS; X,Y=x+math.cos(a)*r,y+math.sin(a)*r; d.ellipse((X-3.5*SS,Y-3.5*SS,X+3.5*SS,Y+3.5*SS),fill=(255,255,255,255) if b['side']=='ours' else (40,8,4,255),outline=c+(255,),width=int(1.4*SS))
    # outposts by how far they have grown; what they block; what is left of old ones
    for i,s in enumerate(sites):
        if not s.get('lie'): continue
        x,y=P((s['x'],s['z'])); v=snap['sites'][i]
        if not(-20<x<w+20 and -20<y<h+20): continue
        c={'ours':OURS,'theirs':THEIRS}.get(v['side'],HELD if v['held'] else (190,190,185)); post(d,x,y,v,c,SS*1.25,P,k)
        if ids: d.text((x+8*SS,y-8*SS),s['id'],font=font(int(14*SS)),fill=(255,255,255,255),stroke_width=SS,stroke_fill=INK)
    for g in snap['players']:
        s=next(q for q in sites if q['id']==g['at']); x,y=P((s['x'],s['z'])); u=SS*1.25
        if not s.get('lie'): continue
        d.polygon([(x,y-15*u),(x-8*u,y-31*u),(x+8*u,y-31*u)],fill=(255,255,255,255),outline=INK+(255,)); 
    if names:
        for s in sites:
            if s.get('name'):
                x,y=P((s['x'],s['z'])); 
                if 0<x<w and 0<y<h: d.text((x,y+(10*SS)),s['name'],font=font(17*SS,600),fill=(255,250,236,255),anchor='mt',stroke_width=2*SS,stroke_fill=INK)
    return im.resize((W,H),Image.LANCZOS)
def sheet_of():
    snaps=json.load(open(D+'snaps.json')); C=json.load(open(sys.argv[1])); box=tuple(C['box']); W=900; H=int(W*(box[3]-box[1])/(box[2]-box[0])); G=26; T=118; TOP=150; BOT=160
    im=Image.new('RGB',(W*3+G*4,TOP+(H+T)*2+BOT),(24,26,28)); d=ImageDraw.Draw(im)
    d.text((G,26),C['title'],font=font(46,650),fill=(246,240,226)); d.text((G,88),C['sub'],font=font(27,400),fill=(196,190,178))
    def wrap(t,f,w):
        out=['']
        for word in t.split():
            q=(out[-1]+' '+word).strip()
            if d.textlength(q,font=f)>w: out.append(word)
            else: out[-1]=q
        return out
    for i,(s,c) in enumerate(zip(snaps,C['maps'])):
        x=G+(i%3)*(W+G); y=TOP+(i//3)*(H+T); im.paste(one(s,box,W,H),(x,y)); d.rectangle((x,y,x+W-1,y+H-1),outline=(70,72,72))
        d.text((x,y+H+10),c[0],font=font(27,650),fill=(246,240,226)); a=d.textlength(c[0]+'  ',font=font(27,650))
        lines=wrap(c[1],font(23,400),W-4)
        for k,l in enumerate(lines): d.text((x,y+H+44+k*27),l,font=font(23,400),fill=(214,208,196))
    # legend
    y=TOP+(H+T)*2+46; x=G; L=font(23,450)
    def item(draw,text):
        nonlocal x
        draw(x+16,y); d.text((x+42,y),text,font=L,fill=(222,216,204),anchor='lm'); x+=42+d.textlength(text,font=L)+34
    def sign(**v):
        q=dict(built=0,men=3,held=None,trace=0,strip=0,fight=0,bar=None); q.update(v); side=q.pop('c')
        return lambda X,Y: post(d,X,Y,q,side,1.15)
    def swatch(c): return lambda X,Y: d.rounded_rectangle((X-14,Y-10,X+14,Y+10),4,fill=c,outline=INK,width=2)
    def bar(X,Y): d.line((X-15,Y,X+15,Y),fill=INK,width=9); d.line((X-13,Y,X+13,Y),fill=(222,178,112),width=5)
    def men(X,Y):
        for k,(a,b) in enumerate(((-7,3),(2,-4),(8,5))): d.ellipse((X+a-5,Y+b-5,X+a+5,Y+b+5),fill=(255,255,255),outline=OURS,width=2)
    def wagon(X,Y):
        d.rectangle((X-13,Y-10,X+13,Y+3),fill=(196,150,92),outline=INK,width=2); d.line((X-13,Y-10,X+13,Y-10),fill=OURS,width=4)
        for e in (-7,7): d.ellipse((X+e-5,Y-1,X+e+5,Y+9),fill=(60,42,26),outline=OURS,width=2)
    def group(X,Y): d.polygon([(X,Y+10),(X-10,Y-9),(X+10,Y-9)],fill=(255,255,255),outline=INK)
    item(swatch(OURS),'ours'); item(swatch(THEIRS),'enemy'); item(sign(c=HELD,held='ours',men=0),'taken, being held'); item(sign(c=OURS,built=1),'campfire'); item(sign(c=OURS,built=2),'camp with tents'); item(sign(c=OURS,built=3),'earthworks and stakes'); item(bar,'barricade across a road or pass'); item(sign(c=THEIRS,men=0),'empty spot')
    x=G; y+=44
    item(sign(c=OURS,built=2,strip=1),'camp being taken apart'); item(sign(c=OURS,men=0,trace=2),'old camp, taken away'); item(wagon,'wagon with timber and tents'); item(men,'men on foot'); item(group,'the players'); item(lambda X,Y: d.line((X-15,Y,X+15,Y),fill=(250,240,214),width=3),'where our ground ends')
    im.save(sys.argv[2],quality=90); print(im.size)
if __name__=='__main__':
    if len(sys.argv)<2: sys.exit(__doc__)
    if sys.argv[1]=='names':
        xs,zs=[s['x'] for s in sites],[s['z'] for s in sites]; box=(min(xs)-150,min(zs)-150,max(xs)+150,max(zs)+150); W=2400; one(json.load(open(D+'snaps.json'))[0],box,W,int(W*(box[3]-box[1])/(box[2]-box[0])),ids=True).save(sys.argv[2] if len(sys.argv)>2 else D+'names.jpg',quality=88)
    else: sheet_of()
