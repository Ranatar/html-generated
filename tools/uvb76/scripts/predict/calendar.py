import json,datetime as dt,collections
import os; R=json.load(open(os.environ.get('UVB_RECS','data/recs.json')))
cnt=collections.Counter(dt.date(r['y'],r['m'],r['d']) for r in R)
WD='пн вт ср чт пт сб вс'.split()
def nth(d):
    k=(d.day-1)//7+1
    last=(d+dt.timedelta(days=7)).month!=d.month
    return '%d-й%s'%(k,' (посл.)' if last else '')
big=[d for d in sorted(cnt) if cnt[d]>=12 and d.year>=2016]
for d in big: print(d,WD[d.weekday()],nth(d),cnt[d])
