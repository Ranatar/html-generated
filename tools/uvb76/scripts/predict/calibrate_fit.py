import sys
exec(open('scripts/predict/model.py').read().split("if __name__")[0])
from scipy.optimize import minimize
M=PairModel(); rows=[]
for e in ev:
    a=prev[e['k']]
    if a is not None and e['d']>=dt.date(2017,1,1):
        prob,_=M.predict(e['d'],e['k']); tot=sum(prob.values())
        top=max(prob,key=prob.get); rows.append((e['d'],prob[top]/tot,top==e['n']))
    M.learn(e)
lg=lambda p:np.log(p/(1-p))
tr=[(p,h) for d,p,h in rows if d<dt.date(2023,1,1)]; te=[(p,h) for d,p,h in rows if d>=dt.date(2023,1,1)]
def nll(w,L):
    a,b=w; s=0
    for p,h in L:
        q=1/(1+np.exp(-(a+b*lg(min(max(p,1e-4),1-1e-4))))); s-= np.log(q if h else 1-q)
    return s
w=minimize(nll,[0,1],args=(tr,)).x; print('a=%.3f b=%.3f'%tuple(w))
cal=lambda p:1/(1+np.exp(-(w[0]+w[1]*lg(min(max(p,1e-4),1-1e-4)))))
for name,L in (('train 2017–22',tr),('test 2023–26',te)):
    P=np.array([cal(p) for p,h in L]);H=np.array([h for p,h in L])
    print(name,'заявлено %.2f сбылось %.2f Brier %.3f (до пересчёта %.3f)'%(P.mean(),H.mean(),np.mean((P-H)**2),np.mean((np.array([p for p,h in L])-H)**2)))
    for lo,hi in ((0,.3),(.3,.5),(.5,.7),(.7,1)):
        m=(P>=lo)&(P<hi)
        if m.sum(): print('   [%.1f,%.1f): %d ставок, заявлено %.2f, сбылось %.2f'%(lo,hi,m.sum(),P[m].mean(),H[m].mean()))
json.dump(list(map(float,w)),open('data/calib_w.json','w'))
# скользящий пересчёт: для каждой ставки — параметры по ставкам предыдущих 365 дней
P=[];H=[]
for i,(d,p,h) in enumerate(rows):
    if d<dt.date(2023,1,1): continue
    L=[(pp,hh) for dd,pp,hh in rows if d-dt.timedelta(days=365)<=dd<d]
    ww=minimize(nll,[0,1],args=(L,)).x
    P.append(1/(1+np.exp(-(ww[0]+ww[1]*lg(min(max(p,1e-4),1-1e-4))))));H.append(h)
P=np.array(P);H=np.array(H)
print('скользящий 12 мес.: заявлено %.2f сбылось %.2f Brier %.3f'%(P.mean(),H.mean(),np.mean((P-H)**2)))
for lo,hi in ((0,.3),(.3,.5),(.5,.7),(.7,1)):
    m=(P>=lo)&(P<hi)
    if m.sum(): print('   [%.1f,%.1f): %d ставок, заявлено %.2f, сбылось %.2f'%(lo,hi,m.sum(),P[m].mean(),H[m].mean()))
# параметры на последние 12 мес. — для прогноза
last=rows[-1][0]; L=[(pp,hh) for dd,pp,hh in rows if dd>last-dt.timedelta(days=365)]
ww=minimize(nll,[0,1],args=(L,)).x; print('для прогноза a=%.3f b=%.3f'%tuple(ww))
json.dump(list(map(float,ww)),open('data/calib_w.json','w'))
