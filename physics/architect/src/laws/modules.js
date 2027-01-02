// Каталог законов физических профилей: то, что действительно считает такт (§4.2, §8.4). Включённость следует из параметров.
import { PROFILES, diag } from './params.js';
import { compose } from './compose.js';
import { NET_PARAMS } from './params-net.js';
import { PARADIGMS, warningsOf } from '../paradigms/index.js';
import { NET_METRICS } from '../history/metrics-net.js';
import { EXOTIC, NEST } from './params-r6.js';
import { ruleOf } from '../systems/declared.js';
import { VARS, unitText } from './expr.js';

/** still — поле есть и без пишущего закона: при выключенном климате температура планеты просто не меняется. */
const now = unit => ({ unit, from: 'now' });
const has =
  (...names) =>
  w =>
    names.every(n => PROFILES[w.profile].params.includes(n));
const on = name => w => w.params[name] === 'on';

/** active(w) — действует ли закон в таком мире; tests — контрольные опыты. */
const NET_TESTS = {
  idealism: 'T28 Идеализм',
  panpsychism: 'T28 Панпсихизм',
  process: 'T28 Процесс',
  information: 'T28 Информация',
  emergentism: 'T28 Эмерджентизм',
  holography: 'T28 Голография',
  twolevel: 'двухуровневая система: формула и отказ',
  agent: '§8.4 Агент',
};
const KINDS_OF_NET = Object.keys(PARADIGMS).map(id => 'net.' + id),
  BODIED = ['gravity', 'motion', 'contacts', 'climate', 'life', 'society', 'scale'];
const LIST = [
  {
    id: 'gravity',
    label: 'Тяготение',
    phase: 'dynamics',
    active: has('epsilon'),
    provides: ['поле сил'],
    reads: { положение: 'L', масса: 'M' },
    writes: { ускорение: 'L/T²' },
    parameters: ['G', 'epsilon', 'method', 'theta'],
    observables: ['distance', 'e', 'drift'],
    tests: ['T09', 'T10', 'T13'],
  },
  {
    id: 'kicks',
    label: 'Случайные импульсы',
    phase: 'dynamics',
    active: w => w.params.noiseSigma > 0,
    writes: { скорость: 'L/T', 'внешний счёт': 'M·L²/T²' },
    reads: { масса: 'M' },
    parameters: ['noiseSigma'],
    observables: ['drift'],
    tests: ['работа толчков и правок учтена отдельно'],
  },
  {
    id: 'motion',
    label: 'Движение',
    phase: 'dynamics',
    active: has('epsilon'),
    requires: ['поле сил'],
    reads: { ускорение: now('L/T²') },
    writes: { положение: 'L', скорость: 'L/T' },
    parameters: [],
    observables: ['speed'],
    tests: ['T13'],
  },
  {
    id: 'contacts',
    label: 'Столкновения и захват',
    phase: 'contacts',
    active: has('contact'),
    reads: { положение: now('L'), скорость: now('L/T') },
    writes: { масса: 'M', скорость: 'L/T', тепло: 'M·L²/T²' },
    parameters: ['contact', 'ejectFraction', 'horizon'],
    observables: ['mass'],
    tests: ['T18'],
  },
  {
    id: 'stars',
    label: 'Эволюция звёзд',
    phase: 'matter',
    active: on('evolution'),
    reads: { масса: now('M') },
    writes: { масса: 'M', светимость: 'L☉', газ: 'M' },
    provides: ['свет'],
    parameters: ['tau0', 'starRadius', 'collapse'],
    observables: ['luminosity', 'fuel'],
    tests: ['T15', 'T16'],
  },
  {
    id: 'gas',
    label: 'Газ и рождение звёзд',
    phase: 'matter',
    active: has('gasCooling'),
    reads: { масса: now('M') },
    writes: { масса: 'M', газ: 'M' },
    parameters: ['gasCooling', 'gasCold', 'gasDense', 'formTime', 'formShare'],
    observables: ['gas'],
    tests: ['облако остывает и связывает заявленную долю массы'],
  },
  {
    id: 'galaxies',
    label: 'Встречи галактик',
    phase: 'matter',
    active: has('galaxyDrag'),
    reads: { положение: now('L'), газ: 'M' },
    writes: { скорость: 'L/T', газ: 'M', звёзды: 'M', тепло: 'M·L²/T²' },
    parameters: ['galaxyDrag', 'galaxyStrip', 'galaxyTide', 'mergeTime'],
    observables: ['gas'],
    tests: ['T19'],
  },
  {
    id: 'climate',
    label: 'Климат планет',
    phase: 'climate',
    active: on('climate'),
    reads: { положение: now('L'), светимость: 'L☉' },
    writes: { температура: 'K' },
    parameters: ['eclipses'],
    observables: ['temperature', 'spread', 'flux'],
    tests: ['T17'],
  },
  {
    id: 'life',
    label: 'Жизнь',
    phase: 'life',
    active: w => has('life')(w) && w.params.life !== 'off',
    reads: { температура: { ...now('K'), still: true }, светимость: 'L☉' },
    writes: { особи: 'особей', сырьё: 'сырья', отходы: 'сырья' },
    provides: ['среда'],
    parameters: [
      'life',
      'ecoStep',
      'originMode',
      'lambda0',
      'originTime',
      'lifeCapacity',
      'mutation',
      'wasteRate',
      'wasteLimit',
      'recycle',
      'airFeedback',
      'flashLimit',
      'divisionTime',
      'mindLevel',
      'mindRate',
    ],
    observables: ['population', 'lines', 'diversity', 'births', 'vanished', 'lifeEnergy', 'waste'],
    tests: ['T25'],
  },
  {
    id: 'minds',
    label: 'Субъекты',
    phase: 'minds',
    active: w => has('joinAt')(w) && !!w.minds,
    reads: { субъекты: 'субъектов' },
    writes: { субъекты: 'субъектов' },
    parameters: ['joinAt', 'joinTime', 'partAt', 'partTime', 'memoryPolicy'],
    observables: ['subjects', 'sameBody', 'sameCause', 'sameMemory', 'mindChanges'],
    tests: ['T26'],
  },
  {
    id: 'society',
    label: 'Общества',
    phase: 'society',
    active: on('society'),
    reads: { температура: { ...now('K'), still: true }, положение: now('L') },
    writes: { люди: 'человек', записи: 'записей' },
    parameters: [
      'society',
      'planStep',
      'instrumentNoise',
      'probeSpeed',
      'probeRange',
      'chaseSpeed',
      'groupWatch',
      'watchAt',
      'watchTime',
      'watchFlow',
      'shelterTime',
      'frontLimit',
      'groupCapacity',
      'orbitSurvey',
    ],
    observables: ['people', 'records', 'claimsTested', 'missPrediction', 'knowledgeDelay'],
    tests: ['T27'],
  },
  {
    id: 'exotic',
    label: 'Другие носители',
    phase: 'exotic',
    active: on('exotic'),
    reads: { положение: now('L'), светимость: 'L☉' },
    writes: { формы: 'порядка' },
    parameters: EXOTIC,
    observables: ['formsAlive', 'formsOrder', 'formsCharge'],
    tests: ['§9.4: формы'],
  },
  {
    id: 'nested',
    label: 'Вложенные миры',
    phase: 'nested',
    active: w => on('nesting')(w) && on('society')(w),
    requires: ['society'],
    reads: { люди: now('человек') },
    writes: { 'шаги потомка': 'операций' },
    parameters: NEST,
    observables: ['nestTime', 'nestEnergy', 'nestPaid', 'nestFlow'],
    tests: ['T33'],
  },
  {
    id: 'signals',
    label: 'Сигналы и приборы',
    phase: 'signals',
    active: has('c', 'epsilon'),
    reads: { положение: now('L') },
    writes: { показания: 'отклик' },
    parameters: ['c'],
    observables: [],
    tests: ['компактное слияние даёт один сигнал каждому прибору с задержкой d/c'],
  },
  {
    id: 'scale',
    label: 'Расширение',
    phase: 'space',
    active: has('expansion'),
    provides: ['масштаб'],
    reads: { масштаб: 'доля' },
    writes: { масштаб: 'доля' },
    parameters: [
      'expansion',
      'expP',
      't0',
      'hubble',
      'cycB',
      'cycP',
      'cycPhase',
      'inflH',
      'inflN',
      'inflExit',
      'omegaM',
      'omegaR',
    ],
    observables: ['lnScale', 'hubble', 'separation'],
    tests: ['T20'],
  },
  {
    id: 'background',
    label: 'Фон вещества',
    phase: 'space',
    active: has('rho0'),
    requires: ['масштаб'],
    reads: { масштаб: now('доля') },
    writes: { вещество: 'M', фон: 'K' },
    parameters: ['source', 'rho0', 'temp0', 'inflHeat'],
    observables: ['density', 'background', 'comoving'],
    tests: ['стационарный мир: плотность и источник'],
  },
  {
    id: 'branes',
    label: 'Пара слоёв',
    phase: 'space',
    active: on('branes'),
    reads: { слои: 'M' },
    writes: { слои: 'M' },
    parameters: ['branes', 'braneSpeed', 'braneTouch', 'braneShare', 'braneBounce', 'branePull'],
    observables: ['braneGap', 'braneA', 'braneB', 'braneTouches'],
    tests: ['T28 браны'],
  },
  {
    id: 'quantum',
    label: 'Квантовая геометрия',
    phase: 'space',
    active: on('quantum'),
    reads: { геометрия: 'состояний' },
    writes: { геометрия: 'состояний' },
    parameters: ['quantum', 'quantumTime', 'quantumCopies'],
    observables: ['quantumState', 'quantumSpread', 'quantumJumps'],
    tests: ['T28 квантовая космология'],
  },
  {
    id: 'portals',
    label: 'Червоточины',
    phase: 'portals',
    active: w => !!w.structures?.gates.length,
    reads: { положение: now('L') },
    writes: { 'груз в пути': 'M', скорость: 'L/T' },
    parameters: [],
    observables: [],
    tests: ['T29'],
  },
  {
    id: 'zones',
    label: 'Местные законы',
    phase: 'dynamics',
    active: w => !!w.structures?.zones.length,
    reads: { положение: 'L' },
    writes: { скорость: 'L/T', 'внешний счёт': 'M·L²/T²' },
    parameters: [],
    observables: ['drift'],
    tests: ['местный закон: энергия и импульс во внешнем счёте'],
  },
  {
    id: 'strings',
    label: 'Космические струны',
    phase: 'dynamics',
    active: w => !!w.structures?.strings.some(s => s.mode === 'active'),
    reads: { положение: 'L' },
    writes: { ускорение: 'L/T²' },
    parameters: ['G'],
    observables: ['drift'],
    tests: ['§6.3 струна'],
  },
  {
    id: 'structure',
    label: 'Возникновение структуры',
    phase: 'matter',
    active: on('structure'),
    requires: ['масштаб', 'background'],
    reads: { масштаб: now('доля'), фон: now('K') },
    writes: { вещество: 'M', гало: 'M' },
    parameters: [
      'coolRate',
      'haloDense',
      'haloCold',
      'haloTime',
      'haloShare',
      'cloudTime',
      'cloudMass',
      'starPart',
      'planetTime',
      'planetShare',
      'starLife',
      'starEject',
    ],
    observables: ['haloes', 'starsBorn', 'contrast', 'entropy'],
    tests: ['одно сгущение порождает гало'],
  },
  ...Object.entries(PARADIGMS).map(([id, P]) => ({
    id: 'net.' + id,
    label: P.label,
    phase: 'net',
    conflicts: [...KINDS_OF_NET.filter(k => k !== 'net.' + id), ...BODIED],
    active: w => w.params.paradigm === id,
    reads: { узлы: 'состояний' },
    writes: { узлы: 'состояний', записи: 'записей' },
    parameters: [
      'paradigm',
      ...Object.keys(NET_PARAMS).filter(k => [NET_PARAMS[k].needs?.[1]].flat().includes(id)),
      ...(id === 'panpsychism' ? ['joinAt', 'joinTime', 'partAt', 'partTime', 'memoryPolicy'] : []),
    ],
    observables: Object.keys(NET_METRICS).filter(k => NET_METRICS[k].net === id),
    tests: [NET_TESTS[id]],
  })),
  {
    id: 'channels',
    label: 'Каналы между областями',
    phase: 'channels',
    active: has('expansion'),
    requires: ['масштаб'],
    reads: { масштаб: now('доля') },
    writes: { посылки: 'M' },
    parameters: ['c'],
    observables: [],
    tests: ['T21'],
  },
];
/** Полное объявление: пустые списки названы явно — «ничего не требует», а не «забыли указать». */
/** Статус описания (§1.2): чему в законе можно верить. Рисунок, который ни на что не действует, — «визуальный эффект»; такие законом не числятся. */
const STATUS = {
  model: 'расчётная модель',
  game: 'игровое приближение',
  author: 'авторская формализация',
  guess: 'спекулятивное правило',
};
const STATUS_OF = {
  gravity: 'model',
  kicks: 'model',
  motion: 'model',
  signals: 'model',
  scale: 'model',
  background: 'model',
  'net.twolevel': 'model',
  minds: 'author',
  exotic: 'author',
  branes: 'guess',
  quantum: 'guess',
  portals: 'guess',
  zones: 'guess',
  strings: 'guess',
  channels: 'guess',
};
export const MODULES = LIST.map(m => ({
  requires: [],
  provides: [],
  conflicts: [],
  status: STATUS[STATUS_OF[m.id] ?? (m.id.startsWith('net.') ? 'author' : 'game')],
  ...m,
}));
/** Как складываются вклады нескольких законов в одно поле. */
export const MERGES = {
  масса: 'переносы складываются, сумма по миру постоянна',
  скорость: 'приращения складываются по порядку фаз',
  газ: 'переносы складываются',
  тепло: 'складывается',
  вещество: 'переносы складываются',
  ускорение: 'вклады полей складываются',
  'внешний счёт': 'складывается',
};

const FIELD = { m: 'масса', r: 'радиус', heat: 'тепло', x: 'положение', v: 'скорость', temperature: 'температура' };
/** Законы из файла входят в состав наравне со встроенными: что читают, что пишут, цена и версия. */
export const declaredModules = w =>
  (w.laws ?? []).map(({ def, hash }) => {
    const r = ruleOf(def),
      fields = r.reads.map(k => k.replace('other.', '')).filter(k => FIELD[k]);
    return {
      id: `file.${def.id}`,
      label: def.title,
      phase: 'dynamics',
      declared: true,
      version: def.version,
      hash,
      nodes: r.nodes,
      reads: Object.fromEntries(fields.map(k => [FIELD[k], unitText(VARS[k].d) || 'доля'])),
      writes: Object.fromEntries(r.writes.map(x => (x.to === 'heating' ? ['тепло', 'M·L²/T²'] : ['скорость', 'L/T']))),
      parameters: [],
      observables: ['drift'],
      tests: [],
    };
  });

/** Действующие законы мира и их проверка. extra — добавленные автором модули. */
export function lawsOf(w, extra = []) {
  const list = [...MODULES.filter(m => m.active(w)), ...declaredModules(w), ...extra],
    r = compose(list, { merges: MERGES }),
    ds = r.diagnostics.slice();
  // предупреждения о сочетаниях, которые счёт выдержит, но опыт обессмыслят
  if (w.params.climate === 'on' && w.params.evolution !== 'on')
    ds.push(
      diag('pair.light', 'params.evolution', 'Звёзды светят, но не стареют: светимость постоянна.', undefined, 'info')
    );
  if (w.params.life !== undefined && w.params.life !== 'off' && w.params.climate !== 'on')
    ds.push(
      diag(
        'pair.life',
        'params.climate',
        'Климат выключен: температура и свет на планетах не меняются, жизнь не получит энергии.',
        'Включите климат.',
        'warning'
      )
    );
  if (w.params.life === 'script')
    ds.push(
      diag(
        'pair.script',
        'params.life',
        'Учебная лестница: стадии наступают по расписанию. Это не опыт о возникновении.',
        undefined,
        'info'
      )
    );
  if (w.params.partAt > w.params.joinAt)
    ds.push(
      diag(
        'pair.minds',
        'params.partAt',
        'Порог распада выше порога объединения: связь между ними будет и соединять, и разделять.',
        'Сделайте порог распада не выше порога объединения.'
      )
    );
  if (w.params.structure === 'on' && w.params.G === 0)
    ds.push(diag('pair.gravity', 'params.G', 'При G = 0 сгущения не растут.', 'Задайте G больше нуля.', 'warning'));
  if (w.params.structure === 'on' && w.params.coolRate === 0)
    ds.push(diag('pair.cooling', 'params.coolRate', 'Без охлаждения газ не свяжется в гало.', undefined, 'warning'));
  if (w.net) ds.push(...warningsOf(w));
  return { list, order: r.order, edges: r.edges, diagnostics: ds, ok: r.ok };
}
