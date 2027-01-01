"""Конвертация табличной выгрузки журнала (uvb76.txt, 16 колонок) в формат data/all.txt:
дата<TAB>время<TAB>строка радиограммы."""
import sys
src, dst = sys.argv[1], sys.argv[2]
rows = [l.rstrip('\r').split('\t') for l in open(src, encoding='utf-8-sig').read().split('\n') if l.strip()]
bad = [r for r in rows if len(r) < 9]
with open(dst, 'w', encoding='utf-8') as f:
    for r in rows:
        if len(r) >= 9: f.write('%s\t%s\t%s\n' % (r[1], r[2], r[8]))
print('записей', len(rows), 'коротких', len(bad))
