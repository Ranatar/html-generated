"""Пятизначные группы второго полугодия 2024: сколько взято из групп первого полугодия.
Передача = (группа, пара, слово); дубли одной передачи в пределах 3 дней сливаются."""
import json, datetime as dt, collections
H = json.load(open('data/headers.json'))
D = lambda s: dt.date(int(s[6:10]), int(s[3:5]), int(s[:2]))
seen = {}   # уникальные передачи
for h in H:
    d = D(h['date'])
    for g in h['groups']:
        key = (g, tuple(h['pairs']), tuple(h['words']))
        if key in seen and (d - seen[key]).days <= 3: continue
        seen[key] = d
by = collections.defaultdict(list)
for (g, p, w), d in seen.items(): by[(d.year, 1 + (d.month > 6))].append((g, d))
for y in range(2021, 2027):
    for half in (1, 2):
        cur = by[(y, half)]
        prevh = (y, 1) if half == 2 else (y - 1, 2)
        prevg = {g for g, d in by[prevh]}
        hit = sum(1 for g, d in cur if g in prevg)
        print('%d H%d: групп %d, из предыдущего полугодия %d (%.0f%%)' % (y, half, len(cur), hit, 100 * hit / max(1, len(cur))))
