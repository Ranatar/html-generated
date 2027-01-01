"""Вероятностная модель следующего повтора: смесь
  P(x) = wp*Pointer(x) + we*Echo(x) + ws*Start(x)
Pointer: события за активными указателями, смещение ~ эмпирическое распределение
Echo: пары, прозвучавшие недавно (лаг в днях ~ эмпирическое распределение)
Start: начало нового блока: месяц лага ~ эмпирическое распределение, внутри месяца равномерно.
Обучение только на событиях до момента прогноза (онлайн, распределения копятся)."""
exec(open('scripts/pairs.py').read())
import collections, numpy as np, math, json, sys
prev={};last={}
for e in ev: prev[e['k']]=last.get(e['n']); last[e['n']]=e
WIN=75
def smooth_hist(cnt,keys,alpha=0.5):
    tot=sum(cnt.get(k,0)+alpha for k in keys); return {k:(cnt.get(k,0)+alpha)/tot for k in keys}
OFFS=list(range(-6,0))+list(range(1,41))
ECHO_MAX=90   # days
def run(w=(0.75,0.1,0.15), test_from=dt.date(2023,1,1), collect=False, burn=dt.date(2016,1,1)):
    wp,we,ws=w
    off_cnt=collections.Counter(); rk_cnt=collections.Counter(); tick=0; echo_cnt=collections.Counter(); start_cnt=collections.Counter()
    ptrs=[]; used=set()
    stats=collections.Counter(); logs=[]; ranks=[]; out=[]
    month_index=collections.defaultdict(list)   # (y,m) -> list of event k (only seen)
    for e in ev:
        a=prev[e['k']]
        ptrs=[p for p in ptrs if (e['d']-p[1]).days<=WIN]
        if a is not None and e['d']>=burn:
            # --- distributions so far
            P_off=smooth_hist(off_cnt,OFFS)
            P_echo=smooth_hist(echo_cnt,range(3,ECHO_MAX+1))
            months=list(range(1,121)); P_start=smooth_hist(start_cnt,months,0.3)
            prob=collections.defaultdict(float)
            # pointer component
            if ptrs:
                order_p=sorted(ptrs,key=lambda q:(q[1],q[3]),reverse=True)
                P_rk=smooth_hist(rk_cnt,range(len(order_p)),0.3)
                for ri,p in enumerate(order_p):
                    pw=P_rk[ri]
                    for off in OFFS:
                        k=p[0]+off
                        if 0<=k<len(ev) and k not in used and ev[k]['d']<e['d']-dt.timedelta(days=2):
                            prob[ev[k]['n']]+=wp*pw*P_off[off]
            else: pass
            # echo
            for lag in range(3,ECHO_MAX+1):
                d=e['d']-dt.timedelta(days=lag)
                L=day_ev.get(d,[])
                for c in L:
                    if c['k']<e['k']: prob[c['n']]+=we*P_echo[lag]/len(L)
            # start: month lag
            for mo in months:
                y,m=e['d'].year,e['d'].month-mo
                while m<=0: y-=1; m+=12
                L=month_index.get((y,m),[])
                if L:
                    for c in L: prob[c['n']]+=ws*P_start[mo]/len(L)
            p=prob.get(e['n'],0)
            if e['d']>=test_from:
                order=sorted(prob,key=lambda n:-prob[n])
                rk=order.index(e['n'])+1 if e['n'] in prob else 10**6
                stats['rep']+=1
                for t in (1,3,5,10,50): stats['hit@%d'%t]+= rk<=t
                logs.append(math.log2(max(p,1e-9)))
                if collect: out.append((e,a,rk,p,order[:10],{n:prob[n] for n in order[:10]}))
            # --- learn
            # pointer offset learning
            best=None
            for q in ptrs:
                if best is None or abs(a['k']-q[0])<abs(a['k']-best[0]): best=q
            lagd=(e['d']-a['d']).days
            if best and (a['k']-best[0]) in OFFS:
                off_cnt[a['k']-best[0]]+=1
                order_p=sorted(ptrs,key=lambda q:(q[1],q[3]),reverse=True)
                rk_cnt[order_p.index(best)]+=1
            elif 3<=lagd<=ECHO_MAX: echo_cnt[lagd]+=1
            else: start_cnt[min(120,max(1,round(lagd/30.44)))]+=1
        if a is not None:
            used.add(a['k'])
            best=None
            for q in ptrs:
                if -20<=(a['d']-ev[q[0]]['d']).days<=120 and (best is None or abs(a['k']-q[0])<abs(a['k']-best[0])): best=q
            tick+=1
            if best: best[0]=a['k']; best[1]=e['d']; best[2]+=1; best[3]=tick
            elif (e['d']-a['d']).days>ECHO_MAX: ptrs.append([a['k'],e['d'],0,tick])
        month_index[(e['d'].year,e['d'].month)].append(e)
    return stats,logs,out
day_ev=collections.defaultdict(list)
for e in ev: day_ev[e['d']].append(e)
if __name__=='__main__':
    # tune on 2019-2022 (test_from=2019, stop eval at 2023 by filtering later) -> simple: grid on train window
    best=None
    for wp in (0.6,0.7,0.8,0.9):
        for we in (0.03,0.08,0.15):
            ws=1-wp-we
            if ws<=0: continue
            st,lg,_=run((wp,we,ws),test_from=dt.date(2019,1,1))
            # only train-period logs: recompute: easier – run returns all from 2019; split later
            pass
    print('see tune.py')
