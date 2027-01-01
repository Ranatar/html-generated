#!/usr/bin/env python3
"""
make_tex_figs.py — графики анализа УВБ-76 как .tex-фрагменты (pgfplots/TikZ)
в стиле matplotlib: рамка, деления наружу снизу и слева, светлая сетка,
палитра tab10, легенда в светлой рамке.

Каждый фрагмент самодостаточен: данные вписаны прямо в код, цвета и стиль
объявлены внутри (\\providecolor, \\pgfplotsset). Нужен pgfplots (compat 1.18);
вставка — \\input{figures/fig-1.tex} внутри figure (docs2tex.py делает это сам).

Запуск из папки проекта (рядом data/ и scripts/):
  python3 scripts/make_tex_figs.py figures
Создаёт:
  fig-1.tex                временная шкала режимов отбора слов
  fig-2.tex                доля слов на А–Л по полугодиям
  fig-3.tex                блоки повторов пар чисел (отрезки)
  fig-4.tex                прогностическая модель: угадано повторов за k попыток
  extra/pairs-scatter.tex  все повторы пар точками (рисунок из pairs.py)
"""
import collections, datetime as dt, math, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
OUT = sys.argv[1] if len(sys.argv) > 1 else 'tex/figures'
os.makedirs(os.path.join(OUT, 'extra'), exist_ok=True)

# данные: те же вычисления, что в анализе
exec(open('scripts/stats.py').read().split('rows=collections')[0])   # occ, first_word, compound(), known()
exec(open('scripts/segments.py').read())                               # ev, byn, reuse, out (блоки)

# ------------------------------------------------------------ общий стиль (matplotlib)
STYLE = r"""\providecolor{mplblue}{HTML}{1F77B4}
\providecolor{mplorange}{HTML}{FF7F0E}
\providecolor{mplgreen}{HTML}{2CA02C}
\providecolor{mplred}{HTML}{D62728}
\providecolor{mplgray}{HTML}{7F7F7F}
\pgfplotsset{mpl/.style={
  scale only axis, width=\linewidth-2cm,
  tick label style={font=\sffamily\scriptsize},
  label style={font=\sffamily\footnotesize},
  title style={font=\sffamily\small},
  grid=major, major grid style={black!12},
  axis line style={black!70}, tick style={black!70, line width=0.5pt},
  tick align=outside, major tick length=2.5pt, xtick pos=bottom, ytick pos=left,
  /pgf/number format/use comma, /pgf/number format/1000 sep=,
  /pgf/number format/assume math mode=true,
  legend style={font=\sffamily\scriptsize, draw=black!25, fill=white, fill opacity=0.9,
                text opacity=1, rounded corners=1.5pt, inner sep=2pt, row sep=-1pt},
  legend cell align=left,
}}
"""


def fy(d):
    if isinstance(d, str):
        d = dt.date.fromisoformat(d)
    return round(d.year + (d.timetuple().tm_yday - 1) / 365.25, 3)


def save(name, body):
    with open(os.path.join(OUT, name), 'w', encoding='utf-8') as f:
        f.write('% создано make_tex_figs.py\n' + STYLE + body)


rnd = lambda v: int(v + 0.5)            # округление как в документе (92,5 → 93)

# ------------------------------------------------------------ fig-1: режимы
lanes = ['Обход перечня по 2-й букве', 'Длина не больше 10 букв', 'Первая буква А–Л',
         'Склейки «корень + О + корень»', 'Дата ДДММ во втором числе', 'Свежие пары — в дни учений']
spans = [(0, '2010-09-07', '2015-12-31'), (0, '2019-02-01', '2019-07-31'), (1, '2010-09-07', '2015-12-31'),
         (2, '2016-03-15', '2020-12-31'), (3, '2016-03-01', '2026-12-01'), (4, '2021-01-20', '2026-12-01'),
         (5, '2022-01-01', '2026-12-01')]
cuts = ['2016-03-01', '2021-01-01']
b = r"""\begin{tikzpicture}
\begin{axis}[mpl, width=\linewidth-5.6cm, height=4.6cm,
  xmin=2009.5, xmax=2027.5, ymin=-1.0, ymax=5.6, y dir=reverse,
  xtick={2010,2012,...,2026}, ytick={0,...,5}, ymajorgrids=false,
  yticklabels={%s}, yticklabel style={font=\sffamily\footnotesize},
  title={Отбор слов менялся резко: в марте 2016 и в январе 2021},
  legend pos=south west, legend style={at={(0.02,0.03)}}]
""" % ','.join('{%s}' % l for l in lanes)
b += '\\addlegendimage{area legend, fill=mplblue, fill opacity=0.75, draw=mplblue}\\addlegendentry{признак действует}\n'
b += '\\addlegendimage{mplred, dashed, line width=0.8pt}\\addlegendentry{смена режима}\n'
for lane, a, e in spans:
    b += ('\\draw[fill=mplblue, fill opacity=0.75, draw=mplblue] (axis cs:%s,%.2f) rectangle (axis cs:%s,%.2f);\n'
          % (fy(a), lane - 0.3, max(fy(e), fy(a) + 0.25), lane + 0.3))
for c in cuts:
    b += '\\draw[mplred, dashed, line width=0.8pt] (axis cs:%s,-1.0) -- (axis cs:%s,5.6);\n' % (fy(c), fy(c))
b += ('\\node[font=\\sffamily\\scriptsize, anchor=center] at (axis cs:%s,-0.62) {возврат 2019};\n' % fy('2019-05-01'))
b += '\\end{axis}\n\\end{tikzpicture}\n'
save('fig-1.tex', b)

# ------------------------------------------------------------ fig-2: доля А–Л
AL = set('АБВГДЕЁЖЗИЙКЛ')
by = collections.defaultdict(list)
for r, w, n in occ:
    by[(r['y'], (r['m'] - 1) // 6)].append(w)
pts = []
for k in sorted(by):
    ws = by[k]
    if k[0] < 2010 or len(ws) < 20:
        continue
    pts.append((k[0] + (0.25 if k[1] == 0 else 0.75), round(100 * sum(w[0] in AL for w in ws) / len(ws)), len(ws)))
inreg = lambda x: 2016 < x < 2021
base = rnd(sum(p[1] for p in pts if not inreg(p[0])) / sum(1 for p in pts if not inreg(p[0])))
regavg = rnd(sum(p[1] for p in pts if inreg(p[0])) / sum(1 for p in pts if inreg(p[0])))
dip = [p for p in pts if p[0] == 2019.25][0]
b = r"""\begin{tikzpicture}
\begin{axis}[mpl, height=5.4cm, xmin=2009.5, xmax=2027.5, ymin=0, ymax=105,
  xtick={2010,...,2027}, ytick={0,20,...,100},
  yticklabel={\pgfmathprintnumber{\tick}\,\%%}, ylabel={доля слов на А–Л},
  title={Доля слов на А–Л по полугодиям: %d\,\%% в 2016–2020, %d\,\%% в остальные годы},
  legend pos=south east]
""" % (regavg, base)
b += '\\addplot[draw=none, fill=mplorange, fill opacity=0.15, area legend] coordinates {(2016,0) (2016,105) (2021,105) (2021,0)} \\closedcycle;\n'
b += '\\addlegendentry{режим А–Л (03.2016 – 12.2020)}\n'
b += '\\addplot[mplgray, dashed, line width=0.8pt, domain=2009.5:2027.5, samples=2] {%d};\n' % base
b += '\\addlegendentry{среднее вне режима, %d\\,\\%%}\n' % base
b += ('\\addplot[mplblue, line width=1.1pt, mark=*, mark size=1.6pt] coordinates {%s};\n'
      % ' '.join('(%s,%d)' % (x, y) for x, y, _ in pts))
b += '\\addlegendentry{доля по полугодию}\n'
b += ('\\node[font=\\sffamily\\scriptsize, anchor=north, align=center, fill=white, fill opacity=0.85, text opacity=1, inner sep=1.5pt] '
      'at (axis cs:%s,%d) {%d\\,\\%% в I полугодии 2019:\\\\[-1pt]возврат старого перечня};\n' % (dip[0], base - 6, dip[1]))
b += '\\draw[black!60, line width=0.4pt, -stealth] (axis cs:%s,%d) -- (axis cs:%s,%d);\n' % (dip[0], base - 6, dip[0], dip[1] - 3)
b += '\\end{axis}\n\\end{tikzpicture}\n'
save('fig-2.tex', b)

# ------------------------------------------------------------ fig-3: блоки повторов
# Каждый блок — ломаная через его настоящие точки (как на pairs_scatter.png),
# повторы вне блоков — серые точки. Блоки: segs из segments.py (5+ повторов подряд).
blocks = [sg for sg in segs if len(sg) >= 5]
inblocks = sum(len(sg) for sg in blocks)
pairs_in = {(e['k'], a['k']) for sg in blocks for e, a in sg}
loose = [(fy(e['d']), fy(a['d'])) for e, a in reuse if (e['k'], a['k']) not in pairs_in]
b = r"""\begin{tikzpicture}
\begin{axis}[mpl, height=0.6\linewidth, xmin=2009.2, xmax=2027.2, ymin=2009.2, ymax=2027.2,
  xtick={2010,...,2027}, ytick={2010,...,2027},
  xlabel={когда проиграны}, ylabel={когда эти пары звучали раньше},
  title={%d блоков вмещают %d из %d повторов пар (%d\,\%%)},
  legend pos=north west]
""" % (len(blocks), inblocks, len(reuse), rnd(100 * inblocks / len(reuse)))
b += '\\addlegendimage{mplblue, line width=1.2pt, mark=*, mark size=0.9pt}\\addlegendentry{блок: повтор с теми же словами}\n'
b += '\\addlegendimage{mplred, line width=1.2pt, mark=*, mark size=0.9pt}\\addlegendentry{блок: те же числа, новые слова}\n'
b += '\\addlegendimage{only marks, mark=*, mark size=0.9pt, mplgray!60}\\addlegendentry{повтор вне блоков (%d)}\n' % len(loose)
b += '\\addlegendimage{black!45, line width=0.4pt}\\addlegendentry{без задержки}\n'
b += '\\draw[black!45, line width=0.4pt] (axis cs:2010,2010) -- (axis cs:2027,2027);\n'
b += ('\\addplot[only marks, mark=*, mark size=0.9pt, mplgray!60, forget plot] coordinates {%s};\n'
      % ' '.join('(%s,%s)' % p for p in loose))
for sg in blocks:
    same = sum(bool(a['words'] & e['words']) for e, a in sg) / len(sg)
    col = 'mplblue' if same >= 0.5 else 'mplred'
    b += ('%% %s – %s ← %s – %s: %d пар, те же слова в %d%%\n'
          % (sg[0][0]['d'], sg[-1][0]['d'], min(a['d'] for e, a in sg), max(a['d'] for e, a in sg), len(sg), rnd(100 * same)))
    b += ('\\addplot[%s, line width=1.1pt, mark=*, mark size=0.9pt, opacity=0.85, forget plot] coordinates {%s};\n'
          % (col, ' '.join('(%s,%s)' % (fy(e['d']), fy(a['d'])) for e, a in sg)))
b += '\\end{axis}\n\\end{tikzpicture}\n'
save('fig-3.tex', b)

# ------------------------------------------------------------ extra: все повторы точками (pairs.py)
# Повторяет out/pairs_scatter.png: все точки одним слоем в порядке данных (цвета перемешиваются).
sp = []
for v in byn.values():
    for a, e in zip(v, v[1:]):
        sp.append((fy(e['d']), fy(a['d']), 's' if a['words'] & e['words'] else 'd'))
nsame = sum(1 for p in sp if p[2] == 's')
b = r"""\begin{tikzpicture}
\begin{axis}[mpl, height=0.6\linewidth, xmin=2009.2, xmax=2027.2, ymin=2009.2, ymax=2027.2,
  xtick={2010,...,2027}, ytick={2010,...,2027},
  xlabel={когда передано}, ylabel={предыдущее использование той же пары чисел},
  title={Повторы пар чисел (синие — то же слово, красные — другое слово)},
  scatter/classes={s={mark=*, mplblue, fill opacity=0.7, draw opacity=0},
                   d={mark=*, mplred, fill opacity=0.7, draw opacity=0}}]
\draw[black!45, line width=0.4pt] (axis cs:2010,2010) -- (axis cs:2027,2027);
\addplot[scatter, only marks, scatter src=explicit symbolic, mark size=1.15pt]
  table[meta=c] {
x y c
"""
b += '\n'.join('%s %s %s' % p for p in sp)
b += '\n};\n\\end{axis}\n\\end{tikzpicture}\n'
save(os.path.join('extra', 'pairs-scatter.tex'), b)

# ------------------------------------------------------------ fig-4: прогностическая модель
# Данные — data/curve.json из scripts/predict/curve.py (доля повторов, угаданных за k попыток).
import json, subprocess
if not os.path.exists('data/curve.json'):
    subprocess.run([sys.executable, 'scripts/predict/curve.py'], check=True)
cv = json.load(open('data/curve.json'))
shades = {'2023': 'mplblue!30', '2024': 'mplblue!55', '2025': 'mplblue!80', '2026': 'mplblue'}
b = r"""\begin{tikzpicture}
\begin{axis}[mpl, height=0.45\linewidth, xmin=0.3, xmax=20.7, ymin=0, ymax=100,
  xtick={1,2,3,5,10,15,20}, ytick={0,25,50,75,100}, yticklabel={\pgfmathprintnumber{\tick}\,\%},
  xlabel={число попыток $k$}, ylabel={угадано повторов, \%},
  title={Доля повторов пары, угаданных за $k$ попыток (проверка 2023--2026)},
  legend pos=south east]
"""
for y in sorted({r['year'] for r in cv['curve']}):
    R = [r for r in cv['curve'] if r['year'] == y]
    first = R[0]['share']
    b += ('\\addplot[%s, line width=%s, mark=*, mark size=%s] coordinates {%s};\n'
          % (shades[y], '1.6pt' if y == '2026' else '1.1pt', '1.6pt' if y == '2026' else '1.2pt',
             ' '.join('(%d,%s)' % (r['k'], r['share']) for r in R)))
    b += '\\addlegendentry{%s: n=%d, с 1-й попытки %s\\,\\%%}\n' % (y, cv['n'][y], ('%.1f' % first).replace('.', '{,}'))
b += ('\\addplot[mplgray, dashed, line width=0.8pt, domain=1:20, samples=2] {x/24};\n'
      '\\addlegendentry{случайный выбор из \\textasciitilde 2400 пар}\n')
b += '\\end{axis}\n\\end{tikzpicture}\n'
save('fig-4.tex', b)

print('готово: fig-1.tex, fig-2.tex, fig-3.tex, fig-4.tex, extra/pairs-scatter.tex (точек %d: то же слово %d, другое %d)'
      % (len(sp), nsame, len(sp) - nsame))
