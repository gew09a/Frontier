"""Where people would build: harbours at river mouths, towns where rivers meet or can be crossed, forts at the passes; and the roads between them. Then the regions that are out of the ordinary, each where the land gives a reason for it."""
import numpy as np, json
from scipy import ndimage as nd
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra, minimum_spanning_tree
import draw as M
from cont import noise
n,m=M.n,M.m; h,sea,T,wet,slope,acc=M.h,M.sea,M.T,M.wet,M.slope,np.where(M.sea,0,M.acc); X,Y=M.X,M.Y; g=lambda a,s: nd.gaussian_filter(a.astype(float),s)
fog=(X>1.17+.05*noise(n,5,91,4)-.10*np.clip(.3-Y,0,1))|(Y>.965)
big=nd.maximum_filter(acc,7); flat=np.exp(-(g(slope,3)/.10)**2); mild=np.exp(-((T-14)/8)**2); green=np.clip((g(wet,6)-.2)/.35,0,1)
farm=g((flat*mild*green)*(~sea),22); farm/=farm.max(); coast=nd.distance_transform_edt(~sea)*M.dx; atsea=(coast<500)&~sea
mouth=atsea*np.clip(np.log10(np.maximum(big,1))-2.6,0,2); river=np.clip(np.log10(np.maximum(big,1))-2.9,0,1.6)
score=(.55*farm+.50*mouth+.34*river*(coast>900)+.16*atsea*g(sea,20))*(~sea)*(g(slope,2)<.28)*(~fog)*(h<420)
picked=[]; s=score.copy(); YY,XX=np.indices((n,m))
for k in range(15):
    i=int(np.argmax(s)); y,x=divmod(i,m); picked.append((x,y,round(float(score[y,x]),2),bool(coast[y,x]<700),int(big[y,x]))); s*=1-np.exp(-((XX-x)**2+(YY-y)**2)/(2*(n*.052)**2))
for p in picked: print(p[0]/n,p[1]/n,p[2:],'T',round(float(T[p[1],p[0]]),1))
json.dump(picked,open('cities.json','w')); np.savez('s.npz',fog=fog,farm=farm)
# giants: wet, mild, fairly level
G=g(np.clip(wet,0,1.2)*np.exp(-((T-11)/4.5)**2)*np.exp(-(slope/.45)**2)*(~sea)*(X<.85),24); y,x=divmod(int(np.argmax(G)),m); print('giants',x/n,y/n)
V=g(h*(M.D['sub']>0),6)*(X<1.2); y,x=divmod(int(np.argmax(V)),m); print('volcano',x/n,y/n,h[y,x]); who=M.D['who']
j=[(k%m/n,k//m/n) for k in np.flatnonzero((nd.maximum_filter(who==0,9)&nd.maximum_filter(who==1,9)&nd.maximum_filter(who==3,9)).ravel())[:1]]; print('triple',j)
