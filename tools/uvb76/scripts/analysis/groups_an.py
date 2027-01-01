import json, collections, datetime as dt, math, random, numpy as np
from scipy.stats import chisquare, chi2_contingency
H = json.load(open('data/headers.json'))
def D(s): return dt.date(int(s[6:10]), int(s[3:5]), int(s[:2]))
# уникальные передачи: (группа, пары) — дубли источников склеиваем
seen = {}; G = []
for h in H:
    gs = [g for g in h['groups'] if len(g) == 5 and g.isdigit()]
    if not gs: continue
    key = (tuple(gs), tuple(h['pairs']))
    d = D(h['date'])
    if key in seen and abs((d - seen[key]).days) <= 2: continue
    seen[key] = d
    G.append(dict(h, d=d, gs=gs))
print('уникальных передач с группами', len(G), 'групп', sum(len(g['gs']) for g in G))
allg = [g for x in G for g in x['gs']]
# 1. распределение цифр по позициям
for p in range(5):
    c = collections.Counter(g[p] for g in allg); obs = [c[str(k)] for k in range(10)]
    print('позиция', p+1, 'p=%.3g' % chisquare(obs).pvalue, obs)
# 2. повторы групп
cg = collections.Counter(allg)
rep = {g: n for g, n in cg.items() if n > 1}
exp = len(allg)**2 / 2 / 1e5
print('групп, встретившихся >1 раза:', len(rep), 'ожидание при случайных ≈ %.0f' % exp, 'топ', cg.most_common(8))
# 3. группа vs пара: взаимная информация по позициям цифр
rows = []
for x in G:
    if len(x['gs']) == 1 and x['pairs'] and len(x['pairs'][0]) == 8 and x['pairs'][0].isdigit():
        rows.append((x['gs'][0], x['pairs'][0], x))
print('одногрупповых передач с 8-значной парой', len(rows))
def mi(a, b):
    t = collections.Counter(zip(a, b)); n = len(a)
    pa = collections.Counter(a); pb = collections.Counter(b)
    return sum(c/n*math.log(c*n/(pa[i]*pb[j])) for (i, j), c in t.items())
M = np.zeros((5, 8)); P = np.zeros((5, 8))
for i in range(5):
    for j in range(8):
        a = [g[i] for g, p, _ in rows]; b = [p[j] for g, p, _ in rows]
        M[i, j] = mi(a, b)
        tab = np.array([[sum(1 for x, y in zip(a, b) if x == str(u) and y == str(v)) for v in range(10)] for u in range(10)])
        P[i, j] = chi2_contingency(tab).pvalue
print('мин p (группа×пара) =', P.min(), ' число p<0.001:', (P < 0.001).sum(), 'из 40')
# арифметические связи: поразрядная сумма/разность по модулю 10 с частями пары
def digsum(s): return sum(map(int, s)) % 10
for name, f in [('сумма цифр группы ≡ сумма цифр пары', lambda g, p: digsum(g) == digsum(p)),
                ('посл. цифра группы ≡ сумма цифр пары', lambda g, p: int(g[-1]) == digsum(p)),
                ('посл. цифра группы ≡ сумма первых 4 цифр группы', lambda g, p: int(g[-1]) == digsum(g[:4])),
                ('посл. цифра группы ≡ сумма цифр 1-й четвёрки пары', lambda g, p: int(g[-1]) == digsum(p[:4])),
                ('посл. цифра группы ≡ сумма цифр 2-й четвёрки пары', lambda g, p: int(g[-1]) == digsum(p[4:])),
                ('1-я цифра группы ≡ сумма цифр пары', lambda g, p: int(g[0]) == digsum(p))]:
    k = sum(f(g, p) for g, p, _ in rows); print('%s: %d из %d (%.1f%%, случайно 10%%)' % (name, k, len(rows), 100*k/len(rows)))
# 4. дата/время внутри группы
def has(sub, g): return sub in g
tests = collections.Counter(); n = 0
for x in G:
    d = x['d']; t = (x['time'] or '').replace(':', '')
    for g in x['gs']:
        n += 1
        tests['ДДММ'] += has('%02d%02d' % (d.day, d.month), g)
        tests['ММДД'] += has('%02d%02d' % (d.month, d.day), g)
        tests['ЧЧММ'] += bool(t) and has(t[:4], g)
        tests['ГГ (год)'] += has('%02d' % (d.year % 100), g)
print('встречаемость в группах (n=%d):' % n, {k: '%d (%.2f%%)' % (v, 100*v/n) for k, v in tests.items()},
      'случайно: 4 цифры ≈0.2%%, 2 цифры ≈4%%')
json.dump([dict(g=g, p=p, d=str(x['d']), t=x['time'], c=x['calls']) for g, p, x in rows], open('data/g1.json', 'w'), ensure_ascii=False)
