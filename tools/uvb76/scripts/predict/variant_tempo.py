exec(open('scripts/predict/model.py').read().split("if __name__")[0])
import types
def run(mode):
    M=PairModel(); uses=collections.defaultdict(list)  # ptr id -> dates
    st=collections.Counter()
    orig_learn=M.learn
    for e in ev:
        a=prev[e['k']]
        if a is not None and e['d']>=dt.date(2023,1,1):
            order=M._ordered_ptrs(e['d'])
            if mode!='rank' and order:
                # temporarily reweight by replacing rk distribution
                rates=[sum(1 for x in uses[id(p)] if (e['d']-x).days<=30)+0.5 for p in order]
                if mode=='mix':
                    P_rk=hist(M.rk,range(len(order)),0.3); w=[P_rk[i]*rates[i] for i in range(len(order))]
                else: w=rates
                s=sum(w); save=M.rk; M.rk=collections.Counter({i:w[i]/s*1e6 for i in range(len(order))})
                prob,_=M.predict(e['d'],e['k']); M.rk=save
            else: prob,_=M.predict(e['d'],e['k'])
            order_n=sorted(prob,key=lambda n:-prob[n]); rk=order_n.index(e['n'])+1 if e['n'] in prob else 10**6
            st['n']+=1; st['h1']+=rk<=1; st['h10']+=rk<=10
        before={id(p):p[3] for p in M.ptrs}
        M.learn(e)
        for p in M.ptrs:
            if before.get(id(p))!=p[3]: uses[id(p)].append(e['d'])
    print(mode,'1-я попытка %.1f%%, десятка %.1f%%'%(100*st['h1']/st['n'],100*st['h10']/st['n']))
for m in ('rank','tempo','mix'): run(m)
