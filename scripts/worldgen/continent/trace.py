import numpy as np
D=np.load('b.npz'); acc,rec=D['acc'],D['rec']; who=np.load('who.npy'); n,m=who.shape; sea=who<0
exec(open('zones.py').read().split('\n')[[i for i,l in enumerate(open('zones.py').read().split('\n')) if l.startswith('Z=[')][0]])
def down(x,y,r=22):
    j,i=int(y*n),int(x*n); w=acc.copy(); w[sea]=0; a=w[max(j-r,0):j+r,max(i-r,0):i+r]; p,q=np.unravel_index(a.argmax(),a.shape); c=(p+max(j-r,0))*m+q+max(i-r,0); s=[]
    out=[(round(c%m/n,3),round(c//m/n,3),int(acc.flat[c]))]; k=0
    while not sea.flat[c] and rec.flat[c]!=c:
        c=int(rec.flat[c]); k+=1; z=Z[who.flat[c]][0] if who.flat[c]>=0 else 'SEA'
        if not s or s[-1][0]!=z: s.append((z,round(c%m/n,3),round(c//m/n,3),int(acc.flat[c])))
    return out[0],k*.04,s
if __name__=='__main__':
    for nm,x,y in (('Kingsford',.62,.53),('Foothill S',.75,.56),('Foothill E',.79,.45),('Drywater',1.10,.22),('Eastwatch',1.08,.33),('Desert',1.03,.53),('Desert2',1.08,.50),('Vale',.43,.56),('Moors',.40,.36),('Giant',.50,.64),('Central',.58,.36),('Dry hills',1.0,.40),('Stoneb',.93,.66),('W steppe',.95,.30)): print(nm,*down(x,y))
