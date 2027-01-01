"""Блоки повторов на точных и на склеенных парах (искажённые копии = одна пара).
Склейка как в scripts/predict/model.py --fuzzy; сегментация как в scripts/segments.py."""
import sys, json, collections, datetime as dt
import numpy as np
from scipy.stats import spearmanr
sys.argv = [sys.argv[0]]
exec(open('scripts/predict/model.py').read().rsplit("\nif __name__", 1)[0])

def segment():
    byn = collections.defaultdict(list)
    for e in ev: byn[e['n']].append(e)
    reuse = [(b, a) for v in byn.values() for a, b in zip(v, v[1:])]
    reuse.sort(key=lambda x: (x[0]['d'], x[0]['line']))
    segs = []
    for b, a in reuse:
        for s in segs[::-1]:
            lb, la = s[-1]
            if (b['d'] - lb['d']).days <= 75 and -20 <= (a['d'] - la['d']).days <= 120:
                s.append((b, a)); break
        else:
            segs.append([(b, a)])
    out = []
    for s in segs:
        if len(s) < 5: continue
        U = [b['d'] for b, a in s]; S = [a['d'] for b, a in s]
        out.append(dict(u0=min(U), u1=max(U), s0=min(S), s1=max(S), n=len(s),
                        rho=spearmanr([b['k'] for b, a in s], [a['k'] for b, a in s]).statistic,
                        same=sum(bool(a['words'] & b['words']) for b, a in s) / len(s),
                        lag=float(np.median([(b['d'] - a['d']).days for b, a in s])) / 30.44,
                        pairs=[(b['k'], a['k']) for b, a in s]))
    out.sort(key=lambda x: x['u0'])
    return byn, reuse, segs, out

def summary(lbl, byn, reuse, out):
    inb = sum(o['n'] for o in out)
    lags = [o['lag'] for o in out]
    short = [o for o in out if o['n'] < 10]
    print('%s: пар %d, повторов %d, блоков (≥5) %d, в блоках %d (%.0f%%), медиана длины %d, блоков короче 10 — %d'
          % (lbl, len(byn), len(reuse), len(out), inb, 100 * inb / len(reuse), np.median([o['n'] for o in out]), len(short)))
    h = collections.Counter(min(int(l // 6) * 6, 60) for l in lags)
    print('   лаги блоков (мес., по 6):', ' '.join('%d–%d:%d' % (k, k + 6, h[k]) for k in sorted(h)))
    return out

byn0, reuse0, segs0, out0 = segment(); summary('точные', byn0, reuse0, out0)
nmerged = canonize()
byn1, reuse1, segs1, out1 = segment(); summary('склеенные (%d написаний)' % nmerged, byn1, reuse1, out1)
# что стало с блоками: сколько точных блоков вошло в один склеенный
own = {}
for i, o in enumerate(out1):
    for bk, ak in o['pairs']: own[bk] = i
fate = collections.Counter()
groups = collections.defaultdict(list)
for j, o in enumerate(out0):
    tgt = collections.Counter(own.get(bk) for bk, ak in o['pairs'])
    i, c = tgt.most_common(1)[0]
    groups[i].append(j)
merged = {i: js for i, js in groups.items() if i is not None and len(js) > 1}
print('склеенных блоков, собранных из ≥2 точных: %d (поглотили %d точных блоков)' % (len(merged), sum(len(v) for v in merged.values())))
for i, js in sorted(merged.items(), key=lambda x: -out1[x[0]]['n'])[:10]:
    o = out1[i]
    print('  %s–%s ← %s–%s, пар %d, лаг %.1f мес.; из точных: %s' % (o['u0'], o['u1'], o['s0'], o['s1'], o['n'], o['lag'],
          ', '.join('%s–%s(%d)' % (out0[j]['u0'], out0[j]['u1'], out0[j]['n']) for j in js)))
print('самые крупные склеенные блоки:')
for o in sorted(out1, key=lambda o: -o['n'])[:10]:
    print('  %s–%s ← %s–%s  пар %3d  ρ %.2f  то же слово %3.0f%%  лаг %.1f мес.' % (o['u0'], o['u1'], o['s0'], o['s1'], o['n'], o['rho'], 100 * o['same'], o['lag']))
json.dump(dict(exact=[{k: (str(v) if isinstance(v, dt.date) else v) for k, v in o.items() if k != 'pairs'} for o in out0],
               fuzzy=[{k: (str(v) if isinstance(v, dt.date) else v) for k, v in o.items() if k != 'pairs'} for o in out1]),
          open('data/fuzzy_blocks.json', 'w'), ensure_ascii=False, indent=0)
