"""Вариант модели: искажённые при приёме копии пары считаются одной парой.
Связь с более ранней парой: расхождение в 1 цифру, либо в 2–3 цифры при общем слове.
Связывание только с прошлым, так что проверка остаётся честной."""
import sys
CUT = sys.argv[1] if len(sys.argv) > 1 else None
exec(open('scripts/predict/model.py').read().split("if __name__")[0])
import io, contextlib
def ham(a, b): return sum(x != y for x, y in zip(a, b))
def canonize():
    canon = {}; seen = []   # (canonical id, raw pair, words)
    for e in ev:
        raw = e['n']; cid = None
        if raw in canon: cid = canon[raw]
        else:
            for c, r, ws in seen:
                h = ham(r, raw)
                if h == 1 or (h <= 3 and ws & e['words']): cid = c; break
            if cid is None: cid = raw
            canon[raw] = cid
        seen.append((cid, raw, e['words']))
        e['raw'] = raw; e['n'] = cid
    last = {}
    for e in ev: prev[e['k']] = last.get(e['n']); last[e['n']] = e
    return sum(1 for r, c in canon.items() if r != c)
if __name__ == '__main__':
    with contextlib.redirect_stdout(io.StringIO()): pass
    print('--- без склейки'); backtest(dt.date(2023, 1, 1))
    n = canonize(); print('--- со склейкой копий (склеено %d написаний)' % n); backtest(dt.date(2023, 1, 1))
