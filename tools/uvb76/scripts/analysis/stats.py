import json, re, collections, pymorphy3
M=pymorphy3.MorphAnalyzer()
R=json.load(open('data/recs.json'))
# уникальные передачи: (слово, числа) — первое появление
seen={}; occ=[]
for r in R:
    for w,nums in r['words']:
        if '?' in w or len(w)<3: continue
        key=(w,nums)
        if key in seen: continue
        seen[key]=r; occ.append((r,w,nums))
first_word={}
for r,w,n in occ: first_word.setdefault(w,r)
def period(y): return '≤2013' if y<=2013 else str(y)
known=lambda w: M.word_is_known(w.lower())
def pos(w):
    p=M.parse(w.lower())[0]; return p.tag.POS if known(w) else None
def compound(w):
    # склейка: неизвестное слово вида A+О/Е+B, где A и B — словарные корни длиной ≥3
    if known(w): return False
    lw=w.lower()
    for i in range(3,len(lw)-2):
        if lw[i] in 'ое':
            a,b=lw[:i],lw[i+1:]
            if len(b)>=3 and (M.word_is_known(a) or M.word_is_known(a+'а') or M.word_is_known(a+'ь')) and M.word_is_known(b): return True
    return False
rows=collections.defaultdict(list)
for w,r in first_word.items(): rows[period(r['y'])].append(w)
print('период  новых_слов  словарных%  склеек%  прил%  сущ%  ср.длина  с_О_внутри%')
for p in sorted(rows):
    ws=rows[p]; n=len(ws)
    k=sum(known(w) for w in ws); c=sum(compound(w) for w in ws)
    ps=collections.Counter(pos(w) for w in ws)
    oin=sum(bool(re.search('[^АЕИОУЫЭЮЯ]О[^АЕИОУЫЭЮЯ]',w[2:-2])) for w in ws)
    print(f"{p:6} {n:6} {100*k/n:9.0f} {100*c/n:8.0f} {100*ps['ADJF']/n:6.0f} {100*ps['NOUN']/n:5.0f} {sum(map(len,ws))/n:8.1f} {100*oin/n:9.0f}")
json.dump({w:[r['n'],r['date']] for w,r in first_word.items()},open('data/first_word.json','w'),ensure_ascii=False)
