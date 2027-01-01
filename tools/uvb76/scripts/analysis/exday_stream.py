"""Поток дней учений: откуда берутся повторы в дни учений и в обычные дни (склеенные пары, 2021–2026)."""
import sys, collections, datetime as dt
import numpy as np
sys.argv = [sys.argv[0]]
exec(open('scripts/predict/model.py').read().rsplit("\nif __name__", 1)[0])
canonize()
perday = collections.Counter(e['d'] for e in ev)
isex = lambda d: perday[d] >= 8
T = collections.Counter(); lags = collections.defaultdict(list); ex_src_days = collections.defaultdict(list)
for e in ev:
    a = prev[e['k']]
    if a is None or e['d'] < dt.date(2021, 1, 1): continue
    key = ('учения' if isex(e['d']) else 'обычный') + ' ← ' + ('учения' if isex(a['d']) else 'обычный')
    T[key] += 1; lags[key].append((e['d'] - a['d']).days / 30.44)
    if isex(e['d']): ex_src_days[e['d']].append(a['d'])
exdays = sorted(d for d in perday if isex(d) and d.year >= 2021)
share_ex_events = sum(perday[d] for d in exdays) / sum(perday[d] for d in perday if d.year >= 2021)
print('доля событий 2021–2026, пришедшихся на дни учений: %.0f%%' % (100 * share_ex_events))
for k in sorted(T):
    print('%-22s %4d  медиана лага %.1f мес.' % (k, T[k], np.median(lags[k])))
print('повторы в дни учений по дням (источник: учения/обычный, лаг):')
for d in exdays:
    S = ex_src_days.get(d, [])
    if S: print('  %s: повторов %2d из %2d событий; источник — учения %d, обычные %d; источники: %s' % (
        d, len(S), perday[d], sum(isex(x) for x in S), sum(not isex(x) for x in S),
        ', '.join(sorted({str(x) for x in S}))[:150]))
# свежие пары дней учений: потом всплывают в учениях или в обычные дни?
nxt = collections.Counter()
byn = collections.defaultdict(list)
for e in ev: byn[e['n']].append(e)
for v in byn.values():
    if isex(v[0]['d']) and v[0]['d'].year >= 2021 and len(v) > 1:
        nxt['учения' if isex(v[1]['d']) else 'обычный'] += 1
print('свежие пары учений 2021–2026, повторённые позже: в учения %d, в обычные дни %d' % (nxt['учения'], nxt['обычный']))

# --- два типа крупных дней
dp = collections.Counter()
for e in ev:
    n = e.get('raw', e['n']); dd, mm = int(n[4:6]), int(n[6:])
    for y in (e['d'].year, e['d'].year - 1):
        try: x = dt.date(y, mm, dd)
        except ValueError: continue
        if 0 <= (e['d'] - x).days <= 40: dp[e['d']] += 1; break
cal = sorted(d for d in perday if dp[d] >= 3 and d >= dt.date(2023, 7, 1))
bulk = sorted(d for d in perday if isex(d) and d not in cal and d >= dt.date(2023, 7, 1))
calset = set(cal)
def stats(days, lbl):
    E = [e for e in ev if e['d'] in set(days)]
    R = [e for e in E if prev[e['k']] is not None]
    src_cal = sum(prev[e['k']]['d'] in calset for e in R)
    print('%s: дней %d, событий %d, повторов %d (%.0f%%), источник — календарные учения %d (%.0f%%)'
          % (lbl, len(days), len(E), len(R), 100 * len(R) / max(1, len(E)), src_cal, 100 * src_cal / max(1, len(R))))
    return R
print('--- с июля 2023')
Rc = stats(cal, 'календарные учения (≥3 пар-дат)')
Rb = stats(bulk, 'прочие крупные дни (≥8 событий)')
Ro = stats(sorted(d for d in perday if d >= dt.date(2023, 7, 1) and d not in calset and not isex(d)), 'обычные дни')
base = sum(perday[d] for d in cal) / sum(perday[d] for d in perday if d >= dt.date(2021, 1, 1))
print('доля событий 2021–2026 на календарных учениях (ожидание для источника): %.0f%%' % (100 * base))
# --- прогноз повторов на календарных учениях: модель против «только прошлые учения»
M = PairModel(); res = collections.Counter()
seen_cal = []   # события прошлых календарных учений
for e in ev:
    a = prev[e['k']]
    if a is not None and e['d'] in calset:
        prob, _ = M.predict(e['d'], e['k']); o = sorted(prob, key=lambda n: -prob[n])
        r1 = o.index(e['n']) + 1 if e['n'] in prob else 10 ** 6
        # поток учений: кандидаты — пары прошлых учений, свежие учения выше
        cand = {}
        for c in seen_cal:
            if c['d'] < e['d']:
                w = 1.0 / (1 + cal.index(c['d']) if False else 1)
                age = sum(1 for d in cal if c['d'] < d < e['d'])
                cand[c['n']] = max(cand.get(c['n'], 0), 0.5 ** age)
        o2 = sorted(cand, key=lambda n: (-cand[n], n))
        r2 = o2.index(e['n']) + 1 if e['n'] in cand else 10 ** 6
        res['n'] += 1; res['m10'] += r1 <= 10; res['s10'] += r2 <= 10; res['s30'] += r2 <= 30; res['m30'] += r1 <= 30
        res['in_stream'] += e['n'] in cand
    if e['d'] in calset: seen_cal.append(e)
    M.learn(e)
print('повторы на календарных учениях: %d; в первой десятке: модель %d, поток учений %d; в тридцатке: модель %d, поток %d; источник вообще в потоке учений: %d'
      % (res['n'], res['m10'], res['s10'], res['m30'], res['s30'], res['in_stream']))

# смесь: модель + поток учений (вес w) на календарных учениях
for wmix in (0.0, 0.5, 0.7, 1.0):
    M = PairModel(); res = collections.Counter(); seen_cal = []
    for e in ev:
        a = prev[e['k']]
        if a is not None and e['d'] in calset:
            prob, _ = M.predict(e['d'], e['k']); t = sum(prob.values()) or 1
            cand = {}
            for c in seen_cal:
                age = sum(1 for d in cal if c['d'] < d < e['d']); cand[c['n']] = max(cand.get(c['n'], 0), 0.5 ** age)
            ts = sum(cand.values()) or 1
            mix = {n: (1 - wmix) * prob.get(n, 0) / t + wmix * cand.get(n, 0) / ts for n in set(prob) | set(cand)}
            o = sorted(mix, key=lambda n: (-mix[n], n)); r = o.index(e['n']) + 1 if e['n'] in mix else 10 ** 6
            res['n'] += 1; res['h1'] += r <= 1; res['h10'] += r <= 10; res['h30'] += r <= 30
        if e['d'] in calset: seen_cal.append(e)
        M.learn(e)
    print('вес потока учений %.1f: n=%d  1-я %d  десятка %d  тридцатка %d' % (wmix, res['n'], res['h1'], res['h10'], res['h30']))
