import json,datetime as dt,collections
import os; R=json.load(open(os.environ.get('UVB_RECS','data/recs.json')))
# события: (пара чисел, дата) — склеиваем записи одной пары в пределах 2 дней (дубли источников)
raw=[]
for r in R:
    D=dt.date(r['y'],r['m'],r['d'])
    for i,(w,n) in enumerate(r['words']):
        if len(n)==8 and n.isdigit(): raw.append((n,D,w.replace('Ё','Е'),r['n'],r['time'] or '',i))
raw.sort(key=lambda x:(x[0],x[1]))
ev=[]
for x in raw:
    if ev and ev[-1]['n']==x[0] and (x[1]-ev[-1]['d']).days<=2: ev[-1]['words'].add(x[2]); continue
    ev.append(dict(n=x[0],d=x[1],words={x[2]},line=x[3],time=x[4],pos=x[5]))
ev.sort(key=lambda e:(e['d'],e['line']))
for k,e in enumerate(ev): e['k']=k
byn=collections.defaultdict(list)
for e in ev: byn[e['n']].append(e)
