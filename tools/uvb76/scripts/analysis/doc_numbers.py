"""Цифры документа, которые раньше считались вне сохранённых скриптов.
Запуск из корня комплекта после parse2.py, analysis/headers.py, analysis/callsigns.py, analysis/compounds.py.
Каждый блок печатает строку с меткой раздела документа."""
import json, re, collections, datetime as dt, random
import numpy as np
import pymorphy3

R = json.load(open('data/recs.json'))
M = pymorphy3.MorphAnalyzer()
known = lambda w: M.word_is_known(w.lower())

# --- А. Данные и метод (как scripts/stats.py)
seen = {}; occ = []
for r in R:
    for w, nums in r['words']:
        if '?' in w or len(w) < 3: continue
        if (w, nums) in seen: continue
        seen[(w, nums)] = r; occ.append((r, w, nums))
first_word = {}
for r, w, n in occ: first_word.setdefault(w, r)
print('[данные] записей %d, вхождений слов %d, разных слов %d, уникальных передач %d'
      % (len(R), sum(len(r['words']) for r in R), len(first_word), len(occ)))

# --- Б. Дата ДДММ во втором числе (события pairs.py, сдвиг 0–7 дней)
exec(open('scripts/pairs.py').read())
ddmm = lambda d: '%02d%02d' % (d.day, d.month)
def shift(e, h):
    for k in range(0, 8):
        if h == ddmm(e['d'] - dt.timedelta(days=k)): return k
    return None
by_year = collections.Counter(); sh = collections.Counter(); first_half = 0
for e in ev:
    k = shift(e, e['n'][4:])
    if k is not None: by_year[e['d'].year] += 1; sh[k] += 1
    if shift(e, e['n'][:4]) is not None: first_half += 1
print('[ДДММ] по годам:', dict(sorted(by_year.items())), '; сдвиги:', dict(sorted(sh.items())), '; в первой половине:', first_half)

# --- В. Склейки по первому (грубому) способу scripts/stats.py
def compound(w):
    if known(w): return None
    lw = w.lower()
    for i in range(3, len(lw) - 2):
        if lw[i] in 'ое':
            a, b = lw[:i], lw[i + 1:]
            if len(b) >= 3 and (M.word_is_known(a) or M.word_is_known(a + 'а') or M.word_is_known(a + 'ь')) and M.word_is_known(b):
                return lw[i]
    return None
cc = collections.Counter(compound(w) for w, r in first_word.items() if r['y'] >= 2016)
print('[склейки-грубо] всего %d, связка О %d, Е %d' % (cc['о'] + cc['е'], cc['о'], cc['е']))

# --- Г. Крупнейшие блоки
exec(open('scripts/segments.py').read())
print('[блоки] всего %d, в блоках %d из %d; крупнейшие:' % (len(out), sum(o['n'] for o in out), len(reuse)))
for o in sorted(out, key=lambda o: -o['n'])[:8]:
    print('   %s – %s ← %s – %s  пар %d  те же слова %.0f%%  задержка %.0f мес.'
          % (o['u0'].strftime('%m.%Y'), o['u1'].strftime('%m.%Y'), o['s0'].strftime('%m.%Y'), o['s1'].strftime('%m.%Y'),
             o['n'], 100 * o['same'], o['lag'] / 30.4))
print('[пары] разных %d, разовых %d, максимум использований %d' % (len(byn), sum(len(v) == 1 for v in byn.values()), max(len(v) for v in byn.values())))

# --- Д. Свежие пары в дни учений (≥8 пар в день)
perday = collections.Counter(e['d'] for e in ev)
firstk = {v[0]['k'] for v in byn.values()}
parts = []
for y in range(2022, 2027):
    E = [e for e in ev if e['d'].year == y]
    f_ex = sum(e['k'] in firstk and perday[e['d']] >= 8 for e in E); f_all = sum(e['k'] in firstk for e in E)
    o = [e for e in E if perday[e['d']] < 8]; rep_o = sum(e['k'] not in firstk for e in o)
    parts.append('%d: свежих в учения %.0f%%, повторов в обычные дни %.0f%%' % (y, 100 * f_ex / f_all, 100 * rep_o / len(o)))
print('[свежие]', '; '.join(parts))

# --- Е. Пары с датой: свежие и повторённые (с 2021 года, сдвиг 0–7)
D21 = [e for e in ev if e['d'].year >= 2021 and shift(e, e['n'][4:]) is not None]
fresh = [e for e in D21 if e['k'] in firstk]
reused = [e for e in fresh if len(byn[e['n']]) > 1]
print('[пары-даты] всего %d, свежих %d, из свежих повторены позже %d' % (len(D21), len(fresh), len(reused)))

# --- Ж. Группы 0010/0100/0104: первое число первого слова в многословном сообщении дня учений
L = [l.rstrip('\n').split('\t') for l in open(globals().get('ALL', 'data/all.txt'), encoding='utf-8')]
def Dd(s): return dt.date(int(s[6:]), int(s[3:5]), int(s[:2]))
perday_rec = collections.Counter(Dd(x[0]) for x in L)
stat = collections.defaultdict(lambda: [0, 0, 0, 0])   # год: многосл., из них 00/010, однослов., из них
for r in R:
    d = dt.date(r['y'], r['m'], r['d'])
    if perday[d] < 8 or r['y'] < 2021: continue
    W = [(w, n) for w, n in r['words'] if len(n) == 8 and n.isdigit()]
    if not W: continue
    hit = W[0][1].startswith('00') or W[0][1].startswith('010')
    s = stat[r['y']]
    if len(W) > 1: s[0] += 1; s[1] += hit
    else: s[2] += 1; s[3] += hit
print('[0010]', '; '.join('%d: многословных %d/%d, однословных %d/%d' % (y, s[1], s[0], s[3], s[2]) for y, s in sorted(stat.items())))

# --- З. Пятизначные группы: совпадения между разными передачами
H = json.load(open('data/headers.json'))
uniq = {}
for h in H:
    d = Dd(h['date'])
    for g in h['groups']:
        if not re.fullmatch(r'\d{5}', g): continue
        key = (g, tuple(h['pairs']), tuple(h['words']))
        if key in uniq and (d - uniq[key]).days <= 3: continue
        uniq[key] = d
G = collections.defaultdict(list)
for (g, p, w), d in uniq.items(): G[g].append(d)
coinc = 0
for g, ds in G.items():
    ds.sort()
    for i in range(len(ds)):
        for j in range(i + 1, len(ds)):
            if (ds[j] - ds[i]).days > 3: coinc += 1
n = len(uniq); exp = n * (n - 1) / 2 / 1e5
y24 = sum(1 for g, ds in G.items() for i in range(len(ds)) for j in range(i + 1, len(ds))
          if (ds[j] - ds[i]).days > 3 and ds[j].year == 2024 and ds[j].month > 6)
print('[группы] передач с группой %d, совпадений между разными передачами %d, ожидание %.0f ± %.0f, из них во 2-м полугодии 2024: %d'
      % (n, coinc, exp, exp ** .5, y24))

# --- И. Связки позывных
C = json.load(open('data/callmsgs.json'))
co = collections.Counter()
for m in C:
    cs = set(m['calls'])
    for a in cs:
        for b in cs:
            if a < b: co[(a, b)] += 1
def together(a, b): return co[tuple(sorted((a, b)))]
print('[позывные] ЦЖАП+: ' + ', '.join('%s %d' % (b, together('ЦЖАП', b)) for b in ('ЗМО9', 'ТОД3', 'У352', 'ДХГЕ', 'И8М7')),
      '; ЕФУГ+ОДВР %d, ЕФУГ+УЛВН %d; ЦИЗО+КАУ1 %d, +87ОИ %d; ЛНР4+5Р94 %d' % (
          together('ЕФУГ', 'ОДВР'), together('ЕФУГ', 'УЛВН'), together('ЦИЗО', 'КАУ1'), together('ЦИЗО', '87ОИ'), together('ЛНР4', '5Р94')))
raw_calls = set()
for h in H:
    for c in h['calls']: raw_calls.add(c)
print('[позывные] написаний %d' % len(raw_calls))

# --- К. Склейки: общие корни двух эпох, частые корни, стык (compounds.json из analysis/compounds.py)
CJ = json.load(open('data/compounds.json'))
rng = random.Random(1)
e1 = [c for c in CJ if c['y'] <= 2020]; e2 = [c for c in CJ if c['y'] >= 2021]
AL = lambda x: 'А' <= x[0] <= 'Л'
def perm(a, b, k=3000):
    allx = a + b; obs = len(set(a) & set(b)); sims = []
    for _ in range(k):
        rng.shuffle(allx); sims.append(len(set(allx[:len(a)]) & set(allx[len(a):])))
    return obs, np.percentile(sims, 2.5), np.percentile(sims, 97.5)
# в 2016–2020 первые части ограничены А–Л, поэтому сравниваем корни на А–Л (обе позиции) и вторые части отдельно
o1, l1, h1 = perm([r for c in e1 for r in (c['a'], c['b']) if AL(r)], [r for c in e2 for r in (c['a'], c['b']) if AL(r)])
o2, l2, h2 = perm([c['b'] for c in e1], [c['b'] for c in e2])
print('[склейки] общих корней на А–Л у 2016–2020 и 2021–2026: %d (при одном списке 95%%: %.0f–%.0f); общих вторых частей: %d (%.0f–%.0f)'
      % (o1, l1, h1, o2, l2, h2))
U = collections.Counter([c['a'] for c in CJ] + [c['b'] for c in CJ])
f = collections.Counter(U.values()); chao = len(U) + f[1] ** 2 / (2 * f[2])
ge4 = sum(v >= 4 for v in U.values())
uni = []
N = int(round(chao)); tot = sum(U.values())
for _ in range(500):
    x = collections.Counter(rng.randrange(N) for _ in range(tot)); uni.append(sum(v >= 4 for v in x.values()))
VOW = set('АЕЁИОУЫЭЮЯ')
pool = json.load(open('data/mono_pool.json')) if __import__('os').path.exists('data/mono_pool.json') else []
end_v = sum(w[-1] in VOW for w in pool) / max(1, len(pool)); start_v = sum(w[0] in VOW for w in pool) / max(1, len(pool))
print('[склейки] корней с ≥4 употреблениями %d (равномерно из %d ≈ %.0f); '
      'A на гласную %d (ожид. %.0f), B с гласной %d (ожид. %.0f)'
      % (ge4, N, np.mean(uni), sum(c['a'][-1] in VOW for c in CJ), end_v * len(CJ),
         sum(c['b'][0] in VOW for c in CJ), start_v * len(CJ)))
print('[склейки] А–Л в 2016–2020: первых частей %.0f%%, вторых %.0f%%' % (
    100 * np.mean([c['a'][0] <= 'Л' and c['a'][0] >= 'А' for c in e1 if c['y'] >= 2016]),
    100 * np.mean([c['b'][0] <= 'Л' and c['b'][0] >= 'А' for c in e1 if c['y'] >= 2016])))
