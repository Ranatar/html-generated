// Таблицы спецификации из данных языка. Не править руками: числа считаются.
import {deltaE, oklchToOklab, simulateOklab, oklchToHex} from '../../src/core/color.js';
import {ROOTS,ROWS,MOD,stemHue,rowCmax,layerLC as layerL,bodyLab,sectorBounds,ACHRO,SHEET_L} from '../../src/data/phonology.js';
import {ALL,canon} from '../../src/core/lexicon.js';
import {SILHOUETTES,STEP_SENSE} from '../../src/data/lexicon.js';
import fs from 'fs';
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
export default T;

