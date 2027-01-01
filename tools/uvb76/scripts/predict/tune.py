exec(open('scripts/predict/mixture.py').read().split("if __name__")[0])
import itertools
grid=[]
for wp in (0.6,0.7,0.8,0.9):
    for we in (0.03,0.08,0.15):
        ws=round(1-wp-we,3)
        if ws<=0.005: continue
        st,lg,out=run((wp,we,ws),test_from=dt.date(2019,1,1),collect=True)
        tr=[(rk,math.log2(max(p,1e-9))) for e,a,rk,p,o,pr in out if e['d']<dt.date(2023,1,1)]
        te=[(rk,math.log2(max(p,1e-9))) for e,a,rk,p,o,pr in out if e['d']>=dt.date(2023,1,1)]
        f=lambda L:(np.mean([l for r,l in L]),np.mean([r<=1 for r,l in L]),np.mean([r<=10 for r,l in L]))
        grid.append(((wp,we,ws),f(tr),f(te)))
        print((wp,we,ws),'train logp %.2f h1 %.2f h10 %.2f'%f(tr),'| test logp %.2f h1 %.2f h10 %.2f'%f(te),flush=True)
b=max(grid,key=lambda g:g[1][0]); print('best by train logp',b)
