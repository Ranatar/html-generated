exec(open('scripts/predict/model.py').read().split("if __name__")[0])
M=PairModel(); rk=collections.defaultdict(list); npairs={}
for e in ev:
    a=prev[e['k']]
    if a is not None and e['d']>=dt.date(2023,1,1):
        prob,_=M.predict(e['d'],e['k']); o=sorted(prob,key=lambda n:-prob[n])
        rk[e['d'].year].append(o.index(e['n'])+1 if e['n'] in prob else 10**6)
        npairs.setdefault(e['d'].year,len({x['n'] for x in ev[:e['k']]}))
    M.learn(e)
out=[]
for y in sorted(rk):
    for k in (1,2,3,5,10,15,20):
        out.append(dict(year=str(y),k=k,share=round(100*np.mean([r<=k for r in rk[y]]),1)))
print(out); print('pairs known at year start',npairs, 'n',{y:len(v) for y,v in rk.items()})
json.dump(dict(curve=out,n={y:len(v) for y,v in rk.items()},npairs=npairs),open('data/curve.json','w'))
