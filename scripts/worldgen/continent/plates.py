"""Which plates there are, how they move, and what that does along their borders. Units: the whole map is 1 x 1, x to the east, y to the south."""
import numpy as np
from scipy import ndimage as nd
from cont import grid, noise, line
# name, land or ocean floor, (movement), points it is made of
PLATES=[('Western plate','land',(.45,.02),[(.30,.42),(.44,.42),(.42,.60),(.58,.34),(.30,.68),(.62,.12),(.66,.55),(.56,.62),(.22,.56)]),
 ('Eastern plate','land',(-.62,.06),[(1.06,.18),(1.09,.42),(1.12,.60),(1.0,.02),(1.35,.3),(1.40,.55),(1.45,.1)]),
 ('Northwestern plate','land',(.18,-.10),[(.16,.26),(.30,.20),(.12,.10),(.02,.38),(.42,.12)]),
 ('Inner sea plate','sea',(.05,-.52),[(.78,.86),(.95,.86),(1.12,.86),(1.32,.86),(1.50,.86)]),
 ('Southern plate','land',(.02,-.36),[(.66,1.03),(.90,1.05),(1.2,1.05),(1.45,1.05)]),
 ('Western ocean plate','sea',(.42,-.02),[(.12,.86),(.36,.96),(.50,.90),(.0,.66),(.14,1.0)])]
SPURS=[
 ([(.372,.440),(.392,.478),(.383,.520),(.398,.560),(.388,.600),(.398,.645)],.27),([(.228,.405),(.216,.440),(.230,.485)],.26),   # between the starting zone and the valley behind it; and its north-western corner
 ([(.555,.20),(.545,.245),(.505,.262),(.465,.285),(.447,.32),(.468,.375),(.502,.43),(.503,.485),(.478,.535),(.463,.58),(.474,.625),(.452,.665),(.452,.71)],.40),   # the western range, north to south
 ([(.215,.415),(.262,.428),(.310,.445),(.350,.432),(.392,.455),(.440,.458),(.500,.435)],.30),                                                           # from the cape to it
 ([(.300,.622),(.330,.634),(.362,.650),(.400,.638),(.440,.655),(.474,.625)],.30),
 ([(.502,.52),(.545,.555),(.590,.588),(.618,.628),(.665,.605),(.72,.612),(.79,.600)],.26),
 ([(.502,.43),(.540,.438),(.580,.412),(.612,.402)],.24),([(.560,.252),(.598,.280),(.630,.318),(.622,.365)],.20),
 ([(.725,.615),(.702,.570),(.690,.525),(.668,.492)],.26),
 ([(.158,.272),(.188,.312),(.180,.362),(.222,.415)],.30),([(.615,.63),(.575,.655),(.535,.672),(.533,.705)],.24),
 ([(1.005,.150),(1.035,.195),(1.028,.240),(1.045,.292)],.30),([(1.035,.195),(1.082,.170),(1.118,.150),(1.160,.108)],.26),([(.955,.492),(.995,.482),(1.028,.450),(1.060,.415),(1.115,.402)],.30),([(1.045,.292),(1.095,.305),(1.135,.345),(1.165,.375),(1.115,.402)],.24),([(.93,.27),(.945,.32),(.92,.37)],.22)]
def plates(n):
    X,Y=grid(n); x,y=X+noise(n,4,61,6)*.030,Y+noise(n,4,62,6)*.030
    best=np.full(X.shape,9.); who=np.zeros(X.shape,int)
    for k,p in enumerate(PLATES):
        for a,b in p[3]:
            d=np.hypot(x-a,y-b); m=d<best; best[m]=d[m]; who[m]=k
    return who
def borders(n,who):
    """For every point: the nearest border, how far off, the plate beyond it, how fast the two close in (+) or part (-), and how much they slide."""
    edge=np.zeros(who.shape,bool); other=np.zeros(who.shape,int)
    for dy,dx in ((0,1),(1,0),(0,-1),(-1,0)):
        s=np.roll(who,(dy,dx),(0,1)); m=s!=who
        if dy==1:m[0]=0
        if dy==-1:m[-1]=0
        if dx==1:m[:,0]=0
        if dx==-1:m[:,-1]=0
        edge|=m; other[m]=s[m]
    d,(iy,ix)=nd.distance_transform_edt(~edge,return_indices=True)
    # Which way the border faces, smoothed over so that its frays do not count.
    V=np.array([p[2] for p in PLATES]); nx=np.zeros(who.shape); ny=np.zeros(who.shape); s=max(n*.022,1)
    for k in range(len(PLATES)):
        g=nd.gaussian_filter((who==k).astype(float),s); gy,gx=np.gradient(g); m=who==k; nx[m]=-gx[m]; ny[m]=-gy[m]
    l=np.hypot(nx,ny)+1e-9; nx/=l; ny/=l
    a=who[iy,ix]; b=other[iy,ix]; swap=a!=who; o=np.where(swap,a,b); ex,ey=nx[iy,ix],ny[iy,ix]; sg=np.where(swap,-1,1); ex=ex*sg; ey=ey*sg
    rv=V[who]-V[o]; close=rv[...,0]*ex+rv[...,1]*ey; slide=np.abs(-rv[...,0]*ey+rv[...,1]*ex)
    f=lambda q: nd.gaussian_filter(q,n*.006)
    return d/n,o,f(close),f(slide)
def fields(n):
    X,Y=grid(n); m_=X.shape[1]; who=plates(n); d,o,close,slide=borders(n,who)
    kind=np.array([p[1]=='sea' for p in PLATES]); me,he=kind[who],kind[o]; x,y=X+noise(n,5,1,5)*.03,Y+noise(n,5,2,5)*.03
    # Where the crust is thick enough to stand out of the sea: worn margins in the west and north, and in the east as far as the ocean plate goes under.
    from PIL import Image,ImageDraw
    out=[(.10,.30),(.15,.20),(.26,.21),(.33,.13),(.45,.17),(.50,.08),(.60,.07),(.655,.14),(.70,.24),(.75,.27),(.785,.19),(.80,.08),(.90,.04),(1.0,.07),(1.08,.02),(1.2,-.05),(1.7,-.05),(1.7,.74),(1.5,.70),(1.42,.73),(1.33,.69),(1.26,.73),(1.20,.80),(1.15,.76),(1.13,.68),(1.04,.66),(.98,.70),(.965,.78),(.92,.80),(.90,.71),(.84,.66),(.76,.655),(.71,.69),(.735,.76),(.69,.80),(.655,.73),(.62,.68),(.55,.66),(.47,.68),(.42,.75),(.33,.77),(.26,.72),(.25,.64),(.31,.57),(.28,.49),(.20,.47),(.13,.41)]
    south=[(.50,1.1),(.55,.97),(.64,.93),(.76,.95),(.86,.905),(.98,.935),(1.08,.90),(1.2,.95),(1.3,.93),(1.38,.98),(1.6,1.1)]
    im=Image.new('L',(m_*2,n*2)); ImageDraw.Draw(im).polygon([(a*n*2,b*n*2) for a,b in out],fill=255); ImageDraw.Draw(im).polygon([(a*n*2,b*n*2) for a,b in south],fill=255); m=np.asarray(im.resize((m_,n),Image.BOX))>127
    sd=(nd.distance_transform_edt(m)-nd.distance_transform_edt(~m))/n; sd=nd.map_coordinates(nd.gaussian_filter(sd,n*.006),[np.clip(y*n-.5,0,n-1),np.clip(x*n-.5,0,m_-1)],order=1)
    sub=(he&~me&(close>0)&(X>.62)); land=sd.copy()
    c=np.clip(close,0,1.2); r=np.clip(-close,0,1.2); ridge=1-np.abs(noise(n,9,7,4)); long=.72+.35*noise(n,6,15,3)
    up=np.zeros(X.shape)+.030+.105*np.clip(.5+.75*noise(n,6,9,4),0,1)**2
    cc=(~me)&(~he)
    # Two lands meet: one great range; folds before it, lower and lower, on the side that is pushed under; and between them and the old land a basin that sinks.
    up+=cc*c*(1.05*np.exp(-(d/.034)**2)*(.6+.45*ridge)*np.clip(long+.15,.35,1.3))
    west=(who==0)
    up+=cc*west*c*.30*np.exp(-(d/.085)**2)*np.clip(np.cos(d*2*np.pi/.030),0,1)*np.clip(noise(n,7,18,3)+.7,0,1.2)
    up-=cc*west*c*.10*np.exp(-((d-.125)/.035)**2)
    up+=cc*(~west)*c*.16*np.exp(-((d-.10)/.07)**2)
    # An ocean goes under: hills at the coast, and a chain of volcanoes further in.
    up+=sub*c*(.62*np.exp(-((d-.066)/.024)**2)*(.5+.6*ridge)+.10*np.exp(-((d-.02)/.012)**2))
    # Two lands part: a trough with raised shoulders.
    up+=cc*r*(.75*np.exp(-((d-.034)/.015)**2)*np.clip(long,.3,1.2)); up-=cc*r*.35*np.exp(-(d/.014)**2)
    # And they slide past each other: broken hills. Old hills in the north-west, worn down, from plates nobody can find any more.
    up+=cc*np.clip(slide-np.abs(close),0,1)*.18*np.exp(-(d/.03)**2)*(1+noise(n,30,19,3)*.6)
    # Ranges between the countries: spurs of the great ones, and one old range from north to south through the west. Each uneven, with foothills; none closes a ring by itself.
    for pts,tall in SPURS:
        e,at=line(n,pts,x,y); taper=np.clip(np.minimum(at,1-at)*9+.45,0,1); up+=tall*taper*(np.exp(-(e/.0105)**2)*(.35+.85*ridge)*np.clip(.85+.4*noise(n,13,27,3),.5,1.4)+.20*np.exp(-(e/.028)**2)*(.4+.8*ridge))
    # The trough has been drowned from the west.
    rift=cc*(r>.12)*(d<.0075+.004*noise(n,20,23,3))*(noise(n,16,24,2)>.55); land=np.where(rift,np.minimum(land,-.003),land)
    up*=np.clip(sd/.03+.25,.12,1); up=np.clip(up,.018,None)
    # Islands: where one ocean floor goes under another, in the south-west, and in front of the eastern coast.
    for a,b,q in ((.045,.33,.014),(.07,.365,.009),(.13,.55,.016),(.165,.59,.010),(.60,.83,.016),(.565,.80,.009),(.81,.80,.017),(.845,.845,.010),(1.03,.79,.014),(1.06,.83,.011),(1.075,.77,.007),(.74,.15,.014),(.725,.115,.008)):
        w=q-np.hypot(x-a,(y-b)*1.1); land=np.maximum(land,w); up=np.where(w>0,.35+0*up,up)
    K=np.exp(.35*noise(n,12,21,3)); hard=(who==1)&(d>.06); K=np.where(hard,K*.62,K)
    return X,Y,x,y,land,up.astype(np.float32),K.astype(np.float32),dict(who=who,d=d,o=o,close=close,slide=slide,sub=sub,rift=rift)
