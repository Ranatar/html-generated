"""Сравнение моделей без склейки и со склейкой копий на общем наборе повторов (2023–2026 и декабрь)."""
exec(open('scripts/predict/fuzzy_variant.py').read().rsplit("\nif __name__", 1)[0])
def ranks():
    M = PairModel(); out = {}
    for e in ev:
        a = prev[e['k']]
        if a is not None and e['d'] >= dt.date(2023, 1, 1):
            prob, _ = M.predict(e['d'], e['k']); o = sorted(prob, key=lambda n: -prob[n])
            out[e['k']] = o.index(e['n']) + 1 if e['n'] in prob else 10 ** 6
        M.learn(e)
    return out
r0 = ranks(); canonize(); r1 = ranks()
common = [k for k in r0 if k in r1]
for name, R in (('без склейки', r0), ('со склейкой', r1)):
    for lab, S in (('2023–11.2026', [k for k in common if ev[k]['d'] <= dt.date(2026, 11, 30)]),
                   ('декабрь 2026', [k for k in common if ev[k]['d'] > dt.date(2026, 11, 30)])):
        print('%-12s %-13s n=%3d  1-я попытка %5.1f%%  десятка %5.1f%%' % (name, lab, len(S),
              100 * sum(R[k] <= 1 for k in S) / len(S), 100 * sum(R[k] <= 10 for k in S) / len(S)))
extra = [k for k in r1 if k not in r0]
print('новых повторов со склейкой: %d, из них угадано с 1-й попытки %.0f%%' % (len(extra), 100 * sum(r1[k] <= 1 for k in extra) / len(extra)))
dec = [k for k in r1 if ev[k]['d'] > dt.date(2026, 11, 30)]
for k in dec: print('  ', ev[k]['d'], ev[k]['raw'], '/'.join(sorted(ev[k]['words'])), 'ранг', r1[k], '(без склейки %s)' % r0.get(k, '—'))
