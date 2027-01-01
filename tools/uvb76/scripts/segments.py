import os; exec(open('scripts/pairs.py').read())
import numpy as np
from scipy.stats import spearmanr
reuse=[]
for v in byn.values():
    for a,b in zip(v,v[1:]): reuse.append((b,a))
reuse.sort(key=lambda x:(x[0]['d'],x[0]['line']))
segs=[]
for b,a in reuse:
    placed=False
    for s in segs[::-1]:
        lb,la=s[-1]
        if (b['d']-lb['d']).days<=75 and -20 <= (a['d']-la['d']).days <= 120:
            s.append((b,a)); placed=True; break
    if not placed: segs.append([(b,a)])
out=[]
for s in segs:
    if len(s)<5: continue
    U=[b['d'] for b,a in s]; S=[a['d'] for b,a in s]
    rho=spearmanr([b['k'] for b,a in s],[a['k'] for b,a in s]).statistic
    same=sum(bool(a['words']&b['words']) for b,a in s)/len(s)
    span_u=(max(U)-min(U)).days+1; span_s=(max(S)-min(S)).days+1
    lag=np.median([(b['d']-a['d']).days for b,a in s])
    out.append(dict(u0=min(U),u1=max(U),s0=min(S),s1=max(S),n=len(s),rho=rho,same=same,lag=lag,speed=span_s/span_u))
out.sort(key=lambda x:x['u0'])
