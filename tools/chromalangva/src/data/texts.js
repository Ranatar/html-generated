// Образцы из §9 спецификации. Порождается dev/spec/sync-examples.mjs — не править руками.
export const SAMPLES = [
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
    "text": "live.ipf.pst { ag: \"Витгенштейн\"@being ; circ[in]: \"Вена\"@place }",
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
    "text": "⟦tune⟧\nrise.pf.pst { ag: sun.def ; mod: slow ; circ[over]: forest.def { mod: old } }\n/\nbegin.pf.pst { ag: bird.pl.def ; pt: @(sing.ipf { pt: song.pl { mod: own ; mod: morning } }) }\n/\nrun.pf.pst { ag: fox.def { mod: small } ; circ[from]: burrow.def }\n| stop.pf.pst { ag: fox.tr }\n/\nhear.pf.pst { ag: fox.tr ; pt: rustle }\n/\nfear.pf.pst { ag: fox.tr }\n⟨but⟩\nsee.pf.pst { ag: fox.tr ; circ: then ; pt: @(be.ipf.now { ag: thing.tr ; pt: leaf { mod: quality ; rel: @(fall.ipf) } }) }\n/\nsigh.pf.pst { ag: fox.tr ; mod: relief }\n| run.ipf.pst { ag: fox.tr ; circ: then ; circ[purpose]: @(search.ipf { pt: food }) }",
    "translation": "Солнце медленно встало над старым лесом. Птицы начали петь свои утренние песни. Маленькая лиса выбежала из норы и остановилась. Она услышала шорох. Лиса испугалась, но затем увидела, что это просто падающий лист. Она облегчённо вздохнула и побежала дальше искать еду."
  }
];
