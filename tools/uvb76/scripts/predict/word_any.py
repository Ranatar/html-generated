exec(open('scripts/predict/model.py').read().split("if __name__")[0])
allw=collections.defaultdict(list)
res=collections.defaultdict(collections.Counter)
for e in ev:
    a=prev[e['k']]
    if a is not None and e['d']>=dt.date(2023,1,1):
        y=e['d'].year; c=res[y]; c['n']+=1
        c['last']+=bool(e['words']&a['words'])
        older=set(w for ws in allw[e['n']] for w in ws)
        c['any']+=bool(e['words']&older)
        c['multi']+=len(allw[e['n']])>=2
        c['older_only']+=bool(e['words']&older) and not (e['words']&a['words'])
    allw[e['n']].append(e['words'])
for y,c in sorted(res.items()):
    print(y,'повторов %d: слово = последнее %.0f%%, = любое прежнее %.0f%% (из них вернулось более раннее %d); пар с >=2 прежними проходами %.0f%%'%(c['n'],100*c['last']/c['n'],100*c['any']/c['n'],c['older_only'],100*c['multi']/c['n']))
