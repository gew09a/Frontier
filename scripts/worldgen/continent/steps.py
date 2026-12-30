import numpy as np
from final import *
def shade(col,ex=1.5):
    gy,gx=np.gradient(h,M.dx); nz=1/np.sqrt(1+(gx*ex)**2+(gy*ex)**2); return col*(.42+.95*np.clip((gx*ex*.55+gy*ex*.55+.63)*nz,0,1))[...,None]
SEA=np.array([38,66,88.]); W,H_=1200,800
def pic(a): return Image.fromarray(np.clip(np.where(sea[...,None],SEA,a),0,255).astype(np.uint8)).resize((W,H_),Image.LANCZOS)
def arrow(d,x,y,dx,dy,c,w=7): 
    d.line((x,y,x+dx,y+dy),fill=c,width=w); l=np.hypot(dx,dy); ux,uy=dx/l,dy/l; e=(x+dx+ux*16,y+dy+uy*16); d.polygon([e,(x+dx-uy*13,y+dy+ux*13),(x+dx+uy*13,y+dy-ux*13)],fill=c)
D=M.D; who=D['who']; k=W/m; out=Image.new('RGB',(W*2+12,H_*2+12),(20,22,24)); F=font(38,b=True); f=font(24)
PC=np.array([[134,146,104],[176,146,102],[116,150,140],[58,92,122],[164,120,104],[44,78,110]],float)
a=PC[who]*np.where(sea,.80,1.08)[...,None]; im=Image.fromarray(np.clip(shade(a)*np.where(sea,1/.99,1)[...,None],0,255).astype(np.uint8)).resize((W,H_),Image.LANCZOS); d=ImageDraw.Draw(im,'RGBA')
e=np.zeros((n,m),bool); e[:,1:]|=who[:,1:]!=who[:,:-1]; e[1:]|=who[1:]!=who[:-1]; cl=D['close']; ov=np.zeros((n,m,4),np.uint8); eb=nd.maximum_filter(e,5); ov[eb&(cl>.12)]=(206,58,44,235); ov[eb&(cl<-.08)]=(240,206,84,235); ov[eb&(abs(cl)<=.12)&~(cl<-.08)]=(226,222,210,170)
o=Image.fromarray(ov).resize((W,H_),Image.LANCZOS); im.paste(o,(0,0),o); d=ImageDraw.Draw(im,'RGBA')
for (nm,_,v,_p),(x,y) in zip(PLATES,((.50,.42),(1.18,.32),(.22,.32),(1.10,.80),(.98,.97),(.12,.80))):
    X0,Y0=x*n*k,y*n*k; text(d,(X0,Y0),nm,f,w=2); L_=np.hypot(*v); arrow(d,X0-v[0]/L_*35,Y0+38-v[1]/L_*20,v[0]/L_*(40+70*L_),v[1]/L_*(40+70*L_),(250,244,224,255),5)
text(d,(24,30),'1. Plates (red: colliding, yellow: pulling apart)',F,anchor='lm'); out.paste(im,(0,0))
st=[0,60,160,320,600,950,1500]; cs=np.array([[112,144,96],[142,160,104],[178,172,116],[170,140,100],[140,116,98],[170,166,162],[244,246,248]],float); a=np.stack([np.interp(h,st,cs[:,q]) for q in range(3)],-1); im=pic(shade(a)); d=ImageDraw.Draw(im); text(d,(24,30),'2. Mountains, worn down by rivers',F,anchor='lm'); out.paste(im,(W+12,0))
R=M.R; cs=np.array([[214,182,122],[208,200,140],[150,186,142],[84,148,150],[44,100,144]],float); a=np.stack([np.interp(R,[.2,.3,.45,.7,1.1],cs[:,q]) for q in range(3)],-1); im=pic(shade(a)); d=ImageDraw.Draw(im)
for y in (.12,.30,.48,.62): arrow(d,18,y*n*k,110,-8,(250,250,244),7)
for y in (.80,.88): arrow(d,1185,y*n*k,-110,-6,(250,250,244),7)
text(d,(24,30),'3. Wind and rain (blue: wet, tan: dry)',F,anchor='lm'); text(d,(930,300),'Dry side of the range',f,w=2); out.paste(im,(0,H_+12))
im=Image.open('map.png').convert('RGB').resize((W,H_),Image.LANCZOS); d=ImageDraw.Draw(im); text(d,(24,30),'4. Climate, rivers and wetlands',F,anchor='lm')
y=H_-26; x=24
for i,nm in ((2,'Conifer'),(3,'Broadleaf'),(4,'Grassland'),(5,'Steppe'),(6,'Savanna'),(7,'Jungle'),(8,'Desert'),(1,'Tundra'),(10,'Marsh')): d.rectangle((x,y-11,x+22,y+11),fill=tuple(int(v) for v in M.COL[i]),outline=(20,20,20)); text(d,(x+28,y),nm,font(20),anchor='lm',w=2); x+=40+int(d.textlength(nm,font=font(20)))+22
out.paste(im,(W+12,H_+12)); out.save('steps.jpg',quality=88)
