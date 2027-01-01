"""Прогностическая модель УВБ-76: следующая восьмизначная пара, слово, позывной, день учений.

Онлайн: модель идёт по событиям во времени, перед каждым событием выдаёт распределение
по кандидатам, потом учится на нём. Ничего из будущего не используется.

Использование:
  python3 scripts/predict/model.py backtest   # проверка на 2023–2026
  python3 scripts/predict/model.py forecast   # прогноз после последней записи
  … --fuzzy     искажённые при приёме копии пары считаются одной парой
                (расхождение в 1 цифру или в 2–3 цифры при общем слове; связь только с прошлым)
"""
import json, datetime as dt, collections, math, sys
import numpy as np

import os
R = json.load(open(os.environ.get('UVB_RECS', 'data/recs.json')))

# ---------- события (как в scripts/pairs.py) ----------
raw = []
for r in R:
    D = dt.date(r['y'], r['m'], r['d'])
    for i, (w, n) in enumerate(r['words']):
        if len(n) == 8 and n.isdigit():
            raw.append((n, D, w.replace('Ё', 'Е'), r['n'], r['time'] or '', i))
raw.sort(key=lambda x: (x[0], x[1]))
ev = []
for x in raw:
    if ev and ev[-1]['n'] == x[0] and (x[1] - ev[-1]['d']).days <= 2:
        ev[-1]['words'].add(x[2]); continue
    ev.append(dict(n=x[0], d=x[1], words={x[2]}, line=x[3], time=x[4], pos=x[5]))
ev.sort(key=lambda e: (e['d'], e['line']))
for k, e in enumerate(ev):
    e['k'] = k
prev = {}; _last = {}
for e in ev:
    prev[e['k']] = _last.get(e['n']); _last[e['n']] = e

def _ham(a, b):
    return sum(x != y for x, y in zip(a, b))


def canonize():
    """Склейка искажённых копий: e['n'] становится id самой ранней копии, e['raw'] хранит написание."""
    canon = {}; seen = []
    for e in ev:
        raw = e.get('raw', e['n']); cid = canon.get(raw)
        if cid is None:
            for c, r, ws in seen:
                h = _ham(r, raw)
                if h == 1 or (h <= 3 and ws & e['words']):
                    cid = c; break
            canon[raw] = cid = cid or raw
        seen.append((cid, raw, e['words']))
        e['raw'] = raw; e['n'] = cid
    last = {}
    for e in ev:
        prev[e['k']] = last.get(e['n']); last[e['n']] = e
    return sum(1 for r, c in canon.items() if r != c)


if '--fuzzy' in sys.argv:
    canonize()

OFFS = list(range(-6, 0)) + list(range(1, 41))
ECHO = range(3, 91)
MONTHS = range(1, 121)
WIN = 75
W = (0.8, 0.03, 0.17)   # pointer / echo / block start — подобрано на 2019–2022


def hist(cnt, keys, alpha):
    keys = list(keys)
    tot = sum(cnt.get(k, 0) + alpha for k in keys)
    return {k: (cnt.get(k, 0) + alpha) / tot for k in keys}


class PairModel:
    def __init__(self, w=W):
        self.w = w
        self.off = collections.Counter(); self.rk = collections.Counter()
        self.echo = collections.Counter(); self.start = collections.Counter()
        self.ptrs = []            # [src_k, last_date, hits, tick, same_word_hits]
        self.used = set(); self.tick = 0
        self.by_day = collections.defaultdict(list)
        self.by_month = collections.defaultdict(list)
        self.same_hist = []       # история «слово то же» по повторам

    def _ordered_ptrs(self, d):
        self.ptrs = [p for p in self.ptrs if (d - p[1]).days <= WIN]
        return sorted(self.ptrs, key=lambda q: (q[1], q[3]), reverse=True)

    def predict(self, d, before_k):
        """Распределение вероятностей следующей повторной пары на дату d."""
        wp, we, ws = self.w
        prob = collections.defaultdict(float)
        src = {}
        order = self._ordered_ptrs(d)
        if order:
            P_off = hist(self.off, OFFS, 0.5)
            P_rk = hist(self.rk, range(len(order)), 0.3)
            for ri, p in enumerate(order):
                for o in OFFS:
                    k = p[0] + o
                    if 0 <= k < before_k and k not in self.used and ev[k]['d'] < d - dt.timedelta(days=2):
                        v = wp * P_rk[ri] * P_off[o]
                        prob[ev[k]['n']] += v
                        src.setdefault(ev[k]['n'], ev[k])
        P_echo = hist(self.echo, ECHO, 0.5)
        for lag in ECHO:
            L = self.by_day.get(d - dt.timedelta(days=lag), [])
            for c in L:
                prob[c['n']] += we * P_echo[lag] / len(L); src.setdefault(c['n'], c)
        P_start = hist(self.start, MONTHS, 0.3)
        for mo in MONTHS:
            y, m = d.year, d.month - mo
            while m <= 0: y -= 1; m += 12
            L = self.by_month.get((y, m), [])
            for c in L:
                prob[c['n']] += ws * P_start[mo] / len(L); src.setdefault(c['n'], c)
        return prob, src

    def same_word_rate(self):
        h = self.same_hist[-5:]
        return float(np.mean(h)) if h else 0.5

    def learn(self, e):
        a = prev[e['k']]
        if a is not None:
            order = self._ordered_ptrs(e['d'])
            best = min(order, key=lambda q: abs(a['k'] - q[0]), default=None)
            lag = (e['d'] - a['d']).days
            if best and (a['k'] - best[0]) in OFFS:
                self.off[a['k'] - best[0]] += 1; self.rk[order.index(best)] += 1
            elif lag in ECHO:
                self.echo[lag] += 1
            else:
                self.start[min(120, max(1, round(lag / 30.44)))] += 1
            self.used.add(a['k']); self.tick += 1
            self.same_hist.append(bool(e['words'] & a['words']))
            near = [q for q in order if -20 <= (a['d'] - ev[q[0]]['d']).days <= 120]
            b2 = min(near, key=lambda q: abs(a['k'] - q[0]), default=None)
            if b2:
                b2[0] = a['k']; b2[1] = e['d']; b2[2] += 1; b2[3] = self.tick
            elif lag > max(ECHO):
                self.ptrs.append([a['k'], e['d'], 0, self.tick, 0])
        self.by_day[e['d']].append(e)
        self.by_month[(e['d'].year, e['d'].month)].append(e)


# ---------- календарь дней учений ----------
def nth_weekday(y, m, wd, n):
    """n-й (n>=1) или последний (n=-1) день недели wd в месяце."""
    if n > 0:
        d = dt.date(y, m, 1)
        d += dt.timedelta(days=(wd - d.weekday()) % 7)
        return d + dt.timedelta(days=7 * (n - 1))
    d = (dt.date(y + (m == 12), m % 12 + 1, 1) - dt.timedelta(days=1))
    return d - dt.timedelta(days=(d.weekday() - wd) % 7)

CALENDAR = {2: (2, 2), 6: (2, -1), 8: (3, -1), 12: (2, 2)}   # месяц: (день недели, номер)

# расписание пар-дат: время → сдвиг даты во второй половине
def last_second_slot():
    """Последний день учений в данных (≥3 пар с датой) и день недели, на который указал его второй слот
    (дата за 10–20 дней). Возвращает (день учений, сдвиг, день недели) или None."""
    byday = collections.defaultdict(list)
    for r in R:
        D = dt.date(r['y'], r['m'], r['d'])
        for w, n in r['words']:
            if len(n) != 8 or not n.isdigit(): continue
            dd, mm = int(n[4:6]), int(n[6:])
            for y in (D.year, D.year - 1):
                try: x = dt.date(y, mm, dd)
                except ValueError: continue
                if 0 <= (D - x).days <= 40: byday[D].append((D - x).days)
    days = [d for d in sorted(byday) if len(byday[d]) >= 3 and any(10 <= k <= 20 for k in byday[d])]
    if not days: return None
    d = days[-1]; k = next(k for k in byday[d] if 10 <= k <= 20)
    return d, k, (d - dt.timedelta(days=k)).weekday()


def date_slots(year, exday=None):
    """Второй слот указывает на день недели за 13–16 дней до учений: четверг (2024–2025),
    понедельник (февраль–июнь 2026), вторник (август–декабрь 2026). Берётся день недели
    по последним учениям в данных."""
    second = -13
    last = last_second_slot()
    if exday is not None and last:
        second = -next(k for k in range(12, 20) if (exday - dt.timedelta(days=k)).weekday() == last[2])
    return [('≈09:10', 'то же число прошлого месяца'), ('≈11:35', second),
            ('≈12:50', -3), ('≈13:50', -1), ('≈14:55', 0)]


def backtest(test_from=dt.date(2023, 1, 1)):
    M = PairModel(); st = collections.Counter(); logs = []
    by_year = collections.defaultdict(collections.Counter)
    day_pos = collections.Counter()
    for e in ev:
        a = prev[e['k']]
        day_pos[e['d']] += 1
        if e['d'] >= test_from:
            y = e['d'].year
            by_year[y]['events'] += 1
            if a is not None:
                prob, _ = M.predict(e['d'], e['k'])
                order = sorted(prob, key=lambda n: -prob[n])
                rk = order.index(e['n']) + 1 if e['n'] in prob else 10 ** 6
                p = prob.get(e['n'], 0) / max(1e-12, sum(prob.values()))
                logs.append(math.log2(max(p, 1e-9)))
                same_pred = M.same_word_rate() >= 0.5
                same = bool(e['words'] & a['words'])
                for key, val in (('rep', 1), ('h1', rk <= 1), ('h3', rk <= 3), ('h10', rk <= 10),
                                 ('word_ok', same_pred == same),
                                 ('full', rk <= 1 and same_pred and same)):
                    st[key] += val; by_year[y][key] += val
        M.learn(e)
    n = st['rep']
    print('Проверка на %s… : повторов %d' % (test_from, n))
    print('  пара: 1-я попытка %.1f%%, в тройке %.1f%%, в десятке %.1f%%; средн. log2 p = %.2f бит (равномерно ≈ %.1f)'
          % (100 * st['h1'] / n, 100 * st['h3'] / n, 100 * st['h10'] / n, np.mean(logs),
             -math.log2(len({e['n'] for e in ev if e['d'] < test_from}))))
    print('  слово (то же / новое): %.1f%%' % (100 * st['word_ok'] / n))
    print('  пара и слово целиком с 1-й попытки: %.1f%% повторов' % (100 * st['full'] / n))
    for y, c in sorted(by_year.items()):
        print('  %d: событий %d, повторов %d (%.0f%%), 1-я попытка %.0f%%, десятка %.0f%%, целиком %.0f%% от всех событий'
              % (y, c['events'], c['rep'], 100 * c['rep'] / c['events'], 100 * c['h1'] / c['rep'],
                 100 * c['h10'] / c['rep'], 100 * c['full'] / c['events']))
    return st


def forecast(topn=15):
    M = PairModel()
    for e in ev: M.learn(e)
    lastd = ev[-1]['d']
    d = lastd + dt.timedelta(days=1)
    prob, src = M.predict(d, len(ev))
    tot = sum(prob.values())
    order = sorted(prob, key=lambda n: -prob[n])[:topn]
    same = M.same_word_rate()
    print('Последнее событие: %s. Прогноз следующего повтора (с %s):' % (lastd, d))
    print('  доля «того же слова» в последних 5 повторах: %.0f%% → %s'
          % (100 * same, 'ждать прежнее слово' if same >= .5 else 'ждать новое слово'))
    rows = []
    for i, n in enumerate(order, 1):
        s = src[n]
        rows.append(dict(rank=i, pair=s.get('raw', n), canon=n, p=prob[n] / tot, src_date=str(s['d']), src_word=sorted(s['words'])[0]))
        print('  %2d. %s %s  p=%.3f  (источник %s %s %s)' % (i, s.get('raw', n)[:4], s.get('raw', n)[4:], prob[n] / tot, s['d'], sorted(s['words'])[0], '' if s.get('raw', n) == n else '≈ ' + n))
    try:
        a_, b_ = json.load(open('data/calib_w.json'))
        p1 = prob[order[0]] / tot; lg = math.log(p1 / (1 - p1))
        cal = 1 / (1 + math.exp(-(a_ + b_ * lg)))
        print('  пересчитанная вероятность 1-го кандидата (по ставкам последних 12 мес.): %.2f' % cal)
    except FileNotFoundError:
        cal = None
    # ожидаемая цепочка главного блока
    main = M._ordered_ptrs(d)[0]
    chain = []; k = main[0] + 1
    while len(chain) < 10 and k < len(ev):
        c = ev[k]
        if k not in M.used and c['d'] < lastd - dt.timedelta(days=2):
            chain.append(dict(pair=c.get('raw', c['n']), src_date=str(c['d']), src_word=sorted(c['words'])[0]))
        k += 1
    print('Ожидаемая цепочка главного блока (если он продолжится подряд):')
    for i, c in enumerate(chain, 1):
        print('  %2d. %s %s  (источник %s %s)' % (i, c['pair'][:4], c['pair'][4:], c['src_date'], c['src_word']))
    print('Активные блоки:')
    for p in M._ordered_ptrs(d):
        s = ev[p[0]]
        print('  указатель на %s (%s %s), последнее использование %s, повторов в блоке %d'
              % (s['d'], s['n'], sorted(s['words'])[0], p[1], p[2] + 1))
    # день учений
    nxt = []
    for y in (lastd.year, lastd.year + 1):
        for m, (wd, k) in sorted(CALENDAR.items()):
            dd = nth_weekday(y, m, wd, k)
            if dd > lastd: nxt.append(dd)
    ex = min(nxt)
    print('Следующий день учений по календарю: %s (%s)' % (ex, 'ср' if ex.weekday() == 2 else 'чт'))
    slots = []
    for t, off in date_slots(ex.year, ex):
        if isinstance(off, int):
            dd = ex + dt.timedelta(days=off)
        else:
            pm = ex.month - 1 or 12; py = ex.year - (ex.month == 1)
            dd = dt.date(py, pm, ex.day)
        slots.append((t, dd.strftime('%d%m')))
        print('  %s  НЖТИ … XXXX %s' % (t, dd.strftime('%d%m')))
    return dict(last=str(lastd), pairs=rows, top1_calibrated=cal, chain=chain, same=same, exday=str(ex), slots=slots)


if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else 'backtest'
    if cmd == 'backtest':
        if '--fuzzy' in sys.argv: print('(вариант со склейкой копий)')
        backtest(dt.date(2023, 1, 1))
    else:
        json.dump(forecast(), open(os.environ.get('UVB_FORECAST', 'data/forecast.json'), 'w'), ensure_ascii=False, indent=1)
