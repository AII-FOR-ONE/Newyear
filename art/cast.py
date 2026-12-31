import json, numpy as np, gzip
P=np.array([[float(u) for u in l.split()[1:]] for l in open('base.obj') if l.startswith("v ")])
for l in gzip.open('asian-male-young.target.gz','rt'):
 i,*v=l.split();P[int(i)]+=np.array(v,float)
P/=10
F={}
for l in open('base.obj'):
 if l.startswith('g '):g=l.split()[1];F.setdefault(g,[])
 if l.startswith('f '):F[g].append([int(e.split('/')[0])-1 for e in l.split()[1:]])
def j(g):return P[np.unique(np.array(F['joint-r-'+g]))].mean(0)
