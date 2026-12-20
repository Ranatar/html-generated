(() => {
  // src/data/lexicon.js
  var SILHOUETTES = {
    cir: { name: "круг", sense: "замкнутое, цельное, покоящееся" },
    drp: { name: "капля", sense: "стелющееся, текущее вдоль" },
    col: { name: "столп", sense: "стоящее, восходящее, прямое" },
    brn: { name: "ветвь", sense: "растущее, множащееся, родовое" },
    ray: { name: "лучи", sense: "исходящее вовне" },
    wav: { name: "волна", sense: "колеблющееся, звучащее, дышащее" },
    ang: { name: "углы", sense: "твёрдое, резкое, противостоящее" },
    rct: { name: "прямоугольник", sense: "устроенное, искусственное, правовое" }
  };
  var WORDS = [
    // ── СУЩНОСТИ (синий) ──
    ["thing", "нечто, вещь", "blu.cir", "neu", "немаркированная сущность: синее, замкнутое"],
    ["stone", "камень", "blu.ang", "con", "сущность твёрдая и резкая"],
    ["air", "воздух", "blu^2.drp", "neu", "сущность-среда, стелющаяся; без примесей — невидимая простота"],
    ["water", "вода", "blu^2.wav +acc:grn", "neu", "сущность-среда, колеблющаяся, с примесью места (заполняет)"],
    ["rain", "дождь", "blu^2.drp +spk:grn", "neu", "среда, рассыпанная по месту каплями"],
    ["sun", "солнце", "blu.ray +acc:yel", "neu", "вещь, исходящая качеством (светом)"],
    ["star", "звезда", "blu.ray +spk:yel", "neu", "вещь, исходящая вовне; качество — искрами"],
    ["food", "еда", "blu.cir +spk:red", "con", "вещь, в которую вкраплён процесс (жизни)"],
    ["book", "книга", "CONCR(knowledge)", "con", "знание, воплощённое в вещи (§8 Б)"],
    ["name", "имя", "blu.rct +acc:cyn", "neu", "устроенная вещь-сообщение"],
    ["man", "человек", "blu^3.col +acc:yel", "neu", "живое стоящее, с качеством ума"],
    ["animal", "животное", "blu^3.drp +acc:red", "neu", "живое стелющееся, с примесью движения"],
    ["fox", "лиса", "blu^3.drp +acc:red +spk:orn", "neu", "животное, крапленное отношением: существо уловок"],
    ["bird", "птица", "blu^3.drp +acc:grn", "neu", "живое стелющееся, с примесью простора"],
    ["fish", "рыба", "blu^3.wav +acc:red", "neu", "живое колеблющееся, движущееся"],
    ["tree", "дерево", "blu^3.brn +acc:grn", "neu", "живое растущее, с кроной-местом"],
    ["plant", "растение, трава", "blu^3.brn +spk:grn", "neu", "живое растущее, место — россыпью"],
    ["leaf", "лист", "blu^3.cir +acc:grn", "neu", "живое цельное, малая часть кроны"],
    ["friend", "друг", "blu^3.col +acc:mag", "neu", "человек-как-стоящее, с примесью аффекта"],
    ["enemy", "враг", "ANT(friend)", "neu", "недруг: друг, крапленный чёрным (§8 Ж)"],
    ["family", "семья", "blu^3.brn +acc:mag", "neu", "живое родовое, с аффектом; число — фактурой"],
    ["teacher", "учитель", "AGENT(teach)", "neu", "деятель учения (§8 В)"],
    ["doctor", "врач", "AGENT(heal)", "neu", "деятель лечения"],
    ["builder", "строитель", "AGENT(build)", "neu", "деятель строения"],
    ["knife", "нож", "INSTR(cut)", "con", "орудие резания (§8 Г)"],
    ["pen", "перо, ручка", "INSTR(write)", "con", "орудие письма"],
    // ── ПРОЦЕССЫ (красный) ──
    ["be", "быть, иметь место, происходить", "red.cir", "neu", "немаркированный процесс: что-то есть или случается; связкой «X есть Y» не служит (§5.12)"],
    ["live", "жить", "red.wav +acc:grn", "neu", "процесс-дыхание в месте"],
    ["stay", "оставаться", "red.cir +acc:grn", "neu", "замкнутый процесс в месте"],
    ["go", "идти, ходить", "red.drp", "neu", "процесс, текущий вдоль"],
    ["run", "бежать", "red.drp +spk:yel", "neu", "ход, вкраплённый качеством (скорости)"],
    ["fly", "лететь", "red.drp +acc:grn", "neu", "ход в просторе"],
    ["swim", "плыть", "red.wav +acc:blu", "neu", "колеблющийся процесс в сущности-среде"],
    ["rise", "вставать, восходить", "red.col", "neu", "процесс восходящий"],
    ["fall", "падать", "ANT(rise)", "neu", "противоположное восхождению"],
    ["begin", "начинать(ся)", "red.ray +acc:vio^3", "neu", "процесс, исходящий к будущему"],
    ["stop", "кончать(ся), останавливаться", "red.cir +acc:vio^2", "neu", "процесс, замкнутый в прошедшем"],
    ["think", "думать", "red.cir +acc:yel", "neu", "процесс-в-себе с качеством ума"],
    ["see", "видеть", "red.ray +acc:yel", "neu", "восприятие: процесс, исходящий к качеству"],
    ["hear", "слышать", "red.wav +acc:yel", "neu", "восприятие колебания"],
    ["speak", "говорить", "red.ray +acc:cyn", "neu", "процесс, исходящий сообщением"],
    ["sing", "петь", "red.wav +acc:cyn", "neu", "колеблющийся процесс-сообщение"],
    ["write", "писать", "red.drp +acc:cyn", "neu", "ход, оставляющий сообщение"],
    ["teach", "учить", "red.ray +acc:cyn +spk:yel", "neu", "речь, крапленная качеством ума"],
    ["heal", "лечить", "red^3.col +acc:yel", "neu", "процесс, обращённый на другого и поднимающий его качество"],
    ["build", "строить", "red.rct", "neu", "процесс устроения"],
    ["cut", "резать, рубить", "red.ang", "neu", "процесс резкий"],
    ["give", "давать", "red.drp +acc:blu", "neu", "ход, переносящий вещь"],
    ["trade", "торговать", "red^3.drp +acc:orn", "neu", "ход-отношение: обмен"],
    ["eat", "есть", "red.cir +acc:blu", "con", "процесс, замыкающий вещь в себе"],
    ["search", "искать", "red.ray +acc:grn", "neu", "процесс, исходящий по местам"],
    ["force", "заставлять", "red^3.ray +acc:orn", "neu", "процесс, исходящий отношением причины"],
    ["love", "любить", "red^2.cir +acc:mag", "neu", "процесс-в-себе, полный аффекта"],
    ["fear", "бояться", "red^2.ang +acc:mag", "neu", "процесс резкий, с аффектом"],
    ["sigh", "вздыхать", "red.wav +acc:mag", "neu", "дыхание с аффектом"],
    ["grow", "расти", "red.col +acc:grn", "neu", "восходящий процесс, занимающий место"],
    ["die", "умирать", "ANT(live)", "neu", "противоположное жизни"],
    ["fire", "огонь, гореть", "red.ray +acc:yel +spk:orn", "neu", "горение: процесс, исходящий качеством (жаром), с искрами-переходами"],
    // ── КАЧЕСТВА (жёлтый) ──
    ["quality", "такой, просто", "yel.cir", "neu", "немаркированное качество"],
    // 2.6: пары противоположностей свёрнуты в шкалы (Ифкуиль, §10.2): одно качество и мера 1–9;
    // «большой» и «маленький» — записи-сокращения той же величины на мере 7 и 3 (§3.17)
    ["size", "величина", "yel^2.cir +acc:grn", "neu", "относительное качество, занимающее место"],
    ["big", "большой", "size~7", "neu", "величина на мере 7"],
    ["small", "маленький", "size~3", "neu", "величина на мере 3"],
    ["speed", "скорость", "yel^2.drp +acc:red", "neu", "качество хода"],
    ["quick", "быстрый", "speed~7", "neu", "скорость на мере 7"],
    ["slow", "медленный", "speed~3", "neu", "скорость на мере 3"],
    ["heat", "теплота, жар", "yel.ray +acc:red", "neu", "качество, исходящее процессом: степень нагретости"],
    ["hot", "горячий", "heat~7", "neu", "теплота на мере 7"],
    ["cold", "холодный", "heat~3", "neu", "теплота на мере 3"],
    ["beautiful", "красивый", "yel.cir +acc:mag", "neu", "качество, вызывающее аффект"],
    ["clever", "умный", "yel.col +acc:cyn", "neu", "стоящее качество, принимающее сообщение"],
    ["age", "давность, возраст", "yel.cir +acc:vio^2", "neu", "качество прошедшего: сколько времени позади"],
    ["old", "старый", "age~7", "neu", "давность на мере 7"],
    ["new", "новый", "age~3", "neu", "давность на мере 3"],
    ["true", "истинный", "yel.rct", "neu", "качество устроенного: верное"],
    ["light", "свет, светлота", "yel.ray", "neu", "качество исходящее: степень освещённости"],
    ["bright", "светлый", "light~7", "neu", "светлота на мере 7"],
    ["dark", "тёмный, тьма", "light~3", "neu", "светлота на мере 3"],
    ["knowledge", "знание", "yel.rct +acc:cyn", "abs", "устроенное качество из сообщений"],
    // ── МЕСТА (зелёный) ──
    ["place", "место", "grn.cir", "neu", "немаркированное место"],
    ["space", "пространство", "grn.drp", "abs", "место протяжённое"],
    ["sky", "небо", "grn^2.drp +acc:blu^2", "neu", "среда-простор с воздухом"],
    ["forest", "лес", "grn.brn", "neu", "место растущего"],
    ["house", "дом (здание)", "grn.rct", "neu", "место устроенное"],
    ["home", "дом (родной)", "grn.rct +acc:mag", "neu", "устроенное место с аффектом"],
    ["burrow", "нора", "grn.cir +acc:blu^3", "con", "замкнутое место живого"],
    ["road", "путь, дорога", "grn^3.drp +acc:cyn", "neu", "место-передача, тянущееся"],
    ["school", "школа", "PLACE(learn)", "neu", "место учения (§8 Д)"],
    ["hospital", "больница", "PLACE(heal)", "neu", "место лечения"],
    ["market", "рынок", "PLACE(trade)", "neu", "место обмена"],
    // ── КОММУНИКАЦИЯ (бирюзовый) ──
    ["message", "весть, сообщение", "cyn.cir", "neu", "немаркированное сообщение"],
    ["word", "слово", "cyn^3.rct", "neu", "сообщение устроенное, ставшее вещью"],
    ["speech", "речь", "cyn.ray", "neu", "сообщение исходящее"],
    ["sound", "звук", "cyn^2.wav", "neu", "передача колебанием через среду"],
    ["rustle", "шорох", "cyn^2.wav +spk:grn", "neu", "звук, рассыпанный по месту"],
    ["song", "песня", "cyn.wav +acc:mag", "neu", "колеблющееся сообщение с аффектом"],
    ["sign", "знак", "cyn^3.ang", "neu", "резкое сообщение-вещь"],
    // ── ВРЕМЯ (фиолетовый: ступень = время) ──
    ["time", "время", "vio.drp +bnd:vio^2>vio^3", "abs", "протяжённое время: полоса от прошедшего к будущему"],
    ["now", "сейчас", "vio.cir +acc:vio", "neu", "точка настоящего"],
    ["yesterday", "вчера", "vio.drp +acc:vio^2", "neu", "отрезок прошедшего"],
    ["today", "сегодня", "vio.drp +acc:vio", "neu", "отрезок настоящего"],
    ["tomorrow", "завтра", "vio.drp +acc:vio^3", "neu", "отрезок будущего"],
    ["then", "затем, далее", "vio.ray +acc:vio^3", "neu", "время, исходящее к следующему"],
    ["morning", "утро, утренний", "vio.drp +acc:yel", "neu", "отрезок времени со светом"],
    ["evening", "вечер", "vio.drp +acc:mag^2", "neu", "отрезок времени с настроением"],
    ["always", "всегда", "vio.cir +bnd:vio^2>vio^3", "abs", "замкнутое время всех ступеней"],
    // видовые наречия (2.2, из видов Нового Ифкуиля)
    ["before", "прежде, раньше", "vio.ray +acc:vio^2", "neu", "время, исходящее назад, к прошедшему"],
    ["already", "уже", "vio.cir +acc:vio^2", "neu", "точка, замкнутая в прошедшем: свершилось"],
    ["imminent", "вот-вот", "vio.cir +acc:vio^3", "neu", "точка будущего вплотную к настоящему"],
    ["still", "всё ещё", "vio.drp +bnd:vio^2>vio", "neu", "полоса от прошедшего до настоящего: длится доныне"],
    ["again", "снова", "vio.wav +acc:vio^2", "neu", "колебание, возвращающее прошедшее"],
    ["finally", "наконец", "vio.ang +acc:vio^3", "neu", "резкое наступление будущего"],
    // ── ОТНОШЕНИЯ (оранжевый: садятся на связки) ──
    ["relation", "связь, отношение", "orn.cir", "neu", "немаркированное отношение"],
    ["cause", "потому что, причина", "orn.ray +acc:red", "neu", "отношение, исходящее из действия"],
    ["purpose", "чтобы, цель", "orn.ray +acc:vio^3", "neu", "отношение, исходящее к будущему"],
    ["if", "если", "orn.rct", "neu", "отношение устроенное: условие"],
    ["but", "но", "orn.ang", "neu", "отношение резкое: противопоставление"],
    ["compare", "как, подобно", "orn.cir +acc:yel", "neu", "отношение качеств"],
    ["with", "с помощью, посредством", "orn.cir +acc:blu", "neu", "отношение к вещи-средству"],
    ["own", "свой", "orn.cir +acc:mag", "neu", "отношение принадлежности, родное"],
    ["in", "в", "orn.cir +acc:grn", "neu", "отношение к вмещающему месту"],
    ["from", "из, от", "orn.drp +acc:grn", "neu", "отношение исхода из места"],
    ["to", "к, в сторону", "orn.ray +acc:grn", "neu", "отношение направления к месту"],
    ["over", "над", "orn.col", "neu", "отношение вертикали"],
    ["law", "закон", "orn.rct +acc:blu", "abs", "устроенное условие, ставшее вещью"],
    // отношения по падежам Нового Ифкуиля (2.3): участники
    ["recip", "кому", "orn.drp +acc:blu", "neu", "получатель: отношение, текущее к сущности, — передача"],
    ["benef", "для, ради", "orn.ray +acc:mag", "neu", "отношение, исходящее к чьему-то благу"],
    ["together", "вместе с", "orn.wav +acc:blu", "neu", "отношение, колеблющееся рядом с сущностью: соучастие"],
    ["about", "о, про", "orn.cir +acc:cyn", "neu", "отношение к сообщению: о чём речь"],
    // места
    ["behind", "за, позади", "orn.ang +acc:grn", "neu", "резкое отношение к месту: заслонённое"],
    ["near", "около, возле", "orn.wav +acc:grn", "neu", "отношение, колеблющееся вокруг места"],
    ["between", "между", "orn.brn +acc:grn", "neu", "отношение, ветвящееся к двум местам"],
    ["through", "через, сквозь", "orn.ray +acc:cyn", "neu", "отношение, проходящее насквозь, как передача"],
    ["along", "вдоль", "orn.drp", "neu", "отношение, стелющееся вдоль"],
    // время
    ["during", "во время", "orn.cir +acc:vio", "neu", "отношение, замкнутое на настоящем отрезке"],
    ["after", "после", "orn.drp +acc:vio^3", "neu", "отношение, текущее к последующему"],
    ["until", "до, пока не", "orn.drp +acc:vio^2", "neu", "отношение, текущее к предшествующему рубежу"],
    ["since", "с тех пор как", "orn.ray +acc:vio^2", "neu", "отношение, исходящее из прошедшего"],
    // сравнение (2.2): садятся на связку к эталону
    ["more", "больше чем", "orn^3.col +acc:yel", "neu", "отношение качеств, восходящее: превосходит эталон"],
    ["equal", "так же как", "orn^3.rct +acc:yel", "neu", "отношение качеств, устроенное как мера: равно эталону"],
    // ── АФФЕКТ (пурпурный) ──
    ["affect", "чувство", "mag.cir", "neu", "немаркированный аффект"],
    ["joy", "радость", "mag^3.ray", "neu", "аффект-порыв, исходящий вовне"],
    ["sadness", "печаль", "mag^2.drp", "neu", "аффект во времени, стелющийся"],
    ["terror", "страх", "mag.ang", "neu", "аффект резкий"],
    ["relief", "облегчение", "mag.wav", "neu", "аффект-выдох"],
    ["anger", "гнев", "mag^3.ang +acc:red", "neu", "резкий порыв с процессом"],
    ["tenderness", "нежность", "mag.cir +acc:yel", "neu", "аффект с качеством мягкости"],
    ["memory", "память, воспоминание", "mag^2.cir +acc:vio^2", "neu", "аффект, замкнутый на прошедшем"],
    // 2.7: предвзятости — отношение говорящего, ставится меткой чувства у конца строки (§3.15)
    ["irony", "ирония", "mag.wav +acc:cyn", "neu", "аффект-колебание с сообщением: сказанное значит не то"],
    ["skepticism", "скепсис", "mag^2.ang +acc:cyn", "neu", "резкий аффект к сообщению: не верится"],
    ["suspicion", "подозрение", "mag^2.ang +acc:blu", "neu", "резкий аффект к сущности: что-то с ней не так"],
    ["disdain", "пренебрежение", "mag.col", "neu", "аффект столпом: сверху вниз"],
    ["disgust", "отвращение", "mag.ang +spk:blu", "neu", "резкий аффект от сущности"],
    ["amazement", "изумление", "mag^3.brn", "neu", "аффект, разбегающийся ветвями"],
    ["admiration", "восхищение", "mag^3.col +acc:yel", "neu", "аффект столпом вверх, к качеству"],
    ["triumph", "торжество", "mag^3.col +acc:red", "neu", "аффект столпом вверх, к свершённому"],
    ["encouragement", "ободрение", "mag.ray +acc:blu", "neu", "аффект-порыв к сущности"],
    ["resignation", "смирение", "mag^2.wav +acc:vio^2", "neu", "аффект-выдох о прошедшем"],
    ["impatience", "нетерпение", "mag^3.wav +acc:vio^3", "neu", "колеблющийся аффект, рвущийся к будущему"],
    ["regret", "сожаление", "mag^2.drp +acc:red", "neu", "печаль о сделанном"],
    ["curiosity", "любопытство", "mag.brn +acc:cyn", "neu", "аффект, ветвящийся к сообщению"]
  ];
  var DERIVED = [
    ["walking", "ходьба", "ABSTR(go)", "процесс как понятие"],
    ["friendship", "дружба", "ABSTR(friend)", "дружба — друг как понятие"],
    ["life", "жизнь", "ABSTR(live)", "жить как понятие"],
    ["death", "смерть", "ABSTR(die)", "умирать как понятие"],
    ["truth", "истина", "ABSTR(true)", "истинное как понятие"],
    ["lie", "ложь", "ANT(truth)", "противоположное истине"],
    ["beauty", "красота", "ABSTR(beautiful)", "красивое как понятие"],
    ["warmth", "тепло", "ABSTR(hot)", "теплота на мере 7 как понятие"],
    ["coldness", "холод", "ABSTR(cold)", "теплота на мере 3 как понятие: не противоположность теплу, а та же шкала"],
    // 2.6: встречные основы (Ифкуиль, §10.1.1, введение): одно понятие с двух концов — от себя и к себе (§4.5)
    ["learn", "учиться", "IN(teach)", "обучение к себе"],
    ["take", "брать", "IN(give)", "передача к себе"],
    ["leave", "уходить", "OUT(go)", "перемещение от себя, прочь"],
    ["come", "приходить", "IN(go)", "перемещение к себе, сюда"],
    ["sell", "продавать", "OUT(trade)", "обмен от себя"],
    ["buy", "покупать", "IN(trade)", "обмен к себе"],
    // 2.7: обозначение (учреждённое, формальное) и версия (цель достигнута) — §4.6
    ["observe", "наблюдать", "FML(see)", "видеть по правилу, учреждённо"],
    ["dine", "трапезничать", "FML(eat)", "есть по чину"],
    ["idea", "идея", "FML(ABSTR(think))", "мысль, ставшая учреждённым понятием"],
    ["master", "выучить", "CPT(learn)", "учиться до цели"],
    ["find", "найти", "CPT(search)", "искать до цели"],
    ["reach", "дойти, достичь", "CPT(go)", "идти до цели"],
    ["cure", "вылечить", "CPT(heal)", "лечить до цели"],
    ["freedom", "свобода", "ABSTR(go&space)", "ход-в-пространстве как понятие"],
    ["art", "искусство", "ABSTR(build&beautiful)", "устроение-красивого как понятие"],
    ["rainbow", "радуга", "light&water", "свет, сросшийся с водой; множество — фактурой"],
    ["lightning", "молния", "light&sky", "свет, сросшийся с небом"],
    ["ice", "лёд, ледяная вода", "water&cold", "вода, сросшаяся с холодом"],
    ["sunset", "закат", "sun&evening", "солнце, сросшееся с вечером"],
    ["cottage", "домик", "DIM(house)", "уменьшительное"],
    ["mansion", "домище", "AUG(house)", "увеличительное"],
    ["less", "меньше чем", "ANT(more)", "противоположное «больше чем»"],
    ["under", "под", "ANT(over)", "противоположное «над»"],
    ["never", "никогда", "ANT(always)", "противоположное «всегда»"]
  ];

  // src/core/color.js
  var linearToSrgb = (c) => c <= 31308e-7 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
  function linRgbToOklab([r, g, b]) {
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [
      0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
      1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
      0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
    ];
  }
  function oklabToLinRgb([L, a, b]) {
    const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
    return [
      4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s
    ];
  }
  var oklchToOklab = ([L, C, h]) => [L, C * Math.cos(h * Math.PI / 180), C * Math.sin(h * Math.PI / 180)];
  function oklabToOklch([L, a, b]) {
    const C = Math.hypot(a, b);
    let h = Math.atan2(b, a) * 180 / Math.PI;
    if (h < 0) h += 360;
    return [L, C, h];
  }
  var EPS = 1e-6;
  var inGamutLin = (rgb) => rgb.every((v) => v >= -EPS && v <= 1 + EPS);
  function deltaE([L1, a1, b1], [L2, a2, b2]) {
    return Math.hypot(L1 - L2, a1 - a2, b1 - b2);
  }
  var cmaxCache = /* @__PURE__ */ new Map();
  function maxChroma(L, h) {
    const key2 = Math.round(L * 1e3) + ":" + Math.round(h * 10);
    if (cmaxCache.has(key2)) return cmaxCache.get(key2);
    let lo = 0, hi = 0.5;
    if (L <= 0 || L >= 1) return 0;
    for (let i = 0; i < 40; i++) {
      const mid = (lo + hi) / 2;
      if (inGamutLin(oklabToLinRgb(oklchToOklab([L, mid, h])))) lo = mid;
      else hi = mid;
    }
    cmaxCache.set(key2, lo);
    return lo;
  }
  var JND = 0.02;
  function toGamutOklch([L, C, h]) {
    if (L >= 1) return [1, 0, h];
    if (L <= 0) return [0, 0, h];
    const clip = (lch) => linRgbToOklab(oklabToLinRgb(oklchToOklab(lch)).map((v) => Math.min(1, Math.max(0, v))));
    if (inGamutLin(oklabToLinRgb(oklchToOklab([L, C, h])))) return [L, C, h];
    let lo = 0, hi = C;
    while (hi - lo > 1e-4) {
      const mid = (lo + hi) / 2;
      const lab2 = oklchToOklab([L, mid, h]);
      if (inGamutLin(oklabToLinRgb(lab2))) {
        lo = mid;
        continue;
      }
      if (deltaE(clip([L, mid, h]), lab2) < JND) lo = mid;
      else hi = mid;
    }
    return [L, lo, h];
  }
  function oklchToHex(lch) {
    const lin = oklabToLinRgb(oklchToOklab(toGamutOklch(lch)));
    return "#" + lin.map((v) => Math.round(Math.min(1, Math.max(0, linearToSrgb(Math.min(1, Math.max(0, v))))) * 255).toString(16).padStart(2, "0")).join("");
  }
  var CVD = {
    protan: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-3882e-6, -0.048116, 1.051998]],
    deutan: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
    tritan: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [4733e-6, 0.691367, 0.3039]]
  };
  var TRITAN_A = [[1.01277, 0.13548, -0.14826], [-0.01243, 0.86812, 0.14431], [0.07589, 0.805, 0.11911]];
  var TRITAN_B = [[0.93678, 0.18979, -0.12657], [0.06154, 0.81526, 0.1232], [-0.37562, 1.12767, 0.24796]];
  var TRITAN_SEP = [0.03901, -0.02788, -0.01113];
  function simulateOklab(lab2, kind) {
    if (!kind) return lab2;
    const rgb = oklabToLinRgb(lab2).map((v) => Math.min(1, Math.max(0, v)));
    const m = kind === "tritan" ? rgb[0] * TRITAN_SEP[0] + rgb[1] * TRITAN_SEP[1] + rgb[2] * TRITAN_SEP[2] >= 0 ? TRITAN_A : TRITAN_B : CVD[kind];
    const out = m.map((row) => Math.min(1, Math.max(0, row[0] * rgb[0] + row[1] * rgb[1] + row[2] * rgb[2])));
    return linRgbToOklab(out);
  }

  // src/data/phonology.js
  var ROOTS = [
    { id: "red", name: "красный", cat: "процесс", h: 27 },
    { id: "orn", name: "оранжевый", cat: "отношение", h: 58 },
    { id: "yel", name: "жёлтый", cat: "качество", h: 100 },
    { id: "grn", name: "зелёный", cat: "место", h: 148 },
    { id: "cyn", name: "бирюзовый", cat: "коммуникация", h: 200 },
    { id: "blu", name: "синий", cat: "сущность", h: 262 },
    { id: "vio", name: "фиолетовый", cat: "время", h: 300 },
    { id: "mag", name: "пурпурный", cat: "аффект", h: 340 }
  ];
  var ROOT_IDS = ROOTS.map((r) => r.id);
  var ROWS = { abs: 0.8, neu: 0.62, con: 0.44 };
  var SHEET_L = 0.28;
  var MOD = { re: 1, pot: 0.72, opt: 0.5, dub: 0.32, irr: 0.16 };
  var THRESHOLDS = { neutralized: 0.02, sure: 0.04, identify: 0.1 };
  var ACHRO = [
    { id: "wht", step: 1, code: "W1", L: 0.98, name: "белый", sense: "необходимость, несомненность" },
    { id: "wht", step: 2, code: "W2", L: 0.91, name: "жемчужный", sense: "высокая вероятность" },
    { id: "wht", step: 3, code: "W3", L: 0.84, name: "молочный", sense: "возможность" },
    { id: "gry", step: 2, code: "G2", L: 0.72, name: "светло-серый", sense: "слабая уверенность" },
    { id: "gry", step: 1, code: "G1", L: 0.6, name: "серый", sense: "нейтральность модуса" },
    { id: "gry", step: 3, code: "G3", L: 0.48, name: "тёмно-серый", sense: "неизвестность" },
    { id: "blk", step: 3, code: "B3", L: 0.36, name: "графитовый", sense: "скорее нет" },
    { id: "blk", step: 2, code: "B2", L: 0.2, name: "антрацитовый", sense: "частичное отрицание" },
    { id: "blk", step: 1, code: "B1", L: 0.07, name: "чёрный", sense: "отрицание высказывания" }
  ];
  var indexOf = (id) => {
    const i = ROOT_IDS.indexOf(id);
    if (i < 0) throw new Error("нет корня " + id);
    return i;
  };
  function neighbourHue(i, dir) {
    const j = (i + dir + 8) % 8;
    let h = ROOTS[j].h;
    if (dir > 0 && h < ROOTS[i].h) h += 360;
    if (dir < 0 && h > ROOTS[i].h) h -= 360;
    return h;
  }
  var wrap = (h) => (h % 360 + 360) % 360;
  function stemHue(id, step = 1) {
    const i = indexOf(id);
    const h = ROOTS[i].h;
    if (step === 1) return h;
    const target = neighbourHue(i, step === 2 ? -1 : 1);
    return wrap(h + (target - h) / 3);
  }
  function sectorBounds(id) {
    const i = indexOf(id);
    const h = ROOTS[i].h;
    return [wrap(h + (neighbourHue(i, -1) - h) / 2), wrap(h + (neighbourHue(i, 1) - h) / 2)];
  }
  var rowCmax = (id, L) => Math.min(...[1, 2, 3].map((s) => maxChroma(L, stemHue(id, s))));
  var layerCache = /* @__PURE__ */ new Map();
  function layerLC(id) {
    if (layerCache.has(id)) return layerCache.get(id);
    let best = 0;
    let bestL = 0.5;
    for (let L = 0.3; L <= 0.92; L += 5e-3) {
      const c = rowCmax(id, L);
      if (c > best) {
        best = c;
        bestL = L;
      }
    }
    const out = { L: +bestL.toFixed(3), C: +best.toFixed(3) };
    layerCache.set(id, out);
    return out;
  }
  function bodyLch(id, step, row, mod) {
    const L = ROWS[row];
    return [L, rowCmax(id, L) * MOD[mod], stemHue(id, step)];
  }
  var bodyLab = (id, step, row, mod) => oklchToOklab(bodyLch(id, step, row, mod));
  function layerLch(id, step = 1) {
    const { L } = layerLC(id);
    return [L, rowCmax(id, L), stemHue(id, step)];
  }
  var layerLab = (id, step = 1) => oklchToOklab(layerLch(id, step));
  var achroByCode = (code) => ACHRO.find((a) => a.code === code);

  // src/core/lexicon.js
  var clone = (o) => JSON.parse(JSON.stringify(o));
  var LAYER_KINDS = ["acc", "spk", "bnd", "halo", "rim"];
  function parseBase(t) {
    const m = /^([a-z]{3})(?:\^([123]))?$/.exec(t);
    if (!m || !ROOT_IDS.includes(m[1])) throw new Error("основа: " + t);
    return { root: m[1], step: +(m[2] || 1) };
  }
  function parseFormula(f) {
    const [head, ...rest] = f.trim().split(/\s+/);
    const [b, sil] = head.split(".");
    if (!SILHOUETTES[sil]) throw new Error("силуэт: " + f);
    const body = parseBase(b);
    const layers = rest.map((r) => {
      const m = /^\+([a-z]+):(.+)$/.exec(r);
      if (!m || !LAYER_KINDS.includes(m[1])) throw new Error("слой: " + r);
      const [, kind, v] = m;
      if (kind === "bnd") {
        const [a, c] = v.split(">");
        return { kind, from: parseBase(a), to: parseBase(c) };
      }
      if (kind === "halo") return { kind, tone: v };
      if (kind === "rim") return { kind, type: v };
      if (kind === "spk" && v === "blk") return { kind, tone: "blk" };
      return { kind, ...parseBase(v) };
    });
    return { body, sil, layers, fused: [] };
  }
  var RULES = {
    ABSTR(w) {
      const o = clone(w);
      o.row = "abs";
      o.layers.push({ kind: "halo", tone: "wht" });
      return o;
    },
    CONCR(w) {
      const o = clone(w);
      delete o.dir;
      o.layers = [{ kind: "acc", ...w.body }, ...o.layers.filter((l) => l.kind !== "acc" || l.root !== "blu")].slice(0, 2);
      o.body = { root: "blu", step: 1 };
      o.row = "con";
      o.layers.push({ kind: "rim", type: "drk" });
      return o;
    },
    AGENT(w) {
      const o = clone(w);
      delete o.dir;
      o.body = { root: "blu", step: 3 };
      o.sil = "col";
      o.row = "neu";
      o.layers = [{ kind: "acc", ...w.body }, ...w.layers.filter((l) => l.kind === "acc" && l.root !== "blu")].slice(0, 2);
      return o;
    },
    INSTR(w) {
      const o = clone(w);
      delete o.dir;
      o.body = { root: "blu", step: 1 };
      o.row = "con";
      o.layers = [{ kind: "acc", root: "orn", step: 1 }, { kind: "acc", ...w.body }];
      return o;
    },
    PLACE(w) {
      const o = clone(w);
      delete o.dir;
      const a = w.layers.find((l) => l.kind === "acc");
      o.body = { root: "grn", step: 1 };
      o.sil = "rct";
      o.layers = [{ kind: "acc", ...a || w.body }];
      return o;
    },
    DIM(w) {
      const o = clone(w);
      o.layers.push({ kind: "rim", type: "lgt" });
      return o;
    },
    AUG(w) {
      const o = clone(w);
      o.layers.push({ kind: "rim", type: "dbl" });
      return o;
    },
    ANT(w) {
      const o = clone(w);
      o.layers.push({ kind: "spk", tone: "blk" });
      return o;
    },
    // Встречные основы 2.6 (§4.5): одно понятие с двух концов. Ступень тела — мотивация (к следующему — от себя,
    // к предыдущему — к себе), различает же знак: стрелка над полем
    OUT(w) {
      const o = clone(w);
      o.body = { ...o.body, step: 3 };
      o.dir = "out";
      return o;
    },
    IN(w) {
      const o = clone(w);
      o.body = { ...o.body, step: 2 };
      o.dir = "in";
      return o;
    },
    // Обозначение и версия 2.7 (§4.6): учреждённое, формальное — знак «=» под полем; достигнутая цель — мишень над полем
    FML(w) {
      const o = clone(w);
      o.fml = true;
      return o;
    },
    CPT(w) {
      const o = clone(w);
      o.cpt = true;
      return o;
    }
  };
  var LEX = /* @__PURE__ */ new Map();
  var lookup = (id) => LEX.get(id);
  function evalExpr(e, row) {
    e = e.trim();
    const m = /^([A-Z]+)\((.*)\)$/.exec(e);
    if (m) {
      if (!RULES[m[1]]) throw new Error("нет правила " + m[1]);
      return RULES[m[1]](evalExpr(m[2]));
    }
    if (e.includes("&")) {
      const parts = e.split("&").map((x) => evalExpr(x));
      const o2 = clone(parts[0]);
      o2.fused = parts.slice(1);
      return o2;
    }
    {
      const mm = /^([a-z_]+)~([1-9])$/.exec(e);
      if (mm) {
        const w = LEX.get(mm[1]);
        if (!w) throw new Error("нет слова " + mm[1]);
        const o2 = clone(w);
        o2.measure = +mm[2];
        o2.scaleOf = mm[1];
        return o2;
      }
    }
    if (/^[a-z_]+$/.test(e)) {
      const w = LEX.get(e);
      if (!w) throw new Error("нет слова " + e);
      return clone(w);
    }
    const o = parseFormula(e);
    o.row = row || "neu";
    return o;
  }
  {
    const pending = [
      ...WORDS.map(([id, ru, f, row, why]) => ({ id, ru, f, row, why })),
      ...DERIVED.map(([id, ru, f, why]) => ({ id, ru, f, why, derived: true }))
    ];
    for (let pass = 0; pass < 6 && pending.length; pass++) {
      for (let i = pending.length - 1; i >= 0; i--) {
        const e = pending[i];
        try {
          const w = evalExpr(e.f, e.row);
          if (e.row) w.row = e.row;
          Object.assign(w, { id: e.id, ru: e.ru, f: e.f, why: e.why, derived: !!e.derived || /^[A-Z]/.test(e.f) || e.f.includes("&") });
          LEX.set(e.id, w);
          pending.splice(i, 1);
        } catch (err) {
          if (pass === 5) throw err;
        }
      }
    }
  }
  var SCALES = {
    size: ["ничтожный", "крохотный", "маленький", "небольшой", "средний", "немалый", "большой", "огромный", "исполинский"],
    speed: ["недвижный", "еле ползущий", "медленный", "неспешный", "умеренный", "скорый", "быстрый", "стремительный", "мгновенный"],
    heat: ["ледяной", "стылый", "холодный", "прохладный", "умеренный", "тёплый", "горячий", "жаркий", "раскалённый"],
    age: ["только что возникший", "совсем новый", "новый", "свежий", "зрелый", "немолодой", "старый", "ветхий", "древний"],
    light: ["непроглядный", "очень тёмный", "тёмный", "сумрачный", "умеренно светлый", "светловатый", "светлый", "яркий", "ослепительный"]
  };
  var MEASURE_WORD = ["ничтожно", "едва", "мало", "чуть меньше середины", "средне", "чуть больше середины", "много", "очень много", "предельно"];
  var ORDER = [...WORDS.map((w) => w[0]), ...DERIVED.map((w) => w[0])];
  var ALL = ORDER.map((id) => LEX.get(id));
  var base = (b) => b.root + (b.step > 1 ? "^" + b.step : "");
  var layerText = (l) => l.kind === "bnd" ? base(l.from) + ">" + base(l.to) : l.tone || l.type || base(l);
  function canon(w) {
    const s = base(w.body) + "." + w.sil + w.layers.map((l) => " +" + l.kind + ":" + layerText(l)).join("") + (w.measure ? " ~" + w.measure : "") + (w.dir ? " " + (w.dir === "out" ? "→" : "←") : "") + (w.fml ? " =" : "") + (w.cpt ? " ◎" : "");
    return w.fused && w.fused.length ? [s, ...w.fused.map(canon)].join(" & ") : s;
  }
  var layerKey = (l) => l.kind + ":" + (l.kind === "bnd" ? base(l.from) + ">" + base(l.to) : l.tone || l.type || (l.root === "vio" ? base(l) : l.root));
  function key(w) {
    const own = w.body.root + "." + w.sil + "|" + w.layers.map(layerKey).sort().join(",") + (w.measure ? "~" + w.measure : "") + (w.dir ? ">" + w.dir : "") + (w.fml ? "=" : "") + (w.cpt ? "◎" : "");
    return w.fused && w.fused.length ? own + "&" + w.fused.map(key).join("&") : own;
  }
  function specMerges() {
    const simple = ALL.filter((w) => !(w.fused && w.fused.length));
    const group = (f) => {
      const g = /* @__PURE__ */ new Map();
      for (const w of simple) {
        const k = f(w);
        if (!g.has(k)) g.set(k, []);
        g.get(k).push(w);
      }
      return [...g.values()].filter((v) => v.length > 1);
    };
    return {
      cte: group((w) => w.body.root + "|" + w.layers.map(layerKey).sort().join(",")),
      csv: group((w) => w.body.root + "." + w.sil)
    };
  }

  // src/core/parse.js
  var TAGS = {
    row: ["abs", "neu", "con"],
    mod: ["re", "pot", "opt", "dub", "irr"],
    tense: ["pst", "now", "fut", "pst+", "fut+"],
    aspect: ["pf", "ipf", "hab", "prog"],
    phase: ["punc", "iter", "intm", "freq", "fluc"],
    num: ["sg", "du", "pc", "pl"],
    def: ["def", "ind", "gen", "tr"],
    person: ["p1", "p2", "p3", "incl", "excl"],
    evid: ["dir", "rep", "inf", "prsm"],
    neg: ["neg"],
    voice: ["pass", "rcp"],
    sep: ["apart", "joint", "fused"],
    sim: ["same", "diff", "fuzzy"],
    spec: ["bsc", "cte", "csv"],
    ext: ["whole", "part", "onset", "coda", "waxing", "waning"],
    ess: ["nrm", "rpv"],
    foc: ["foc"],
    meas: ["m1", "m2", "m3", "m4", "m5", "m6", "m7", "m8", "m9"],
    // 2.7: принадлежность членов множества, контекст, валентность
    aff: ["csl", "aso", "coa", "var"],
    ctx: ["exs", "fnc", "sym", "gst"],
    val: ["prl", "cpl", "imi", "rsp"]
  };
  var CAT_ORDER = ["meas", "num", "sep", "sim", "aff", "def", "person", "row", "spec", "ctx", "ess", "aspect", "phase", "ext", "mod", "tense", "evid", "neg", "voice", "val", "foc"];
  var TAG2CAT = {};
  for (const [c, ts] of Object.entries(TAGS)) for (const t of ts) TAG2CAT[t] = c;
  var ROLES = ["ag", "pt", "mod", "circ", "rel", "caus", "pos"];
  var GRADES = ["W1", "W2", "W3", "G1", "G2", "G3", "B1", "B2", "B3"];
  var ILLOC = { "!!": "adm", "?": "ver", "!": "dir", "§": "dec" };
  var ILLOC_SIGIL = { adm: "!!", ver: "?", dir: "!", dec: "§" };
  var CARRIER = ["being", "thing", "place"];
  var DERIV = ["abstr", "concr", "agent", "instr", "place", "dim", "aug", "ant", "out", "in", "fml", "cpt"];
  var SANCTIONS = ["epi", "alg", "ipu", "rfu", "reb", "thr", "exv", "axm"];
  var PRON = { i: ["man", ["p1", "def"]], you: ["man", ["p2", "def"]], we: ["man", ["incl", "pl", "def"]], wex: ["man", ["excl", "pl", "def"]] };
  var ParseError = class extends Error {
    constructor(msg, pos) {
      super(msg + " (позиция " + pos + ")");
      this.pos = pos;
    }
  };
  function parse(src) {
    let i = 0;
    const ws = () => {
      while (i < src.length && /\s/.test(src[i])) i++;
    };
    const peek = (s) => {
      ws();
      return src.startsWith(s, i);
    };
    const eat = (s) => {
      if (peek(s)) {
        i += s.length;
        return true;
      }
      return false;
    };
    const need = (s) => {
      if (!eat(s)) throw new ParseError("ожидалось «" + s + "»", i);
    };
    const ident = () => {
      ws();
      const m = /^[a-z_][a-z0-9_]*/.exec(src.slice(i));
      if (!m) throw new ParseError("ожидалось слово", i);
      i += m[0].length;
      return m[0];
    };
    function frame2() {
      const f = { tune: false };
      if (!eat("⟦")) return null;
      while (!peek("⟧")) {
        if (eat("tune")) f.tune = true;
        else if (eat(";")) continue;
        else if (eat("reg:")) f.reg = ident();
        else if (eat("dia:")) f.dia = ident();
        else throw new ParseError("неизвестный признак листа", i);
      }
      need("⟧");
      return f;
    }
    function ops() {
      const out = [];
      for (; ; ) {
        ws();
        const rest = src.slice(i);
        let illoc = null, grade = null;
        const mi = /^(!!|\?|!|§)/.exec(rest);
        if (mi) {
          illoc = ILLOC[mi[0]];
          i += mi[0].length;
        }
        const mg = /^(W[123]|G[123]|B[123]|¬)/.exec(src.slice(i));
        if (mg) {
          grade = mg[0] === "¬" ? "B1" : mg[0];
          i += mg[0].length;
        }
        let sanction = null;
        const ms = /^:([a-z]{3})/.exec(src.slice(i));
        if (ms) {
          if (!SANCTIONS.includes(ms[1])) throw new ParseError("неизвестная санкция «" + ms[1] + "»", i);
          if (out.some((o) => o.sanction)) throw new ParseError("санкция у высказывания одна", i);
          sanction = ms[1];
          i += ms[0].length;
        }
        if (!illoc && !grade && !sanction) return out;
        if (illoc && out.length) throw new ParseError("речевой акт должен стоять крайним слева", i);
        const op2 = { illoc: illoc || "asr", grade: grade || (illoc || sanction ? "G1" : null) };
        if (sanction) op2.sanction = sanction;
        out.push(op2);
      }
    }
    function grams(node) {
      while (peek(".") && !peek("..")) {
        i++;
        const m = /^[a-z0-9]+\+?/.exec(src.slice(i));
        if (!m || !TAG2CAT[m[0]]) throw new ParseError("неизвестный тег «" + (m ? m[0] : "") + "»", i);
        i += m[0].length;
        const c = TAG2CAT[m[0]];
        if (node.gram[c] && c !== "neg" && !(node.implied && node.implied[c])) throw new ParseError("категория «" + c + "» указана дважды", i);
        node.gram[c] = m[0];
        if (node.implied) delete node.implied[c];
      }
    }
    function lex2() {
      ws();
      if (eat("_")) return { kind: "gap" };
      if (peek('"')) {
        i++;
        const j = src.indexOf('"', i);
        if (j < 0) throw new ParseError("незакрытая надпись носителя", i);
        const text = src.slice(i, j);
        i = j + 1;
        need("@");
        const k = ident();
        if (!CARRIER.includes(k)) throw new ParseError("ярлык носителя: being, thing или place", i);
        return { kind: "carrier", text, label: k };
      }
      if (eat("=")) return { kind: "swatch", root: ident() };
      {
        const mn = /^[0-9]+/.exec(src.slice(i));
        if (mn) {
          i += mn[0].length;
          return { kind: "number", value: +mn[0], text: mn[0] };
        }
      }
      if (eat("$")) return { kind: "ref", name: ident() };
      if (eat("#")) {
        need("(");
        const m = /^[^()]+/.exec(src.slice(i));
        if (!m) throw new ParseError("пустая формула", i);
        try {
          parseFormula(m[0]);
        } catch (e) {
          throw new ParseError("формула: " + e.message, i);
        }
        i += m[0].length;
        need(")");
        return { kind: "formula", f: m[0].trim() };
      }
      const id = ident();
      if (PRON[id]) return { kind: "pron", id, lex: PRON[id][0], tags: PRON[id][1] };
      const parts = [id], seams2 = [];
      while (peek("&")) {
        i++;
        let rel = null;
        if (eat("[")) {
          rel = ident();
          need("]");
        }
        seams2.push(rel);
        parts.push(ident());
      }
      return parts.length > 1 ? { kind: "fuse", parts, seams: seams2 } : { kind: "word", id };
    }
    function field2() {
      const node = { type: "field", lex: lex2(), deriv: [], gram: {}, deps: [] };
      while (peek("+")) {
        i++;
        const d = ident();
        if (!DERIV.includes(d)) throw new ParseError("неизвестное словообразование «" + d + "»", i);
        node.deriv.push(d);
      }
      if (node.lex.kind === "pron") {
        node.implied = {};
        for (const t of node.lex.tags) {
          node.gram[TAG2CAT[t]] = t;
          node.implied[TAG2CAT[t]] = t;
        }
      }
      grams(node);
      if (node.lex.kind !== "ref" && peek("$")) {
        i++;
        node.bind = ident();
      }
      if (node.lex.kind === "ref" && (node.deriv.length || Object.keys(node.gram).length || peek("{"))) throw new ParseError("отсылка $" + node.lex.name + " — без признаков и зависимых: это тот же участник", i);
      if (peek("{")) node.deps = deps2();
      return node;
    }
    function deps2() {
      need("{");
      const out = [];
      for (; ; ) {
        const role = ident();
        if (!ROLES.includes(role)) throw new ParseError("неизвестная роль «" + role + "»", i);
        let rel = null;
        if (eat("[")) {
          rel = ident();
          need("]");
        }
        need(":");
        let link2 = "stretch";
        let register = null;
        if (eat("@")) {
          link2 = "spiral";
          const mr = /^(say|think|aside|eg)(?=\()/.exec(src.slice(i));
          if (mr) {
            register = mr[1];
            i += mr[0].length;
          }
        } else if (eat("…")) link2 = "bridge";
        if (register && !peek("(")) throw new ParseError("после регистра ожидалась «(»", i);
        let item;
        if (peek("(")) {
          i++;
          item = clause2();
          need(")");
          item.embedded = true;
        } else item = field2();
        out.push({ role, rel, link: link2, register, item });
        if (eat(";")) continue;
        need("}");
        return out;
      }
    }
    function head() {
      if (peek("(")) {
        i++;
        const alts = [field2()];
        while (eat("~")) alts.push(field2());
        need(")");
        const node = { type: "alt", alts, gram: {}, deps: [] };
        grams(node);
        for (const a of alts) for (const [k, v] of Object.entries(node.gram)) if (!a.gram[k]) a.gram[k] = v;
        return node;
      }
      return field2();
    }
    function clause2() {
      const o = ops();
      const h = head();
      if (h.type === "alt" && peek("{")) h.deps = deps2();
      return { type: "clause", ops: o, head: h };
    }
    function line2() {
      const cls = [clause2()];
      while (eat("|")) cls.push(clause2());
      let expr = null;
      if (eat("‹")) {
        expr = ident();
        need("›");
      }
      return { type: "line", clauses: cls, expr };
    }
    const fr = frame2();
    const lines = [line2()];
    const seams = [];
    for (; ; ) {
      if (eat("/")) {
        seams.push(null);
        lines.push(line2());
        continue;
      }
      if (eat("⟨")) {
        const c = ident();
        need("⟩");
        seams.push(c);
        lines.push(line2());
        continue;
      }
      break;
    }
    ws();
    if (i < src.length) throw new ParseError("лишнее: «" + src.slice(i, i + 20) + "»", i);
    return { type: "text", frame: fr, lines, seams };
  }
  function check(tree, lookup2) {
    const probs = [];
    const bodyRoot2 = (f) => {
      const l = f.lex;
      if (l.kind === "word") return lookup2(l.id)?.body.root;
      if (l.kind === "pron") return "blu";
      if (l.kind === "fuse") return lookup2(l.parts[0])?.body.root;
      if (l.kind === "carrier") return l.label === "place" ? "grn" : "blu";
      if (l.kind === "number") return "yel";
      return null;
    };
    function visitField(f, isCore) {
      const l = f.lex;
      if (l.kind === "ref") return;
      for (const id of l.kind === "word" ? [l.id] : l.kind === "fuse" ? l.parts : l.kind === "pron" ? [l.lex] : [])
        if (!lookup2(id)) probs.push("нет слова: " + id);
      const r = bodyRoot2(f);
      if (f.gram.aspect && r && r !== "red") probs.push(`вид у не-процесса: ${l.id || l.kind}`);
      if (f.gram.phase && r && r !== "red") probs.push(`фаза у не-процесса: ${l.id || l.kind}`);
      if (f.gram.spec === "cte" && f.gram.phase) probs.push(`фаза у сути: ${l.id}`);
      if (f.gram.tense && !isCore) probs.push(`время не у ядра: ${l.id}`);
      if (f.gram.neg && !isCore) probs.push(`отрицание сказуемого не у ядра: ${l.id}`);
      if (f.gram.voice && !isCore) probs.push(`залог не у ядра: ${l.id}`);
      if (f.gram.person && r && r !== "blu") probs.push(`лицо у не-сущности: ${l.id}`);
      if (f.gram.meas && r && r !== "yel") probs.push(`мера у не-качества: ${l.id || l.kind}`);
      if ((f.gram.sep || f.gram.sim) && !["du", "pc", "pl"].includes(f.gram.num)) probs.push(`конфигурация без множества: ${l.id}`);
      if (f.gram.aff && !["du", "pc", "pl"].includes(f.gram.num)) probs.push(`принадлежность без множества: ${l.id}`);
      if (f.gram.val && !isCore) probs.push(`валентность не у ядра: ${l.id}`);
      if (["prl", "cpl"].includes(f.gram.val) && isCore) {
        const ags = f.deps.filter((d) => d.role === "ag");
        if (!(ags.length > 1 || ags.some((d) => ["du", "pc", "pl"].includes(d.item.gram?.num)))) probs.push(`${f.gram.val === "prl" ? "параллельность" : "взаимодополнение"} без нескольких агенсов: ${l.id}`);
      }
      if (f.gram.val && f.gram.voice) probs.push(`валентность и залог вместе: ${l.id}`);
      if (f.gram.spec === "cte" && f.gram.aspect) probs.push(`вид у сути (суть безвидова): ${l.id}`);
      if (f.gram.voice === "rcp" && isCore) {
        const ag = f.deps.find((d) => d.role === "ag");
        if (!ag || !["du", "pc", "pl"].includes(ag.item.gram?.num)) probs.push(`взаимность без множественного агенса: ${l.id}`);
      }
      if (l.kind === "fuse") l.seams.forEach((sr) => {
        if (sr && (!lookup2(sr) || lookup2(sr).body.root !== "orn")) probs.push("на шве сращения не отношение: " + sr);
      });
      for (const d of f.deps) {
        if (d.rel && !lookup2(d.rel)) probs.push("нет отношения: " + d.rel);
        else if (d.rel && lookup2(d.rel).body.root !== "orn") probs.push("на связке не отношение: " + d.rel);
        if (d.item.type === "clause") visitClause(d.item);
        else visitField(d.item, false);
      }
    }
    function visitClause(c) {
      if (c.head.type === "alt") {
        c.head.alts.forEach((a) => visitField(a, true));
        for (const d of c.head.deps) {
          if (d.item.type === "clause") visitClause(d.item);
          else visitField(d.item, false);
        }
      } else visitField(c.head, true);
    }
    const binds = /* @__PURE__ */ new Map();
    tree.lines.forEach((ln, li) => {
      const visit = (f, inDep) => {
        if (f.type !== "field") {
          (f.alts || []).forEach((a) => visit(a, false));
          (f.deps || []).forEach((d) => d.item.type === "clause" ? visit(d.item.head, false) : visit(d.item, true));
          return;
        }
        if (f.lex.kind === "ref") {
          const b = binds.get(f.lex.name);
          if (!b) probs.push(`отсылка $${f.lex.name} раньше привязки или без неё`);
          else if (b.line !== li) probs.push(`отсылка $${f.lex.name} через шов: между строками — следом (.tr), касание только внутри строки`);
          if (!inDep) probs.push(`отсылка $${f.lex.name} не может быть ядром`);
          return;
        }
        if (f.bind) {
          if (binds.has(f.bind)) probs.push("привязка $" + f.bind + " дважды");
          binds.set(f.bind, { line: li });
        }
        for (const d of f.deps || []) d.item.type === "clause" ? visit(d.item.head, false) : visit(d.item, true);
      };
      ln.clauses.forEach((c) => visit(c.head, false));
    });
    const focusCheck = (c) => {
      const h = c.head;
      const deps2 = h.deps || [];
      if (h.gram && h.gram.foc) probs.push("фокус у ядра: фокус — у участника");
      if (deps2.filter((d) => d.item.type !== "clause" && d.item.gram && d.item.gram.foc).length > 1) probs.push("два фокуса в одном высказывании");
      const deep = (f) => {
        for (const d of f.deps || []) {
          if (d.item.type === "clause") focusCheck(d.item);
          else {
            for (const e of d.item.deps || []) {
              if (e.item.type !== "clause" && e.item.gram && e.item.gram.foc) probs.push("фокус не у участника ядра: " + (e.item.lex.id || ""));
            }
            deep(d.item);
          }
        }
      };
      deep(h);
    };
    tree.lines.forEach((ln) => ln.clauses.forEach(focusCheck));
    tree.lines.forEach((ln) => {
      ln.clauses.forEach(visitClause);
      if (ln.expr && (!lookup2(ln.expr) || lookup2(ln.expr).body.root !== "mag")) probs.push("метка чувства не пурпурная: " + ln.expr);
    });
    if (tree.frame && tree.frame.dia && !["north", "south", "mountain", "coast"].includes(tree.frame.dia)) probs.push("неизвестный диалект: " + tree.frame.dia + " (north, south, mountain, coast)");
    if (tree.frame && tree.frame.reg && !["poetic", "sci"].includes(tree.frame.reg)) probs.push("неизвестный регистр листа: " + tree.frame.reg + " (poetic, sci)");
    tree.seams.forEach((s) => {
      if (s && !lookup2(s)) probs.push("нет союза: " + s);
      else if (s && lookup2(s).body.root !== "orn") probs.push("на шве не отношение: " + s);
    });
    return probs;
  }

  // src/core/serialize.js
  function tags(gram, skip = {}) {
    let s = "";
    for (const c of CAT_ORDER) {
      const v = gram[c];
      if (v && skip[c] !== v) s += "." + v;
    }
    return s;
  }
  function lex(l) {
    switch (l.kind) {
      case "word":
        return l.id;
      case "pron":
        return l.id;
      case "gap":
        return "_";
      case "swatch":
        return "=" + l.root;
      case "formula":
        return `#(${l.f})`;
      case "carrier":
        return `"${l.text}"@${l.label}`;
      case "number":
        return l.text;
      case "ref":
        return "$" + l.name;
      case "fuse":
        return l.parts.map((p, i) => (i ? "&" + (l.seams[i - 1] ? `[${l.seams[i - 1]}]` : "") : "") + p).join("");
      default:
        throw new Error("неизвестное слово: " + l.kind);
    }
  }
  function deps(list) {
    if (!list || !list.length) return "";
    return " { " + list.map((d) => {
      const link2 = d.link === "spiral" ? "@" + (d.register || "") : d.link === "bridge" ? "…" : "";
      const item = d.item.type === "clause" ? "(" + clause(d.item) + ")" : field(d.item);
      return d.role + (d.rel ? `[${d.rel}]` : "") + ": " + link2 + item;
    }).join(" ; ") + " }";
  }
  function field(f, shared = {}) {
    const skip = { ...f.implied || {}, ...shared };
    return lex(f.lex) + f.deriv.map((d) => "+" + d).join("") + tags(f.gram, skip) + (f.bind ? "$" + f.bind : "") + deps(f.deps);
  }
  function op(o) {
    const san = o.sanction ? ":" + o.sanction : "";
    if (o.illoc === "asr") return (o.grade === "G1" && san ? "" : o.grade) + san;
    return ILLOC_SIGIL[o.illoc] + (o.grade && o.grade !== "G1" ? o.grade : "") + san;
  }
  function clause(c) {
    const ops = c.ops.length ? c.ops.map(op).join(" ") + " " : "";
    const h = c.head;
    if (h.type === "alt") {
      return ops + "(" + h.alts.map((a) => field(a, h.gram)).join(" ~ ") + ")" + tags(h.gram) + deps(h.deps);
    }
    return ops + field(h);
  }
  function line(l) {
    return l.clauses.map(clause).join(" | ") + (l.expr ? ` ‹${l.expr}›` : "");
  }
  function serialize(t) {
    let s = "";
    if (t.frame) {
      const parts = [];
      if (t.frame.tune) parts.push("tune");
      if (t.frame.reg) parts.push("reg: " + t.frame.reg);
      if (t.frame.dia) parts.push("dia: " + t.frame.dia);
      s += "⟦" + parts.join("; ") + "⟧\n";
    }
    s += t.lines.map((l, i) => (i ? t.seams[i - 1] ? `
⟨${t.seams[i - 1]}⟩
` : "\n/\n" : "") + line(l)).join("");
    return s;
  }

  // src/core/gloss.js
  var TAG_GLOSS = {
    abs: "ОТВЛ",
    neu: "СРЕД",
    con: "ВЕЩ",
    re: "РЕАЛ",
    pot: "ПОТ",
    opt: "ОПТ",
    dub: "ДУБ",
    irr: "ИРР",
    pst: "ПРОШ",
    now: "НАСТ",
    fut: "БУД",
    "pst+": "ПРОШ+",
    "fut+": "БУД+",
    pf: "ПФ",
    ipf: "ИПФ",
    hab: "ХАБ",
    prog: "ПРОГ",
    punc: "МГНОВ",
    iter: "ПОВТ",
    intm: "ПЕРЕРЫВ",
    freq: "ЧАСТ",
    fluc: "КОЛЕБ",
    sg: "ЕД",
    du: "ДВ",
    pc: "ПАУК",
    pl: "МН",
    apart: "РАЗД",
    joint: "СОЕД",
    fused: "СЛИТ",
    same: "СХОД",
    diff: "РАЗН",
    fuzzy: "РАЗМ",
    def: "ОПРЕД",
    ind: "НЕОПР",
    gen: "ОБОБЩ",
    tr: "СЛЕД",
    p1: "1",
    p2: "2",
    p3: "3",
    incl: "ИНКЛ",
    excl: "ЭКСКЛ",
    dir: "ПРЯМ",
    rep: "ПЕРЕСК",
    inf: "ВЫВ",
    prsm: "ПРЕДП",
    bsc: "ПОЛН",
    cte: "СУТЬ",
    csv: "ОБЛИК",
    whole: "ЦЕЛ",
    part: "ЧАСТЬ",
    onset: "НАЧ",
    coda: "КОН",
    waxing: "НАРАСТ",
    waning: "УБЫВ",
    neg: "НЕГ",
    pass: "ПАСС",
    rcp: "ВЗАИМ",
    nrm: "НОРМ",
    rpv: "ПРЕДСТ",
    foc: "ФОК",
    csl: "ЕСТ",
    aso: "ЦЕЛЬ",
    coa: "ДОПОЛН",
    var: "РАЗНОР",
    exs: "ВЕЩЬ",
    fnc: "ФУНКЦ",
    sym: "СИМВ",
    gst: "ЦЕЛОЕ",
    prl: "ПАРАЛ",
    cpl: "ВЗДОП",
    imi: "ПОДРАЖ",
    rsp: "ОТВЕТ",
    m1: "М1",
    m2: "М2",
    m3: "М3",
    m4: "М4",
    m5: "М5",
    m6: "М6",
    m7: "М7",
    m8: "М8",
    m9: "М9"
  };
  var SANCTION_GLOSS = { epi: "ОБЩЕПР", alg: "МНЕНИЕ", ipu: "ПРЕЗУМП", rfu: "ОПРОВ-ОБЩ", reb: "ОПРОВ-ФАКТ", thr: "ТЕОР", exv: "УМОЗР", axm: "АКСИОМ" };
  var SANCTION_WORD = { epi: "общеизвестно", alg: "по мнению говорящего", ipu: "пока не доказано обратное", rfu: "напротив, как принято считать", reb: "напротив, по факту", thr: "проверяемая гипотеза", exv: "умозрение", axm: "аксиома" };
  var BINDS = /* @__PURE__ */ new Map();
  function collectBinds(t, lookup2) {
    BINDS = /* @__PURE__ */ new Map();
    const visit = (f) => {
      if (!f) return;
      if (f.type === "alt") {
        f.alts.forEach(visit);
        (f.deps || []).forEach((d) => visit(d.item.type === "clause" ? d.item.head : d.item));
        return;
      }
      if (f.bind) BINDS.set(f.bind, lexGloss(f.lex, lookup2));
      (f.deps || []).forEach((d) => visit(d.item.type === "clause" ? d.item.head : d.item));
    };
    t.lines.forEach((l) => l.clauses.forEach((c) => visit(c.head)));
  }
  var DERIV_GLOSS = { abstr: "АБСТР", concr: "КОНКР", agent: "ДЕЯТ", instr: "ОРУД", place: "МЕСТ", dim: "УМЕН", aug: "УВЕЛ", ant: "АНТ", out: "ОТ-СЕБЯ", in: "К-СЕБЕ", fml: "ФОРМ", cpt: "ДОСТИГ" };
  var ROLE_GLOSS = { ag: "АГ", pt: "ПАЦ", mod: "МОД", circ: "ОБСТ", rel: "ОПР", caus: "КАУЗ", pos: "ВЛАД" };
  var ILLOC_GLOSS = { asr: "", ver: "ВОПР", dir: "ПОВЕЛ", dec: "ОБЪЯВ", adm: "ПРЕДОСТ" };
  var GRADE_GLOSS = { W1: "НЕСОМН", W2: "ВЕРОЯТНО", W3: "ВОЗМОЖНО", G2: "СЛАБО", G1: "", G3: "НЕИЗВ", B3: "СКОРЕЕ-НЕТ", B2: "ЧАСТ-ОТРИЦ", B1: "ОТРИЦ" };
  var CARRIER_GLOSS = { being: "ЛИЦО", thing: "ВЕЩЬ", place: "МЕСТО" };
  var REGISTER_GLOSS = { say: "РЕЧЬ", think: "МЫСЛЬ", aside: "ВСТАВКА", eg: "ПРИМЕР" };
  var PRON_GLOSS = { i: "я", you: "ты", we: "мы", wex: "мы-ЭКСКЛ" };
  var ROOT_GENITIVE = { red: "красного", orn: "оранжевого", yel: "жёлтого", grn: "зелёного", cyn: "бирюзового", blu: "синего", vio: "фиолетового", mag: "пурпурного" };
  function lemma(w) {
    if (!w) return "?";
    if (!w.ru) return w.id || "?";
    return w.ru.split(",")[0].trim().replace(/\s+\((.+?)\)/, "-$1").replace(/\s+/g, ".");
  }
  function lexGloss(l, lookup2) {
    switch (l.kind) {
      case "word":
        return lemma(lookup2(l.id));
      case "pron":
        return PRON_GLOSS[l.id];
      case "gap":
        return "_";
      case "swatch":
        return `‹образчик ${ROOT_GENITIVE[l.root]}›`;
      case "formula":
        return `#(${l.f})`;
      case "carrier":
        return `‹${l.text}›${CARRIER_GLOSS[l.label]}`;
      case "number":
        return l.text;
      case "ref":
        return "=" + (BINDS.get(l.name) || "$" + l.name);
      case "fuse":
        return l.parts.map((p, i) => (i ? "&" + (l.seams[i - 1] ? `[${lemma(lookup2(l.seams[i - 1]))}]` : "") : "") + lemma(lookup2(p))).join("");
      default:
        return "?";
    }
  }
  function tagGloss(gram, skip = {}) {
    return CAT_ORDER.filter((c) => gram[c] && skip[c] !== gram[c]).map((c) => "-" + TAG_GLOSS[gram[c]]).join("");
  }
  function depsGloss(list, lookup2) {
    if (!list || !list.length) return "";
    return " {" + list.map((d) => {
      const link2 = d.link === "spiral" ? d.register ? REGISTER_GLOSS[d.register] : "@" : d.link === "bridge" ? "…" : "";
      const item = d.item.type === "clause" ? "(" + clauseGloss(d.item, lookup2) + ")" : fieldGloss(d.item, lookup2);
      return ROLE_GLOSS[d.role] + (d.rel ? `[${lemma(lookup2(d.rel))}]` : "") + ": " + link2 + item;
    }).join("; ") + "}";
  }
  function fieldGloss(f, lookup2, shared = {}) {
    const skip = { ...f.implied || {}, ...shared };
    return lexGloss(f.lex, lookup2) + f.deriv.map((d) => "-" + DERIV_GLOSS[d]).join("") + tagGloss(f.gram, skip) + depsGloss(f.deps, lookup2);
  }
  function opGloss(o) {
    return [ILLOC_GLOSS[o.illoc], GRADE_GLOSS[o.grade] || "", o.sanction ? SANCTION_GLOSS[o.sanction] : ""].filter(Boolean).join("·");
  }
  function clauseGloss(c, lookup2) {
    const ops = c.ops.map(opGloss).filter(Boolean).join(" ");
    const h = c.head;
    const body = h.type === "alt" ? "(" + h.alts.map((a) => fieldGloss(a, lookup2, h.gram)).join(" ~ ") + ")" + tagGloss(h.gram) + depsGloss(h.deps, lookup2) : fieldGloss(h, lookup2);
    return (ops ? ops + " " : "") + body;
  }
  function lineGloss(l, lookup2) {
    return l.clauses.map((c) => clauseGloss(c, lookup2)).join(" | ") + (l.expr ? ` ‹${lemma(lookup2(l.expr)).toUpperCase()}›` : "");
  }
  function gloss(t, lookup2) {
    collectBinds(t, lookup2);
    return t.lines.map((l, i) => (i ? t.seams[i - 1] ? ` ‹${lemma(lookup2(t.seams[i - 1]))}› ` : " / " : "") + lineGloss(l, lookup2)).join("");
  }
  var ROLE_WORD = { ag: "кто", pt: "кого, что", mod: "какой, как", circ: "где, когда", rel: "который", caus: "что вызвано", pos: "чей" };
  var TAG_WORD = {
    aso: "по общей цели",
    coa: "дополняя друг друга",
    var: "разнородные",
    fnc: "по назначению",
    sym: "как символ",
    gst: "целиком, со всем окружением",
    prl: "параллельно, каждый своё",
    cpl: "взаимодополняя",
    imi: "подражая",
    rsp: "в ответ",
    pf: "совершенное",
    ipf: "длящееся",
    hab: "обычное",
    prog: "нарастающее",
    punc: "мгновенно",
    iter: "повторно",
    intm: "с перерывами",
    freq: "то и дело",
    fluc: "колеблясь",
    pst: "прошлое",
    now: "сейчас",
    fut: "будущее",
    "pst+": "давно",
    "fut+": "нескоро",
    pot: "возможно",
    opt: "желательно",
    dub: "сомнительно",
    irr: "нереально",
    du: "двое",
    pc: "несколько",
    pl: "много",
    apart: "раздельные",
    joint: "соединённые",
    fused: "слитые",
    same: "сходные",
    diff: "разные",
    fuzzy: "без порядка",
    def: "этот",
    ind: "какой-то",
    gen: "вообще",
    tr: "тот самый",
    abs: "отвлечённо",
    con: "вещественно",
    cte: "суть",
    csv: "облик",
    part: "частью",
    onset: "начало",
    coda: "конец",
    waxing: "нарастая",
    waning: "убывая",
    rep: "со слов",
    inf: "судя по всему",
    prsm: "предположительно",
    neg: "не",
    pass: "страдательно",
    rcp: "взаимно",
    rpv: "представляемое",
    foc: "в фокусе"
  };
  var ILLOC_WORD = { ver: "вопрос", dir: "повеление", dec: "объявление", adm: "предостережение" };
  function fieldLine(f, lookup2, shared = {}) {
    const words = CAT_ORDER.filter((c) => f.gram[c] && TAG_WORD[f.gram[c]] && !(f.implied && f.implied[c]) && shared[c] !== f.gram[c]).map((c) => TAG_WORD[f.gram[c]]);
    if (f.gram.meas && f.lex.kind === "word") {
      const w = lookup2(f.lex.id), n = +f.gram.meas.slice(1), sc = w && SCALES[w.scaleOf || w.id];
      if (sc) return sc[n - 1] + (f.deriv.length ? " [" + f.deriv.map((d) => DERIV_GLOSS[d].toLowerCase()).join(", ") + "]" : "") + (words.length ? " (" + words.join(", ") + ")" : "");
      words.unshift("мера " + n + " из 9: " + MEASURE_WORD[n - 1]);
    }
    const head = f.lex.kind === "word" ? lemma(lookup2(f.lex.id)).replace(/-/g, " ") : f.lex.kind === "ref" ? "(тот же) " + (BINDS.get(f.lex.name) || "?").replace(/-/g, " ") : lexGloss(f.lex, lookup2);
    return head + (f.deriv.length ? " [" + f.deriv.map((d) => DERIV_GLOSS[d].toLowerCase()).join(", ") + "]" : "") + (words.length ? " (" + words.join(", ") + ")" : "");
  }
  function depsLine(list, lookup2, depth) {
    const pad = "  ".repeat(depth);
    return (list || []).map((d) => {
      const rel = d.rel ? ` [${lemma(lookup2(d.rel))}]` : "";
      const reg = d.register ? " (" + { say: "прямая речь", think: "мысль", aside: "вставка", eg: "пример" }[d.register] + ")" : "";
      if (d.item.type === "clause") return `${pad}${ROLE_WORD[d.role]}${rel}${reg}: —
` + clauseLines(d.item, lookup2, depth + 1);
      return `${pad}${ROLE_WORD[d.role]}${rel}: ${fieldLine(d.item, lookup2)}
` + depsLine(d.item.deps, lookup2, depth + 1);
    }).join("");
  }
  function clauseLines(c, lookup2, depth = 0) {
    const pad = "  ".repeat(depth);
    const ops = c.ops.map((o) => [ILLOC_WORD[o.illoc], (GRADE_GLOSS[o.grade] || "").toLowerCase(), o.sanction ? SANCTION_WORD[o.sanction] : ""].filter(Boolean).join(", ")).filter(Boolean);
    const h = c.head;
    const head = h.type === "alt" ? h.alts.map((a) => fieldLine(a, lookup2, h.gram)).join(" или ") + (tagGloss(h.gram) ? " (" + CAT_ORDER.filter((k) => h.gram[k] && TAG_WORD[h.gram[k]]).map((k) => TAG_WORD[h.gram[k]]).join(", ") + ")" : "") : fieldLine(h, lookup2);
    const root = h.type !== "alt" && h.lex.kind === "word" ? lookup2(h.lex.id)?.body.root : null;
    const copula = root && root !== "red" ? "есть " : "";
    return `${pad}${ops.length ? "[" + ops.join("; ") + "] " : ""}${copula}${head}
` + depsLine(h.deps, lookup2, depth + 1);
  }
  function interlinear(t, lookup2) {
    collectBinds(t, lookup2);
    return t.lines.map((l, i) => {
      const seam = i ? t.seams[i - 1] ? `— ${lemma(lookup2(t.seams[i - 1]))} —
` : "—\n" : "";
      return seam + l.clauses.map((c) => clauseLines(c, lookup2)).join("и\n") + (l.expr ? `(возглас: ${lemma(lookup2(l.expr))})
` : "");
    }).join("");
  }

  // src/core/numerals.js
  var FAMILIES = [
    { id: "square", name: "квадратное", of: (k) => k * k, min: 2 },
    { id: "chex", name: "центрированное шестиугольное", of: (k) => 3 * k * (k - 1) + 1, min: 2 },
    { id: "tri", name: "треугольное", of: (k) => k * (k + 1) / 2, min: 2 },
    { id: "csq", name: "центрированное квадратное", of: (k) => k * k + (k - 1) * (k - 1), min: 2 },
    { id: "cube", name: "кубическое", of: (k) => k * k * k, min: 2, max: 3 },
    { id: "line", name: "линейное", of: (k) => k, min: 1, max: 2 }
  ];
  var RATIO = 1.25;
  function rectOf(n) {
    for (let a = Math.floor(Math.sqrt(n)); a >= 2; a--) {
      if (n % a) continue;
      const b = n / a;
      if (b > a && b / a <= RATIO) return { family: b === a + 1 ? "oblong" : "rect", k: a, b };
    }
    return null;
  }
  function exactFigures(n) {
    const out = [];
    for (const f of FAMILIES) {
      for (let k = f.min; k <= (f.max || 20); k++) {
        const v = f.of(k);
        if (v === n) out.push({ family: f.id, k });
        if (v >= n) break;
      }
    }
    return out;
  }
  var PAIR_ORDER = [["chex", "chex"], ["chex", "tri"], ["tri", "tri"], ["tri", "rect"]];
  var PAIR_FIGURES = Array.from(
    { length: 100 },
    (_, n) => [...exactFigures(n).filter(({ family }) => family === "chex" || family === "tri"), rectOf(n)].filter(Boolean).map((figure) => ({ ...figure, value: n }))
  );
  function preferredPair(n) {
    for (const [first, second] of PAIR_ORDER) {
      let best = null;
      for (let a = n - 1; a > 0; a--) {
        if (first === second && a < n - a) break;
        const left = PAIR_FIGURES[a].find(({ family }) => family === first);
        const right = PAIR_FIGURES[n - a].find(
          ({ family }) => family === second || second === "rect" && family === "oblong"
        );
        if (!left || !right) continue;
        if (second === "rect") return left.value >= right.value ? [left, right] : [right, left];
        if (first !== "tri" || second !== "tri") return [left, right];
        best = [left, right];
      }
      if (best) return best;
    }
    return null;
  }
  function decompose(n) {
    if (n < 0 || n > 99 || !Number.isInteger(n)) throw new Error("клетка числа — целое от 0 до 99: " + n);
    if (n === 0) return [];
    if (n === 1) return [{ family: "line", k: 1, value: 1 }];
    const ex = exactFigures(n);
    if (ex.length) return [{ ...ex[0], value: n }];
    const pair = preferredPair(n);
    if (pair) return pair;
    const rc = rectOf(n);
    if (rc) return [{ ...rc, value: n }];
    let best = null;
    FAMILIES.forEach((f, fi) => {
      if (f.id === "line") return;
      for (let k = f.min; k <= (f.max || 20); k++) {
        const v = f.of(k);
        if (v > n) break;
        const rest = n - v;
        if (!best || rest < best.rest || rest === best.rest && fi < best.fi) best = { family: f.id, k, value: v, rest, fi };
      }
    });
    const head = { family: best.family, k: best.k, value: best.value };
    const tail = decompose(best.rest);
    const parts = [head, ...tail];
    if (parts.length > 3) {
      const tailSum = parts.slice(2).reduce((a, p) => a + p.value, 0);
      return [parts[0], parts[1], { family: "line", k: tailSum, value: tailSum }];
    }
    return parts;
  }
  function digits100(n) {
    if (!Number.isInteger(n) || n < 0) throw new Error("число — целое неотрицательное: " + n);
    if (n === 0) return [0];
    const out = [];
    while (n > 0) {
      out.unshift(n % 100);
      n = Math.floor(n / 100);
    }
    return out;
  }
  var TRI_HEIGHT = Math.sqrt(3) / 2;
  var isTrianglePair = (parts) => parts.length === 2 && parts.every(({ family }) => family === "tri") && parts[0].k === parts[1].k;
  function figurePoints(fig) {
    const { family, k } = fig;
    const pts = [];
    switch (family) {
      case "square":
        for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) pts.push([j - (k - 1) / 2, i - (k - 1) / 2]);
        break;
      case "tri":
        for (let r = 0; r < k; r++) for (let j = 0; j <= r; j++) pts.push([j - r / 2, (r - (k - 1) / 2) * TRI_HEIGHT]);
        break;
      case "csq":
        for (let x = -(k - 1); x <= k - 1; x++) for (let y = -(k - 1); y <= k - 1; y++) if (Math.abs(x) + Math.abs(y) <= k - 1) pts.push([x * 0.72, y * 0.72]);
        break;
      case "chex": {
        pts.push([0, 0]);
        const dirs = [[1, 0], [0.5, 0.866], [-0.5, 0.866], [-1, 0], [-0.5, -0.866], [0.5, -0.866]];
        for (let ring3 = 1; ring3 < k; ring3++) {
          let x = ring3, y = 0;
          for (let side = 0; side < 6; side++) {
            const [dx, dy] = dirs[(side + 2) % 6];
            for (let s = 0; s < ring3; s++) {
              pts.push([x, y]);
              x += dx;
              y += dy;
            }
          }
        }
        break;
      }
      case "cube":
        for (let z = 0; z < k; z++) for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) pts.push([j - (k - 1) / 2 + z * 0.45, i - (k - 1) / 2 - z * 0.45]);
        break;
      case "oblong":
      case "rect":
        for (let i = 0; i < k; i++) for (let j = 0; j < fig.b; j++) pts.push([j - (fig.b - 1) / 2, i - (k - 1) / 2]);
        break;
      case "line":
        for (let j = 0; j < k; j++) pts.push([j - (k - 1) / 2, 0]);
        break;
    }
    return pts;
  }
  function placeTrianglePair(parts, groups) {
    const leftSide = parts[0].k - 1;
    const rightSide = parts[1].k - 1;
    const gap = 0.9;
    const shiftX = (leftSide + rightSide) / 4 + gap * TRI_HEIGHT;
    const shiftY = -gap / 2;
    const middleX = leftSide / 4 + gap * TRI_HEIGHT / 2;
    const middleY = -gap / 4;
    const halfLength = Math.min(leftSide, rightSide) / 2 - 0.1;
    return {
      points: [
        ...groups[0].map(([x, y]) => ({ x, y, group: 0 })),
        ...groups[1].map(([x, y]) => ({ x: shiftX - x, y: shiftY - y, group: 1 }))
      ],
      divider: [-halfLength, halfLength].map((t) => ({
        x: middleX + t / 2,
        y: middleY + t * TRI_HEIGHT
      }))
    };
  }
  function cellLayout(n) {
    const parts = decompose(n);
    if (!parts.length) return { parts, points: [], empty: true };
    const groups = parts.map(figurePoints);
    const pair = isTrianglePair(parts) ? placeTrianglePair(parts, groups) : null;
    let x0 = 0;
    const placed = pair ? pair.points : [];
    if (!pair) groups.forEach((g, gi) => {
      const xs2 = g.map((p) => p[0]);
      const w = Math.max(...xs2) - Math.min(...xs2);
      const shift4 = x0 - Math.min(...xs2);
      for (const [x, y] of g) placed.push({ x: x + shift4, y, group: gi });
      x0 += w + 1.6;
    });
    const xs = placed.map((p) => p.x), ys = placed.map((p) => p.y);
    const cx = (Math.max(...xs) + Math.min(...xs)) / 2, cy = (Math.max(...ys) + Math.min(...ys)) / 2;
    const span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), 1);
    const scale = 1.5 / span;
    const normalize = ({ x, y }) => ({ x: (x - cx) * scale, y: (y - cy) * scale });
    return {
      parts,
      pitch: scale,
      points: placed.map((p) => ({ ...normalize(p), group: p.group })),
      ...pair ? { divider: pair.divider.map(normalize) } : {},
      empty: false
    };
  }
  var FAMILY_NAME = Object.fromEntries(FAMILIES.map((f) => [f.id, f.name]));
  var pipWord = (v) => `${v} ${v % 10 === 1 && v % 100 !== 11 ? "пробоина" : [2, 3, 4].includes(v % 10) && ![12, 13, 14].includes(v % 100) ? "пробоины" : "пробоин"}`;
  var figureShape = { oblong: "прямоугольником", rect: "прямоугольником", square: "квадратом", chex: "шестиугольником с центром", tri: "треугольником", csq: "ромбом с центром", cube: "кубом", line: "в ряд" };
  function describeCell(n) {
    const parts = decompose(n);
    if (!parts.length) return "пустая клетка (ноль)";
    if (isTrianglePair(parts)) {
      const [up, down] = parts;
      return `${pipWord(up.value)} треугольником вершиной вверх и ${pipWord(down.value)} треугольником вершиной вниз, между ними косая черта`;
    }
    return parts.map((p) => p.family === "line" && p.k === 1 ? "одна пробоина" : `${pipWord(p.value)} ${figureShape[p.family]}${p.b ? ` ${p.k} × ${p.b}` : ""}`).join(" и ");
  }

  // src/core/realize.js
  var NUMBER_WORD = { body: { root: "yel", step: 2 }, sil: "cir", layers: [], row: "neu", id: "#number", ru: "число" };
  var DERIV_RULE = { abstr: "ABSTR", concr: "CONCR", agent: "AGENT", instr: "INSTR", place: "PLACE", dim: "DIM", aug: "AUG", ant: "ANT", out: "OUT", in: "IN", fml: "FML", cpt: "CPT" };
  var TENSE_STEP = { pst: 2, "pst+": 2, now: 1, fut: 3, "fut+": 3 };
  var SIZE = { def: 0.9, ind: 0.6, gen: 0.3, tr: 0.1 };
  var CARRIER_ROOT = { being: { root: "blu", step: 3 }, thing: { root: "blu", step: 1 }, place: { root: "grn", step: 1 } };
  var clone2 = (o) => JSON.parse(JSON.stringify(o));
  function resolveLex(f) {
    const l = f.lex;
    let w = null;
    if (l.kind === "word") w = lookup(l.id) && clone2(lookup(l.id));
    else if (l.kind === "pron") w = clone2(lookup("man"));
    else if (l.kind === "fuse") {
      w = clone2(lookup(l.parts[0]));
      if (w) w.fused = l.parts.slice(1).map((p) => clone2(lookup(p)));
      if (w) w.seams = l.seams.slice();
    } else if (l.kind === "formula") {
      w = parseFormula(l.f);
      w.row = "neu";
      w.ru = `#(${l.f})`;
    } else if (l.kind === "number") w = { ...clone2(NUMBER_WORD), ru: l.text };
    if (w) for (const d of f.deriv) w = RULES[DERIV_RULE[d]](w);
    return w;
  }
  function colours(w, row, mod) {
    return {
      body: bodyLch(w.body.root, w.body.step, row, mod),
      layers: w.layers.map((ly) => {
        if (ly.kind === "bnd") return { ...ly, from: layerLch(ly.from.root, ly.from.step), to: layerLch(ly.to.root, ly.to.step) };
        if (ly.root) return { ...ly, lch: layerLch(ly.root, ly.step) };
        return { ...ly };
      })
    };
  }
  function realize(tree) {
    const fields = [];
    const links = [];
    const operators = [];
    const frames = [];
    const bound = /* @__PURE__ */ new Map();
    let n = 0;
    let nf = 0;
    function addField(f, ctx) {
      const id = "f" + n++;
      const g = f.gram;
      const out = { id, node: f, kind: f.lex.kind, line: ctx.line, clause: ctx.clause, role: ctx.role, parent: ctx.parent, depth: ctx.depth, core: !!ctx.core, frame: ctx.frame || null, alt: !!ctx.alt };
      if (f.lex.kind === "gap") {
        Object.assign(out, { gap: true });
      } else if (f.lex.kind === "swatch") {
        Object.assign(out, { swatch: f.lex.root, lch: layerLch(f.lex.root, 1) });
      } else if (f.lex.kind === "carrier") {
        const c = CARRIER_ROOT[f.lex.label];
        Object.assign(out, { carrier: { text: f.lex.text, label: f.lex.label, tab: layerLch(c.root, c.step) } });
      } else {
        const w = resolveLex(f);
        if (!w) {
          out.unknown = true;
        } else {
          const row = g.row || w.row || "neu";
          const mod = g.mod || "re";
          Object.assign(out, {
            word: w,
            row,
            mod,
            ...colours(w, row, mod),
            fused: (w.fused || []).map((p) => ({ word: p, measure: p.measure || null, dir: p.dir || null, ...colours(p, row, mod) })),
            // мера (2.6): грамматический тег перекрывает словарную; встречная основа — стрелка над полем
            measure: g.meas ? +g.meas.slice(1) : w.measure || null,
            dir: w.dir || null,
            seams: w.seams || [],
            sil: w.sil,
            category: w.body.root
          });
          if (f.lex.kind === "number") out.numeral = { value: f.lex.value, digits: digits100(f.lex.value), cells: digits100(f.lex.value).map(cellLayout) };
        }
      }
      Object.assign(out, {
        aspect: g.aspect || null,
        phase: g.phase || null,
        num: g.num || "sg",
        sep: g.sep || (g.num && g.num !== "sg" ? "apart" : null),
        sim: g.sim || (g.num && g.num !== "sg" ? "same" : null),
        size: SIZE[g.def || "ind"],
        def: g.def || "ind",
        person: g.person || "p3",
        evid: g.evid || "dir",
        spec: g.spec || "bsc",
        ext: g.ext || "whole",
        negHalo: g.neg === "neg",
        voice: g.voice || null,
        val: g.val || null,
        aff: g.aff || null,
        ctx: g.ctx && g.ctx !== "exs" ? g.ctx : null,
        fml: !!(out.word && out.word.fml),
        cpt: !!(out.word && out.word.cpt),
        ess: g.ess || "nrm",
        focus: g.foc === "foc",
        bind: f.bind || null,
        tense: g.tense ? { step: TENSE_STEP[g.tense], remote: g.tense.endsWith("+"), lch: layerLch("vio", TENSE_STEP[g.tense]) } : null
      });
      fields.push(out);
      if (f.bind) bound.set(f.bind, out.id);
      (f.deps || []).forEach((d, k) => addDep2(d, out, ctx, k));
      return out;
    }
    function addDep2(d, head, ctx, k) {
      let target;
      if (d.item.type === "field" && d.item.lex.kind === "ref") {
        const to = bound.get(d.item.lex.name);
        if (to) links.push({ from: head.id, to, role: d.role, rel: d.rel, relWord: d.rel ? lookup(d.rel) : null, type: "contact", reverse: false, twoWay: false });
        return;
      }
      const sub = { line: ctx.line, clause: ctx.clause, role: d.role, parent: head.id, depth: ctx.depth + 1, index: k, frame: ctx.frame || null };
      if (d.item.type === "clause") {
        const fr = { id: "k" + nf++, parent: ctx.frame || null, head: head.id, role: d.role, register: d.register || null, core: null };
        frames.push(fr);
        target = addClause(d.item, { ...sub, embedded: true, frame: fr.id });
        fr.core = target.id;
      } else target = addField(d.item, sub);
      links.push({ from: head.id, to: target.id, role: d.role, rel: d.rel, relWord: d.rel ? lookup(d.rel) : null, type: d.role === "pos" ? "embrace" : d.link, register: d.register || null, reverse: head.voice === "pass", twoWay: head.voice === "rcp" && d.role === "ag", val: d.role === "ag" && head.val ? head.val : null });
      if (d.register) target.register = d.register;
    }
    function addClause(c, ctx) {
      const h = c.head;
      let core;
      if (h.type === "alt") {
        const alts = h.alts.map((a) => addField(a, { ...ctx, core: true, alt: true }));
        core = alts[0];
        for (let i = 1; i < alts.length; i++) links.push({ from: alts[i - 1].id, to: alts[i].id, role: "alt", type: "pulse" });
        (h.deps || []).forEach((d, k) => addDep2(d, core, { ...ctx }, k));
      } else core = addField(h, { ...ctx, core: true });
      c.ops.forEach((o, k) => operators.push({ ...o, order: k, over: core.id, line: ctx.line, frame: ctx.frame || null, achro: o.grade ? achroByCode(o.grade) : null, tone: achroByCode(o.grade || "G1") }));
      return core;
    }
    const lines = tree.lines.map((ln, i) => {
      const cores = ln.clauses.map((c, j) => addClause(c, { line: i, clause: j, role: null, parent: null, depth: 0 }));
      return { index: i, cores: cores.map((c) => c.id), expr: ln.expr ? { word: lookup(ln.expr), lch: layerLch("mag", 1) } : null, seamAfter: i < tree.seams.length ? { connector: tree.seams[i], word: tree.seams[i] ? lookup(tree.seams[i]) : null } : null };
    });
    return { frame: tree.frame, fields, links, operators, frames, lines };
  }

  // src/core/describe.js
  var ADJ_N = { red: "красное", orn: "оранжевое", yel: "жёлтое", grn: "зелёное", cyn: "бирюзовое", blu: "синее", vio: "фиолетовое", mag: "пурпурное" };
  var ADJ_F_INS = { red: "красной", orn: "оранжевой", yel: "жёлтой", grn: "зелёной", cyn: "бирюзовой", blu: "синей", vio: "фиолетовой", mag: "пурпурной" };
  var ADJ_PL_INS = { red: "красными", orn: "оранжевыми", yel: "жёлтыми", grn: "зелёными", cyn: "бирюзовыми", blu: "синими", vio: "фиолетовыми", mag: "пурпурными", blk: "чёрными" };
  var ADJ_INS_N = { red: "красным", orn: "оранжевым", yel: "жёлтым", grn: "зелёным", cyn: "бирюзовым", blu: "синим", vio: "фиолетовым", mag: "пурпурным" };
  var SIL_NOUN = { cir: "круг", drp: "капля", col: "столп", brn: "ветвь", ray: "лучи", wav: "волна", ang: "углы", rct: "прямоугольник" };
  var CLD = {
    abs: { weak: "бледное", mid: "светлое", strong: "яркое" },
    neu: { weak: "тусклое", mid: "среднее", strong: "сочное" },
    con: { weak: "блёклое", mid: "тёмное", strong: "глубокое" }
  };
  var STRENGTH = { re: "strong", pot: "strong", opt: "mid", dub: "weak", irr: "weak" };
  var SIZE2 = { def: "большое", ind: "", gen: "малое", tr: "крохотное" };
  var EDGE = { pf: "с резкой кромкой", ipf: "с туманной кромкой", hab: "с эхом колец вокруг", prog: "с нарастающей кромкой" };
  var PHASE = { punc: "кромка вспыхивает лучами", iter: "кромка ровным пунктиром", intm: "кромка неровным пунктиром", freq: "кромка частой точкой", fluc: "кромка волнистая" };
  var REGISTER_FRAME = { say: "в рамке-реплике с хвостиком к говорящему", think: "в волнистой рамке мысли", aside: "в скобках-дугах", eg: "в пунктирной рамке примера" };
  var NUM = { du: "в две доли", pc: "в несколько долей", pl: "мозаикой" };
  var SIM = { same: "одинаковых", diff: "разных", fuzzy: "неправильных" };
  var say = (w) => lemma(w).replace(/\./g, " ");
  function texture(fd) {
    if (fd.num === "sg") return "";
    if (fd.sep === "fused") return NUM[fd.num] + ", слитым зерном";
    const cells = { du: "доли", pc: "доли", pl: "ячеек" }[fd.num];
    const adj = { same: ["равные", "равных"], diff: ["разные", "разных"], fuzzy: ["неправильные", "неправильных"] }[fd.sim];
    const joint = fd.sep === "joint" ? ", касающихся" : "";
    const base2 = fd.num === "pl" ? `мозаикой из ${SIM[fd.sim]} ${fd.sep === "joint" ? "касающихся " : ""}ячеек` : fd.num === "du" ? `в две ${adj[0]} доли${joint}` : `в несколько ${adj[1]} долей${joint}`;
    return base2 + (fd.sep === "apart" ? ", с зазорами" : "") + (cells ? "" : "");
  }
  var ESS_LOOK = { drp: "отражённое хвостом влево", brn: "перевёрнутое", ang: "перевёрнутое" };
  var PERSON = { p1: "сгущённое к середине", p2: "сгущённое к краю листа", incl: "сгущённое к середине и к краю", excl: "с несколькими сгустками" };
  var EVID = { rep: "в просветах", inf: "с переливом по краю", prsm: "под молочной вуалью" };
  var EXT = { part: "срезанное с обеих сторон", onset: "срезанное справа", coda: "срезанное слева", waxing: "проступающее слева направо", waning: "тающее к правому краю" };
  var TENSE = { 1: "фиолетовая полоса прототипа", 2: "холодная фиолетовая полоса (к синему)", 3: "тёплая фиолетовая полоса (к пурпурному)" };
  var SIDE = { ag: "к западу", pt: "к востоку", mod: "к северу", circ: "к югу", rel: "к юго-востоку", caus: "к востоку", pos: "к западу" };
  var SANCTION_LOOK = { epi: "в двойной обводке", alg: "в штриховой обводке", ipu: "в разомкнутой обводке", rfu: "в двойной перечёркнутой обводке", reb: "в перечёркнутой обводке", thr: "в разомкнутой штриховой обводке", exv: "в разомкнутой точечной обводке", axm: "в жирной обводке" };
  var OP_SHAPE = { asr: "диск", ver: "кольцо", dir: "лучи", dec: "прямоугольник", adm: "углы" };
  var OP_GENDER = { asr: "m", ver: "n", dir: "pl", dec: "m", adm: "pl" };
  var agree = (adj, g) => g === "n" ? adj.replace(/ый$/, "ое") : g === "pl" ? adj.replace(/ый$/, "ые") : adj;
  var LINK = { stretch: "растяжкой", spiral: "спиралью, в рамке", bridge: "пунктирным мостиком", embrace: "связкой-охватом, двумя дугами обнимающей его с обеих сторон" };
  var VAL_LINK = { prl: "двумя параллельными растяжками (параллельно)", cpl: "двуцветной парой растяжек (вдополнение)", imi: "растяжкой с пунктирным эхом (подражая)", rsp: "растяжкой с шевроном (в ответ)" };
  var AFF = { aso: "со штрихами одного направления в ячейках (общая цель)", coa: "с точками через ячейку (взаимодополнение)", var: "со штрихами вразнобой в ячейках (без общего)" };
  var CTX = { fnc: "с двумя верхними угловыми скобками (функция)", sym: "в рамке из четырёх угловых скобок (символ)", gst: "в пунктирном кольце (целое)" };
  var cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  function layerPhrase(l) {
    switch (l.kind) {
      case "acc":
        return `с ${ADJ_F_INS[l.root]} вкладкой`;
      case "spk":
        return l.tone === "blk" ? "с чёрными вкраплениями" : `с ${ADJ_PL_INS[l.root]} вкраплениями`;
      case "bnd":
        return l.from.root === "vio" ? "с полосой от холодного к тёплому" : `с полосой от ${ADJ_F_INS[l.from.root]} к ${ADJ_F_INS[l.to.root]}`;
      case "halo":
        return l.tone === "wht" ? "в белом ореоле" : "в чёрном ореоле";
      case "rim":
        return { drk: "в тёмной кайме", lgt: "в тонкой светлой кайме", dbl: "в двойной тёмной кайме" }[l.type];
      default:
        return "";
    }
  }
  function wordLook(w, row, mod, spec) {
    const tone = CLD[row][STRENGTH[mod]] + " " + ADJ_N[w.body.root];
    if (spec === "cte") return { head: `${tone} пятно без очертания`, layers: w.layers.map(layerPhrase) };
    if (spec === "csv") return { head: `очертание-${SIL_NOUN[w.sil]}, проведённое ${CLD[row][STRENGTH[mod]].replace(/ое$/, "ым")} ${ADJ_INS_N[w.body.root]}`, layers: [] };
    return { head: `${tone} поле-${SIL_NOUN[w.sil]}`, layers: w.layers.map(layerPhrase) };
  }
  function describeField(fd) {
    if (fd.gap) return "пустое очертание серым пунктиром";
    if (fd.swatch) return `малый ${ADJ_N[fd.swatch].replace(/ое$/, "ый")} прямоугольник в белой рамке — образчик`;
    if (fd.carrier) return `белая рамка с надписью «${fd.carrier.text}» и ${fd.carrier.label === "place" ? "зелёным" : "синим"} ярлыком`;
    if (fd.unknown) return "неизвестное слово";
    if (fd.numeral) {
      const tone = CLD[fd.row][STRENGTH[fd.mod]] + " жёлтое";
      const cells = fd.numeral.digits.map(describeCell);
      return [SIZE2[fd.def], tone, cells.length > 1 ? `поле-число из ${cells.length} клеток: ` + cells.map((c, i) => `${i + 1}) ${c}`).join("; ") : "поле-круг, в нём " + cells[0]].filter(Boolean).join(" ");
    }
    const { head, layers } = wordLook(fd.word, fd.row, fd.mod, fd.spec);
    const first = [SIZE2[fd.def], head, layers[0]].filter(Boolean).join(" ");
    const parts = [first, ...layers.slice(1)];
    (fd.fused || []).forEach((p, i) => {
      const seam = fd.seams && fd.seams[i] ? ` (на шве — оранжевое «${say(lookup(fd.seams[i]))}»)` : "";
      parts.push(`сросшееся с ${ADJ_INS_N[p.word.body.root]} полем-${SIL_NOUN[p.word.sil]}${p.word.layers[0] ? " " + layerPhrase(p.word.layers[0]) : ""}${seam}`);
    });
    if (fd.category === "red" && fd.spec !== "cte") {
      parts.push(EDGE[fd.aspect] || "с ровной кромкой");
      if (fd.phase) parts.push(PHASE[fd.phase]);
    }
    if (fd.num !== "sg") parts.push(texture(fd));
    if (AFF[fd.aff]) parts.push(AFF[fd.aff]);
    if (CTX[fd.ctx]) parts.push(CTX[fd.ctx]);
    if (fd.fml) parts.push("слева вверху знак «=» (формальное)");
    if (fd.cpt) parts.push("справа вверху мишень (достигнутое)");
    if (PERSON[fd.person]) parts.push(PERSON[fd.person]);
    if (EVID[fd.evid]) parts.push(EVID[fd.evid]);
    if (EXT[fd.ext]) parts.push(EXT[fd.ext]);
    if (fd.negHalo) parts.push("в чёрном ореоле");
    if (fd.ess === "rpv") parts.push(ESS_LOOK[fd.word.sil] || "с выемкой снизу");
    if (fd.tense) parts.push("поперёк — " + (fd.tense.remote ? "широкая " : "") + TENSE[fd.tense.step]);
    if (fd.dir) parts.push(fd.dir === "out" ? "над ним стрелка вправо (от себя)" : "над ним стрелка влево (к себе)");
    if (fd.measure) parts.push(`под ним линейка меры на ${fd.measure} из 9`);
    return parts.filter(Boolean).join(", ");
  }
  function describe(r) {
    const byId = new Map(r.fields.map((f) => [f.id, f]));
    const linkTo = new Map(r.links.filter((l) => l.type !== "contact").map((l) => [l.to, l]));
    const nameOf2 = (f) => f.word ? say(f.word) : f.numeral ? String(f.numeral.value) : f.carrier ? f.carrier.text : "…";
    const out = [];
    r.lines.forEach((ln, i) => {
      const sentences = [];
      ln.cores.forEach((cid, k) => {
        const core = byId.get(cid);
        const inClause = (id) => byId.get(id) && byId.get(id).clause === k && byId.get(id).line === i;
        const joined = k && r.links.some((l) => l.type === "contact" && inClause(l.from) && byId.get(l.to).line === i && byId.get(l.to).clause < k);
        sentences.push((k ? joined ? "Рядом, без шва, касаясь общего участника, — " : "Рядом, за вертикальным швом, — " : "Посредине — ") + describeField(core) + ".");
        const ops = r.operators.filter((o) => o.over === cid);
        for (const o of ops) sentences.push(`Над ним — ${agree(o.achro ? o.achro.name : "серый", OP_GENDER[o.illoc])} ${OP_SHAPE[o.illoc]} с линейкой${o.sanction ? ", " + SANCTION_LOOK[o.sanction] : ""}.`);
        const visit = (pid, depth) => {
          for (const f of r.fields.filter((x) => x.parent === pid)) {
            const l = linkTo.get(f.id);
            const how = f.focus ? "внахлёст, поверх головы (фокус)" : l.twoWay ? "двусторонней растяжкой" : l.reverse ? "обращённой растяжкой" : l.register ? "спиралью, " + REGISTER_FRAME[l.register] : l.val ? VAL_LINK[l.val] : LINK[l.type] || "растяжкой";
            const parent = byId.get(pid);
            const where = depth === 1 ? cap(SIDE[f.role]) : `От поля «${parent.word ? lemma(parent.word) : parent.carrier ? parent.carrier.text : "…"}» ${SIDE[f.role]}`;
            const rel = l.relWord ? `, на связке — оранжевое «${say(l.relWord)}»` : "";
            sentences.push(`${where}, ${how}${rel}, — ${describeField(f)}.`);
            visit(f.id, depth + 1);
          }
        };
        visit(cid, 1);
      });
      for (const l of r.links.filter((x) => x.type === "contact" && byId.get(x.from).line === i)) {
        const a = byId.get(l.from), b = byId.get(l.to);
        sentences.push(`Поле «${nameOf2(a)}» ${SIDE[l.role].replace(/^к /, "с ").replace("западу", "запада").replace("востоку", "востока").replace("северу", "севера").replace("югу", "юга").replace("юго-востоку", "юго-востока")} касается поля «${nameOf2(b)}»${l.relWord ? `, на стыке — оранжевое «${say(l.relWord)}»` : ""}: это тот же участник.`);
      }
      if (ln.expr) sentences.push(`У правого конца строки — пурпурная метка-${SIL_NOUN[ln.expr.word.sil]}.`);
      out.push(sentences.join(" "));
      if (ln.seamAfter) out.push(ln.seamAfter.word ? `Шов; на шве — оранжевое «${say(ln.seamAfter.word)}».` : "Шов.");
    });
    return out.join("\n");
  }

  // src/core/neutralize.js
  var MODS = Object.keys(MOD);
  var ROW_KEYS = Object.keys(ROWS);
  function verdict(d) {
    if (d < THRESHOLDS.neutralized) return "neutralized";
    if (d < THRESHOLDS.sure) return "disputed";
    return "distinct";
  }
  var MARK = { neutralized: "—", disputed: "±", distinct: "+" };
  var neighbours = (i) => [(i + 7) % 8, (i + 1) % 8];
  function categoryDistance(id, row, mod) {
    const i = ROOTS.findIndex((r) => r.id === id);
    const me = bodyLab(id, 1, row, mod);
    return Math.min(...neighbours(i).map((j) => deltaE(me, bodyLab(ROOTS[j].id, 1, row, mod))));
  }
  function modalitySteps(id, row) {
    return MODS.slice(1).map((m, k) => deltaE(bodyLab(id, 1, row, MODS[k]), bodyLab(id, 1, row, m)));
  }
  function stemInBody(id, row, mod) {
    const p = bodyLab(id, 1, row, mod);
    return Math.min(deltaE(p, bodyLab(id, 2, row, mod)), deltaE(p, bodyLab(id, 3, row, mod)));
  }
  function cvdPairs(kind, labOf, limit) {
    const labs = ROOTS.map((r) => simulateOklab(labOf(r.id), kind));
    const out = [];
    for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) {
      const d = deltaE(labs[i], labs[j]);
      if (d < limit) out.push({ a: ROOTS[i].id, b: ROOTS[j].id, d });
    }
    return out;
  }
  var cvdBodies = (kind) => cvdPairs(kind, (id) => bodyLab(id, 1, "neu", "re"), THRESHOLDS.sure);

  // src/render/canvas/shapes.js
  var RAW = {
    cir: () => ring(1, 0.92, 0.92),
    // капля: круглая голова слева, хвост стелется вправо
    drp: () => {
      const p = [];
      for (let i = 0; i <= 60; i++) {
        const a = Math.PI / 2 + Math.PI * i / 60;
        p.push([-0.3 + 0.6 * Math.cos(a), 0.6 * Math.sin(a)]);
      }
      p.push(...bez([-0.3, -0.6], [0.25, -0.62], [0.65, -0.25], [0.97, 0], 30));
      p.push(...bez([0.97, 0], [0.65, 0.25], [0.25, 0.62], [-0.3, 0.6], 30));
      return p;
    },
    // столп: высокий, со скруглёнными углами
    col: () => roundRect(0.46, 0.95, 0.16),
    // ветвь: ствол и три побега
    brn: () => [[-0.34, 0.95], [0.34, 0.95], [0.32, 0.3], [0.9, -0.2], [0.6, -0.7], [0.26, -0.2], [0.28, -0.95], [-0.28, -0.95], [-0.26, -0.2], [-0.6, -0.7], [-0.9, -0.2], [-0.32, 0.3]],
    // лучи: восьмилучевая звезда
    ray: () => star(8, 0.96, 0.58),
    // волна: полоса с волнистыми краями
    wav: () => {
      const top = [], bot = [];
      for (let i = 0; i <= 48; i++) {
        const x = -0.94 + 1.88 * i / 48;
        const s = 0.16 * Math.sin(x * Math.PI * 1.6);
        top.push([x, -0.44 + s]);
        bot.unshift([x, 0.44 + s]);
      }
      return [...top, ...bot];
    },
    // углы: осколок с выемкой
    ang: () => [[-0.08, -0.96], [0.92, -0.36], [0.36, 0.04], [0.78, 0.9], [-0.86, 0.62], [-0.52, -0.22]],
    // прямоугольник
    rct: () => [[-0.86, -0.66], [0.86, -0.66], [0.86, 0.66], [-0.86, 0.66]]
  };
  var ACC2_AT = { cir: [-0.36, -0.32, 0.3], drp: [0.32, -0.02, 0.2], col: [0, -0.58, 0.26], brn: [0, -0.62, 0.22], ray: [-0.3, -0.3, 0.26], wav: [-0.48, -0.08, 0.28], ang: [0.32, -0.38, 0.26], rct: [-0.44, -0.28, 0.3] };
  var ACC_AT = { cir: [0.3, 0.26, 0.48], drp: [-0.3, 0.12, 0.38], col: [0, 0.6, 0.3], brn: [0, 0.6, 0.3], ray: [0.18, 0.18, 0.38], wav: [0.38, 0.12, 0.4], ang: [-0.05, 0.3, 0.42], rct: [0.38, 0.22, 0.44] };
  function ring(n0, rx, ry) {
    const p = [];
    for (let i = 0; i < 96; i++) {
      const a = 2 * Math.PI * i / 96;
      p.push([rx * Math.cos(a) * n0, ry * Math.sin(a) * n0]);
    }
    return p;
  }
  function star(n, ro, ri) {
    const p = [];
    for (let i = 0; i < 2 * n; i++) {
      const a = -Math.PI / 2 + Math.PI * i / n;
      const r = i % 2 ? ri : ro;
      p.push([r * Math.cos(a), r * Math.sin(a)]);
    }
    return p;
  }
  function bez(a, b, c, d, n) {
    const p = [];
    for (let i = 1; i <= n; i++) {
      const t = i / n, u = 1 - t;
      p.push([u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]]);
    }
    return p;
  }
  function roundRect(hw, hh, rr2) {
    const p = [];
    const corner = (cx, cy, a0) => {
      for (let i = 0; i <= 8; i++) {
        const a = a0 + Math.PI / 2 * (i / 8);
        p.push([cx + rr2 * Math.cos(a), cy + rr2 * Math.sin(a)]);
      }
    };
    corner(hw - rr2, -hh + rr2, -Math.PI / 2);
    corner(hw - rr2, hh - rr2, 0);
    corner(-hw + rr2, hh - rr2, Math.PI / 2);
    corner(-hw + rr2, -hh + rr2, Math.PI);
    return p;
  }
  function resample(pts, n) {
    const seg = [];
    let total = 0;
    for (let i2 = 0; i2 < pts.length; i2++) {
      const a = pts[i2], b = pts[(i2 + 1) % pts.length];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      seg.push(l);
      total += l;
    }
    const out = [];
    let i = 0, acc = 0;
    for (let k = 0; k < n; k++) {
      const s = total * k / n;
      while (acc + seg[i] < s) {
        acc += seg[i];
        i++;
      }
      const t = seg[i] ? (s - acc) / seg[i] : 0;
      const a = pts[i], b = pts[(i + 1) % pts.length];
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
    return out;
  }
  var cache = /* @__PURE__ */ new Map();
  var ESS_FLIP = { drp: [-1, 1], brn: [1, -1], ang: [1, -1] };
  function notch(p) {
    const yb = Math.max(...p.filter(([x]) => Math.abs(x) < 0.06).map(([, y]) => y));
    const apex = yb - 0.34, hw = 0.24;
    return p.map(([x, y]) => {
      const ax = Math.abs(x);
      if (ax >= hw) return [x, y];
      const vy = apex + ax / hw * (yb - apex);
      return y > vy ? [x, vy] : [x, y];
    });
  }
  function silhouette(sil, r, style, rpv) {
    const key2 = sil + ":" + (style || "") + (rpv ? ":rpv" : "");
    if (!cache.has(key2)) {
      let p = (RAW[sil] || RAW.cir)();
      if (style === "hard" && sil === "col") p = [[-0.46, -0.95], [0.46, -0.95], [0.46, 0.95], [-0.46, 0.95]];
      if (style === "hard" && sil === "ray") p = star(8, 1, 0.5);
      if (style === "round") p = chaikin(chaikin(p));
      if (style === "round" && sil === "wav") p = wave(1.1);
      if (style === "tall") p = p.map(([x, y]) => [x * 0.84, y * 1.12]);
      if (rpv) {
        if (ESS_FLIP[sil]) {
          const [sx, sy] = ESS_FLIP[sil];
          p = p.map(([x, y]) => [x * sx, y * sy]);
          if (sx * sy < 0) p.reverse();
        } else p = notch(resample(p, 320));
      }
      cache.set(key2, resample(p, 160));
    }
    return cache.get(key2).map(([x, y]) => [x * r, y * r]);
  }
  function chaikin(p) {
    const o = [];
    for (let i = 0; i < p.length; i++) {
      const a = p[i], b = p[(i + 1) % p.length];
      o.push([0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]], [0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1]]);
    }
    return o;
  }
  function wave(f) {
    const top = [], bot = [];
    for (let i = 0; i <= 48; i++) {
      const x = -0.94 + 1.88 * i / 48, s = 0.16 * Math.sin(x * Math.PI * f);
      top.push([x, -0.44 + s]);
      bot.unshift([x, 0.44 + s]);
    }
    return [...top, ...bot];
  }
  var SIL_IDS = Object.keys(RAW);
  function blob(r, seed) {
    const rnd = rng(seed);
    const k = [1, 2, 3, 4].map(() => [rnd() * 0.12, rnd() * Math.PI * 2]);
    const p = [];
    for (let i = 0; i < 160; i++) {
      const a = 2 * Math.PI * i / 160;
      let rr2 = 0.84;
      k.forEach(([amp, ph], j) => {
        rr2 += amp * Math.sin((j + 2) * a + ph);
      });
      p.push([r * rr2 * Math.cos(a), r * rr2 * Math.sin(a)]);
    }
    return p;
  }
  function normals(poly) {
    const n = poly.length;
    let area = 0;
    for (let i = 0; i < n; i++) {
      const a = poly[i], b = poly[(i + 1) % n];
      area += a[0] * b[1] - b[0] * a[1];
    }
    const sgn = area > 0 ? 1 : -1;
    return poly.map((_, i) => {
      const a = poly[(i - 1 + n) % n], b = poly[(i + 1) % n];
      const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
      return [sgn * dy / l, -sgn * dx / l];
    });
  }
  function inside(poly, x, y) {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i], [xj, yj] = poly[j];
      if (yi > y !== yj > y && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
    }
    return c;
  }
  function rng(seed) {
    let a = typeof seed === "number" ? seed >>> 0 : hash(String(seed));
    return () => {
      a = a + 1831565813 >>> 0;
      let t = a;
      t = Math.imul(t ^ t >>> 15, t | 1);
      t ^= t + Math.imul(t ^ t >>> 7, t | 61);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function hash(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }
  function voronoi(seeds, r) {
    return seeds.map((p, i) => {
      let poly = [[-r, -r], [r, -r], [r, r], [-r, r]];
      seeds.forEach((q, j) => {
        if (i === j) return;
        const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, nx = q[0] - p[0], ny = q[1] - p[1];
        poly = clipHalf(poly, (x, y) => (x - mx) * nx + (y - my) * ny);
      });
      return poly;
    });
  }
  function clipHalf(poly, f) {
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      const fa = f(a[0], a[1]), fb = f(b[0], b[1]);
      if (fa <= 0) out.push(a);
      if (fa < 0 && fb > 0 || fa > 0 && fb < 0) {
        const t = fa / (fa - fb);
        out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
    }
    return out;
  }
  function textureSeeds(num, sim, r, seed) {
    const rnd = rng(seed);
    if (num === "du") {
      if (sim === "diff") return [[-0.55 * r, 0.05 * r], [0.42 * r, -0.05 * r]];
      if (sim === "fuzzy") return [[-0.4 * r, 0.25 * r], [0.35 * r, -0.3 * r]];
      return [[-0.5 * r, 0], [0.5 * r, 0]];
    }
    if (num === "pc") {
      if (sim === "same") return [0, 1, 2, 3].map((k) => [0.5 * r * Math.cos(Math.PI / 4 + k * Math.PI / 2), 0.5 * r * Math.sin(Math.PI / 4 + k * Math.PI / 2)]);
      if (sim === "diff") return [[-0.55 * r, -0.4 * r], [0.5 * r, -0.55 * r], [0.2 * r, 0.1 * r], [-0.2 * r, 0.62 * r]];
      return [0, 1, 2, 3].map(() => [(rnd() * 1.5 - 0.75) * r, (rnd() * 1.5 - 0.75) * r]);
    }
    const pts = [];
    if (sim === "same") {
      const s = 0.34 * r;
      for (let row = -4; row <= 4; row++) for (let col = -4; col <= 4; col++) pts.push([(col + (row % 2 ? 0.5 : 0)) * s, row * s * 0.866]);
      return pts.filter(([x, y]) => Math.abs(x) < 1.2 * r && Math.abs(y) < 1.2 * r);
    }
    if (sim === "diff") {
      for (let k = 0; k < 7; k++) pts.push([(rnd() * 2 - 1) * r, (rnd() * 2 - 1) * r]);
      const c = [(rnd() - 0.5) * r, (rnd() - 0.5) * r];
      for (let k = 0; k < 16; k++) pts.push([c[0] + (rnd() - 0.5) * 0.7 * r, c[1] + (rnd() - 0.5) * 0.7 * r]);
      return pts;
    }
    for (let k = 0; k < 26; k++) pts.push([(rnd() * 2.2 - 1.1) * r, (rnd() * 2.2 - 1.1) * r]);
    return pts;
  }
  function grains(num, sim, r, seed) {
    const g = { du: 0.16, pc: 0.105, pl: 0.06 }[num] * r;
    const out = [];
    if (sim === "same" || !sim) {
      let k = 0;
      for (let y = -r; y <= r; y += g * 1.9) for (let x = -r; x <= r; x += g * 1.9) out.push({ x: x + (Math.round(y / (g * 1.9)) & 1 ? g * 0.95 : 0), y, s: g, dark: (k++ & 1) === 1 });
      return out;
    }
    const rnd = rng(seed);
    const n = Math.round(4 * r * r / (g * g * 3.6));
    for (let k = 0, tries = 0; k < n && tries < n * 30; tries++) {
      const s = sim === "diff" ? g * (rnd() < 0.3 ? 1.7 : 0.6) : g * (0.5 + rnd() * 0.9) * (0.6 + rnd() * 0.6);
      const x = (rnd() * 2 - 1) * r, y = (rnd() * 2 - 1) * r;
      if (out.some((o) => Math.hypot(o.x - x, o.y - y) < (o.s + s) * 0.5 + 1)) continue;
      out.push({ x, y, s, dark: rnd() < 0.5 });
      k++;
    }
    return out;
  }
  function roughen(poly, amp) {
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      out.push(a);
      for (let k = 1; k < 4; k++) {
        const t = k / 4, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
        const key2 = `${Math.round(x * 4)}:${Math.round(y * 4)}`;
        out.push([x + (hash(key2) / 4294967296 - 0.5) * amp, y + (hash(key2 + "y") / 4294967296 - 0.5) * amp]);
      }
    }
    return out;
  }

  // src/core/layout.js
  var R0 = 46;
  var GAP = 26;
  var FRAME_PAD = 16;
  var OP_R = 17;
  var RULER = 12;
  var FAN = 35 * Math.PI / 180;
  var LINE_GAP = 46;
  var CLAUSE_GAP = 44;
  var ROLE_ANGLE = { ag: Math.PI, pt: 0, mod: -Math.PI / 2, circ: Math.PI / 2, rel: Math.PI / 4, caus: 0, pos: Math.PI * 0.85 };
  var SECTOR_HALF = Math.PI / 4;
  var fieldRadius = (fd) => {
    if (fd.swatch) return 15;
    if (fd.carrier) return Math.max(26, 7 + fd.carrier.text.length * 4.1);
    const k = { def: 0.9, ind: 0.6, gen: 0.3, tr: 0.1 }[fd.def || "ind"];
    return R0 * Math.sqrt(k / 0.6);
  };
  function fieldBox(fd) {
    const r = fieldRadius(fd);
    if (fd.numeral && fd.numeral.digits.length > 1) {
      const hw = r * (1 + (fd.numeral.digits.length - 1) * 0.95);
      return { r: hw, hw, hh: r, base: r };
    }
    if (fd.fused && fd.fused.length) {
      const hw = r * (1 + fd.fused.length * 0.65);
      return { r: hw, hw, hh: r, base: r };
    }
    if (fd.carrier) return { r, hw: r, hh: 15, base: r };
    if (fd.swatch) return { r, hw: 15, hh: 11, base: r };
    return { r, hw: r, hh: r, base: r };
  }
  var circleCircle = (a, b, m) => Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r + m;
  function circleRect(c, q, m) {
    const x = Math.max(q.x0, Math.min(c.x, q.x1)), y = Math.max(q.y0, Math.min(c.y, q.y1));
    return Math.hypot(c.x - x, c.y - y) < c.r + m;
  }
  var rectRect = (a, b, m) => a.x0 < b.x1 + m && b.x0 < a.x1 + m && a.y0 < b.y1 + m && b.y0 < a.y1 + m;
  function hit(a, b, m) {
    if (a.r != null && b.r != null) return circleCircle(a, b, m);
    if (a.r != null) return circleRect(a, b, m);
    if (b.r != null) return circleRect(b, a, m);
    return rectRect(a, b, m);
  }
  var moveShape = (s, dx, dy) => s.r != null ? { ...s, x: s.x + dx, y: s.y + dy } : { ...s, x0: s.x0 + dx, x1: s.x1 + dx, y0: s.y0 + dy, y1: s.y1 + dy };
  function bboxOf(shapes) {
    const b = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
    for (const s of shapes) {
      const q = s.r != null ? { x0: s.x - s.r, x1: s.x + s.r, y0: s.y - s.r, y1: s.y + s.r } : s;
      b.x0 = Math.min(b.x0, q.x0);
      b.y0 = Math.min(b.y0, q.y0);
      b.x1 = Math.max(b.x1, q.x1);
      b.y1 = Math.max(b.y1, q.y1);
    }
    return b;
  }
  function emptyGroup() {
    return { pos: /* @__PURE__ */ new Map(), frames: [], ops: [], shapes: [] };
  }
  function shiftGroup(g, dx, dy) {
    for (const p of g.pos.values()) {
      p.x += dx;
      p.y += dy;
    }
    for (const f of g.frames) {
      f.x0 += dx;
      f.x1 += dx;
      f.y0 += dy;
      f.y1 += dy;
    }
    for (const o of g.ops) {
      o.x += dx;
      o.y += dy;
    }
    g.shapes = g.shapes.map((s) => moveShape(s, dx, dy));
  }
  function mergeGroup(into, g) {
    for (const [k, v] of g.pos) into.pos.set(k, v);
    into.frames.push(...g.frames);
    into.ops.push(...g.ops);
    into.shapes.push(...g.shapes);
  }
  function layout(R, opt = {}) {
    const RB = !!opt.ribbon;
    const GAP_ = RB ? 12 : GAP;
    const snap = (a) => {
      const k = Math.round(a / (Math.PI / 2));
      return k * (Math.PI / 2);
    };
    const byId = new Map(R.fields.map((f) => [f.id, f]));
    const layoutBox = (f) => fieldBox(f);
    const kids = /* @__PURE__ */ new Map();
    const contacts = R.links.filter((l) => l.type === "contact");
    for (const l of R.links) {
      if (l.role === "alt" || l.type === "contact") continue;
      if (!kids.has(l.from)) kids.set(l.from, []);
      kids.get(l.from).push(l);
    }
    const frameByCore = new Map(R.frames.map((f) => [f.core, f]));
    const opsByCore = /* @__PURE__ */ new Map();
    for (const o of R.operators) {
      if (!opsByCore.has(o.over)) opsByCore.set(o.over, []);
      opsByCore.get(o.over).push(o);
    }
    const altNext = new Map(R.links.filter((l) => l.role === "alt").map((l) => [l.from, l.to]));
    function subtree(id, scale) {
      const fd = byId.get(id);
      const g = emptyGroup();
      const box = fieldBox(fd);
      g.pos.set(id, { x: 0, y: 0, ...box });
      g.shapes.push({ x: 0, y: 0, r: box.r, id });
      let cur = id, x = box.r;
      while (altNext.has(cur)) {
        const nx = altNext.get(cur);
        const b2 = fieldBox(byId.get(nx));
        x += 30 + b2.r;
        g.pos.set(nx, { x, y: 0, ...b2 });
        g.shapes.push({ x, y: 0, r: b2.r, id: nx });
        x += b2.r;
        cur = nx;
      }
      const deps2 = kids.get(id) || [];
      const byRole = /* @__PURE__ */ new Map();
      for (const l of deps2) {
        if (!byRole.has(l.role)) byRole.set(l.role, []);
        byRole.get(l.role).push(l);
      }
      const childScale = fd.core ? 1 : 0.6;
      for (const [role, ls] of byRole) {
        const axis0 = ROLE_ANGLE[role] ?? Math.PI / 2;
        const axis = RB ? role === "rel" ? 0 : snap(axis0) : axis0;
        if (RB && Math.abs(Math.sin(axis)) > 0.5 && ls.length > 1 && !ls.some((l) => byId.get(l.to).focus)) {
          const row = emptyGroup();
          let rx = 0;
          ls.forEach((l, k) => {
            const child = frameByCore.has(l.to) && byId.get(l.to).frame !== fd.frame ? frameGroup(frameByCore.get(l.to)) : subtree(l.to, scale * 0.85);
            const an = child.anchor || child.pos.get(l.to);
            shiftGroup(child, -an.x, -an.y);
            const cb = bboxOf(child.shapes);
            shiftGroup(child, k ? rx + GAP_ - cb.x0 : 0, 0);
            rx = bboxOf(child.shapes).x1;
            mergeGroup(row, child);
          });
          const rb = bboxOf(row.shapes);
          shiftGroup(row, -(rb.x0 + rb.x1) / 2, 0);
          row.anchor = { x: 0, y: 0 };
          row.span = true;
          place2(g, row, null, axis, box.r, childScale);
          continue;
        }
        ls.forEach((l, k) => {
          const spread = ls.length > 1 && !RB ? -FAN + 2 * FAN * k / (ls.length - 1) : 0;
          const a = axis + spread;
          const child = frameByCore.has(l.to) && byId.get(l.to).frame !== fd.frame ? frameGroup(frameByCore.get(l.to)) : subtree(l.to, scale * 0.85);
          if (!RB && contactPlace(g, child, (anchor) => {
            let d = Math.atan2(anchor.y, anchor.x) - axis;
            d = Math.atan2(Math.sin(d), Math.cos(d));
            return Math.abs(d) <= SECTOR_HALF - 0.02;
          })) return;
          if (byId.get(l.to).focus) placeFocus(g, child, l.to, a, box.r, id);
          else place2(g, child, l.to, a, box.r, childScale);
        });
      }
      return g;
    }
    function frameGroup(fr) {
      const g = clauseGroup(fr.core);
      const b = bboxOf(g.shapes);
      const rect = { x0: b.x0 - FRAME_PAD, y0: b.y0 - FRAME_PAD, x1: b.x1 + FRAME_PAD, y1: b.y1 + FRAME_PAD, frame: fr.id };
      g.frames.push({ ...fr, x0: rect.x0, y0: rect.y0, x1: rect.x1, y1: rect.y1 });
      g.shapes = [rect];
      g.anchor = { x: (rect.x0 + rect.x1) / 2, y: (rect.y0 + rect.y1) / 2 };
      return g;
    }
    function clauseGroup(coreId) {
      const g = subtree(coreId, 1);
      const ops = opsByCore.get(coreId) || [];
      if (ops.length && RB) {
        let x = bboxOf(g.shapes).x0 - 14;
        [...ops].reverse().forEach((o) => {
          const ox = x - OP_R;
          g.ops.push({ ...o, x: ox, y: 0, r: OP_R });
          g.shapes.push({ x: ox, y: 0, r: OP_R + RULER * 0.7, op: true });
          x = ox - OP_R - RULER * 0.7 - 6;
        });
      } else if (ops.length) {
        const c = g.pos.get(coreId);
        let top = c.y - c.r;
        for (const s of g.shapes) {
          const q = s.r != null ? { x0: s.x - s.r, x1: s.x + s.r, y0: s.y - s.r } : s;
          const w = ops.length * (OP_R * 2 + 10);
          if (q.x1 > c.x - w / 2 && q.x0 < c.x + w / 2) top = Math.min(top, q.y0);
        }
        const y2 = top - 14 - RULER - OP_R;
        ops.forEach((o, k) => {
          const ox = c.x + (k - (ops.length - 1) / 2) * (OP_R * 2 + 10);
          g.ops.push({ ...o, x: ox, y: y2, r: OP_R });
          g.shapes.push({ x: ox, y: y2, r: OP_R, op: true });
          g.shapes.push({ x0: ox - OP_R - 4, x1: ox + OP_R + 4, y0: y2 + OP_R + 2, y1: y2 + OP_R + RULER, op: true });
        });
      }
      return g;
    }
    function place2(g, child, rootId, a, headR, scale) {
      const anchor = child.anchor || { x: child.pos.get(rootId).x, y: child.pos.get(rootId).y };
      shiftGroup(child, -anchor.x, -anchor.y);
      const cb = bboxOf(child.shapes);
      if (child.span) {
        const half = Math.sin(a) < 0 ? cb.y1 : -cb.y0;
        let dd = headR + half + GAP_ * scale;
        const dy2 = Math.sin(a) < 0 ? -1 : 1;
        for (let it = 0; it < 400; it++) {
          if (!child.shapes.some((s) => g.shapes.some((t) => hit(moveShape(s, 0, dy2 * dd), t, 8)))) break;
          dd += 6;
        }
        shiftGroup(child, 0, dy2 * dd);
        mergeGroup(g, child);
        return;
      }
      const ext2 = Math.abs(Math.cos(a)) * Math.max(-cb.x0, cb.x1) + Math.abs(Math.sin(a)) * Math.max(-cb.y0, cb.y1);
      const halfAlong = child.anchor ? ext2 : Math.min(ext2, (child.pos.get(rootId) || { r: 0 }).r);
      let d = headR + halfAlong + GAP_ * scale;
      const dx = Math.cos(a), dy = Math.sin(a);
      for (let iter = 0; iter < 400; iter++) {
        const moved = child.shapes.map((s) => moveShape(s, dx * d, dy * d));
        if (!moved.some((s) => g.shapes.some((t) => hit(s, t, 10)))) break;
        d += 6;
      }
      shiftGroup(child, dx * d, dy * d);
      mergeGroup(g, child);
    }
    function placeFocus(g, child, rootId, a, headR, headId) {
      const root = child.pos.get(rootId);
      shiftGroup(child, -root.x, -root.y);
      const d = headR + root.r * 0.42;
      for (const dev of [0, 0.2, -0.2, 0.4, -0.4, 0.6, -0.6]) {
        const aa = a + dev, dx = Math.cos(aa) * d, dy = Math.sin(aa) * d;
        const moved = child.shapes.map((s) => moveShape(s, dx, dy));
        if (!moved.some((s) => g.shapes.some((t) => t.id !== headId && hit(s, t, 8)))) {
          shiftGroup(child, dx, dy);
          mergeGroup(g, child);
          return;
        }
      }
      place2(g, child, rootId, a, headR, 1);
    }
    function contactPlace(g, child, okAnchor, stretch) {
      const l = contacts.find((c) => child.pos.has(c.from) && g.pos.has(c.to));
      if (!l) return false;
      for (let step = 0; step <= (stretch ? 14 : 0); step++) {
        if (step) {
          const F = g.pos.get(l.to), par = byId.get(l.to).parent, P2 = par && g.pos.get(par);
          if (!P2) return false;
          const d = Math.hypot(F.x - P2.x, F.y - P2.y) || 1, ux = (F.x - P2.x) / d * 12, uy = (F.y - P2.y) / d * 12;
          const ids = /* @__PURE__ */ new Set([l.to]);
          let grew = true;
          while (grew) {
            grew = false;
            for (const k of R.links) if (k.type !== "contact" && ids.has(k.from) && !ids.has(k.to)) {
              ids.add(k.to);
              grew = true;
            }
          }
          for (const id of ids) {
            const p = g.pos.get(id);
            if (p) {
              p.x += ux;
              p.y += uy;
            }
          }
          g.shapes = g.shapes.map((s) => s.id && ids.has(s.id) ? moveShape(s, ux, uy) : s);
        }
        if (tryContact(g, child, okAnchor, l)) return true;
      }
      return false;
    }
    function support(id, ux, uy) {
      const f = byId.get(id), p = layoutBox(f);
      if (!f.word || f.spec === "cte" || f.fused && f.fused.length) return p.r * 0.9;
      let m = -Infinity;
      for (const [x, y2] of silhouette(f.word.sil, p.r, null, f.ess === "rpv")) m = Math.max(m, x * ux + y2 * uy);
      return m;
    }
    function reach(id, ux, uy) {
      const f = byId.get(id), p = layoutBox(f);
      if (!f.word || f.spec === "cte" || f.fused && f.fused.length) return p.r * 0.85;
      const poly = silhouette(f.word.sil, p.r, null, f.ess === "rpv");
      let best = 0;
      for (let i = 0; i < poly.length; i++) {
        const [ax, ay] = poly[i], [bx, by] = poly[(i + 1) % poly.length];
        const ex = bx - ax, ey = by - ay, den = ux * ey - uy * ex;
        if (Math.abs(den) < 1e-9) continue;
        const t = (ax * ey - ay * ex) / den, s = (ax * uy - ay * ux) / den;
        if (t > best && s >= 0 && s <= 1) best = t;
      }
      return best || p.r * 0.8;
    }
    function tryContact(g, child, okAnchor, l) {
      const H = child.pos.get(l.from), F = g.pos.get(l.to);
      const base2 = (ROLE_ANGLE[l.role] ?? Math.PI) + Math.PI;
      const anchor0 = child.anchor || { x: H.x, y: H.y };
      const order = okAnchor ? [8, 7, 6, 5, 4, 3, 2, 1, 0, -1, -2, -3, -4, -5, -6, -7, -8] : [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6, 7, -7, 8, -8];
      for (const k of order) {
        const dev = k * (Math.PI / 36);
        const u = base2 + dev;
        const dist = support(l.to, Math.cos(u), Math.sin(u)) + support(l.from, -Math.cos(u), -Math.sin(u)) + 1;
        const dx = F.x + Math.cos(u) * dist - H.x, dy = F.y + Math.sin(u) * dist - H.y;
        if (okAnchor && !okAnchor({ x: anchor0.x + dx, y: anchor0.y + dy })) continue;
        const moved = child.shapes.map((s) => moveShape(s, dx, dy));
        if (moved.some((s) => g.shapes.some((t) => !(t.id === l.to && (s.id === l.from || !s.id)) && hit(s, t, 8)))) continue;
        shiftGroup(child, dx, dy);
        mergeGroup(g, child);
        return true;
      }
      return false;
    }
    const out = { fields: {}, frames: [], ops: [], links: [], seams: [], exprs: [], lines: [] };
    let y = 0;
    const lineGroups = R.lines.map((ln) => {
      const lg = emptyGroup();
      let x = 0;
      const cores = [];
      ln.cores.forEach((cid, j) => {
        const cg = clauseGroup(cid);
        if (j > 0 && !RB && contactPlace(lg, cg, null, true)) {
          x = bboxOf(lg.shapes).x1;
          return;
        }
        const b = bboxOf(cg.shapes);
        const cgap = RB ? 30 : CLAUSE_GAP;
        const dx = j === 0 ? 0 : x + cgap - b.x0;
        shiftGroup(cg, dx, 0);
        if (j > 0) cores.push({ seamX: x + cgap / 2 });
        mergeGroup(lg, cg);
        x = bboxOf(lg.shapes).x1;
      });
      let expr = null;
      if (ln.expr) {
        const b = bboxOf(lg.shapes);
        expr = { x: b.x1 + 18 + 14, y: 0, r: 14, word: ln.expr.word };
        lg.shapes.push({ x: expr.x, y: 0, r: 14 });
      }
      return { lg, vseams: cores, expr };
    });
    let all;
    if (RB) all = ribbonAssemble(lineGroups);
    else {
      const widths = lineGroups.map(({ lg }) => bboxOf(lg.shapes));
      lineGroups.forEach(({ lg, vseams, expr }, i) => {
        const b = widths[i];
        const dx = -(b.x0 + b.x1) / 2;
        const dy = y - b.y0;
        shiftGroup(lg, dx, dy);
        if (expr) {
          expr.x += dx;
          expr.y += dy;
          out.exprs.push({ ...expr, line: i });
        }
        const nb = bboxOf(lg.shapes);
        for (const v of vseams) out.seams.push({ kind: "v", x0: v.seamX + dx, x1: v.seamX + dx, y0: nb.y0, y1: nb.y1, line: i });
        out.lines.push({ index: i, y0: nb.y0, y1: nb.y1, x0: nb.x0, x1: nb.x1 });
        for (const [k, v] of lg.pos) out.fields[k] = v;
        out.frames.push(...lg.frames);
        out.ops.push(...lg.ops);
        y = nb.y1 + LINE_GAP;
      });
      all = out.lines.length ? out.lines.reduce((b, l) => ({ x0: Math.min(b.x0, l.x0), x1: Math.max(b.x1, l.x1), y0: Math.min(b.y0, l.y0), y1: Math.max(b.y1, l.y1) }), { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity }) : { x0: 0, y0: 0, x1: 0, y1: 0 };
      R.lines.forEach((ln, i) => {
        if (i === R.lines.length - 1) return;
        const sy = (out.lines[i].y1 + out.lines[i + 1].y0) / 2;
        out.seams.push({ kind: "h", x0: all.x0 - 20, x1: all.x1 + 20, y0: sy, y1: sy, line: i, connector: ln.seamAfter && ln.seamAfter.word ? ln.seamAfter.word : null });
      });
    }
    function ribbonAssemble(groups) {
      const V = opt.dir === "v", width = opt.width || 1400, SEP = 34, ROW_GAP = 30;
      const rows = [];
      let cur = null;
      groups.forEach((G, i) => {
        const b = bboxOf(G.lg.shapes), w = b.x1 - b.x0 + (i ? SEP : 0);
        if (!cur || cur.items.length && cur.w + w > width) {
          cur = { items: [], w: 0 };
          rows.push(cur);
        }
        cur.items.push({ G, i, b });
        cur.w += w;
      });
      let ry = 0;
      const box = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
      rows.forEach((row, ri) => {
        const up = Math.max(...row.items.map((it) => -it.b.y0)), down = Math.max(...row.items.map((it) => it.b.y1));
        const base2 = V ? ry - down : ry + up;
        ry = V ? base2 - up - ROW_GAP : base2 + down + ROW_GAP;
        let x = 0;
        const pts = [], rects = [], segs = [], sents = [];
        for (const { G, i, b } of row.items) {
          if (i) {
            const bx = x + SEP / 2, prev = R.lines[i - 1];
            const sm = { kind: "bar", x0: bx, x1: bx, y0: base2 - up, y1: base2 + down, line: i - 1, connector: prev.seamAfter && prev.seamAfter.word ? prev.seamAfter.word : null, cx: bx, cy: base2 - up - 12 };
            out.seams.push(sm);
            segs.push(sm);
            x += SEP;
          }
          const dx = x - b.x0, dy = base2;
          shiftGroup(G.lg, dx, dy);
          for (const [k, v] of G.lg.pos) {
            out.fields[k] = v;
            pts.push(v);
          }
          out.frames.push(...G.lg.frames);
          rects.push(...G.lg.frames);
          out.ops.push(...G.lg.ops);
          pts.push(...G.lg.ops);
          if (G.expr) {
            const e = { ...G.expr, x: G.expr.x + dx, y: G.expr.y + dy, line: i };
            out.exprs.push(e);
            pts.push(e);
          }
          const nb = bboxOf(G.lg.shapes);
          for (const v of G.vseams) {
            const sm = { kind: "v", x0: v.seamX + dx, x1: v.seamX + dx, y0: nb.y0, y1: nb.y1, line: i };
            out.seams.push(sm);
            segs.push(sm);
          }
          const ln = { index: i, ...nb };
          out.lines.push(ln);
          sents.push(ln);
          x = nb.x1;
        }
        const mx = V && ri % 2 ? (X) => x - X : (X) => X;
        const rot = V ? (X, Y) => [-Y, mx(X)] : (X, Y) => [X, Y];
        for (const p of pts) [p.x, p.y] = rot(p.x, p.y);
        for (const q of [...rects, ...sents]) {
          const a = rot(q.x0, q.y0), c = rot(q.x1, q.y1);
          q.x0 = Math.min(a[0], c[0]);
          q.x1 = Math.max(a[0], c[0]);
          q.y0 = Math.min(a[1], c[1]);
          q.y1 = Math.max(a[1], c[1]);
        }
        for (const sm of segs) {
          [sm.x0, sm.y0] = rot(sm.x0, sm.y0);
          [sm.x1, sm.y1] = rot(sm.x1, sm.y1);
          if (sm.cx != null) {
            [sm.cx, sm.cy] = rot(sm.cx, sm.cy);
            if (V) sm.cx += 0;
          }
        }
        for (const q of sents) {
          box.x0 = Math.min(box.x0, q.x0);
          box.x1 = Math.max(box.x1, q.x1);
          box.y0 = Math.min(box.y0, q.y0);
          box.y1 = Math.max(box.y1, q.y1);
        }
      });
      out.ribbon = { dir: V ? "v" : "h", rows: rows.length };
      return box.x0 < Infinity ? box : { x0: 0, y0: 0, x1: 0, y1: 0 };
    }
    const frameRect = new Map(out.frames.map((f) => [f.core, f]));
    for (const l of R.links) {
      const a = out.fields[l.from], b = out.fields[l.to];
      if (!a || !b) continue;
      const fr = frameRect.get(l.to);
      const toFrame = fr && fr.head === l.from && l.role !== "alt";
      let x2 = b.x, y2 = b.y, r2 = b.r;
      if (toFrame) {
        const cx = (fr.x0 + fr.x1) / 2, cy = (fr.y0 + fr.y1) / 2;
        const p = rayRectExit(cx, cy, a.x, a.y, fr);
        x2 = p.x;
        y2 = p.y;
        r2 = 0;
      }
      const d = Math.hypot(x2 - a.x, y2 - a.y) || 1, ux = (x2 - a.x) / d, uy = (y2 - a.y) / d;
      const e1 = l.role === "alt" ? void 0 : reach(l.from, ux, uy);
      const e2 = l.role === "alt" ? void 0 : toFrame ? 0 : reach(l.to, -ux, -uy);
      out.links.push({ ...l, x1: a.x, y1: a.y, r1: l.role === "alt" ? a.hw : a.r, x2, y2, r2: l.role === "alt" ? b.hw : r2, e1, e2, toFrame: !!toFrame, touching: l.type === "contact" ? contactGap(l, a, b) <= 3 : void 0, arc: RB && l.type === "contact" && contactGap(l, a, b) > 3 });
    }
    function contactGap(l, a, b) {
      const d = Math.hypot(b.x - a.x, b.y - a.y) || 1, ux = (b.x - a.x) / d, uy = (b.y - a.y) / d;
      return d - support(l.from, ux, uy) - support(l.to, -ux, -uy);
    }
    for (const f of out.frames) {
      if (f.register !== "say") continue;
      const ag = R.links.find((l) => l.from === f.head && l.role === "ag");
      if (ag && out.fields[ag.to]) f.tailTo = { x: out.fields[ag.to].x, y: out.fields[ag.to].y };
    }
    const ext = [...Object.values(out.fields).map((p) => ({ x0: p.x - p.r, x1: p.x + p.r, y0: p.y - p.r, y1: p.y + p.r })), ...out.frames, ...out.ops.map((o) => ({ x0: o.x - o.r - 4, x1: o.x + o.r + 4, y0: o.y - o.r, y1: o.y + o.r + RULER }))];
    out.bbox = ext.length ? bboxOf(ext) : { x0: -50, y0: -50, x1: 50, y1: 50 };
    out.bbox.x0 = Math.min(out.bbox.x0, all.x0 - 20);
    out.bbox.x1 = Math.max(out.bbox.x1, all.x1 + 20);
    return out;
  }
  function rayRectExit(cx, cy, px, py, q) {
    const dx = px - cx, dy = py - cy;
    const tx = dx ? ((dx > 0 ? q.x1 : q.x0) - cx) / dx : Infinity;
    const ty = dy ? ((dy > 0 ? q.y1 : q.y0) - cy) / dy : Infinity;
    const t = Math.min(Math.abs(tx), Math.abs(ty));
    return { x: cx + dx * t, y: cy + dy * t };
  }
  function checkLayout(R, L) {
    const problems = [];
    const ids = Object.keys(L.fields);
    const frameOf = new Map(R.fields.map((f) => [f.id, f.frame]));
    for (let i = 0; i < ids.length; i++) {
      for (let j = i + 1; j < ids.length; j++) {
        const a = L.fields[ids[i]], b = L.fields[ids[j]];
        const fa = R.fields.find((f) => f.id === ids[i]), fb = R.fields.find((f) => f.id === ids[j]);
        const focusPair = fa.focus && fa.parent === fb.id || fb.focus && fb.parent === fa.id || R.links.some((l) => l.type === "contact" && (l.from === fa.id && l.to === fb.id || l.from === fb.id && l.to === fa.id));
        if (!focusPair && Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r - 1) problems.push(`наложение ${ids[i]} и ${ids[j]}`);
      }
    }
    for (const o of L.ops) for (const id of ids) {
      const p = L.fields[id];
      if (Math.hypot(o.x - p.x, o.y - p.y) < o.r + p.r - 1) problems.push(`оператор над ${o.over} задевает ${id}`);
    }
    for (const f of L.frames) {
      for (const id of ids) {
        if (isInside(frameOf, id, f.id, R)) continue;
        if (R.links.some((l) => l.type === "contact" && l.to === id && isInside(frameOf, l.from, f.id, R))) continue;
        const p = L.fields[id];
        if (circleRect({ x: p.x, y: p.y, r: p.r }, f, -1)) problems.push(`поле ${id} заходит в рамку ${f.id}`);
      }
    }
    for (const l of R.links) {
      if (l.role === "alt" || !(l.role in ROLE_ANGLE)) continue;
      const a = L.fields[l.from];
      if (l.type === "contact") {
        const lk = L.links.find((x) => x.type === "contact" && x.from === l.from && x.to === l.to);
        if (!lk || !lk.touching) problems.push(`касание ${l.from}–${l.to} не вышло: контуры не соприкасаются`);
      }
      const fr = L.frames.find((f) => f.core === l.to && f.head === l.from);
      const b = fr ? { x: (fr.x0 + fr.x1) / 2, y: (fr.y0 + fr.y1) / 2 } : L.fields[l.to];
      let d = Math.atan2(b.y - a.y, b.x - a.x) - ROLE_ANGLE[l.role];
      d = Math.atan2(Math.sin(d), Math.cos(d));
      if (Math.abs(d) > SECTOR_HALF + 1e-6) problems.push(`${l.to} вне сектора роли ${l.role} (${Math.round(d * 180 / Math.PI)}°)`);
    }
    return problems;
  }
  function isInside(frameOf, fieldId, frameId, R) {
    let f = frameOf.get(fieldId);
    const parent = new Map(R.frames.map((x) => [x.id, x.parent]));
    while (f) {
      if (f === frameId) return true;
      f = parent.get(f);
    }
    return false;
  }

  // src/core/index.js
  var CAT = Object.fromEntries(ROOTS.map((r) => [r.id, r.cat]));
  var ROW_WORD = { abs: "отвлечённое", neu: "обычное", con: "вещественное" };
  var MOD_WORD = { re: "реалис", pot: "потенциалис", opt: "оптатив", dub: "дубитатив", irr: "ирреалис" };
  var mergeIndex = null;
  function merges() {
    if (mergeIndex) return mergeIndex;
    const { cte, csv } = specMerges();
    const idx = { cte: /* @__PURE__ */ new Map(), csv: /* @__PURE__ */ new Map() };
    for (const [k, groups] of Object.entries({ cte, csv })) for (const g of groups) for (const w of g) idx[k].set(w.id, g.filter((x) => x.id !== w.id).map((x) => x.id));
    mergeIndex = idx;
    return idx;
  }
  function notes(r) {
    const out = [];
    for (const f of r.fields) {
      if (!f.word || !f.category) continue;
      const name2 = lemma(f.word);
      const v = verdict(categoryDistance(f.category, f.row, f.mod));
      if (v === "neutralized") out.push({ level: "unreadable", field: f.id, text: `«${name2}»: в клетке «${ROW_WORD[f.row]}, ${MOD_WORD[f.mod]}» категория (${CAT[f.category]}) глазом не различима` });
      else if (v === "disputed") out.push({ level: "disputed", field: f.id, text: `«${name2}»: категория в этой клетке различима лишь рядом с соседями` });
      if (["pot", "opt", "dub"].includes(f.mod) && !(r.frame && r.frame.tune)) out.push({ level: "disputed", field: f.id, text: `«${name2}»: модальность (${MOD_WORD[f.mod]}) на ненастроенном листе читается только регистрово` });
      if (f.spec !== "bsc" && f.node.lex.kind === "word") {
        const m = merges()[f.spec].get(f.node.lex.id);
        if (m && m.length) out.push({ level: "unreadable", field: f.id, text: `«${name2}» в ${f.spec === "cte" ? "сути" : "облике"} сливается с: ${m.map((id) => lemma(lookup(id))).join(", ")}` });
      }
      if (f.word.layers.length + (f.tense ? 1 : 0) + (f.negHalo ? 1 : 0) > 4) out.push({ level: "disputed", field: f.id, text: `«${name2}»: на поле больше четырёх знаков — читается тяжело` });
      const g = toGamutOklch(f.body);
      if (deltaE(oklchToOklab(g), oklchToOklab(f.body)) >= THRESHOLDS.neutralized) out.push({ level: "unrendered", field: f.id, text: `«${name2}»: цвет тела вне охвата экрана — нарисован ближайшим` });
      if (f.node.lex.kind === "word" && f.word.row && f.row !== f.word.row && !f.word.derived) out.push({ level: "marked", field: f.id, text: `«${name2}»: не в своей строке (${ROW_WORD[f.word.row]} → ${ROW_WORD[f.row]})` });
      if (f.ess === "rpv") out.push({ level: "marked", field: f.id, text: `«${name2}»: представляемое — переворот или выемка` });
      if (f.focus) out.push({ level: "marked", field: f.id, text: `«${name2}»: в фокусе — внахлёст поверх головы` });
    }
    try {
      const L = layout(r);
      const fs = r.fields.filter((f) => f.word && f.body);
      for (const f of fs) {
        const a = L.fields[f.id];
        for (const g of fs) {
          const b = L.fields[g.id];
          if (g === f || b.r < a.r * 1.4 || g.category === f.category) continue;
          if (Math.hypot(a.x - b.x, a.y - b.y) > a.r + b.r + 30) continue;
          const k = 0.25 * Math.min(1, (b.r / a.r - 1) / 2);
          const me = oklchToOklab(f.body), big = oklchToOklab(g.body);
          const seen = me.map((v, i) => v + k * (v - big[i]));
          if (deltaE(seen, me) < THRESHOLDS.neutralized) continue;
          const others = ROOTS.filter((x) => x.id !== f.category).map((x) => ({ id: x.id, before: deltaE(me, bodyLab(x.id, 1, f.row, f.mod)), after: deltaE(seen, bodyLab(x.id, 1, f.row, f.mod)) }));
          const worst = others.filter((o) => o.after < THRESHOLDS.identify && o.after < o.before - 0.01).sort((p, q) => p.after - q.after)[0];
          if (worst && !out.some((n) => n.field === f.id && /контраст/.test(n.text))) out.push({ level: "disputed", field: f.id, text: `«${lemma(f.word)}» рядом с большим «${lemma(g.word)}»: одновременный контраст подводит его к категории «${CAT[worst.id]}» — спорно` });
        }
      }
    } catch (e) {
    }
    return out;
  }
  function steps(r) {
    const out = [];
    const fr = r.frame || {};
    out.push(["Лист", (fr.tune ? "настроен (камертон)" : "без камертона") + (fr.reg ? `, регистр ${fr.reg}` : "") + (fr.dia ? `, диалект ${fr.dia}` : "")]);
    const cores = r.fields.filter((f) => f.core && f.depth === 0);
    out.push(["Ядро", cores.map((c) => c.word ? lemma(c.word) : "?").join("; ")]);
    if (r.operators.length || r.lines.some((l) => l.expr)) out.push(["Операторы", r.operators.map((o) => `${o.illoc === "asr" ? "утверждение" : { ver: "вопрос", dir: "повеление", dec: "объявление", adm: "предостережение" }[o.illoc]}${o.achro ? ", " + o.achro.sense : ""}`).concat(r.lines.filter((l) => l.expr).map((l) => "возглас: " + lemma(l.expr.word))).join("; ")]);
    const ws = r.fields.filter((f) => f.word);
    out.push(["Категории", ws.map((f) => `${lemma(f.word)} — ${CAT[f.category]}`).join("; ")]);
    out.push(["Абстрактность и модальность", ws.map((f) => `${lemma(f.word)}: ${ROW_WORD[f.row]}, ${MOD_WORD[f.mod]}`).join("; ")]);
    const t = ws.filter((f) => f.tense);
    if (t.length) out.push(["Время", t.map((f) => `${lemma(f.word)}: ${{ 1: "настоящее", 2: "прошедшее", 3: "будущее" }[f.tense.step]}${f.tense.remote ? ", давнее" : ""}`).join("; ")]);
    return out;
  }
  function processText(src) {
    let tree;
    try {
      tree = parse(src);
    } catch (e) {
      return { errors: [e.message], problems: [], notes: [] };
    }
    const problems = check(tree, lookup);
    const r = realize(tree);
    return {
      errors: [],
      problems,
      tree,
      realized: r,
      canonical: serialize(tree),
      gloss: gloss(tree, lookup),
      interlinear: interlinear(tree, lookup),
      description: describe(r),
      steps: steps(r),
      notes: notes(r)
    };
  }

  // src/core/edit.js
  function walk(tree) {
    const out = [];
    const visitField = (node, addr, ctx) => {
      out.push({ addr, node, ...ctx });
      (node.deps || []).forEach((d, k) => visitDep(d, addr + "/" + k, { owner: node, ownerAddr: addr, dep: d, depIndex: k, line: ctx.line, clauseIndex: ctx.clauseIndex }));
    };
    const visitDep = (d, addr, ctx) => {
      if (d.item.type === "field" && d.item.lex.kind === "ref") return;
      if (d.item.type === "clause") visitClause(d.item, addr + "@", { ...ctx, embedded: true });
      else visitField(d.item, addr, { ...ctx, core: false, clause: null });
    };
    const visitClause = (c, addr, ctx) => {
      if (c.head.type === "alt") {
        c.head.alts.forEach((a, k) => out.push({ addr: addr + "~" + k, node: a, ...ctx, core: true, clause: c, alt: c.head, altIndex: k }));
        (c.head.deps || []).forEach((d, k) => visitDep(d, addr + "~0/" + k, { owner: c.head, ownerAddr: addr + "~0", dep: d, depIndex: k, line: ctx.line, clauseIndex: ctx.clauseIndex }));
      } else visitField(c.head, addr, { ...ctx, core: true, clause: c });
    };
    tree.lines.forEach((ln, i) => ln.clauses.forEach((c, j) => visitClause(c, `${i}.${j}`, { line: i, clauseIndex: j, owner: null, dep: null })));
    return out;
  }
  function find(tree, addr) {
    return walk(tree).find((e) => e.addr === addr) || null;
  }
  function addrOfNode(tree, node) {
    const e = walk(tree).find((x) => x.node === node);
    return e ? e.addr : null;
  }
  function bodyRoot(node) {
    const l = node.lex;
    if (l.kind === "word") return lookup(l.id)?.body.root || null;
    if (l.kind === "pron") return "blu";
    if (l.kind === "fuse") return lookup(l.parts[0])?.body.root || null;
    if (l.kind === "carrier") return l.label === "place" ? "grn" : "blu";
    if (l.kind === "number") return "yel";
    if (l.kind === "formula") return /^([a-z]{3})/.exec(l.f)[1];
    return null;
  }
  function allowedCats(e) {
    const r = bodyRoot(e.node);
    const g = e.node.gram;
    const plain = ["word", "pron", "fuse", "formula", "number"].includes(e.node.lex.kind);
    const cats = [];
    if (!plain) return cats;
    cats.push("row", "mod", "def", "num");
    if (r === "yel" && e.node.lex.kind !== "number") cats.push("meas");
    if (["du", "pc", "pl"].includes(g.num)) cats.push("sep", "sim", "aff");
    if (r === "blu") cats.push("person");
    cats.push("spec", "ctx", "ess");
    if (r === "red" && g.spec !== "cte") cats.push("aspect", "phase");
    cats.push("ext", "evid");
    if (e.core) cats.push("tense", "neg", "voice", "val");
    if (e.dep && e.owner && walkCoreOf(e)) cats.push("foc");
    return cats;
  }
  var walkCoreOf = (e) => !!(e.owner && e.ownerAddr && /^\d+\.\d+(~\d+)?$|@$/.test(e.ownerAddr));
  function setGram(tree, addr, cat, val) {
    const e = find(tree, addr);
    if (!e) throw new Error("нет поля " + addr);
    const n = e.node;
    if (n.lex.kind === "pron" && n.implied && cat in n.implied) {
      n.lex = { kind: "word", id: n.lex.lex };
      delete n.implied;
    }
    if (val == null) delete n.gram[cat];
    else n.gram[cat] = val;
    if (cat === "num" && !["du", "pc", "pl"].includes(val)) {
      delete n.gram.sep;
      delete n.gram.sim;
    }
    if (cat === "spec" && val === "cte") {
      delete n.gram.aspect;
      delete n.gram.phase;
    }
    return tree;
  }
  function setLex(tree, addr, lex2) {
    const e = find(tree, addr);
    const n = e.node;
    if (n.lex.kind === "pron" && n.implied) for (const c of Object.keys(n.implied)) delete n.gram[c];
    delete n.implied;
    n.lex = lex2;
    if (lex2.kind === "pron") {
      n.implied = {};
      for (const t of lex2.tags) {
        const c = TAG2CAT[t];
        n.gram[c] = t;
        n.implied[c] = t;
      }
    }
    const allowed = new Set(allowedCats({ ...e, node: n }));
    for (const c of Object.keys(n.gram)) if (!allowed.has(c)) delete n.gram[c];
    return tree;
  }
  function toggleDeriv(tree, addr, d) {
    const n = find(tree, addr).node;
    const k = n.deriv.indexOf(d);
    if (k >= 0) n.deriv.splice(k, 1);
    else n.deriv.push(d);
    return tree;
  }
  var newField = (lex2) => ({ type: "field", lex: lex2, deriv: [], gram: {}, deps: [] });
  var lexOf = (id) => {
    const PRON3 = { i: ["man", ["p1", "def"]], you: ["man", ["p2", "def"]], we: ["man", ["incl", "pl", "def"]], wex: ["man", ["excl", "pl", "def"]] };
    if (PRON3[id]) return { kind: "pron", id, lex: PRON3[id][0], tags: PRON3[id][1] };
    if (id === "_") return { kind: "gap" };
    if (/^[0-9]+$/.test(id)) return { kind: "number", value: +id, text: id };
    if (id.startsWith("=")) return { kind: "swatch", root: id.slice(1) };
    {
      const m = /^"([^"]*)"@(being|thing|place)$/.exec(id);
      if (m) return { kind: "carrier", text: m[1], label: m[2] };
    }
    return { kind: "word", id };
  };
  function fieldOf(id) {
    const f = newField(lexOf(id));
    if (f.lex.kind === "pron") {
      f.implied = {};
      for (const t of f.lex.tags) {
        const c = TAG2CAT[t];
        f.gram[c] = t;
        f.implied[c] = t;
      }
    }
    return f;
  }
  function addDep(tree, ownerAddr, role, item, opt = {}) {
    const e = find(tree, ownerAddr);
    const owner = e.alt || e.node;
    const it = opt.clause ? { type: "clause", ops: [], head: item, embedded: true } : item;
    const dep = { role, rel: opt.rel || null, link: opt.clause ? "spiral" : opt.link || "stretch", register: opt.register || null, item: it };
    owner.deps.push(dep);
    const k = owner.deps.length - 1;
    return (e.alt ? ownerAddr.replace(/~\d+$/, "~0") : ownerAddr) + "/" + k + (opt.clause ? "@" : "");
  }
  function depEntry(tree, addr) {
    const base2 = addr.endsWith("@") ? addr.slice(0, -1) : addr;
    const m = /^(.*)\/(\d+)$/.exec(base2);
    if (!m) return null;
    const owner = find(tree, m[1]);
    if (!owner) return null;
    const o = owner.alt && /~\d+$/.test(m[1]) ? owner.alt : owner.node;
    return { owner: o, ownerAddr: m[1], index: +m[2], dep: o.deps[+m[2]] };
  }
  function setDep(tree, addr, patch) {
    const d = depEntry(tree, addr);
    if (!d) throw new Error("не зависимый: " + addr);
    Object.assign(d.dep, patch);
    if (d.dep.item.type !== "clause" && d.dep.link === "spiral") d.dep.link = "stretch";
    if (d.dep.link !== "spiral") d.dep.register = null;
    return tree;
  }
  function wrapClause(tree, addr) {
    const d = depEntry(tree, addr);
    if (!d || d.dep.item.type === "clause") return addr;
    d.dep.item = { type: "clause", ops: [], head: d.dep.item, embedded: true };
    d.dep.link = "spiral";
    return addr + "@";
  }
  function unwrapClause(tree, addr) {
    const d = depEntry(tree, addr);
    if (!d || d.dep.item.type !== "clause" || d.dep.item.head.type === "alt") return addr;
    d.dep.item = d.dep.item.head;
    d.dep.link = "stretch";
    d.dep.register = null;
    return addr.replace(/@$/, "");
  }
  function moveDep(tree, addr, toIndex) {
    const d = depEntry(tree, addr);
    const list = d.owner.deps;
    const [x] = list.splice(d.index, 1);
    list.splice(Math.max(0, Math.min(list.length, toIndex)), 0, x);
    return d.ownerAddr + "/" + list.indexOf(x) + (addr.endsWith("@") ? "@" : "");
  }
  function reparent(tree, addr, ownerAddr, role) {
    if (ownerAddr === addr || ownerAddr.startsWith(addr.replace(/@$/, "") + "/")) return addr;
    const d = depEntry(tree, addr);
    const target = find(tree, ownerAddr);
    if (!d || !target) return addr;
    const owner = target.alt || target.node;
    const [x] = d.owner.deps.splice(d.index, 1);
    x.role = role;
    owner.deps.push(x);
    const node = x.item.type === "clause" ? x.item.head.type === "alt" ? x.item.head.alts[0] : x.item.head : x.item;
    return addrOfNode(tree, node);
  }
  function makeContact(tree, addr, targetAddr) {
    const d = depEntry(tree, addr), t = find(tree, targetAddr);
    if (!d || !t) return addr;
    const used = new Set(walk(tree).map((x) => x.node.bind).filter(Boolean));
    if (!t.node.bind) {
      let k = 0;
      while (used.has(String.fromCharCode(97 + k))) k++;
      t.node.bind = String.fromCharCode(97 + k);
    }
    d.dep.item = { type: "field", lex: { kind: "ref", name: t.node.bind }, deriv: [], gram: {}, deps: [] };
    d.dep.link = "stretch";
    return targetAddr;
  }
  function remove(tree, addr) {
    const d = depEntry(tree, addr);
    if (d) {
      d.owner.deps.splice(d.index, 1);
      return tree;
    }
    const m = /^(\d+)\.(\d+)(?:~(\d+))?$/.exec(addr);
    if (!m) return tree;
    const [i, j, k] = [+m[1], +m[2], m[3] != null ? +m[3] : null];
    const ln = tree.lines[i];
    const c = ln.clauses[j];
    if (k != null && c.head.type === "alt") {
      c.head.alts.splice(k, 1);
      if (c.head.alts.length === 1) {
        const a = c.head.alts[0];
        a.deps = c.head.deps;
        c.head = a;
      }
      return tree;
    }
    if (ln.clauses.length > 1) {
      ln.clauses.splice(j, 1);
      return tree;
    }
    if (tree.lines.length > 1) {
      tree.lines.splice(i, 1);
      tree.seams.splice(Math.max(0, i - 1), 1);
      return tree;
    }
    ln.clauses[0] = { type: "clause", ops: [], head: newField({ kind: "gap" }) };
    return tree;
  }
  function addLine(tree, item, connector = null) {
    tree.lines.push({ type: "line", clauses: [{ type: "clause", ops: [], head: item }], expr: null });
    if (tree.lines.length > 1) tree.seams.push(connector);
    return `${tree.lines.length - 1}.0`;
  }
  function addCoordinate(tree, lineIdx, item) {
    const ln = tree.lines[lineIdx];
    ln.clauses.push({ type: "clause", ops: [], head: item });
    return `${lineIdx}.${ln.clauses.length - 1}`;
  }
  function setSeam(tree, i, connector) {
    tree.seams[i] = connector || null;
    return tree;
  }
  function setExpr(tree, lineIdx, mag) {
    tree.lines[lineIdx].expr = mag || null;
    return tree;
  }
  function setOps(tree, addr, ops) {
    const e = find(tree, addr);
    if (!e || !e.clause) throw new Error("не ядро: " + addr);
    e.clause.ops = ops.filter((o) => o.illoc || o.grade || o.sanction).map((o) => {
      const op2 = { illoc: o.illoc || "asr", grade: o.grade || (o.illoc && o.illoc !== "asr" || o.sanction ? "G1" : null) };
      if (o.sanction) op2.sanction = o.sanction;
      return op2;
    });
    return tree;
  }
  function setFrame(tree, patch) {
    tree.frame = { tune: false, ...tree.frame || {}, ...patch };
    if (!tree.frame.tune && !tree.frame.reg && !tree.frame.dia) tree.frame = null;
    return tree;
  }
  function roleAt(angle, isCore) {
    const a = Math.atan2(Math.sin(angle), Math.cos(angle));
    const deg = a * 180 / Math.PI;
    if (!isCore && deg > 22.5 && deg < 67.5) return "rel";
    if (deg >= -45 && deg < 45) return "pt";
    if (deg >= 45 && deg < 135) return "circ";
    if (deg >= -135 && deg < -45) return "mod";
    return "ag";
  }

  // src/ui/state.js
  var state = {
    text: "_",
    sel: null,
    // адрес выбранного поля или { seam: i }
    past: [],
    future: [],
    schema: true,
    // подписи схемы поверх листа
    motion: true,
    // подвижные формы
    theme: "night",
    // письмо: night (цвет), engraving (гравюра), ink, pencil (скоропись)
    view: "sheet",
    // вид: sheet (лист), h (лента строками), v (лента столбцами-бустрофедоном)
    listeners: []
  };
  var MAX = 300;
  function onChange(fn) {
    state.listeners.push(fn);
  }
  function emit(why) {
    for (const fn of state.listeners) fn(why);
  }
  function commit(text, opt = {}) {
    if (text === state.text && opt.sel === void 0) return;
    if (text !== state.text && !opt.noHistory) {
      state.past.push({ text: state.text, sel: state.sel });
      if (state.past.length > MAX) state.past.shift();
      state.future.length = 0;
    }
    state.text = text;
    if (opt.sel !== void 0) state.sel = opt.sel;
    if (!opt.noHash) writeHash();
    emit(opt.why || "edit");
  }
  function edit(fn) {
    const tree = parse(state.text);
    const sel = fn(tree);
    commit(serialize(tree), { sel: sel === void 0 ? state.sel : sel });
  }
  function select(sel) {
    state.sel = sel;
    emit("select");
  }
  function undo() {
    if (!state.past.length) return;
    state.future.push({ text: state.text, sel: state.sel });
    const p = state.past.pop();
    state.text = p.text;
    state.sel = p.sel;
    writeHash();
    emit("undo");
  }
  function redo() {
    if (!state.future.length) return;
    state.past.push({ text: state.text, sel: state.sel });
    const p = state.future.pop();
    state.text = p.text;
    state.sel = p.sel;
    writeHash();
    emit("redo");
  }
  function setView(key2, val) {
    state[key2] = val;
    emit("view");
  }
  var timer = null;
  function writeHash() {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const h = "#t=" + encodeURIComponent(state.text);
      if (location.hash !== h) history.replaceState(null, "", h);
    }, 120);
  }
  function readHash() {
    const m = /^#t=(.*)$/s.exec(location.hash);
    if (!m) return null;
    try {
      return decodeURIComponent(m[1]);
    } catch (e) {
      return null;
    }
  }

  // src/render/canvas/numeral.js
  function numeralCellMetrics(cell, r, minRadius = 1.3, maxRatio = 0.13, dotRatio = 0.34) {
    const R = r * 0.92;
    const far = Math.max(0.01, ...cell.points.map(({ x, y }) => Math.hypot(x, y)));
    const pitch = cell.pitch || 1;
    const scale = Math.min(R * 1.3, R * 0.84 / (far + pitch * 0.36));
    const step = pitch * scale;
    const radius = Math.max(minRadius, Math.min(r * maxRatio, step * dotRatio));
    return { scale, step, radius: cell.divider ? Math.min(radius, step * dotRatio) : radius };
  }
  function drawNumeralDivider(ctx, divider, cx, { scale, step }, color) {
    if (!divider) return;
    const [a, b] = divider;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.min(1.2, step * 0.14);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx + a.x * scale, a.y * scale);
    ctx.lineTo(cx + b.x * scale, b.y * scale);
    ctx.stroke();
    ctx.restore();
  }

  // src/render/canvas/hand.js
  var HAND_INK = "#23232e";
  var HAND_PAPER = "#fbf8f0";
  var GRAPHITE = "#6a6a72";
  var isHand = (theme) => theme === "ink" || theme === "pencil";
  var TILT = { 1: 0, 2: -15, 3: 15 };
  var ROW_STROKES = { abs: 1, neu: 2, con: 3 };
  var MOD_DASH = { pot: [5, 3], opt: [0.1, 3.6], dub: [0.1, 9], irr: [2.5, 30] };
  var pencilMemo = /* @__PURE__ */ new Map();
  function pencil(root) {
    if (!pencilMemo.has(root)) {
      const c = layerLch(root, 1);
      pencilMemo.set(root, c ? oklchToHex([Math.min(c[0], 0.66), c[1], c[2]]) : GRAPHITE);
    }
    return pencilMemo.get(root);
  }
  var inkOf = (theme) => theme === "pencil" ? (root) => root && HATCH[root] ? pencil(root) : GRAPHITE : () => HAND_INK;
  function wobble(seed) {
    const r = rng("w" + seed), a = r() * 6.28, b = r() * 6.28, c = r() * 6.28;
    return (s) => 0.5 * Math.sin(s / 9 + a) + 0.32 * Math.sin(s / 4.3 + b) + 0.18 * Math.sin(s / 2.1 + c);
  }
  function pen(ctx, pts, { closed = false, amp = 0.9, seed } = {}) {
    if (pts.length < 2) return;
    const P2 = closed ? [...pts, pts[0]] : pts;
    const w = wobble(seed ?? hash(P2.slice(0, 2).flat().map((v) => Math.round(v)).join(",")));
    ctx.beginPath();
    let s = 0, first = true;
    for (let i = 0; i < P2.length - 1; i++) {
      const [x0, y0] = P2[i], [x1, y1] = P2[i + 1];
      const d = Math.hypot(x1 - x0, y1 - y0);
      if (!d) continue;
      const nx = -(y1 - y0) / d, ny = (x1 - x0) / d, n = Math.max(1, Math.ceil(d / 3));
      for (let k = first ? 0 : 1; k <= n; k++) {
        const t = k / n, o = amp * w(s + t * d);
        const x = x0 + (x1 - x0) * t + nx * o, y = y0 + (y1 - y0) * t + ny * o;
        if (first) {
          ctx.moveTo(x, y);
          first = false;
        } else ctx.lineTo(x, y);
      }
      s += d;
    }
    if (closed) ctx.closePath();
    ctx.stroke();
  }
  var ring2 = (r, cx = 0, cy = 0, n = 40) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos(i / n * Math.PI * 2), cy + r * Math.sin(i / n * Math.PI * 2)]);
  var rectPts = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  var shift = (poly, dx, dy, k = 1) => poly.map(([x, y]) => [x * k + dx, y * k + dy]);
  function dot(ctx, x, y, r) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  function toneMark(ctx, root, { step = 1, row = "neu", x = 0, y = 0, len = 14, color = HAND_INK, width = 1.7, strokes } = {}) {
    const h = HATCH[root];
    if (!h) return;
    const n = strokes || ROW_STROKES[row] || 2, gap = Math.max(3, len * 0.34);
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    const dirOf = (a0) => {
      const a = (a0 + TILT[step]) * Math.PI / 180;
      return [Math.cos(a), Math.sin(a)];
    };
    for (const a0 of h.lines || []) {
      const [dx, dy] = dirOf(a0), nx = -dy, ny = dx;
      for (let k = 0; k < n; k++) {
        const o = (k - (n - 1) / 2) * gap, cx = x + nx * o, cy = y + ny * o;
        pen(ctx, [[cx - dx * len / 2, cy - dy * len / 2], [cx + dx * len / 2, cy + dy * len / 2]], { amp: 0.45, seed: root + k + a0 });
        if (h.dots) dot(ctx, cx + nx * gap * 0.5, cy + ny * gap * 0.5, width * 0.95);
      }
    }
    if (h.dots === "only") {
      const [dx, dy] = dirOf(90), nx = -dy, ny = dx;
      for (let k = 0; k < n; k++) {
        const o = (k - (n - 1) / 2) * gap;
        for (const t of [-0.26, 0.26]) dot(ctx, x + nx * o + dx * len * t, y + ny * o + dy * len * t, width * 1.05);
      }
    }
    ctx.restore();
  }
  function modMark(ctx, mod, x, y, color = HAND_INK, w = 18) {
    if (!MOD_DASH[mod]) return;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";
    ctx.setLineDash(MOD_DASH[mod]);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y);
    ctx.stroke();
    ctx.restore();
  }
  function drawFieldHand(ctx, fd, box, opt = {}) {
    const ink = inkOf(opt.theme), r = box.base || box.r;
    const gr = ink(null);
    ctx.save();
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    if (fd.gap) {
      ctx.strokeStyle = gr;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 4]);
      pen(ctx, ring2(r * 0.82), { closed: true });
    } else if (fd.swatch) {
      ctx.strokeStyle = gr;
      ctx.lineWidth = 1.4;
      pen(ctx, rectPts(-14, -10, 14, 10), { closed: true });
      pen(ctx, rectPts(-18, -14, 18, 14), { closed: true });
      toneMark(ctx, fd.swatch, { len: 12, color: ink(fd.swatch), row: "neu" });
    } else if (fd.carrier) {
      const w = box.hw, h = box.hh, root = fd.carrier.label === "place" ? "grn" : "blu";
      ctx.strokeStyle = gr;
      ctx.lineWidth = 1.4;
      pen(ctx, rectPts(-w, -h, w, h), { closed: true });
      pen(ctx, [[-w + 9, -h], [-w + 9, h]]);
      toneMark(ctx, root, { x: -w + 4.5, len: 9, color: ink(root), strokes: 1, width: 1.3 });
      ctx.fillStyle = HAND_INK;
      ctx.font = 'italic 13px "PT Serif", Georgia, serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(fd.carrier.text, 5, 1);
    } else if (fd.unknown) {
      ctx.strokeStyle = gr;
      ctx.lineWidth = 1.6;
      pen(ctx, ring2(r * 0.8), { closed: true });
      ctx.fillStyle = gr;
      ctx.font = `${Math.round(r * 0.8)}px serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("?", 0, 2);
    } else if (fd.numeral) numeral(ctx, fd, box, ink);
    else word(ctx, fd, box, ink, opt.theme);
    ctx.restore();
  }
  function word(ctx, fd, box, ink, theme) {
    const r = box.base || box.r;
    const parts = [{ w: fd.word, layers: fd.layers }, ...(fd.fused || []).map((p) => ({ w: p.word, layers: p.layers }))];
    const n = parts.length;
    const xs = parts.map((_, i) => n === 1 ? 0 : -box.hw + r + i * 1.3 * r);
    const polys = parts.map((p, i) => shift(fd.spec === "cte" ? blob(r, fd.id + ":" + i) : silhouette(p.w.sil, r, null, fd.ess === "rpv"), xs[i], 0));
    const red = fd.word.body.root === "red";
    parts.forEach((p, i) => {
      const poly = polys[i], base2 = poly.map(([x, y]) => [x - xs[i], y]), col = ink(p.w.body.root), seed = fd.id + ":" + i;
      ctx.strokeStyle = col;
      ctx.fillStyle = col;
      const halos = p.layers.filter((l) => l.kind === "halo").map((l) => l.tone);
      if (fd.negHalo && i === 0) halos.push("blk");
      for (const tone of halos) {
        ctx.save();
        ctx.strokeStyle = ink(null);
        if (tone === "wht") {
          ctx.lineWidth = 1.1;
          ctx.setLineDash([1, 4]);
          pen(ctx, shift(base2, xs[i], 0, 1.2), { closed: true, seed: seed + "hw" });
        } else {
          ctx.lineWidth = 3.6;
          pen(ctx, shift(base2, xs[i], 0, 1.15), { closed: true, seed: seed + "hb" });
        }
        ctx.restore();
      }
      if (red && fd.spec !== "cte") {
        ctx.save();
        ctx.lineWidth = 0.9;
        if (fd.aspect === "ipf") for (const k of [1.08, 1.17]) pen(ctx, shift(base2, xs[i], 0, k), { closed: true, seed: seed + k });
        if (fd.aspect === "hab") {
          ctx.setLineDash([7, 4]);
          for (const k of [1.2, 1.38]) pen(ctx, shift(base2, xs[i], 0, k), { closed: true, seed: seed + k });
        }
        if (fd.aspect === "prog") {
          ctx.lineWidth = 1.3;
          [-0.35, 0, 0.35].forEach((t, j) => pen(ctx, [[xs[i] - r * (1.15 + j * 0.06), t * r], [xs[i] - r * (1.55 + j * 0.12), t * r]], { seed: seed + "pg" + j }));
        }
        ctx.restore();
      }
      if (fd.spec === "cte") {
        ctx.save();
        ctx.lineWidth = 1;
        ctx.setLineDash([1, 3.5]);
        pen(ctx, poly, { closed: true, seed });
        ctx.restore();
      } else edgeHand(ctx, poly, red ? fd : {}, fd.aspect === "pf" ? 3 : 1.6, seed);
      const acc = p.layers.find((l) => l.kind === "acc");
      const a = acc ? ACC_AT[p.w.sil] || ACC_AT.cir : null;
      const mx = xs[i] + (a ? -a[0] * r * 0.55 : 0), my = a ? -a[1] * r * 0.55 : 0;
      const body = { step: p.w.body.step, row: fd.row, color: col };
      if (fd.spec === "csv") {
        for (const k of [0, Math.floor(poly.length / 3), Math.floor(2 * poly.length / 3)]) toneMark(ctx, p.w.body.root, { ...body, x: poly[k][0], y: poly[k][1], len: r * 0.32, strokes: 1 });
      } else toneMark(ctx, p.w.body.root, { ...body, x: mx, y: my, len: r * 0.52 });
      if (fd.person && fd.person !== "p3") {
        const rnd = rng(fd.id + "ph");
        let k = 0, tries = 0;
        while (k < 9 && tries++ < 900) {
          const x = (rnd() * 2 - 1) * r, y = (rnd() * 2 - 1) * r, d = Math.hypot(x, y) / r;
          const zone = fd.person === "p1" ? d < 0.42 : fd.person === "p2" ? y > 0.25 * r : fd.person === "incl" ? Math.hypot(x, y + 0.12 * r) < 0.3 * r || y > 0.55 * r : [[-0.4, -0.3], [0.4, -0.2], [-0.02, 0.42]].some(([u, v]) => Math.hypot(x / r - u, y / r - v) < 0.18);
          if (zone && inside(base2, x, y)) {
            ctx.fillStyle = ink(null);
            dot(ctx, xs[i] + x, y, 1.5);
            k++;
          }
        }
      }
      if (fd.num && fd.num !== "sg") {
        ctx.save();
        ctx.beginPath();
        poly.forEach(([x, y], k) => k ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
        ctx.closePath();
        ctx.clip();
        ctx.strokeStyle = ink(null);
        ctx.lineWidth = 1;
        if (fd.sep === "fused") for (const q of thin(grains(fd.num, fd.sim, r, fd.id + "grain").filter((q2) => inside(base2, q2.x, q2.y)), fd.num === "pl" ? 18 : 10)) pen(ctx, ring2(q.s / 2, xs[i] + q.x, q.y, 12), { closed: true, amp: 0.3 });
        else {
          let cells = voronoi(textureSeeds(fd.num, fd.sim || "same", r, fd.id), r * 1.4);
          if (fd.sim === "fuzzy") cells = cells.map((c) => roughen(c, r * 0.16));
          if (fd.sep === "apart") ctx.setLineDash([5, 3]);
          cells.forEach((c, k) => pen(ctx, shift(c, xs[i], 0), { closed: true, amp: 0.5, seed: seed + "c" + k }));
        }
        if (fd.aff) {
          const cs = fd.sep === "fused" ? null : voronoi(textureSeeds(fd.num, fd.sim || "same", r, fd.id), r * 1.4).map((c) => shift(c, xs[i], 0));
          affMarks(ctx, fd.aff, affCentres(cs, fd.sep === "fused" ? grains(fd.num, fd.sim, r, fd.id + "grain").map((q) => ({ x: xs[i] + q.x, y: q.y })) : null), r, ink(null), fd.id + "aff", (x, y) => inside(poly, x, y));
        }
        ctx.restore();
      }
      let accN = 0;
      for (const l of p.layers) {
        if (l.kind === "acc") {
          const q = fd.spec === "cte" ? accN ? [-0.32, -0.28, 0.3] : [0.22, 0.18, 0.42] : (accN ? ACC2_AT : ACC_AT)[p.w.sil] || ACC_AT.cir;
          accN++;
          const x = xs[i] + q[0] * r, y = q[1] * r, rr2 = q[2] * r * 0.8;
          ctx.save();
          ctx.strokeStyle = ink(l.root);
          ctx.lineWidth = 1.3;
          pen(ctx, ring2(rr2, x, y, 18), { closed: true, amp: 0.4 });
          ctx.restore();
          toneMark(ctx, l.root, { step: l.step, x, y, len: rr2 * 1.1, strokes: 1, color: ink(l.root), width: 1.4 });
        } else if (l.kind === "spk") {
          const rnd = rng(fd.id + ":spk:" + (l.root || l.tone));
          let k = 0, tries = 0;
          while (k < 4 && tries++ < 400) {
            const x = xs[i] + (rnd() * 2 - 1) * r * 0.8, y = (rnd() * 2 - 1) * r * 0.8;
            if (!inside(poly, x, y) || Math.hypot(x - mx, y - my) < r * 0.35) continue;
            if (l.tone === "blk") {
              ctx.fillStyle = HAND_INK;
              dot(ctx, x, y, 2.2);
            } else toneMark(ctx, l.root, { x, y, len: r * 0.17, strokes: 1, color: ink(l.root), width: 1.3 });
            k++;
          }
        } else if (l.kind === "bnd") {
          ctx.save();
          ctx.strokeStyle = ink(null);
          ctx.lineWidth = 1;
          pen(ctx, [[xs[i] - r * 0.9, -0.17 * r], [xs[i] + r * 0.9, -0.17 * r]]);
          pen(ctx, [[xs[i] - r * 0.9, 0.17 * r], [xs[i] + r * 0.9, 0.17 * r]]);
          ctx.restore();
          toneMark(ctx, l.from.root, { step: l.from.step, x: xs[i] - r * 0.45, len: r * 0.26, strokes: 1, color: ink(l.from.root), width: 1.3 });
          toneMark(ctx, l.to.root, { step: l.to.step, x: xs[i] + r * 0.45, len: r * 0.26, strokes: 1, color: ink(l.to.root), width: 1.3 });
        } else if (l.kind === "rim") {
          ctx.save();
          ctx.strokeStyle = ink(null);
          if (l.type === "lgt") {
            ctx.lineWidth = 1;
            ctx.setLineDash([1, 3]);
            pen(ctx, shift(base2, xs[i], 0, 0.86), { closed: true });
          } else if (l.type === "dbl") {
            ctx.lineWidth = 1;
            pen(ctx, shift(base2, xs[i], 0, 0.88), { closed: true });
            pen(ctx, shift(base2, xs[i], 0, 0.78), { closed: true });
          } else {
            ctx.lineWidth = 3;
            pen(ctx, shift(base2, xs[i], 0, 0.88), { closed: true });
          }
          ctx.restore();
        }
      }
      if (fd.tense) {
        const w = fd.tense.remote ? 0.52 * r : 0.22 * r;
        const tilt = { 1: 0, 2: -22 * Math.PI / 180, 3: 22 * Math.PI / 180 }[fd.tense.step];
        ctx.save();
        ctx.beginPath();
        poly.forEach(([x, y], k) => k ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
        ctx.closePath();
        ctx.clip();
        ctx.translate(xs[i], 0);
        ctx.rotate(tilt);
        ctx.strokeStyle = ink("vio");
        ctx.lineWidth = 1.5;
        for (const sx of [-w / 2, w / 2]) pen(ctx, [[sx, -1.4 * r], [sx, 1.4 * r]], { seed: seed + "t" + sx });
        ctx.lineWidth = 1;
        for (let yy = -1.4 * r; yy <= 1.4 * r; yy += 7) pen(ctx, [[-w / 2, yy], [w / 2, yy]], { amp: 0.15 });
        ctx.restore();
      }
      ctx.save();
      ctx.strokeStyle = ink(null);
      ctx.lineWidth = 1;
      if (fd.evid === "rep") for (const [u, v] of [[-0.35, 0.3], [0.05, -0.38], [0.38, 0.32]]) pen(ctx, rectPts(xs[i] + u * r - 3, v * r - 3, xs[i] + u * r + 3, v * r + 3), { closed: true, amp: 0.3 });
      if (fd.evid === "prsm") for (const d of [-0.3, 0.3]) {
        const pts = [];
        for (let t = -0.7; t <= 0.7; t += 0.05) pts.push([xs[i] + (d + t * 0.5) * r, t * r + 0.08 * r * Math.sin(t * 9)]);
        pen(ctx, pts, { amp: 0.2 });
      }
      if (fd.evid === "inf") {
        const nm = normals(poly);
        ctx.lineWidth = 1.4;
        ctx.setLineDash([2, 2, 6, 2]);
        pen(ctx, poly.map(([x, y], k) => [x + nm[k][0] * 5, y + nm[k][1] * 5]), { closed: true, amp: 0.3 });
      }
      ctx.restore();
    });
    (fd.seams || []).forEach((rel, i) => {
      if (!rel) return;
      const w = lookup(rel);
      if (!w) return;
      ctx.save();
      ctx.translate((xs[i] + xs[i + 1]) / 2, 0);
      miniHand(ctx, w, 12, theme);
      ctx.restore();
    });
    modMark(ctx, fd.mod, box.hw * 0.62, -box.hh - 8, ink(fd.word.body.root), Math.max(18, r * 0.5));
  }
  var thin = (a, n) => a.length <= n ? a : a.filter((_, i) => i % Math.ceil(a.length / n) === 0);
  function edgeHand(ctx, poly, fd, width, seed) {
    const nm = normals(poly);
    ctx.save();
    ctx.lineWidth = width;
    pen(ctx, poly, { closed: true, seed });
    if (fd.phase) {
      let pts = poly.map(([x, y], i) => [x + nm[i][0] * 4, y + nm[i][1] * 4]);
      if (fd.phase === "fluc") pts = pts.map(([x, y], i) => {
        const a = 2.6 * Math.sin(i / poly.length * Math.PI * 2 * 12);
        return [x + nm[i][0] * a, y + nm[i][1] * a];
      });
      ctx.lineWidth = 1.3;
      if (fd.phase === "iter") ctx.setLineDash([7, 6]);
      else if (fd.phase === "intm") ctx.setLineDash([18, 6, 4, 6, 10, 6]);
      else if (fd.phase === "freq") {
        ctx.setLineDash([0.1, 4.5]);
        ctx.lineWidth = 2.4;
      }
      if (fd.phase !== "punc") pen(ctx, pts, { closed: true, amp: 0.4, seed: seed + "ph" });
      ctx.setLineDash([]);
      if (fd.phase === "punc") {
        ctx.lineWidth = 1.3;
        for (let i = 0; i < poly.length; i += 14) pen(ctx, [[poly[i][0] + nm[i][0] * 3, poly[i][1] + nm[i][1] * 3], [poly[i][0] + nm[i][0] * 10, poly[i][1] + nm[i][1] * 10]], { amp: 0.2 });
      }
    }
    ctx.restore();
  }
  function numeral(ctx, fd, box, ink) {
    const r = box.base, cells = fd.numeral.cells, R = r * 0.92, hw = box.hw - (r - R);
    const outline = [];
    if (cells.length === 1) outline.push(...ring2(R, 0, 0, 44));
    else {
      for (let a = -90; a <= 90; a += 10) outline.push([hw - R + R * Math.cos(a * Math.PI / 180), R * Math.sin(a * Math.PI / 180)]);
      for (let a = 90; a <= 270; a += 10) outline.push([-hw + R + R * Math.cos(a * Math.PI / 180), R * Math.sin(a * Math.PI / 180)]);
    }
    const col = ink("yel");
    ctx.strokeStyle = col;
    ctx.fillStyle = col;
    ctx.lineWidth = 1.6;
    pen(ctx, outline, { closed: true, seed: fd.id });
    const cx = (i) => cells.length === 1 ? 0 : -hw + R + i * 1.9 * r;
    ctx.lineWidth = 1.1;
    for (let i = 1; i < cells.length; i++) {
      const x = (cx(i - 1) + cx(i)) / 2;
      pen(ctx, [[x, -R * 0.8], [x, R * 0.8]]);
    }
    cells.forEach((c, i) => {
      const metrics = numeralCellMetrics(c, r, 1.4, 0.11, 0.3);
      const { scale: k, radius: pr } = metrics;
      drawNumeralDivider(ctx, c.divider, cx(i), metrics, col);
      for (const p of c.points) dot(ctx, cx(i) + p.x * k, p.y * k, pr);
    });
    modMark(ctx, fd.mod, box.hw * 0.45, -box.hh - 7, col);
  }
  function miniHand(ctx, w, r, theme) {
    const ink = inkOf(theme), col = ink(w.body.root);
    const poly = silhouette(w.sil, r);
    ctx.save();
    ctx.fillStyle = HAND_PAPER;
    ctx.beginPath();
    poly.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.3;
    pen(ctx, poly, { closed: true, amp: 0.4 });
    toneMark(ctx, w.body.root, { step: w.body.step, len: r * 0.6, strokes: 1, color: col, width: 1.3 });
    for (const l of w.layers) if (l.kind === "acc") {
      const a = ACC_AT[w.sil] || ACC_AT.cir;
      ctx.strokeStyle = ink(l.root);
      ctx.lineWidth = 1;
      pen(ctx, ring2(a[2] * r * 0.7, a[0] * r, a[1] * r, 12), { closed: true, amp: 0.2 });
    }
    ctx.restore();
  }
  function handLink(ctx, e, l, theme) {
    const ink = inkOf(theme), col = ink(null);
    ctx.save();
    ctx.strokeStyle = col;
    ctx.fillStyle = col;
    ctx.lineWidth = 1.3;
    ctx.lineCap = "round";
    const at = (s, o = 0) => [e.x1 + e.ux * s - e.uy * o, e.y1 + e.uy * s + e.ux * o];
    const type = l.role === "alt" ? "pulse" : l.type || "stretch";
    if (type === "embrace") {
      ctx.restore();
      return embraceHand(ctx, l, col);
    }
    if (type === "pulse") {
      ctx.setLineDash([6, 4]);
      pen(ctx, [at(0, -2), at(e.len, -2)], { amp: 0.3 });
      ctx.setLineDash([2, 8]);
      pen(ctx, [at(0, 2), at(e.len, 2)], { amp: 0.3 });
    } else if (type === "bridge") {
      for (let s = 0; s <= e.len; s += 8) dot(ctx, ...at(s), 1.5);
    } else if (type === "spiral") {
      const pts = [];
      for (let s = 0; s <= e.len; s += 1.5) pts.push(at(s, 5 * Math.sin(s / 10 * Math.PI * 2)));
      pen(ctx, pts, { amp: 0.2 });
    } else if (l.val === "prl") {
      for (const o of [-4, 4]) pen(ctx, [at(0, o), at(e.len, o * 0.6)], { amp: 0.3 });
    } else if (l.val === "cpl") {
      pen(ctx, [at(0, -3), at(e.len, -2)], { amp: 0.3 });
      ctx.setLineDash([5, 3]);
      pen(ctx, [at(0, 3), at(e.len, 2)], { amp: 0.3 });
    } else if (l.twoWay) {
      const m = e.len / 2;
      pen(ctx, [at(0, -6), at(m, -1.5), at(e.len, -6)], { amp: 0.3 });
      pen(ctx, [at(0, 6), at(m, 1.5), at(e.len, 6)], { amp: 0.3 });
    } else {
      const [w1, w2] = l.reverse ? [1.5, 6] : [6, 1.5];
      pen(ctx, [at(0, -w1), at(e.len, -w2)], { amp: 0.35 });
      pen(ctx, [at(0, w1), at(e.len, w2)], { amp: 0.35 });
      pen(ctx, [at(0, -w1), at(0, w1)], { amp: 0.2 });
      if (l.val === "imi") {
        ctx.setLineDash([1, 4]);
        pen(ctx, [at(0, 11), at(e.len, 11)], { amp: 0.2 });
      }
      if (l.val === "rsp") {
        const m = e.len / 2;
        pen(ctx, [at(m + 6, 10), at(m - 4, 0), at(m + 6, -10)], { amp: 0.15 });
      }
    }
    ctx.restore();
  }
  function handFrame(ctx, f, theme) {
    const { x0, y0, x1, y1 } = f, col = inkOf(theme)(null);
    ctx.save();
    ctx.strokeStyle = col;
    ctx.lineWidth = f.register === "say" ? 2 : 1.3;
    const reg = f.register;
    if (reg === "aside") {
      const cy = (y0 + y1) / 2, h = (y1 - y0) / 2, arc3 = (cx, a0) => Array.from({ length: 17 }, (_, i) => {
        const a = a0 + i / 16 * Math.PI;
        return [cx + 10 * Math.cos(a), cy + h * Math.sin(a)];
      });
      pen(ctx, arc3(x0 + 10, Math.PI / 2));
      pen(ctx, arc3(x1 - 10, -Math.PI / 2));
    } else {
      const k = 8, pts = [[x0 + k, y0], [x1 - k, y0], [x1, y0 + k], [x1, y1 - k], [x1 - k, y1], [x0 + k, y1], [x0, y1 - k], [x0, y0 + k]];
      if (reg === "eg") ctx.setLineDash([6, 5]);
      if (reg === "think") {
        const w = x1 - x0, h = y1 - y0, per = 2 * (w + h), pts2 = [];
        for (let s = 0; s < per; s += 3) {
          let x, y, nx, ny, q = s;
          if (q < w) {
            x = x0 + q;
            y = y0;
            nx = 0;
            ny = -1;
          } else if ((q -= w) < h) {
            x = x1;
            y = y0 + q;
            nx = 1;
            ny = 0;
          } else if ((q -= h) < w) {
            x = x1 - q;
            y = y1;
            nx = 0;
            ny = 1;
          } else {
            q -= w;
            x = x0;
            y = y1 - q;
            nx = -1;
            ny = 0;
          }
          const a = 3 * Math.sin(s / 16 * Math.PI * 2);
          pts2.push([x + nx * a, y + ny * a]);
        }
        pen(ctx, pts2, { closed: true, amp: 0.3 });
      } else pen(ctx, pts, { closed: true, amp: 0.6 });
      if (reg === "say" && f.tailTo) {
        const T = f.tailTo, up = T.y < y0 - 10, ey = up ? y0 : y1, dy = up ? -1 : 1, sx = T.x < (x0 + x1) / 2 ? -1 : 1;
        const cx = Math.max(x0 + 22, Math.min(x1 - 22, T.x));
        ctx.setLineDash([]);
        pen(ctx, [[cx - 8, ey], [cx + sx * 18, ey + dy * 18], [cx + 8, ey]]);
      }
    }
    ctx.restore();
  }
  function handSeam(ctx, sm, theme) {
    const col = inkOf(theme)(null);
    ctx.save();
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.4;
    if (sm.kind === "bar") {
      const dx = sm.x1 - sm.x0, dy = sm.y1 - sm.y0, d = Math.hypot(dx, dy) || 1, nx = -dy / d * 2.5, ny = dx / d * 2.5;
      pen(ctx, [[sm.x0 + nx, sm.y0 + ny], [sm.x1 + nx, sm.y1 + ny]]);
      pen(ctx, [[sm.x0 - nx, sm.y0 - ny], [sm.x1 - nx, sm.y1 - ny]]);
    } else pen(ctx, [[sm.x0, sm.y0], [sm.x1, sm.y1]]);
    ctx.restore();
  }
  function handOperator(ctx, op2, poly, theme) {
    const col = inkOf(theme)(null), L = op2.tone.L;
    ctx.save();
    ctx.translate(op2.x, op2.y);
    ctx.strokeStyle = col;
    ctx.fillStyle = col;
    ctx.lineWidth = 1.4;
    pen(ctx, poly, { closed: true, amp: 0.4 });
    if (op2.illoc === "ver") pen(ctx, poly.map(([x, y]) => [x * 0.66, y * 0.66]), { closed: true, amp: 0.3 });
    ctx.save();
    ctx.beginPath();
    poly.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.closePath();
    ctx.clip();
    if (L < 0.12) {
      ctx.fill();
    } else if (L < 0.95) {
      const s = 3 + (L - 0.12) * 9;
      ctx.lineWidth = 1;
      for (let o = -op2.r; o <= op2.r; o += s) {
        pen(ctx, [[o, -op2.r], [o + op2.r * 0.3, op2.r]], { amp: 0.3 });
        if (L < 0.66) pen(ctx, [[-op2.r, o], [op2.r, o + op2.r * 0.3]], { amp: 0.3 });
      }
    }
    ctx.restore();
    ctx.restore();
  }
  function contactArc(ctx, e, color, handTheme) {
    const mx = (e.x1 + e.x2) / 2, my = (e.y1 + e.y2) / 2, d = Math.hypot(e.x2 - e.x1, e.y2 - e.y1);
    let nx = -e.uy, ny = e.ux;
    if (ny > 0 || Math.abs(ny) < 1e-6 && nx > 0) {
      nx = -nx;
      ny = -ny;
    }
    const h = Math.min(60, 18 + d * 0.18), cx = mx + nx * h, cy = my + ny * h;
    const pts = [];
    for (let t = 0; t <= 1.0001; t += 0.05) {
      const u = 1 - t;
      pts.push([u * u * e.x1 + 2 * u * t * cx + t * t * e.x2, u * u * e.y1 + 2 * u * t * cy + t * t * e.y2]);
    }
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([]);
    if (handTheme) pen(ctx, pts, { amp: 0.4 });
    else {
      ctx.beginPath();
      pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
      ctx.stroke();
    }
    dot(ctx, e.x1, e.y1, 2.6);
    dot(ctx, e.x2, e.y2, 2.6);
    ctx.restore();
  }
  function embraceHand(ctx, l, col) {
    const R = (l.r1 || 40) * 0.95 + 9, th = Math.atan2(l.y2 - l.y1, l.x2 - l.x1);
    const d = Math.hypot(l.x2 - l.x1, l.y2 - l.y1), ux = (l.x2 - l.x1) / d, uy = (l.y2 - l.y1) / d;
    const e2 = l.e2 !== void 0 ? l.e2 : (l.r2 || 20) * 0.8;
    ctx.save();
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.5;
    ctx.lineCap = "round";
    pen(ctx, [[l.x2 - ux * e2, l.y2 - uy * e2], [l.x1 + Math.cos(th) * R, l.y1 + Math.sin(th) * R]], { amp: 0.3 });
    for (const dir of [1, -1]) {
      const pts = [];
      for (let k = 0; k <= 30; k++) {
        const a = th + dir * (k / 30) * Math.PI * 0.8;
        pts.push([l.x1 + Math.cos(a) * R, l.y1 + Math.sin(a) * R]);
      }
      pen(ctx, pts, { amp: 0.3 });
    }
    ctx.restore();
  }

  // src/render/canvas/marks.js
  var partsOf = (fd, box) => {
    const r = box.base || box.r;
    const ps = [{ measure: fd.measure, dir: fd.dir, body: fd.body, root: fd.word.body.root }, ...(fd.fused || []).map((p) => ({ measure: p.measure, dir: p.dir, body: p.body, root: p.word.body.root }))];
    const n = ps.length;
    return ps.map((p, i) => ({ ...p, x: n === 1 ? 0 : -box.hw + r + i * 1.3 * r, r }));
  };
  function measureBar(ctx, m, x, y, w, style, colour) {
    const cw = w / 9, h = 6, x0 = x - w / 2;
    ctx.save();
    if (style === "pen") {
      ctx.strokeStyle = colour;
      ctx.lineWidth = 1.3;
      ctx.lineCap = "round";
      pen(ctx, [[x0, y + h], [x0 + w, y + h]], { amp: 0.2 });
      pen(ctx, [[x0, y + h - 2], [x0, y + h + 2]], { amp: 0 });
      pen(ctx, [[x0 + w, y + h - 2], [x0 + w, y + h + 2]], { amp: 0 });
      for (let k = 0; k < m; k++) pen(ctx, [[x0 + (k + 0.5) * cw, y + h], [x0 + (k + 0.5) * cw, y]], { amp: 0.15 });
    } else {
      for (let k = 0; k < 9; k++) {
        ctx.fillStyle = k < m ? colour : "rgba(0,0,0,0)";
        ctx.fillRect(x0 + k * cw + 0.5, y, cw - 1, h);
      }
      ctx.strokeStyle = style === "ink" ? "#1a1410" : "rgba(200,200,210,0.7)";
      ctx.lineWidth = 0.8;
      ctx.strokeRect(x0, y, w, h);
    }
    ctx.restore();
  }
  function dirArrow(ctx, dir, x, y, len, style, colour) {
    const s = dir === "out" ? 1 : -1, a = [x - s * len / 2, y], b = [x + s * len / 2, y];
    ctx.save();
    ctx.strokeStyle = colour;
    ctx.fillStyle = colour;
    ctx.lineWidth = style === "color" ? 2.4 : 1.6;
    ctx.lineCap = "round";
    if (style === "pen") {
      pen(ctx, [a, b], { amp: 0.2 });
      pen(ctx, [[b[0] - s * 6, b[1] - 4], b, [b[0] - s * 6, b[1] + 4]], { amp: 0.1 });
    } else {
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0] - s * 4, b[1]);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(b[0], b[1]);
      ctx.lineTo(b[0] - s * 8, b[1] - 5);
      ctx.lineTo(b[0] - s * 8, b[1] + 5);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
  function fieldMarks(ctx, fd, box, style, colourOf) {
    if (!fd.word) return;
    const main = colourOf({ body: fd.body, root: fd.word.body.root });
    ctxMarks(ctx, fd.ctx, box, style, style === "color" ? "rgba(225,225,235,0.85)" : main);
    if (fd.fml) fmlMark(ctx, -(box.base || box.r) * 0.38, -box.hh - 10, style, main);
    if (fd.cpt) cptMark(ctx, (box.base || box.r) * 0.38, -box.hh - 8, style, main);
    for (const p of partsOf(fd, box)) {
      if (p.measure) measureBar(ctx, p.measure, p.x, box.hh + 5, p.r * 1.3, style, colourOf(p));
      if (p.dir) dirArrow(ctx, p.dir, p.x - p.r * 0.25, -box.hh - 8, p.r * 0.6, style, colourOf(p));
    }
  }
  function affCentres(cells, grainsList) {
    if (cells && cells.length) return cells.map((c) => {
      let x = 0, y = 0;
      for (const [a, b] of c) {
        x += a;
        y += b;
      }
      return [x / c.length, y / c.length];
    });
    const g = grainsList || [];
    const step = Math.max(1, Math.ceil(g.length / 12));
    return g.filter((_, i) => i % step === 0).map((q) => [q.x, q.y]);
  }
  function affMarks(ctx, aff, centres, r, colour, seed, inside2) {
    if (!aff || aff === "csl" || !centres.length) return;
    const len = Math.min(r * 0.26, 10), rnd = mulberry(String(seed));
    ctx.save();
    ctx.strokeStyle = colour;
    ctx.fillStyle = colour;
    ctx.lineWidth = 1.6;
    ctx.lineCap = "round";
    const order = centres.map((p, i) => ({ p, i })).sort((a, b) => Math.round(a.p[1] / (r * 0.3)) - Math.round(b.p[1] / (r * 0.3)) || a.p[0] - b.p[0]);
    order.forEach(({ p: [x, y] }, k) => {
      if (inside2 && !inside2(x, y)) return;
      if (aff === "coa") {
        if (k % 2 === 0) {
          ctx.beginPath();
          ctx.arc(x, y, Math.max(1.8, len * 0.28), 0, Math.PI * 2);
          ctx.fill();
        }
        return;
      }
      const a = aff === "aso" ? -Math.PI / 4 : rnd() * Math.PI;
      ctx.beginPath();
      ctx.moveTo(x - Math.cos(a) * len / 2, y - Math.sin(a) * len / 2);
      ctx.lineTo(x + Math.cos(a) * len / 2, y + Math.sin(a) * len / 2);
      ctx.stroke();
    });
    ctx.restore();
  }
  function mulberry(s) {
    let h = 1779033703;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 3432918353);
    return () => {
      h = Math.imul(h ^ h >>> 15, 2246822507);
      h = Math.imul(h ^ h >>> 13, 3266489909);
      return ((h ^= h >>> 16) >>> 0) / 4294967296;
    };
  }
  function ctxMarks(ctx, kind, box, style, colour) {
    if (!kind || kind === "exs") return;
    const w = box.hw + 7, h = box.hh + 7, k = Math.min(12, box.hw * 0.4);
    ctx.save();
    ctx.strokeStyle = colour;
    ctx.lineWidth = style === "color" ? 2 : 1.4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const corner = (sx, sy) => {
      const pts = [[sx * w, sy * (h - k)], [sx * w, sy * h], [sx * (w - k), sy * h]];
      if (style === "pen") pen(ctx, pts, { amp: 0.25 });
      else {
        ctx.beginPath();
        ctx.moveTo(...pts[0]);
        ctx.lineTo(...pts[1]);
        ctx.lineTo(...pts[2]);
        ctx.stroke();
      }
    };
    if (kind === "fnc") {
      corner(-1, -1);
      corner(1, -1);
    } else if (kind === "sym") {
      corner(-1, -1);
      corner(1, -1);
      corner(-1, 1);
      corner(1, 1);
    } else if (kind === "gst") {
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.ellipse(0, 0, box.hw + 9, box.hh + 9, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
  function fmlMark(ctx, x, y, style, colour) {
    ctx.save();
    ctx.strokeStyle = colour;
    ctx.lineWidth = 1.8;
    ctx.lineCap = "round";
    for (const dy of [0, 4]) {
      if (style === "pen") pen(ctx, [[x - 7, y + dy], [x + 7, y + dy]], { amp: 0.2 });
      else {
        ctx.beginPath();
        ctx.moveTo(x - 7, y + dy);
        ctx.lineTo(x + 7, y + dy);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  function cptMark(ctx, x, y, style, colour) {
    ctx.save();
    ctx.strokeStyle = colour;
    ctx.fillStyle = colour;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(x, y, 5.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // src/render/canvas/engrave.js
  var INK = "#1a1410";
  var PAPER = "#fbf7ee";
  var HATCH = {
    red: { lines: [90] },
    orn: { lines: [90], dots: true },
    yel: { dots: "only" },
    grn: { lines: [45] },
    cyn: { lines: [0], dots: true },
    blu: { lines: [0] },
    vio: { lines: [-45] },
    mag: { lines: [45, -45] }
  };
  var SPACING = { abs: 8.5, neu: 5.6, con: 3.9 };
  var DASH = { re: [], pot: [7, 3], opt: [1.6, 3], dub: [1.2, 7], irr: [1, 16] };
  var KEEP = { re: 1, pot: 0.75, opt: 0.5, dub: 0.25, irr: 0.1 };
  var TILT2 = { 1: 0, 2: -15, 3: 15 };
  function path(ctx, poly) {
    ctx.beginPath();
    poly.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.closePath();
  }
  var shift2 = (poly, dx, dy, k = 1) => poly.map(([x, y]) => [x * k + dx, y * k + dy]);
  function hatch(ctx, R, { root, step = 1, row = "neu", mod = "re", cx = 0, cy = 0, width = 0.8 }) {
    const h = HATCH[root];
    if (!h) return;
    const s = SPACING[row] || SPACING.neu;
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.fillStyle = INK;
    ctx.lineWidth = width;
    ctx.setLineDash(DASH[mod] || []);
    for (const a0 of h.lines || []) {
      const a = (a0 + TILT2[step]) * Math.PI / 180;
      const dx = Math.cos(a), dy = Math.sin(a), nx = -dy, ny = dx;
      for (let o = -R * 1.5; o <= R * 1.5; o += s * (h.dots ? 1.8 : 1)) {
        ctx.beginPath();
        ctx.moveTo(cx + nx * o - dx * R * 1.5, cy + ny * o - dy * R * 1.5);
        ctx.lineTo(cx + nx * o + dx * R * 1.5, cy + ny * o + dy * R * 1.5);
        ctx.stroke();
      }
    }
    ctx.setLineDash([]);
    if (h.dots) {
      const keep = KEEP[mod] ?? 1;
      const ds = h.dots === "only" ? s : s * 1.8;
      const a = ((h.lines ? h.lines[0] : 90) + TILT2[step]) * Math.PI / 180;
      const ux = Math.cos(a), uy = Math.sin(a), vx = -uy, vy = ux;
      let k = 0;
      for (let i = -R * 1.5; i <= R * 1.5; i += ds) for (let j = -R * 1.5; j <= R * 1.5; j += ds) {
        k++;
        if (k * 0.618 % 1 > keep) continue;
        const off = h.dots === "only" ? 0 : ds / 2;
        const x = cx + ux * i + vx * (j + off), y = cy + uy * i + vy * (j + off);
        ctx.beginPath();
        ctx.arc(x, y, h.dots === "only" ? 0.95 : 0.75, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
  function speck(ctx, x, y, r, root) {
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.fillStyle = INK;
    ctx.lineWidth = 1;
    if (root === "blk") {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }
    ctx.fillStyle = PAPER;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.clip();
    hatch(ctx, r, { root, row: "con", cx: x, cy: y, width: 0.9 });
    ctx.restore();
    ctx.restore();
  }
  function drawFieldEngraved(ctx, fd, box) {
    const r = box.base || box.r;
    ctx.save();
    if (fd.gap) {
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2);
      ctx.stroke();
    } else if (fd.swatch) {
      ctx.fillStyle = PAPER;
      ctx.fillRect(-14, -10, 28, 20);
      ctx.save();
      ctx.beginPath();
      ctx.rect(-14, -10, 28, 20);
      ctx.clip();
      hatch(ctx, 16, { root: fd.swatch });
      ctx.restore();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1;
      ctx.strokeRect(-14, -10, 28, 20);
      ctx.strokeRect(-17, -13, 34, 26);
    } else if (fd.carrier) {
      const w = box.hw, h = box.hh;
      ctx.fillStyle = PAPER;
      ctx.fillRect(-w, -h, 2 * w, 2 * h);
      ctx.save();
      ctx.beginPath();
      ctx.rect(-w, -h, 8, 2 * h);
      ctx.clip();
      hatch(ctx, h * 2, { root: fd.carrier.label === "place" ? "grn" : "blu", row: "con", cx: -w, cy: 0 });
      ctx.restore();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(-w, -h, 2 * w, 2 * h);
      ctx.fillStyle = INK;
      ctx.font = '13px "PT Serif", Georgia, serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(fd.carrier.text, 4, 1);
    } else if (fd.unknown) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.font = `${Math.round(r * 0.8)}px serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("?", 0, 2);
    } else if (fd.numeral) numeral2(ctx, fd, box);
    else word2(ctx, fd, box);
    ctx.restore();
  }
  function word2(ctx, fd, box) {
    const r = box.base || box.r;
    const parts = [{ w: fd.word, body: fd.body, layers: fd.layers }, ...(fd.fused || []).map((p) => ({ w: p.word, body: p.body, layers: p.layers }))];
    const n = parts.length;
    const xs = parts.map((_, i) => n === 1 ? 0 : -box.hw + r + i * 1.3 * r);
    const polys = parts.map((p, i) => shift2(fd.spec === "cte" ? blob(r, fd.id + ":" + i) : silhouette(p.w.sil, r, null, fd.ess === "rpv"), xs[i], 0));
    const red = fd.word.body.root === "red";
    ctx.strokeStyle = INK;
    ctx.fillStyle = INK;
    ctx.lineJoin = "round";
    const halos = [];
    for (const p of parts) for (const l of p.layers) if (l.kind === "halo") halos.push(l.tone);
    if (fd.negHalo) halos.push("blk");
    polys.forEach((poly, i) => {
      const base2 = poly.map(([x, y]) => [x - xs[i], y]);
      for (const tone of halos) {
        if (tone === "wht") {
          ctx.lineWidth = 0.8;
          path(ctx, shift2(base2, xs[i], 0, 1.18));
          ctx.stroke();
        } else {
          ctx.lineWidth = 4.5;
          path(ctx, shift2(base2, xs[i], 0, 1.14));
          ctx.stroke();
        }
      }
      if (red && fd.spec !== "cte") {
        if (fd.aspect === "ipf") {
          ctx.lineWidth = 0.5;
          for (const k of [1.06, 1.12, 1.18]) {
            path(ctx, shift2(base2, xs[i], 0, k));
            ctx.stroke();
          }
        }
        if (fd.aspect === "hab") {
          ctx.lineWidth = 0.9;
          for (const k of [1.16, 1.32]) {
            path(ctx, shift2(base2, xs[i], 0, k));
            ctx.stroke();
          }
        }
        if (fd.aspect === "prog") {
          [1.14, 1.28, 1.42].forEach((k, j) => {
            ctx.lineWidth = 1.2 - j * 0.3;
            ctx.beginPath();
            let on = false;
            base2.forEach(([x, y]) => {
              if (x < -r * 0.25) {
                const X = x * k + xs[i], Y = y * k;
                if (on) ctx.lineTo(X, Y);
                else {
                  ctx.moveTo(X, Y);
                  on = true;
                }
              } else on = false;
            });
            ctx.stroke();
          });
        }
      }
    });
    parts.forEach((p, i) => {
      const poly = polys[i];
      if (fd.spec === "csv") {
        ctx.save();
        ctx.beginPath();
        const nm = normals(poly);
        const outer = poly.map(([x, y], k) => [x + nm[k][0] * 3, y + nm[k][1] * 3]), inner = poly.map(([x, y], k) => [x - nm[k][0] * 3, y - nm[k][1] * 3]);
        outer.forEach(([x, y], k) => k ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
        ctx.closePath();
        inner.slice().reverse().forEach(([x, y], k) => k ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
        ctx.closePath();
        ctx.clip("evenodd");
        hatch(ctx, r * 1.3, { root: p.w.body.root, step: p.w.body.step, row: "con", mod: fd.mod, cx: xs[i] });
        ctx.restore();
        return;
      }
      ctx.save();
      path(ctx, poly);
      ctx.fillStyle = PAPER;
      ctx.fill();
      ctx.clip();
      hatch(ctx, r * 1.2, { root: p.w.body.root, step: p.w.body.step, row: fd.row, mod: fd.mod, cx: xs[i] });
      if (fd.person && fd.person !== "p3") {
        const rnd = rng(fd.id + "p");
        for (let k = 0; k < 700; k++) {
          const x = (rnd() * 2 - 1) * r, y = (rnd() * 2 - 1) * r, d = Math.hypot(x, y) / r;
          const zone = fd.person === "p1" ? d < 0.5 : fd.person === "p2" ? y > 0.1 * r : fd.person === "incl" ? Math.hypot(x, y + 0.12 * r) < 0.38 * r || y > 0.5 * r : [[-0.4, -0.3], [0.4, -0.2], [-0.02, 0.42]].some(([a, b]) => Math.hypot(x / r - a, y / r - b) < 0.26);
          if (zone) {
            ctx.beginPath();
            ctx.arc(xs[i] + x, y, 1.1, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      if (fd.num && fd.num !== "sg") {
        const seeds = textureSeeds(fd.num, fd.sim || "same", r, fd.id);
        let cells = voronoi(seeds, r * 1.4);
        if (fd.sim === "fuzzy") cells = cells.map((c) => roughen(c, r * 0.16));
        cells = cells.map((c) => shift2(c, xs[i], 0));
        if (fd.sep === "fused") {
          for (const q of grains(fd.num, fd.sim, r, fd.id + "grain")) {
            ctx.fillStyle = PAPER;
            ctx.beginPath();
            ctx.arc(xs[i] + q.x, q.y, q.s / 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = INK;
            ctx.lineWidth = 0.6;
            ctx.stroke();
          }
        } else {
          ctx.strokeStyle = fd.sep === "apart" ? PAPER : INK;
          ctx.lineWidth = fd.sep === "apart" ? fd.num === "pl" ? 3 : 4.5 : 1.1;
          cells.forEach((c) => {
            path(ctx, c);
            ctx.stroke();
          });
          if (fd.sep === "apart") {
            ctx.strokeStyle = INK;
            ctx.lineWidth = 0.5;
          }
        }
        if (fd.aff) affMarks(ctx, fd.aff, affCentres(fd.sep === "fused" ? null : cells, fd.sep === "fused" ? grains(fd.num, fd.sim, r, fd.id + "grain").map((q) => ({ x: xs[i] + q.x, y: q.y })) : null), r, INK, fd.id + "aff", (x, y) => inside(poly, x, y));
      }
      let accN = 0;
      for (const l of p.layers) {
        if (l.kind === "acc") {
          const a = fd.spec === "cte" ? accN ? [-0.32, -0.28, 0.3] : [0.22, 0.18, 0.42] : (accN ? ACC2_AT : ACC_AT)[p.w.sil] || ACC_AT.cir;
          accN++;
          const x = xs[i] + a[0] * r, y = a[1] * r, rr2 = a[2] * r;
          ctx.save();
          ctx.beginPath();
          ctx.arc(x, y, rr2, 0, Math.PI * 2);
          ctx.fillStyle = PAPER;
          ctx.fill();
          ctx.clip();
          hatch(ctx, rr2 * 1.2, { root: l.root, step: l.step, row: "neu", cx: x, cy: y });
          ctx.restore();
          ctx.lineWidth = 0.9;
          ctx.strokeStyle = INK;
          ctx.beginPath();
          ctx.arc(x, y, rr2, 0, Math.PI * 2);
          ctx.stroke();
        } else if (l.kind === "spk") {
          const rnd = rng(fd.id + ":spk:" + (l.root || l.tone));
          let k = 0, tries = 0;
          while (k < 11 && tries++ < 400) {
            const x = xs[i] + (rnd() * 2 - 1) * r, y = (rnd() * 2 - 1) * r;
            if (!inside(poly, x, y)) continue;
            speck(ctx, x, y, r * 0.085, l.tone === "blk" ? "blk" : l.root);
            k++;
          }
        } else if (l.kind === "bnd") {
          ctx.save();
          ctx.beginPath();
          ctx.rect(xs[i] - r, -0.17 * r, 2 * r, 0.34 * r);
          ctx.fillStyle = PAPER;
          ctx.fill();
          ctx.clip();
          hatch(ctx, r, { root: l.from.root, step: l.from.step, row: "neu", cx: xs[i] - r / 2 });
          ctx.beginPath();
          ctx.rect(xs[i], -0.17 * r, r, 0.34 * r);
          ctx.clip();
          ctx.fillStyle = PAPER;
          ctx.fill();
          hatch(ctx, r, { root: l.to.root, step: l.to.step, row: "neu", cx: xs[i] + r / 2 });
          ctx.restore();
          ctx.lineWidth = 0.8;
          ctx.strokeRect(xs[i] - r, -0.17 * r, 2 * r, 0.34 * r);
        }
      }
      if (fd.tense) {
        const w = fd.tense.remote ? 0.52 * r : 0.22 * r;
        const tilt = { 1: 0, 2: -22 * Math.PI / 180, 3: 22 * Math.PI / 180 }[fd.tense.step];
        ctx.save();
        ctx.translate(xs[i], 0);
        ctx.rotate(tilt);
        ctx.beginPath();
        ctx.rect(-w / 2, -1.6 * r, w, 3.2 * r);
        ctx.fillStyle = PAPER;
        ctx.fill();
        ctx.save();
        ctx.clip();
        ctx.rotate(-tilt);
        hatch(ctx, r * 1.6, { root: "vio", step: fd.tense.step, row: "con" });
        ctx.restore();
        ctx.lineWidth = 1;
        ctx.strokeRect(-w / 2, -1.6 * r, w, 3.2 * r);
        ctx.restore();
      }
      if (fd.evid === "rep") {
        ctx.fillStyle = PAPER;
        for (let y = -r; y < r; y += 9) for (let x = xs[i] - r; x < xs[i] + r; x += 9) ctx.fillRect(x + 2.5, y + 2.5, 3.6, 3.6);
      }
      if (fd.evid === "prsm") {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 0.6;
        for (let d = -2 * r; d < 2 * r; d += 11) {
          ctx.beginPath();
          for (let t = -r; t <= r; t += 3) {
            const x = xs[i] + d + t * 0.6, y = t + 2 * Math.sin(t / 4);
            if (t === -r) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
      }
      ctx.restore();
      for (const l of p.layers) {
        if (l.kind !== "rim") continue;
        ctx.save();
        path(ctx, poly);
        ctx.clip();
        ctx.strokeStyle = INK;
        if (l.type === "lgt") {
          ctx.lineWidth = 5;
          ctx.strokeStyle = PAPER;
          path(ctx, poly);
          ctx.stroke();
        } else {
          ctx.lineWidth = l.type === "dbl" ? 4 : 7;
          path(ctx, poly);
          ctx.stroke();
          if (l.type === "dbl") {
            ctx.lineWidth = 2;
            path(ctx, shift2(poly.map(([x, y]) => [x - xs[i], y]), xs[i], 0, 0.8));
            ctx.stroke();
          }
        }
        ctx.restore();
      }
    });
    if (fd.spec !== "cte") polys.forEach((poly) => edgeInk(ctx, poly, red ? fd : {}, fd.aspect === "pf" ? 2.4 : 1.1));
    if (fd.evid === "inf") polys.forEach((poly) => {
      const nm = normals(poly);
      ctx.save();
      ctx.lineWidth = 1.6;
      ctx.setLineDash([2, 2, 6, 2]);
      ctx.beginPath();
      poly.forEach(([x, y], k) => {
        const X = x + nm[k][0] * 5, Y = y + nm[k][1] * 5;
        if (k) ctx.lineTo(X, Y);
        else ctx.moveTo(X, Y);
      });
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    });
    (fd.seams || []).forEach((rel, i) => {
      if (!rel) return;
      const w = lookup(rel);
      if (!w) return;
      ctx.save();
      ctx.translate((xs[i] + xs[i + 1]) / 2, 0);
      miniEngraved(ctx, w, 13);
      ctx.restore();
    });
  }
  function edgeInk(ctx, poly, fd, width) {
    const nm = normals(poly);
    let pts = poly;
    if (fd.phase) pts = poly.map(([x, y], i) => [x + nm[i][0] * 2.4, y + nm[i][1] * 2.4]);
    if (fd.phase === "fluc") pts = pts.map(([x, y], i) => {
      const a = 2.4 * Math.sin(i / poly.length * Math.PI * 2 * 14);
      return [x + nm[i][0] * a, y + nm[i][1] * a];
    });
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = width;
    if (fd.phase) {
      ctx.lineWidth = 1.1;
      path(ctx, poly);
      ctx.stroke();
      ctx.lineWidth = 1.4;
    }
    if (fd.phase === "iter") ctx.setLineDash([6, 6]);
    else if (fd.phase === "intm") ctx.setLineDash([17, 5, 4, 5, 10, 4, 3, 9]);
    else if (fd.phase === "freq") {
      ctx.setLineDash([0.1, 4.5]);
      ctx.lineCap = "round";
      ctx.lineWidth = 2.4;
    }
    path(ctx, pts);
    ctx.stroke();
    ctx.setLineDash([]);
    if (fd.phase === "punc") {
      ctx.lineWidth = 1.2;
      for (let i = 0; i < poly.length; i += 10) {
        ctx.beginPath();
        ctx.moveTo(poly[i][0] + nm[i][0] * 3, poly[i][1] + nm[i][1] * 3);
        ctx.lineTo(poly[i][0] + nm[i][0] * 10, poly[i][1] + nm[i][1] * 10);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  function numeral2(ctx, fd, box) {
    const r = box.base, cells = fd.numeral.cells, R = r * 0.92, hw = box.hw - (r - R);
    ctx.beginPath();
    if (cells.length === 1) ctx.arc(0, 0, R, 0, Math.PI * 2);
    else {
      ctx.moveTo(-hw + R, -R);
      ctx.lineTo(hw - R, -R);
      ctx.arc(hw - R, 0, R, -Math.PI / 2, Math.PI / 2);
      ctx.lineTo(-hw + R, R);
      ctx.arc(-hw + R, 0, R, Math.PI / 2, 3 * Math.PI / 2);
    }
    ctx.closePath();
    ctx.save();
    ctx.fillStyle = PAPER;
    ctx.fill();
    ctx.clip();
    hatch(ctx, hw * 1.2, { root: "yel", row: fd.row, mod: fd.mod });
    ctx.restore();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.1;
    ctx.stroke();
    const cx = (i) => cells.length === 1 ? 0 : -hw + R + i * 1.9 * r;
    for (let i = 1; i < cells.length; i++) {
      const x = (cx(i - 1) + cx(i)) / 2;
      ctx.beginPath();
      ctx.moveTo(x, -R * 0.8);
      ctx.lineTo(x, R * 0.8);
      ctx.stroke();
    }
    cells.forEach((c, i) => {
      const metrics = numeralCellMetrics(c, r);
      const { scale: k, radius: pr } = metrics;
      drawNumeralDivider(ctx, c.divider, cx(i), metrics, INK);
      ctx.lineWidth = c.divider ? Math.min(0.8, metrics.step * 0.12) : 0.8;
      for (const p of c.points) {
        ctx.beginPath();
        ctx.arc(cx(i) + p.x * k, p.y * k, pr, 0, Math.PI * 2);
        ctx.fillStyle = PAPER;
        ctx.fill();
        ctx.stroke();
      }
    });
  }
  function miniEngraved(ctx, w, r) {
    const poly = silhouette(w.sil, r);
    ctx.save();
    path(ctx, poly);
    ctx.fillStyle = PAPER;
    ctx.fill();
    ctx.save();
    ctx.clip();
    hatch(ctx, r * 1.2, { root: w.body.root, step: w.body.step, row: "neu", width: 0.7 });
    for (const l of w.layers) if (l.kind === "acc") {
      const a = ACC_AT[w.sil] || ACC_AT.cir;
      ctx.beginPath();
      ctx.arc(a[0] * r, a[1] * r, a[2] * r, 0, Math.PI * 2);
      ctx.fillStyle = PAPER;
      ctx.fill();
      ctx.lineWidth = 0.7;
      ctx.strokeStyle = INK;
      ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1;
    path(ctx, poly);
    ctx.stroke();
    ctx.restore();
  }
  function operatorEngraved(ctx, poly, L, ring3) {
    ctx.save();
    ctx.beginPath();
    poly.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.closePath();
    if (ring3) {
      const inner = poly.map(([x, y]) => [x * 0.66, y * 0.66]);
      inner.slice().reverse().forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
      ctx.closePath();
    }
    ctx.fillStyle = PAPER;
    ctx.fill(ring3 ? "evenodd" : "nonzero");
    ctx.save();
    ctx.clip(ring3 ? "evenodd" : "nonzero");
    if (L < 0.12) {
      ctx.fillStyle = INK;
      ctx.fillRect(-60, -60, 120, 120);
    } else if (L < 0.95) {
      const s = 2 + (L - 0.12) * 10;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.8;
      for (let o = -60; o <= 60; o += s) {
        ctx.beginPath();
        ctx.moveTo(o, -60);
        ctx.lineTo(o, 60);
        ctx.stroke();
        if (L < 0.66) {
          ctx.beginPath();
          ctx.moveTo(-60, o);
          ctx.lineTo(60, o);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
    ctx.lineWidth = 1.1;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.restore();
  }

  // src/core/dialects.js
  var DIALECTS = {
    north: { name: "северный", edge: "cold", link: 0.6, sil: "hard" },
    south: { name: "южный", edge: "warm", link: 1.5, sil: null },
    mountain: { name: "горный", edge: null, link: 0.85, sil: "tall" },
    coast: { name: "прибрежный", edge: null, link: 1.1, sil: "round" }
  };
  var STYLES = { poetic: "поэтический", sci: "научный" };
  var wrap2 = (h) => (h % 360 + 360) % 360;
  var arc = (a, b) => {
    let d = wrap2(b - a);
    if (d > 180) d -= 360;
    return d;
  };
  var warmth = (h) => Math.cos((h - 40) * Math.PI / 180);
  function dialectHue(h, dia) {
    const D = DIALECTS[dia];
    if (!D || !D.edge) return h;
    let best = ROOTS[0];
    for (const r of ROOTS) if (Math.abs(arc(h, r.h)) < Math.abs(arc(h, best.h))) best = r;
    const [lo, hi] = sectorBounds(best.id);
    const colder = warmth(lo) < warmth(hi) ? lo : hi, warmer = colder === lo ? hi : lo;
    const edge2 = D.edge === "cold" ? colder : warmer;
    return wrap2(h + arc(h, edge2) / 3);
  }
  var dialectLch = ([L, C, h], dia) => C < 0.03 ? [L, C, h] : [L, C, dialectHue(h, dia)];
  var LITERAL = {
    north: { name: "северный по 1.0: «больше резких границ»", apply: (n, root) => {
      if (root === "red" && n.gram.spec !== "cte") {
        n.gram.aspect = "pf";
        return true;
      }
      return false;
    } },
    formal: { name: "формальный по 1.0: «приглушённые тона»", apply: (n) => {
      if ((n.gram.mod || "re") === "re") {
        n.gram.mod = "opt";
        return true;
      }
      return false;
    } }
  };
  function literal10(text, kind) {
    const t = parse(text);
    const before = interlinear(parse(text), lookup);
    let changed = 0;
    for (const e of walk(t)) {
      if (!["word", "pron", "fuse", "formula", "number"].includes(e.node.lex.kind)) continue;
      const g0 = JSON.stringify(e.node.gram);
      if (e.node.lex.kind === "pron" && e.node.implied) {
        e.node.lex = { kind: "word", id: e.node.lex.lex };
        delete e.node.implied;
      }
      if (LITERAL[kind].apply(e.node, bodyRoot(e.node)) && JSON.stringify(e.node.gram) !== g0) changed++;
    }
    const out = serialize(t);
    return { text: out, changed, before, after: interlinear(parse(out), lookup) };
  }

  // src/render/canvas/field.js
  function palette(eye, dia) {
    const memo2 = /* @__PURE__ */ new Map();
    return (lch) => {
      const k = lch.join(",") + (eye || "");
      if (!memo2.has(k)) {
        let c = dia ? dialectLch(lch, dia) : lch;
        if (eye) c = oklabToOklch(simulateOklab(oklchToOklab(lch), eye));
        memo2.set(k, oklchToHex(c));
      }
      return memo2.get(k);
    };
  }
  var sheetLch = (theme) => theme === "engraving" ? [0.96, 0.012, 85] : isHand(theme) ? [0.978, 0.01, 90] : [SHEET_L, 0.012, 270];
  var isLight = (theme) => theme === "engraving" || isHand(theme);
  var PAD = (r) => r * 0.5 + 12;
  var TENSE_TILT = { 1: 0, 2: -22 * Math.PI / 180, 3: 22 * Math.PI / 180 };
  var withC = ([L, C, h], k) => [L, C * k, h];
  var withL = ([L, C, h], d) => [Math.max(0.02, Math.min(0.99, L + d)), C, h];
  function path2(ctx, poly) {
    ctx.beginPath();
    poly.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.closePath();
  }
  var shift3 = (poly, dx, dy, k = 1) => poly.map(([x, y]) => [x * k + dx, y * k + dy]);
  function spriteSize(fd, box) {
    const p = PAD(box.base || box.r);
    return { w: Math.ceil(2 * (box.hw + p)), h: Math.ceil(2 * (box.hh + p)) };
  }
  var animated = (fd) => !!(fd && (fd.aspect === "prog" || fd.phase === "punc" || fd.phase === "fluc"));
  function drawField(ctx, fd, box, opt = {}) {
    if (opt.theme === "engraving" || isHand(opt.theme)) {
      if (opt.theme === "engraving") drawFieldEngraved(ctx, fd, box);
      else drawFieldHand(ctx, fd, box, opt);
      if (fd.ext && fd.ext !== "whole") extent(ctx, fd.ext, box, box.base || box.r, fd.id);
      if (opt.theme === "engraving") fieldMarks(ctx, fd, box, "ink", () => "#1a1410");
      else {
        const ink = inkOf(opt.theme);
        fieldMarks(ctx, fd, box, "pen", (p) => ink(p.root));
      }
      return;
    }
    const hex = opt.hex || palette(opt.eye, opt.dia);
    const r = box.base || box.r;
    ctx.save();
    if (fd.gap) {
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = hex([0.66, 0, 0]);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2);
      ctx.stroke();
    } else if (fd.swatch) {
      ctx.fillStyle = hex(fd.lch);
      ctx.fillRect(-14, -10, 28, 20);
      ctx.lineWidth = 2;
      ctx.strokeStyle = hex([0.97, 0, 0]);
      ctx.strokeRect(-14, -10, 28, 20);
    } else if (fd.carrier) {
      drawCarrier(ctx, fd, box, hex, opt);
    } else if (fd.unknown) {
      ctx.fillStyle = hex([0.5, 0, 0]);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = hex([0.85, 0, 0]);
      ctx.font = `${Math.round(r * 0.8)}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("?", 0, 2);
    } else if (fd.numeral) {
      drawNumeral(ctx, fd, box, hex, opt);
    } else {
      drawWord(ctx, fd, box, hex, opt);
    }
    ctx.restore();
  }
  function drawCarrier(ctx, fd, box, hex, opt) {
    const w = box.hw, h = box.hh;
    ctx.fillStyle = hex(fd.carrier.tab);
    ctx.fillRect(-w, -h, 8, 2 * h);
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = hex([0.97, 0, 0]);
    ctx.strokeRect(-w, -h, 2 * w, 2 * h);
    ctx.fillStyle = hex([0.97, 0, 0]);
    ctx.font = '13px "PT Sans", "Segoe UI", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(fd.carrier.text, 4, 1);
  }
  function drawWord(ctx, fd, box, hex, opt) {
    const r = box.base || box.r;
    const parts = [{ w: fd.word, body: fd.body, layers: fd.layers }, ...(fd.fused || []).map((p) => ({ w: p.word, body: p.body, layers: p.layers }))];
    const n = parts.length;
    const xs = parts.map((_, i) => n === 1 ? 0 : -box.hw + r + i * 1.3 * r);
    const polys = parts.map((p, i) => shift3(fd.spec === "cte" ? blob(r, fd.id + ":" + i) : silhouette(p.w.sil, r, opt.silStyle, fd.ess === "rpv"), xs[i], 0));
    const red = fd.word.body.root === "red";
    const edgeColor = withL(fd.body, -0.14);
    const t = opt.still ? 0 : opt.t || 0;
    const halos = [];
    for (const p of parts) for (const l of p.layers) if (l.kind === "halo") halos.push(l.tone);
    if (fd.negHalo) halos.push("blk");
    for (const tone of halos) for (let pass = 0; pass < (tone === "blk" ? 3 : 1); pass++) {
      ctx.save();
      ctx.shadowBlur = r * 0.42;
      ctx.shadowColor = tone === "wht" ? hex([0.98, 0, 0]) : hex([0.02, 0, 0]);
      ctx.fillStyle = hex(fd.body);
      polys.forEach((poly) => {
        path2(ctx, poly);
        ctx.fill();
      });
      ctx.restore();
    }
    if (red && fd.spec !== "cte") {
      if (fd.aspect === "ipf") {
        ctx.save();
        ctx.shadowBlur = r * 0.38;
        ctx.shadowColor = hex(fd.body);
        ctx.fillStyle = hex(fd.body);
        polys.forEach((poly) => {
          path2(ctx, poly);
          if (fd.spec === "csv") {
            ctx.lineWidth = 3;
            ctx.strokeStyle = hex(fd.body);
            ctx.stroke();
          } else ctx.fill();
        });
        ctx.fillStyle = hex(fd.body);
        ctx.restore();
      }
      if (fd.aspect === "hab") {
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = hex(fd.body);
        polys.forEach((poly, i) => [1.16, 1.32].forEach((k) => {
          path2(ctx, shift3(poly.map(([x, y]) => [x - xs[i], y]), xs[i], 0, k));
          ctx.stroke();
        }));
      }
      if (fd.aspect === "prog") {
        ctx.strokeStyle = hex(fd.body);
        polys.forEach((poly, i) => {
          const base2 = poly.map(([x, y]) => [x - xs[i], y]);
          if (opt.still) {
            [1.14, 1.28, 1.42].forEach((k, j) => {
              ctx.lineWidth = 2 - j * 0.5;
              ctx.beginPath();
              let on = false;
              base2.forEach(([x, y]) => {
                if (x < -r * 0.25) {
                  const X = x * k + xs[i], Y = y * k;
                  if (on) ctx.lineTo(X, Y);
                  else {
                    ctx.moveTo(X, Y);
                    on = true;
                  }
                } else on = false;
              });
              ctx.stroke();
            });
          } else {
            for (let j = 0; j < 2; j++) {
              const f = (t * 0.6 + j * 0.5) % 1;
              ctx.lineWidth = 2.4 * (1 - f) + 0.3;
              path2(ctx, shift3(base2, xs[i], 0, 1.05 + 0.4 * f));
              ctx.stroke();
            }
          }
        });
      }
    }
    if (opt.poetic && fd.spec !== "csv") {
      ctx.save();
      ctx.shadowBlur = r * 0.5;
      ctx.shadowColor = hex(fd.body);
      ctx.fillStyle = hex(fd.body);
      polys.forEach((poly) => {
        path2(ctx, poly);
        ctx.fill();
      });
      ctx.restore();
    }
    if (n > 1 && fd.spec !== "csv") {
      ctx.lineWidth = 4;
      ctx.strokeStyle = hex(edgeColor);
      ctx.lineJoin = "round";
      polys.forEach((poly) => {
        path2(ctx, poly);
        ctx.stroke();
      });
    }
    parts.forEach((p, i) => {
      if (fd.spec === "csv") return;
      ctx.save();
      path2(ctx, polys[i]);
      ctx.clip();
      drawBody(ctx, fd, p, polys[i], xs[i], r, hex);
      ctx.restore();
    });
    if (opt.poetic && fd.spec !== "csv") polys.forEach((poly, i) => {
      ctx.save();
      path2(ctx, poly);
      ctx.clip();
      const g = ctx.createRadialGradient(xs[i] - r * 0.35, -r * 0.4, 0, xs[i] - r * 0.35, -r * 0.4, r * 0.55);
      g.addColorStop(0, "rgba(255,255,255,0.42)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(xs[i] - r, -r, 2 * r, 2 * r);
      ctx.restore();
    });
    parts.forEach((p, i) => {
      if (fd.spec === "csv") return;
      for (const l of p.layers) {
        if (l.kind !== "rim") continue;
        ctx.save();
        path2(ctx, polys[i]);
        ctx.clip();
        if (l.type === "lgt") {
          ctx.lineWidth = 5;
          ctx.strokeStyle = hex([0.97, 0, 0]);
          path2(ctx, polys[i]);
          ctx.stroke();
        } else {
          ctx.lineWidth = l.type === "dbl" ? 5 : 9;
          ctx.strokeStyle = hex([0.12, 0, 0]);
          path2(ctx, polys[i]);
          ctx.stroke();
          if (l.type === "dbl") {
            ctx.lineWidth = 2.5;
            path2(ctx, shift3(polys[i].map(([x, y]) => [x - xs[i], y]), xs[i], 0, 0.8));
            ctx.stroke();
          }
        }
        ctx.restore();
      }
    });
    if (fd.spec !== "cte") {
      polys.forEach((poly) => {
        if (fd.spec === "csv") edge(ctx, poly, hex(fd.body), 3.4, red ? fd : {}, t, opt.still);
        else if (red) {
          if (fd.aspect === "pf") edge(ctx, poly, hex(withL(fd.body, -0.26)), 3.2, {}, 0, true);
          if (fd.phase) edge(ctx, poly, hex(fd.body), 3.4, fd, t, opt.still);
          else if (fd.aspect !== "pf") edge(ctx, poly, hex(fd.aspect === "ipf" ? fd.body : edgeColor), 1.6, fd, t, opt.still);
        } else if (n === 1) edge(ctx, poly, hex(withL(fd.body, -0.06)), 1.2, {}, 0, true);
      });
    }
    if (fd.evid === "inf") {
      polys.forEach((poly) => {
        const nm = normals(poly);
        const seg = Math.ceil(poly.length / 16);
        for (let s = 0; s < 16; s++) {
          ctx.beginPath();
          for (let k = 0; k <= seg; k++) {
            const i = (s * seg + k) % poly.length;
            const x = poly[i][0] + nm[i][0] * 5.5, y = poly[i][1] + nm[i][1] * 5.5;
            if (k) ctx.lineTo(x, y);
            else ctx.moveTo(x, y);
          }
          ctx.lineWidth = 3.6;
          ctx.strokeStyle = hex(layerLch(ROOT_IDS[s % 8]));
          ctx.stroke();
        }
      });
    }
    (fd.seams || []).forEach((rel, i) => {
      if (!rel) return;
      const w = lookup(rel);
      if (!w) return;
      const x = (xs[i] + xs[i + 1]) / 2;
      ctx.save();
      ctx.translate(x, 0);
      miniWord(ctx, w, 13, hex);
      ctx.restore();
    });
    if (fd.ext && fd.ext !== "whole") extent(ctx, fd.ext, box, r, fd.id);
    fieldMarks(ctx, fd, box, "color", (p) => hex(p.body ? withL(p.body, 0.1) : [0.85, 0, 0]));
  }
  function drawBody(ctx, fd, p, poly, x0, r, hex) {
    const body = p.body;
    const low = hex(withC(body, 0.12)), full = hex(body);
    const P2 = fd.person;
    const fillAll = (c) => {
      ctx.fillStyle = c;
      ctx.fillRect(x0 - 2 * r, -2 * r, 4 * r, 4 * r);
    };
    const disk = (cx, cy, rr2) => {
      ctx.fillStyle = full;
      ctx.beginPath();
      ctx.arc(cx, cy, rr2, 0, Math.PI * 2);
      ctx.fill();
    };
    if (!P2 || P2 === "p3" || p.w.body.root !== "blu") fillAll(full);
    else {
      fillAll(low);
      if (P2 === "p1") disk(x0, 0, r * 0.5);
      else if (P2 === "p2") {
        ctx.fillStyle = full;
        ctx.fillRect(x0 - 2 * r, 0.1 * r, 4 * r, 2 * r);
      } else if (P2 === "incl") {
        disk(x0, -0.12 * r, r * 0.38);
        ctx.fillStyle = full;
        ctx.fillRect(x0 - 2 * r, 0.5 * r, 4 * r, 2 * r);
      } else if (P2 === "excl") for (const [a1, b1] of [[-0.4, -0.3], [0.4, -0.2], [-0.02, 0.42]]) disk(x0 + a1 * r, b1 * r, r * 0.26);
    }
    if (fd.num && fd.num !== "sg") {
      const seeds = textureSeeds(fd.num, fd.sim || "same", r, fd.id);
      let cells = voronoi(seeds, r * 1.4);
      if (fd.sim === "fuzzy") cells = cells.map((c) => roughen(c, r * 0.16));
      cells = cells.map((c) => shift3(c, x0, 0));
      if (fd.sep === "fused") {
        const dark = hex(withL(body, -0.1)), light = hex(withL(body, 0.08));
        for (const q of grains(fd.num, fd.sim, r, fd.id + "grain")) {
          ctx.fillStyle = q.dark ? dark : light;
          ctx.beginPath();
          ctx.arc(x0 + q.x, q.y, q.s / 2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (fd.sep === "joint") {
        ctx.lineWidth = 1.3;
        ctx.strokeStyle = hex(withL(body, -0.25));
        cells.forEach((c) => {
          path2(ctx, c);
          ctx.stroke();
        });
      } else {
        ctx.save();
        ctx.globalCompositeOperation = "destination-out";
        ctx.lineWidth = fd.num === "pl" ? 3 : 4.5;
        ctx.lineJoin = "round";
        cells.forEach((c) => {
          path2(ctx, c);
          ctx.stroke();
        });
        ctx.restore();
      }
      if (fd.aff) affMarks(ctx, fd.aff, affCentres(fd.sep === "fused" ? null : cells, fd.sep === "fused" ? grains(fd.num, fd.sim, r, fd.id + "grain").map((q) => ({ x: x0 + q.x, y: q.y })) : null), r, hex(withL(body, -0.32)), fd.id + "aff", (x, y) => inside(poly, x, y));
    }
    let accN = 0;
    for (const l of p.layers) {
      if (l.kind === "acc") {
        const a0 = fd.spec === "cte" ? accN ? [-0.32, -0.28, 0.3] : [0.22, 0.18, 0.42] : (accN ? ACC2_AT : ACC_AT)[p.w.sil] || ACC_AT.cir;
        const fl = fd.ess === "rpv" && fd.spec !== "cte" && ESS_FLIP[p.w.sil] ? ESS_FLIP[p.w.sil] : [1, 1];
        const a = [a0[0] * fl[0], a0[1] * fl[1], a0[2]];
        accN++;
        ctx.fillStyle = hex(l.lch);
        ctx.beginPath();
        ctx.arc(x0 + a[0] * r, a[1] * r, a[2] * r, 0, Math.PI * 2);
        ctx.fill();
      } else if (l.kind === "spk") {
        const rnd = rng(fd.id + ":spk:" + (l.root || l.tone));
        ctx.fillStyle = l.tone === "blk" ? hex([0.1, 0, 0]) : hex(l.lch);
        let k = 0, tries = 0;
        while (k < 13 && tries++ < 400) {
          const x = x0 + (rnd() * 2 - 1) * r, y = (rnd() * 2 - 1) * r;
          if (!inside(poly, x, y)) continue;
          ctx.beginPath();
          ctx.arc(x, y, r * 0.075, 0, Math.PI * 2);
          ctx.fill();
          k++;
        }
      } else if (l.kind === "bnd") {
        const g = ctx.createLinearGradient(x0 - r, 0, x0 + r, 0);
        g.addColorStop(0, hex(l.from));
        g.addColorStop(1, hex(l.to));
        ctx.fillStyle = g;
        ctx.fillRect(x0 - r, -0.17 * r, 2 * r, 0.34 * r);
      }
    }
    if (fd.tense) {
      const w = fd.tense.remote ? 0.52 * r : 0.22 * r;
      ctx.save();
      ctx.translate(x0, 0);
      ctx.rotate(TENSE_TILT[fd.tense.step]);
      ctx.fillStyle = hex(fd.tense.lch);
      ctx.fillRect(-w / 2, -1.6 * r, w, 3.2 * r);
      ctx.restore();
    }
    if (fd.evid === "prsm") {
      ctx.strokeStyle = hex([0.93, 0.012, body[2]]);
      ctx.lineWidth = 1.2;
      for (let d = -2 * r; d < 2 * r; d += 8) {
        ctx.beginPath();
        ctx.moveTo(x0 + d - r, r);
        ctx.lineTo(x0 + d + r, -r);
        ctx.stroke();
      }
    } else if (fd.evid === "rep") {
      ctx.save();
      ctx.globalCompositeOperation = "destination-out";
      for (let y = -r; y < r; y += 9) for (let x = x0 - r; x < x0 + r; x += 9) ctx.fillRect(x + 2.5, y + 2.5, 3.6, 3.6);
      ctx.restore();
    }
  }
  function edge(ctx, poly, color, width, fd, t, still) {
    const nm = normals(poly);
    const off = fd.phase ? width / 2 + 1.2 : 0;
    let pts = off ? poly.map(([x, y], i) => [x + nm[i][0] * off, y + nm[i][1] * off]) : poly;
    if (fd.phase === "fluc") {
      const ph = still ? 0 : t * 5;
      pts = pts.map(([x, y], i) => {
        const a = 3.6 * Math.sin(i / poly.length * Math.PI * 2 * 11 + ph);
        return [x + nm[i][0] * a, y + nm[i][1] * a];
      });
    }
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineJoin = "round";
    if (fd.phase === "iter") ctx.setLineDash([8, 7]);
    else if (fd.phase === "intm") ctx.setLineDash([22, 6, 4, 6, 12, 6, 3, 10]);
    else if (fd.phase === "freq") {
      ctx.setLineDash([0.1, 5.5]);
      ctx.lineCap = "round";
      ctx.lineWidth = width + 2.6;
    }
    path2(ctx, pts);
    ctx.stroke();
    ctx.setLineDash([]);
    if (fd.phase === "punc") {
      ctx.lineWidth = 2;
      ctx.lineCap = "round";
      for (let i = 0; i < poly.length; i += 10) {
        const len = still ? 12 : 4 + 12 * Math.max(0, Math.sin(t * 7 + i * 0.7));
        ctx.beginPath();
        ctx.moveTo(poly[i][0] + nm[i][0] * 3, poly[i][1] + nm[i][1] * 3);
        ctx.lineTo(poly[i][0] + nm[i][0] * (3 + len), poly[i][1] + nm[i][1] * (3 + len));
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  function extent(ctx, ext, box, r, seed) {
    const W = box.hw + PAD(r), H = box.hh + PAD(r);
    ctx.save();
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = "#000";
    if (ext === "part") {
      ctx.fillRect(-W, -H, W - box.hw * 0.45, 2 * H);
      ctx.fillRect(box.hw * 0.45, -H, W, 2 * H);
    } else if (ext === "onset") ctx.fillRect(box.hw * 0.3, -H, W, 2 * H);
    else if (ext === "coda") ctx.fillRect(-W, -H, W - box.hw * 0.3, 2 * H);
    else {
      const rnd = rng(seed + ":ext");
      const s = 3;
      for (let x = -W; x < W; x += s) {
        const u = Math.min(1, Math.max(0, (x + box.hw) / (2 * box.hw)));
        const v = ext === "waxing" ? u : 1 - u;
        const keep = v < 0.08 ? 0.04 : Math.min(1, (v / 0.8) ** 1.4);
        for (let y = -H; y < H; y += s) if (rnd() > keep) ctx.fillRect(x, y, s, s);
      }
    }
    ctx.restore();
  }
  function drawNumeral(ctx, fd, box, hex, opt) {
    const r = box.base;
    const cells = fd.numeral.cells;
    const R = r * 0.92;
    const hw = box.hw - (r - R);
    ctx.fillStyle = hex(fd.body);
    ctx.beginPath();
    if (cells.length === 1) ctx.arc(0, 0, R, 0, Math.PI * 2);
    else {
      ctx.moveTo(-hw + R, -R);
      ctx.lineTo(hw - R, -R);
      ctx.arc(hw - R, 0, R, -Math.PI / 2, Math.PI / 2);
      ctx.lineTo(-hw + R, R);
      ctx.arc(-hw + R, 0, R, Math.PI / 2, 3 * Math.PI / 2);
    }
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = hex(withL(fd.body, -0.06));
    ctx.stroke();
    const cx = (i) => cells.length === 1 ? 0 : -hw + R + i * 1.9 * r;
    ctx.strokeStyle = hex(withL(fd.body, -0.2));
    ctx.lineWidth = 1.2;
    for (let i = 1; i < cells.length; i++) {
      const x = (cx(i - 1) + cx(i)) / 2;
      ctx.beginPath();
      ctx.moveTo(x, -R * 0.8);
      ctx.lineTo(x, R * 0.8);
      ctx.stroke();
    }
    cells.forEach((c, i) => {
      const metrics = numeralCellMetrics(c, r);
      const { scale: k, radius: pr } = metrics;
      drawNumeralDivider(ctx, c.divider, cx(i), metrics, ctx.strokeStyle);
      ctx.save();
      ctx.globalCompositeOperation = "destination-out";
      for (const p of c.points) {
        ctx.beginPath();
        ctx.arc(cx(i) + p.x * k, p.y * k, pr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });
  }
  function miniWord(ctx, w, r, hex, theme) {
    if (theme === "engraving") return miniEngraved(ctx, w, r);
    if (isHand(theme)) return miniHand(ctx, w, r, theme);
    const body = [0.62, 0, 0];
    const lch = layerLch(w.body.root, w.body.step);
    const poly = silhouette(w.sil, r);
    ctx.save();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = hex([SHEET_L, 0, 0]);
    path2(ctx, poly);
    ctx.stroke();
    ctx.fillStyle = hex(lch);
    path2(ctx, poly);
    ctx.fill();
    ctx.clip();
    for (const l of w.layers) {
      if (l.kind === "acc") {
        const a = ACC_AT[w.sil] || ACC_AT.cir;
        ctx.fillStyle = hex(layerLch(l.root, l.step));
        ctx.beginPath();
        ctx.arc(a[0] * r, a[1] * r, a[2] * r, 0, Math.PI * 2);
        ctx.fill();
      }
      if (l.kind === "spk") {
        ctx.fillStyle = l.tone === "blk" ? hex([0.1, 0, 0]) : hex(layerLch(l.root, l.step));
        [[-0.4, -0.2], [0.3, -0.4], [0.1, 0.35], [-0.2, 0.5], [0.5, 0.15]].forEach(([x, y]) => {
          ctx.beginPath();
          ctx.arc(x * r, y * r, r * 0.12, 0, Math.PI * 2);
          ctx.fill();
        });
      }
    }
    ctx.restore();
  }

  // src/render/canvas/sheet.js
  var withC2 = ([L, C, h], k) => [L, C * k, h];
  function makeCanvas(w, h) {
    if (typeof OffscreenCanvas !== "undefined") return new OffscreenCanvas(w, h);
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  }
  function spriteCache() {
    return /* @__PURE__ */ new Map();
  }
  function spriteKey(fd, box, s, eye, theme) {
    return JSON.stringify([fd.id, fd.word && fd.word.id, fd.body, fd.layers, (fd.fused || []).map((p) => p.body), fd.seams, fd.row, fd.mod, fd.aspect, fd.phase, fd.num, fd.sep, fd.sim, fd.def, fd.person, fd.evid, fd.spec, fd.ess, fd.ext, fd.negHalo, fd.tense, fd.numeral && fd.numeral.value, fd.measure, fd.dir, fd.aff, fd.ctx, fd.fml, fd.cpt, (fd.fused || []).map((p) => [p.measure, p.dir]), fd.carrier, fd.swatch, fd.gap, fd.unknown, box.r, s, eye, theme]);
  }
  function sprite(cache2, fd, box, s, opt, fr = {}) {
    const anim = animated(fd) && !opt.still && opt.theme !== "engraving" && !isHand(opt.theme);
    const key2 = spriteKey(fd, box, s, opt.eye, opt.theme) + (fr.dia || "") + (fr.reg || "");
    if (!anim && cache2 && cache2.has(key2)) return cache2.get(key2);
    const { w, h } = spriteSize(fd, box);
    const c = makeCanvas(Math.ceil(w * s), Math.ceil(h * s));
    const g = c.getContext("2d");
    g.setTransform(s, 0, 0, s, w * s / 2, h * s / 2);
    drawField(g, fd, box, opt);
    const out = { canvas: c, w, h };
    if (!anim && cache2) cache2.set(key2, out);
    return out;
  }
  function fit(L, W, H, margin = 24) {
    const bw = L.bbox.x1 - L.bbox.x0, bh = L.bbox.y1 - L.bbox.y0;
    const k = Math.min((W - 2 * margin) / bw, (H - 2 * margin) / bh, 2);
    return { k, ox: W / 2 - k * (L.bbox.x0 + bw / 2), oy: H / 2 - k * (L.bbox.y0 + bh / 2) };
  }
  function drawSheet(ctx, R, L, opt = {}) {
    const t0 = typeof performance !== "undefined" ? performance.now() : 0;
    const eng = opt.theme === "engraving";
    const hand = isHand(opt.theme);
    const fr = R.frame || {};
    const dia = DIALECTS[fr.dia] ? fr.dia : null;
    const hex0 = palette(opt.eye, dia);
    const linkK = dia ? DIALECTS[dia].link : 1;
    const sci = fr.reg === "sci";
    const hex = eng ? (lch) => lch[0] > 0.9 ? "#fbf7ee" : INK : hex0;
    const o = { ...opt, hex: hex0, dia, silStyle: dia ? DIALECTS[dia].sil : null, poetic: fr.reg === "poetic" && !eng };
    const W = ctx.canvas.width, H = ctx.canvas.height;
    const view = opt.view || fit(L, W, H);
    const dpr = opt.dpr || 1;
    const s = view.k * dpr;
    const sheet = sheetLch(opt.theme);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = hex(sheet);
    ctx.fillRect(0, 0, W, H);
    ctx.setTransform(s, 0, 0, s, view.ox * dpr, view.oy * dpr);
    const byId = new Map(R.fields.map((f) => [f.id, f]));
    const t = opt.still || eng ? 0 : opt.t || 0;
    const depth = (f) => {
      let d = 0, p = f.parent;
      const m = new Map(L.frames.map((x) => [x.id, x]));
      while (p) {
        d++;
        p = m.get(p) && m.get(p).parent;
      }
      return d;
    };
    [...L.frames].sort((a, b) => depth(a) - depth(b)).forEach((f) => hand ? handFrame(ctx, f, opt.theme) : frame(ctx, f, eng ? () => "#fbf7ee" : hex, sheet, depth(f), eng));
    for (const sm of L.seams) {
      if (hand) {
        handSeam(ctx, sm, opt.theme);
        continue;
      }
      ctx.strokeStyle = eng ? INK : hex([0.78, 0, 0]);
      ctx.lineWidth = eng ? 1.4 : 2;
      if (sm.kind === "bar") {
        const dx = sm.x1 - sm.x0, dy = sm.y1 - sm.y0, d = Math.hypot(dx, dy) || 1, nx = -dy / d * 2.5, ny = dx / d * 2.5;
        for (const k of [1, -1]) {
          ctx.beginPath();
          ctx.moveTo(sm.x0 + k * nx, sm.y0 + k * ny);
          ctx.lineTo(sm.x1 + k * nx, sm.y1 + k * ny);
          ctx.stroke();
        }
        continue;
      }
      ctx.beginPath();
      ctx.moveTo(sm.x0, sm.y0);
      ctx.lineTo(sm.x1, sm.y1);
      ctx.stroke();
    }
    const groups = /* @__PURE__ */ new Map();
    for (const l of L.links) {
      const k = l.from + ":" + l.role;
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(l);
    }
    const rels = [];
    for (const ls of groups.values()) {
      const plain = ls.filter((l) => (l.type || "stretch") === "stretch" && !l.twoWay && !l.val && l.role !== "alt" && !(byId.get(l.to) || {}).focus);
      const lh = eng ? () => INK : hex0;
      const lineCol = hand ? inkOf(opt.theme)(null) : eng ? INK : hex0([0.8, 0, 0]);
      if (sci) {
        for (const l of ls) if (l.type !== "contact") seamLink(ctx, l, lineCol, rels);
        else if (l.arc) contactArc(ctx, ends(l), lineCol, hand);
        continue;
      }
      ctx.save();
      LINK_K = linkK;
      const collinear = L.ribbon && plain.length > 1 && plain.every((l) => Math.abs(ends(l).ux) > 0.9) || L.ribbon && plain.length > 1 && plain.every((l) => Math.abs(ends(l).uy) > 0.9 && plain.every((m) => Math.abs(m.x2 - l.x2) < 1));
      const branched = plain.length > 1 && !collinear && !hand;
      if (branched) branch(ctx, plain, byId, lh, rels);
      for (const l of ls) {
        if (l.type === "contact") {
          if (l.arc) contactArc(ctx, ends(l), lineCol, hand);
          else if (!l.touching) contactBridge(ctx, l, lineCol);
          continue;
        }
        if (hand) {
          handLink(ctx, ends(l), l, opt.theme);
          if (l.relWord) {
            const e = ends(l);
            rels.push({ x: (e.x1 + e.x2) / 2, y: (e.y1 + e.y2) / 2, word: l.relWord });
          }
          continue;
        }
        if (!branched || !plain.includes(l)) link(ctx, l, byId, lh, t, rels, eng);
      }
      ctx.restore();
      LINK_K = 1;
    }
    const order = [...R.fields.filter((f) => !f.focus), ...R.fields.filter((f) => f.focus)];
    for (const f of order) {
      const p = L.fields[f.id];
      if (!p) continue;
      if (f.focus && f.word) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.fillStyle = hand ? HAND_PAPER : eng ? "#f4efe2" : hex0(sheet);
        ctx.beginPath();
        silhouette(f.word.sil, p.r * 1.12, null, f.ess === "rpv").forEach(([x, y], k) => k ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      const sp = sprite(opt.cache, f, p, s, o, fr);
      ctx.drawImage(sp.canvas, p.x - sp.w / 2, p.y - sp.h / 2, sp.w, sp.h);
    }
    for (const r of rels) {
      ctx.save();
      ctx.translate(r.x, r.y);
      miniWord(ctx, r.word, 12, hex0, opt.theme);
      ctx.restore();
    }
    for (const sm of L.seams) if (sm.connector) {
      ctx.save();
      if (sm.cx != null) ctx.translate(sm.cx, sm.cy);
      else ctx.translate(sm.x0 + 44, sm.y0);
      miniWord(ctx, sm.connector, 16, hex0, opt.theme);
      ctx.restore();
    }
    for (const e of L.exprs) {
      ctx.save();
      ctx.translate(e.x, e.y);
      miniWord(ctx, e.word, e.r, hex0, opt.theme);
      ctx.restore();
    }
    for (const op2 of L.ops) {
      if (hand) handOperator(ctx, op2, silhouette(OP_SIL[op2.illoc] || "cir", op2.r), opt.theme);
      else operator(ctx, op2, hex0, eng);
      if (op2.sanction) sanctionRing(ctx, op2, hand ? inkOf(opt.theme)(null) : eng ? INK : hex0([0.86, 0, 0]), hand);
    }
    ctx.restore();
    if (fr.tune && !eng && !hand && !opt.noFork) tuningFork(ctx, W, H, dpr, hex0, eng);
    return { ms: typeof performance !== "undefined" ? performance.now() - t0 : 0, view };
  }
  function ends(l) {
    const dx = l.x2 - l.x1, dy = l.y2 - l.y1, d = Math.hypot(dx, dy) || 1;
    const ux = dx / d, uy = dy / d;
    const a = l.e1 !== void 0 ? Math.max(0, l.e1 - 2) : l.r1 * 0.8, b = l.e2 !== void 0 ? Math.max(0, l.e2 - 2) : l.r2 * 0.8;
    return { x1: l.x1 + ux * a, y1: l.y1 + uy * a, x2: l.x2 - ux * b, y2: l.y2 - uy * b, ux, uy, len: d - a - b };
  }
  var colorOf = (f, hex) => hex(f && f.body ? f.body : f && f.lch ? f.lch : [0.7, 0, 0]);
  var LINK_K = 1;
  function taper(ctx, x1, y1, x2, y2, w1, w2, fill) {
    w1 *= LINK_K;
    w2 *= LINK_K;
    const dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d;
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(x1 + nx * w1 / 2, y1 + ny * w1 / 2);
    ctx.lineTo(x2 + nx * w2 / 2, y2 + ny * w2 / 2);
    ctx.lineTo(x2 - nx * w2 / 2, y2 - ny * w2 / 2);
    ctx.lineTo(x1 - nx * w1 / 2, y1 - ny * w1 / 2);
    ctx.closePath();
    ctx.fill();
  }
  function link(ctx, l, byId, hex, t, rels, eng) {
    const e = ends(l);
    const A = byId.get(l.from), B = byId.get(l.to);
    const type = l.role === "alt" ? "pulse" : l.type || "stretch";
    if (type === "pulse") {
      const seg = 9, n = Math.max(2, Math.floor(e.len / seg)), off = t * 18 % (2 * seg);
      for (let i = -1; i <= n; i++) {
        const s0 = Math.max(0, i * seg + off - seg), s1 = Math.min(e.len, s0 + seg);
        if (s1 <= s0) continue;
        ctx.strokeStyle = (i + 4) % 2 ? colorOf(A, hex) : eng ? "#d8d2c0" : colorOf(B, hex);
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.moveTo(e.x1 + e.ux * s0, e.y1 + e.uy * s0);
        ctx.lineTo(e.x1 + e.ux * s1, e.y1 + e.uy * s1);
        ctx.stroke();
      }
      return;
    }
    if (type === "bridge") {
      ctx.fillStyle = hex([0.8, 0, 0]);
      for (let s = 0; s <= e.len; s += 9) {
        ctx.beginPath();
        ctx.arc(e.x1 + e.ux * s, e.y1 + e.uy * s, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (type === "spiral") {
      ctx.strokeStyle = colorOf(A, hex);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(e.x1, e.y1);
      ctx.lineTo(e.x2, e.y2);
      ctx.stroke();
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let s = 0; s <= e.len; s += 1.5) {
        const a = 6 * Math.sin(s / 11 * Math.PI * 2);
        const x = e.x1 + e.ux * s - e.uy * a, y = e.y1 + e.uy * s + e.ux * a;
        if (s) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      }
      ctx.stroke();
    } else if (type === "embrace") {
      embrace(ctx, l, () => colorOf(B, hex));
    } else if (l.val) {
      const g = ctx.createLinearGradient(e.x1, e.y1, e.x2, e.y2);
      g.addColorStop(0, colorOf(A, hex));
      g.addColorStop(1, colorOf(B, hex));
      const nx = -e.uy, ny = e.ux;
      if (l.val === "prl") for (const o of [-7, 7]) taper(ctx, e.x1 + nx * o, e.y1 + ny * o, e.x2 + nx * o, e.y2 + ny * o, 8, 3, g);
      else if (l.val === "cpl") {
        taper(ctx, e.x1 + nx * 4.5, e.y1 + ny * 4.5, e.x2 + nx * 4.5, e.y2 + ny * 4.5, 9, 3, colorOf(A, hex));
        taper(ctx, e.x1 - nx * 4.5, e.y1 - ny * 4.5, e.x2 - nx * 4.5, e.y2 - ny * 4.5, 9, 3, eng ? "#a29b8a" : hex(withL(A.body || [0.6, 0, 0], 0.9)));
      } else {
        taper(ctx, e.x1, e.y1, e.x2, e.y2, 14, 4, g);
        ctx.save();
        ctx.strokeStyle = colorOf(A, hex);
        ctx.lineWidth = 3;
        ctx.lineCap = "round";
        if (l.val === "imi") {
          ctx.setLineDash([3, 6]);
          ctx.beginPath();
          ctx.moveTo(e.x1 + nx * 12, e.y1 + ny * 12);
          ctx.lineTo(e.x2 + nx * 12, e.y2 + ny * 12);
          ctx.stroke();
        } else {
          const m = e.len / 2, cx = e.x1 + e.ux * m, cy = e.y1 + e.uy * m;
          ctx.beginPath();
          ctx.moveTo(cx + e.ux * 6 + nx * 12, cy + e.uy * 6 + ny * 12);
          ctx.lineTo(cx - e.ux * 4, cy - e.uy * 4);
          ctx.lineTo(cx + e.ux * 6 - nx * 12, cy + e.uy * 6 - ny * 12);
          ctx.stroke();
        }
        ctx.restore();
      }
    } else if (l.twoWay) {
      const mx = (e.x1 + e.x2) / 2, my = (e.y1 + e.y2) / 2;
      const g = ctx.createLinearGradient(e.x1, e.y1, e.x2, e.y2);
      g.addColorStop(0, colorOf(A, hex));
      g.addColorStop(0.5, hex(withC2(A.body || [0.6, 0, 0], 0.2)));
      g.addColorStop(1, colorOf(B, hex));
      taper(ctx, e.x1, e.y1, mx, my, 13, 4, g);
      taper(ctx, mx, my, e.x2, e.y2, 4, 13, g);
    } else {
      const g = ctx.createLinearGradient(e.x1, e.y1, e.x2, e.y2);
      g.addColorStop(0, colorOf(A, hex));
      g.addColorStop(1, B && (B.body || B.lch) ? colorOf(B, hex) : hex([0.75, 0, 0]));
      if (l.reverse) taper(ctx, e.x1, e.y1, e.x2, e.y2, 4, 14, g);
      else taper(ctx, e.x1, e.y1, e.x2, e.y2, 14, 4, g);
    }
    if (l.relWord) rels.push({ x: (e.x1 + e.x2) / 2, y: (e.y1 + e.y2) / 2, word: l.relWord });
  }
  function embrace(ctx, l, colourOf) {
    const R = (l.r1 || 40) * 0.95 + 9, th = Math.atan2(l.y2 - l.y1, l.x2 - l.x1);
    const sx = l.x1 + Math.cos(th) * R, sy = l.y1 + Math.sin(th) * R;
    const d = Math.hypot(l.x2 - l.x1, l.y2 - l.y1), ux = (l.x2 - l.x1) / d, uy = (l.y2 - l.y1) / d;
    const bx = l.x2 - ux * (l.e2 !== void 0 ? l.e2 : (l.r2 || 20) * 0.8), by = l.y2 - uy * (l.e2 !== void 0 ? l.e2 : (l.r2 || 20) * 0.8);
    ctx.save();
    ctx.strokeStyle = colourOf();
    ctx.lineCap = "round";
    const arc3 = (dir) => {
      const pts = [];
      for (let k = 0; k <= 30; k++) {
        const a = th + dir * (k / 30) * (Math.PI * 0.8);
        pts.push([l.x1 + Math.cos(a) * R, l.y1 + Math.sin(a) * R]);
      }
      return pts;
    };
    const stroke = (pts, w0, w1) => {
      for (let i = 0; i < pts.length - 1; i++) {
        ctx.lineWidth = w0 + (w1 - w0) * (i / (pts.length - 1));
        ctx.beginPath();
        ctx.moveTo(...pts[i]);
        ctx.lineTo(...pts[i + 1]);
        ctx.stroke();
      }
    };
    stroke([[bx, by], [sx, sy]], 6, 5);
    stroke(arc3(1), 5, 1.5);
    stroke(arc3(-1), 5, 1.5);
    ctx.restore();
  }
  function contactBridge(ctx, l, color) {
    const e = ends(l);
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.setLineDash([2, 3]);
    ctx.beginPath();
    ctx.moveTo(e.x1, e.y1);
    ctx.lineTo(e.x2, e.y2);
    ctx.stroke();
    ctx.restore();
  }
  function seamLink(ctx, l, color, rels) {
    const e = ends(l);
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(e.x1, e.y1);
    ctx.lineTo(e.x2, e.y2);
    ctx.stroke();
    const mx = (e.x1 + e.x2) / 2, my = (e.y1 + e.y2) / 2;
    const label = ROLE_GLOSS[l.role] || (l.role === "alt" ? "ИЛИ" : "");
    ctx.font = '10px "PT Sans", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const w = ctx.measureText(label).width + 6;
    ctx.fillStyle = color;
    ctx.fillRect(mx - w / 2, my - 7, w, 14);
    ctx.fillStyle = "#15171e";
    ctx.fillText(label, mx, my);
    ctx.restore();
    if (l.relWord) rels.push({ x: mx, y: my + 16, word: l.relWord });
  }
  function branch(ctx, ls, byId, hex, rels) {
    const A = byId.get(ls[0].from);
    const es = ls.map(ends);
    let ux = 0, uy = 0;
    es.forEach((e) => {
      ux += e.ux;
      uy += e.uy;
    });
    const d = Math.hypot(ux, uy) || 1;
    ux /= d;
    uy /= d;
    const r0 = ls[0].e1 !== void 0 ? Math.max(0, ls[0].e1 - 4) : ls[0].r1 * 0.8, minLen = Math.min(...es.map((e) => e.len));
    const sx = ls[0].x1 + ux * r0, sy = ls[0].y1 + uy * r0;
    const bx = sx + ux * minLen * 0.4, by = sy + uy * minLen * 0.4;
    const reverse = ls[0].reverse;
    taper(ctx, sx, sy, bx, by, reverse ? 6 : 15, reverse ? 8 : 10, colorOf(A, hex));
    ls.forEach((l, i) => {
      const B = byId.get(l.to), e = es[i];
      const g = ctx.createLinearGradient(bx, by, e.x2, e.y2);
      g.addColorStop(0, colorOf(A, hex));
      g.addColorStop(1, B && (B.body || B.lch) ? colorOf(B, hex) : hex([0.75, 0, 0]));
      taper(ctx, bx, by, e.x2, e.y2, reverse ? 8 : 10, reverse ? 14 : 3.5, g);
      if (l.relWord) rels.push({ x: (bx + e.x2) / 2, y: (by + e.y2) / 2, word: l.relWord });
    });
  }
  function frame(ctx, f, hex, sheet, depth, eng) {
    const { x0, y0, x1, y1 } = f;
    ctx.save();
    ctx.fillStyle = hex([sheet[0] + 0.035 * (depth + 1), sheet[1], sheet[2]]);
    rr(ctx, x0, y0, x1 - x0, y1 - y0, 10);
    ctx.fill();
    ctx.strokeStyle = eng ? INK : hex([0.74, 0, 0]);
    ctx.lineWidth = eng ? 1.1 : 1.5;
    const reg = f.register;
    if (reg === "eg") {
      ctx.setLineDash([6, 5]);
      rr(ctx, x0, y0, x1 - x0, y1 - y0, 10);
      ctx.stroke();
    } else if (reg === "think") {
      ctx.beginPath();
      const per = 2 * (x1 - x0 + y1 - y0);
      for (let s = 0; s <= per; s += 2) {
        const [x, y, nx, ny] = rectPoint(f, s);
        const a = 3 * Math.sin(s / 16 * Math.PI * 2);
        if (s) ctx.lineTo(x + nx * a, y + ny * a);
        else ctx.moveTo(x + nx * a, y + ny * a);
      }
      ctx.closePath();
      ctx.stroke();
    } else if (reg === "aside") {
      ctx.lineWidth = 1.8;
      const cy = (y0 + y1) / 2, h = (y1 - y0) / 2;
      ctx.beginPath();
      ctx.ellipse(x0 + 10, cy, 10, h, 0, Math.PI / 2, 3 * Math.PI / 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(x1 - 10, cy, 10, h, 0, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
    } else {
      if (reg === "say") ctx.lineWidth = 2;
      rr(ctx, x0, y0, x1 - x0, y1 - y0, 10);
      ctx.stroke();
      if (reg === "say" && f.tailTo) {
        const T = f.tailTo;
        const up = T.y < y0 - 10;
        const ey = up ? y0 : y1, dy = up ? -1 : 1, sx = T.x < (x0 + x1) / 2 ? -1 : 1;
        const cx = Math.max(x0 + 22, Math.min(x1 - 22, T.x));
        const a = [cx - 8, ey], b = [cx + 8, ey], tip = [cx + sx * 18, ey + dy * 18];
        ctx.fillStyle = hex([sheet[0] + 0.035 * (depth + 1), sheet[1], sheet[2]]);
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(tip[0], tip[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(tip[0], tip[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  function rectPoint(f, s) {
    const w = f.x1 - f.x0, h = f.y1 - f.y0;
    if (s < w) return [f.x0 + s, f.y0, 0, -1];
    s -= w;
    if (s < h) return [f.x1, f.y0 + s, 1, 0];
    s -= h;
    if (s < w) return [f.x1 - s, f.y1, 0, 1];
    s -= w;
    return [f.x0, f.y1 - Math.min(s, h), -1, 0];
  }
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
  var OP_SIL = { asr: "cir", ver: "cir", dir: "ray", dec: "rct", adm: "ang" };
  function operator(ctx, op2, hex, eng) {
    const L = op2.tone.L;
    const col = hex([L, 0, 0]);
    const poly = silhouette(OP_SIL[op2.illoc] || "cir", op2.r);
    if (eng) {
      ctx.save();
      ctx.translate(op2.x, op2.y);
      operatorEngraved(ctx, poly, L, op2.illoc === "ver");
      ctx.restore();
      ruler(ctx, op2, hex, true);
      return;
    }
    ctx.save();
    ctx.translate(op2.x, op2.y);
    ctx.beginPath();
    poly.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.closePath();
    if (op2.illoc === "ver") {
      ctx.lineWidth = 6;
      ctx.strokeStyle = col;
      ctx.stroke();
    } else {
      ctx.fillStyle = col;
      ctx.fill();
    }
    if (L < 0.42) {
      ctx.lineWidth = 1;
      ctx.strokeStyle = hex([0.55, 0, 0]);
      ctx.stroke();
    }
    ctx.restore();
    ruler(ctx, op2, hex, false);
  }
  var SANCTION_RING = {
    epi: { line: "double" },
    alg: { line: "dash" },
    ipu: { line: "solid", open: true },
    rfu: { line: "double", slash: true },
    reb: { line: "solid", slash: true },
    thr: { line: "dash", open: true },
    exv: { line: "dot", open: true },
    axm: { line: "bold" }
  };
  function sanctionRing(ctx, op2, col, hand) {
    const s = SANCTION_RING[op2.sanction];
    if (!s) return;
    const R = op2.r + 6, a0 = s.open ? -Math.PI / 2 + 0.55 : -Math.PI / 2, a1 = s.open ? 3 * Math.PI / 2 - 0.55 : 3 * Math.PI / 2;
    ctx.save();
    ctx.strokeStyle = col;
    ctx.lineCap = "round";
    ctx.lineWidth = s.line === "bold" ? 4 : 1.5;
    ctx.setLineDash(s.line === "dash" ? [6, 4] : s.line === "dot" ? [0.1, 4] : []);
    if (s.line === "dot") ctx.lineWidth = 2.4;
    const arc3 = (rr2) => {
      ctx.beginPath();
      ctx.arc(op2.x, op2.y, rr2, a0, a1);
      ctx.stroke();
    };
    arc3(R);
    if (s.line === "double") arc3(R + 4);
    ctx.setLineDash([]);
    if (s.slash) {
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(op2.x - R * 0.85, op2.y + R * 0.85);
      ctx.lineTo(op2.x + R * 0.85, op2.y - R * 0.85);
      ctx.stroke();
    }
    ctx.restore();
  }
  var GRADE_ORDER = ["W1", "W2", "W3", "G2", "G1", "G3", "B3", "B2", "B1"];
  var GRADE_L = { W1: 0.98, W2: 0.91, W3: 0.84, G2: 0.72, G1: 0.6, G3: 0.48, B3: 0.36, B2: 0.2, B1: 0.07 };
  function ruler(ctx, op2, hex, eng) {
    const w = (op2.r * 2 + 8) / 9, x0 = op2.x - op2.r - 4, y0 = op2.y + op2.r + 4;
    GRADE_ORDER.forEach((g, i) => {
      ctx.fillStyle = eng ? GRADE_L[g] > 0.9 ? "#fbf7ee" : GRADE_L[g] < 0.12 ? INK : `rgba(26,20,16,${(1 - GRADE_L[g]).toFixed(2)})` : hex([GRADE_L[g], 0, 0]);
      ctx.fillRect(x0 + i * w, y0, w, 4);
    });
    ctx.strokeStyle = eng ? INK : hex([0.6, 0, 0]);
    ctx.lineWidth = 0.6;
    ctx.strokeRect(x0, y0, w * 9, 4);
    const k = GRADE_ORDER.indexOf(op2.tone.code);
    ctx.fillStyle = eng ? INK : hex([0.92, 0, 0]);
    ctx.beginPath();
    ctx.moveTo(x0 + (k + 0.5) * w, y0 + 5);
    ctx.lineTo(x0 + (k + 0.5) * w - 3, y0 + 10);
    ctx.lineTo(x0 + (k + 0.5) * w + 3, y0 + 10);
    ctx.closePath();
    ctx.fill();
  }
  function tuningFork(ctx, W, H, dpr, hex, eng) {
    const s = 11 * dpr, gap = 3 * dpr, pad = 8 * dpr;
    const rows = [["abs", 0.8], ["neu", 0.62], ["con", 0.44]];
    const cols = ROOT_IDS.length;
    const y0 = H - pad - 4 * (s + gap) - s;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = eng ? "rgba(244,239,226,0.92)" : "rgba(20,22,30,0.55)";
    ctx.fillRect(pad - gap, y0 - gap, (cols + 1) * (s + gap) + 9 * s * 0.7 + gap * 2, 4 * (s + gap) + gap);
    rows.forEach(([row], j) => ROOT_IDS.forEach((id, i) => {
      ctx.fillStyle = hex(bodyLch(id, 1, row, "re"));
      ctx.fillRect(pad + i * (s + gap), y0 + j * (s + gap), s, s);
    }));
    ROOT_IDS.forEach((id, i) => {
      ctx.fillStyle = hex(layerLch(id, 1));
      ctx.fillRect(pad + i * (s + gap), y0 + 3 * (s + gap), s, s);
    });
    GRADE_ORDER.forEach((g, i) => {
      ctx.fillStyle = hex([GRADE_L[g], 0, 0]);
      ctx.fillRect(pad + (cols + 1) * (s + gap) + i * (s * 0.7), y0, s * 0.7, 4 * (s + gap) - gap);
    });
    ctx.restore();
  }

  // src/ui/sheet-view.js
  var ROLE_NAME = { ag: "агенс", pt: "пациенс", mod: "модификатор", circ: "обстоятельство", rel: "определительное", caus: "каузатив", pos: "владелец" };
  var SIDE2 = { ag: "запад", pt: "восток", mod: "север", circ: "юг", rel: "юго-восток" };
  function createSheetView(host, hooks) {
    const wrap3 = document.createElement("div");
    wrap3.className = "sheet-wrap";
    const cv = document.createElement("canvas");
    const ov = document.createElement("canvas");
    cv.className = "sheet";
    ov.className = "overlay";
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "schema");
    wrap3.append(cv, svg, ov);
    host.append(wrap3);
    const cache2 = spriteCache();
    let R = null, L = null, P2 = null, view = null, addrs = /* @__PURE__ */ new Map(), idOf = /* @__PURE__ */ new Map(), anim = false;
    let lastView = "sheet";
    const RIBBON_K = 0.6;
    function layoutOpt() {
      const v = hooks.view ? hooks.view() : "sheet";
      if (v === "sheet") return {};
      const r = wrap3.getBoundingClientRect();
      const len = (v === "v" ? r.height : r.width) - 72;
      return { ribbon: true, dir: v, width: Math.max(500, len / RIBBON_K) };
    }
    let drag = null;
    let hover = null;
    let raf = 0, t0 = performance.now();
    const dpr = () => Math.min(2, window.devicePixelRatio || 1);
    function size() {
      const r = wrap3.getBoundingClientRect();
      const W = Math.max(200, Math.floor(r.width)), H = Math.max(200, Math.floor(r.height));
      for (const c of [cv, ov]) {
        c.width = W * dpr();
        c.height = H * dpr();
        c.style.width = W + "px";
        c.style.height = H + "px";
      }
      return { W, H };
    }
    function update(processed, opt = {}) {
      P2 = processed;
      if (!P2 || !P2.realized) return;
      R = P2.realized;
      lastView = hooks.view ? hooks.view() : "sheet";
      L = layout(R, layoutOpt());
      addrs = /* @__PURE__ */ new Map();
      idOf = /* @__PURE__ */ new Map();
      const w = walk(P2.tree);
      const byNode = new Map(w.map((e) => [e.node, e]));
      for (const f of R.fields) {
        const e = byNode.get(f.node);
        if (e) {
          addrs.set(f.id, e);
          idOf.set(e.addr, f.id);
        }
      }
      anim = R.fields.some(animated);
      if (!opt.keepView || !view) refit();
      draw2();
    }
    function refit() {
      const { W, H } = size();
      view = fit(L, W, H, 36);
      view.k = L.ribbon ? Math.max(0.45, Math.min(view.k, RIBBON_K * 1.25)) : Math.max(0.72, Math.min(view.k, 1.35));
      const bw = L.bbox.x1 - L.bbox.x0, bh = L.bbox.y1 - L.bbox.y0;
      view.ox = W / 2 - view.k * (L.bbox.x0 + bw / 2);
      view.oy = bh * view.k + 72 > H ? 36 - view.k * L.bbox.y0 : H / 2 - view.k * (L.bbox.y0 + bh / 2);
      if (bw * view.k + 72 > W) view.ox = 36 - view.k * L.bbox.x0;
    }
    function draw2() {
      if (!R) return;
      if (hooks.view && hooks.view() !== lastView) {
        lastView = hooks.view();
        L = layout(R, layoutOpt());
        refit();
      }
      const ctx = cv.getContext("2d");
      const still = !hooks.motion();
      const t = (performance.now() - t0) / 1e3;
      drawSheet(ctx, R, L, { cache: cache2, view, dpr: dpr(), still, t, eye: hooks.eye && hooks.eye(), theme: hooks.theme && hooks.theme() });
      drawOverlay();
      cancelAnimationFrame(raf);
      if (anim && !still && !(hooks.theme && ["engraving", "ink", "pencil"].includes(hooks.theme()))) raf = requestAnimationFrame(draw2);
    }
    const toSheet = (cx, cy) => {
      const r = cv.getBoundingClientRect();
      return { x: (cx - r.left - view.ox) / view.k, y: (cy - r.top - view.oy) / view.k };
    };
    const toScreen = (x, y) => ({ x: x * view.k + view.ox, y: y * view.k + view.oy });
    function fieldAt(p, exclude) {
      let best = null;
      for (const f of R.fields) {
        if (exclude && exclude.has(f.id)) continue;
        const q = L.fields[f.id];
        const d = Math.hypot(p.x - q.x, p.y - q.y);
        if (d <= Math.max(q.r, 12) && (!best || d < best.d)) best = { f, d };
      }
      return best && best.f;
    }
    function linkAt(p) {
      for (const l of L.links) {
        const dx = l.x2 - l.x1, dy = l.y2 - l.y1, len2 = dx * dx + dy * dy || 1;
        const u = Math.max(0, Math.min(1, ((p.x - l.x1) * dx + (p.y - l.y1) * dy) / len2));
        const x = l.x1 + u * dx, y = l.y1 + u * dy;
        if (Math.hypot(p.x - x, p.y - y) < 7 && u > 0.15 && u < 0.85) return l;
      }
      return null;
    }
    function seamAt(p) {
      for (const s of L.seams) if (s.kind === "h" && Math.abs(p.y - s.y0) < 8) return s;
      return null;
    }
    function targetAt(p, exclude) {
      const f = fieldAt(p, exclude);
      if (f) return { kind: "onto", id: f.id, addr: addrs.get(f.id)?.addr };
      const s = seamAt(p);
      if (s) return { kind: "seam", index: s.line };
      let inFrame = null;
      for (const fr of L.frames) if (p.x >= fr.x0 && p.x <= fr.x1 && p.y >= fr.y0 && p.y <= fr.y1 && (!inFrame || (fr.x1 - fr.x0) * (fr.y1 - fr.y0) < (inFrame.x1 - inFrame.x0) * (inFrame.y1 - inFrame.y0))) inFrame = fr;
      const frameId = inFrame ? inFrame.id : null;
      let best = null;
      for (const g of R.fields) {
        if (exclude && exclude.has(g.id)) continue;
        if (frameId && (g.frame || null) !== frameId) continue;
        const e = addrs.get(g.id);
        if (!e || g.gap) continue;
        const q = L.fields[g.id];
        const d = Math.hypot(p.x - q.x, p.y - q.y) - q.r - (e.core ? 0 : 25);
        if (d < 150 && (!best || d < best.d)) best = { g, d, q, e };
      }
      if (!best) return { kind: "newline" };
      const ang = Math.atan2(p.y - best.q.y, p.x - best.q.x);
      const role = roleAt(ang, !!best.e.core);
      return { kind: "dep", head: best.g.id, addr: best.e.addr, core: !!best.e.core, role, angle: ang, axis: ROLE_ANGLE[role] };
    }
    function subtreeIds(id) {
      const out = /* @__PURE__ */ new Set([id]);
      let grew = true;
      while (grew) {
        grew = false;
        for (const l of R.links) if (out.has(l.from) && !out.has(l.to)) {
          out.add(l.to);
          grew = true;
        }
      }
      return out;
    }
    function drawOverlay() {
      const g = ov.getContext("2d");
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, ov.width, ov.height);
      if (!R) return;
      g.setTransform(dpr(), 0, 0, dpr(), 0, 0);
      const accent = getComputedStyle(document.body).getPropertyValue("--accent").trim() || "#d6ac4e";
      schemaLayer();
      const ring3 = (id, style, dash) => {
        const q = L.fields[id];
        if (!q) return;
        const s = toScreen(q.x, q.y);
        g.save();
        g.strokeStyle = style;
        g.lineWidth = 2;
        g.setLineDash(dash || []);
        if (q.hw > q.hh * 1.3) {
          const w = q.hw * view.k + 8, h = q.hh * view.k + 8;
          g.strokeRect(s.x - w, s.y - h, 2 * w, 2 * h);
        } else {
          g.beginPath();
          g.arc(s.x, s.y, q.r * view.k + 7, 0, Math.PI * 2);
          g.stroke();
        }
        g.restore();
      };
      const sel = hooks.selected();
      if (typeof sel === "string" && idOf.has(sel)) ring3(idOf.get(sel), accent, [5, 4]);
      if (sel && sel.seam != null) {
        const s = L.seams.find((x) => x.kind === "h" && x.line === sel.seam);
        if (s) {
          const a = toScreen(s.x0, s.y0), b = toScreen(s.x1, s.y1);
          g.strokeStyle = accent;
          g.lineWidth = 3;
          g.beginPath();
          g.moveTo(a.x, a.y);
          g.lineTo(b.x, b.y);
          g.stroke();
        }
      }
      if (hover && !drag) ring3(hover, "rgba(255,255,255,0.35)");
      if (drag && drag.target) {
        const tg = drag.target;
        if (tg.kind === "onto") ring3(tg.id, accent);
        if (tg.kind === "dep") sectors(g, tg, accent);
        if (tg.kind === "seam") {
          const s = L.seams.find((x) => x.kind === "h" && x.line === tg.index);
          if (s) {
            const a = toScreen(s.x0, s.y0), b = toScreen(s.x1, s.y1);
            g.strokeStyle = accent;
            g.lineWidth = 4;
            g.beginPath();
            g.moveTo(a.x, a.y);
            g.lineTo(b.x, b.y);
            g.stroke();
          }
        }
        if (tg.kind === "newline") {
          const b = toScreen(0, L.bbox.y1 + 30);
          g.fillStyle = accent;
          g.font = "13px sans-serif";
          g.textAlign = "center";
          g.fillText("новая строка", b.x, Math.min(ov.height / dpr() - 14, b.y));
        }
        if (drag.at) {
          g.fillStyle = "rgba(255,255,255,0.8)";
          g.beginPath();
          g.arc(drag.at.cx, drag.at.cy, 5, 0, Math.PI * 2);
          g.fill();
        }
      }
    }
    const REG_NAME = { say: "прямая речь", think: "мысль", aside: "вставка", eg: "пример" };
    function schemaLayer() {
      const W = ov.width / dpr(), H = ov.height / dpr();
      svg.setAttribute("width", W);
      svg.setAttribute("height", H);
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
      if (!hooks.schema() || !R) {
        svg.innerHTML = "";
        return;
      }
      const engr = hooks.theme && ["engraving", "ink", "pencil"].includes(hooks.theme());
      const ink = engr ? "#1a1410" : "#e4e6ee", bg = engr ? "rgba(251,247,238,0.88)" : "rgba(10,12,18,0.66)";
      const esc = (x) => String(x).replace(/&/g, "&amp;").replace(/</g, "&lt;");
      const parts = [];
      for (const f of L.frames) {
        const a = toScreen(f.x0, f.y0);
        parts.push(`<text x="${a.x + 8}" y="${a.y - 4}" font-size="10" fill="${ink}" opacity="0.8">${f.register ? REG_NAME[f.register] : "вложение"}</text>`);
      }
      for (const l of L.links) {
        if (l.role === "alt" || l.type === "contact") continue;
        const a = toScreen(l.x1, l.y1), b = toScreen(l.x2, l.y2);
        const t = 0.62, x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t, ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
        parts.push(`<path d="M5,0 L-4,-4 L-4,4 Z" transform="translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${(l.reverse ? ang + 180 : ang).toFixed(1)})" fill="${ink}" opacity="0.85"/>`);
      }
      const taken = [];
      R.fields.forEach((f, k) => {
        const q = L.fields[f.id];
        const s = toScreen(q.x, q.y + q.hh + (f.measure || (f.fused || []).some((p) => p.measure) ? 13 : 0));
        const name2 = f.word ? lemma(f.word).replace(/\./g, " ") : f.numeral ? String(f.numeral.value) : f.carrier ? f.carrier.text : f.gap ? "?" : f.swatch ? "=" + f.swatch : "";
        const label = `${k + 1}. ` + (f.role ? ROLE_SHORT[f.role] + " · " : "") + name2 + (f.focus ? " · фокус" : "") + (f.bind && R.links.some((l) => l.type === "contact" && l.to === f.id) ? " · общий" : "");
        const w = label.length * 5.6 + 8, box = [s.x - w / 2, s.y + 3, s.x + w / 2, s.y + 18];
        if (taken.some((b2) => box[0] < b2[2] && b2[0] < box[2] && box[1] < b2[3] && b2[1] < box[3])) return;
        taken.push(box);
        parts.push(`<rect x="${box[0].toFixed(1)}" y="${box[1].toFixed(1)}" width="${w.toFixed(1)}" height="15" rx="3" fill="${bg}"/><text x="${s.x.toFixed(1)}" y="${(s.y + 14).toFixed(1)}" font-size="11" text-anchor="middle" fill="${ink}">${esc(label)}</text>`);
      });
      svg.innerHTML = parts.join("");
    }
    const ROLE_SHORT = { ag: "АГ", pt: "ПАЦ", mod: "МОД", circ: "ОБСТ", rel: "ОПР", caus: "КАУЗ", pos: "ВЛАД" };
    function sectors(g, tg, accent) {
      const q = L.fields[tg.head], c = toScreen(q.x, q.y);
      const R02 = q.r * view.k + 14, R1 = R02 + 120;
      const roles = tg.core ? ["ag", "pt", "mod", "circ"] : ["ag", "pt", "mod", "circ", "rel"];
      for (const role of roles) {
        const a = ROLE_ANGLE[role], half = role === "rel" ? Math.PI / 8 : Math.PI / 4;
        if (!tg.core && role !== "rel" && (role === "pt" || role === "circ")) {
          const span = role === "pt" ? [-Math.PI / 4, Math.PI / 8] : [3 * Math.PI / 8, 3 * Math.PI / 4];
          wedge(g, c, R02, R1, span[0], span[1], role === tg.role, accent, role);
          continue;
        }
        wedge(g, c, R02, R1, a - half, a + half, role === tg.role, accent, role);
      }
    }
    function wedge(g, c, r0, r1, a0, a1, on, accent, role) {
      g.save();
      g.beginPath();
      g.arc(c.x, c.y, r1, a0, a1);
      g.arc(c.x, c.y, r0, a1, a0, true);
      g.closePath();
      g.fillStyle = on ? "rgba(214,172,78,0.22)" : "rgba(255,255,255,0.05)";
      g.fill();
      g.strokeStyle = on ? accent : "rgba(255,255,255,0.18)";
      g.lineWidth = 1;
      g.stroke();
      const am = (a0 + a1) / 2, rm = (r0 + r1) / 2;
      g.fillStyle = on ? accent : "rgba(230,230,240,0.6)";
      g.font = "11px sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(ROLE_NAME[role], c.x + Math.cos(am) * rm, c.y + Math.sin(am) * rm);
      g.restore();
    }
    let down = null;
    ov.addEventListener("pointerdown", (ev) => {
      if (!R) return;
      const p = toSheet(ev.clientX, ev.clientY);
      const f = fieldAt(p);
      down = { x: ev.clientX, y: ev.clientY, p, f };
      ov.setPointerCapture(ev.pointerId);
    });
    ov.addEventListener("pointermove", (ev) => {
      if (!R) return;
      const p = toSheet(ev.clientX, ev.clientY);
      if (down && down.f && !drag && Math.hypot(ev.clientX - down.x, ev.clientY - down.y) > 5) {
        const e = addrs.get(down.f.id);
        if (e && e.dep) drag = { kind: "field", id: down.f.id, addr: e.addr, exclude: subtreeIds(down.f.id) };
      }
      if (down && !down.f && (drag === null || drag.kind === "pan") && Math.hypot(ev.clientX - down.x, ev.clientY - down.y) > 5) {
        if (!drag) drag = { kind: "pan", ox: view.ox, oy: view.oy };
        view.ox = drag.ox + (ev.clientX - down.x);
        view.oy = drag.oy + (ev.clientY - down.y);
        draw2();
        return;
      }
      if (drag && drag.kind === "field") {
        const r = ov.getBoundingClientRect();
        drag.target = targetAt(p, drag.exclude);
        drag.at = { cx: ev.clientX - r.left, cy: ev.clientY - r.top };
        drawOverlay();
        return;
      }
      const f = fieldAt(p);
      const id = f ? f.id : null;
      ov.style.cursor = f ? "pointer" : linkAt(p) || seamAt(p) ? "pointer" : "default";
      if (id !== hover) {
        hover = id;
        drawOverlay();
      }
    });
    ov.addEventListener("pointerup", (ev) => {
      if (!R) return;
      const p = toSheet(ev.clientX, ev.clientY);
      if (drag && drag.kind === "pan") {
        drag = null;
        down = null;
        return;
      }
      if (drag && drag.kind === "field") {
        const tg = drag.target, from = drag.addr;
        drag = null;
        if (tg) hooks.moveField(from, tg);
        drawOverlay();
      } else if (down) {
        const f = fieldAt(p);
        if (f) hooks.select(addrs.get(f.id)?.addr || null);
        else {
          const l = linkAt(p);
          const s = !l && seamAt(p);
          if (l) hooks.cycleLink(addrs.get(l.to)?.addr, l);
          else if (s) hooks.select({ seam: s.line });
          else hooks.select(null);
        }
      }
      down = null;
    });
    ov.addEventListener("pointerleave", () => {
      hover = null;
      drawOverlay();
    });
    ov.addEventListener("dragover", (ev) => {
      if (!R || !hooks.dragging()) return;
      ev.preventDefault();
      const p = toSheet(ev.clientX, ev.clientY);
      const r = ov.getBoundingClientRect();
      drag = { kind: "tray", target: targetAt(p), at: { cx: ev.clientX - r.left, cy: ev.clientY - r.top } };
      drawOverlay();
    });
    ov.addEventListener("dragleave", () => {
      drag = null;
      drawOverlay();
    });
    ov.addEventListener("drop", (ev) => {
      ev.preventDefault();
      const tg = drag && drag.target;
      drag = null;
      const item = hooks.dragging();
      if (tg && item) hooks.drop(item, tg);
      drawOverlay();
    });
    ov.addEventListener("wheel", (ev) => {
      if (!view) return;
      ev.preventDefault();
      if (ev.ctrlKey || ev.metaKey) {
        const r = ov.getBoundingClientRect(), mx = ev.clientX - r.left, my = ev.clientY - r.top;
        const k2 = Math.max(0.3, Math.min(3, view.k * Math.exp(-ev.deltaY * 15e-4)));
        view.ox = mx - (mx - view.ox) * k2 / view.k;
        view.oy = my - (my - view.oy) * k2 / view.k;
        view.k = k2;
      } else if (ev.shiftKey) view.ox -= ev.deltaY;
      else {
        view.ox -= ev.deltaX;
        view.oy -= ev.deltaY;
      }
      draw2();
    }, { passive: false });
    ov.addEventListener("dblclick", (ev) => {
      if (!fieldAt(toSheet(ev.clientX, ev.clientY))) {
        refit();
        draw2();
      }
    });
    window.addEventListener("resize", () => {
      if (L) {
        refit();
        draw2();
      }
    });
    return {
      update,
      draw: draw2,
      refit,
      canvas: cv,
      // программная цель — для проверок без мыши
      targetAtScreen: (cx, cy) => targetAt(toSheet(cx, cy)),
      screenOf: (addr) => {
        const id = idOf.get(addr);
        if (!id) return null;
        const q = L.fields[id];
        const r = cv.getBoundingClientRect();
        const s = toScreen(q.x, q.y);
        return { x: s.x + r.left, y: s.y + r.top, r: q.r * view.k };
      },
      layoutInfo: () => ({ L, R, view, opt: layoutOpt() }),
      SIDE: SIDE2
    };
  }

  // src/ui/swatch.js
  var memo = /* @__PURE__ */ new Map();
  function swatch(text, px = 24, opt = {}) {
    const theme = opt.theme || document.body.dataset.theme || (document.body.classList.contains("theme-engraving") ? "engraving" : "night");
    const key2 = text + "|" + px + "|" + (opt.still === false ? "m" : "s") + "|" + (opt.eye || "") + "|" + theme;
    let src = memo.get(key2);
    if (!src) {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      src = document.createElement("canvas");
      src.width = src.height = Math.round(px * dpr);
      try {
        const fd = realize(parse(text)).fields[0];
        const box = fieldBox(fd);
        const { w, h } = spriteSize(fd, box);
        const k = px * dpr / Math.max(w, h) * (opt.zoom || 1.25);
        const g = src.getContext("2d");
        g.setTransform(k, 0, 0, k, src.width / 2, src.height / 2);
        drawField(g, fd, box, { still: true, eye: opt.eye, theme });
      } catch (e) {
      }
      memo.set(key2, src);
    }
    const c = document.createElement("canvas");
    c.width = src.width;
    c.height = src.height;
    c.style.width = c.style.height = px + "px";
    c.getContext("2d").drawImage(src, 0, 0);
    c.className = "sw";
    return c;
  }

  // src/ui/tray.js
  var PRON2 = [["i", "я"], ["you", "ты"], ["we", "мы (с тобой)"], ["wex", "мы (без тебя)"]];
  function createTray(host, hooks) {
    host.innerHTML = "";
    const search = document.createElement("input");
    search.type = "search";
    search.placeholder = "найти слово или смысл…";
    search.id = "traySearch";
    search.autocomplete = "off";
    const list = document.createElement("div");
    list.className = "tray-list";
    host.append(search, list);
    const chip = (item, label, title, swText) => {
      const b = document.createElement("div");
      b.className = "chip";
      b.draggable = true;
      b.title = title || "";
      b.dataset.item = JSON.stringify(item);
      b.append(swatch(swText || item.id, 22));
      const s = document.createElement("span");
      s.textContent = label;
      b.append(s);
      b.addEventListener("click", () => hooks.pick(item));
      b.addEventListener("dragstart", (ev) => {
        hooks.dragStart(item);
        ev.dataTransfer.setData("text/plain", item.id || "");
        ev.dataTransfer.effectAllowed = "copy";
      });
      b.addEventListener("dragend", () => hooks.dragEnd());
      return b;
    };
    const group = (title, chips, cls) => {
      const g = document.createElement("div");
      g.className = "tray-group " + (cls || "");
      const h = document.createElement("h4");
      h.textContent = title;
      g.append(h);
      const c = document.createElement("div");
      c.className = "chips";
      c.append(...chips);
      g.append(c);
      return g;
    };
    function render(q) {
      list.innerHTML = "";
      const ql = (q || "").trim().toLowerCase();
      const hit2 = (w) => !ql || w.id.includes(ql) || w.ru.toLowerCase().includes(ql);
      for (const r of ROOTS) {
        const ws = ALL.filter((w) => w.body.root === r.id && !w.derived && hit2(w));
        if (!ws.length) continue;
        list.append(group(`${r.name} — ${r.cat}`, ws.map((w) => chip({ id: w.id }, lemma(w).replace(/\./g, " "), `${w.id} · ${w.f}
${w.why || ""}`))));
      }
      const der = ALL.filter((w) => w.derived && hit2(w));
      if (der.length) list.append(group("производные", der.map((w) => chip({ id: w.id }, lemma(w).replace(/\./g, " "), `${w.id} = ${w.f}`))));
      if (!ql || "я ты мы местоимение".includes(ql)) list.append(group("местоимения", PRON2.map(([id, ru]) => chip({ id }, ru, id))));
      if (!ql) {
        const num = document.createElement("div");
        num.className = "chips special";
        const inp = document.createElement("input");
        inp.type = "number";
        inp.min = 0;
        inp.value = 3;
        inp.className = "num";
        inp.title = "число";
        const nchip = () => chip({ id: String(Math.max(0, Math.floor(+inp.value || 0))) }, "число", "число: пробоины фигурным числом", String(Math.max(0, Math.floor(+inp.value || 0))));
        let nc = nchip();
        inp.addEventListener("input", () => {
          const n2 = nchip();
          nc.replaceWith(n2);
          nc = n2;
        });
        num.append(inp, nc, chip({ id: "_" }, "пустое — что?", "содержательный вопрос: спрашиваемое место"));
        const car = document.createElement("input");
        car.type = "text";
        car.value = "Вена";
        car.className = "car";
        car.title = "надпись носителя";
        const lab2 = document.createElement("select");
        lab2.className = "car-l";
        for (const [v, t] of [["place", "место"], ["being", "лицо"], ["thing", "вещь"]]) {
          const o = document.createElement("option");
          o.value = v;
          o.textContent = t;
          lab2.append(o);
        }
        const cchip = () => chip({ id: `"${car.value.replace(/"/g, "")}"@${lab2.value}` }, "носитель", "имя собственное: надпись в белой рамке", `"${car.value.replace(/"/g, "") || "…"}"@${lab2.value}`);
        let cc = cchip();
        const upd = () => {
          const c2 = cchip();
          cc.replaceWith(c2);
          cc = c2;
        };
        car.addEventListener("input", upd);
        lab2.addEventListener("change", upd);
        num.append(car, lab2, cc);
        const sw = ROOTS.map((r) => chip({ id: "=" + r.id }, "", `образчик цвета: ${r.name}`, "=" + r.id));
        list.append(group("число, вопрос, имя, образчик", [num, ...sw]));
      }
    }
    search.addEventListener("input", () => render(search.value));
    render("");
    return { render };
  }

  // src/ui/inspector.js
  var CAT_NAME = { row: "строка", mod: "модальность", def: "определённость", num: "число", sep: "отделённость", sim: "сходство", person: "лицо", spec: "полнота", aspect: "вид", phase: "фаза", ext: "протяжённость", evid: "явление", tense: "время", neg: "отрицание", voice: "залог", ess: "сущность", foc: "фокус", meas: "мера", aff: "принадлежность", ctx: "контекст", val: "валентность" };
  var TAG_NAME = {
    m1: ["1 клетка", "ничтожно"],
    m2: ["2", "едва"],
    m3: ["3", "мало"],
    m4: ["4", "чуть меньше"],
    m5: ["5", "средне"],
    m6: ["6", "чуть больше"],
    m7: ["7", "много"],
    m8: ["8", "очень много"],
    m9: ["9", "предельно"],
    abs: ["светлое", "отвлечённое"],
    neu: ["среднее", "обычное"],
    con: ["тёмное", "вещественное"],
    re: ["сочное", "реалис"],
    pot: ["чуть тусклее", "потенциалис"],
    opt: ["вполсилы", "оптатив"],
    dub: ["блёклое", "дубитатив"],
    irr: ["почти серое", "ирреалис"],
    def: ["большое", "определённое"],
    ind: ["среднее", "неопределённое"],
    gen: ["малое", "обобщённое"],
    tr: ["крохотное", "след"],
    sg: ["цельное", "единственное"],
    du: ["две доли", "двойственное"],
    pc: ["несколько долей", "паукал"],
    pl: ["мозаика", "множественное"],
    apart: ["зазоры", "раздельные"],
    joint: ["касаются", "соединённые"],
    fused: ["зерно", "слитые"],
    same: ["одинаковые", "сходные"],
    diff: ["разные", "несходные"],
    fuzzy: ["неправильные", "расплывчатые"],
    p1: ["к середине", "1-е лицо"],
    p2: ["к читающему", "2-е лицо"],
    p3: ["ровно", "3-е лицо"],
    incl: ["середина и край", "мы с тобой"],
    excl: ["сгустки", "мы без тебя"],
    bsc: ["тело в силуэте", "полное"],
    cte: ["пятно", "суть"],
    csv: ["очертание", "облик"],
    pf: ["резкая", "перфектив"],
    ipf: ["туманная", "имперфектив"],
    hab: ["эхо колец", "хабитуалис"],
    prog: ["нарастает", "прогрессив"],
    punc: ["вспышка", "мгновенно"],
    iter: ["пунктир", "повторно"],
    intm: ["неровный пунктир", "с перерывами"],
    freq: ["частая точка", "то и дело"],
    fluc: ["волнистая", "колеблясь"],
    whole: ["целиком", "целиком"],
    part: ["срез с двух сторон", "часть"],
    onset: ["срез справа", "начало"],
    coda: ["срез слева", "конец"],
    waxing: ["проступает", "нарастание"],
    waning: ["тает", "убывание"],
    dir: ["матовое", "прямая"],
    rep: ["просвет", "со слов"],
    inf: ["перелив", "вывод"],
    prsm: ["вуаль", "предположение"],
    pst: ["холодная полоса", "прошедшее"],
    now: ["полоса прототипа", "настоящее"],
    fut: ["тёплая полоса", "будущее"],
    "pst+": ["широкая холодная", "давнее прошедшее"],
    "fut+": ["широкая тёплая", "далёкое будущее"],
    neg: ["чёрный ореол", "не"],
    pass: ["обращённый сбег", "пассив"],
    rcp: ["двусторонняя связка", "взаимность"],
    csl: ["без меток", "естественное"],
    aso: ["штрихи в одну сторону", "общая цель"],
    coa: ["точки через ячейку", "взаимодополнение"],
    var: ["штрихи вразнобой", "без общего"],
    exs: ["без знака", "вещь"],
    fnc: ["две верхние скобки", "функция"],
    sym: ["четыре скобки", "символ"],
    gst: ["пунктирное кольцо", "целое"],
    prl: ["две параллельные связки", "параллельно"],
    cpl: ["двуцветная пара", "вдополнение"],
    imi: ["пунктирное эхо", "подражая"],
    rsp: ["связка с шевроном", "в ответ"],
    nrm: ["как есть", "нормальное"],
    rpv: ["переворот / выемка", "представляемое"],
    foc: ["внахлёст", "в фокусе"]
  };
  var DEFAULT = { aff: "csl", ctx: "exs", ess: "nrm", row: null, mod: "re", def: "ind", num: "sg", sep: "apart", sim: "same", person: "p3", spec: "bsc", ext: "whole", evid: "dir" };
  var ROLE = [["ag", "запад · агенс"], ["pt", "восток · пациенс"], ["mod", "север · модификатор"], ["circ", "юг · обстоятельство"], ["rel", "юго-восток · определительное"], ["caus", "восток · каузатив"], ["pos", "запад · владелец (охват)"]];
  var DERIV2 = [["abstr", "отвлечь (белый ореол)"], ["concr", "воплотить (кайма)"], ["agent", "деятель"], ["instr", "орудие"], ["place", "место"], ["dim", "умалить"], ["aug", "усилить"], ["ant", "противоположное"], ["out", "встречная основа: от себя"], ["in", "встречная основа: к себе"], ["fml", "обозначение: формальная версия (=)"], ["cpt", "версия: достигнутая цель (◎)"]];
  var ILLOC2 = [["asr", "● утверждение"], ["ver", "○ вопрос"], ["dir", "✶ повеление"], ["dec", "▭ объявление"], ["adm", "◆ предостережение"]];
  var REG = [[null, "простая"], ["say", "прямая речь"], ["think", "мысль"], ["aside", "вставка"], ["eg", "пример"]];
  var el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  function renderInspector(host, ctx) {
    const { text, sel, act: act2 } = ctx;
    host.innerHTML = "";
    let tree;
    try {
      tree = parse(text);
    } catch (e2) {
      host.append(el("p", "empty", "Запись не разобрана — поправьте её в паспорте."));
      return;
    }
    if (sel && sel.seam != null) return seamPanel(host, tree, sel.seam, act2);
    const e = typeof sel === "string" ? find(tree, sel) : null;
    if (!e) {
      host.append(el("h2", null, "Инспектор"));
      host.append(el("p", "empty", "Выберите поле на листе. Слово из лотка — щелчок или перетаскивание: на поле — заменить, рядом — по сторонам: запад — агенс, восток — пациенс, север — модификатор, юг — обстоятельство."));
      const r = el("div", "row");
      r.append(el("span", null, "лист"));
      const o = el("div", "opts");
      const tune = el("button", tree.frame && tree.frame.tune ? "on" : "", "камертон");
      tune.title = "Настроенный лист: эталоны восьми корней по краю — модальность читается не только регистрово";
      tune.onclick = () => act2.frame({ tune: !(tree.frame && tree.frame.tune) });
      o.append(tune);
      r.append(o);
      host.append(r);
      return;
    }
    const n = e.node;
    const head = el("div", "insp-title");
    const self = { ...n, deps: [] };
    head.append(swatch(field(self), 44));
    const w = n.lex.kind === "word" ? lookup(n.lex.id) : n.lex.kind === "pron" ? lookup("man") : null;
    const tt = el("div");
    tt.append(el("b", null, w ? lemma(w).replace(/\./g, " ") : field(self)));
    tt.append(el("small", null, (e.core ? "ядро" : "зависимый") + (w ? " · " + w.f : "") + (n.lex.kind === "pron" ? " · местоимение " + n.lex.id : "")));
    head.append(tt);
    host.append(head);
    if (n.lex.kind === "word") {
      const r = el("div", "row");
      r.append(el("span", null, "правила"));
      const o = el("div", "opts");
      for (const [d2, t] of DERIV2) {
        const b = el("button", n.deriv.includes(d2) ? "on" : "", d2);
        b.title = t;
        b.onclick = () => act2.deriv(e.addr, d2);
        o.append(b);
      }
      r.append(o);
      host.append(r);
    }
    const cats = allowedCats(e);
    for (const c of cats) {
      const r = el("div", "row cat");
      r.append(el("span", null, CAT_NAME[c]));
      const o = el("div", "opts sw");
      const vals = c === "neg" ? [null, "neg"] : c === "foc" ? [null, "foc"] : c === "meas" || c === "voice" || c === "val" || c === "tense" || c === "aspect" || c === "phase" || c === "row" ? [null, ...TAGS[c]] : TAGS[c];
      const cur = n.gram[c] ?? null;
      for (const v of vals) {
        const on = cur === v || cur == null && v === DEFAULT[c];
        const b = el("button", "opt" + (on ? " on" : ""));
        const g = { ...n.gram };
        if (v == null) delete g[c];
        else g[c] = v;
        try {
          b.append(swatch(field({ ...n, gram: g, implied: {}, deps: [] }), 26));
        } catch (err) {
        }
        const nm = v == null ? c === "row" ? ["по слову", "словарная"] : ["—", "не выражено"] : TAG_NAME[v] || [v, v];
        const cap2 = el("small");
        cap2.innerHTML = `${nm[0]}<br><i>${nm[1]}</i>`;
        b.append(cap2);
        b.title = `${CAT_NAME[c]}: ${nm[0]} · ${nm[1]}`;
        b.onclick = () => act2.gram(e.addr, c, v === DEFAULT[c] && c !== "row" ? null : v);
        o.append(b);
      }
      r.append(o);
      host.append(r);
    }
    const d = depEntry(tree, e.addr);
    if (d) {
      host.append(el("h3", null, "Связка"));
      const ownerCore = !!find(tree, d.ownerAddr)?.core;
      const isClause = d.dep.item.type === "clause";
      const r1 = el("div", "row");
      r1.append(el("span", null, "роль"));
      const o1 = el("div", "opts");
      for (const [role, t] of ROLE) {
        if (role === "rel" && ownerCore) continue;
        if (role === "caus" && !isClause) continue;
        const b = el("button", d.dep.role === role ? "on" : "", t.split(" · ")[1]);
        b.title = t;
        b.onclick = () => act2.dep(e.addr, { role });
        o1.append(b);
      }
      r1.append(o1);
      host.append(r1);
      const r2 = el("div", "row");
      r2.append(el("span", null, "отношение"));
      const s2 = el("select");
      const o0 = el("option", null, "— без отношения");
      o0.value = "";
      s2.append(o0);
      for (const x of ALL.filter((y) => y.body.root === "orn")) {
        const o = el("option", null, lemma(x).replace(/\./g, " ") + " · " + x.id);
        o.value = x.id;
        if (d.dep.rel === x.id) o.selected = true;
        s2.append(o);
      }
      s2.onchange = () => act2.dep(e.addr, { rel: s2.value || null });
      r2.append(s2);
      host.append(r2);
      const r3 = el("div", "row");
      r3.append(el("span", null, "вид связки"));
      const o3 = el("div", "opts");
      if (isClause) {
        for (const [reg, t] of REG) {
          const b = el("button", (d.dep.register || null) === reg ? "on" : "", t);
          b.onclick = () => act2.dep(e.addr, { register: reg });
          o3.append(b);
        }
        const ub = el("button", "", "развернуть");
        ub.title = "Снять рамку вложения";
        ub.onclick = () => act2.unwrap(e.addr);
        o3.append(ub);
      } else {
        for (const [lk, t] of [["stretch", "растяжка"], ["bridge", "мостик (ассоциация)"]]) {
          const b = el("button", d.dep.link === lk ? "on" : "", t);
          b.onclick = () => act2.dep(e.addr, { link: lk });
          o3.append(b);
        }
        const wb = el("button", "", "во вложение");
        wb.title = "Сделать придаточным: рамка и спиральная связка";
        wb.onclick = () => act2.wrap(e.addr);
        o3.append(wb);
      }
      r3.append(o3);
      host.append(r3);
      const same = walkLine(tree, e).filter((x) => x.addr !== e.addr && !x.addr.startsWith(e.addr.replace(/@$/, "") + "/") && !e.addr.startsWith(x.addr.replace(/@$/, "") + "/") && ["word", "pron", "carrier", "number", "formula", "fuse"].includes(x.node.lex.kind));
      if (same.length && !isClause) {
        const r4 = el("div", "row");
        r4.append(el("span", null, "касание"));
        const s4 = el("select");
        const z = el("option", null, "— свой участник");
        z.value = "";
        s4.append(z);
        for (const x of same) {
          const o = el("option", null, "тот же, что " + nameOf(x.node) + " (" + x.addr + ")");
          o.value = x.addr;
          s4.append(o);
        }
        s4.onchange = () => {
          if (s4.value) act2.contact(e.addr, s4.value);
        };
        r4.append(s4);
        host.append(r4);
      }
    }
    if (e.core && e.clause) {
      host.append(el("h3", null, "Высказывание"));
      const ops = e.clause.ops;
      const curIl = ops[0] ? ops[0].illoc : "asr";
      const curGr = ops.length ? ops[ops.length - 1].grade : null;
      const curSan = (ops.find((o) => o.sanction) || {}).sanction || null;
      const r1 = el("div", "row");
      r1.append(el("span", null, "речевой акт"));
      const o1 = el("div", "opts");
      for (const [il, t] of ILLOC2) {
        const b = el("button", curIl === il ? "on" : "", t);
        b.onclick = () => act2.ops(e.addr, [{ illoc: il === "asr" ? null : il, grade: curGr, sanction: curSan }]);
        o1.append(b);
      }
      r1.append(o1);
      host.append(r1);
      const r2 = el("div", "row");
      r2.append(el("span", null, "достоверность"));
      const o2 = el("div", "opts grades");
      const none = el("button", curGr == null ? "on" : "", "—");
      none.onclick = () => act2.ops(e.addr, [{ illoc: curIl === "asr" ? null : curIl, grade: null, sanction: curSan }]);
      o2.append(none);
      for (const gcode of GRADES) {
        const a = ACHRO.find((x) => x.code === gcode);
        const b = el("button", curGr === gcode ? "on" : "");
        const dot2 = el("i", "gdot");
        dot2.style.background = oklchToHex([a.L, 0, 0]);
        b.append(dot2, document.createTextNode(gcode));
        b.title = `${a.name}: ${a.sense}`;
        b.onclick = () => act2.ops(e.addr, [{ illoc: curIl === "asr" ? null : curIl, grade: gcode, sanction: curSan }]);
        o2.append(b);
      }
      r2.append(o2);
      host.append(r2);
      const rs = el("div", "row");
      rs.append(el("span", null, "санкция"));
      const ss = el("select");
      for (const [k, t] of [["", "— утверждение"], ["epi", "общепринятое"], ["alg", "мнение"], ["ipu", "презумпция"], ["rfu", "опровержение (по общепринятому)"], ["reb", "опровержение (по факту)"], ["thr", "проверяемая гипотеза"], ["exv", "умозрение"], ["axm", "аксиома"]]) {
        const o = el("option", null, t);
        o.value = k;
        if ((curSan || "") === k) o.selected = true;
        ss.append(o);
      }
      ss.onchange = () => act2.ops(e.addr, [{ illoc: curIl === "asr" ? null : curIl, grade: curGr, sanction: ss.value || null }]);
      rs.append(ss);
      host.append(rs);
      if (!e.embedded) {
        const ln = tree.lines[e.line];
        const r3 = el("div", "row");
        r3.append(el("span", null, "возглас"));
        const s3 = el("select");
        const z = el("option", null, "— нет");
        z.value = "";
        s3.append(z);
        for (const x of ALL.filter((y) => y.body.root === "mag")) {
          const o = el("option", null, lemma(x).replace(/\./g, " "));
          o.value = x.id;
          if (ln.expr === x.id) o.selected = true;
          s3.append(o);
        }
        s3.onchange = () => act2.expr(e.line, s3.value || null);
        r3.append(s3);
        host.append(r3);
      }
    }
    const btns = el("div", "btnrow");
    const mk2 = (t, f, title) => {
      const b = el("button", null, t);
      b.onclick = f;
      if (title) b.title = title;
      btns.append(b);
    };
    mk2("✕ удалить", () => act2.remove(e.addr), "Удалить поле со всеми его зависимыми (Delete)");
    if (e.core && !e.embedded) {
      mk2("| сочинить", () => act2.coordinate(e.line), "Второе ядро в той же строке, через вертикальный шов");
      mk2("＋ строка", () => act2.newline(), "Новое высказывание ниже, через шов");
    }
    host.append(btns);
    host.append(el("p", "hint", "Поменять слово: щёлкните другое в лотке. Перенос поля через границу сектора меняет его роль."));
  }
  var nameOf = (n) => n.lex.kind === "word" ? lemma(lookup(n.lex.id)).replace(/\./g, " ") : n.lex.kind === "pron" ? n.lex.id : n.lex.text || n.lex.f || n.lex.kind;
  var walkLine = (tree, e) => walk(tree).filter((x) => x.line === e.line);
  function seamPanel(host, tree, i, act2) {
    host.append(el("h2", null, "Шов между строками"));
    host.append(el("p", "empty", "Союз садится на шов: отношение между высказываниями."));
    const r = el("div", "row");
    r.append(el("span", null, "союз"));
    const s = el("select");
    const z = el("option", null, "— простая последовательность");
    z.value = "";
    s.append(z);
    for (const x of ALL.filter((y) => y.body.root === "orn")) {
      const o = el("option", null, lemma(x).replace(/\./g, " ") + " · " + x.id);
      o.value = x.id;
      if (tree.seams[i] === x.id) o.selected = true;
      s.append(o);
    }
    s.onchange = () => act2.seam(i, s.value || null);
    r.append(s);
    host.append(r);
  }

  // src/ui/passport.js
  var LEVEL = { unrendered: ["не рисуется", "lv-0"], unreadable: ["не читается", "lv-1"], disputed: ["спорно", "lv-2"], marked: ["маркировано", "lv-3"] };
  function createPassport(host, hooks) {
    host.innerHTML = `
  <div class="pp-card">
    <h2>Паспорт листа</h2>
    <label class="pp-label" for="record">Запись</label>
    <textarea id="record" spellcheck="false" rows="4"></textarea>
    <div id="perr" class="perr" hidden></div>
    <div class="pp-actions">
      <button id="undoBtn" title="Отменить (Ctrl+Z)">↶</button><button id="redoBtn" title="Повторить (Ctrl+Y)">↷</button>
      <button id="linkBtn" title="Скопировать ссылку на лист">⎘ ссылка</button>
      <button id="pngBtn" title="Сохранить лист картинкой (без движения)">⤓ PNG</button>
      <button id="svgBtn" title="Схема листа: поля, связки, роли, слова">⤓ SVG схемы</button>
      <button id="webmBtn" title="Четыре секунды движения: прогрессив, вспышка, колебание, «или»">⤓ WebM</button>
    </div>
    <h3>Опись</h3><p id="describe" class="pp-text"></p>
    <h3>Глосс</h3><p id="gloss" class="pp-text mono"></p>
    <h3>Подстрочник</h3><p id="inter" class="pp-text tr"></p>
    <h3>Замечания</h3><ul id="notes" class="notes"></ul>
    <h3>Чтение по шагам</h3><ol id="steps" class="steps"></ol>
  </div>`;
    const $2 = (id) => host.querySelector("#" + id);
    const rec = $2("record");
    let timer2 = null;
    rec.addEventListener("input", () => {
      clearTimeout(timer2);
      timer2 = setTimeout(() => hooks.typed(rec.value), 350);
    });
    rec.addEventListener("keydown", (ev) => {
      if ((ev.ctrlKey || ev.metaKey) && ev.key === "Enter") {
        clearTimeout(timer2);
        hooks.typed(rec.value);
      }
    });
    $2("undoBtn").onclick = hooks.undo;
    $2("redoBtn").onclick = hooks.redo;
    $2("linkBtn").onclick = async () => {
      try {
        await navigator.clipboard.writeText(location.href);
        $2("linkBtn").textContent = "✓ скопировано";
      } catch (e) {
        prompt("Ссылка на лист:", location.href);
      }
      setTimeout(() => {
        $2("linkBtn").textContent = "⎘ ссылка";
      }, 1400);
    };
    $2("pngBtn").onclick = hooks.png;
    $2("svgBtn").onclick = hooks.svg;
    $2("webmBtn").onclick = async () => {
      $2("webmBtn").textContent = "● запись…";
      await hooks.webm();
      $2("webmBtn").textContent = "⤓ WebM";
    };
    return {
      show(P2, text, opt = {}) {
        if (!opt.keepRecord && document.activeElement !== rec) rec.value = text;
        rec.style.height = "auto";
        rec.style.height = Math.min(320, rec.scrollHeight + 4) + "px";
        const err = $2("perr");
        if (P2.errors && P2.errors.length) {
          err.hidden = false;
          err.textContent = P2.errors.join("; ");
          return;
        }
        err.hidden = true;
        $2("describe").textContent = P2.description;
        $2("gloss").textContent = P2.gloss;
        $2("inter").textContent = P2.interlinear;
        const ul = $2("notes");
        ul.innerHTML = "";
        const all = [...P2.problems.map((t) => ({ level: "unrendered", text: t })), ...P2.notes];
        try {
          for (const t of checkLayout(P2.realized, hooks.layout())) all.push({ level: "disputed", text: "раскладка: " + t });
        } catch (e) {
        }
        if (!all.length) {
          const li = document.createElement("li");
          li.className = "ok";
          li.textContent = "Всё читается.";
          ul.append(li);
        }
        for (const n of all) {
          const li = document.createElement("li");
          const [name2, cls] = LEVEL[n.level] || [n.level, ""];
          li.className = cls;
          const b = document.createElement("b");
          b.textContent = name2 + ": ";
          li.append(b, document.createTextNode(n.text));
          if (n.field) {
            li.classList.add("link");
            li.onclick = () => hooks.focusField(n.field);
          }
          ul.append(li);
        }
        const ol = $2("steps");
        ol.innerHTML = "";
        for (const [k, v] of P2.steps) {
          const li = document.createElement("li");
          const b = document.createElement("b");
          b.textContent = k + ": ";
          li.append(b, document.createTextNode(v));
          ol.append(li);
        }
      },
      error(msg) {
        const err = $2("perr");
        err.hidden = false;
        err.textContent = msg;
      }
    };
  }

  // src/data/texts.js
  var SAMPLES = [
    {
      "id": "ex1",
      "title": "Птица летит",
      "text": "fly.ipf.now { ag: bird }",
      "translation": "Какая-то птица летит."
    },
    {
      "id": "ex2",
      "title": "Человек видит дерево",
      "text": "see.now { ag: man.def ; pt: tree.def }",
      "translation": "Этот человек видит это дерево. Вид не выражен: просто «видит»."
    },
    {
      "id": "ex3",
      "title": "Большая красная птица быстро летит",
      "text": "fly.ipf.now { ag: bird.def { mod: big ; mod: =red } ; mod: quick }",
      "translation": "Большая красная птица быстро летит."
    },
    {
      "id": "ex4",
      "title": "Вчера я думал о тебе",
      "text": "think.ipf.pst { ag: i ; pt: you ; circ: yesterday }",
      "translation": "Вчера я думал о тебе. В 1.0 здесь стоял хабитуалис: он пришёл из «концентрических кругов» слова ДУМАТЬ. В 2.0 круг"
    },
    {
      "id": "ex5",
      "title": "Рыба плавает в воде",
      "text": "swim.hab.now { ag: fish ; circ[in]: water.def }",
      "translation": "Рыба (обычно) плавает в воде. Оранжевое «в» сидит на связке ядра с водой."
    },
    {
      "id": "ex6",
      "title": "Я бегу, потому что я боюсь",
      "text": "run.ipf.now { ag: i }\n⟨cause⟩\nfear.ipf.now { ag: i }",
      "translation": "Я бегу, потому что боюсь. «Потому что»"
    },
    {
      "id": "ex7",
      "title": "Если будет дождь, я останусь дома",
      "text": "be.pf.pot.fut { ag: rain }\n⟨if⟩\nstay.pf.pot.fut { ag: i ; circ: home.def }",
      "translation": "Если будет дождь, я останусь дома. Обе строки в потенциалисе. Верхняя"
    },
    {
      "id": "ex8",
      "title": "Человек, который видел птицу, говорит",
      "text": "speak.ipf.now { ag: man.def { rel: @(see.pf.pst { pt: bird }) } }",
      "translation": "Человек, который видел (какую-то) птицу, говорит. Агенс вложения не назван"
    },
    {
      "id": "ex9",
      "title": "Куда летит птица?",
      "text": "? fly.ipf.now { ag: bird ; circ[to]: _ }",
      "translation": "Куда летит птица? Пустое поле"
    },
    {
      "id": "ex10",
      "title": "Я не вижу звёзд",
      "text": "see.now.neg { ag: i ; pt: star.pl }",
      "translation": "Я не вижу звёзд. Чёрный ореол на ядре отрицает сказуемое, а не высказывание."
    },
    {
      "id": "ex11",
      "title": "Ты идёшь или бежишь?",
      "text": "? (go ~ run).pot.now { ag: you }",
      "translation": "Ты идёшь или бежишь? Два ядра на пульсирующей связке; серое кольцо вопроса над обоими."
    },
    {
      "id": "ex12",
      "title": "Дерево было срублено (кем-то)",
      "text": "cut.pf.pst.pass { pt: tree.def ; ag: man.tr }",
      "translation": "Дерево было срублено (кем-то). Сбег связок обращён от ядра; агенс"
    },
    {
      "id": "ex13",
      "title": "Я заставил птицу лететь",
      "text": "force.pf.pst { ag: i ; caus: @(fly.ipf { ag: bird }) }",
      "translation": "Я заставил (какую-то) птицу лететь."
    },
    {
      "id": "ex14a",
      "title": "Суть и облик: «Я уловил, о чём песня» — «Я уловил мотив",
      "text": "hear.pf.pst { ag: i ; pt: song.def.cte }",
      "translation": "Я уловил, о чём эта песня."
    },
    {
      "id": "ex14b",
      "title": "Суть и облик: «Я уловил, о чём песня» — «Я уловил мотив",
      "text": "hear.pf.pst { ag: i ; pt: song.def.csv }",
      "translation": "Я уловил мотив этой песни."
    },
    {
      "id": "ex15",
      "title": "Конфигурация: «Я увидел лес» (деревья разных пород)",
      "text": "see.pf.pst { ag: i ; pt: tree.pl.apart.diff.def }",
      "translation": "Я увидел лес. С `same` вышло бы «рощу», с `joint.fuzzy`"
    },
    {
      "id": "ex16",
      "title": "Протяжённость: «Птицы запели, песня затихала",
      "text": "sing.ipf.onset.pst { ag: bird.pl.def }\n/\nbe.ipf.pst { ag: song.def.waning }",
      "translation": "Птицы запели. Песня затихала."
    },
    {
      "id": "ex17a",
      "title": "Речевой акт и достоверность",
      "text": "?W2 go.fut { ag: you }",
      "translation": "Ты, наверное, пойдёшь?"
    },
    {
      "id": "ex17b",
      "title": "Речевой акт и достоверность",
      "text": "!B1 fear { ag: you }",
      "translation": "Не бойся!"
    },
    {
      "id": "ex17c",
      "title": "Речевой акт и достоверность",
      "text": "!! be.now { ag: fire.def ; circ: home.def }",
      "translation": "Осторожно: дома огонь!"
    },
    {
      "id": "ex18",
      "title": "Выражение чувства",
      "text": "fly.ipf.now { ag: bird } ‹joy›",
      "translation": "Ах, птица летит! Сравни: `fly.ipf.now { ag: bird ; mod: joy }`"
    },
    {
      "id": "ex19",
      "title": "Взаимность: «Друзья любят друг друга",
      "text": "love.ipf.now.rcp { ag: friend.pl.def }",
      "translation": ""
    },
    {
      "id": "ex20",
      "title": "Носитель: «Витгенштейн жил в Вене",
      "text": 'live.ipf.pst { ag: "Витгенштейн"@being ; circ[in]: "Вена"@place }',
      "translation": ""
    },
    {
      "id": "ex21",
      "title": "Отношение на шве сращения: «Человек построил дом из камня",
      "text": "build.pf.pst { ag: man.def ; pt: house&[from]stone.def }",
      "translation": ""
    },
    {
      "id": "ex22",
      "title": "Прямая речь: «Человек сказал: „Птица летит“",
      "text": "speak.pf.pst { ag: man.def ; pt: @say(fly.ipf.now { ag: bird }) }",
      "translation": "Человек сказал: «Птица летит». С простой рамкой `@(…)` было бы: человек сказал, что птица летит."
    },
    {
      "id": "ex23",
      "title": "Мысль: «Я подумал: вот-вот пойдёт дождь",
      "text": "think.pf.pst { ag: i ; pt: @think(be.fut { ag: rain ; circ: imminent }) }",
      "translation": "Я подумал: «Вот-вот пойдёт дождь»."
    },
    {
      "id": "ex24a",
      "title": "Фаза: «Звезда мерцала» — «Сверкнула молния",
      "text": "fire.ipf.fluc.pst { ag: star.def }",
      "translation": "Звезда мерцала."
    },
    {
      "id": "ex24b",
      "title": "Фаза: «Звезда мерцала» — «Сверкнула молния",
      "text": "be.pf.punc.pst { ag: lightning }",
      "translation": "Сверкнула молния."
    },
    {
      "id": "ex25a",
      "title": "Сравнение и видовые наречия: «Птица больше рыбы» — «Дерево снова выросло больше прежнего",
      "text": "big.now { ag: bird ; circ[more]: fish }",
      "translation": "Птица больше рыбы."
    },
    {
      "id": "ex25b",
      "title": "Сравнение и видовые наречия: «Птица больше рыбы» — «Дерево снова выросло больше прежнего",
      "text": "grow.pf.pst { ag: tree.def ; circ: again ; mod: big { circ[more]: before } }",
      "translation": "Дерево снова выросло, больше прежнего."
    },
    {
      "id": "ex26a",
      "title": "Вставка и пример: «Птица — я видел — летит»; «Животные, например лисы, бегают",
      "text": "fly.ipf.now { ag: bird ; mod: @aside(see.pf.pst { ag: i }) }",
      "translation": "Птица"
    },
    {
      "id": "ex26b",
      "title": "Вставка и пример: «Птица — я видел — летит»; «Животные, например лисы, бегают",
      "text": "run.hab.now { ag: animal.pl.gen { rel: @eg(fox.pl) } }",
      "translation": "я видел"
    },
    {
      "id": "ex27a",
      "title": "Числа: «Три птицы летят» — «Звёзд было 2026",
      "text": "fly.ipf.now { ag: bird.pc { mod: 3 } }",
      "translation": "Три птицы летят."
    },
    {
      "id": "ex27b",
      "title": "Числа: «Три птицы летят» — «Звёзд было 2026",
      "text": "be.pst { ag: star.pl { mod: 2026 } }",
      "translation": "Звёзд было две тысячи двадцать шесть."
    },
    {
      "id": "ex28a",
      "title": "Отношения: «Я дал другу книгу» — «Мы пели вместе с друзьями после заката",
      "text": "give.pf.pst { ag: i ; pt: book ; circ[recip]: friend }",
      "translation": "Я дал другу книгу."
    },
    {
      "id": "ex28b",
      "title": "Отношения: «Я дал другу книгу» — «Мы пели вместе с друзьями после заката",
      "text": "sing.ipf.pst { ag: we ; circ[together]: friend.pl ; circ[after]: sunset }",
      "translation": "Мы пели вместе с друзьями после заката."
    },
    {
      "id": "ex29",
      "title": "Представляемое: «Мы построим дом",
      "text": "build.fut { ag: we ; pt: house.rpv }",
      "translation": "Мы построим дом (которого пока нет)."
    },
    {
      "id": "ex30",
      "title": "Фокус: «Это лису я видел",
      "text": "see.pf.pst { ag: i ; pt: fox.def.foc }",
      "translation": "Это лису я видел."
    },
    {
      "id": "ex31a",
      "title": "Касание: «Человек, который видел птицу, говорит» — «Я бегу и боюсь",
      "text": "speak.ipf.now { ag: man.def$a { rel: @(see.pf.pst { ag: $a ; pt: bird }) } }",
      "translation": "Человек, который видел птицу, говорит."
    },
    {
      "id": "ex31b",
      "title": "Касание: «Человек, который видел птицу, говорит» — «Я бегу и боюсь",
      "text": "run.ipf.now { ag: i$a } | fear.ipf.now { ag: $a }",
      "translation": "Я бегу и боюсь."
    },
    {
      "id": "ex32",
      "title": "Восхождение души",
      "text": "rise.prog.now { ag: life.def ; circ[from]: death ; circ[to]: law { mod: always } ; mod: slow }",
      "translation": "Жизнь медленно восходит от смерти к вечному закону. (У Камены: «Живая душа, умеряясь, восходит от смерти к вечному закону».)"
    },
    {
      "id": "ex33",
      "title": "Помню",
      "text": "be.neg.now { ag: you$t } | think.ipf.iter.now { ag: i ; pt: memory ; circ[about]: $t }",
      "translation": "Тебя нет"
    },
    {
      "id": "ex34",
      "title": "Вечное возвращение",
      "text": "grow.hab { circ[from]: memory }\n/\nbe.hab { ag: law ; circ[from]: grow+abstr }\n/\nbe.hab { ag: begin+abstr ; circ[from]: law }\n/\nbe.hab { ag: memory ; circ[from]: begin+abstr ; mod: again }",
      "translation": "Из памяти"
    },
    {
      "id": "forest-morning",
      "title": "Утро в лесу",
      "text": "⟦tune⟧\nrise.pf.pst { ag: sun.def ; mod: slow ; circ[over]: forest.def { mod: old } }\n/\nbegin.pf.pst { ag: bird.pl.def ; pt: @(sing.ipf { pt: song.pl { mod: own ; mod: morning } }) }\n/\nrun.pf.pst { ag: fox.def { mod: small } ; circ[from]: burrow.def }\n| stop.pf.pst { ag: fox.tr }\n/\nhear.pf.pst { ag: fox.tr ; pt: rustle }\n/\nfear.pf.pst { ag: fox.tr }\n⟨but⟩\nsee.pf.pst { ag: fox.tr ; circ: then ; pt: @(leaf.now { ag: thing.tr ; mod: quality ; rel: @(fall.ipf) }) }\n/\nsigh.pf.pst { ag: fox.tr ; mod: relief }\n| run.ipf.pst { ag: fox.tr ; circ: then ; circ[purpose]: @(search.ipf { pt: food }) }",
      "translation": "Солнце медленно встало над старым лесом. Птицы начали петь свои утренние песни. Маленькая лиса выбежала из норы и остановилась. Она услышала шорох. Лиса испугалась, но затем увидела, что это просто падающий лист. Она облегчённо вздохнула и побежала дальше искать еду."
    }
  ];

  // src/core/lexicography.js
  var EYES = ["protan", "deutan", "tritan"];
  var EYE_NAME = { protan: "протаноп", deutan: "дейтераноп", tritan: "тританоп" };
  var clone3 = (o) => JSON.parse(JSON.stringify(o));
  var say2 = (w) => lemma(w).replace(/\./g, " ");
  function checkWord(w) {
    const problems = [];
    if (w.layers.length > 3) problems.push(`слоёв ${w.layers.length}: больше трёх поле не читается`);
    for (const l of w.layers) if (l.kind === "acc" && l.root === w.body.root && w.body.root !== "vio") problems.push("вкладка своего корня неотличима от тела (кроме фиолетового)");
    const roots = w.layers.filter((l) => l.kind === "acc" || l.kind === "spk").map((l) => l.root + ":" + l.kind);
    if (new Set(roots).size < roots.length) problems.push("два одинаковых слоя");
    for (const l of w.layers) if (l.kind === "bnd" && l.from.root !== l.to.root) problems.push("полосы — только внутри одного корня");
    if (w.body.root === "yel" && w.layers.some((l) => l.kind === "spk" && l.tone === "blk")) problems.push("противоположное качество — кандидат в шкалу: одно слово и мера 1–9 (§3.17), а не чёрные вкрапления");
    const k = key(w);
    const merges2 = ALL.filter((x) => key(x) === k && x.id !== w.id);
    const near = [];
    for (const x of ALL) {
      if (x.id === w.id || x.fused && x.fused.length || x.body.root !== w.body.root) continue;
      const sameLayers = layerSig(x) === layerSig(w);
      if (x.sil !== w.sil && sameLayers) near.push({ w: x, by: "силуэт", d: null });
      else if (x.sil === w.sil && !sameLayers) {
        const diff = oneLayerDiff(w, x);
        if (diff) near.push({ w: x, by: diff.how || (diff.pair ? "цвет слоя" : "слой"), d: diff.d, eyes: diff.eyes, pair: diff.pair });
      }
    }
    near.sort((a, b) => (a.d ?? 1) - (b.d ?? 1));
    return { problems, merges: merges2, near };
  }
  var layerSig = (w) => w.layers.map((l) => l.kind + ":" + (l.root || l.tone || l.type || l.from && l.from.root)).sort().join(",");
  function oneLayerDiff(a, b) {
    const A = a.layers.map((l) => l.kind + ":" + (l.root || l.tone || l.type)), B = b.layers.map((l) => l.kind + ":" + (l.root || l.tone || l.type));
    const onlyA = A.filter((x) => !B.includes(x)), onlyB = B.filter((x) => !A.includes(x));
    if (onlyA.length > 1 || onlyB.length > 1 || !onlyA.length && !onlyB.length) return null;
    if (onlyA.length === 1 && onlyB.length === 1) {
      const [ka, ra] = onlyA[0].split(":"), [kb, rb] = onlyB[0].split(":");
      if (ka !== kb) return { d: null, how: "вид слоя (вкладка ↔ вкрапления)" };
      if (!ROOTS.some((r) => r.id === ra) || !ROOTS.some((r) => r.id === rb)) return { d: null };
      const la = layerLab(ra), lb = layerLab(rb);
      return { d: deltaE(la, lb), eyes: Object.fromEntries(EYES.map((e) => [e, deltaE(simulateOklab(la, e), simulateOklab(lb, e))])), pair: [ra, rb] };
    }
    return { d: null };
  }
  function wordFromFormula(f, row = "neu") {
    try {
      const w = parseFormula(f);
      w.row = row;
      w.id = "·новое";
      w.ru = "новое слово";
      w.f = f;
      return { w };
    } catch (e) {
      return { error: e.message };
    }
  }
  var RULE_NAME = { ABSTR: "отвлечение", CONCR: "воплощение", AGENT: "деятель", INSTR: "орудие", PLACE: "место", DIM: "умаление", AUG: "усиление", ANT: "противоположное" };
  function applyRule(w, rule) {
    const out = RULES[rule](clone3(w));
    const same = ALL.find((x) => key(x) === key(out));
    return { w: out, formula: canon(out), same };
  }
  function experiments() {
    const out = [];
    const merges2 = specMerges();
    const pairOf = (g, spec) => {
      let a = g[0], b = g[1];
      for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) if (g[i].body.step === g[j].body.step) {
        a = g[i];
        b = g[j];
        i = g.length;
        break;
      }
      const row = a.row || "neu";
      return [`${a.id}.${row}.${spec}`, `${b.id}.${row}.${spec}`, a, b];
    };
    const sameStep = (g) => g.some((x, i) => g.some((y, j) => j > i && x.body.step === y.body.step));
    for (const g of merges2.cte.filter(sameStep).slice(0, 3)) {
      const [a, b, wa, wb] = pairOf(g, "cte");
      out.push({ group: "Суть безразлична к форме", a, b, measure: 0, note: `«${say2(wa)}» и «${say2(wb)}» различаются только силуэтом, а у сути силуэта нет` });
    }
    for (const g of merges2.csv.filter(sameStep).slice(0, 3)) {
      const [a, b, wa, wb] = pairOf(g, "csv");
      out.push({ group: "Облик безразличен к содержанию", a, b, measure: 0, note: `«${say2(wa)}» и «${say2(wb)}» различаются только слоями, а у облика слоёв нет` });
    }
    const roots = ROOTS.map((r) => r.id);
    for (let i = 0; i < 8; i++) {
      const a = roots[i], b = roots[(i + 1) % 8];
      for (const row of ["abs", "neu", "con"]) {
        const d = deltaE(bodyLab(a, 1, row, "irr"), bodyLab(b, 1, row, "irr"));
        if (d < THRESHOLDS.neutralized && out.filter((x) => x.group === "Ирреалис стирает категорию").length < 4) out.push({ group: "Ирреалис стирает категорию", a: `#(${a}.cir).${row}.irr`, b: `#(${b}.cir).${row}.irr`, measure: d, note: `${ROOTS[i].cat} и ${ROOTS[(i + 1) % 8].cat}: в ирреалисе хрома почти исчезает, тон не держится` });
      }
    }
    for (const id of ["blu", "red"]) out.push({ group: "Ступень тела не различает", a: `#(${id}.cir)`, b: `#(${id}^3.cir)`, measure: stemInBody(id, "neu", "re"), note: "ступени тела стоят у порога: различение доверено силуэту и слоям" });
    {
      const MODS2 = ["re", "pot", "opt", "dub", "irr"];
      const st = modalitySteps("red", "neu");
      const k = st.indexOf(Math.min(...st));
      out.push({ group: "Модальность — только при сравнении", a: `fly.${MODS2[k]} { ag: bird }`, b: `fly.${MODS2[k + 1]} { ag: bird }`, measure: st[k], register: true, note: "соседние ступени модальности различимы рядом, но не по памяти: потому камертон" });
    }
    for (const e of EYES) for (const p of cvdBodies(e).slice(0, 2)) out.push({ group: `Глаз дихромата: ${EYE_NAME[e]}`, a: `#(${p.a}.cir)`, b: `#(${p.b}.cir)`, eye: e, measure: p.d, note: `${ROOTS.find((r) => r.id === p.a).cat} и ${ROOTS.find((r) => r.id === p.b).cat} для ${EYE_NAME[e]}а почти совпадают` });
    return out.map((x) => ({ ...x, verdict: x.register && verdict(x.measure) === "distinct" ? "disputed" : verdict(x.measure) }));
  }
  function readabilityMap() {
    return ROOTS.map((r) => ({
      root: r.id,
      cat: r.cat,
      rows: ["abs", "neu", "con"].map((row) => ({ row, cat: ["re", "pot", "opt", "dub", "irr"].map((m) => verdict(categoryDistance(r.id, row, m))), mod: modalitySteps(r.id, row).map(verdict) }))
    }));
  }

  // src/core/eyes.js
  var lab = (lch) => oklchToOklab(toGamutOklch(lch));
  var name = (f) => f.word ? lemma(f.word).replace(/\./g, " ") : f.numeral ? String(f.numeral.value) : "?";
  var CAT2 = { red: "процесс", orn: "отношение", yel: "качество", grn: "место", cyn: "коммуникация", blu: "сущность", vio: "время", mag: "аффект" };
  function eyeReport(R, eye) {
    const items = [];
    const fs = R.fields.filter((f) => f.body && f.word);
    for (let i = 0; i < fs.length; i++) for (let j = i + 1; j < fs.length; j++) {
      const a = fs[i], b = fs[j];
      if (a.category === b.category) continue;
      const d0 = deltaE(lab(a.body), lab(b.body));
      const d1 = deltaE(simulateOklab(lab(a.body), eye), simulateOklab(lab(b.body), eye));
      if (d0 >= THRESHOLDS.sure && d1 < THRESHOLDS.sure) items.push({ kind: "bodies", a: a.id, b: b.id, d0, d1, text: `«${name(a)}» (${CAT2[a.category]}) и «${name(b)}» (${CAT2[b.category]}): тела почти одного цвета` });
    }
    for (const f of fs) {
      const B = simulateOklab(lab(f.body), eye);
      for (const l of f.layers) {
        if (!l.lch) continue;
        const d0 = deltaE(lab(f.body), lab(l.lch));
        const d1 = deltaE(B, simulateOklab(lab(l.lch), eye));
        if (d0 >= THRESHOLDS.sure && d1 < THRESHOLDS.sure) items.push({ kind: "layer", a: f.id, d0, d1, text: `«${name(f)}»: ${l.kind === "spk" ? "вкрапления" : "вкладка"} (${CAT2[l.root]}) почти не видны на теле` });
      }
      if (f.tense) {
        const d1 = deltaE(B, simulateOklab(lab(f.tense.lch), eye));
        if (d1 < THRESHOLDS.sure) items.push({ kind: "tense", a: f.id, d0: deltaE(lab(f.body), lab(f.tense.lch)), d1, text: `«${name(f)}»: полоса времени теряется на теле` });
      }
    }
    return items;
  }
  function tenseUnder(eye, tenseLch) {
    const L = Object.fromEntries(Object.entries(tenseLch).map(([k, v]) => [k, simulateOklab(lab(v), eye)]));
    return { pst_now: deltaE(L.pst, L.now), now_fut: deltaE(L.now, L.fut), pst_fut: deltaE(L.pst, L.fut) };
  }

  // src/core/tetra.js
  var PEAKS = { S: 420, M: 530, Mp: 545, L: 559 };
  var PRIMARIES = { B: [452, 10], G: [545, 20], R: [612, 12] };
  var RATIOS = { tri: { L: 10, M: 5, S: 1 }, tetra: { L: 6, Mp: 4, M: 5, S: 1 } };
  var WEBER_L = 0.02;
  var LAMBDA = [];
  for (let l = 380; l <= 720; l += 2) LAMBDA.push(l);
  function govardovskii(lmax, l) {
    const x = lmax / l;
    const a = 0.8795 + 0.0459 * Math.exp(-((lmax - 300) ** 2) / 11940);
    const alpha = 1 / (Math.exp(69.7 * (a - x)) + Math.exp(28 * (0.922 - x)) + Math.exp(-14.9 * (1.104 - x)) + 0.674);
    const lmb = 189 + 0.315 * lmax, bb = -40.5 + 0.195 * lmax;
    return alpha + 0.26 * Math.exp(-(((l - lmb) / bb) ** 2));
  }
  var gauss = (mu, s) => (l) => Math.exp(-0.5 * ((l - mu) / s) ** 2);
  var PRIM = ["R", "G", "B"].map((k) => gauss(...PRIMARIES[k]));
  function coneMatrix(names) {
    return names.map((n) => PRIM.map((p) => LAMBDA.reduce((s, l) => s + p(l) * govardovskii(PEAKS[n], l), 0)));
  }
  var SETS = { tri: ["L", "M", "S"], tetra: ["L", "Mp", "M", "S"] };
  var MAT = Object.fromEntries(Object.entries(SETS).map(([k, n]) => [k, coneMatrix(n)]));
  var WHITE = Object.fromEntries(Object.entries(MAT).map(([k, m]) => [k, m.map((r) => r[0] + r[1] + r[2])]));
  var BLACK = 2e-3;
  function catches(lch, eye) {
    const rgb = oklabToLinRgb(oklchToOklab(toGamutOklch(lch))).map((v) => Math.min(1, Math.max(0, v)) + BLACK);
    return MAT[eye].map((r, i) => (r[0] * rgb[0] + r[1] * rgb[1] + r[2] * rgb[2]) / WHITE[eye][i]);
  }
  function omegas(eye) {
    const R = RATIOS[eye], names = SETS[eye];
    const tot = Object.values(R).reduce((a, b) => a + b, 0);
    const nu = WEBER_L * Math.sqrt(RATIOS.tri.L / 16);
    return names.map((n) => nu / Math.sqrt(R[n] / tot));
  }
  function helmert(n) {
    const P2 = [];
    for (let k = 1; k < n; k++) {
      const row = Array(n).fill(0);
      for (let j = 0; j < k; j++) row[j] = 1;
      row[k] = -k;
      const s = Math.hypot(...row);
      P2.push(row.map((v) => v / s));
    }
    return P2;
  }
  function inv(A) {
    const n = A.length, M = A.map((r, i) => [...r, ...Array.from({ length: n }, (_, j) => +(i === j))]);
    for (let c = 0; c < n; c++) {
      let p = c;
      for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      [M[c], M[p]] = [M[p], M[c]];
      const d = M[c][c];
      for (let j = 0; j < 2 * n; j++) M[c][j] /= d;
      for (let r = 0; r < n; r++) if (r !== c) {
        const f = M[r][c];
        for (let j = 0; j < 2 * n; j++) M[r][j] -= f * M[c][j];
      }
    }
    return M.map((r) => r.slice(n));
  }
  var FORM = Object.fromEntries(Object.keys(SETS).map((eye) => {
    const w = omegas(eye), n = w.length, P2 = helmert(n);
    const S = P2.map((a) => P2.map((b) => a.reduce((s, v, j) => s + v * b[j] * w[j] * w[j], 0)));
    return [eye, { P: P2, Si: inv(S) }];
  }));
  function deltaS(lch1, lch2, eye) {
    const q1 = catches(lch1, eye), q2 = catches(lch2, eye);
    const df = q1.map((v, i) => Math.log(v) - Math.log(q2[i]));
    const { P: P2, Si } = FORM[eye];
    const x = P2.map((r) => r.reduce((s, v, j) => s + v * df[j], 0));
    return Math.sqrt(x.reduce((s, xi, i) => s + xi * Si[i].reduce((t, v, j) => t + v * x[j], 0), 0));
  }
  var NAME = { red: "красный", orn: "оранжевый", yel: "жёлтый", grn: "зелёный", cyn: "бирюзовый", blu: "синий", vio: "фиолетовый", mag: "пурпурный" };
  var ROW_NAME = { abs: "отвлечённая", neu: "средняя", con: "вещественная" };
  function tetraTable() {
    const rows = [];
    for (const row of Object.keys(ROWS)) {
      const pairs = [];
      for (let i = 0; i < ROOT_IDS.length; i++) for (let j = i + 1; j < ROOT_IDS.length; j++) {
        const a = bodyLch(ROOT_IDS[i], 1, row, "re"), b = bodyLch(ROOT_IDS[j], 1, row, "re");
        pairs.push({ row, a: ROOT_IDS[i], b: ROOT_IDS[j], tri: deltaS(a, b, "tri"), tetra: deltaS(a, b, "tetra") });
      }
      pairs.sort((x, y) => x.tri - y.tri);
      rows.push(...pairs.slice(0, 3));
    }
    return rows.map((p) => ({ ...p, text: `${ROW_NAME[p.row]} строка: ${NAME[p.a]} — ${NAME[p.b]}`, gain: p.tetra / p.tri }));
  }
  function tetraReport(R) {
    const fs = R.fields.filter((f) => f.body && f.word);
    const seen = /* @__PURE__ */ new Set(), out = [];
    for (let i = 0; i < fs.length; i++) for (let j = i + 1; j < fs.length; j++) {
      const a = fs[i], b = fs[j];
      if (a.category === b.category) continue;
      const key2 = [a.category, b.category].sort().join("|") + a.row + b.row;
      if (seen.has(key2)) continue;
      seen.add(key2);
      out.push({ a, b, tri: deltaS(a.body, b.body, "tri"), tetra: deltaS(a.body, b.body, "tetra") });
    }
    return out.sort((x, y) => x.tri - y.tri);
  }
  function dsCatches(q1, q2, eye) {
    const df = q1.map((v, i) => Math.log(v) - Math.log(q2[i]));
    const { P: P2, Si } = FORM[eye];
    const x = P2.map((r) => r.reduce((s, v, j) => s + v * df[j], 0));
    return Math.sqrt(x.reduce((s, xi, i) => s + xi * Si[i].reduce((t, v, j) => t + v * x[j], 0), 0));
  }
  var monoCatch = (eye, l) => SETS[eye].map((n, i) => govardovskii(PEAKS[n], l) / WHITE[eye][i]);
  function screenMetamer(l) {
    const Mi = inv(MAT.tri);
    const mono = monoCatch("tri", l), monoT = monoCatch("tetra", l);
    const scale = 1 / Math.max(...mono);
    for (let w = 0; w <= 4; w += 0.01) {
      const target = mono.map((v, i) => v * scale * WHITE.tri[i] + w * WHITE.tri[i]);
      const rgb = Mi.map((r) => r.reduce((s, v, j) => s + v * target[j], 0));
      if (rgb.every((v) => v >= -1e-9)) {
        const realT = monoT.map((v, i) => v * scale * WHITE.tetra[i] + w * WHITE.tetra[i]);
        const scrT = MAT.tetra.map((r) => r[0] * rgb[0] + r[1] * rgb[1] + r[2] * rgb[2]);
        const realTri = target, scrTri = MAT.tri.map((r) => r[0] * rgb[0] + r[1] * rgb[1] + r[2] * rgb[2]);
        return { l, white: w, tri: dsCatches(realTri, scrTri, "tri"), tetra: dsCatches(realT, scrT, "tetra") };
      }
    }
    return null;
  }

  // src/ui/modes.js
  var el2 = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  var say3 = (w) => lemma(w).replace(/\./g, " ");
  var ROW_NAME2 = { abs: "отвлечённая (светлая)", neu: "средняя", con: "вещественная (тёмная)" };
  var RULES2 = Object.keys(RULE_NAME);
  var fmt = (d) => d == null ? "—" : d.toFixed(3).replace(".", ",");
  function sheetCanvas(text, W, H, opt = {}) {
    const c = el2("canvas", "thumb");
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const P2 = processText(text);
    const L = P2.errors.length ? null : layout(P2.realized);
    if (L && opt.autoH) H = Math.min(opt.maxH || 900, Math.max(160, Math.round((W - 24) * (L.bbox.y1 - L.bbox.y0) / (L.bbox.x1 - L.bbox.x0)) + 24));
    c.width = W * dpr;
    c.height = H * dpr;
    c.style.width = W + "px";
    c.style.height = H + "px";
    if (!L) return c;
    const v = fit(L, W, H, opt.margin || 12);
    v.k = Math.min(v.k, opt.maxK || 1);
    const bw = L.bbox.x1 - L.bbox.x0, bh = L.bbox.y1 - L.bbox.y0;
    v.ox = W / 2 - v.k * (L.bbox.x0 + bw / 2);
    v.oy = H / 2 - v.k * (L.bbox.y0 + bh / 2);
    drawSheet(c.getContext("2d"), P2.realized, L, { still: true, view: v, dpr, eye: opt.eye, cache: spriteCache(), theme: opt.theme || document.body.dataset.theme || (document.body.classList.contains("theme-engraving") ? "engraving" : "night") });
    const byNode = new Map(walk(P2.tree).map((e) => [e.node, e.addr]));
    c.hitAt = (ev) => {
      const rc = c.getBoundingClientRect();
      const x = (ev.clientX - rc.left - v.ox) / v.k, y = (ev.clientY - rc.top - v.oy) / v.k;
      let best = null;
      for (const f of P2.realized.fields) {
        const q = L.fields[f.id];
        const d = Math.hypot(x - q.x, y - q.y);
        if (d <= q.r && (!best || d < best.d)) best = { d, f };
      }
      return best ? byNode.get(best.f.node) : null;
    };
    c.fieldScreen = (addr) => {
      const f = P2.realized.fields.find((x) => byNode.get(x.node) === addr);
      if (!f) return null;
      const q = L.fields[f.id];
      const rc = c.getBoundingClientRect();
      return { x: rc.left + q.x * v.k + v.ox, y: rc.top + q.y * v.k + v.oy };
    };
    return c;
  }
  function renderDict(host, ctx) {
    host.innerHTML = "";
    const wrap3 = el2("div", "dict");
    const grid = el2("div", "dict-grid");
    const side = el2("div", "dict-side");
    wrap3.append(grid, side);
    host.append(wrap3);
    const only = ctx.only ? new Set(ctx.only) : null;
    grid.append(el2("h2", null, only ? "Слова этого листа" : "Словарь: сектор тона × светлота"));
    grid.append(el2("p", "hint", "Столбец — корень (категория), строка — светлота тела (абстрактность). В клетке слова различаются силуэтом и слоями; щелчок — статья и соседи. Пустые клетки — свободные места языка."));
    if (only) {
      const b = el2("button", "mini", "весь словарь");
      b.onclick = () => renderDict(host, { ...ctx, only: null });
      grid.append(b);
    }
    const t = el2("table", "sector");
    const hr = el2("tr");
    hr.append(el2("th"));
    for (const r of ROOTS) {
      const th = el2("th");
      th.append(swatch(`#(${r.id}.cir)`, 18), el2("span", null, " " + r.cat));
      hr.append(th);
    }
    t.append(hr);
    for (const row of Object.keys(ROWS)) {
      const tr = el2("tr");
      tr.append(el2("th", "rowh", ROW_NAME2[row]));
      for (const r of ROOTS) {
        const td = el2("td");
        const ws = ALL.filter((w) => w.body.root === r.id && (w.row || "neu") === row && !(w.fused && w.fused.length) && (!only || only.has(w.id)));
        for (const w of ws) {
          const b = el2("button", "wbtn");
          b.title = `${w.id} · ${w.f}`;
          b.append(swatch(w.id, 26), el2("span", null, say3(w)));
          b.onclick = () => article(side, w, ctx);
          td.append(b);
        }
        if (!ws.length) td.classList.add("void");
        tr.append(td);
      }
      t.append(tr);
    }
    grid.append(t);
    lexicographer(side, ctx);
  }
  function article(side, w, ctx) {
    side.innerHTML = "";
    const card = el2("div", "pp-card");
    const h = el2("div", "insp-title");
    h.append(swatch(w.id, 72));
    const tt = el2("div");
    tt.append(el2("b", null, say3(w)), el2("small", null, w.id + " · " + w.f));
    h.append(tt);
    card.append(h);
    if (w.why) card.append(el2("p", "pp-text", w.why));
    card.append(el2("p", "pp-text mono", "состав: " + canon(w)));
    const r = checkWord(w);
    neighbours2(card, r);
    const bb = el2("div", "btnrow");
    const b1 = el2("button", null, "на холст");
    b1.onclick = () => ctx.toCanvas(w.id);
    bb.append(b1);
    const b2 = el2("button", null, "в словообразование");
    b2.onclick = () => ctx.toDeriv(w.id);
    bb.append(b2);
    const b3 = el2("button", null, "в лексикограф");
    b3.onclick = () => lexicographer(side, ctx, canon(w), w.row);
    bb.append(b3);
    card.append(bb);
    side.append(card);
  }
  function neighbours2(card, r) {
    if (r.problems.length) {
      card.append(el2("h3", null, "Нарушения состава"));
      const ul = el2("ul", "notes");
      for (const p of r.problems) {
        const li = el2("li", "lv-0");
        li.append(el2("b", null, "не годится: "), document.createTextNode(p));
        ul.append(li);
      }
      card.append(ul);
    }
    card.append(el2("h3", null, "Сливается с"));
    card.append(el2("p", "pp-text", r.merges.length ? r.merges.map((x) => `«${say3(x)}» (${x.id})`).join(", ") + " — то же поле: ступень тела не различает" : "ни с чем — такого поля в словаре нет"));
    card.append(el2("h3", null, "Соседи — отличие в одном канале"));
    if (!r.near.length) {
      card.append(el2("p", "pp-text", "соседей нет"));
      return;
    }
    const t = el2("table", "near");
    const hd = el2("tr");
    for (const x of ["", "слово", "чем отличается", "ΔE", "прот.", "дейт.", "трит."]) hd.append(el2("th", null, x));
    t.append(hd);
    for (const n of r.near.slice(0, 12)) {
      const tr = el2("tr");
      const td0 = el2("td");
      td0.append(swatch(n.w.id, 22));
      tr.append(td0);
      tr.append(el2("td", null, say3(n.w)), el2("td", null, n.by + (n.pair ? ` (${n.pair.join(" ↔ ")})` : "")), el2("td", mk(n.d), fmt(n.d)));
      for (const e of EYES) tr.append(el2("td", mk(n.eyes && n.eyes[e]), fmt(n.eyes && n.eyes[e])));
      t.append(tr);
    }
    card.append(t);
  }
  var mk = (d) => d == null ? "" : d < 0.02 ? "v-n" : d < 0.04 ? "v-d" : "v-ok";
  function lexicographer(side, ctx, f0 = "blu.cir +acc:yel", row0 = "neu") {
    side.innerHTML = "";
    const card = el2("div", "pp-card");
    card.append(el2("h2", null, "Лексикограф"));
    card.append(el2("p", "hint", "Соберите новое слово: основа, силуэт, до трёх слоёв. Проверка покажет нарушения состава и с кем слово сливается — у себя и в глазах дихроматов."));
    const st = { root: "blu", step: 1, sil: "cir", row: row0, layers: [] };
    const m = /^([a-z]{3})(?:\^(\d))?\.([a-z]{3})(.*)$/.exec(f0);
    if (m) {
      st.root = m[1];
      st.step = +(m[2] || 1);
      st.sil = m[3];
      for (const p of m[4].trim().split(/\s+/).filter(Boolean)) {
        const q = /^\+([a-z]+):([a-z]{3})(?:\^(\d))?$/.exec(p);
        if (q) st.layers.push({ kind: q[1], root: q[2], step: +(q[3] || 1) });
      }
    }
    const formula = () => `${st.root}${st.step > 1 ? "^" + st.step : ""}.${st.sil}` + st.layers.map((l) => ` +${l.kind}:${l.root}${l.step > 1 ? "^" + l.step : ""}`).join("");
    const out = el2("div");
    const ctl = el2("div");
    card.append(ctl, out);
    side.append(card);
    const seg = (label, opts, cur, set) => {
      const r = el2("div", "row");
      r.append(el2("span", null, label));
      const o = el2("div", "opts");
      for (const [v, t, sw] of opts) {
        const b = el2("button", v === cur ? "on" : "");
        if (sw) b.append(swatch(sw, 18));
        b.append(document.createTextNode(t));
        b.onclick = () => {
          set(v);
          draw2();
        };
        o.append(b);
      }
      r.append(o);
      return r;
    };
    function draw2() {
      ctl.innerHTML = "";
      ctl.append(seg("корень", ROOTS.map((r2) => [r2.id, r2.cat, `#(${r2.id}.cir)`]), st.root, (v) => {
        st.root = v;
      }));
      const range = el2("div", "row");
      range.append(el2("span", null, "ступень"));
      const rin = el2("input");
      rin.type = "range";
      rin.min = 1;
      rin.max = 3;
      rin.step = 1;
      rin.value = st.step;
      rin.oninput = () => {
        st.step = +rin.value;
        draw2();
      };
      range.append(rin);
      ctl.append(range);
      ctl.append(seg("силуэт", Object.entries(SILHOUETTES).map(([k, v]) => [k, v.name, `#(${st.root}.${k})`]), st.sil, (v) => {
        st.sil = v;
      }));
      ctl.append(seg("строка", Object.keys(ROWS).map((k) => [k, ROW_NAME2[k].split(" ")[0]]), st.row, (v) => {
        st.row = v;
      }));
      st.layers.forEach((l, i) => {
        const r2 = el2("div", "row");
        r2.append(el2("span", null, "слой " + (i + 1)));
        const o = el2("div", "opts");
        for (const k of ["acc", "spk"]) {
          const b2 = el2("button", l.kind === k ? "on" : "", k === "acc" ? "вкладка" : "вкрапления");
          b2.onclick = () => {
            l.kind = k;
            draw2();
          };
          o.append(b2);
        }
        for (const rr2 of ROOTS) {
          const b2 = el2("button", l.root === rr2.id ? "on" : "");
          b2.append(swatch(`#(${rr2.id}.cir)`, 14));
          b2.title = rr2.cat;
          b2.onclick = () => {
            l.root = rr2.id;
            draw2();
          };
          o.append(b2);
        }
        const x = el2("button", null, "✕");
        x.onclick = () => {
          st.layers.splice(i, 1);
          draw2();
        };
        o.append(x);
        r2.append(o);
        ctl.append(r2);
      });
      if (st.layers.length < 4) {
        const b2 = el2("button", "mini", "+ слой");
        b2.onclick = () => {
          st.layers.push({ kind: "acc", root: st.root === "yel" ? "red" : "yel", step: 1 });
          draw2();
        };
        ctl.append(b2);
      }
      out.innerHTML = "";
      const f = formula();
      const r = wordFromFormula(f, st.row);
      const prev = el2("div", "lexprev");
      prev.append(swatch(`#(${f}).${st.row}`, 110));
      for (const e of EYES) {
        const d = el2("div", "eyeprev");
        d.append(swatch(`#(${f}).${st.row}`, 48, { eye: e }), el2("small", null, EYE_NAME[e]));
        prev.append(d);
      }
      out.append(prev, el2("p", "pp-text mono", f));
      if (r.error) {
        out.append(el2("p", "perr", r.error));
        return;
      }
      neighbours2(out, checkWord(r.w));
      const b = el2("button", "mini", "на холст");
      b.onclick = () => ctx.toCanvas(`#(${f}).${st.row}`);
      out.append(b);
    }
    draw2();
  }
  function renderDeriv(host, ctx) {
    host.innerHTML = "";
    const box = el2("div", "doc-page");
    box.append(el2("h2", null, "Словообразование"));
    box.append(el2("p", "hint", "Правило — функция над формулой, а не таблица готовых слов: возьмите слово и посмотрите, как меняется поле под каждым правилом и совпадает ли результат с готовым словом словаря."));
    const sel = el2("select");
    for (const r of ROOTS) {
      const g = el2("optgroup");
      g.label = r.cat;
      for (const w of ALL.filter((x) => x.body.root === r.id && !x.derived)) {
        const o = el2("option", null, say3(w) + " · " + w.id);
        o.value = w.id;
        g.append(o);
      }
      sel.append(g);
    }
    sel.value = ctx.word && lookup(ctx.word) ? ctx.word : "friend";
    const out = el2("div");
    box.append(el2("label", "pick", "слово "), sel, out);
    host.append(box);
    function draw2() {
      out.innerHTML = "";
      const w = lookup(sel.value);
      const head = el2("div", "insp-title");
      head.append(swatch(w.id, 72));
      const tt = el2("div");
      tt.append(el2("b", null, say3(w)), el2("small", null, canon(w)));
      head.append(tt);
      out.append(head);
      const t = el2("table", "deriv");
      const hd = el2("tr");
      for (const x of ["правило", "поле", "формула", "в словаре"]) hd.append(el2("th", null, x));
      t.append(hd);
      for (const rule of RULES2) {
        const r = applyRule(w, rule);
        const tr = el2("tr");
        tr.append(el2("td", null, `${RULE_NAME[rule]} (${rule})`));
        const td = el2("td");
        td.append(swatch(`${w.id}+${rule.toLowerCase()}`, 46));
        tr.append(td);
        tr.append(el2("td", "mono", r.formula));
        const td2 = el2("td");
        if (r.same) {
          const b = el2("button", "mini", `= «${say3(r.same)}»`);
          b.onclick = () => {
            sel.value = r.same.id;
            draw2();
          };
          td2.append(b);
        } else td2.append(el2("span", "hint", "нового слова в словаре нет"));
        const go = el2("button", "mini", "на холст");
        go.onclick = () => ctx.toCanvas(`${w.id}+${rule.toLowerCase()}`);
        td2.append(go);
        tr.append(td2);
        t.append(tr);
      }
      out.append(t);
      out.append(el2("h3", null, "Сращение: два поля с общим контуром"));
      const s2 = el2("select");
      for (const x of ALL.filter((y) => !y.derived)) {
        const o = el2("option", null, say3(x));
        o.value = x.id;
        s2.append(o);
      }
      s2.value = "stone";
      const s3 = el2("select");
      const o0 = el2("option", null, "— без отношения на шве");
      o0.value = "";
      s3.append(o0);
      for (const x of ALL.filter((y) => y.body.root === "orn")) {
        const o = el2("option", null, say3(x));
        o.value = x.id;
        s3.append(o);
      }
      const res = el2("div", "fuse");
      const upd = () => {
        res.innerHTML = "";
        const txt = `${w.id}&${s3.value ? `[${s3.value}]` : ""}${s2.value}`;
        res.append(swatch(txt, 90, { zoom: 1.1 }), el2("span", "mono", txt));
        const b = el2("button", "mini", "на холст");
        b.onclick = () => ctx.toCanvas(txt);
        res.append(b);
      };
      s2.onchange = upd;
      s3.onchange = upd;
      out.append(el2("span", null, `«${say3(w)}» & `), s2, s3, res);
      upd();
    }
    sel.onchange = draw2;
    draw2();
  }
  function renderSamples(host, ctx) {
    host.innerHTML = "";
    const box = el2("div", "doc-page");
    box.append(el2("h2", null, "Образцы спецификации"));
    const fm = SAMPLES.find((s) => s.id === "forest-morning");
    if (fm) {
      box.append(el2("h3", null, "Связный текст «Утро в лесу» и его дуга"));
      box.append(el2("p", "hint", "Дуга — по строкам: средняя «теплота» тел (тёплые тона — процесс, отношение, аффект; холодные — сущность, коммуникация) и средняя насыщенность. Словами её описывает §9.6."));
      box.append(arc2(fm.text));
    }
    const grid = el2("div", "samples");
    for (const s of SAMPLES) {
      const card = el2("div", "scard");
      card.append(el2("b", null, s.title || s.id));
      card.append(sheetCanvas(s.text, 300, 170, { maxK: 0.75 }));
      card.append(el2("p", "mono small", s.text.length > 160 ? s.text.slice(0, 160) + "…" : s.text));
      const P2 = processText(s.text);
      card.append(el2("p", "tr small", P2.interlinear && P2.interlinear.length > 200 ? P2.interlinear.slice(0, 200) + "…" : P2.interlinear));
      const bb = el2("div", "btnrow");
      for (const [t, f] of [["на холст", () => ctx.toCanvas(s.text, true)], ["глазами", () => ctx.toEyes(s.text)], ["слова", () => ctx.toDict(P2.realized.fields.filter((x) => x.word).map((x) => x.word.id))]]) {
        const b = el2("button", null, t);
        b.onclick = f;
        bb.append(b);
      }
      card.append(bb);
      grid.append(card);
    }
    box.append(grid);
    host.append(box);
  }
  function arcData(text) {
    const P2 = processText(text);
    const rows = /* @__PURE__ */ new Map();
    for (const f of P2.realized.fields) {
      if (!f.body) continue;
      if (!rows.has(f.line)) rows.set(f.line, []);
      rows.get(f.line).push(f.body);
    }
    return [...rows.entries()].sort((a, b) => a[0] - b[0]).map(([line2, bs]) => ({
      line: line2,
      warmth: bs.reduce((s, [, , h]) => s + Math.cos((h - 40) * Math.PI / 180), 0) / bs.length,
      chroma: bs.reduce((s, [, C]) => s + C, 0) / bs.length
    }));
  }
  function arc2(text) {
    const d = arcData(text);
    const W = 520, H = 170, c = el2("canvas", "arc");
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = W * dpr;
    c.height = H * dpr;
    c.style.width = W + "px";
    c.style.height = H + "px";
    const g = c.getContext("2d");
    g.scale(dpr, dpr);
    const x = (i) => 40 + i * (W - 70) / Math.max(1, d.length - 1);
    const yW = (v) => H - 28 - (v + 1) / 2 * (H - 50);
    const yC = (v) => H - 28 - v / 0.2 * (H - 50);
    g.strokeStyle = "#3a3f50";
    g.lineWidth = 1;
    for (let i = 0; i < d.length; i++) {
      g.beginPath();
      g.moveTo(x(i), 12);
      g.lineTo(x(i), H - 28);
      g.stroke();
    }
    g.fillStyle = "#9a98aa";
    g.font = "11px sans-serif";
    g.textAlign = "center";
    d.forEach((p, i) => g.fillText("строка " + (i + 1), x(i), H - 10));
    const line2 = (key2, y, col, label) => {
      g.strokeStyle = col;
      g.lineWidth = 2.5;
      g.beginPath();
      d.forEach((p, i) => i ? g.lineTo(x(i), y(p[key2])) : g.moveTo(x(i), y(p[key2])));
      g.stroke();
      d.forEach((p, i) => {
        g.fillStyle = col;
        g.beginPath();
        g.arc(x(i), y(p[key2]), 3.5, 0, Math.PI * 2);
        g.fill();
      });
      g.textAlign = "left";
      g.fillText(label, x(0) + 6, y(d[0][key2]) - 8);
    };
    line2("warmth", yW, "#e5703f", "теплота");
    line2("chroma", yC, "#6fa6e8", "насыщенность");
    return c;
  }
  function renderNeutral(host, ctx) {
    host.innerHTML = "";
    const box = el2("div", "doc-page");
    box.append(el2("h2", null, "Нейтрализации: сказать неразличимое"));
    box.append(el2("p", "hint", "Каждый опыт — две записи, разные по смыслу, на экране совпадающие или почти совпадающие. ΔE — расстояние в OKLab; меньше 0,02 — неразличимо («—»), до 0,04 — спорно («±»)."));
    let group = null, list = null;
    for (const x of experiments()) {
      if (x.group !== group) {
        group = x.group;
        box.append(el2("h3", null, group));
        list = el2("div", "pairs");
        box.append(list);
      }
      const p = el2("div", "pair");
      const a = el2("div", "pcell");
      a.append(swatch(x.a, 70, { eye: x.eye, zoom: 1 }), el2("span", "mono small", x.a));
      const b = el2("div", "pcell");
      b.append(swatch(x.b, 70, { eye: x.eye, zoom: 1 }), el2("span", "mono small", x.b));
      const m = el2("div", "pmeas");
      m.append(el2("b", "v-" + (x.verdict === "neutralized" ? "n" : x.verdict === "disputed" ? "d" : "ok"), `${MARK[x.verdict]} ΔE ${fmt(x.measure)}`), el2("p", "small", x.note));
      const go = el2("button", "mini", "на холст");
      go.onclick = () => ctx.toCanvas(`${x.a}
/
${x.b}`, true);
      m.append(go);
      p.append(a, b, m);
      list.append(p);
    }
    box.append(el2("h3", null, "Карта «тон × светлота»: где категория ещё различима"));
    box.append(el2("p", "hint", "В клетке — пять ступеней модальности слева направо (реалис → ирреалис): различима ли категория от соседних корней."));
    const t = el2("table", "rmap");
    const hd = el2("tr");
    hd.append(el2("th"));
    for (const row of Object.keys(ROWS)) hd.append(el2("th", null, ROW_NAME2[row]));
    t.append(hd);
    for (const r of readabilityMap()) {
      const tr = el2("tr");
      const th = el2("th");
      th.append(swatch(`#(${r.root}.cir)`, 16), document.createTextNode(" " + r.cat));
      tr.append(th);
      for (const row of r.rows) {
        const td = el2("td");
        for (const v of row.cat) td.append(el2("span", "cell v-" + (v === "neutralized" ? "n" : v === "disputed" ? "d" : "ok"), MARK[v]));
        tr.append(td);
      }
      t.append(tr);
    }
    box.append(t);
    host.append(box);
  }
  function tetraCard(R) {
    const tc = el2("div", "eyecard tetra");
    tc.append(el2("b", null, "тетрахромат: четвёртая колбочка"));
    tc.append(el2("p", "small", `Модель шума рецепторов (Vorobyev–Osorio, 1998): колбочки — номограмма Говардовского, S ${PEAKS.S}, M ${PEAKS.M}, M′ ${PEAKS.Mp}, L ${PEAKS.L} нм; доли L:M:S = 10:5:1 у трихромата и L:M′:M:S = 6:4:5:1 у тетрахромата. ΔS — в порогах: 1 — едва различимо.`));
    const f2 = (x) => x.toFixed(2).replace(".", ",");
    const tbl = (head, rows) => {
      const t = el2("table", "tetra-t");
      const h = el2("tr");
      for (const c of head) h.append(el2("th", null, c));
      t.append(h);
      for (const r of rows) {
        const tr = el2("tr");
        for (const c of r) tr.append(el2("td", null, c));
        t.append(tr);
      }
      return t;
    };
    const sheet = tetraReport(R).slice(0, 3);
    if (sheet.length) {
      tc.append(el2("p", "small", "На этом листе — самые близкие пары тел разных категорий:"));
      tc.append(tbl(["пара", "три", "четыре"], sheet.map((p) => [`«${lemma(p.a.word)}» — «${lemma(p.b.word)}»`, f2(p.tri), f2(p.tetra)])));
    }
    tc.append(el2("p", "small", "Ближайшие корни по строкам:"));
    tc.append(tbl(["пара", "три", "четыре"], tetraTable().filter((_, i) => i % 3 === 0).map((p) => [p.text, f2(p.tri), f2(p.tetra)])));
    tc.append(el2("p", "small", "На экране тетрахромат различает язык не лучше трихромата: у экрана три первичных, и четвёртое измерение схлопывается, а доля L, отданная M′, добавляет шума. Зато живой свет и его экранная копия для него не одно и то же:"));
    tc.append(tbl(["свет, нм", "три", "четыре"], [470, 530, 560, 580, 600].map((l) => {
      const m = screenMetamer(l);
      return [String(l), f2(m.tri), f2(m.tetra)];
    })));
    tc.append(el2("p", "small", "Сильнее всего — в жёлто-оранжевой части, у тел качества и отношения. Хромалангва, написанная красками, может нести для тетрахромата оттенок, которого нет на экране; язык этот запас не использует (§A.6, п. 10)."));
    return tc;
  }
  function renderEyes(host, ctx) {
    host.innerHTML = "";
    const box = el2("div", "doc-page");
    box.append(el2("h2", null, "Глаза: тот же лист глазами дихроматов"));
    box.append(el2("p", "hint", "Протаноп и дейтераноп — матрицы Machado–Oliveira–Fernandes (2009), тританоп — Brettel–Viénot–Mollon (1997); полная выраженность. Под каждым листом — что этот глаз прочтёт иначе. Последним — гравюра, бесцветное письмо: её читают все глаза одинаково."));
    const P2 = processText(ctx.text);
    if (P2.errors.length) {
      box.append(el2("p", "perr", P2.errors.join("; ")));
      host.append(box);
      return;
    }
    const g = el2("div", "eyes");
    for (const eye of [null, ...EYES]) {
      const c = el2("div", "eyecard");
      c.append(el2("b", null, eye ? EYE_NAME[eye] : "обычное зрение"));
      c.append(sheetCanvas(ctx.text, 460, 300, { eye, maxK: 1, autoH: true, maxH: 820 }));
      if (eye) {
        const items = eyeReport(P2.realized, eye);
        const ul = el2("ul", "notes");
        if (!items.length) ul.append(el2("li", "ok", "Читает этот лист так же."));
        for (const it of items) {
          const li = el2("li", it.d1 < 0.02 ? "lv-1" : "lv-2");
          li.append(el2("b", null, (it.d1 < 0.02 ? "не читает" : "спорно") + ` (ΔE ${fmt(it.d1)}): `), document.createTextNode(it.text));
          ul.append(li);
        }
        const tu = tenseUnder(eye, { pst: layerLch("vio", 2), now: layerLch("vio", 1), fut: layerLch("vio", 3) });
        ul.append(el2("li", "lv-3", `время: прошедшее ↔ настоящее ${fmt(tu.pst_now)}, настоящее ↔ будущее ${fmt(tu.now_fut)}`));
        c.append(ul);
      }
      g.append(c);
    }
    const ec = el2("div", "eyecard");
    ec.append(el2("b", null, "гравюра — бесцветное письмо"));
    ec.append(sheetCanvas(ctx.text, 460, 300, { maxK: 1, autoH: true, maxH: 820, theme: "engraving" }));
    ec.append(el2("p", "small", "Тон — штриховка, светлота строки — шаг штриха, модальность — его непрерывность, ступень — наклон (§1.9)."));
    g.append(ec);
    g.append(tetraCard(P2.realized));
    box.append(g);
    host.append(box);
  }

  // src/core/riddles.js
  function rng2(seed) {
    let s = seed >>> 0 || 1;
    return () => {
      s = s * 1664525 + 1013904223 >>> 0;
      return s / 2 ** 32;
    };
  }
  var pick = (r, a) => a[Math.floor(r() * a.length)];
  var shuffle = (r, a) => {
    const b = a.slice();
    for (let i = b.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [b[i], b[j]] = [b[j], b[i]];
    }
    return b;
  };
  var read = (text) => interlinear(parse(text), lookup);
  var readable = (text) => {
    const p = processText(text);
    return !p.errors.length && !p.problems.length;
  };
  var RIDDLE_SAMPLES = SAMPLES.filter((s) => !s.text.includes("\n") && processText(s.text).realized.fields.length <= 7);
  var CHANNELS = ["aspect", "tense", "mod", "def", "num", "row", "person", "phase", "evid"];
  function mutate(text, r) {
    for (let tries = 0; tries < 60; tries++) {
      const t = parse(text);
      const es = walk(t).filter((e2) => ["word", "pron"].includes(e2.node.lex.kind));
      if (!es.length) return null;
      const e = pick(r, es);
      const kind = r();
      if (kind < 0.62) {
        const cats = allowedCats(e).filter((c2) => CHANNELS.includes(c2));
        if (!cats.length) continue;
        const c = pick(r, cats);
        const cur = e.node.gram[c] || null;
        const vals = TAGS[c].filter((v) => v !== cur && !(c === "mod" && v === "re" && !cur) && !(c === "def" && v === "ind" && !cur) && !(c === "num" && v === "sg" && !cur) && !(c === "person" && v === "p3" && !cur) && !(c === "evid" && v === "dir" && !cur));
        if (!vals.length) continue;
        if (e.node.lex.kind === "pron") {
          e.node.lex = { kind: "word", id: e.node.lex.lex };
          delete e.node.implied;
        }
        e.node.gram[c] = pick(r, vals);
        if (c === "num") {
          delete e.node.gram.sep;
          delete e.node.gram.sim;
        }
      } else if (kind < 0.9) {
        if (e.node.lex.kind !== "word") continue;
        const root = bodyRoot(e.node);
        const same = ALL.filter((w) => w.body.root === root && !w.derived && w.id !== e.node.lex.id);
        if (!same.length) continue;
        e.node.lex = { kind: "word", id: pick(r, same).id };
      } else {
        if (!e.dep || !["ag", "pt", "mod", "circ"].includes(e.dep.role)) continue;
        e.dep.role = pick(r, ["ag", "pt", "mod", "circ"].filter((x) => x !== e.dep.role));
      }
      const out = serialize(t);
      if (out !== text && readable(out) && read(out) !== read(text)) return { text: out, addr: e.addr };
    }
    return null;
  }
  function whatSaid(seed) {
    const r = rng2(seed);
    const s = pick(r, RIDDLE_SAMPLES);
    const right = read(s.text);
    const opts = /* @__PURE__ */ new Set([right]);
    for (let k = 0; k < 40 && opts.size < 4; k++) {
      const m = mutate(s.text, r);
      if (m) opts.add(read(m.text));
    }
    const options = shuffle(r, [...opts]);
    return { kind: "what", text: s.text, title: s.title, options, answer: options.indexOf(right) };
  }
  function draw(seed) {
    const r = rng2(seed);
    const s = pick(r, RIDDLE_SAMPLES);
    return { kind: "draw", target: read(s.text), title: s.title, example: s.text };
  }
  var solvesDraw = (riddle, text) => {
    try {
      return read(text) === riddle.target;
    } catch (e) {
      return false;
    }
  };
  function slip(seed) {
    const r = rng2(seed);
    for (let k = 0; k < 30; k++) {
      const s = pick(r, RIDDLE_SAMPLES);
      const m = mutate(s.text, r);
      if (!m) continue;
      const a = find(parse(s.text), m.addr), b = find(parse(m.text), m.addr);
      if (!a || !b || a.dep && b.dep && a.dep.role !== b.dep.role) continue;
      return { kind: "slip", said: read(s.text), right: s.text, text: m.text, addr: m.addr, title: s.title };
    }
    return null;
  }
  function distinguish(seed) {
    const r = rng2(seed);
    const kinds = [
      () => {
        const w = pick(r, ["fly", "run", "see", "sing"]);
        const [a, b] = pick(r, [["pot", "opt"], ["re", "pot"], ["opt", "dub"]]);
        return { a: `${w}.${a}`, b: `${w}.${b}`, ask: `Где ${b === "opt" ? "оптатив" : b === "pot" ? "потенциалис" : "дубитатив"}?`, answer: 1, note: "модальность — доля предела хромы: читается в сравнении" };
      },
      () => {
        const [a, b] = pick(r, [["pst", "now"], ["now", "fut"], ["pst", "fut"]]);
        const nm = { pst: "прошедшее", now: "настоящее", fut: "будущее" };
        return { a: `go.${a}`, b: `go.${b}`, ask: `Где ${nm[b]}?`, answer: 1, note: "время — тон фиолетовой полосы: к синему — прошедшее, к пурпурному — будущее" };
      },
      () => {
        const w = pick(r, ["thing", "quality", "place", "message"]);
        const [a, b] = pick(r, [["abs", "neu"], ["neu", "con"]]);
        return { a: `${w}.${a}`, b: `${w}.${b}`, ask: b === "con" ? "Где вещественное?" : "Где обычное (не отвлечённое)?", answer: 1, note: "абстрактность — светлота тела" };
      }
    ];
    const x = pick(r, kinds)();
    if (r() < 0.5) return { kind: "dist", a: x.b, b: x.a, ask: x.ask, answer: 0, note: x.note };
    return { kind: "dist", ...x };
  }

  // src/ui/modes2.js
  var el3 = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  var withFrame = (text, patch) => {
    const t = parse(text);
    setFrame(t, { dia: void 0, reg: void 0, ...patch });
    return serialize(t);
  };
  function renderDialects(host, ctx) {
    host.innerHTML = "";
    const box = el3("div", "doc-page");
    box.append(el3("h2", null, "Диалекты и регистры"));
    box.append(el3("p", "hint", "Диалект — выговор, а не смысл: он двигает тон только внутри сектора корня (не дальше трети пути к краю), ширину связок и стилизацию силуэтов. Светлоту, хрому, кромку, фактуру и размер не трогает — подстрочник у всех листов один. Запись: ⟦dia: north⟧, ⟦reg: poetic⟧."));
    const base2 = ctx.text.replace(/^⟦[^⟧]*⟧\n?/, "");
    const P2 = processText(base2);
    if (P2.errors.length) {
      box.append(el3("p", "perr", P2.errors.join("; ")));
      host.append(box);
      return;
    }
    const g = el3("div", "dialects");
    const variants = [[null, "обычный"], ...Object.entries(DIALECTS).map(([k, v]) => [{ dia: k }, v.name]), ...Object.entries(STYLES).map(([k, v]) => [{ reg: k }, v + " регистр"])];
    for (const [patch, name2] of variants) {
      const text = patch ? withFrame(base2, patch) : base2;
      const c = el3("div", "eyecard");
      c.append(el3("b", null, name2));
      c.append(sheetCanvas(text, 420, 260, { maxK: 1, autoH: true, maxH: 340 }));
      const same = processText(text).interlinear === P2.interlinear;
      c.append(el3("p", "small " + (same ? "v-ok" : "v-n"), same ? "подстрочник тот же" : "подстрочник изменился!"));
      const b = el3("button", "mini", "на холст");
      b.onclick = () => ctx.toCanvas(text, true);
      c.append(b);
      g.append(c);
    }
    box.append(g);
    box.append(el3("h3", null, "Правило 1.0 буквально: какие прочтения переворачиваются"));
    box.append(el3("p", "hint", "В 1.0 диалекты и регистры меняли грамматические каналы: у северного «больше резких границ» значило бы перфектив, у формального «приглушённые тона» — оптатив. Вот что стало бы с этим листом."));
    const lg = el3("div", "dialects");
    for (const [k, v] of Object.entries(LITERAL)) {
      const r = literal10(base2, k);
      const c = el3("div", "eyecard");
      c.append(el3("b", null, v.name));
      c.append(sheetCanvas(r.text, 420, 260, { maxK: 1, autoH: true, maxH: 340 }));
      const bl = r.before.trim().split("\n"), al = r.after.trim().split("\n");
      const t = el3("table", "flip");
      const hd = el3("tr");
      hd.append(el3("th", null, "было"), el3("th", null, "стало"));
      t.append(hd);
      bl.forEach((line2, i) => {
        const tr = el3("tr", line2 !== al[i] ? "changed" : "");
        tr.append(el3("td", null, line2), el3("td", null, al[i] || ""));
        t.append(tr);
      });
      c.append(el3("p", "small", r.changed ? `перевернулось полей: ${r.changed}` : "на этом листе прочтения не меняются"), t);
      lg.append(c);
    }
    box.append(lg);
    host.append(box);
  }
  function renderRiddles(host, ctx) {
    host.innerHTML = "";
    const box = el3("div", "doc-page");
    box.append(el3("h2", null, "Загадки"));
    box.append(el3("p", "hint", "Все загадки проверяются чтением: верно любое изделие, которое читается так же. Это и упражнение, и честное напоминание, что язык требует глаза."));
    const grid = el3("div", "riddles");
    let seed = Date.now() % 1e5 + 1;
    const card = (title, render) => {
      const c = el3("div", "eyecard rcard");
      const head = el3("div", "rhead");
      head.append(el3("b", null, title));
      const nb = el3("button", "mini", "другая");
      head.append(nb);
      const body = el3("div");
      c.append(head, body);
      const go = () => {
        body.innerHTML = "";
        render(body, seed++);
      };
      nb.onclick = go;
      go();
      return c;
    };
    grid.append(card("Что сказано?", (b, s) => {
      const r = whatSaid(s);
      b.append(sheetCanvas(r.text, 440, 220, { maxK: 1 }));
      const opts = el3("div", "ropts");
      r.options.forEach((o, i) => {
        const bt = el3("button", null, o.trim().replace(/\n\s*/g, " · "));
        bt.onclick = () => {
          bt.classList.add(i === r.answer ? "right" : "wrong");
          if (i !== r.answer) opts.children[r.answer].classList.add("right");
        };
        opts.append(bt);
      });
      b.append(opts);
    }));
    grid.append(card("Нарисуйте", (b, s) => {
      const r = draw(s);
      b.append(el3("p", "tr big", r.target.trim().replace(/\n\s*/g, " · ")));
      b.append(el3("p", "hint", "Соберите на холсте лист с этим подстрочником. Подойдёт любой — с другим порядком признаков, другими связками, лишь бы читался так же."));
      const go = el3("button", "mini", "решать на холсте");
      go.dataset.example = r.example;
      go.onclick = () => ctx.startDraw(r);
      b.append(go);
    }));
    grid.append(card("Найдите оговорку", (b, s) => {
      const r = slip(s);
      b.append(el3("p", "tr", "Сказать хотели: " + r.said.trim().replace(/\n\s*/g, " · ")));
      b.append(el3("p", "hint", "Одно поле нарисовано с ошибкой. Щёлкните по нему."));
      const c = sheetCanvas(r.text, 440, 240, { maxK: 1 });
      c.dataset.answer = r.addr;
      const v = el3("p", "verdict");
      c.style.cursor = "pointer";
      c.onclick = (ev) => {
        const hit2 = c.hitAt(ev);
        if (!hit2) return;
        const ok = hit2 === r.addr;
        v.textContent = ok ? "Верно: оговорка здесь." : "Нет, это поле нарисовано верно.";
        v.className = "verdict " + (ok ? "right" : "wrong");
        if (ok) {
          const sh = el3("p", "small mono", "верно было бы: " + r.right);
          b.append(sh);
        }
      };
      b.append(c, v);
    }));
    grid.append(card("Различите", (b, s) => {
      const r = distinguish(s);
      b.append(el3("p", "tr big", r.ask));
      const row = el3("div", "dist");
      [r.a, r.b].forEach((t, i) => {
        const bt = el3("button", "distbtn");
        bt.append(swatch(t, 120, { zoom: 1.05 }));
        bt.onclick = () => {
          bt.classList.add(i === r.answer ? "right" : "wrong");
          row.children[r.answer].classList.add("right");
          note.textContent = r.note;
        };
        row.append(bt);
      });
      const note = el3("p", "small");
      b.append(row, note);
    }));
    box.append(grid);
    host.append(box);
  }

  // src/data/grammar.js
  var FIELD_PART = [
    {
      id: "category",
      title: "Категория слова",
      spec: "§1.3, §3.1",
      channel: "тон тела — корень",
      where: "у всех полей",
      text: "Тон тела говорит, к какому роду понятий принадлежит слово. Восемь корней — восемь категорий. Внутри категории слова различает силуэт и слои (вкладка, вкрапления, полосы).",
      more: ["Категория — не часть речи. Одно и то же красное поле бывает и сказуемым, и участником: в ядре «бежать» — то, что происходит, а на западе от ядра «бег» (`walking`) — то, о чём говорят. Роль задаёт сторона от ядра, а не тон.", "Тон говорит только о роде понятия. Какое именно это слово, решают силуэт и слои: капля, круг, столп; вкладка, вкрапления, полосы. Ступень корня (на треть к соседнему тону) мотивирует слово, но двух слов не различает.", "Поодиночке тон опознаётся надёжно в средней строке. В отвлечённой и вещественной соседние категории сближаются, поэтому лист может нести камертон — тела-прототипы трёх строк для сличения."],
      values: [
        { field: "run", label: "процесс", note: "бежать" },
        { field: "in", label: "отношение", note: "в" },
        { field: "big", label: "качество", note: "большой" },
        { field: "forest", label: "место", note: "лес" },
        { field: "word", label: "коммуникация", note: "слово" },
        { field: "bird", label: "сущность", note: "птица" },
        { field: "morning", label: "время", note: "утро" },
        { field: "joy", label: "аффект", note: "радость" }
      ]
    },
    {
      id: "row",
      title: "Абстрактность",
      spec: "§3.2",
      channel: "светлота тела — строка",
      where: "у всех",
      text: "Светлота тела — насколько слово отвлечено от вещи. Чем светлее, тем отвлечённее. У слова есть строка по умолчанию, высказывание может её сдвинуть: «мысль о птице» светлее, «вот эта птица в руке» темнее. Это грамматика употребления, а не новое слово.",
      more: ["Абстрактность — не определённость. «Птица вообще» (`bird.gen`, малое поле) — это любая птица, весь род; «птица как понятие» (`bird.abs`, светлое поле) — сама идея птицы. Можно и то и другое сразу.", "Абстрактность — не словообразование. `bird.abs` — то же слово, взятое отвлечённо; `go+abstr` «ходьба» — новое слово с белым ореолом, которое и само по себе отвлечённое.", "У каждого слова своя строка по умолчанию: «знание» отвлечённое, «камень» вещественный. Тег сдвигает строку только в этом употреблении."],
      values: [
        { field: "bird.abs", label: "abs · отвлечённое", note: "птица как понятие" },
        { field: "bird.neu", label: "neu · обычное", note: "птица" },
        { field: "bird.con", label: "con · вещественное", note: "вот она, осязаемая" }
      ]
    },
    {
      id: "mod",
      title: "Модальность",
      spec: "§3.3",
      channel: "насыщенность тела — доля предела хромы",
      where: "у всех",
      text: "Насыщенность — насколько то, о чём речь, действительно. Реалис — полная хрома, ирреалис — почти серое поле. Чем слабее модальность, тем меньше в поле цвета и тем хуже различима категория: это главная нейтрализация языка (Приложение A). Читается по камертону или по самому насыщенному полю рядом.",
      more: ["Модальность стоит на поле и говорит о нём самом: `fly { ag: bird.dub }` — летит что-то, но птица ли — сомнительно. Как верно всё высказывание, говорит другое — светлота оператора над ядром.", "Пять ступеней: реалис — так есть; потенциалис — может быть, способно быть; оптатив — желанно; дубитатив — вряд ли; ирреалис — не так, «если бы». Ирреалис почти без цвета: о несбывшемся язык говорит блёкло, и категория в нём почти стирается.", "Модальность отличается от эвиденциальности («откуда я знаю») и от санкции («на чём держится истинность»). «Говорят, что, может быть, птица» — это `bird.pot.rep`: два независимых канала."],
      values: [
        { field: "bird.re", label: "re · реалис", note: "птица есть" },
        { field: "bird.pot", label: "pot · потенциалис", note: "может быть" },
        { field: "bird.opt", label: "opt · оптатив", note: "желанна" },
        { field: "bird.dub", label: "dub · дубитатив", note: "сомнительна" },
        { field: "bird.irr", label: "irr · ирреалис", note: "если бы…" }
      ]
    },
    {
      id: "tense",
      title: "Время",
      spec: "§3.4",
      channel: "фиолетовая полоса поперёк ядра",
      where: "только у ядра высказывания",
      text: "Тон полосы — ступень фиолетового: к синему — прошедшее, прототип — настоящее, к пурпурному — будущее. Наклон повторяет тон: прошедшее клонится назад, будущее — вперёд. Ширина — давность. Нет полосы — время не выражено, «вообще, всегда».",
      more: ["Время отсчитывается от момента речи и пишется только на ядре — сказуемом. У участника времени нет: «бывший друг» — это не время, а отношение или видовое наречие.", "Полосы нет — время не выражено. Это не настоящее, а «вообще, всегда»: «вода течёт вниз», «птицы летают».", "Внутри прямой речи и мысли время отсчитывается от говорящего в рамке, а не от автора текста. Точнее «когда» скажут фиолетовые слова на юге: вчера, утром, вот-вот, всё ещё."],
      values: [
        { field: "go", label: "нет полосы", note: "ходят (вне времени)" },
        { field: "go.pst", label: "pst", note: "шёл" },
        { field: "go.now", label: "now", note: "идёт" },
        { field: "go.fut", label: "fut", note: "пойдёт" },
        { field: "go.pst+", label: "pst+", note: "шёл давно" },
        { field: "go.fut+", label: "fut+", note: "пойдёт нескоро" }
      ]
    },
    {
      id: "aspect",
      title: "Вид",
      spec: "§3.5",
      channel: "резкость кромки",
      where: "у процессов",
      text: "Как действие лежит во времени. Резкая кромка — завершено, размытая — длится, эхо колец — привычно, кромка движется наружу — как раз сейчас разворачивается.",
      more: ["Вид — как действие лежит во времени, а не когда оно было. Перфектив берёт действие целиком, с концом и результатом: «спел». Имперфектив — изнутри, без конца: «пел». Хабитуалис — привычка или свойство: «поёт по утрам», «он певец». Прогрессив — то, что разворачивается в эту минуту: «как раз поёт».", "Вид отличен от фазы: фаза — ритм действия (вспышками, волной), вид — его отношение к границам. Признаки складываются: `fire.pf.punc` «вспыхнул», `fire.ipf.fluc` «мерцал».", "У сути (`cte`) вида нет: содержание действия безвидово, у него нет кромки, на которой вид пишется."],
      values: [
        { field: "sing", label: "— не выражен", note: "петь" },
        { field: "sing.pf", label: "pf · перфектив", note: "спеть" },
        { field: "sing.ipf", label: "ipf · имперфектив", note: "петь (длилось)" },
        { field: "sing.hab", label: "hab · хабитуалис", note: "петь обычно" },
        { field: "sing.prog", label: "prog · прогрессив", note: "как раз поёт" }
      ]
    },
    {
      id: "phase",
      title: "Фаза",
      spec: "§3.5",
      channel: "рисунок кромки",
      where: "у процессов",
      text: "Ритм действия, независимо от вида. Признаки складываются с видом: резкая кромка со вспышкой — «вспыхнул», туманная волнистая — «мерцал».",
      more: ["Фаза делает одно событие из многих толчков. «Стучать» — одно действие из ударов (фаза `iter`), а «три раза ударить» — три действия: это уже число на процессе (`du`, `pc`, `pl`).", "Мгновенно — точка: хлопок, вспышка. Повторно — ряд одинаковых точек подряд: стук, шаги. С перерывами — точки с неравными промежутками: моросит, то идёт, то нет. То и дело — часто и мелко: моргает, капает. Колеблясь — без точек, волной: мерцает, дрожит.", "Фаза — только у процессов. У качества ритма нет: «мигающий свет» — это свет, который мигает, то есть процесс в роли модификатора."],
      values: [
        { field: "fire.punc", label: "punc · мгновенно", note: "вспыхнуть" },
        { field: "fire.iter", label: "iter · повторно", note: "вспыхивать раз за разом" },
        { field: "fire.intm", label: "intm · с перерывами", note: "гореть то так, то нет" },
        { field: "fire.freq", label: "freq · то и дело", note: "помигивать" },
        { field: "fire.fluc", label: "fluc · колеблясь", note: "мерцать" }
      ]
    },
    {
      id: "num",
      title: "Число и конфигурация",
      spec: "§3.6",
      channel: "фактура",
      where: "у всех",
      text: "Фактура говорит не только «сколько», но и как устроено множество: насколько отделены члены и насколько они похожи. Отделённость и сходство есть только при двух и больше.",
      more: ["Фактура отвечает на три вопроса сразу: сколько членов, насколько они отделены и насколько похожи. Роща — много сходных раздельных деревьев; лес — разных; чаща — неупорядоченных и сомкнутых.", "Двойственное — не просто «два», а пара как целое: два дерева у ворот, глаза, супруги. Соединённые — члены касаются и движутся вместе: вереница, нить бус, поезд. Слитые — части срослись в новое целое: книжный шкаф из полок, рой, где не различить пчёл.", "Расплывчатое множество — члены похожи на образец в разной степени: «что-то вроде деревьев». На процессе число — сколько раз: `sing.pc` — спеть несколько раз, отдельными действиями."],
      values: [
        { field: "tree", label: "sg", note: "дерево" },
        { field: "tree.du", label: "du", note: "два дерева" },
        { field: "tree.pc", label: "pc", note: "несколько деревьев" },
        { field: "tree.pl", label: "pl", note: "много деревьев" },
        { field: "tree.pl.joint", label: "pl.joint", note: "сомкнутые кроны" },
        { field: "tree.pl.fused", label: "pl.fused", note: "лес как масса" },
        { field: "tree.pl.diff", label: "pl.diff", note: "деревья разных пород" },
        { field: "tree.pl.joint.fuzzy", label: "pl.joint.fuzzy", note: "чаща без порядка" }
      ]
    },
    {
      id: "def",
      title: "Определённость",
      spec: "§3.7",
      channel: "размер",
      where: "у всех",
      text: "Чем определённее, тем крупнее поле. Самое малое — след: отсылка к уже названному, то есть местоимение «он, она».",
      more: ["Размер — не величина предмета. Большая мышь пишется мерой (`size.m7`), а не размером поля; крупное поле значит «та самая».", "Обобщённое отлично от множественного. `bird.gen` — птицы как род («птицы летают»), `bird.pl` — много птиц здесь. След (`tr`) обязан иметь, к кому отсылать: он и есть «он, она, оно»."],
      values: [
        { field: "bird.def", label: "def", note: "эта птица" },
        { field: "bird.ind", label: "ind", note: "какая-то птица" },
        { field: "bird.gen", label: "gen", note: "птицы вообще" },
        { field: "bird.tr", label: "tr · след", note: "она (названная раньше)" }
      ]
    },
    {
      id: "person",
      title: "Лицо",
      spec: "§3.8",
      channel: "зона полной хромы внутри тела",
      where: "у сущностей",
      text: "Где в теле сосредоточен цвет: в середине — говорящий, внизу, к читающему — собеседник, всё поле ровно — третье лицо. Местоимения — сокращения записи: i, you, we, wex.",
      more: ["Лицо бывает только у сущностей. «Я», «ты», «мы» — сокращения записи: человек с зоной хромы в середине, внизу или в обоих местах.", "Инклюзив — «мы с тобой», эксклюзив — «мы без тебя»: русский их не различает, Хромалангва различает. В прямой речи лицо отсчитывается от говорящего в рамке."],
      values: [
        { field: "i", label: "i = man.p1.def", note: "я" },
        { field: "you", label: "you = man.p2.def", note: "ты" },
        { field: "man.def", label: "p3", note: "человек, он" },
        { field: "we", label: "we = incl", note: "мы с тобой" },
        { field: "wex", label: "wex = excl", note: "мы без тебя" }
      ]
    },
    {
      id: "evid",
      title: "Эвиденциальность",
      spec: "§3.9",
      channel: "способ явления тела",
      where: "у всех",
      text: "Откуда говорящий знает. Тон не трогается: просвет и вуаль рисуются штрихом, а не прозрачностью, иначе изменилась бы модальность.",
      more: ["Эвиденциальность — откуда говорящий знает. Матовое — видел сам. Просвет — знает со слов. Перелив — заключает по признакам: следы, «судя по всему». Вуаль — предполагает без признаков: «кажется», «чую».", "Знак стоит на том поле, о котором знание: «говорят, лиса ушла» — просвет на ядре; «лиса, о которой говорят, ушла» — просвет на лисе.", "Это не уверенность. Можно знать со слов и быть уверенным (`W1` над ядром) или видеть самому и сомневаться в увиденном (`dub`)."],
      values: [
        { field: "star.dir", label: "dir · матово", note: "вижу сам" },
        { field: "star.rep", label: "rep · просвет", note: "говорят" },
        { field: "star.inf", label: "inf · перелив", note: "заключаю" },
        { field: "star.prsm", label: "prsm · вуаль", note: "полагаю" }
      ]
    },
    {
      id: "spec",
      title: "Спецификация: суть и облик",
      spec: "§3.13",
      channel: "полнота: тело, силуэт или оба",
      where: "у всех",
      text: "О чём речь — о вещи целиком, о её содержании или о её форме. У сути нет силуэта, у облика нет тела: в них нейтрализуются слова, различные только силуэтом или только слоями.",
      more: ["У каждой вещи есть содержание и форма. Суть — то, о чём: смысл песни, мысль книги, вода реки без русла. Облик — то, как устроено: мотив песни, том и переплёт, русло без воды. Полное — вещь целиком.", "Суть рисуется пятном без силуэта, облик — силуэтом без тела. Поэтому в сути сливаются слова, различные только силуэтом, а в облике — только слоями. Язык этим и говорит: у содержания нет формы, у формы нет начинки."],
      values: [
        { field: "song", label: "bsc · полное", note: "песня" },
        { field: "song.cte", label: "cte · суть", note: "о чём песня" },
        { field: "song.csv", label: "csv · облик", note: "мотив, звучащий склад" }
      ]
    },
    {
      id: "ext",
      title: "Протяжённость",
      spec: "§3.14",
      channel: "срез и рассеяние поля",
      where: "у всех",
      text: "Какая часть предмета или события имеется в виду. С глаголами начало значит «начать», конец — «закончить».",
      more: ["Часть — та, что касается дела, а не отдельный кусок: «ударился о дерево» — о ту часть, где ударился; «похудела за поездку» — за то время пути, что важно.", "Начало — ближняя граница: вход в туннель, первые ноты, по которым узнал песню, «запели». Конец — дальняя: конец пути, «вода кончилась», «допели».", "Нарастание и убывание — граница размыта: свет прибывает («светает», «музыка вначале тихая»), силы уходят («допил остатки», «песня затихала»). С глаголами начало значит «начать», конец — «закончить»; слова «начать» и «перестать» остаются для «начать что-то»."],
      values: [
        { field: "road", label: "whole", note: "дорога" },
        { field: "road.part", label: "part", note: "участок дороги" },
        { field: "road.onset", label: "onset", note: "начало дороги" },
        { field: "road.coda", label: "coda", note: "конец пути" },
        { field: "sing.waxing", label: "waxing", note: "песня нарастает" },
        { field: "sing.waning", label: "waning", note: "песня затихает" }
      ]
    },
    {
      id: "ess",
      title: "Сущность: представляемое",
      spec: "§3.16",
      channel: "переворот силуэта или выемка",
      where: "у всех",
      text: "То, что есть лишь в представлении: задуманное, вымышленное, приснившееся. Тело не трогается, поэтому «воображаемый дом» остаётся домом. Несимметричный силуэт отражается, у симметричного — выемка снизу.",
      more: ["Представляемое — то, что есть лишь в представлении: мечта, замысел, вымысел, сон, мысленный опыт. Сущность не трогает тела, поэтому «воображаемый дом» остаётся домом.", "Это не ирреалис и не оптатив. Ирреалис говорит «не так»; оптатив — «хорошо бы»; представляемое — «так, но в другом мире». Их можно совместить: `house.rpv.opt` — дом мечты."],
      values: [
        { field: "bird", label: "nrm", note: "птица" },
        { field: "bird.rpv", label: "rpv", note: "воображаемая птица" },
        { field: "house", label: "nrm", note: "дом" },
        { field: "house.rpv", label: "rpv", note: "задуманный дом" }
      ]
    },
    {
      id: "meas",
      title: "Мера (шкала)",
      spec: "§3.17",
      channel: "линейка из девяти клеток под полем",
      where: "у качеств",
      text: "Пар противоположностей в словаре нет: «большой» и «маленький» — одна величина на разной мере, «горячий» и «холодный» — одна теплота. Мера 1–9 пишется линейкой под полем, как линейка достоверности под оператором. «Маленький» — это величина на мере 3, «большой» — на мере 7, а тег .m1–.m9 ставит любую. Без линейки качество взято как таковое: «величина», «теплота».",
      more: ["Мера считается по шкале своего рода: большая мышь меньше маленького слона, и обе меры верны. Сравнить два предмета между собой — это уже сравнение через эталон на связке (`circ[more]`).", "Мера 5 — середина, норма. Без меры качество взято как таковое: «величина имеет значение».", "Мера — шкала, а не пара противоположностей: «холодный» и «горячий» — одна теплота. Антоним остаётся для противоположностей, которых нет на одной шкале: друг и враг, истина и ложь."],
      values: [
        { field: "size", label: "без меры", note: "величина" },
        { field: "size.m1", label: "m1", note: "ничтожный" },
        { field: "small", label: "small = size~3", note: "маленький" },
        { field: "size.m5", label: "m5", note: "средний" },
        { field: "big", label: "big = size~7", note: "большой" },
        { field: "size.m9", label: "m9", note: "исполинский" },
        { field: "cold", label: "cold = heat~3", note: "холодный" },
        { field: "hot", label: "hot = heat~7", note: "горячий" }
      ]
    },
    {
      id: "dir",
      title: "Встречные основы",
      spec: "§4.5",
      channel: "стрелка над полем; ступень тела мотивирует",
      where: "у переходов: перемещение, передача, обмен, обучение",
      text: "Одно понятие, увиденное с двух концов: давать и брать, уходить и приходить, учить и учиться, продавать и покупать. Это не два слова, а одна основа и её встречные стороны: +out — от себя (стрелка вправо, к пациенсу), +in — к себе (стрелка влево, к агенсу).",
      more: ["Одно событие с двух концов. «Лиса взяла у птицы» и «птица дала лисе» — одна передача, только агенс разный. Основа без стрелки — само понятие, без выбора стороны.", "Ступень тела здесь мотивирует (к следующему — от себя, к предыдущему — к себе), а различает стрелка. Она геометрическая и опознаётся поодиночке."],
      values: [
        { field: "go", label: "основа", note: "идти, перемещаться" },
        { field: "leave", label: "go+out", note: "уходить" },
        { field: "come", label: "go+in", note: "приходить" },
        { field: "give", label: "основа", note: "давать" },
        { field: "take", label: "give+in", note: "брать" },
        { field: "trade", label: "основа", note: "торговать" },
        { field: "sell", label: "trade+out", note: "продавать" },
        { field: "buy", label: "trade+in", note: "покупать" },
        { field: "teach", label: "основа", note: "учить" },
        { field: "learn", label: "teach+in", note: "учиться" }
      ]
    },
    {
      id: "aff",
      title: "Принадлежность: почему их несколько",
      spec: "§3.19",
      channel: "метки в ячейках фактуры",
      where: "при du, pc, pl",
      text: "Множество бывает разным по тому, что его собрало. Естественное множество — без меток; общая цель — штрихи одного направления в ячейках; взаимодополнение — точки через ячейку; ничего общего — штрихи вразнобой.",
      more: ["Фактура (§3.6) говорит, как множество устроено: сколько долей, касаются ли они, одинаковы ли. Принадлежность — почему эти несколько вместе. Стая — естественное множество; отряд — общая цель; оркестр — взаимодополнение: скрипка и барабан делают разное и вместе дают одно; толпа в метро — ничего общего, просто оказались рядом.", "Метки сидят внутри ячеек, поэтому принадлежность есть только у множества: одной птице не к чему принадлежать. Штрих общей цели у всех ячеек смотрит в одну сторону — как стрелки у отряда на марше."],
      values: [
        { field: "bird.pl", label: "csl · без меток", note: "птицы: стая, естественно вместе" },
        { field: "bird.pl.aso", label: "aso · штрихи в одну сторону", note: "птицы с общей целью: клин" },
        { field: "bird.pl.coa", label: "coa · точки через ячейку", note: "птицы, дополняющие друг друга" },
        { field: "bird.pl.var", label: "var · штрихи вразнобой", note: "случайные птицы" }
      ]
    },
    {
      id: "ctx",
      title: "Контекст: в каком качестве",
      spec: "§3.20",
      channel: "угловые скобки и кольцо вокруг поля",
      where: "у всех",
      text: "Одно и то же понятие можно взять как вещь, как функцию, как символ или как часть целого. Вещь — без знака; функция — две верхние угловые скобки; символ — четыре, рамкой эмблемы; целое — пунктирное кольцо.",
      more: ["Дом как вещь — стены и крыша. Дом как функция — то, что укрывает: две верхние скобки, как крыша над полем. Дом как символ — родина, очаг: поле в рамке эмблемы. Дом как целое — дом со всем, что вокруг него и в нём, часть общей картины: пунктирное кольцо.", "Контекст — не абстрактность (§3.2). Абстрактность говорит, насколько понятие удалено от чувственного; контекст — в какой роли понятие взято сейчас. Отвлечённое понятие тоже можно взять символом."],
      values: [
        { field: "house", label: "exs · без знака", note: "дом как вещь" },
        { field: "house.fnc", label: "fnc · две скобки", note: "дом как укрытие" },
        { field: "house.sym", label: "sym · рамка эмблемы", note: "дом как символ: очаг" },
        { field: "house.gst", label: "gst · пунктирное кольцо", note: "дом как часть целого" }
      ]
    },
    {
      id: "numeral",
      title: "Числа",
      spec: "§4.4",
      channel: "пробоины фигурным числом; клетки по основанию 100",
      where: "жёлтое поле-круг",
      text: "Число — жёлтое поле с пробоинами, как глазки на кости. Пробоины складываются фигурным числом: квадрат, шестиугольник с центром, треугольник. Если одной фигуры нет, число пишется парой фигур. Клетка вмещает 0–99; большие числа — клетки слева направо.",
      more: ["Сначала ищется одна точная фигура. Если её нет — пара: два шестиугольника, шестиугольник и треугольник, два треугольника, треугольник и прямоугольник. Два равных треугольника сцепляются вершинами навстречу и делятся косой чертой: вместе это скошенный прямоугольник k × (k+1), и продолговатое число видно как удвоенное треугольное. Одинокая пробоина остатка остаётся лишь там, где пары нет: 11, 50, 79.", "Число стоит модификатором при имени: `bird.pc { mod: 3 }` — «три птицы». Фактура говорит, как устроено множество, число — сколько в нём точно."],
      values: [
        { field: "4", label: "квадрат 2 × 2", note: "четыре" },
        { field: "7", label: "шестиугольник с центром", note: "семь" },
        { field: "20", label: "два треугольника и черта", note: "двадцать: 10 + 10" },
        { field: "2026", label: "20 | 26 — две клетки", note: "две тысячи двадцать шесть" }
      ]
    },
    {
      id: "fuse",
      title: "Сращение",
      spec: "§4.3",
      channel: "общий контур, части своего цвета; отношение на шве",
      where: "у всех",
      text: "Два слова в одном поле — сложное слово, а не словосочетание. Грамматика ложится на всё сращение. Как связаны части, может сказать оранжевое отношение на шве.",
      more: ["Без отношения шов невидим, и связь частей понимается по смыслу: «дом-камень» — каменный дом. С отношением шов называет связь: «дом из камня», «нож для еды», «дом в лесу».", "Сращение отличается от модификатора тем, что даёт одно понятие: каменный дом — особый род дома, а дом { mod: stone } — какой-то дом, который вдобавок каменный."],
      values: [
        { field: "house&stone", label: "шов невидим", note: "каменный дом" },
        { field: "house&[from]stone", label: "«из» на шве", note: "дом из камня" },
        { field: "knife&[purpose]food", label: "«чтобы» на шве", note: "нож для еды" },
        { field: "house&[in]forest", label: "«в» на шве", note: "лесной дом" }
      ]
    },
    {
      id: "version",
      title: "Обозначение и версия",
      spec: "§4.6",
      channel: "«=» слева вверху; мишень справа вверху",
      where: "у процессов и понятий",
      text: "Два правила словообразования. FML — формальная, оговорённая разновидность понятия: «видеть» → «наблюдать», «есть» → «обедать». CPT — действие, достигшее цели: «искать» → «найти», «учиться» → «выучить».",
      more: ["Формальное (`fml`) — не другой смысл, а то же понятие, взятое по правилам, как установление: наблюдение — видение с намерением и порядком, обед — еда в своё время и за столом. Знак — двойная черта «=» над полем слева.", "Достигнутое (`cpt`) отличается от вида. Совершенный вид говорит, что действие завершено; достигнутое — что у него была цель, и она взята. «Искал и перестал» — завершено, но не найдено. Знак — мишень над полем справа."],
      values: [
        { field: "see", label: "видеть", note: "видеть" },
        { field: "see+fml", label: "+fml · «=»", note: "наблюдать" },
        { field: "search", label: "искать", note: "искать" },
        { field: "search+cpt", label: "+cpt · мишень", note: "найти" }
      ]
    },
    {
      id: "deriv",
      title: "Словообразование",
      spec: "§4",
      channel: "ореолы, каймы, чёрные вкрапления",
      where: "у всех",
      text: "Новое слово, а не форма старого. Правила пишутся через плюс; подробнее — режим «Словообразование».",
      more: ["Правило даёт новое слово, а не форму старого: «ходьба» — не «идти в отвлечённой строке», а отдельное понятие. Знаки словообразования — ореолы, каймы, чёрные вкрапления — бывают только у производных.", "Правила складываются: `ABSTR(ANT(live))` — смерть. Рядом стоят сращение (`house&stone`, два поля в одном) и встречные основы."],
      values: [
        { field: "go+abstr", label: "+abstr · белый ореол", note: "ходьба" },
        { field: "teach+agent", label: "+agent", note: "учитель" },
        { field: "friend+ant", label: "+ant · чёрные вкрапления", note: "враг" },
        { field: "house+dim", label: "+dim · светлая кайма", note: "домик" }
      ]
    }
  ];
  var SENTENCE_PART = [
    {
      id: "sides",
      title: "Роль — сторона от ядра",
      spec: "§5.1",
      text: "Ядро — поле, в которое сходятся связки. Запад — агенс, восток — пациенс, север — модификатор, юг — обстоятельство. Поменять стороны — поменять смысл; поля те же.",
      more: ["Сторона — роль, удаление — близость: главные участники ближе к ядру, фоновые дальше. Где именно на своей стороне стоит поле, ничего не значит.", "Однородные зависимые одной роли расходятся веером. Зависимые имени стоят вокруг имени по той же схеме, но мельче."],
      pairs: [
        { text: "see.pf.pst { ag: fox.def ; pt: bird.def }", note: "Лиса увидела птицу." },
        { text: "see.pf.pst { ag: bird.def ; pt: fox.def }", note: "Птица увидела лису: поля переставлены через ядро." }
      ]
    },
    {
      id: "mods",
      title: "Модификатор и обстоятельство; отношение на связке",
      spec: "§5.1, §5.3",
      text: "Модификатор имени стоит вокруг имени по той же схеме (над ним). Оранжевое слово-отношение не занимает стороны, а садится на связку с обстоятельством: «над», «под», «из».",
      more: ["Модификатор ядра — «как»: быстро, медленно. Модификатор имени — «какой»: маленькая птица. Обстоятельство — «где, когда, зачем».", "Отношение не занимает стороны: «над», «из», «потому что» садятся на связку или шов между тем, что связывают. Отношение буквально лежит на отношении."],
      pairs: [
        { text: "fly.ipf.now { ag: bird { mod: small } ; circ[over]: forest }", note: "Маленькая птица летит над лесом." },
        { text: "fly.ipf.now { ag: bird { mod: small } ; circ[under]: forest }", note: "Под лесом: сменилось только отношение на связке." }
      ]
    },
    {
      id: "voice",
      title: "Залог",
      spec: "§3.12",
      text: "Пассив обращает сбег связки: хрома бежит от ядра к пациенсу. Оттеснённый агенс — след. Взаимность делает связку агенса двусторонней.",
      more: ["В пассиве участники стоят на своих сторонах: агенс на западе, пациенс на востоке. Меняется только направление сбега: внимание течёт к пациенсу.", "Каузатив — ядро «заставлять» и вложенное высказывание: агенс вложения — тот, кого заставили. Взаимность — двусторонняя связка: каждый и деятель, и претерпевающий."],
      pairs: [
        { text: "cut.pf.pst { ag: man.def ; pt: tree.def }", note: "Человек срубил дерево." },
        { text: "cut.pf.pst.pass { pt: tree.def ; ag: man.tr }", note: "Дерево было срублено (кем-то)." },
        { text: "love.ipf.now.rcp { ag: friend.pl.def }", note: "Друзья любят друг друга." }
      ]
    },
    {
      id: "neg",
      title: "Отрицание: три области",
      spec: "§3.10",
      text: "Чёрное значит «нет», но на разной глубине: вкрапления в слове — антоним, ореол на ядре — отрицание сказуемого, чёрный оператор над ядром — отрицание всего высказывания.",
      more: ["Отрицание действует на разной глубине. «Я вижу врага» — слово-антоним. «Я не вижу друга» — отрицано сказуемое. «Неверно, что я вижу друга» — отрицано всё высказывание, и, может быть, я вообще ничего не вижу.", "Антрацитовый оператор (`B2`) — частичное отрицание: «не вполне», «не всё»."],
      pairs: [
        { text: "see.now { ag: i ; pt: friend+ant }", note: "Я вижу врага (антоним)." },
        { text: "see.now.neg { ag: i ; pt: friend }", note: "Я не вижу друга (отрицано сказуемое)." },
        { text: "B1 see.now { ag: i ; pt: friend }", note: "Неверно, что я вижу друга (отрицано высказывание)." }
      ]
    },
    {
      id: "ops",
      title: "Речевой акт и достоверность",
      spec: "§3.11, §5.4",
      text: "Ахроматическое поле над ядром: форма — что делается высказыванием (утверждение, вопрос, повеление…), светлота — насколько это верно или настоятельно. Пустое поле (_) на стороне — то, о чём спрашивают.",
      more: ["У оператора три независимых признака. Форма — что делается высказыванием: утверждение, вопрос, повеление, объявление, предостережение. Светлота — насколько это верно, а в повелении — насколько настоятельно. Обводка — какого рода истинность (санкция).", "Вопрос «кто? где? что?» — кольцо и пустое поле на стороне спрашиваемого: «где?» на юге, «кто?» на западе."],
      pairs: [
        { text: "go.fut { ag: you }", note: "Ты пойдёшь." },
        { text: "?W2 go.fut { ag: you }", note: "Ты, наверное, пойдёшь?" },
        { text: "!B1 fear { ag: you }", note: "Не бойся! (запрет)" },
        { text: "? fly.ipf.now { ag: bird ; circ[to]: _ }", note: "Куда летит птица? Пустое поле на юге — «куда»." }
      ]
    },
    {
      id: "sanction",
      title: "Санкция: какого рода истинность",
      spec: "§3.18",
      text: "Обводка оператора говорит, что за утверждение перед нами: факт, общепринятое, мнение, презумпция, опровержение, гипотеза, умозрение или аксиома. Основание — рисунок линии (факт — сплошная, общепринятое — двойная, мнение — штриховая, недоказуемое — точечная), назначение — её форма (опровержение перечёркнуто, гипотеза и презумпция разомкнуты, аксиома жирная). Запись — после оператора через двоеточие.",
      more: ["Санкция — не уверенность. Можно быть уверенным в мнении (`W1:alg`) и сомневаться в гипотезе (`W3:thr`). Санкция говорит, как высказывание держится в споре: как факт, договорённость, мнение, презумпция, опровержение, гипотеза или аксиома.", "Философскому тексту она нужна постоянно: тезис, контрдовод, допущение и аксиома пишутся разной обводкой, и читатель видит строй рассуждения до чтения слов."],
      pairs: [
        { text: "true { ag: law }", note: "Закон истинен (просто утверждение)." },
        { text: ":alg true { ag: law }", note: "Закон истинен — по моему мнению." },
        { text: ":thr true { ag: law }", note: "Закон истинен — проверяемая гипотеза." },
        { text: "W1:axm true { ag: law }", note: "Закон истинен — аксиома." },
        { text: ":reb true.neg { ag: law }", note: "Напротив, по факту закон не истинен." }
      ]
    },
    {
      id: "valence",
      title: "Валентность: как действуют вместе",
      spec: "§3.12",
      text: "Когда агенсов несколько, связка агенса говорит, как они действуют вместе. Две параллельные растяжки — параллельно, каждый своё; двуцветная пара — вдополнение друг другу; растяжка с пунктирным эхом — подражая; растяжка с шевроном — в ответ. Двусторонняя связка — взаимность, она же — залог.",
      more: ["Взаимность (`rcp`) делает каждого и деятелем, и претерпевающим: друзья любят друг друга. Остальные валентности такого не говорят: птицы поют параллельно — каждая свою песню, ни одна не поёт другую.", "Параллельность и дополнение требуют нескольких агенсов: множество (`pl`, `pc`, `du`) на западе. Подражание и ответ — нет: можно подражать кому-то, кто стоит вне высказывания. Валентность стоит на ядре и рисуется на связке агенса; с залогом она не совмещается."],
      pairs: [
        { text: "sing.ipf.now.prl { ag: bird.pl.def }", note: "Птицы поют, каждая свою песню." },
        { text: "trade.ipf.now.cpl { ag: man.pl.def }", note: "Люди торгуют, дополняя друг друга: один продаёт, другой покупает." },
        { text: "sing.ipf.now.imi { ag: bird.def }", note: "Птица поёт, подражая (кому-то)." },
        { text: "speak.pf.pst.rsp { ag: friend.def }", note: "Друг сказал в ответ." }
      ]
    },
    {
      id: "possession",
      title: "Владение: связка-охват",
      spec: "§5.11",
      text: "Владелец не стоит на стороне — он обнимает своё. От контура владельца идут две дуги, охватывающие поле-собственность с двух сторон. Запись — роль `pos` при имени.",
      more: ["Владение не процесс и не свойство вещи, поэтому для него нет ядра «иметь»: дом человека — это дом, обнятый человеком. Охват рисуется кольцом вокруг собственности, разомкнутым к владельцу, и сразу виден среди растяжек.", "Владеть можно не только вещью: «моя мысль», «его дорога». Отношение «свой» (`own`) — другое: оно садится на связку и говорит, что участник принадлежит агенсу высказывания, кем бы тот ни был."],
      pairs: [
        { text: "see.pf.pst { ag: i ; pt: house.def { pos: man.def } }", note: "Я увидел дом этого человека." },
        { text: "fall.pf.pst { ag: tree.def { pos: friend.def } }", note: "Упало дерево друга." }
      ]
    },
    {
      id: "copula",
      title: "Без связки: тождество, свойство, бытие",
      spec: "§5.12",
      text: "Связки «есть» в Хромалангве нет. «Лиса — животное» — ядром стоит само имя, его агенс — то, о чём говорится. «Закон истинен» — ядром стоит качество. Слово `be` значит только «иметь место, случаться»: «будет дождь», «огонь в доме».",
      more: ["Ядро не обязано быть процессом. Если ядро — сущность, высказывание говорит, что агенс есть эта сущность; если качество — что агенс таков. Время ложится на такое ядро как обычно: `animal.pst { ag: fox }` — лиса была животным. Вида у не-процесса нет: кромка значит только у процессов.", "Так язык не путает три разных «есть»: тождество (Венера — утренняя звезда), предикацию (закон истинен) и существование (есть закон). В подстрочнике ядро-не-процесс читается с «есть» спереди."],
      pairs: [
        { text: "animal.now { ag: fox }", note: "Лиса — животное (тождество: ядро — имя)." },
        { text: "true { ag: law }", note: "Закон истинен (свойство: ядро — качество)." },
        { text: "be.now { ag: law }", note: "Закон есть, существует (бытие)." },
        { text: "be.pf.fut { ag: rain }", note: "Будет дождь (случится)." }
      ]
    },
    {
      id: "presupposition",
      title: "Предпосылка без особого канала",
      spec: "§5.12",
      text: "Что высказывание предполагает, выражается тем же, чем всё остальное: модальностью и эвиденциальностью самого участника. «Мои птицы улетели» предполагает, что птицы были; если это под вопросом, сомнителен сам участник — его тело бледнеет.",
      more: ["Отдельный канал для истинности предпосылки не нужен: предпосылка — это участник, а у участника уже есть модальность (§3.3) и способ явления (§3.9). Блёклое поле — «если они вообще были», просвет — «как мне сказали, были».", "Так отрицание высказывания и сомнение в предпосылке не смешиваются: чёрный оператор отрицает, что птицы улетели, а блёклое поле птиц — что они были."],
      pairs: [
        { text: "fly.pf.pst { ag: bird.pl.def { pos: i } }", note: "Мои птицы улетели (птицы были)." },
        { text: "fly.pf.pst { ag: bird.pl.def.dub { pos: i } }", note: "Мои птицы — если они были — улетели." },
        { text: "fly.pf.pst { ag: bird.pl.def.rep { pos: i } }", note: "Мои птицы — говорят, они были — улетели." }
      ]
    },
    {
      id: "compare",
      title: "Сравнение",
      spec: "§5.3",
      text: "Эталон сравнения — обстоятельство при качестве, на связке — оранжевое «больше чем», «меньше чем» или «так же как». Эталон всегда назван: другое поле или фиолетовое «прежде».",
      more: ["Обычное сравнение двусмысленно: «она здоровее» — чем кто? чем была? Здесь у сравнения всегда есть юг, и на нём — с чем сравнивают.", "Степень можно добавить мерой (§3.17): «намного больше» — качество на высокой мере со сравнением на связке."],
      pairs: [
        { text: "big.now { ag: bird ; circ[more]: fish }", note: "Птица больше рыбы." },
        { text: "big.now { ag: bird ; circ[less]: fish }", note: "Птица меньше рыбы." },
        { text: "quick.now { ag: fox ; circ[equal]: bird }", note: "Лиса так же быстра, как птица." },
        { text: "big.now { ag: tree.def ; circ[more]: before }", note: "Дерево больше прежнего." }
      ]
    },
    {
      id: "relations",
      title: "Словарь отношений",
      spec: "§5.3",
      text: "Стороны несут роли, а всё прочее — оранжевые слова на связках: участники (кому, ради, вместе с, о, с помощью, свой), места (в, из, к, над, под, за, около, между, через, вдоль), время (во время, после, до, с тех пор как), логика (потому что, чтобы, если, но, как).",
      more: ["Одна и та же роль с разными отношениями — разные обстоятельства: юг с «в» — где, с «к» — куда, с «после» — когда. Отношение не занимает стороны и не меняет сторону.", "Получатель — тоже отношение: «дать другу» — обстоятельство с «кому» на связке. Так в языке нет косвенного падежа, но есть все его оттенки."],
      pairs: [
        { text: "give.pf.pst { ag: i ; pt: book.def ; circ[recip]: friend.def }", note: "Я дал книгу другу." },
        { text: "build.pf.pst { ag: man.def ; pt: house ; circ[with]: stone }", note: "Человек построил дом из камня (камнем)." },
        { text: "go.pf.pst { ag: i ; circ[together]: friend.def ; circ[to]: forest.def }", note: "Я пошёл с другом в лес." },
        { text: "speak.ipf.pst { ag: teacher.def ; circ[about]: star.pl }", note: "Учитель говорил о звёздах." }
      ]
    },
    {
      id: "links",
      title: "Связки «или» и мостик",
      spec: "§5.2",
      text: "Пульсация — полоса из чередующихся цветов двух полей: «или». Пунктир точек — мостик: ассоциативная связь, «вспоминается», «к слову о».",
      more: ["Альтернатива пишется в скобках через тильду на месте ядра: (run ~ fly). Грамматика за скобками ложится на обе части сразу.", "Мостик слабее любой роли: зависимый мостиком не агенс и не обстоятельство, а то, что пришло на ум рядом с ядром."],
      pairs: [
        { text: "(run ~ fly).ipf.now { ag: bird.def }", note: "Птица бежит или летит." },
        { text: "think.ipf.now { ag: i ; circ: … water }", note: "Я думаю — и вспоминается вода." }
      ]
    },
    {
      id: "carrier",
      title: "Носитель и образчик",
      spec: "§5.8",
      text: "Цвет нельзя назвать — его показывают: образчик (`=red`) — малый прямоугольник в белой рамке, «вот такого цвета». Имена собственные и чужие слова — носитель: белая рамка с надписью и ярлыком (существо, вещь, место).",
      more: ["Каждый тон уже занят категорией: «красная птица» сказала бы «деятельная птица». Поэтому цвет в Хромалангве упоминают, а не употребляют: внутри рамки он ничего не значит.", "Носитель — полное поле: на него ложатся размер, число, роль. Ярлык в углу говорит, чем считать надпись: синий ступени 3 — существо, синий — вещь или произведение, зелёный — место."],
      pairs: [
        { text: "fly.ipf.now { ag: bird { mod: =red } }", note: "Летит красная птица (вот такого цвета)." },
        { text: 'write.pf.pst { ag: "Витгенштейн"@being ; pt: "Трактат"@thing ; circ[in]: "Вена"@place }', note: "Витгенштейн написал «Трактат» в Вене." }
      ]
    },
    {
      id: "feeling",
      title: "Выражение чувства",
      spec: "§3.15",
      text: "Пурпурное слово в высказывании — сообщение о чувстве: «мне грустно». Пурпурная метка у конца строки, без связки, — выражение: «эх…». Метка не меняет смысла, только тон.",
      more: ["Метки: ах! (`joy`), эх… (`sadness`), ой! (`terror`), уф! (`relief`), тьфу! (`anger`), и тонкие: ирония, скепсис, подозрение, пренебрежение, отвращение, изумление, восхищение, торжество, ободрение, смирение, нетерпение, сожаление, любопытство.", "Ирреалис с меткой сожаления — «если бы!»; повеление с ободрением — «ну же, давай»."],
      pairs: [
        { text: "sadness.now { ag: i }", note: "Мне грустно (сообщение)." },
        { text: "go.pf.pst { ag: friend.def } ‹sadness›", note: "Друг ушёл — эх… (выражение)." },
        { text: "think.pf.pst { ag: i } ‹irony›", note: "Ну конечно, я так и думал (с иронией)." },
        { text: "stay.pf.irr.pst { ag: friend.def } ‹regret›", note: "Если бы друг остался!" }
      ]
    },
    {
      id: "registers",
      title: "Все регистры речи",
      spec: "§5.5.1",
      text: "Простая рамка — пересказ. Сплошная с хвостиком — прямая речь, волнистая — мысль, две дуги по бокам — вставка, пунктирная — пример.",
      more: ["Внутри прямой речи и мысли «я» и время отсчитываются от говорящего, а не от автора текста.", "В рамке примера может стоять одно поле: «например, лисы»."],
      pairs: [
        { text: "think.pf.pst { ag: man.def ; pt: @think(go.fut { ag: i }) }", note: "Человек подумал: «Пойду»." },
        { text: "fly.ipf.now { ag: bird.pl ; circ: @aside(be.now { ag: morning }) }", note: "Птицы летят — а утро уже наступило." },
        { text: "fear.hab { ag: animal.pl ; pt: fire ; circ: @eg(fox.pl) }", note: "Звери, например лисы, боятся огня." }
      ]
    },
    {
      id: "embed",
      title: "Вложение и регистр речи",
      spec: "§5.5",
      text: "Вложенное высказывание — в рамке на своём месте. Рисунок рамки говорит, чьими словами оно сказано: простая — пересказ, сплошная с хвостиком — прямая речь, волнистая — мысль.",
      more: ["Пропущенный участник вложения — тот, к кому вложение прикреплено: «человек, который видел птицу» — агенс «видеть» и есть человек.", "Регистр речи — не эвиденциальность. Просвет говорит, откуда знание (со слов); рамка прямой речи — как это передано (дословно)."],
      pairs: [
        { text: "speak.pf.pst { ag: man.def ; pt: @(fly.ipf.now { ag: bird }) }", note: "Человек сказал, что птица летит (пересказ)." },
        { text: "speak.pf.pst { ag: man.def ; pt: @say(fly.ipf.now { ag: bird }) }", note: "Человек сказал: «Птица летит» (дословно)." }
      ]
    },
    {
      id: "text",
      title: "Текст: шов и союз",
      spec: "§5.6",
      text: "Высказывания стоят одно под другим через шов. Союз садится на шов; шов без союза — просто «потом». Сочинение внутри строки — вертикальный шов.",
      more: ["Порядок полей на листе ничего не значит, кроме сторон и удалений. Порядок строк — значит: текст читается сверху вниз, а на ленте шов без союза читается «потом»."],
      pairs: [
        { text: "run.ipf.now { ag: i }\n⟨cause⟩\nfear.ipf.now { ag: i }", note: "Я бегу, потому что боюсь." },
        { text: "be.pf.pot.fut { ag: rain }\n⟨if⟩\nstay.pf.pot.fut { ag: i ; circ: home.def }", note: "Если будет дождь, я останусь дома." }
      ]
    },
    {
      id: "focus",
      title: "Фокус и касание",
      spec: "§5.9, §5.10",
      text: "Фокус — участник заходит внахлёст на ядро: «именно его». Касание — участник один на два высказывания: второе ядро касается его контуром, связки нет.",
      more: ["Фокус — «именно это»: поле заходит внахлёст на ядро. На высказывание фокус один, и стоит он не на ядре.", "Касание — один участник на два высказывания: «я бегу и (я) боюсь». Связки нет, контуры соприкасаются; на ленте — лигатурная дуга."],
      pairs: [
        { text: "see.pf.pst { ag: i ; pt: fox.def }", note: "Я видел лису." },
        { text: "see.pf.pst { ag: i ; pt: fox.def.foc }", note: "Это лису я видел." },
        { text: "run.ipf.now { ag: i$a } | fear.ipf.now { ag: $a }", note: "Я бегу и боюсь: «я» одно, второе ядро его касается." }
      ]
    }
  ];
  var LADDER = [
    { field: "bird", add: "слово", note: "птица" },
    { field: "bird.def", add: "+ def · размер", note: "эта птица" },
    { field: "bird.pl.def", add: "+ pl · фактура", note: "эти птицы" },
    { field: "bird.pl.joint.def", add: "+ joint · ячейки сомкнуты", note: "эта стая" },
    { field: "bird.pl.joint.def.con", add: "+ con · темнее", note: "вот эта стая, перед глазами" },
    { field: "bird.pl.joint.def.con.dub", add: "+ dub · бледнее", note: "то ли стая, то ли нет" },
    { field: "bird.pl.joint.def.con.dub.rep", add: "+ rep · просвет", note: "— говорят, что была стая" },
    { field: "bird.pl.joint.def.con.rpv", add: "rpv вместо dub, rep", note: "стая, которую воображаешь" }
  ];
  var LIMITS = [
    { text: "see.now { ag: bird.pst }", why: "Время — только у ядра: полоса поперёк ядра, а не любого поля." },
    { text: "see.now { ag: bird.pf }", why: "Вид и фаза — кромка процессов; у сущности кромка вида не значит." },
    { text: "fly.now { ag: bird.apart }", why: "Отделённость и сходство — только при du, pc, pl: одному не от кого отделяться." },
    { text: "see.pf.pst { ag: i.foc ; pt: fox.foc }", why: "Фокус один на высказывание." },
    { text: "fly.now { ag: $a }", why: "Отсылка раньше привязки: касаться ещё нечего." },
    { text: "see { ag: bird.m3 }", why: "Мера — только у качеств: птица не бывает «на мере 3»." },
    { text: ":alg:thr go { ag: bird }", why: "Санкция у высказывания одна." }
  ];

  // src/data/intro.js
  var SPEC_URL = "https://github.com/Ranatar/Synthesises-of-concepts/blob/main/essays/chromalang_system.md";
  var INTRO = [
    {
      id: "what",
      title: "Что такое Хромалангва",
      paras: [
        "Хромалангва — язык, на котором пишут цветом и плоскостью. Слово в ней — цветовое поле, высказывание — лист, на котором поля стоят вокруг ядра и связаны связками. Звука у языка нет: его читают глазами, как читают карту или герб.",
        "Задача у языка тройная. Первая — **сказать больше, чем говорит речь**. Естественный язык оставляет догадке, откуда говорящий знает, насколько он уверен, какого рода его утверждение, устроено ли множество как роща или как чаща. В Хромалангве у каждого из этих различий есть свой видимый признак, и опустить его можно только явно.",
        "Вторая — **строгость**. Каждый канал поля — тон, светлота, насыщенность, силуэт, кромка, фактура, размер — значит одно, и одно значение пишется одним каналом. Поэтому значение целого выводится из значений частей, а не угадывается.",
        "Третья — **честность перед глазом**. Цвета заданы в перцептивном пространстве OKLab, различимость меряется в нём же. Чего глаз не различает, того язык не может сказать; а то, что глаз различает только рядом с образцом, язык подкрепляет формой — наклоном, зоной, линейкой."
      ]
    },
    {
      id: "how",
      title: "Как это устроено",
      paras: [
        "Поле устроено как матрица. Тон тела — род понятия (процесс, отношение, качество, место, коммуникация, сущность, время, аффект). Силуэт и слои — какое именно слово. Светлота — насколько отвлечённо оно взято, насыщенность — насколько оно действительно. Кромка — вид и ритм действия, фактура — сколько и как устроено множество, размер — определённость, распределение цвета — лицо, способ явления — откуда знание. Каналы независимы, и один взгляд читает их все сразу.",
        "Лист — это синтаксис. Сторона от ядра — роль: запад — кто делает, восток — над кем, север — какой и как, юг — где и когда. Связка — тип зависимости, рамка — вложенное высказывание, шов — граница высказываний. Отношения («над», «потому что») не занимают стороны, а садятся на связку между тем, что связывают.",
        "Вот одно высказывание по частям: «Эта старая чаща, вероятно, снова вырастет — так и будем считать, пока не доказано обратное»."
      ],
      example: {
        text: "W2:ipu grow.pf.fut { ag: tree.pl.joint.def { mod: old } ; circ: again }",
        parts: [
          ["красное поле-столп с зелёной вкладкой в середине", "ядро: процесс «расти»"],
          ["резкая кромка", "совершенный вид: вырастет, а не будет расти"],
          ["фиолетовая полоса поперёк, клонящаяся вперёд", "будущее время"],
          ["светлый диск над ядром", "утверждение, достоверность «вероятно»"],
          ["разомкнутая обводка диска", "санкция: презумпция — верно, пока не опровергнуто"],
          ["синее поле-ветвь на западе", "агенс: дерево"],
          ["мозаика из одинаковых сомкнутых ячеек, крупное поле", "много, соединённые, «эти» — чаща"],
          ["жёлтый круг над деревом с линейкой на 7 из 9", "давность на мере 7 — «старые»"],
          ["фиолетовая волна на юге", "обстоятельство: «снова»"]
        ]
      }
    },
    {
      id: "explicit",
      title: "Что язык говорит явно",
      paras: [
        "Фраза естественного языка бывает правильной и при этом неясной. Неясность сидит не в словах, а в их отношениях и в намерении говорящего, и разрешает её только контекст. Хромалангва устроена так, чтобы этого не было: то, что речь оставляет догадке, на листе нарисовано."
      ],
      cases: [
        { ru: "«Птица упала с дерева» — сама сорвалась или её сбили?", variants: [
          ["fall.pf.pst { ag: bird.def ; circ[from]: tree }", "птица на западе: сама — агенс"],
          ["fall.pf.pst { pt: bird.def ; circ[from]: tree }", "птица на востоке: с ней это случилось — пациенс"]
        ] },
        { ru: "«Лиса ушла» — видел сам, слышал от других или заключаю по следам?", variants: [
          ["leave.pf.pst { ag: fox.def }", "матовое ядро: видел сам"],
          ["leave.pf.pst.rep { ag: fox.def }", "просвет: со слов"],
          ["leave.pf.pst.inf { ag: fox.def }", "перелив: судя по всему"]
        ] },
        { ru: "«Человек не видел друга» — что именно отрицается?", variants: [
          ["see.pf.pst { ag: man.def ; pt: friend+ant }", "чёрные вкрапления: видел врага"],
          ["see.pf.pst.neg { ag: man.def ; pt: friend }", "чёрный ореол на ядре: не видел"],
          ["B1 see.pf.pst { ag: man.def ; pt: friend }", "чёрный оператор: неверно, что видел"]
        ] },
        { ru: "«У дома лиса» — просто описание, именно лиса или моё мнение?", variants: [
          ["be.now { ag: fox ; circ[near]: home.def }", "просто описание"],
          ["be.now { ag: fox.foc ; circ[near]: home.def }", "фокус: именно лиса"],
          [":alg be.now { ag: fox ; circ[near]: home.def }", "штриховая обводка: по моему мнению"]
        ] }
      ]
    },
    {
      id: "principles",
      title: "Принципы",
      list: [
        "**Каждому каналу — одно значение**; сводка каналов — в спецификации, §2.11.",
        "**Состав, а не смесь.** Слово — тело плюс слои, видимые раздельно. Краски не смешиваются: смесь необратима и не читается обратно.",
        "**Неразличимое несказуемо, но показуемо.** Цвет нельзя назвать, потому что каждый цвет уже что-то значит; его можно только показать образчиком.",
        "**Шкала вместо пары, стороны вместо пары.** «Холодный» и «горячий» — одна теплота на разной мере; «давать» и «брать» — одна передача с двух концов.",
        "**Форма подкрепляет цвет.** Где цвет опознаётся только рядом с образцом, у канала есть геометрический двойник; поэтому язык читается и в гравюре, и скорописью, и глазом дихромата."
      ]
    },
    {
      id: "sources",
      title: "Откуда язык",
      paras: [
        "Хромалангва 1.0 была цветовым шифром: признаки складывались в одном поле, каналы значили то одно, то другое. Версия 2.0 пересобрала язык с нуля: восемь корней в OKLab, состав вместо смеси, по одному значению на канал. Версии 2.1–2.7 добавили грамматику, числа, письмо и словарные правила; журнал — в начале спецификации.",
        "Источники вдохновения — языки Джона Кихады: Новый Ифкуиль (цветовые корни, спецификация, конфигурация, протяжённость, фаза, речевой акт), его предшественник 2011 года (шкалы, встречные основы, санкция, правило обобщения) и письмо Илакша (переворот, наслоение, касание, скоропись). Хромалангва не перевод этих языков в цвет: из них взяты различения, а выражение у Хромалангвы своё — плоскость, свет и форма.",
        "Бесцветное письмо — гравюра — следует геральдической штриховке, как у родственного языка камней Камена. Различие «сказать — показать» идёт от Витгенштейна: то, что может быть показано, не может быть сказано (ЛФТ 4.1212), и цвет в Хромалангве именно таков."
      ]
    },
    {
      id: "page",
      title: "Как устроена эта страница",
      list: [
        "**Холст** — сборка листа: лоток слов слева, лист в середине, паспорт с записью, описью, глоссом и подстрочником справа. Вид — лист или лента, письмо — цвет, гравюра или скоропись.",
        "**Грамматика** — каждая категория со всеми значениями рядом, синтаксис парами, совмещение и запреты.",
        "**Словарь** и **Словообразование** — слова и правила, по которым из слов делают новые.",
        "**Образцы** — примеры из спецификации; **Нейтрализации** и **Глаза** — что язык теряет в бледных клетках и в чужих глазах; **Диалекты** — что можно менять, не меняя смысла; **Загадки** — упражнения в чтении.",
        "Полный текст языка — **спецификация** в репозитории Synthesises-of-concepts; у разделов грамматики есть ссылки на её параграфы."
      ]
    }
  ];

  // src/data/spec-anchors.js
  var SPEC_ANCHORS = { "0": "0-метатекст", "1": "1-фонология-цвет-каким-его-видят", "2": "2-анатомия-поля", "3": "3-грамматические-категории", "4": "4-словообразование", "5": "5-синтаксис", "6": "6-запись", "7": "7-чтение", "8": "8-словарь", "9": "9-образцы", "10": "10-диалекты-и-регистры", "11": "11-линейная-форма-и-скоропись-25", "Введение": "введение", "0.1": "01-предмет", "0.2": "02-почему-понадобилась-ревизия", "0.3": "03-принципы-20", "0.4": "04-единицы", "1.1": "11-пространство", "1.2": "12-лист-и-камертон", "1.3": "13-восемь-корней", "1.4": "14-три-ступени", "1.5": "15-ахроматические-корни", "1.6": "16-решётка-светлота--хрома", "1.7": "17-пороги", "1.8": "18-слой--в-собственной-светлоте", "1.9": "19-бесцветное-письмо-гравюра", "2.1": "21-тело", "2.2": "22-слои", "2.3": "23-силуэт", "2.4": "24-кромка", "2.5": "25-фактура", "2.6": "26-размер", "2.7": "27-распределение", "2.8": "28-способ-явления", "2.9": "29-полнота", "2.10": "210-протяжённость", "2.11": "211-сводка-каналов", "3.1": "31-категория-слова", "3.2": "32-абстрактность", "3.3": "33-модальность", "3.4": "34-время", "3.5": "35-вид-и-фаза", "3.6": "36-число-и-конфигурация", "3.7": "37-определённость", "3.8": "38-лицо", "3.9": "39-эвиденциальность", "3.10": "310-отрицание-три-области", "3.11": "311-речевой-акт-и-достоверность", "3.12": "312-залог", "3.13": "313-спецификация-суть-и-облик", "3.14": "314-протяжённость", "3.15": "315-выражение-чувства", "3.16": "316-сущность-представляемое", "3.17": "317-мера-шкала-вместо-пары-26", "3.18": "318-санкция-какого-рода-истинность-26", "3.19": "319-принадлежность-27", "3.20": "320-контекст-27", "4.1": "41-правила", "4.2": "42-производные-и-сращения", "4.3": "43-сращение", "4.4": "44-числа", "4.5": "45-встречные-основы-26", "4.6": "46-обозначение-и-версия-27", "5.1": "51-ядро-и-стороны", "5.2": "52-связки", "5.3": "53-отношения-садятся-на-связки", "5.4": "54-операторы", "5.5": "55-вложение", "5.5.1": "551-регистр-речи", "5.6": "56-текст", "5.7": "57-порядок-чтения-строки", "5.8": "58-образчик-и-носитель", "5.9": "59-фокус-наслоение", "5.10": "510-касание-общий-участник", "5.11": "511-владение-связка-охват-27", "5.12": "512-без-связки-27", "6.1": "61-формула-слова", "6.2": "62-запись-высказывания", "6.3": "63-теги", "6.4": "64-опись", "8.1": "81-как-собран", "8.2": "82-шкалы-встречные-стороны-обобщение-26", "8.3": "83-статьи", "9.1": "91-простые-предложения", "9.2": "92-обстоятельства", "9.3": "93-сложные-предложения", "9.4": "94-вопрос-и-отрицание", "9.5": "95-залоги", "9.6": "96-связный-текст-утро-в-лесу", "9.7": "97-средства-21", "9.8": "98-средства-22", "9.9": "99-средства-23", "9.10": "910-средства-24", "9.11": "911-параллели-с-каменой", "11.1": "111-лента", "11.2": "112-скоропись-откуда-она", "11.3": "113-скоропись-остальные-каналы", "11.4": "114-почему-знаки-ленты-не-налегают-друг-на-друга", "A": "приложение-a-нейтрализации", "B": "приложение-b-что-изменилось-против-10", "C": "приложение-c-новый-ифкуиль", "D": "приложение-d-шпаргалка" };

  // src/ui/intro.js
  var el4 = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  function rich(text) {
    const p = document.createDocumentFragment();
    for (const part of text.split(/(\*\*[^*]+\*\*|`[^`]+`)/)) {
      if (!part) continue;
      if (part.startsWith("**")) p.append(el4("b", null, part.slice(2, -2)));
      else if (part.startsWith("`")) p.append(el4("code", null, part.slice(1, -1)));
      else p.append(specRefs(part));
    }
    return p;
  }
  function specLink(ref) {
    const n = ref.replace(/^§/, "").trim();
    const a = el4("a", "speclink", ref.trim());
    a.href = SPEC_URL + (SPEC_ANCHORS[n] ? "#" + SPEC_ANCHORS[n] : "");
    a.target = "_blank";
    a.rel = "noopener";
    a.title = "Открыть параграф спецификации";
    return a;
  }
  function specRefs(text) {
    const f = document.createDocumentFragment();
    text.split(/(§\d+(?:\.\d+)*)/).forEach((x) => {
      if (/^§\d/.test(x)) f.append(specLink(x));
      else if (x) f.append(document.createTextNode(x));
    });
    return f;
  }
  function renderIntro(host, ctx) {
    host.innerHTML = "";
    const box = el4("div", "doc-page intro");
    const head = el4("div", "intro-head");
    head.append(el4("h2", null, "Хромалангва"));
    head.append(el4("p", "dim", "Язык цветовых полей на плоскости. Введение — то же, что открывает спецификацию."));
    const bb = el4("div", "btnrow");
    const go = el4("button", "primary", "Открыть холст");
    go.onclick = () => ctx.setMode("canvas");
    const gr = el4("button", null, "Грамматика");
    gr.onclick = () => ctx.setMode("grammar");
    const sp = el4("a", "btnlink", "Спецификация ↗");
    sp.href = SPEC_URL + (SPEC_ANCHORS["Введение"] ? "#" + SPEC_ANCHORS["Введение"] : "");
    sp.target = "_blank";
    sp.rel = "noopener";
    bb.append(go, gr, sp);
    head.append(bb);
    box.append(head);
    for (const s of INTRO) {
      const h = el4("h3", null, s.title);
      h.id = "i-" + s.id;
      box.append(h);
      for (const p of s.paras || []) {
        const e = el4("p");
        e.append(rich(p));
        box.append(e);
      }
      if (s.list) {
        const ul = el4("ul");
        for (const x of s.list) {
          const li = el4("li");
          li.append(rich(x));
          ul.append(li);
        }
        box.append(ul);
      }
      if (s.example) {
        const wrap3 = el4("div", "intro-ex");
        const c = sheetCanvas(s.example.text, 460, 340, { maxK: 1.2, autoH: true, maxH: 460 });
        c.title = "Открыть на холсте";
        c.style.cursor = "pointer";
        c.onclick = () => ctx.toCanvas(s.example.text, true);
        wrap3.append(c);
        const t = el4("table", "gsum");
        t.innerHTML = "<tr><th>Что видно</th><th>Что значит</th></tr>";
        for (const [a, b] of s.example.parts) {
          const r = el4("tr");
          r.append(el4("td", null, a), el4("td", null, b));
          t.append(r);
        }
        const side = el4("div");
        side.append(el4("p", "mono small", s.example.text), t);
        wrap3.append(side);
        box.append(wrap3);
      }
      if (s.cases) {
        for (const cs of s.cases) {
          box.append(el4("p", "case-q", cs.ru));
          const g = el4("div", "samples");
          for (const [text, note] of cs.variants) {
            const c = el4("div", "scard");
            c.append(el4("b", null, note));
            const cv = sheetCanvas(text, 300, 150, { maxK: 0.6 });
            cv.style.cursor = "pointer";
            cv.title = "Открыть на холсте";
            cv.onclick = () => ctx.toCanvas(text, true);
            c.append(cv, el4("p", "mono small", text));
            const P2 = processText(text);
            if (P2.interlinear) c.append(el4("p", "tr small", P2.interlinear));
            g.append(c);
          }
          box.append(g);
        }
      }
    }
    host.append(box);
  }

  // src/ui/grammar.js
  var el5 = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  var CAT_NAME2 = { num: "число", sep: "отделённость", sim: "сходство", def: "определённость", person: "лицо", row: "абстрактность", spec: "спецификация", ess: "сущность", aspect: "вид", phase: "фаза", ext: "протяжённость", mod: "модальность", tense: "время", evid: "эвиденциальность", neg: "отрицание", voice: "залог", foc: "фокус" };
  function fieldCard(v, ctx) {
    const c = el5("button", "gcard");
    c.title = "Открыть на холсте";
    c.append(swatch(v.field, 84));
    c.append(el5("code", null, v.field));
    c.append(el5("b", null, v.label));
    c.append(el5("i", null, v.note));
    const P2 = processText(v.field);
    if (P2.gloss) c.append(el5("small", "mono", P2.gloss));
    c.onclick = () => ctx.toCanvas(v.field, true);
    return c;
  }
  function sentenceCard(v, ctx) {
    const c = el5("div", "scard");
    c.append(el5("b", null, v.note));
    c.append(sheetCanvas(v.text, 300, 180, { maxK: 0.7 }));
    c.append(el5("p", "mono small", v.text));
    const P2 = processText(v.text);
    if (P2.interlinear) c.append(el5("p", "tr small", P2.interlinear));
    const b = el5("button", null, "на холст");
    b.onclick = () => ctx.toCanvas(v.text, true);
    const row = el5("div", "btnrow");
    row.append(b);
    c.append(row);
    return c;
  }
  function more(box, s) {
    if (!s.more || !s.more.length) return;
    const d = el5("details", "gmore");
    d.append(el5("summary", null, "Подробнее: тонкости и с чем не путать"));
    for (const p of s.more) {
      const e = el5("p");
      e.append(rich(p));
      d.append(e);
    }
    box.append(d);
  }
  function renderGrammar(host, ctx) {
    host.innerHTML = "";
    const box = el5("div", "doc-page grammar");
    box.append(el5("h2", null, "Грамматика"));
    {
      const p = el5("p", "dim small");
      p.append("Начало — во вкладке «О языке»; полный текст — ");
      const a = el5("a", null, "спецификация");
      a.href = SPEC_URL;
      a.target = "_blank";
      a.rel = "noopener";
      p.append(a, ". Номера параграфов у заголовков ведут в неё.");
      box.append(p);
    }
    box.append(el5("p", null, "Каждая грамматическая категория пишется своим каналом поля, и ни один канал не повторяется (§2.11). Поэтому признаки складываются без конфликта: число не мешает времени, лицо — модальности. Синтаксис пишется расположением: стороной от ядра, связкой, рамкой, швом. Ниже — каждый канал со всеми значениями рядом, затем синтаксис парами, где смысл меняется от одной перемены, затем совмещение и запреты. Любой пример открывается на холсте щелчком; письмо (цвет, гравюра, скоропись) и вид (лист, лента) переключаются вверху."));
    const toc = el5("nav", "gtoc");
    const add = (id, t2) => {
      const a = el5("a", null, t2);
      a.href = "#g-" + id;
      a.onclick = (e) => {
        e.preventDefault();
        host.querySelector("#g-" + id).scrollIntoView({ behavior: "smooth" });
      };
      toc.append(a);
    };
    add("summary", "Сводка каналов");
    FIELD_PART.forEach((s) => add(s.id, s.title));
    SENTENCE_PART.forEach((s) => add(s.id, s.title));
    add("ladder", "Совмещение");
    add("order", "Порядок в записи");
    add("limits", "Что не совмещается");
    add("reading", "Как читать");
    box.append(toc);
    const h = el5("h3", null, "Сводка каналов поля");
    h.id = "g-summary";
    box.append(h);
    const t = el5("table", "gsum");
    t.innerHTML = "<tr><th>Категория</th><th>Канал</th><th>У каких полей</th><th>§</th></tr>";
    for (const s of FIELD_PART) {
      const r = el5("tr");
      for (const x of [s.title, s.channel, s.where, s.spec]) r.append(el5("td", null, x));
      t.append(r);
    }
    box.append(t);
    box.append(el5("h2", null, "Поле: что несёт одно слово"));
    for (const s of FIELD_PART) {
      const hh = el5("h3", null, s.title + " ");
      hh.id = "g-" + s.id;
      {
        const sp = el5("span", "dim small");
        sp.append(specRefs(s.spec));
        hh.append(sp);
      }
      box.append(hh);
      box.append(el5("p", "dim small", "Канал: " + s.channel + ". " + s.where[0].toUpperCase() + s.where.slice(1) + "."));
      {
        const e = el5("p");
        e.append(rich(s.text));
        box.append(e);
      }
      more(box, s);
      const g = el5("div", "ggrid");
      for (const v of s.values) g.append(fieldCard(v, ctx));
      box.append(g);
    }
    box.append(el5("h2", null, "Высказывание: что несёт расположение"));
    for (const s of SENTENCE_PART) {
      const hh = el5("h3", null, s.title + " ");
      hh.id = "g-" + s.id;
      {
        const sp = el5("span", "dim small");
        sp.append(specRefs(s.spec));
        hh.append(sp);
      }
      box.append(hh);
      {
        const e = el5("p");
        e.append(rich(s.text));
        box.append(e);
      }
      more(box, s);
      const g = el5("div", "samples");
      for (const v of s.pairs) g.append(sentenceCard(v, ctx));
      box.append(g);
    }
    box.append(el5("h2", null, "Как совмещать"));
    const hl = el5("h3", null, "Признак за признаком");
    hl.id = "g-ladder";
    box.append(hl);
    box.append(el5("p", null, "Одно поле, к которому признаки добавляются по одному. Каждый занимает свой канал, остальные каналы не меняются: размер, фактура, светлота, насыщенность, способ явления, силуэт. Смысл складывается так же — из независимых частей."));
    const lad = el5("div", "ggrid ladder");
    LADDER.forEach((v, i) => {
      if (i) lad.append(el5("span", "arrow", "→"));
      lad.append(fieldCard({ field: v.field, label: v.add, note: v.note }, ctx));
    });
    box.append(lad);
    const ho = el5("h3", null, "Порядок в записи");
    ho.id = "g-order";
    box.append(ho);
    box.append(el5("p", null, "В записи признаки идут через точку после слова. Порядок не значит ничего, но запись приводится к одному: так одинаковые поля пишутся одинаково, а глосс читается в том же порядке."));
    const ol = el5("table", "gsum");
    ol.innerHTML = "<tr><th>№</th><th>Категория</th><th>Теги</th><th>Глосс</th></tr>";
    CAT_ORDER.forEach((c, i) => {
      const r = el5("tr");
      for (const x of [String(i + 1), CAT_NAME2[c] || c, TAGS[c].join(" "), TAGS[c].map((g) => TAG_GLOSS[g] || "—").join(" ")]) r.append(el5("td", null, x));
      ol.append(r);
    });
    box.append(ol);
    const hx = el5("h3", null, "Что не совмещается");
    hx.id = "g-limits";
    box.append(hx);
    box.append(el5("p", null, "Каналы независимы, но не каждый канал есть у каждого поля. Проверка языка ловит такие записи и говорит почему; ниже — её собственные замечания."));
    const lim = el5("div", "samples");
    for (const v of LIMITS) {
      const c = el5("div", "scard");
      c.append(el5("p", "mono small", v.text));
      const P2 = processText(v.text);
      for (const p of P2.errors.concat(P2.problems.map((x) => x.text || x))) c.append(el5("p", "bad small", "✗ " + p));
      c.append(el5("p", null, v.why));
      lim.append(c);
    }
    box.append(lim);
    const hr = el5("h3", null, "Как читать");
    hr.id = "g-reading";
    box.append(hr);
    const steps2 = [
      "Лист: есть ли камертон, какой диалект и регистр.",
      "Ядро — поле, в которое сходятся связки; над ним операторы: форма — речевой акт, светлота — достоверность.",
      "Роли — по сторонам от ядра; дальше — по связкам, рамкам и швам.",
      "У каждого поля: тон — категория; силуэт и слои — какое именно слово.",
      "Светлота — абстрактность; насыщенность — модальность (по камертону).",
      "Кромка — вид и фаза; фактура — число; размер — определённость; распределение — лицо.",
      "Способ явления — откуда знание; полоса ядра — время.",
      "Связки и отношения на них; союзы на швах; метка чувства у конца строки.",
      "Глосс, затем перевод. Пошаговое чтение любого листа — в паспорте холста."
    ];
    const o = el5("ol");
    for (const s of steps2) o.append(el5("li", null, s));
    box.append(o);
    host.append(box);
  }

  // src/ui/export.js
  function download(blob2, name2) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob2);
    a.download = name2;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4e3);
  }
  function canvasFor(R, L, scale = 2, margin = 40) {
    const W = Math.ceil((L.bbox.x1 - L.bbox.x0 + 2 * margin) * scale), H = Math.ceil((L.bbox.y1 - L.bbox.y0 + 2 * margin) * scale);
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    return { c, view: fit(L, W, H, margin * scale) };
  }
  function exportPng(R, opt = {}) {
    const L = layout(R, opt.layout || {});
    const { c, view } = canvasFor(R, L);
    drawSheet(c.getContext("2d"), R, L, { still: true, view, theme: opt.theme, cache: spriteCache() });
    return new Promise((res) => c.toBlob((b) => {
      if (!opt.noDownload) download(b, "chromalangva.png");
      res(b);
    }, "image/png"));
  }
  function schemaSvg(R, opt = {}) {
    const L = layout(R, opt.layout || {});
    const hex = palette(null);
    const eng = opt.theme === "engraving";
    const ink = eng ? "#1a1410" : "#d8d6cc";
    const m = 30, x0 = L.bbox.x0 - m, y0 = L.bbox.y0 - m, W = L.bbox.x1 - L.bbox.x0 + 2 * m, H = L.bbox.y1 - L.bbox.y0 + 2 * m;
    const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
    const out = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0.toFixed(1)} ${y0.toFixed(1)} ${W.toFixed(1)} ${H.toFixed(1)}" width="${Math.round(W)}" height="${Math.round(H)}" font-family="PT Sans, sans-serif">`];
    out.push(`<rect x="${x0}" y="${y0}" width="${W}" height="${H}" fill="${eng ? "#f4efe2" : hex(sheetLch())}"/>`);
    for (const f of L.frames) out.push(`<rect x="${f.x0}" y="${f.y0}" width="${f.x1 - f.x0}" height="${f.y1 - f.y0}" rx="10" fill="none" stroke="${ink}" stroke-width="1.2"${f.register === "eg" ? ' stroke-dasharray="6 5"' : ""}/>`);
    for (const s of L.seams) out.push(`<line x1="${s.x0}" y1="${s.y0}" x2="${s.x1}" y2="${s.y1}" stroke="${ink}" stroke-width="1.6"/>`);
    const byId = new Map(R.fields.map((f) => [f.id, f]));
    for (const l of L.links) {
      const a = byId.get(l.from);
      const col = eng ? ink : a && a.body ? hex(a.body) : ink;
      const dash = l.type === "bridge" ? ' stroke-dasharray="2 6" stroke-linecap="round"' : l.role === "alt" ? ' stroke-dasharray="8 6"' : "";
      out.push(`<line x1="${l.x1.toFixed(1)}" y1="${l.y1.toFixed(1)}" x2="${l.x2.toFixed(1)}" y2="${l.y2.toFixed(1)}" stroke="${col}" stroke-width="${l.type === "spiral" ? 2 : 4}"${dash}/>`);
      if (l.type === "embrace" && L.fields[l.from]) {
        const q = L.fields[l.from];
        out.push(`<circle cx="${q.x.toFixed(1)}" cy="${q.y.toFixed(1)}" r="${(q.r * 0.95 + 9).toFixed(1)}" fill="none" stroke="${col}" stroke-width="3"/>`);
      }
      const mx = (l.x1 + l.x2) / 2, my = (l.y1 + l.y2) / 2;
      const label = (ROLE_GLOSS[l.role] || "") + (l.val ? " · " + l.val : "") + (l.relWord ? " [" + lemma(l.relWord).replace(/\./g, " ") + "]" : "");
      if (label) out.push(`<text x="${mx.toFixed(1)}" y="${(my - 6).toFixed(1)}" font-size="10" text-anchor="middle" fill="${ink}">${esc(label)}</text>`);
    }
    for (const f of R.fields) {
      const p = L.fields[f.id];
      const fill = eng ? "#fbf7ee" : f.body ? hex(f.body) : f.lch ? hex(f.lch) : "none";
      const sw = f.core ? 2.4 : 1.2;
      if (p.hw > p.hh * 1.3) out.push(`<rect x="${(p.x - p.hw).toFixed(1)}" y="${(p.y - p.hh).toFixed(1)}" width="${(2 * p.hw).toFixed(1)}" height="${(2 * p.hh).toFixed(1)}" rx="${p.hh.toFixed(1)}" fill="${fill}" stroke="${ink}" stroke-width="${sw}"/>`);
      else out.push(`<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${(p.r * 0.9).toFixed(1)}" fill="${fill}" stroke="${ink}" stroke-width="${sw}"${f.gap ? ' stroke-dasharray="4 4"' : ""}/>`);
      const name2 = f.word ? lemma(f.word).replace(/\./g, " ") : f.numeral ? String(f.numeral.value) : f.carrier ? f.carrier.text : f.gap ? "?" : f.swatch ? "=" + f.swatch : "";
      out.push(`<text x="${p.x.toFixed(1)}" y="${(p.y + p.hh + 13).toFixed(1)}" font-size="11" text-anchor="middle" fill="${ink}">${esc(name2)}</text>`);
    }
    for (const o of L.ops) out.push(`<circle cx="${o.x}" cy="${o.y}" r="${o.r}" fill="${o.illoc === "ver" ? "none" : hex([o.tone.L, 0, 0])}" stroke="${hex([o.tone.L, 0, 0])}" stroke-width="${o.illoc === "ver" ? 5 : 1}"/>`);
    out.push("</svg>");
    const svg = out.join("\n");
    if (!opt.noDownload) download(new Blob([svg], { type: "image/svg+xml" }), "chromalangva-schema.svg");
    return svg;
  }
  function exportWebm(R, opt = {}) {
    const L = layout(R, opt.layout || {});
    const { c, view } = canvasFor(R, L, 1.5);
    c.style.position = "fixed";
    c.style.left = "-99999px";
    document.body.append(c);
    const ctx = c.getContext("2d");
    const cache2 = spriteCache();
    const seconds = opt.seconds || 4;
    const stream = c.captureStream(30);
    const type = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"].find((t) => window.MediaRecorder && MediaRecorder.isTypeSupported(t));
    if (!type) {
      c.remove();
      return Promise.reject(new Error("запись видео в этом браузере недоступна"));
    }
    const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 4e6 });
    const chunks = [];
    rec.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    return new Promise((res) => {
      const t0 = performance.now();
      rec.onstop = () => {
        c.remove();
        const b = new Blob(chunks, { type: "video/webm" });
        if (!opt.noDownload) download(b, "chromalangva.webm");
        res(b);
      };
      rec.start(250);
      const frame2 = () => {
        const t = (performance.now() - t0) / 1e3;
        drawSheet(ctx, R, L, { view, t, cache: cache2, theme: opt.theme === "engraving" || opt.theme === "ink" || opt.theme === "pencil" ? "night" : opt.theme });
        if (t < seconds) requestAnimationFrame(frame2);
        else rec.stop();
      };
      frame2();
    });
  }

  // src/ui/main.js
  var $ = (id) => document.getElementById(id);
  var P = null;
  var dragItem = null;
  var act = {
    gram: (addr, cat, val) => edit((t) => {
      setGram(t, addr, cat, val);
      return addr;
    }),
    deriv: (addr, d) => edit((t) => {
      toggleDeriv(t, addr, d);
      return addr;
    }),
    dep: (addr, patch) => edit((t) => {
      setDep(t, addr, patch);
      return addr;
    }),
    wrap: (addr) => edit((t) => wrapClause(t, addr)),
    unwrap: (addr) => edit((t) => unwrapClause(t, addr)),
    ops: (addr, ops) => edit((t) => {
      setOps(t, addr, ops);
      return addr;
    }),
    expr: (line2, mag) => edit((t) => {
      setExpr(t, line2, mag);
    }),
    seam: (i, c) => edit((t) => {
      setSeam(t, i, c);
      return { seam: i };
    }),
    frame: (patch) => edit((t) => {
      setFrame(t, patch);
    }),
    remove: (addr) => edit((t) => {
      remove(t, addr);
      return null;
    }),
    contact: (addr, target) => edit((t) => makeContact(t, addr, target)),
    coordinate: (line2) => edit((t) => addCoordinate(t, line2, newField({ kind: "gap" }))),
    newline: () => edit((t) => addLine(t, newField({ kind: "gap" })))
  };
  function fieldFrom(item) {
    if (!item.text) return fieldOf(item.id);
    const h = parse(item.text).lines[0].clauses[0].head;
    h.deps = [];
    return h;
  }
  function place(item, tg) {
    const w = lookup(item.id);
    const root = w ? w.body.root : null;
    edit((t) => {
      if (tg.kind === "onto") {
        const e = find(t, tg.addr);
        if (root === "orn" && e && e.dep) {
          setDep(t, tg.addr, { rel: item.id });
          return tg.addr;
        }
        if (item.text) {
          const f = fieldFrom(item);
          setLex(t, tg.addr, f.lex);
          e.node.deriv = f.deriv;
          Object.assign(e.node.gram, f.gram);
          return tg.addr;
        }
        setLex(t, tg.addr, lexOf(item.id));
        return tg.addr;
      }
      if (tg.kind === "seam") {
        if (root === "orn") setSeam(t, tg.index, item.id);
        return { seam: tg.index };
      }
      if (tg.kind === "dep") {
        const clause2 = tg.role === "rel" || root === "red" && tg.role === "caus";
        const head = find(t, tg.addr);
        if (head && head.node.lex.kind === "gap" && head.core && !head.node.deps.length && !clause2) {
          setLex(t, tg.addr, fieldFrom(item).lex);
          return tg.addr;
        }
        return addDep(t, tg.addr, tg.role, fieldFrom(item), { clause: clause2 });
      }
      const w0 = walk(t);
      if (w0.length === 1 && w0[0].node.lex.kind === "gap") {
        const f = fieldFrom(item);
        t.lines[0].clauses[0].head = f;
        return "0.0";
      }
      return addLine(t, fieldFrom(item));
    });
  }
  function pick2(item) {
    const sel = state.sel;
    if (typeof sel === "string") return place(item, { kind: "onto", addr: sel });
    if (sel && sel.seam != null) return place(item, { kind: "seam", index: sel.seam });
    const t = parse(state.text);
    const w0 = walk(t);
    const gap = w0.find((e) => e.node.lex.kind === "gap");
    if (gap) return place(item, { kind: "onto", addr: gap.addr });
    const w = item.text ? null : lookup(item.id);
    const core = w0.find((e) => e.core && !e.embedded);
    const root = w ? w.body.root : "blu";
    const role = { blu: core.node.deps.some((d) => d.role === "ag") ? "pt" : "ag", yel: "mod", grn: "circ", vio: "circ", cyn: "pt", mag: "mod", orn: "circ", red: "pt" }[root] || "pt";
    place(item, { kind: "dep", addr: core.addr, role, core: true });
  }
  function moveField(addr, tg) {
    if (tg.kind !== "dep") return;
    const sheet = window.__chroma.sheet;
    edit((t) => {
      const d = depEntry(t, addr);
      if (!d) return addr;
      if (d.ownerAddr === tg.addr) {
        if (d.dep.role === tg.role) {
          const sibs = d.owner.deps.map((x, k) => ({ x, k })).filter((o) => o.x.role === tg.role && o.k !== d.index);
          if (!sibs.length || tg.angle == null) return addr;
          const { L: Lt, R: Rt } = sheet.layoutInfo();
          const head = Lt.fields[Rt.fields.find((f) => addrOfNode(t, f.node) === tg.addr)?.id];
          if (!head) return addr;
          const angOf = (o) => {
            const f = Rt.fields.find((ff) => ff.node === (o.x.item.type === "clause" ? o.x.item.head : o.x.item));
            const q = f && Lt.fields[f.id];
            return q ? Math.atan2(q.y - head.y, q.x - head.x) : 0;
          };
          const rel = (a) => Math.atan2(Math.sin(a - tg.axis), Math.cos(a - tg.axis));
          const before = sibs.filter((o) => rel(angOf(o)) < rel(tg.angle)).length;
          const firstIdx = Math.min(...sibs.map((o) => o.k), d.index);
          return moveDep(t, addr, firstIdx + before);
        }
        if (tg.role === "rel" && d.dep.item.type !== "clause") {
          setDep(t, addr, { role: "rel" });
          return wrapClause(t, addr);
        }
        setDep(t, addr, { role: tg.role });
        return addr;
      }
      return reparent(t, addr, tg.addr, tg.role);
    });
  }
  function cycleLink(addr) {
    if (!addr) return;
    edit((t) => {
      const d = depEntry(t, addr);
      if (!d) return addr;
      if (d.dep.item.type === "clause") {
        const R = [null, "say", "think", "aside", "eg"];
        setDep(t, addr, { register: R[(R.indexOf(d.dep.register || null) + 1) % R.length] });
      } else setDep(t, addr, { link: d.dep.link === "bridge" ? "stretch" : "bridge" });
      return addr;
    });
  }
  function boot() {
    const sheet = createSheetView($("board"), {
      motion: () => state.motion,
      schema: () => state.schema,
      selected: () => state.sel,
      theme: () => state.theme,
      view: () => state.view,
      select: (a) => select(a),
      dragging: () => dragItem,
      drop: (item, tg) => place(item, tg),
      moveField,
      cycleLink
    });
    createTray($("tray"), { pick: pick2, dragStart: (it) => {
      dragItem = it;
    }, dragEnd: () => {
      dragItem = null;
    } });
    const passport = createPassport($("passport"), {
      typed: (txt) => {
        const r = processText(txt);
        if (r.errors.length) {
          passport.error(r.errors.join("; "));
          return;
        }
        commit(r.canonical, { sel: null, why: "typed" });
      },
      undo,
      redo,
      png: () => exportPng(P.realized, { theme: state.theme, layout: sheet.layoutInfo().opt }),
      svg: () => schemaSvg(P.realized, { theme: state.theme, layout: sheet.layoutInfo().opt }),
      webm: () => exportWebm(P.realized, { theme: state.theme, layout: sheet.layoutInfo().opt }).catch((e) => passport.error(e.message)),
      layout: () => sheet.layoutInfo().L,
      focusField: (id) => {
        const f = P.realized.fields.find((x) => x.id === id);
        const e = f && walk(P.tree).find((x) => x.node === f.node);
        if (e) select(e.addr);
      }
    });
    const ss = $("samples");
    for (const s of SAMPLES) {
      const o = document.createElement("option");
      o.value = s.id;
      o.textContent = s.title || s.id;
      ss.append(o);
    }
    ss.onchange = () => {
      const s = SAMPLES.find((x) => x.id === ss.value);
      if (s) commit(processText(s.text).canonical, { sel: null, why: "load" });
      ss.value = "";
    };
    $("clearBtn").onclick = () => commit("_", { sel: "0.0", why: "load" });
    const tog = (id, key2) => {
      const b = $(id);
      b.setAttribute("aria-pressed", String(state[key2]));
      b.onclick = () => {
        setView(key2, !state[key2]);
        b.setAttribute("aria-pressed", String(state[key2]));
      };
    };
    tog("schemaBtn", "schema");
    tog("motionBtn", "motion");
    $("specLink").href = SPEC_URL;
    $("helpBtn").onclick = () => $("help").toggleAttribute("hidden");
    const THEMES = ["night", "engraving", "ink", "pencil"];
    const applyTheme = () => {
      document.body.classList.toggle("theme-engraving", isLight(state.theme));
      document.body.classList.toggle("theme-night", !isLight(state.theme));
      document.body.dataset.theme = state.theme;
      $("themeSel").value = state.theme;
      try {
        localStorage.setItem("chromalangva.theme", state.theme);
      } catch (e) {
      }
    };
    try {
      const t = localStorage.getItem("chromalangva.theme");
      if (THEMES.includes(t)) state.theme = t;
    } catch (e) {
    }
    try {
      const v = localStorage.getItem("chromalangva.view");
      if (["sheet", "h", "v"].includes(v)) state.view = v;
    } catch (e) {
    }
    applyTheme();
    $("themeSel").onchange = () => {
      state.theme = $("themeSel").value;
      applyTheme();
      createTray($("tray"), { pick: pick2, dragStart: (it) => {
        dragItem = it;
      }, dragEnd: () => {
        dragItem = null;
      } });
      setView("theme", state.theme);
      if (mode !== "canvas") setMode(mode);
    };
    $("viewSel").value = state.view;
    $("viewSel").onchange = () => {
      try {
        localStorage.setItem("chromalangva.view", $("viewSel").value);
      } catch (e) {
      }
      setView("view", $("viewSel").value);
    };
    let mode = "canvas";
    const MODE_EL = { about: "about", canvas: "canvas", grammar: "grammar", dict: "dict", deriv: "deriv", samples: "samplesMode", neutral: "neutral", eyes: "eyes", dialects: "dialects", riddles: "riddles" };
    let riddle = null;
    const mctx = (extra = {}) => ({
      text: state.text,
      ...extra,
      toCanvas: (x, isText) => {
        setMode("canvas");
        if (isText) commit(processText(x).canonical, { sel: null, why: "load" });
        else pick2(/^[a-z_]+$/.test(x) ? { id: x } : { id: x, text: x });
      },
      toDeriv: (id) => setMode("deriv", { word: id }),
      toDict: (ids) => setMode("dict", { only: ids }),
      toEyes: (text) => {
        commit(processText(text).canonical, { sel: null, why: "load" });
        setMode("eyes");
      },
      setMode: (m) => setMode(m),
      startDraw: (r) => {
        riddle = r;
        setMode("canvas");
        commit("_", { sel: "0.0", why: "load" });
      }
    });
    function setMode(m, extra) {
      mode = m;
      for (const b of document.querySelectorAll(".tabs button")) b.setAttribute("aria-selected", String(b.dataset.mode === m));
      for (const [k, id] of Object.entries(MODE_EL)) $(id).hidden = k !== m;
      const c = mctx(extra);
      if (m === "about") renderIntro($("about"), c);
      if (m === "grammar") {
        renderGrammar($("grammar"), c);
        if (extra && extra.section) {
          const t = document.getElementById("g-" + extra.section);
          if (t) t.scrollIntoView();
        }
      }
      if (m === "dict") renderDict($("dict"), c);
      if (m === "deriv") renderDeriv($("deriv"), c);
      if (m === "samples") renderSamples($("samplesMode"), c);
      if (m === "neutral") renderNeutral($("neutral"), c);
      if (m === "eyes") renderEyes($("eyes"), c);
      if (m === "dialects") renderDialects($("dialects"), c);
      if (m === "riddles") renderRiddles($("riddles"), c);
      if (m === "canvas") {
        sheet.refit();
        sheet.draw();
      }
    }
    for (const b of document.querySelectorAll(".tabs button")) b.onclick = () => setMode(b.dataset.mode);
    function refresh(why) {
      P = processText(state.text);
      if (P.errors.length) {
        passport.error(P.errors.join("; "));
        return;
      }
      if (why !== "select" && why !== "view") sheet.update(P);
      else sheet.draw();
      if (why === "view") renderInspector($("inspector"), { text: state.text, sel: state.sel, act });
      passport.show(P, state.text, { keepRecord: why === "typed" });
      renderInspector($("inspector"), { text: state.text, sel: state.sel, act });
      if (mode === "eyes" && why !== "select" && why !== "view") renderEyes($("eyes"), mctx());
      const rb = $("riddleBar");
      if (riddle) {
        const ok = solvesDraw(riddle, state.text);
        rb.hidden = false;
        rb.className = "riddle-bar" + (ok ? " solved" : "");
        rb.innerHTML = "";
        const t = document.createElement("span");
        t.textContent = (ok ? "✓ Верно! Лист читается: " : "Нарисуйте: ") + riddle.target.trim().replace(/\n\s*/g, " · ");
        const x = document.createElement("button");
        x.className = "mini";
        x.textContent = ok ? "закрыть" : "сдаться";
        x.onclick = () => {
          if (!ok) commit(processText(riddle.example).canonical, { sel: null, why: "load" });
          riddle = null;
          rb.hidden = true;
        };
        rb.append(t, x);
      } else rb.hidden = true;
    }
    onChange(refresh);
    document.addEventListener("keydown", (ev) => {
      const typing = ["TEXTAREA", "INPUT", "SELECT"].includes(document.activeElement && document.activeElement.tagName);
      if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === "z" && !typing) {
        ev.preventDefault();
        ev.shiftKey ? redo() : undo();
      } else if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === "y" && !typing) {
        ev.preventDefault();
        redo();
      } else if ((ev.key === "Delete" || ev.key === "Backspace") && !typing && typeof state.sel === "string") {
        ev.preventDefault();
        act.remove(state.sel);
      } else if (ev.key === "Escape") select(null);
    });
    const route = () => {
      const m = /^#(about|grammar)(?:\/([\w-]+))?$/.exec(location.hash);
      return m ? { mode: m[1], section: m[2] } : null;
    };
    window.addEventListener("hashchange", () => {
      const r02 = route();
      if (r02) {
        setMode(r02.mode, { section: r02.section });
        return;
      }
      const h2 = readHash();
      if (h2 != null && h2 !== state.text) {
        const r = processText(h2);
        if (!r.errors.length) commit(r.canonical, { sel: null, why: "load", noHistory: true });
      }
    });
    const h = readHash(), r0 = route();
    const start = h != null && !processText(h).errors.length ? processText(h).canonical : processText(SAMPLES.find((s) => s.id === "ex3").text).canonical;
    commit(start, { sel: null, why: "load", noHistory: true, noHash: h == null });
    refresh("load");
    if (r0) setMode(r0.mode, { section: r0.section });
    else if (h == null) setMode("about");
    window.__chroma = { state, sheet, act, place, pick: pick2, moveField, cycleLink, serialize, setMode: (m, x) => setMode(m, x), exportPng, schemaSvg, exportWebm, P: () => P };
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
