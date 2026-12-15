// Таблицы спецификации из данных языка. Не править руками: числа считаются.
import {deltaE, oklchToOklab, simulateOklab, oklchToHex} from '../../src/core/color.js';
import {ROOTS,ROWS,MOD,stemHue,rowCmax,layerLC as layerL,bodyLab,sectorBounds,ACHRO,SHEET_L} from '../../src/data/phonology.js';
import {ALL,canon} from '../../src/core/lexicon.js';
import {SILHOUETTES,STEP_SENSE} from '../../src/data/lexicon.js';
import fs from 'fs';
import {tetraTable,screenMetamer,PEAKS} from '../../src/core/tetra.js';
const f2=d=>d.toFixed(2), f3=d=>(Math.floor(d*1000)/1000).toFixed(3);
const T1=0.02,T2=0.04; const mark=d=>d<T1?'—':d<T2?'±':'+';
const T={};
// корни
T.roots=['| Корень | Код | Категория | Прототип h | Сектор | Ступень 2 / 3 | Слой: L, C | Слой, sRGB |','|---|---|---|---|---|---|---|---|',
 ...ROOTS.map(r=>{const [a,b]=sectorBounds(r.id);const l=layerL(r.id);return `| ${r.name} | \`${r.id}\` | ${r.cat} | ${r.h}° | ${a.toFixed(0)}°–${b.toFixed(0)}° | ${stemHue(r.id,2).toFixed(0)}° / ${stemHue(r.id,3).toFixed(0)}° | ${f2(l.L)}, ${f3(l.C)} | \`${oklchToHex([l.L,l.C,r.h])}\` |`})].join('\n');
T.steps=['| Корень | Ступень 2 | Ступень 3 |','|---|---|---|',...ROOTS.map(r=>`| ${r.name} | ${STEP_SENSE[r.id][2]} | ${STEP_SENSE[r.id][3]} |`)].join('\n');
T.cmax=['| Строка | L | '+ROOTS.map(r=>r.id).join(' | ')+' |','|---|---|'+ROOTS.map(()=>'---|').join(''),
 ...Object.entries(ROWS).map(([k,L])=>`| ${{abs:'отвлечённая',neu:'средняя',con:'вещественная'}[k]} (\`${k}\`) | ${L} | `+ROOTS.map(r=>f3(rowCmax(r.id,L))).join(' | ')+' |')].join('\n');
// примеры тел
T.swatch=['| Корень | '+Object.keys(ROWS).flatMap(w=>['re','dub'].map(m=>w+' · '+m)).join(' | ')+' |','|---|'+Object.keys(ROWS).flatMap(()=>['---','---']).join('|')+'|',
 ...ROOTS.map(r=>`| ${r.name} | `+Object.keys(ROWS).flatMap(w=>['re','dub'].map(m=>{const L=ROWS[w];return '`'+oklchToHex([L,rowCmax(r.id,L)*MOD[m],r.h])+'`'})).join(' | ')+' |')].join('\n');
// категория по клеткам решётки
const mods=Object.keys(MOD);
for(const w of Object.keys(ROWS)){
 T['cat_'+w]=['| Корень | '+mods.join(' | ')+' | ступени модальности (re→pot→opt→dub→irr) |','|---|'+mods.map(()=>'---|').join('')+'---|',
 ...ROOTS.map((r,i)=>{const L=(i+7)%8,R=(i+1)%8;const cells=mods.map(m=>{const d=Math.min(deltaE(bodyLab(r.id,1,w,m),bodyLab(ROOTS[L].id,1,w,m)),deltaE(bodyLab(r.id,1,w,m),bodyLab(ROOTS[R].id,1,w,m)));return mark(d)+' '+f3(d)});
  const ms=mods.slice(1).map((m,k)=>{const d=deltaE(bodyLab(r.id,1,w,mods[k]),bodyLab(r.id,1,w,m));return mark(d)}).join(' ');
  return `| ${r.name} | ${cells.join(' | ')} | ${ms} |`})].join('\n');}
// ступени в теле и в слое
T.stems=['| Корень | тело, средняя строка, реалис | тело, средняя, оптатив | тело, отвлечённая, реалис | слой (своя L, полная C) |','|---|---|---|---|---|',
 ...ROOTS.map(r=>{const b=(w,m)=>Math.min(deltaE(bodyLab(r.id,1,w,m),bodyLab(r.id,2,w,m)),deltaE(bodyLab(r.id,1,w,m),bodyLab(r.id,3,w,m)));
  const {L}=layerL(r.id);const c=rowCmax(r.id,L);const lab=s=>oklchToOklab([L,c,stemHue(r.id,s)]);const ly=Math.min(deltaE(lab(1),lab(2)),deltaE(lab(1),lab(3)));
  return `| ${r.name} | ${mark(b('neu','re'))} ${f3(b('neu','re'))} | ${mark(b('neu','opt'))} ${f3(b('neu','opt'))} | ${mark(b('abs','re'))} ${f3(b('abs','re'))} | ${mark(ly)} ${f3(ly)} |`})].join('\n');
// дихроматия
const cvdPairs=(k,labFn,thr)=>{const labs=ROOTS.map(r=>simulateOklab(labFn(r),k));const pr=[];for(let i=0;i<8;i++)for(let j=i+1;j<8;j++){const d=deltaE(labs[i],labs[j]);if(d<thr)pr.push(`${ROOTS[i].name} ~ ${ROOTS[j].name} (${f3(d)})`)}return pr.join('; ')||'нет'};
const names={protan:'протаноп',deutan:'дейтераноп',tritan:'тританоп'};
T.cvd=['| Глаз | Тела (средняя строка, реалис), ΔE < 0,04 | Слои (своя L), ΔE < 0,06 |','|---|---|---|',
 ...['protan','deutan','tritan'].map(k=>`| ${names[k]} | ${cvdPairs(k,r=>bodyLab(r.id,1,'neu','re'),0.04)} | ${cvdPairs(k,r=>{const {L}=layerL(r.id);return oklchToOklab([L,rowCmax(r.id,L),r.h])},0.06)} |`)].join('\n');
T.achro=['| Корень | Ступень | Название | L | Значение |','|---|---|---|---|---|',...ACHRO.map(a=>`| ${{wht:'белый',gry:'серый',blk:'чёрный'}[a.id]} \`${a.id}\` | ${a.step} | ${a.name} | ${a.L} | ${a.sense} |`)].join('\n');
T.sil=['| Код | Силуэт | Общий смысл |','|---|---|---|',...Object.entries(SILHOUETTES).map(([k,v])=>`| \`${k}\` | ${v.name} | ${v.sense} |`)].join('\n');
// словарь
const CAT={blu:'Сущности',red:'Процессы',yel:'Качества',grn:'Места',cyn:'Коммуникация',vio:'Время',orn:'Отношения',mag:'Аффект'};
const rowName={abs:'отвл.',neu:'сред.',con:'вещ.'};
T.lex=Object.entries(CAT).map(([root,title])=>{const ws=ALL.filter(w=>w.body.root===root&&!['walking','friendship','life','death','truth','lie','beauty','warmth','coldness','freedom','art','rainbow','lightning','ice','sunset','cottage','mansion'].includes(w.id));
 return `#### ${title} (\`${root}\`, ${ws.length})\n\n| Запись | Слово | Формула | Строка | Почему так |\n|---|---|---|---|---|\n`+ws.map(w=>`| \`${w.id}\` | ${w.ru} | \`${/^[A-Z]/.test(w.f)?w.f+' = '+canon(w):canon(w)}\` | ${rowName[w.row]} | ${w.why} |`).join('\n')}).join('\n\n');
T.derived=['| Запись | Слово | Правило | Формула | Почему |','|---|---|---|---|---|',...ALL.filter(w=>['walking','friendship','life','death','truth','lie','beauty','warmth','coldness','freedom','art','rainbow','lightning','ice','sunset','cottage','mansion'].includes(w.id)).map(w=>`| \`${w.id}\` | ${w.ru} | \`${w.f}\` | \`${canon(w)}\` | ${w.why} |`)].join('\n');
// нейтрализации спецификации
{const simple=ALL.filter(w=>!(w.fused&&w.fused.length));
 const lb=l=>l.kind+':'+(l.root?(l.root==='vio'?l.root+'^'+l.step:l.root):(l.tone||l.type||(l.from?l.from.root+'^'+l.from.step+'>'+l.to.root+'^'+l.to.step:'')));
 const grp=(keyf)=>{const g={};for(const w of simple)(g[keyf(w)]??=[]).push(w);return Object.values(g).filter(v=>v.length>1)};
 const fmt=gs=>['| Сливаются | Общее |','|---|---|',...gs.map(v=>`| ${v.map(w=>w.ru.split(',')[0]+' `'+w.id+'`').join(' · ')} | \`${v[0].body.root} ${'{KEY}'}\` |`)].join('\n');
 const cte=grp(w=>w.body.root+'|'+w.layers.map(lb).sort().join(','));
 T.cte_merge=['| Сливаются в сути | Общие тело и слои |','|---|---|',...cte.map(v=>`| ${v.map(w=>w.ru.split(',')[0]+' (`'+w.id+'`)').join(' · ')} | \`${v[0].body.root}${v[0].layers.length?' +'+v[0].layers.map(lb).join(' +'):''}\` |`)].join('\n');
 const csv=grp(w=>w.body.root+'.'+w.sil);
 T.csv_merge=['| Сливаются в облике | Общие корень и силуэт |','|---|---|',...csv.map(v=>`| ${v.map(w=>w.ru.split(',')[0]+' (`'+w.id+'`)').join(' · ')} | \`${v[0].body.root}.${v[0].sil}\` |`)].join('\n');
 T.spec_counts=`суть: ${cte.length} групп, ${cte.reduce((a,v)=>a+v.length,0)} слов; облик: ${csv.length} групп, ${csv.reduce((a,v)=>a+v.length,0)} слов`;}
T.counts=`${ALL.length} статей: ${ALL.filter(w=>!/^[A-Z]/.test(w.f)&&!w.f.includes('&')).length} простых, ${ALL.filter(w=>/^[A-Z]/.test(w.f)||w.f.includes('&')).length} производных и сращений`;
// 2.4: опознание поодиночке — каналы против порога 0,10
{
  const { deltaE, oklchToOklab } = await import('../../src/core/color.js');
  const P = await import('../../src/data/phonology.js');
  const N = await import('../../src/core/neutralize.js');
  const R = P.ROOTS.map((r) => r.id);
  const f = (d) => d.toFixed(3).replace('.', ',');
  const mk = (d) => (d >= 0.1 ? 'опознаётся' : d >= 0.04 ? 'только рядом' : d >= 0.02 ? 'спорно' : 'нет');
  const pairs = (row) => R.map((a, i) => ({ a, b: R[(i + 1) % 8], d: deltaE(P.bodyLab(a, 1, row, 're'), P.bodyLab(R[(i + 1) % 8], 1, row, 're')) }));
  const worst = (row) => pairs(row).filter((x) => x.d < 0.1).map((x) => `${P.ROOTS.find((r) => r.id === x.a).name}–${P.ROOTS.find((r) => r.id === x.b).name} ${f(x.d)}`).join('; ') || '—';
  const t = [1, 2, 3].map((st) => P.layerLab('vio', st));
  const b = P.bodyLch('blu', 1, 'neu', 're');
  const zone = deltaE(oklchToOklab(b), oklchToOklab([b[0], b[1] * 0.12, b[2]]));
  const modMin = Math.min(...R.flatMap((r) => N.modalitySteps(r, 'neu')));
  const ach = P.ACHRO.map((a) => a.L).sort((x, y) => y - x);
  const achMin = Math.min(...ach.slice(1).map((v, i) => ach[i] - v));
  const rows = [
    ['категория, средняя строка, реалис', Math.min(...pairs('neu').map((x) => x.d)), 'ниже порога: ' + worst('neu'), 'камертон: тела-прототипы трёх строк'],
    ['категория, отвлечённая строка', Math.min(...pairs('abs').map((x) => x.d)), 'ниже порога: ' + worst('abs'), 'камертон'],
    ['категория, вещественная строка', Math.min(...pairs('con').map((x) => x.d)), 'ниже порога: ' + worst('con'), 'камертон'],
    ['строка (светлота тела)', P.ROWS.abs - P.ROWS.neu, 'ΔL между строками', '—'],
    ['модальность, соседние ступени', modMin, 'регистровая (§3.3)', 'камертон, сравнение'],
    ['время: прошедшее ↔ настоящее', deltaE(t[1], t[0]), 'тон полосы', 'наклон полосы ±22°'],
    ['время: настоящее ↔ будущее', deltaE(t[0], t[2]), 'тон полосы', 'наклон полосы ±22°'],
    ['время: прошедшее ↔ будущее', deltaE(t[1], t[2]), 'тон полосы', 'наклон в разные стороны'],
    ['слои разных корней', N.layerMinDistance(), 'наименьшее', '—'],
    ['лицо: зона и вне зоны', zone, 'зоны с чёткой границей', 'форма зоны'],
    ['ахроматические ступени, соседние', achMin, 'по светлоте', 'линейка под оператором (§1.5)'],
  ];
  T.identify = ['| Канал | ΔE | Опознание поодиночке | Что ниже порога | Двойник |', '|---|---|---|---|---|', ...rows.map(([n, d, note, dbl]) => `| ${n} | ${f(d)} | ${mk(d)} | ${note} | ${dbl} |`)].join('\n');
}
// скоропись (2.5): знак тона и проба модальности — из тех же данных, что рисует перо
{
  const { HATCH, HATCH_NAME } = await import('../../src/render/canvas/engrave.js');
  const { MOD_DASH } = await import('../../src/render/canvas/hand.js');
  const SIGN = { red: '│', orn: '·│', yel: ':', grn: '\\', cyn: '−̣', blu: '−', vio: '/', mag: '×' };
  T.handTone = ['| Корень | Штриховка гравюры | Знак тона | Отвлечённая · средняя · вещественная |', '|---|---|---|---|',
    ...ROOTS.map((r) => { const h = HATCH[r.id]; const unit = h.dots === 'only' ? 'пара точек' : h.lines.length > 1 ? 'крест' : h.dots ? 'штрих с точкой' : 'штрих'; return `| ${r.name} | ${HATCH_NAME[r.id].replace(/\\/g, '\\\\')} | \`${SIGN[r.id]}\` | ${unit}: 1 · 2 · 3 |`; })].join('\n');
  const MN = { pot: ['потенциалис', 'штриховая черта'], opt: ['оптатив', 'точечная черта'], dub: ['дубитатив', 'две редкие точки'], irr: ['ирреалис', 'одна короткая черта — обрыв'] };
  T.handMod = ['| Модальность | Проба над знаком | Рисунок (штрих : пробел) |', '|---|---|---|', '| реалис | нет пробы | — |',
    ...Object.entries(MN).map(([k, [n, d]]) => `| ${n} | ${d} | ${MOD_DASH[k].join(' : ')} |`)].join('\n');
}
// Введение и подробности грамматики (2.6): один источник со страницей — src/data/intro.js и grammar.js.
// Вставляются без замены десятичной точки (ключи txt_*): в них ссылки на параграфы.
{
  const { INTRO, PAGE_URL } = await import('../../src/data/intro.js');
  const G = await import('../../src/data/grammar.js');
  const md = [];
  md.push(`Это введение к языку. Живая страница — [«Хромалангва — холст»](${PAGE_URL}): там каждое высказывание отсюда можно собрать, повернуть лентой, прочесть гравюрой или скорописью; во вкладке [«Грамматика»](${PAGE_URL}#grammar) — все категории с образчиками.`);
  for (const s of INTRO) {
    md.push(`### ${s.title}`);
    for (const p of s.paras || []) md.push(p);
    if (s.list) md.push(s.list.map((x) => '- ' + x).join('\n'));
    if (s.example) {
      md.push('`' + s.example.text + '`');
      md.push(['| Что видно | Что значит |', '|---|---|', ...s.example.parts.map(([a, b]) => `| ${a} | ${b} |`)].join('\n'));
    }
    if (s.cases) for (const c of s.cases) md.push(`**${c.ru}**\n\n` + ['| Запись | Что на листе |', '|---|---|', ...c.variants.map(([a, b]) => `| \`${a}\` | ${b} |`)].join('\n'));
  }
  T.txt_intro = md.join('\n\n');
  for (const sec of [...G.FIELD_PART, ...G.SENTENCE_PART]) {
    if (!sec.more) continue;
    T['txt_g_' + sec.id] = '**Подробнее.** ' + sec.more.join('\n\n') + `\n\n*На странице: [«Грамматика» → ${sec.title}](${PAGE_URL}#grammar/${sec.id}).*`;
  }
}
// тетрахромат (2.7): ближайшие корни по строкам и метамеры экрана
{ const fr=(x)=>f2(x).replace('.',',');
  T.tetra=['| Пара тел (реалис, ступень 1) | ΔS трихромата | ΔS тетрахромата |','|---|---|---|',...tetraTable().filter((_,i)=>i%3===0).map(p=>`| ${p.text} | ${fr(p.tri)} | ${fr(p.tetra)} |`)].join('\n');
  T.tetra_meta=['| Монохроматический свет и его копия на экране | ΔS трихромата | ΔS тетрахромата |','|---|---|---|',...[470,530,560,580,600].map(l=>{const m=screenMetamer(l);return `| ${l} нм | ${fr(m.tri)} | ${fr(m.tetra)} |`})].join('\n');
  T.txt_tetra_peaks=`S ${PEAKS.S}, M ${PEAKS.M}, M′ ${PEAKS.Mp}, L ${PEAKS.L} нм`; }
export default T;

