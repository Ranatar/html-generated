exec(open('scripts/pairs.py').read())
import collections
def asdate(h,ref):
    dd,mm=int(h[:2]),int(h[2:])
    for y in (ref.year,ref.year-1):
        try:
            d=dt.date(y,mm,dd)
            if 0<=(ref-d).days<=45: return d
        except ValueError: pass
    return None
day=collections.defaultdict(list)
for e in ev: day[e['d']].append(e)
ex=[d for d in sorted(day) if d>=dt.date(2023,7,1) and sum(1 for e in day[d] if asdate(e['n'][4:],d))>=3]
print(len(ex),'exercise days with >=3 date pairs')
for d in ex:
    L=sorted(day[d],key=lambda e:e['time'])
    s=[]
    for e in L:
        dd=asdate(e['n'][4:],d)
        if dd: s.append('%s %s/%s(%+d) %s'%(e['time'],e['n'][:4],e['n'][4:],-(d-dd).days,sorted(e['words'])[0]))
    print(d,'n=%d'%len(L)); print('   '+'\n   '.join(s))
