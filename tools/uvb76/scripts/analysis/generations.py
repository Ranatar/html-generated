"""Поколения повторов: у каждой (склеенной) пары — номер прохода; у каждого блока — из какого блока
взят его источник. Цепочки блоков «повтор повтора» и интервалы между поколениями."""
import sys, json, collections, datetime as dt
import numpy as np
sys.argv = [sys.argv[0]]
src = open('scripts/analysis/fuzzy_blocks.py').read()
exec(src[:src.index('byn0, reuse0')])
canonize()
byn, reuse, segs, out = segment()
# номер прохода
gen = {}
for v in byn.values():
    for i, e in enumerate(v): gen[e['k']] = i + 1
c = collections.Counter(gen.values())
print('событий по номеру прохода:', dict(sorted(c.items())))
for y in range(2019, 2027):
    E = [e for e in ev if e['d'].year == y]
    cc = collections.Counter(min(gen[e['k']], 4) for e in E)
    print('  %d: 1-й %3d  2-й %3d  3-й %3d  4+ %3d' % (y, cc[1], cc[2], cc[3], cc[4]))
# интервалы между проходами по номеру
for g in (1, 2, 3):
    L = [(v[g]['d'] - v[g - 1]['d']).days / 30.44 for v in byn.values() if len(v) > g]
    if L: print('проход %d→%d: n=%d, медиана %.1f мес., квартили %.1f–%.1f' % (g, g + 1, len(L), np.median(L), *np.percentile(L, [25, 75])))
# блок → родительский блок (тот, что проиграл его источник)
owner = {}
for i, o in enumerate(out):
    for bk, ak in o['pairs']: owner[bk] = i
parent = {}
for i, o in enumerate(out):
    t = collections.Counter(owner.get(ak) for bk, ak in o['pairs'])
    j, cnt = t.most_common(1)[0]
    if j is not None and cnt >= 0.5 * o['n']: parent[i] = (j, cnt)
print('блоков, чей источник — сам повтор (≥50%% пар из одного блока): %d из %d' % (len(parent), len(out)))
# цепочки
children = collections.defaultdict(list)
for i, (j, cnt) in parent.items(): children[j].append(i)
roots = [i for i in range(len(out)) if i not in parent and children.get(i)]
def chains(i, path):
    if not children.get(i): yield path; return
    for ch in children[i]: yield from chains(ch, path + [ch])
rows = []
for r in roots:
    for p in chains(r, [r]):
        rows.append(p)
rows.sort(key=lambda p: -len(p))
for p in rows:
    o0 = out[p[0]]
    desc = ['источник %s–%s' % (o0['s0'], o0['s1'])]
    for i in p:
        o = out[i]; desc.append('%s–%s (%d пар, лаг %.1f мес., то же слово %.0f%%)' % (o['u0'], o['u1'], o['n'], o['lag'], 100 * o['same']))
    print(' → '.join(desc))
json.dump([[{'u0': str(out[i]['u0']), 'u1': str(out[i]['u1']), 's0': str(out[i]['s0']), 's1': str(out[i]['s1']),
             'n': out[i]['n'], 'lag': out[i]['lag'], 'same': out[i]['same']} for i in p] for p in rows],
          open('data/generations.json', 'w'), ensure_ascii=False, indent=0)
# чьи слова несёт проход ≥3: предыдущего прохода или более раннего
cnt = collections.Counter()
for v in byn.values():
    for i in range(2, len(v)):
        w = v[i]['words']; p1 = v[i - 1]['words']; older = set().union(*[x['words'] for x in v[:i - 1]])
        if w & p1: cnt['как в предыдущем'] += 1
        elif w & older: cnt['как в более раннем'] += 1
        else: cnt['новое'] += 1
        if not (p1 & v[i - 2]['words']):          # предыдущий проход был переподписан
            cnt['после переподписи: всего'] += 1
            if w & p1: cnt['после переподписи: слово переподписи'] += 1
            elif w & v[i - 2]['words']: cnt['после переподписи: вернули старое'] += 1
print('слово в проходе ≥3:', dict(cnt))
# рост доли повторных проходов
for y in range(2019, 2027):
    E = [e for e in ev if e['d'].year == y]
    print('  %d: доля событий 3-го прохода и дальше %.0f%%' % (y, 100 * sum(gen[e['k']] >= 3 for e in E) / len(E)))
