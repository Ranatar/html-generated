"""На что указывают даты расписания дня учений (особенно второй слот, 13–16 дней назад):
что происходило в эфире в эти дни по сравнению с соседними днями."""
import json, datetime as dt, collections, re
import numpy as np
R = json.load(open('data/recs.json'))
L = [l.rstrip('\n').split('\t') for l in open('data/all.txt', encoding='utf-8')]
D = lambda s: dt.date(int(s[6:]), int(s[3:5]), int(s[:2]))
perday = collections.Counter(D(x[0]) for x in L)
calls = collections.defaultdict(collections.Counter)
for d, t, s in L: calls[D(d)][s.split()[0]] += 1
byday = collections.defaultdict(list)
for r in R:
    Dt = dt.date(r['y'], r['m'], r['d'])
    for w, n in r['words']:
        if len(n) != 8 or not n.isdigit(): continue
        dd, mm = int(n[4:6]), int(n[6:])
        for y in (Dt.year, Dt.year - 1):
            try: x = dt.date(y, mm, dd)
            except ValueError: continue
            k = (Dt - x).days
            if 0 <= k <= 40: byday[Dt].append((k, x, r['time']))
ex = [d for d in sorted(byday) if d >= dt.date(2023, 7, 1) and len(byday[d]) >= 3]
WD = 'пн вт ср чт пт сб вс'.split()
rows = []
print('день учений | слот | указанная дата | сообщений в тот день (соседние ±3 дня, среднее) | позывные')
for d in ex:
    for k, x, t in sorted(byday[d]):
        if k in (0,): continue
        slot = {1: '−1', 2: '−2', 3: '−3'}.get(k, '−%d' % k)
        nb = np.mean([perday.get(x + dt.timedelta(days=j), 0) for j in (-3, -2, -1, 1, 2, 3)])
        rows.append((d, k, x, perday.get(x, 0), nb, 10 <= k <= 20))
        if 10 <= k <= 20:
            print('%s | %s %s | %s %s | %d (%.1f) | %s' % (d, t, slot, x, WD[x.weekday()], perday.get(x, 0), nb, dict(calls.get(x, {}))))
for lbl, f in (('второй слот (13–16 дн.)', lambda r: r[5]), ('прочие слоты (1–3 дн., месяц)', lambda r: not r[5])):
    S = [r for r in rows if f(r)]
    print('%s: дат %d, с передачами %d (%.0f%%), в среднем сообщений %.2f против %.2f в соседние дни'
          % (lbl, len(S), sum(r[3] > 0 for r in S), 100 * sum(r[3] > 0 for r in S) / len(S), np.mean([r[3] for r in S]), np.mean([r[4] for r in S])))
# фон: доля дней с передачами в 2023-07..2026-12
days = [dt.date(2023, 7, 1) + dt.timedelta(days=i) for i in range((dt.date(2026, 12, 29) - dt.date(2023, 7, 1)).days + 1)]
print('фон: дней с передачами %.0f%%' % (100 * sum(perday.get(x, 0) > 0 for x in days) / len(days)))
# указывает ли второй слот на какой-то прошлый день учений / день другого расписания
exs = set(ex)
big = {x for x in perday if perday[x] >= 8}
print('второй слот попадает на день учений:', sum(r[2] in exs for r in rows if r[5]), '; на день с ≥8 сообщениями:', sum(r[2] in big for r in rows if r[5]))
# расстояние второго слота до ближайшего воскресенья/понедельника и т.п. — день недели по годам
print('день недели второго слота:', [(str(r[0]), WD[r[2].weekday()], r[1]) for r in rows if r[5]])
