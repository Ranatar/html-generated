import json, collections, re, pymorphy3, pickle
M = pymorphy3.MorphAnalyzer()
D = pickle.load(open('dicts/D.pkl', 'rb'))
LEX = D['Зализняк'] | D['Ефремова'] | D['OpenCorpora']
R = json.load(open('data/recs.json'))
first = {}
for r in R:
    for w, n in r['words']:
        w = w.replace('Ё', 'Е')
        if '?' in w or len(w) < 6: continue
        first.setdefault(w, r)
known = lambda w: M.word_is_known(w.lower())
VOW = set('АЕЁИОУЫЭЮЯ')
def noun_ok(x):
    if x in LEX: return True
    return any(p.tag.POS == 'NOUN' and p.normal_form.upper().replace('Ё','Е') == x for p in M.parse(x.lower()) if M.word_is_known(x.lower()))
def splits(w):
    out = []
    for i in range(2, len(w) - 2):
        if w[i] == 'О':
            a, b = w[:i], w[i+1:]
            if len(b) < 2: continue
            a_ok = noun_ok(a) or noun_ok(a + 'А') or noun_ok(a + 'Ь') or noun_ok(a + 'О')
            b_ok = noun_ok(b)
            if a_ok and b_ok: out.append((a, b))
    return out
C = []
for w, r in first.items():
    if r['y'] < 2016 or known(w): continue
    s = splits(w)
    if s:
        a, b = max(s, key=lambda ab: (min(len(ab[0]), len(ab[1])), -abs(len(ab[0]) - len(ab[1]))))
        C.append(dict(w=w, a=a, b=b, y=r['y'], date=r['date']))
json.dump(C, open('data/compounds.json', 'w'), ensure_ascii=False)
print('склеек', len(C))
