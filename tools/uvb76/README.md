# УВБ-76: комплект анализа

Скрипты, данные и TeX-исходники к разбору закономерностей в радиограммах УВБ-76 по [сводному журналу](../uvb76-svodnyy-zhurnal.html).
Сам документ для чтения (Markdown с картинками и PDF) лежит в [Synthesises-of-concepts/essays/uvb76](https://github.com/Ranatar/Synthesises-of-concepts/tree/main/essays/uvb76).

`uvb76.md` здесь — исходник для сборки PDF: вместо графиков в нём заглушки `&#91;embedded content: подпись\]`, их `docs2tex.py` по порядку заменяет на `figures/fig-N`. Копия для чтения в Synthesises отличается только шапкой (дата по-русски, ссылки на журнал, этот комплект и PDF) и тем, что заглушки заменены картинками `fig-N.png` из `figures/`. Правка текста вносится в обе копии, затем PDF пересобирается и кладётся рядом с копией для чтения.

## PDF из Markdown

```
python3 docs2tex.py uvb76.md --figures figures --compile \
    --mainfont "Liberation Serif" --sansfont "Liberation Sans"
```

- Без ключей шрифта берётся первый найденный из PT Serif, Liberation Serif, DejaVu Serif…; опубликованный PDF набран Liberation.
- В `figures/` лежат `fig-N.tex` (pgfplots/TikZ, в стиле matplotlib) и `fig-N.png` (тот же график, растр). По умолчанию берётся `.tex`, ключ `--raster` берёт картинки.
- Нужен XeLaTeX (TeX Live / MiKTeX) с пакетами polyglossia, fontspec, pgfplots, xltabular, needspace, titlesec; для русских переносов — hyphen-russian.

Каждый `.tex`-график самодостаточен (данные внутри) и вставляется в любой документ:

```
\usepackage{pgfplots}\pgfplotsset{compat=1.18}
\begin{figure}\centering\input{figures/fig-3.tex}\end{figure}
```

## Данные

- `data/all.txt` — выгрузка журнала от 01.01.2027, записи до 29.12.2026 (дата<TAB>время<TAB>текст); на ней посчитаны все цифры документа.
- `data/all_2026-11-30.txt` — прежний экспорт до 30.11.2026; на нём сделан прогноз на декабрь.
- Новую выгрузку делают из табличного экспорта журнала (TSV, 16 столбцов): `python3 scripts/convert_tsv.py uvb76.txt data/all.txt`.

Всё, что скрипты пишут в `data/*.json`, `data/*.js` и `dicts/`, в репозиторий не входит (см. `.gitignore`) и пересчитывается.

## Графики

```
pip install pymorphy3 pymorphy3-dicts-ru
python3 scripts/parse2.py                 # -> data/recs.json
python3 scripts/make_tex_figs.py figures  # -> figures/fig-1..4.tex, figures/extra/pairs-scatter.tex
```

## Скрипты анализа

Запуск из корня комплекта после `parse2.py`, папка `scripts/analysis`:

| Скрипт | Что делает |
|---|---|
| `headers.py` | позывные и пятизначные группы из заголовков → `data/headers.json` |
| `groups_an.py` | проверки пятизначных групп |
| `callsigns.py` | сведение и сводка позывных |
| `compounds.py` | разбор склеек (нужен `dicts/D.pkl`) |
| `compounds_an.py` | оценка списка корней (в т.ч. Chao1 по A∪B); пишет `data/mono_pool.json` |
| `fuzzy_blocks.py` | блоки повторов на точных и склеенных парах |
| `generations.py` | поколения повторов, цепочки «повтор повтора», судьба слова после переподписи |
| `second_slot.py` | что происходило в эфире в дни, на которые указывают даты расписания |
| `exday_stream.py` | три потока: календарные учения, дни сплошного повтора, обычные дни |
| `doc_numbers.py` | остальные цифры документа (данные, ДДММ, свежие пары, 0010, группы, связки позывных, корни склеек); нужны `headers.json`, `callmsgs.json`, `compounds.json` и `mono_pool.json` |

Данные виджетов документа: `python3 scripts/widget_data.py` → `data/widget_blocks.js`, `data/widget_curve.js`.
Записи результатов — `notes-findings.md`.

## Словарный файл

`dicts/D.pkl` (~54 МБ: словари Ефремовой, Зализняка, OpenCorpora) в комплект не входит и собирается за минуту:

```
mkdir -p dicts/src && cd dicts/src
git clone --depth 1 https://github.com/Harrix/Russian-Nouns.git Harrix_Russian-Nouns
git clone --depth 1 https://github.com/danakt/russian-words.git danakt_russian-words
git clone --depth 1 https://github.com/Koziev/RussianDictionary.git Koziev_RussianDictionary
git clone --depth 1 https://github.com/Badestrand/russian-dictionary.git Badestrand_russian-dictionary
cd ../.. && python3 scripts/build_dicts.py
```

Проверено 01.01.2027 на коммитах 6f0ae9f, d68c007, 68a060d, 50e210c: на `data/all.txt` `compounds.py` находит 978 склеек.

## Прогностическая модель

Запуск из корня после `parse2.py`, папка `scripts/predict`:

| Скрипт | Что делает |
|---|---|
| `model.py backtest` | проверка на 2023–2026 годах (онлайн: учится только на прошлом) |
| `model.py forecast` | ставки на следующий повтор, цепочка блока, ближайший день учений → `data/forecast.json` (пересчёт вероятности берёт `data/calib_w.json`) |
| `calibrate_fit.py` | калибровка: пересчёт по 2017–2022 и скользящий по 12 мес. → `data/calib_w.json` |
| `curve.py` | угадано повторов за k попыток по годам → `data/curve.json` (для fig-4) |
| `tune.py` | подбор весов смеси на 2019–2022 (`mixture.py` — её ранний вариант) |
| `variant_tempo.py` | сравнение выбора блока: свежесть / темп / смесь |
| `words_fresh.py`, `word_any.py` | слово при повторе, доля повторов по типу дня |
| `date_control.py` | контроль пар-дат: сдвиг половины пары относительно даты передачи |
| `groups_2024.py` | пятизначные группы, взятые из предыдущего полугодия (нужен `data/headers.json`) |
| `callsign_pred.py` | прогноз позывных (нужен `data/callmsgs.json` из `analysis/callsigns.py`) |

Склейка искажённых копий пары (ключ `--fuzzy` у `model.py` и `calibrate_fit.py`): копии с расхождением в 1 цифру или в 2–3 цифры при общем слове считаются одной парой; связь только с прошлым.

- `fuzzy_variant.py` — backtest без склейки и со склейкой;
- `fuzzy_compare.py` — сравнение на общем наборе повторов (2023–11.2026 и декабрь 2026).

Сверка декабря 2026 и прогноз на январь–февраль 2027:

```
python3 scripts/convert_tsv.py uvb76.txt data/all.txt   # из табличной выгрузки журнала
python3 scripts/parse2.py
python3 scripts/predict/verify_december.py   # зафиксированный прогноз от 01.12 и модель по ходу месяца
python3 scripts/predict/fuzzy_compare.py
python3 scripts/predict/calibrate_fit.py --fuzzy
UVB_FORECAST=data/forecast_2027-01.json python3 scripts/predict/model.py forecast --fuzzy
```

Прогноз на декабрь по снимку до 30.11 (правило второго слота с тех пор выводится из данных, поэтому слот 11:35 теперь выходит 2411, а не опубликованное тогда 2311):

```
UVB_ALL=data/all_2026-11-30.txt UVB_RECS=data/recs_2026-11-30.json python3 scripts/parse2.py
UVB_RECS=data/recs_2026-11-30.json python3 scripts/predict/model.py forecast
```
