import json, collections, datetime as dt, re
H = json.load(open('data/headers.json'))
def D(s): return dt.date(int(s[6:10]), int(s[3:5]), int(s[:2]))
CANON = {'ВЖЧ': 'ВЖЦХ', 'ЭФУГ': 'ЕФУГ', 'ДХГЭ': 'ДХГЕ', 'К5ГЖ': 'К5ТЖ', '9Р5И': '9П5И', 'У9ОИ': 'Ы9ОИ',
         'ХАУ1': 'КАУ1', 'НАУ1': 'КАУ1', '5РСВ': '5ПЦБ', '5РТSВ': '5ПЦБ', "'М4Т": 'ЬМ4Т', '(АНВФ)': 'АНВФ',
         'НВТИ': 'НЖТИ', 'ВЛХН': 'ВЛНХ', 'РН51': 'РХ51', 'УЗБ': 'УЗБ-76', 'УВБ-76': 'УЗБ-76', '58СC1': '58СС1',
         '34СCК': '34СЩК', 'НВСВ': 'НВСБ', 'ЛНРЧ': 'ЛНР4', 'АНФВ': 'АНВФ', 'МДЖВ': 'МДЖБ', 'ВНЦХ': 'ВЖЦХ'}
DROP = {'ЬЬЬ', '701-ЫЙ', 'РОЖКА', 'ПОГРОМ', 'НЕИЗВЕСТНО', 'NONE', 'К'}
def canon(c):
    c = c.strip("()'-:").upper()
    c = CANON.get(c, c)
    return None if c in DROP or len(c) < 3 or c.isdigit() else c
perday = collections.Counter(D(h['date']) for h in H)
msgs = []
for h in H:
    cs = []
    for c in h['calls']:
        k = canon(c)
        if k and k not in cs: cs.append(k)
    msgs.append(dict(d=D(h['date']), calls=cs, ex=perday[D(h['date'])] >= 8, ng=len(h['groups'])))
json.dump([dict(d=str(m['d']), calls=m['calls'], ex=m['ex'], ng=m['ng']) for m in msgs], open('data/callmsgs.json', 'w'), ensure_ascii=False)
st = collections.defaultdict(lambda: dict(n=0, days=set(), ex=0, years=collections.Counter(), solo=0))
for m in msgs:
    for c in m['calls']:
        s = st[c]; s['n'] += 1; s['days'].add(m['d']); s['ex'] += m['ex']; s['years'][m['d'].year] += 1; s['solo'] += len(m['calls']) == 1
rows = sorted(st.items(), key=lambda kv: -kv[1]['n'])
print('позывных после сведения:', len(rows))
print('%-7s %5s %5s %6s %6s  %s' % ('позывн', 'сооб', 'дней', 'учен%', 'одиноч', 'годы'))
for c, s in rows[:45]:
    ys = sorted(s['years']); span = '%d–%d' % (ys[0], ys[-1]) if ys[0] != ys[-1] else str(ys[0])
    print('%-7s %5d %5d %5.0f%% %6d  %s %s' % (c, s['n'], len(s['days']), 100 * s['ex'] / s['n'], s['solo'], span,
          ' '.join('%d:%d' % (y, s['years'][y]) for y in ys) if len(ys) <= 6 else ''))
