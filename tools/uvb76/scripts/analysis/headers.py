# Заголовок радиограммы: позывные и пятизначные группы до первого кодового слова
import json, re, collections, datetime as dt
exec(open('scripts/parse2.py').read().split('R=[]')[0])   # norm(), CALLS
R = json.load(open('data/recs.json'))
H = []
for r in R:
    toks = r['text'].split()
    if not r['words']:
        continue
    # позиция первого кодового слова
    first = None
    for i, t in enumerate(toks):
        if re.fullmatch(r"[A-Za-zА-ЯЁа-яё'?]{3,}", t) and norm(t) == r['words'][0][0]:
            first = i; break
    if first is None:
        continue
    head = toks[:first]
    calls, digits = [], []
    for t in head:
        t2 = t.strip('/-:')
        if not t2: continue
        if re.fullmatch(r'[\d?]+', t2): digits.append(t2)
        elif re.search(r'[A-Za-zА-ЯЁа-яё]', t2) and len(t2) <= 12:
            for part in t2.split('/'):
                if part: calls.append(norm(part).replace('Ь','Ь'))
    ds = ''.join(digits)
    groups = [ds[i:i+5] for i in range(0, len(ds), 5)] if ds and len(ds) % 5 == 0 else ([ds] if ds else [])
    # латинская и кириллическая записи одного позывного → одна (берём кириллические формы)
    cyr = [c for c in calls if re.search('[А-ЯЁ]', c)]
    H.append(dict(n=r['n'], date=r['date'], time=r['time'], calls=cyr or calls, groups=groups,
                  pairs=[nums for w, nums in r['words']], words=[w for w, _ in r['words']]))
json.dump(H, open('data/headers.json', 'w'), ensure_ascii=False)
c = collections.Counter(len(h['groups']) for h in H)
print(len(H), 'с группами:', sum(1 for h in H if h['groups']), 'по числу групп:', sorted(c.items()))
bad = [h for h in H if h['groups'] and any(len(g) != 5 or '?' in g for g in h['groups'])]
print('кривых', len(bad), [ (h['n'], h['groups']) for h in bad[:8]])
