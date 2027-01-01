exec(open('scripts/predict/mixture.py').read().split("if __name__")[0])
# 1) word on repeat: online block type = share of same words among previous repeats of the same pointer-block
st,lg,out=run((0.8,0.03,0.17),test_from=dt.date(2023,1,1),collect=True)
# simple online rule: same-word share of the last 5 repeats (any block) -> predict same word if >=0.5
reps=[(e,prev[e['k']]) for e in ev if prev[e['k']] is not None]
hist=[];res=collections.Counter()
for e,a in reps:
    same=bool(e['words']&a['words'])
    if e['d']>=dt.date(2023,1,1):
        recent=hist[-5:]; s=np.mean(recent) if recent else 0.5
        pred=s>=0.5
        res['n']+=1; res['ok']+=(pred==same); res['same']+=same
        res['pred_same']+=pred; res['tp']+=pred and same
    hist.append(same)
print('word: n=%d base same=%.2f; rule acc=%.2f; when predicted same, precision=%.2f, recall=%.2f'%(res['n'],res['same']/res['n'],res['ok']/res['n'],res['tp']/res['pred_same'],res['tp']/res['same']))
# 2) fresh vs repeat per event, features available online: is day an exercise day by calendar rule? use count of events so far on that day (online), whether pair looks like date
day_pos=collections.Counter(); rows=[]
for e in ev:
    day_pos[e['d']]+=1
    rows.append((e, prev[e['k']] is not None, day_pos[e['d']]))
for y in range(2021,2027):
    sub=[r for r in rows if r[0]['d'].year==y]
    big=[r for r in sub if r[2]>=8]; small=[r for r in sub if r[2]<8]
    print(y,'repeat share: overall %.2f | k-th event of day >=8: %.2f (n=%d) | <8: %.2f'%(np.mean([r[1] for r in sub]),np.mean([r[1] for r in big]) if big else float('nan'),len(big),np.mean([r[1] for r in small])))
