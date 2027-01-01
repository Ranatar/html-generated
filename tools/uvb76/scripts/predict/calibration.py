import sys; sys.argv=['x','none']
exec(open('scripts/predict/model.py').read().split("if __name__")[0])
M=PairModel(); bins=collections.defaultdict(lambda:[0,0]); pts=[]
for e in ev:
    a=prev[e['k']]
    if a is not None and e['d']>=dt.date(2023,1,1):
        prob,_=M.predict(e['d'],e['k']); tot=sum(prob.values())
        top=max(prob,key=prob.get); p=prob[top]/tot
        b=min(9,int(p*10)); bins[b][0]+=1; bins[b][1]+=(top==e['n'])
        pts.append((p,top==e['n']))
    M.learn(e)
for b in sorted(bins):
    n,h=bins[b]; print('p в [%.1f,%.1f): ставок %3d, сбылось %.0f%%'%(b/10,(b+1)/10,n,100*h/n))
p=np.array([x for x,_ in pts]);h=np.array([y for _,y in pts])
print('средняя заявленная %.2f, фактическая %.2f; Brier %.3f'%(p.mean(),h.mean(),np.mean((p-h)**2)))
json.dump([[float(a),int(b)] for a,b in pts],open('data/calib.json','w'))
