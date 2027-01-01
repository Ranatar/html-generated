#!/usr/bin/env python3
"""
docs2tex.py — Markdown-экспорт документа Claude Docs → .tex для XeLaTeX.

Что понимает:
  # заголовок документа, ## / ### / #### разделы
  строку-подпись «Dec 1, 2026 · @Имя» сразу под заголовком (→ дата и автор)
  абзацы, **жирный**, *курсив* / _курсив_, `код`, [ссылки](url), ![картинки](путь)
  маркированные, нумерованные и вложенные списки, задачи «- [ ]» / «- [x]»
  pipe-таблицы (ширина колонок подбирается по содержимому, длинные таблицы
  переносятся на следующую страницу с повтором шапки)
  > цитаты, ``` блоки кода ```, --- линии
  заглушки графиков из экспорта: «&#91;embedded content: подпись\\]» —
  на их место вставляются картинки из папки --figures по порядку
  (fig-1.png, fig-2.png, … — сортировка естественная).

Запуск:
  python3 docs2tex.py документ.md -o документ.tex --figures figures --compile

Без --compile получается только .tex; собрать вручную:
  xelatex документ.tex && xelatex документ.tex
"""
import argparse
import html
import os
import re
import shutil
import subprocess
import sys

# ---------------------------------------------------------------- экранирование

TEX_SPECIAL = {
    '\\': r'\textbackslash{}', '{': r'\{', '}': r'\}', '#': r'\#', '$': r'\$',
    '%': r'\%', '&': r'\&', '_': r'\_', '~': r'\textasciitilde{}', '^': r'\textasciicircum{}',
}
# символы, которых может не оказаться в текстовом шрифте, — через математику
UNICODE_MAP = {
    '→': r'\ensuremath{\rightarrow}', '←': r'\ensuremath{\leftarrow}',
    '↑': r'\ensuremath{\uparrow}', '↓': r'\ensuremath{\downarrow}',
    '≈': r'\ensuremath{\approx}', '≤': r'\ensuremath{\leqslant}', '≥': r'\ensuremath{\geqslant}',
    '×': r'\ensuremath{\times}', '−': r'\ensuremath{-}', '±': r'\ensuremath{\pm}',
    '\u2011': '-',            # неразрывный дефис: в части шрифтов нет глифа
    '\u00a0': '~',            # неразрывный пробел
    '☐': r'\ensuremath{\square}', '☑': r'\ensuremath{\boxtimes}', '✓': r'\ensuremath{\checkmark}',
}
MD_ESCAPABLE = set('\\`*_{}[]()#+-.!|~<>"\'')


def esc(text):
    """Экранирует обычный текст для LaTeX (без markdown-разметки)."""
    out = []
    for ch in text:
        if ch in TEX_SPECIAL:
            out.append(TEX_SPECIAL[ch])
        elif ch in UNICODE_MAP:
            out.append(UNICODE_MAP[ch])
        else:
            out.append(ch)
    return ''.join(out)


def esc_url(url):
    return url.replace('\\', '/').replace('%', r'\%').replace('#', r'\#')


# ---------------------------------------------------------------- строчная разметка

INLINE_RE = re.compile(
    r'(?P<code>`+)(?P<codetext>.+?)(?P=code)'
    r'|!\[(?P<imgalt>[^\]]*)\]\((?P<imgsrc>[^)\s]+)(?:\s+"[^"]*")?\)'
    r'|\[(?P<ltext>[^\]]+)\]\((?P<lurl>[^)\s]+)(?:\s+"[^"]*")?\)'
    r'|(?P<bold>\*\*|__)(?P<boldtext>.+?)(?P=bold)'
    r'|(?<![\w*])(?P<em>[*_])(?P<emtext>[^*_\s](?:.*?[^*_\s])?)(?P=em)(?![\w*])'
    r'|<(?P<autourl>https?://[^>\s]+)>'
)


def inline(text, ctx):
    """Markdown-строка → LaTeX. ctx нужен для картинок."""
    # 1) снимаем markdown-экранирование «\x», запоминая буквальные символы
    lit = []
    def keep(m):
        lit.append(m.group(1))
        return '\x00%d\x00' % (len(lit) - 1)
    text = re.sub(r'\\(.)', lambda m: keep(m) if m.group(1) in MD_ESCAPABLE else m.group(0), text)
    text = html.unescape(text)

    def restore(s, escape=True):
        return re.sub('\x00(\\d+)\x00',
                      lambda m: esc(lit[int(m.group(1))]) if escape else lit[int(m.group(1))], s)

    out, pos = [], 0
    for m in INLINE_RE.finditer(text):
        out.append(restore(esc(text[pos:m.start()])))
        if m.group('code'):
            out.append(r'\texttt{%s}' % restore(esc(m.group('codetext'))))
        elif m.group('imgsrc') is not None:
            out.append(ctx.image(restore(m.group('imgsrc'), False), restore(m.group('imgalt'), False), inline_img=True))
        elif m.group('lurl') is not None:
            out.append(r'\href{%s}{%s}' % (esc_url(restore(m.group('lurl'), False)), inline(restore(m.group('ltext'), False), ctx)))
        elif m.group('bold'):
            out.append(r'\textbf{%s}' % inline(restore(m.group('boldtext'), False), ctx))
        elif m.group('em'):
            out.append(r'\emph{%s}' % inline(restore(m.group('emtext'), False), ctx))
        elif m.group('autourl'):
            out.append(r'\url{%s}' % m.group('autourl'))
        pos = m.end()
    out.append(restore(esc(text[pos:])))
    return ''.join(out)


# ---------------------------------------------------------------- картинки

def natural_key(s):
    return [int(t) if t.isdigit() else t.lower() for t in re.split(r'(\d+)', s)]


class Context:
    def __init__(self, figdir, outdir, width, raster=False, mddir='.'):
        self.mddir = mddir          # пути картинок в .md считаются от папки .md
        self.figs = []
        if figdir and os.path.isdir(figdir):
            # один номер — один график; при нескольких форматах берём лучший
            prio = ['.png', '.jpg', '.jpeg', '.pdf', '.tex'] if raster else ['.tex', '.pdf', '.png', '.jpg', '.jpeg']
            best = {}
            for f in os.listdir(figdir):
                stem, ext = os.path.splitext(f)
                ext = ext.lower()
                if ext in prio and (stem not in best or prio.index(ext) < prio.index(best[stem][1])):
                    best[stem] = (f, ext)
            self.figs = [os.path.join(figdir, best[k][0]) for k in sorted(best, key=natural_key)]
        self.next_fig = 0
        self.outdir = outdir
        self.width = width
        self.missing = 0
        self.uses_pgf = False

    def rel(self, path):
        p = os.path.relpath(os.path.abspath(path), self.outdir).replace('\\', '/')
        return p

    def image(self, src, alt, inline_img=False, resolved=False):
        path = src if resolved or os.path.isabs(src) else os.path.join(self.mddir, src)
        if path.lower().endswith('.tex'):
            # график, нарисованный средствами TeX (pgfplots/TikZ)
            self.uses_pgf = True
            cap = r'\caption*{\small %s}' % inline(alt, self) if alt else ''
            return '\\begin{figure}[htbp]\n\\centering\n\\input{%s}\n%s\n\\end{figure}' % (self.rel(path), cap)
        g = r'\includegraphics[width=%s\linewidth,height=0.8\textheight,keepaspectratio]{%s}' % (self.width, self.rel(path))
        if inline_img:
            return g
        cap = r'\caption*{\small %s}' % inline(alt, self) if alt else ''
        return '\\begin{figure}[htbp]\n\\centering\n%s\n%s\n\\end{figure}' % (g, cap)

    def placeholder(self, caption):
        if self.next_fig < len(self.figs):
            f = self.figs[self.next_fig]
            self.next_fig += 1
            return self.image(f, caption, resolved=True)
        self.missing += 1
        return ('\\begin{figure}[htbp]\n\\centering\n\\fbox{\\parbox{0.9\\linewidth}{\\centering\\vspace{2em}'
                '\\small График не найден в папке картинок\\vspace{2em}}}\n'
                '\\caption*{\\small %s}\n\\end{figure}' % inline(caption, self))


# ---------------------------------------------------------------- блоки

MONTHS_EN = {m: i for i, m in enumerate(
    ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'], 1)}
MONTHS_RU = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля',
             'августа', 'сентября', 'октября', 'ноября', 'декабря']


def ru_date(s):
    s = s.strip()
    m = re.match(r'([A-Za-z]{3})[a-z]*\.?\s+(\d{1,2}),\s*(\d{4})$', s)
    if m and m.group(1).lower() in MONTHS_EN:
        return '%d %s %s' % (int(m.group(2)), MONTHS_RU[MONTHS_EN[m.group(1).lower()] - 1], m.group(3))
    m = re.match(r'(\d{4})-(\d{2})-(\d{2})$', s)
    if m:
        return '%d %s %s' % (int(m.group(3)), MONTHS_RU[int(m.group(2)) - 1], m.group(1))
    return s


PLACEHOLDER_RE = re.compile(r'^\s*(?:&#91;|\\?\[)embedded content:\s*(?P<cap>.*?)\\?\]\s*$', re.I)
TABLE_SEP_RE = re.compile(r'^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$')
LIST_RE = re.compile(r'^(?P<ind>\s*)(?P<mark>[-*+]|\d+[.)])\s+(?P<body>.*)$')


def split_row(line):
    line = line.strip()
    if line.startswith('|'):
        line = line[1:]
    if line.endswith('|') and not line.endswith('\\|'):
        line = line[:-1]
    cells, cur, i = [], '', 0
    while i < len(line):
        if line[i] == '\\' and i + 1 < len(line) and line[i + 1] == '|':
            cur += '\\|'
            i += 2
            continue
        if line[i] == '|':
            cells.append(cur.strip())
            cur = ''
        else:
            cur += line[i]
        i += 1
    cells.append(cur.strip())
    return cells


def plain_len(cell):
    return len(re.sub(r'[*_`\\]|\[([^\]]*)\]\([^)]*\)', r'\1', cell))


NUMERIC_RE = re.compile(r'^[\s\d.,%+\-−–—~≈×/:]*(мес\.|дн\.|г\.|шт\.)?$')


def table(lines, ctx):
    head = split_row(lines[0])
    aligns = []
    for c in split_row(lines[1]):
        c = c.strip()
        aligns.append('c' if c.startswith(':') and c.endswith(':') else 'r' if c.endswith(':') else 'l' if c.startswith(':') else None)
    body = [split_row(l) for l in lines[2:]]
    n = len(head)
    body = [r + [''] * (n - len(r)) if len(r) < n else r[:n] for r in body]
    aligns = (aligns + [None] * n)[:n]
    maxlen = [max([plain_len(head[j])] + [plain_len(r[j]) for r in body]) for j in range(n)]
    total = sum(maxlen) or 1
    spec = []
    for j in range(n):
        numeric = all(NUMERIC_RE.match(r[j] or '0') for r in body)
        a = aligns[j] or ('r' if numeric else 'l')
        # узкая колонка — по содержимому, широкая — растягиваемая X
        if maxlen[j] <= 14 or (total <= 70 and maxlen[j] <= 30):
            spec.append({'l': 'l', 'r': 'r', 'c': 'c'}[a])
        else:
            spec.append('>{\\raggedright\\arraybackslash}X')
    if not any('X' in s for s in spec):
        # всё узкое — растягивать не нужно, но длинная таблица должна переноситься
        env_open = '\\begin{longtable}{@{}%s@{}}' % ''.join(spec)
        env_close = '\\end{longtable}'
    else:
        env_open = '\\begin{xltabular}{\\linewidth}{@{}%s@{}}' % ''.join(spec)
        env_close = '\\end{xltabular}'
    hdr = ' & '.join(r'\textbf{%s}' % inline(c, ctx) for c in head) + r' \\'
    out = ['{\\small', '\\renewcommand{\\arraystretch}{1.15}', env_open, '\\toprule', hdr, '\\midrule', '\\endfirsthead',
           '\\toprule', hdr, '\\midrule', '\\endhead', '\\bottomrule', '\\endlastfoot']
    for r in body:
        out.append(' & '.join(inline(c, ctx) for c in r) + r' \\')
    out += [env_close, '}']
    return '\n'.join(out)


def render_list(items, ctx):
    """items: [(indent, marker, text)] → вложенные itemize/enumerate."""
    out, stack = [], []   # stack: (indent, env)

    def open_env(ind, mark):
        env = 'enumerate' if mark[0].isdigit() else 'itemize'
        out.append('\\begin{%s}' % env)
        stack.append((ind, env))

    for ind, mark, text in items:
        while stack and ind < stack[-1][0]:
            out.append('\\end{%s}' % stack.pop()[1])
        if not stack or ind > stack[-1][0]:
            open_env(ind, mark)
        task = re.match(r'^\[( |x|X)\]\s+(.*)$', text)
        if task:
            box = r'\ensuremath{\boxtimes}' if task.group(1).lower() == 'x' else r'\ensuremath{\square}'
            out.append('\\item[%s] %s' % (box, inline(task.group(2), ctx)))
        else:
            out.append('\\item ' + inline(text, ctx))
    while stack:
        out.append('\\end{%s}' % stack.pop()[1])
    return '\n'.join(out)


def keep_with_prev(out, always=False):
    """Вводный абзац не должен отрываться от своей таблицы (для списка — только строка с двоеточием)."""
    if not out or out[-1].startswith(('\\needspace', '\\section', '\\subsection', '\\begin')):
        return
    if always or out[-1].rstrip().endswith(':'):
        out[-1] = out[-1] + '\\nopagebreak'
        # если прямо перед абзацем заголовок — место проверяем для всей связки «заголовок + абзац + таблица»
        for k in (2, 3):
            if len(out) >= k and out[-k].startswith(('\\section', '\\subsection')):
                out[-k] = '\\needspace{11\\baselineskip}\n' + out[-k]
                return
        out[-1] = '\\needspace{7\\baselineskip}\n' + out[-1]


def convert_body(lines, ctx, numbered):
    out, i, n = [], 0, len(lines)
    sec = {2: 'section', 3: 'subsection', 4: 'subsubsection', 5: 'paragraph', 6: 'paragraph'}
    while i < n:
        line = lines[i]
        s = line.strip()
        if not s:
            i += 1
            continue
        # блок кода
        if s.startswith('```'):
            j = i + 1
            code = []
            while j < n and not lines[j].strip().startswith('```'):
                code.append(lines[j])
                j += 1
            out.append('\\begin{verbatim}\n%s\n\\end{verbatim}' % '\n'.join(code))
            i = j + 1
            continue
        # заголовки
        m = re.match(r'^(#{1,6})\s+(.*?)\s*#*\s*$', s)
        if m:
            level = max(2, len(m.group(1)))
            star = '' if numbered else '*'
            title = inline(m.group(2), ctx)
            out.append('\\%s%s{%s}' % (sec[level], star, title))
            if not numbered and level <= 3:
                out.append('\\addcontentsline{toc}{%s}{%s}' % (sec[level], title))
            i += 1
            continue
        # заглушка графика
        m = PLACEHOLDER_RE.match(s)
        if m:
            out.append(ctx.placeholder(m.group('cap')))
            i += 1
            continue
        # отдельная картинка
        m = re.match(r'^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)$', s)
        if m:
            out.append(ctx.image(m.group(2), m.group(1)))
            i += 1
            continue
        # линия
        if re.match(r'^(-{3,}|\*{3,}|_{3,})$', s):
            out.append('\\medskip\\noindent\\rule{\\linewidth}{0.4pt}\\medskip')
            i += 1
            continue
        # таблица
        if '|' in s and i + 1 < n and TABLE_SEP_RE.match(lines[i + 1]):
            j = i + 2
            while j < n and lines[j].strip() and '|' in lines[j]:
                j += 1
            keep_with_prev(out, always=True)
            out.append(table(lines[i:j], ctx))
            i = j
            continue
        # цитата
        if s.startswith('>'):
            j, q = i, []
            while j < n and lines[j].strip().startswith('>'):
                q.append(re.sub(r'^\s*>\s?', '', lines[j]))
                j += 1
            out.append('\\begin{quote}\n%s\n\\end{quote}' % convert_body(q, ctx, numbered))
            i = j
            continue
        # список
        if LIST_RE.match(line):
            items, j = [], i
            while j < n:
                mm = LIST_RE.match(lines[j])
                if mm:
                    items.append([len(mm.group('ind').expandtabs(4)), mm.group('mark'), mm.group('body')])
                    j += 1
                elif lines[j].strip() and lines[j].startswith((' ', '\t')) and items:
                    items[-1][2] += ' ' + lines[j].strip()     # продолжение пункта
                    j += 1
                elif not lines[j].strip() and j + 1 < n and LIST_RE.match(lines[j + 1]):
                    j += 1                                       # пустая строка внутри списка
                else:
                    break
            keep_with_prev(out)
            out.append(render_list(items, ctx))
            i = j
            continue
        # абзац
        j, para = i, []
        while j < n and lines[j].strip() and not (
                LIST_RE.match(lines[j]) or lines[j].strip().startswith(('#', '```', '>'))
                or PLACEHOLDER_RE.match(lines[j].strip())
                or ('|' in lines[j] and j + 1 < n and TABLE_SEP_RE.match(lines[j + 1]))):
            # жёсткий перенос: два пробела или обратная косая в конце строки
            t = lines[j].rstrip('\n')
            hard = t.endswith('  ') or (t.endswith('\\') and not t.endswith('\\\\'))
            para.append(inline(t.strip().rstrip('\\'), ctx) + (r'\\' if hard and j + 1 < n and lines[j + 1].strip() else ''))
            j += 1
        out.append('\n'.join(para))
        i = j
    return '\n\n'.join(out)


# ---------------------------------------------------------------- преамбула

PREAMBLE = r"""%% Собрано docs2tex.py из Markdown-экспорта Claude Docs. Компилировать XeLaTeX.
\documentclass[%(fontsize)s,a4paper]{article}
\usepackage[a4paper,margin=%(margin)s]{geometry}
\usepackage{fontspec}
\usepackage{polyglossia}
\setdefaultlanguage{russian}
\setotherlanguage{english}
\defaultfontfeatures{Ligatures=TeX}
%% шрифт — первый из списка, который найдётся в системе
\newcommand{\pickfont}[3]{%%
  \def\pickfontdone{0}%%
  \def\do##1{\ifnum\pickfontdone=0 \IfFontExistsTF{##1}{#1{##1}\def\pickfontdone{1}}{}\fi}%%
  #2%%
  \ifnum\pickfontdone=0 \PackageWarning{docs2tex}{Ни один шрифт из списка не найден: #3}\fi}
\pickfont{\setmainfont}{%(main)s}{main}
\pickfont{\setsansfont}{%(sans)s}{sans}
\pickfont{\setmonofont}{%(mono)s}{mono}
\pickfont{\newfontfamily\cyrillicfont}{%(main)s}{cyrillic}
\pickfont{\newfontfamily\cyrillicfontsf}{%(sans)s}{cyrillic sans}
\pickfont{\newfontfamily\cyrillicfonttt}{%(mono)s}{cyrillic mono}
\usepackage{amsmath,amssymb}
\usepackage{graphicx}
\usepackage{booktabs,longtable,tabularx,xltabular,array}
\usepackage{enumitem}
\setlist{itemsep=2pt,topsep=4pt,leftmargin=1.5em}
\usepackage{caption}
\captionsetup{font=small,labelformat=empty,skip=4pt}
\usepackage{float,needspace}
%(pgf)s
\usepackage[dvipsnames]{xcolor}
\usepackage{titlesec}
\titleformat{\section}{\sffamily\Large\bfseries}{\thesection}{0.6em}{}
\titleformat{\subsection}{\sffamily\large\bfseries}{\thesubsection}{0.6em}{}
\titlespacing*{\section}{0pt}{1.6em}{0.6em}
\titlespacing*{\subsection}{0pt}{1.2em}{0.4em}
\usepackage{microtype}
\setlength{\emergencystretch}{3em}  %% страховка, если для языка нет шаблонов переносов
\setlength{\parindent}{0pt}
\setlength{\parskip}{0.55em}
\usepackage[hidelinks,unicode]{hyperref}
\hypersetup{pdftitle={%(pdftitle)s},pdfauthor={%(pdfauthor)s}}
\usepackage{fancyhdr}
\pagestyle{fancy}\fancyhf{}\renewcommand{\headrulewidth}{0pt}
\fancyfoot[C]{\small\thepage}
\renewcommand{\floatpagefraction}{0.75}
\renewcommand{\topfraction}{0.85}
\begin{document}
"""


def fontlist(spec):
    return ''.join(r'\do{%s}' % f.strip() for f in spec.split(',') if f.strip())


def main():
    ap = argparse.ArgumentParser(description='Markdown-экспорт Claude Docs → LaTeX (XeLaTeX)')
    ap.add_argument('input', help='файл .md, выгруженный из документа (Export → Markdown)')
    ap.add_argument('-o', '--output', help='куда писать .tex (по умолчанию рядом с .md)')
    ap.add_argument('--figures', default=None,
                    help='папка с картинками графиков: они по порядку заменят заглушки «embedded content»')
    ap.add_argument('--fig-width', default='0.95', help='ширина графика в долях ширины текста (0.95)')
    ap.add_argument('--raster', action='store_true',
                    help='при наличии и .tex, и .png у одного графика брать картинку, а не TeX-рисунок')
    ap.add_argument('--numbered', action='store_true', help='нумеровать разделы')
    ap.add_argument('--toc', action='store_true', help='добавить оглавление')
    ap.add_argument('--fontsize', default='11pt', choices=['10pt', '11pt', '12pt'])
    ap.add_argument('--margin', default='2.2cm')
    ap.add_argument('--mainfont', default='PT Serif, Liberation Serif, DejaVu Serif, Times New Roman, Cambria',
                    help='основной шрифт; через запятую — запасные')
    ap.add_argument('--sansfont', default='PT Sans, Liberation Sans, DejaVu Sans, Arial, Calibri')
    ap.add_argument('--monofont', default='PT Mono, Liberation Mono, DejaVu Sans Mono, Consolas, Courier New')
    ap.add_argument('--compile', action='store_true', help='сразу собрать PDF через xelatex (два прохода)')
    a = ap.parse_args()

    with open(a.input, encoding='utf-8-sig') as f:
        lines = f.read().replace('\r\n', '\n').split('\n')

    out_path = a.output or os.path.splitext(a.input)[0] + '.tex'
    outdir = os.path.dirname(os.path.abspath(out_path))
    ctx = Context(a.figures, outdir, a.fig_width, a.raster, os.path.dirname(os.path.abspath(a.input)))

    # заголовок и подпись «дата · @автор»
    title, date, author, k = '', '', '', 0
    while k < len(lines) and not lines[k].strip():
        k += 1
    if k < len(lines) and re.match(r'^#\s+', lines[k]):
        title = re.sub(r'^#\s+', '', lines[k]).strip()
        k += 1
        while k < len(lines) and not lines[k].strip():
            k += 1
        bm = re.match(r'^(?P<d>[^·]+?)\s*·\s*@?(?P<a>.+)$', lines[k].strip()) if k < len(lines) else None
        if bm and re.search(r'\d{4}', bm.group('d')):
            date, author = ru_date(bm.group('d')), bm.group('a').strip()
            k += 1

    body = convert_body(lines[k:], ctx, a.numbered)

    plain = lambda s: re.sub(r'[\\{}%#&$_^~]', '', re.sub(r'[*`]', '', s))
    tex = PREAMBLE % dict(fontsize=a.fontsize, margin=a.margin,
                          main=fontlist(a.mainfont), sans=fontlist(a.sansfont), mono=fontlist(a.monofont),
                          pdftitle=plain(title), pdfauthor=plain(author),
                          pgf='\\usepackage{pgfplots}\n\\pgfplotsset{compat=1.18}' if ctx.uses_pgf else '')
    if title:
        tex += '\\begin{center}\n{\\sffamily\\LARGE\\bfseries %s\\par}\n' % inline(title, ctx)
        if date or author:
            tex += '\\vspace{0.5em}{\\small %s\\par}\n' % ' \\textperiodcentered\\ '.join(
                x for x in (inline(date, ctx), inline(author, ctx)) if x)
        tex += '\\end{center}\n\\vspace{0.5em}\n'
    if a.toc:
        tex += '\\tableofcontents\n\\bigskip\n'
    tex += body + '\n\n\\end{document}\n'

    with open(out_path, 'w', encoding='utf-8') as f:
        f.write(tex)
    print('записано: %s' % out_path)
    if ctx.figs or ctx.next_fig or ctx.missing:
        print('графиков вставлено: %d, заглушек без картинки: %d, лишних картинок: %d'
              % (ctx.next_fig, ctx.missing, max(0, len(ctx.figs) - ctx.next_fig)))

    if a.compile:
        if not shutil.which('xelatex'):
            sys.exit('xelatex не найден: установите TeX Live или MiKTeX')
        name = os.path.basename(out_path)
        for _ in range(2):
            r = subprocess.run(['xelatex', '-interaction=nonstopmode', '-halt-on-error', name],
                               cwd=outdir, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
            if r.returncode:
                tail = r.stdout.decode('utf-8', 'replace').splitlines()[-30:]
                sys.exit('xelatex завершился с ошибкой:\n' + '\n'.join(tail))
        print('PDF: %s' % os.path.splitext(out_path)[0] + '.pdf')


if __name__ == '__main__':
    main()
