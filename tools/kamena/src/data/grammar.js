// Служебные таблицы Камены 1.1: мелодии, огранки, ориентации, оправы, соединения,
// металлы, подложки, конструкции. Поля: code — знак в нотации; name — ювелирное название;
// gloss — пометка для поморфемного глосса (Прил. C); meaning — значение; describe — слово для описи.

export const MELODIES = {
  red:  { name: 'красный', melody: 'vita', meaning: 'жизнь, агенс, 1-е лицо', hatch: 'vertical' },
  orn:  { name: 'оранжевый', melody: 'limen', meaning: 'порог, заря, переход', hatch: 'vertical-dots' },
  yel:  { name: 'жёлтый', melody: 'lumen', meaning: 'ум, свет-манифестация', hatch: 'dots' },
  grn:  { name: 'зелёный', melody: 'fio', meaning: 'становление, будущее', hatch: 'diag-dexter' },
  blu:  { name: 'синий', melody: 'lex', meaning: 'закон, даль, 3-е лицо', hatch: 'horizontal' },
  vio:  { name: 'фиолетовый', melody: 'modus', meaning: 'медиация, воздержность', hatch: 'diag-sinister' },
  wht:  { name: 'бесцветный', melody: 'esse', meaning: 'связка, бытие, истина', hatch: 'none' },
  blk:  { name: 'чёрный', melody: 'non', meaning: 'отрицание, ночь, апофатика', hatch: 'grid' },
  pnk:  { name: 'розовый', melody: 'incip', meaning: 'нежность, зачаток', hatch: 'vertical-dashed' },
  brn:  { name: 'коричневый', melody: 'humus', meaning: 'хтоника, память, прошлое', hatch: 'diag-cross' },
  smk:  { name: 'дымчатый', melody: 'umbra', meaning: 'затенённое, полусон', hatch: 'horizontal-dots' },
  irid: { name: 'иризирующий', melody: 'labi', meaning: 'многозначность, ирреалис', hatch: 'wavy' },
};

export const CUTS = {
  cab: { name: 'кабошон', pos: 'имя', aspect: 'стативный', gloss: 'СТАТ', describe: 'кабошоном' },
  bri: { name: 'бриллиантовая', pos: 'предикат', aspect: 'событийный', gloss: 'СОБ', describe: 'бриллиантовой огранки' },
  stp: { name: 'ступенчатая', pos: 'пропозиция', aspect: 'аорист', gloss: 'ПРОП', describe: 'ступенчатой огранки' },
  ros: { name: '«роза»', pos: 'цитата', aspect: 'ретроспективный', gloss: 'ЦИТ', describe: 'огранки «роза»' },
  raw: { name: 'необработанный', pos: 'инфинитив / звательное', aspect: '—', gloss: 'ВОК', describe: 'необработанный' },
  int: { name: 'интальо', pos: 'металанг −', aspect: '—', gloss: 'МЕТА−', describe: 'с врезанным знаком' },
  cam: { name: 'камея', pos: 'металанг +', aspect: '—', gloss: 'МЕТА+', describe: 'с выпуклым знаком' },
  bea: { name: 'бусина', pos: 'клитика', aspect: '—', gloss: 'КЛИТ', describe: 'бусиной' },
  fac: { name: 'фасет', pos: 'предикат (немарк.)', aspect: '—', gloss: 'ПРЕД', describe: 'фасетом' },
};

export const ORIENTS = {
  '↑': { name: 'площадкой вверх', meaning: 'утверждение', gloss: '' },
  '↓': { name: 'калеттой вверх', meaning: 'ирония или вопрос', gloss: 'ИРОН' },
  '≈': { name: 'в дрожащей оправе', meaning: 'модус возможного; снимает нагрузку', gloss: 'ПОТ' },
  '↺a': { name: 'повёрнут по оси a', meaning: 'прочтение a', gloss: '↺a' },
  '↺b': { name: 'повёрнут по оси b', meaning: 'прочтение b', gloss: '↺b' },
  '↺c': { name: 'повёрнут по оси c', meaning: 'прочтение c', gloss: '↺c' },
};

export const SETTINGS = {
  bez: { name: 'глухая', meaning: 'определённость, тема, номинатив', gloss: 'ОПРЕД', describe: 'в глухой оправе', case: 'nom' },
  pra: { name: 'крапановая', meaning: 'неопределённость, рема, фокус', gloss: 'ФОК', describe: 'в крапанах', case: 'nom' },
  pav: { name: 'паве', meaning: 'фон, данное, множественность', gloss: 'ФОН', describe: 'утопленный паве', case: 'nom' },
  chn: { name: 'канальная', meaning: 'связанный составляющий, именная группа', gloss: 'ГР', describe: 'в канале', case: 'acc' },
  ten: { name: 'напряжённая', meaning: 'спорное, парадокс', gloss: 'ПАРАД', describe: 'в напряжённой оправе', case: 'nom' },
  flu: { name: 'заглублённая', meaning: 'пресуппозиция, пациенс', gloss: 'АКК', describe: 'заглублённый вровень', case: 'acc' },
  wir: { name: 'проволочная обмотка', meaning: 'квалификация, атрибут, генитив', gloss: 'ГЕН', describe: 'в проволочной обмотке', case: 'gen' },
};

export const JOINS = {
  '=': { name: 'жёсткая пайка', meaning: '«и», необходимость', gloss: 'НЕОБХ', word: 'и необходимо', describe: 'спаянный с' },
  '~': { name: 'гибкая цепь', meaning: '«или», контингентность', gloss: 'СОЧ', word: 'или', describe: 'на цепочке с' },
  '-': { name: 'проволочная привязка', meaning: 'подчинение, «который»', gloss: 'ПОДЧ', word: 'которое', describe: 'привязанный проволокой к' },
  '⋈': { name: 'шарнир', meaning: 'уступка, «хотя»', gloss: 'УСТ', word: 'хотя', describe: 'на шарнире с' },
  '=med': { name: 'пайка через медиум', meaning: '«посредством»', gloss: 'ИНС', word: 'посредством', describe: 'спаянный через бусину с' },
};

export const METALS = {
  Au: { name: 'золото', mood: 'индикатив', voice: 'актив', gloss: 'ИНД', tone: 'gold', describe: 'в золоте', color: '#d9a93a', hi: '#ffe38a', deep: '#8a6414' },
  Ag: { name: 'серебро', mood: 'сослагательное', voice: 'медий', gloss: 'СОСЛ', tone: 'white', describe: 'в серебре', color: '#c8ccd2', hi: '#ffffff', deep: '#7a8088' },
  Pt: { name: 'платина', mood: 'аналитический нейтралитет', voice: 'безличный', gloss: 'НЕЙТР', tone: 'white', describe: 'в платине', color: '#b8bcc0', hi: '#f2f4f6', deep: '#70747a' },
  Cu: { name: 'красное золото', mood: 'эмфатический индикатив', voice: 'актив', gloss: 'ЭМФ', tone: 'gold', describe: 'в красном золоте', color: '#c98a5a', hi: '#f2c09a', deep: '#7a4a28' },
  Ni: { name: 'чернь', mood: 'ирреалис-отрицательный', voice: 'страдательный траур', gloss: 'НЕГ', tone: 'black', describe: 'в черни', color: '#3a3a40', hi: '#8a8a94', deep: '#141418' },
  El: { name: 'электрум', mood: 'двусмысленный', voice: 'смешанный', gloss: 'ДВУСМ', tone: 'gold', describe: 'в электруме', color: '#d6c27a', hi: '#f6eab8', deep: '#8a7a3a' },
};

export const GROUNDS = {
  gold:    { name: 'золотой фон', world: 'sub specie aeternitatis', gloss: 'ГНОМ', tone: 'gold', time: 'none', describe: 'На золотом поле' },
  black:   { name: 'чёрная подложка', world: 'апофатика, тайное, контрфактическое', gloss: 'ИРР', tone: 'black', describe: 'На чёрном поле' },
  nacre:   { name: 'перламутр', world: 'наивный феноменальный индикатив', gloss: 'ФЕН', tone: 'white', describe: 'На перламутровом поле' },
  crystal: { name: 'хрустальная пластина', world: 'саморефлексия, металанг, ирония', gloss: 'РЕФЛ', tone: 'clear', describe: 'На хрустальной пластине' },
  none:    { name: 'без подложки', world: 'модус возможного, сомнение, сон', gloss: 'ПОТ', tone: 'none', describe: 'Без подложки, в воздухе' },
  wood:    { name: 'дерево', world: 'смертное, тварное', gloss: 'ТВАР', tone: 'brown', describe: 'На деревянном поле' },
  bone:    { name: 'кость', world: 'смертное, тварное', gloss: 'ТВАР', tone: 'white', describe: 'На костяном поле' },
  mirror:  { name: 'зеркало', world: 'обращение к адресату, второе лицо', gloss: '2', tone: 'mirror', describe: 'На зеркале' },
  enamel:  { name: 'эмаль', world: 'по цвету эмали (§7.2)', gloss: 'ЭМ', tone: 'color', describe: 'На эмалевом поле' },
};

// Эмалевое поле (с версии 1.4, §7.2): цвет поля — геральдическая тинктура; мир задаётся полем мелодии.
// fem/gen — формы прилагательного для «синяя эмаль» / «на поле синей эмали»; fill — цвет поля на рисунке.
export const ENAMELS = {
  red:  { fem: 'красная', gen: 'красной', world: 'страстное, жертвенное: сказано кровью', gloss: 'СТРАСТ', prefix: 'Всем сердцем: ', fill: '#9a2230' },
  orn:  { fem: 'оранжевая', gen: 'оранжевой', world: 'рассветное, пороговое: накануне', gloss: 'КАНУН', prefix: 'Накануне: ', fill: '#c8641e' },
  yel:  { fem: 'жёлтая', gen: 'жёлтой', world: 'просвещённое: явленное уму', gloss: 'ЯВЛ', prefix: 'Ясно: ', fill: '#d8a422', tone: 'gold' },
  grn:  { fem: 'зелёная', gen: 'зелёной', world: 'чаемое: надежда, обетование', gloss: 'ЧАЯН', prefix: 'Чаемо: ', fill: '#1f7a50' },
  blu:  { fem: 'синяя', gen: 'синей', world: 'должное: норма, «как должно быть» (деонтический мир)', gloss: 'ДОЛЖ', prefix: 'Как должно: ', fill: '#1b2b64' },
  vio:  { fem: 'фиолетовая', gen: 'фиолетовой', world: 'обрядовое: литургическое, воздержное', gloss: 'ОБРЯД', prefix: 'По обряду: ', fill: '#4e2470' },
  wht:  { fem: 'белая', gen: 'белой', world: 'чистое: невинное, нетронутое', gloss: 'ЧИСТ', prefix: 'Чисто: ', fill: '#ece8e0', tone: 'white' },
  blk:  { fem: 'чёрная', gen: 'чёрной', world: 'траурное: скорбь', gloss: 'СКОРБ', prefix: 'Скорбно: ', fill: '#141418', tone: 'black' },
  pnk:  { fem: 'розовая', gen: 'розовой', world: 'нежное: интимное, детское', gloss: 'НЕЖ', prefix: 'Нежно: ', fill: '#e3a0b2' },
  brn:  { fem: 'коричневая', gen: 'коричневой', world: 'родовое: земля, память рода', gloss: 'РОД', prefix: 'По роду: ', fill: '#6b4528' },
  smk:  { fem: 'дымчатая', gen: 'дымчатой', world: 'сумеречное: полусон', gloss: 'СУМ', prefix: 'В сумерках: ', fill: '#6a6460' },
  irid: { fem: 'переливчатая', gen: 'переливчатой', world: 'многозначное: переливается смыслами', gloss: 'ПЕРЕЛ', prefix: 'Двояко: ', fill: '#5a7aa8' },
};

// Подложка рамки с учётом цвета эмали: { name, world, gloss, tone, describe }.
export function groundOf(f) {
  const g = GROUNDS[f.ground];
  if (f.ground !== 'enamel') return g;
  const e = ENAMELS[f.groundColor] || ENAMELS.blu;
  return Object.assign({}, g, { name: e.fem + ' эмаль', world: e.world, gloss: e.gloss, tone: e.tone || 'color', describe: `На поле ${e.gen} эмали`, prefix: e.prefix });
}
export const GROUND_SYNONYMS = { jet: 'black', '—': 'none', '-': 'none', 'crystal-plate': 'crystal' };

// Металл «растворяется» на подложке того же тона (§6.5).
// Золото на золотом фоне — окладное исключение: золотой фон иконы и золотой оклад не сливаются.
export function dissolves(metal, ground, groundColor) {
  const m = METALS[metal], g = ground === 'enamel' ? groundOf({ ground, groundColor }) : GROUNDS[ground];
  if (!m || !g) return false;
  if (m.tone === 'white' && g.tone === 'white') return true;
  if (ground === 'enamel' && m.tone === 'gold' && g.tone === 'gold') return true;  // золото на жёлтой эмали: окладного исключения нет
  if (m.tone === 'black' && g.tone === 'black') return true;
  return false;
}

export const GEOMETRIES = {
  line:     { name: 'линия', op: '·', construction: 'предложение, последовательность' },
  stack:    { name: 'вертикаль', op: '⇑', construction: 'иерархия от имманентного к трансцендентному' },
  spiral:   { name: 'спираль', op: '↝', construction: 'генезис, разворачивание' },
  rosette:  { name: 'розетка', op: '⊙', construction: 'определение' },
  axial:    { name: 'ось', op: '∣', construction: 'оппозиция и синтез' },
  ring:     { name: 'замкнутое кольцо', op: '◯', construction: 'максима, цикл' },
  ringOpen: { name: 'открытое кольцо', op: '◡', construction: 'незавершённое; вопрос' },
  pave:     { name: 'паве', op: '▦', construction: 'множественное' },
  inlay:    { name: 'гнездо', op: '⊚', construction: 'вмещение: вставка внутри носителя' },
};

export const ITEMS = {
  pendant:   { name: 'подвеска', illoc: 'утверждение, носимое при себе' },
  ring:      { name: 'кольцо', illoc: 'перформатив: обет, «да», связывание' },
  signet:    { name: 'перстень-печатка', illoc: 'юридический акт, удостоверение' },
  crown:     { name: 'корона / диадема', illoc: 'декрет, суверенное установление' },
  reliquary: { name: 'реликварий', illoc: 'цитата сакрального' },
  brooch:    { name: 'брошь', illoc: 'элегия, поминовение' },
  necklace:  { name: 'ожерелье', illoc: 'развёрнутое высказывание, период' },
  fibula:    { name: 'фибула', illoc: 'скрепление, договор, «итак»' },
  earrings:  { name: 'серьги', illoc: 'диалог, антифон, двойственное' },
};

export const WEAR = {
  chest:  { name: 'на груди', meaning: 'исповедальное, 1-е лицо' },
  brow:   { name: 'на лбу', meaning: 'ноэтическое, надличное' },
  finger: { name: 'на пальце', meaning: 'актовое' },
  wrist:  { name: 'на запястье', meaning: 'деятельное, инструментальное' },
  nape:   { name: 'на шее сзади', meaning: 'служебное, пунктуационное' },
};

export const CASES = {
  velvet: { name: 'бархатный футляр', meaning: 'сокровенное: для одного, хранимое', describe: 'в бархатном футляре' },
  casket: { name: 'ларец', meaning: 'завещаемое: для потомков, наследуемое', describe: 'в ларце' },
  vitrine: { name: 'витрина', meaning: 'выставленное: для всех, показываемое', describe: 'под стеклом витрины' },
};

export const MARSHAL = {
  impale: { name: 'рассечение', sign: '‖', meaning: 'союз, договор: два высказывания равного права' },
  quarter: { name: 'четверочастие', sign: '⊞', meaning: 'родословная формул: первая четверть наследует остальные' },
  pretence: { name: 'щиток претензии', sign: '⊡', meaning: 'высказывание внутри высказывания: притязание' },
};

export const ANCHORS = { '↥': 'ушко (верх)', '⟐': 'замок (начало строки)' };
export const TERMINATORS = { '⟐': 'замок (граница высказывания)', '!': 'капля (восклицание)' };

export const DIALECTS = {
  north:    { name: 'Северная', note: 'элегическое и апофатическое' },
  east:     { name: 'Восточная', note: 'космологическое, орнаментально-письменное' },
  south:    { name: 'Южная', note: 'аподиктическое, торжественное' },
  mainland: { name: 'Материковая (кварцевая)', note: 'обыденный регистр, паратаксис' },
};

export const LUSTER_REGISTER = {
  adamantine: 'высокий, аподиктический', vitreous: 'нейтральный', silky: 'лирический', waxy: 'смиренный, обыденный',
  pearly: 'интимный, элегический', metallic: 'резкий, императивный', resinous: 'смиренный, обыденный',
};

// Сокращения глосс (Прил. C и дополнения 1.1).
export const GLOSS_ABBR = {
  ВНУТР: 'вставка в гнезде камня-носителя (⊚, §5.8)',
  СТАТ: 'стативный вид', СОБ: 'событийный (перфектив)', ПРОП: 'пропозициональный аорист', ЦИТ: 'цитатный', ОПРЕД: 'определённость',
  НЕОПР: 'неопределённость', ФОК: 'фокус/рема', ТЕМА: 'тема', НЕГ: 'отрицание', Q: 'вопрос', ИРР: 'ирреалис', ГНОМ: 'гномический/вечностный',
  ПРОШ: 'прошедшее', НАСТ: 'настоящее', БУД: 'будущее', КОНТ: 'континуальный', ИНД: 'индикатив', СОСЛ: 'сослагательное',
  НЕОБХ: 'необходимость', СОЧ: 'сочинение', ПОДЧ: 'подчинение', МН: 'множественное', ДВ: 'двойственное', ИТЕР: 'итератив',
  ВОК: 'вокатив', НОМ: 'номинатив', АКК: 'аккузатив', ГЕН: 'генитив', ДАТ: 'датив', АБЛ: 'аблатив', ИНС: 'инструменталис',
  МЕДИ: 'медиатор/порог', ФОН: 'фон, данное', ГР: 'именная группа', ПАРАД: 'спорное, парадокс', ИРОН: 'ирония/вопрос',
  ПОТ: 'потенциалис', УСТ: 'уступка', 'МЕТА+': 'металанг утверждающий', 'МЕТА−': 'металанг отрицающий', КЛИТ: 'клитика',
  ПРЕД: 'немаркированный предикат', ЭМФ: 'эмфаза', НЕЙТР: 'аналитический нейтралитет', ДВУСМ: 'двусмысленный модус',
  ФЕН: 'феноменальный индикатив', РЕФЛ: 'саморефлексия', ТВАР: 'тварный регистр', '2': 'второе лицо', 'Q-ЗАГ': 'изделие для расспросов',
  АНАФ: 'анафора', ЦИКЛ: 'цикл', ХИАЗМ: 'перемена цветов: корень в огласовке противоположного края',
};

// глоссы эмалевых миров (§7.2)
for (const e of Object.values(ENAMELS)) GLOSS_ABBR[e.gloss] = 'эмалевое поле: ' + e.world;
GLOSS_ABBR.ЭМ = 'эмалевое поле (§7.2)';
