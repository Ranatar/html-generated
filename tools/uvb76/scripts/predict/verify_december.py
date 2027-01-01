"""Сверка прогноза от 01.12.2026 с декабрьскими записями.
A) зафиксированный прогноз: состояние модели на 30.11.2026, одна ставка на весь декабрь;
B) онлайн: модель перед каждым событием, как в backtest."""
import sys, json
exec(open('scripts/predict/model.py').read().split("if __name__")[0])
CUT = dt.date(2026, 11, 30)
first_dec = next(e['k'] for e in ev if e['d'] > CUT)
M = PairModel()
for e in ev[:first_dec]: M.learn(e)
prob0, src0 = M.predict(CUT + dt.timedelta(days=1), first_dec)
tot0 = sum(prob0.values()); order0 = sorted(prob0, key=lambda n: -prob0[n])
print('Зафиксированный прогноз (топ-5):', ', '.join('%s %s %.2f' % (n[:4], n[4:], prob0[n] / tot0) for n in order0[:5]))
print('доля «того же слова» в последних 5 повторах: %.0f%%' % (100 * M.same_word_rate()))
# цепочка главного блока
main = M._ordered_ptrs(CUT + dt.timedelta(days=1))[0]
chain = []; k = main[0] + 1
while len(chain) < 8:
    if k not in M.used and ev[k]['d'] < CUT - dt.timedelta(days=2): chain.append(ev[k]['n'])
    k += 1
print('Цепочка:', ', '.join(c[:4] + ' ' + c[4:] for c in chain))
rows = []
for e in ev[first_dec:]:
    a = prev[e['k']]
    r = dict(d=str(e['d']), time=e['time'], pair=e['n'], word='/'.join(sorted(e['words'])))
    if a is not None:
        prob, _ = M.predict(e['d'], e['k']); order = sorted(prob, key=lambda n: -prob[n])
        r.update(src=str(a['d']), src_word='/'.join(sorted(a['words'])), same_word=bool(e['words'] & a['words']),
                 rank_fixed=order0.index(e['n']) + 1 if e['n'] in prob0 else None,
                 rank_online=order.index(e['n']) + 1 if e['n'] in prob else None,
                 p_online=round(prob.get(e['n'], 0) / sum(prob.values()), 3),
                 in_chain=e['n'] in chain, pred_same=M.same_word_rate() >= .5)
    rows.append(r)
    M.learn(e)
for r in rows:
    if 'src' in r:
        print('%s %s %s %-24s ПОВТОР от %s %s | ранг: зафикс. %s, онлайн %s (p=%.2f) | слово %s (ждали %s)'
              % (r['d'], r['time'], r['pair'], r['word'], r['src'], r['src_word'], r['rank_fixed'], r['rank_online'],
                 r['p_online'], 'то же' if r['same_word'] else 'новое', 'то же' if r['pred_same'] else 'новое'))
n = len(rows); rep = [r for r in rows if 'src' in r]
print('Декабрь: событий %d, повторов %d, свежих %d' % (n, len(rep), n - len(rep)))
for day in sorted({r['d'] for r in rows}):
    R = [r for r in rows if r['d'] == day]
    print('  %s: событий %d, повторов %d' % (day, len(R), sum('src' in r for r in R)))
json.dump(dict(fixed_top=[[n, prob0[n] / tot0] for n in order0[:10]], chain=chain, rows=rows),
          open('data/verify_december.json', 'w'), ensure_ascii=False, indent=1)
