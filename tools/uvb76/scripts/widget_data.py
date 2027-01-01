"""Данные для виджетов документа: блоки повторов (упрощённые ломаные) и кривая попаданий модели.
Печатает JS-литералы массивов data:[...] для виджетов replay-blocks и prediction-hit-curve."""
import sys, json
exec(open('scripts/segments.py').read())
fy = lambda d: round(d.year + (d.timetuple().tm_yday - 1) / 365.25, 2)

def rdp(pts, eps):
    if len(pts) < 3: return pts
    (x1, y1), (x2, y2) = pts[0], pts[-1]
    def dist(p):
        x0, y0 = p; dx, dy = x2 - x1, y2 - y1
        n = (dx * dx + dy * dy) ** .5
        return abs(dy * x0 - dx * y0 + x2 * y1 - y2 * x1) / n if n else ((x0 - x1) ** 2 + (y0 - y1) ** 2) ** .5
    i, dm = max(((i, dist(p)) for i, p in enumerate(pts[1:-1], 1)), key=lambda t: t[1])
    if dm > eps: return rdp(pts[:i + 1], eps)[:-1] + rdp(pts[i:], eps)
    return [pts[0], pts[-1]]

blocks = [sg for sg in segs if len(sg) >= 5]
pairs_in = {(e['k'], a['k']) for sg in blocks for e, a in sg}
rows = []
for i, sg in enumerate(blocks, 1):
    same = round(100 * sum(bool(a['words'] & e['words']) for e, a in sg) / len(sg))
    pts = rdp([(fy(e['d']), fy(a['d'])) for e, a in sg], 0.06)
    rows += ["{b:'b%d',x:%s,y:%s,s:%d,n:%d}" % (i, x, y, same, len(sg)) for x, y in pts]
rows += ["{b:'',x:%s,y:%s,s:-1,n:1}" % (fy(e['d']), fy(a['d'])) for e, a in reuse if (e['k'], a['k']) not in pairs_in]
open('data/widget_blocks.js', 'w').write('[' + ','.join(rows) + ']')
cv = json.load(open('data/curve.json'))
open('data/widget_curve.js', 'w').write('[' + ', '.join("{year: '%s', k: %d, share: %s, n: %d}" % (r['year'], r['k'], r['share'], cv['n'][r['year']]) for r in cv['curve']) + ']')
print('блоков %d, точек ломаных %d, вне блоков %d' % (len(blocks), sum(1 for r in rows if "b:''" not in r), sum(1 for r in rows if "b:''" in r)))
