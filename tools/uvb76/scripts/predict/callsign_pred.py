import json,datetime as dt,collections,numpy as np
C=json.load(open('data/callmsgs.json'))
C=[c for c in C if c['calls']]
for c in C: c['dd']=dt.date.fromisoformat(c['d'])
# predict the callsign set of next message: (a) previous message's set, (b) most frequent single callsign of last 30 days, (c) by ex-day flag: most frequent set in last 90 days among same ex flag
res=collections.Counter()
for i in range(1,len(C)):
    c=C[i]
    if c['dd']<dt.date(2023,1,1): continue
    tgt=frozenset(c['calls'])
    p_prev=frozenset(C[i-1]['calls'])
    win=[x for x in C[max(0,i-400):i] if (c['dd']-x['dd']).days<=90] or [C[i-1]]
    same_ex=[frozenset(x['calls']) for x in win if x['ex']==c['ex']] or [p_prev]
    p_ex=collections.Counter(same_ex).most_common(1)[0][0]
    main=collections.Counter(k for x in win for k in x['calls']).most_common(1)[0][0]
    res['n']+=1; res['prev']+=p_prev==tgt; res['ex']+=p_ex==tgt; res['main_in']+=main in tgt
    res['ex_day']+=c['ex']; res['ex_ok']+= c['ex'] and p_ex==tgt
print('n=%d  next=previous set: %.2f; most frequent set for same day type (90 d): %.2f (on ex days %.2f); main callsign present: %.2f'%(res['n'],res['prev']/res['n'],res['ex']/res['n'],res['ex_ok']/max(1,res['ex_day']),res['main_in']/res['n']))
