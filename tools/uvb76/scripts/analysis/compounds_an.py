import json, collections, pymorphy3, pickle, math
M = pymorphy3.MorphAnalyzer()
D = pickle.load(open('dicts/D.pkl', 'rb'))
C = json.load(open('data/compounds.json'))
VOW = set('АЕЁИОУЫЭЮЯ')
syl = lambda x: sum(ch in VOW for ch in x)
A = collections.Counter(c['a'] for c in C); B = collections.Counter(c['b'] for c in C)
print('разных первых частей', len(A), 'вторых', len(B), 'всего склеек', len(C))
print('длины A', sorted(collections.Counter(len(c['a']) for c in C).items()), ' B', sorted(collections.Counter(len(c['b']) for c in C).items()))
print('слогов A', sorted(collections.Counter(syl(c['a']) for c in C).items()), ' B', sorted(collections.Counter(syl(c['b']) for c in C).items()))
# Chao1: оценка размера пула
def chao(cnt):
    f = collections.Counter(cnt.values()); f1, f2 = f[1], f[2]
    return len(cnt) + (f1 * f1 / (2 * f2) if f2 else float('nan')), f1, f2
print('Chao1 A: %.0f (f1=%d f2=%d)' % chao(A), ' Chao1 B: %.0f (f1=%d f2=%d)' % chao(B))
U = A + B; print('A∪B: корней %d, употреблений %d, Chao1 %.0f (f1=%d f2=%d)' % ((len(U), sum(U.values())) + chao(U)))
both = set(A) & set(B); print('корней в обеих позициях', len(both), sorted(both)[:30])
# стык: последняя буква A, первая буква B
print('A кончается на гласную:', sum(c['a'][-1] in VOW for c in C), ' B начинается с гласной:', sum(c['b'][0] in VOW for c in C))
# пары A,B с общей буквой/рифмой — ограничения?
print('A == B:', sum(c['a'] == c['b'] for c in C), ' общий первый звук:', sum(c['a'][0] == c['b'][0] for c in C), '(ожид. ~%.0f)' % (len(C) * sum((v / len(C))**2 for v in collections.Counter(c['a'][0] for c in C).values())))
# пометы OpenCorpora у B и A
def tags(x):
    ps = [p for p in M.parse(x.lower()) if p.tag.POS == 'NOUN' and p.normal_form.upper().replace('Ё','Е') == x]
    t = set()
    for p in ps:
        for g in ('Geox', 'Name', 'Surn', 'Patr', 'Orgn', 'anim', 'Abbr', 'Slng', 'Infr', 'Fixd'):
            if g in p.tag: t.add(g)
    return t
for lab, cnt in (('A', A), ('B', B)):
    tc = collections.Counter()
    for x in cnt:
        for t in tags(x): tc[t] += 1
    print('пометы', lab, {k: '%d (%.0f%%)' % (v, 100 * v / len(cnt)) for k, v in tc.most_common()})
# фон: все односложные существительные 3–4 буквы
pool = set()
for w, tag, nf, pid, idx in M.dictionary.iter_known_words():
    if idx == 0 and 3 <= len(w) <= 5 and 'NOUN' in tag and 'sing' in tag and 'nomn' in tag:
        W = w.upper().replace('Ё', 'Е')
        if syl(W) == 1 and W.isalpha(): pool.add(W)
tc = collections.Counter()
for x in pool:
    for t in tags(x): tc[t] += 1
print('фон: односложных существительных 3–5 букв', len(pool), {k: '%.0f%%' % (100 * v / len(pool)) for k, v in tc.most_common()})
print('B в этом фоне:', sum(x in pool for x in B), 'из', len(B), ' A:', sum(x in pool for x in A), 'из', len(A))
json.dump(sorted(pool), open('data/mono_pool.json', 'w'), ensure_ascii=False)
print('частые A', A.most_common(15)); print('частые B', B.most_common(15))
