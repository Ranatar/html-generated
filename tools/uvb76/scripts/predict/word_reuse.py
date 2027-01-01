exec(open('scripts/predict/model.py').read().split("if __name__")[0])
seen={}  # word -> first event
res=collections.defaultdict(collections.Counter)
for e in ev:
    a=prev[e['k']]; y=e['d'].year
    for w in e['words']:
        kind='повтор-переподпись' if a is not None and not (e['words']&a['words']) else ('повтор-то же' if a is not None else 'свежая пара')
        if kind!='повтор-то же' and y>=2021:
            res[(y,kind)]['n']+=1
            if w in seen:
                res[(y,kind)]['old']+=1
                if (e['d']-seen[w]['d']).days>3: res[(y,kind)]['old_far']+=1
    for w in e['words']: seen.setdefault(w,e)
for k in sorted(res):
    c=res[k]; print(k, 'слов %d, уже звучали раньше %.0f%%'%(c['n'],100*c['old_far']/c['n']))
print('---- последовательность источников старых слов')
seen={}; seq=[]
for e in ev:
    a=prev[e['k']]
    for w in sorted(e['words']):
        if w in seen and (e['d']-seen[w]['d']).days>3 and e['d'].year>=2023 and not (a is not None and w in a['words']):
            s=seen[w]; seq.append((e,s,w))
    for w in e['words']: seen.setdefault(w,e)
steps=[seq[i][1]['k']-seq[i-1][1]['k'] for i in range(1,len(seq)) if (seq[i][0]['d']-seq[i-1][0]['d']).days<=30]
c=collections.Counter(steps); print('шагов',len(steps),'топ',c.most_common(10))
for e,s,w in seq[:60]: print(e['d'],e['n'],w,'<- слово было',s['d'],s['n'], 'пара сейчас повтор' if prev[e['k']] else 'пара свежая')
