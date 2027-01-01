"""Контроль пар-дат: совпадает ли половина пары с датой передачи со сдвигом 0–40 дней.
Пары 2021–2026 годов (события из scripts/pairs.py)."""
exec(open('scripts/pairs.py').read())
import collections
def off(h, ref):
    dd, mm = int(h[:2]), int(h[2:])
    best = None
    for y in (ref.year, ref.year - 1):
        try: d = dt.date(y, mm, dd)
        except ValueError: continue
        k = (ref - d).days
        if 0 <= k <= 40: best = k
    return best
E = [e for e in ev if e['d'] >= dt.date(2021, 1, 1)]
for name, sl in (('вторая половина', slice(4, 8)), ('первая половина', slice(0, 4))):
    c = collections.Counter(off(e['n'][sl], e['d']) for e in E)
    c.pop(None, None)
    print(name, 'пар', len(E), 'совпадений', sum(c.values()), '| 0–3:', sum(c[k] for k in range(4)),
          '| 13:', c[13], '| 14–16:', sum(c[k] for k in range(14, 17)), '| 28–31:', sum(c[k] for k in range(28, 32)),
          '| прочие:', sum(v for k, v in c.items() if not (k <= 3 or 13 <= k <= 16 or 28 <= k <= 31)))
