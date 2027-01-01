"""Сборка dicts/D.pkl — множеств слов (заглавными, Ё→Е) из шести русских словников.

Источники (склонировать в каталог SRC, по умолчанию dicts/src):
  git clone --depth 1 https://github.com/Harrix/Russian-Nouns.git        Harrix_Russian-Nouns
  git clone --depth 1 https://github.com/danakt/russian-words.git        danakt_russian-words
  git clone --depth 1 https://github.com/Koziev/RussianDictionary.git    Koziev_RussianDictionary
  git clone --depth 1 https://github.com/Badestrand/russian-dictionary.git Badestrand_russian-dictionary
плюс OpenCorpora из pymorphy3 (pip install pymorphy3 pymorphy3-dicts-ru).

Ключи: Ефремова, Зализняк, danakt формы, OpenCorpora, Козиев, Badestrand.
Повторяет сборку ноября 2026 года (scripts/dicts.py и добавление Козиева/Badestrand).

Запуск из корня комплекта:  python3 scripts/build_dicts.py [SRC]
"""
import sys, os, re, glob, pickle
import pymorphy3

SRC = sys.argv[1] if len(sys.argv) > 1 else 'dicts/src'
OUT = 'dicts/D.pkl'


def up(s):
    return s.strip().upper().replace('Ё', 'Е')


def p(*parts):
    f = os.path.join(SRC, *parts)
    if not os.path.exists(f):
        sys.exit('нет %s — склонируйте источники (см. начало скрипта)' % f)
    return f


D = {}
D['Ефремова'] = {up(l.split(' ', 1)[0]) for l in open(p('Harrix_Russian-Nouns', 'src', 'efremova.txt'), encoding='utf-8', errors='ignore') if l.strip()}
D['Зализняк'] = {up(l.split(',', 1)[0]) for l in open(p('Harrix_Russian-Nouns', 'src', 'odict.csv'), encoding='cp1251', errors='ignore')}
D['danakt формы'] = {up(l) for l in open(p('danakt_russian-words', 'russian.txt'), encoding='cp1251', errors='ignore')}
M = pymorphy3.MorphAnalyzer()
D['OpenCorpora'] = {up(w) for w, tag, nf, pid, idx in M.dictionary.iter_known_words() if idx == 0}

K = set()
for f in glob.glob(os.path.join(p('Koziev_RussianDictionary'), '**', '*'), recursive=True):
    if f.endswith(('.sol', '.txt', '.dic', '.csv')):
        try:
            t = open(f, encoding='utf-8', errors='ignore').read()
        except (OSError, IsADirectoryError):
            continue
        K.update(w.upper().replace('Ё', 'Е') for w in re.findall(r'[а-яёА-ЯЁ]{3,}', t))
D['Козиев'] = K

B = set()
for f in glob.glob(os.path.join(p('Badestrand_russian-dictionary'), '*.csv')):
    for l in open(f, encoding='utf-8', errors='ignore'):
        src = l.split(',')[0] + ',' + l.split(',')[1] if ',' in l else l
        B.update(w.upper().replace('Ё', 'Е').replace("'", '').replace('\u0301', '') for w in re.findall("[а-яё\u0301']{3,}", src))
D['Badestrand'] = B

os.makedirs('dicts', exist_ok=True)
pickle.dump(D, open(OUT, 'wb'))
print(OUT, {k: len(v) for k, v in D.items()})
