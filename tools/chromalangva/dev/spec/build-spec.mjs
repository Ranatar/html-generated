// Сборка спецификации «Хромалангва» из исходника и данных языка.
// Готовый файл кладётся в Synthesises-of-concepts как essays/chromalang_system.md.
import fs from 'fs';
import {ROWS,MOD,SHEET_L,layerLC as layerL,rowCmax,ROOTS} from '../../src/data/phonology.js';
import {oklchToOklab,deltaE} from '../../src/core/color.js';
import T from './tables.mjs';
import {fileURLToPath} from 'url';
import path from 'path';
const here=path.dirname(fileURLToPath(import.meta.url));
const labs=ROOTS.map(r=>{const {L}=layerL(r.id);return oklchToOklab([L,rowCmax(r.id,L),r.h])});
let lm=9;for(let i=0;i<8;i++)for(let j=i+1;j<8;j++)lm=Math.min(lm,deltaE(labs[i],labs[j]));
const comma=x=>String(x).replace('.',',');
const V={SHEET_L:comma(SHEET_L),ROW_abs:comma(ROWS.abs),ROW_neu:comma(ROWS.neu),ROW_con:comma(ROWS.con),CON_SHEET:comma((ROWS.con-SHEET_L).toFixed(2)),LAYER_MIN:comma(lm.toFixed(2))};
for(const [k,v] of Object.entries(MOD))V['MOD_'+k]=comma(v);
let s=fs.readFileSync(path.join(here,'chromalang_system.src.md'),'utf8');
const ru=t=>t.split('`').map((x,i)=>i%2?x:x.replace(/(\d)\.(\d)/g,'$1,$2')).join('`');
s=s.replace(/\{\{T\.(\w+)\}\}/g,(_,k)=>{if(!(k in T))throw new Error('нет таблицы '+k);return k.startsWith('txt_')?T[k]:ru(T[k])});
s=s.replace(/\{\{(\w+)\}\}/g,(_,k)=>{if(!(k in V))throw new Error('нет значения '+k);return V[k]});
// Якоря параграфов для ссылок со страницы: как их строит GitHub (строчные буквы, без знаков, пробел → дефис)
const slug=(h)=>h.trim().toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu,'').replace(/ /g,'-');
const anchors={};
for(const m of s.matchAll(/^#{2,4} (.+)$/gm)){const h=m[1];const n=/^(\d+(?:\.\d+)*)\./.exec(h)||/^Приложение ([A-D])/.exec(h)||/^(Введение)$/.exec(h);if(n&&!(n[1] in anchors))anchors[n[1]]=slug(h);}
fs.writeFileSync(path.join(here,'..','..','src','data','spec-anchors.js'),'// Якоря параграфов спецификации на GitHub. Собирается dev/spec/build-spec.mjs — не править руками.\nexport const SPEC_ANCHORS = '+JSON.stringify(anchors,null,0)+';\n');
const out=process.argv[2]||path.join(here,'out','chromalang_system.md');fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,s);console.log('спецификация собрана:',out,s.length,'знаков');
