# Контракты модулей

Всё в `src/core`, `laws`, `systems`, `scenarios`, `history`, `observation`, `io` и `runtime/host.js` работает в Node без DOM.

## Мир

Неизменяемый объект, который переживает JSON. Ни одна функция не меняет переданный мир; снимок — это ссылка на него.

```
{ format, schema, engine, rules, worldId, branchId, profile, seed,
  step: {num, den},            // длительность такта — дробь; время = tick·num/den
  params: {…},                 // набор и значения по умолчанию — laws/params.js, defaultsOf(profile)
  tick, revision, halted: null | {code, message, tick, facts},
  entities: [тело], pending: [команды будущих тактов], applied: [id команд],
  counters: {body, event, attempt, signal, instrument},
  ledger: {external: {energy, mass, momentum, angular}, exchange},   // внесено извне; отдано веществу (тепло удара, сдвиг масс)
  reference: {tick, energy, scale, momentum, angular, center, external, exchange},
  encounters: [{a, b, since, held, cloud, gas, closest}],            // идущие встречи галактик
  signals: [{id, event, kind: 'gravity'|'light', strength, x, t}], instruments: [{id, kind: 'gravity'|'optical', name, body|null, x|null, threshold, log: [{signal, event, emitted, received, distance, value, threshold}], passed}],
  trace: {id тела: id последнего события с ним},
  tasks: [{attempt, kind, args, status: 'active'|'done'|'failed'|'cancelled'|'open', reason, startTick, endTick, progress}],
  party: {role, scenario} }
```

**Тело**: `{id, line, kind, name, m, r, x:[3], v:[3], spin:[3], heat, parents:[id], tracer}` и компоненты вида. `entities` упорядочены по ID (`core/ids.js`, `cmpId`). ID не переиспользуются. У слияния новый ID и `parents`; звезда, ставшая остатком, сохраняет свой ID. Трассер (`m: 0, tracer: true`) чувствует поле и массы не имеет; пойманный телом трассер исчезает, тело ID не меняет.

| Вид | Компонент и поля | Замечание |
|---|---|---|
| `star` | `star: {fuel, metal, phase: 'main'\|'giant', progress, progenitor}` | полный запас топлива равен массе; при `evolution: 'on'` радиус вычисляется, масса при создании — 0,5…30 |
| `planet`, `moon` | `climate: {albedo, greenhouse, transmission, capacity, internal, exchange, tilt, node, cold, hot, north, south, flux, stress, inside}` | `north`/`south` — температуры полушарий, K |
| `whitedwarf` | `dwarf: {age}` | |
| `neutronstar` | `pulsar: {period, tilt, beam, width}` | углы в градусах |
| `blackhole` | — | `r` — радиус захвата; по умолчанию `horizon·m` |
| `quasar` | `quasar: {gas, rate}` | газ — часть массы тела |
| `galaxy` | `galaxy: {stars, gas, halo, core, starScale, gasScale, haloScale}` | `m` — сумма частей; протяжённая, не сталкивается |
| `halo` | `halo: {scale}` | протяжённое |
| `cloud` | `cloud: {scale, temperature, speed, metal, glow, dense, settled}` | протяжённое |
| `body` | — | |

При создании можно передать часть полей компонента, остальные возьмутся по умолчанию.

## Функции

| Модуль | Функция | Возвращает |
|---|---|---|
| `core/world.js` | `createWorld({profile, seed, step?, params?, bodies:[{kind,name,m,r,x,v,tracer?,…компоненты}], instruments?, role?, scenario?})` | `{world \| null, diagnostics}` |
| | `physicalHash(w)`, `progressHash(w)` | sha-256; имена, ветвь и ревизия в физический хеш не входят |
| | `timeOf(w)`, `stepLength(w)`, `bodyOf(w, id)` | |
| `core/commands.js` | `apply(w, commands)` | `{world, events, diagnostics, accepted}` |
| `core/step.js` | `step(w)` | `{world, events, diagnostics, ok}`; при сбое `ok: false`, мир прежний с `halted` |
| | `run(w, ticks, until?)` | `{world, events, ok, diagnostics}` |
| `core/philox.js` | `philox(c0..c3, k0, k1)`, `uniform2(addr)`, `normal2(addr)`, `hazard(rate, dt)`, `occurs(addr, rate, dt)` | addr = `{seed, system, lineage, kind, tick, sample?}` |
| `systems/gravity.js` | `accelerations(bodies, G, epsilon)` | Float64Array 3n, порядок как у `bodies` |
| | `invariants(bodies, G, epsilon)` | `{kinetic, potential, heat, energy, mass, momentum, angular, center}` |
| | `fieldOf(bodies, params)` → `{acc, potential, stiffness}` | прямая сумма или дерево по `params.method` |
| | `rotationSpeed(b, r, G, without?)` | круговая скорость пробного тела; `without: ['halo']` — без части |
| `systems/tree.js` | `treeField(bodies, G, epsilon, theta)` | как `accelerations` |
| `systems/climate.js` | `fluxAt(planet, lightSources(bodies, p), bodies, p)` → `{total, north, south}`; `visibleShare(planet, star, bodies)` | |
| `systems/galaxies.js` | `pairEnergy(a, b, G, epsilon)`, `overlapOf(a, b)` | |
| `laws/stellar.js` | `luminosity(b, params)`, `starState(m, star, params)` → `{L, R, T}`, `lifetime(m, tau0)`, `fate(m, collapse)`, `remnantMass(kind, m, bright)`, `outlook(b, params)` → `{main, giant, total, kind, remnant}` | L₀ — звезда массы 1 |
| `laws/climate.js` | `equilibrium(flux, climate)`, `zone(L, climate, [cold, hot])`, `heatStep(climate, fluxNorth, fluxSouth, dt)`, `covered(a, b, d)`, `RADIATION` | `k = RADIATION·(1 − greenhouse)` |
| `observation/signals.js` | `arrival(signal, from, to, t0, h, c)` | доля такта или null |
| `observation/pulsar.js` | `sees(star, at)` → `{near, far, angle}`, `brightness(star, at, t)`, `beamAt(pulsar, t)` | |
| `runtime/extensions.js` | `createExtensions()` → `{register(ext) → снять, subscribe, attach(ключ мира), publish(ключ, events, projection), enable(id, on), list(), count()}` | каждое событие доставляется один раз |
| `systems/orbit.js` | `circularSpeed(G, M, r, epsilon?)`, `barycentric(m1, m2, relX, relV)` → `[{x,v},{x,v}]` | |
| | `elements(a, b, G)` | `{distance, speed, energy, e, eVec, j, bound, semiMajor, periapsis, apoapsis, period}` |
| `scenarios/catalog.js` | `SCENARIOS`: `{ключ: {title, config(), task, view?}}`; `pairConfig({masses, distance, speedFactor, G, epsilon, noiseSigma, seed})`, `binaryConfig({planetDistance})`, `dyingConfig({m, collapse, fuelTime})`, `galaxiesConfig({speed, impact, gas, count})`, `rotationConfig({halo})`, `mergerConfig()`, `cloudConfig({temperature, m})`, `clusterConfig({n, method})`, `solarConfig({epoch?})` | конфигурации миров |
| `scenarios/solar.js` | `PLANETS`, `fromElements(planet, mu)` | |
| `history/timeline.js` | `createTimeline(w)`; `advance(tl, n, shouldStop?)`; `issue(tl, command)`; `fork(tl, {from?, tick?, name?, change?})`; `worldAt(tl, branchId, tick, revision?)`; `activeBranch(tl)` | `tl` изменяема, миры внутри — нет; у ветви `root, head, log, marks, events, forkTick, forkHash` |
| `history/recorder.js` | `drift(w)` | `invariants` + `energyError` (доля), `momentumError`, `angularError` |
| `history/causes.js` | `ancestry(events, id)`; `counterparts(tl, branchId, event)` → `[{branch, found, reached, edits, verdict: 'cause'\|'same'\|'unclear'}]` | предыстория и парный опыт |
| `history/compare.js` | `firstDivergence(rowsA, rowsB, metric, tolerance, body?)` | `{tick \| null, a, b, common}`; ряды — `branch.recorder.list()` |
| `io/files.js` | `worldFile(w)`, `experimentFile(tl, {title})` | объект; в файл — `JSON.stringify` |
| | `readFile(text)` | `{kind: 'universe'\|'experiment'\|'legacy'\|null, world?, data?, moved?, diagnostics}`; `null` — отказ; `moved` — текст, если файл перенесён из прежнего выпуска |
| | `createRestore(data)` → `{steps: генератор, partial()}` | та же сверка порциями |
| | `restoreExperiment(data)` | `{timeline, report:[{id, name, expected, actual, match}]}` — пересчёт с начала; `match: null` — слишком долго, взят снимок |
| `io/legacy1.js` | `readLegacy(data)` → `{config, report, diagnostics}`; `reconstruct(config)` → как `createWorld` | |
| `io/storage.js` | `createStorage({get, set, del})` → `{list(), save(text, meta), load(slot)}` | `save` → `{ok: true, revision}` или `{ok: false, reason}` |
| `observation/automata.js` | `TWINS`, `trace(world, actions, instrument?)`, `compareWorlds(a, b, {actions, instrument, maxPairs})` | `verdict: 'distinguished'\|'equivalent'\|'undecided'`, `actions` — кратчайший опыт |
| `runtime/host.js` | `createHost({post, now})` → `{handle(msg), pump(), frame()}` | часы передаются снаружи |

## Уточнения поведения

- **Трассеры** не влияют на массивные тела ни через силу, ни через длину шага: у тесного прохода трассер идёт своими мелкими подшагами (`systems/dust.js`). Правило `contact: 'halt'` срабатывает только на удар массивных тел; трассер и тогда просто исчезает в теле.
- **Время события** точнее такта: `time` учитывает долю такта и для переходов звёзд, и для сигналов, климата, облаков, квазаров и галактик. `tick` — такт, в конце которого событие записано.
- **Сигнал** принимается один раз, когда фронт догоняет прибор. Прибор, поставленный за уже прошедшим фронтом, его не услышит.
- **Прибор на теле**: при слиянии остаётся на преемнике, если его носитель был тяжелее второго тела; иначе погибает вместе с носителем, архив сохраняется.
- **Климат** помнит источник света (`climate.source`), пока не скажется его потеря: так остывание связывается с исчезновением звезды. `climate.flux` — поток до поправки на прозрачность.
- **Парный опыт**: `edits` — сколько условий отличает ветви к моменту события, считая правки родителя после развилки. Одно поле — одно условие; пакет, меняющий скорости пары, — одно. Вывод `cause` возможен только при `edits === 1`.
- **Масса галактики** всегда равна сумме частей: прямой правки нет, файл с другой массой не читается.
- **Неизвестное поле** в описании тела — отказ, а не молчаливая потеря.
- `quasar.rate` — расход газа в единицу времени на единицу массы дыры; `pulsar.width` — полуширина луча; `rotationConfig({halo})` — масса гало.
- **Расширение**: `{id, class: 'view'|'instrument'|'law', label, on: {вид события: (event, projection) => void}}`. Сбой обработчика записывается в `errors()` и не мешает остальным.
- **Удаление тела задания игроком** — `cancelled`; гибель тела по законам мира — `failed`.

## Космос (R3)

Профиль `cosmic.v1`, такт 1/60. `createWorld({profile: 'cosmic.v1', seed, params, cosmos})`; `bodies` пуст — тела живут в областях. Состояние — `world.cosmos`; у остальных профилей поля нет.

`cosmos` в описании: `{volume?, markers?: [[x,y,z]], grid?: {n, size, amplitude, slope, lump, width, temperature, metal}, domains?: [{name, x, per: {num, den}, config}], channels?: [{from, to, kind: 'mass'|'signal', mode: 'light'|'fixed', delay, factor, amount, every, source, target, name}]}`. `per` — сколько своих тактов область делает за такт космоса; `factor` — перевод единиц массы, обязателен при разных единицах; `amount` и `every` — постоянный поток.

Состояние: `{rules, s: ln a, shift, volume, mass, made, lost, temp, phase, markers, grid, domains: [{id: 'd1', name, x, per, base, world}], channels: [{id: 'k1', …}], parcels, counters}`. Координаты `x` сопутствующие, собственное расстояние — `a·|Δx|`. `world` области — обычный мир со своими ID, зерном, балансом; `physicalHash(область)` не зависит от остальных областей, пока к ней ничего не пришло.

| Модуль | Функции |
|---|---|
| `laws/cosmology.js` | `logScale(t, p)` (null у `lcdm`), `hubble(t, s, p)`, `advanceScale(s, t, h, p, shift)`, `phaseOf(t, s, p)`, `forecast(p, until, n)`, `lambdaShare(p)` |
| `core/cosmos.js` | `measures(world)` → `{lnScale, scale, hubble, density, background, comoving, separation, haloes, starsBorn, planetMass, bound, entropy, contrast}` |
| `systems/structure.js` | `gridMass(grid)`, `entropy(grid)`, `contrast(grid)`; сетка периодическая, `grid.gas/temp/metal/px/py/wait` по ячейкам `i·n + j`, `grid.halos` |

Параметры — в `laws/params.js`, группы `space`, `matter`, `structure`. `expansion`: `static`, `power` (a = (1 + t/t₀)^p), `exponential`, `cyclic` (a = 1 + B·sin), `inflation`, `lcdm`.

Команды космоса: `domain.add {name, x, per, config}`, `domain.remove {id}`, `channel.add {…}`, `channel.remove {id}`, `channel.send {channel, amount, source?}` и `domain.command {domain, command: {kind, payload}}` — обычная команда внутрь области.

События: `space.phase`, `space.exit` (конец инфляции), `structure.halo` (`facts.cells` — ячейки-источники), `structure.star`, `structure.planets`, `structure.barren` (диск без тяжёлых элементов), `structure.died`, `channel.sent`, `channel.delivered` (`facts.delay`), `channel.dry`, `channel.lost`. Событие области имеет `domain: 'd1'` и ID с приставкой `d1:`.

Вещество списывается у отправителя в момент отправки, один раз; пока оно в пути, оно в `parcels`. Посылке, чей получатель исчез, — `channel.lost`, масса в `cosmos.lost`. Источник вещества (`source: 'on'`) записывает созданное в `cosmos.made` и `ledger.external.mass`.

Посылка самостоятельна: снятие канала или удаление отправителя её не отменяет. Область, остановленная своим законом (`contact: 'halt'`), замирает одна (`domain.halted`), остальные идут; правка внутри неё снимает остановку. Удалённая область уносит своё вещество с собой — оно записано в `facts.mass` события. Новый закон расширения отсчитывает время от своего включения (`cosmos.since`), масштаб при этом непрерывен. `channel.dry` сообщается один раз, пока поток не возобновится. Парный опыт делает вывод только для родителя и потомка; у соседних ветвей `edits: null`.

## Состав законов и конечные миры (R3)

`laws/compose.js`: `compose(modules, {merges, path})` → `{ok, order, edges, diagnostics}`. Модуль — `{id, label, phase, requires, provides, reads: {поле: единица | {unit, from: 'now'|'last'}}, writes: {поле: единица}, conflicts}`. Коды: `module.writers`, `module.cycle`, `module.units`, `module.requires`, `module.conflict`, `module.late`, `module.source`, `module.duplicate`, `module.phase`; у каждой ошибки есть `path` и `fix`. `laws/modules.js`: `MODULES`, `lawsOf(world)`.

`observation/rules.js`: `compile(def)` → `{world, diagnostics}`. `def`: `{label, vars: [{id, label, size, init, open}], inputs: ['u'], actions: [{label, set}], rules: ["x' = x ⊕ u"]}`. Операции: `⊕ ^`, `∧ &`, `∨ |`, `¬ !`, `=`, `≠`, `+` (по модулю размера), `a ? b : c`. Со штрихом справа — новое значение этого такта. Приоритет от сильного к слабому: `¬`, `+`, `= ≠`, `∧`, `⊕`, `∨`, `?:`. Переменная размера 2 — бит, больше — счёт: логика принимает только биты, `+` — только счёт; по модулю размера берётся итог, а не промежуточные суммы. `world`: `{init, next(s, номерДействия), actions, open, sees(s)}`.

`observation/ontologies.js`: `ONTOLOGIES`, `worldDef('dualism.epiphenomenal')`, `WORLD_KEYS`. `observation/lab.js`: `createLab({a, b, role: 'explorer'|'author', blind, seed})` → `{lab, diagnostics}`; `ACTIONS.act(lab, {action})`, `.restart`, `.claim(lab, {claim: 'distinguished'|'same'|'equivalent'|'unknown'})`, `.disclose`, `.probe`, `.sensor` → `{lab, diagnostics}`; `projectLab(lab)` — всё, что разрешено видеть; `labFile(lab, дата)`, `readLab(файл)`. До вывода или раскрытия проекция исследователя не содержит ни имён, ни числа, ни значений скрытых переменных.

Исполнитель: `enter {id}` открывает область на экране (кадр показывает её тела и параметры, правки идут внутрь), `lab.new {config}` (то же, что у `createLab`), `lab.do {what, …}`, `lab.export`.

## Жизнь, субъекты, общества (R4)

Три необязательных поля мира: `life`, `minds`, `society` — у профилей с телами. У космоса их нет: они внутри областей. По умолчанию `params.life: 'off'` и `params.society: 'off'`.

`createWorld({…, life?, minds?, society?})`:
- `life: [{body, water?: 0…1, material?, lines?: [{n, cell?, traits?}]}]` — только уточнения: среда есть у каждой планеты и спутника с климатом, пока `params.life !== 'off'`. Линия отсюда имеет `origin: 'implant'`.
- `minds: {carriers: [{name, body?}], links: [{a, b, strength}], records: [{carrier, text}]}`; ID носителей — `c0001…` по порядку. На старте связи не слабее `joinAt` считаются установившимися.
- `society: {groups: [{body, name?, people?, energy?, goal?: 'survive'|'know'|'spread', tech?: []}], links: [{a, b}]}`; ID групп — `g0001…`.

**Среда** — `world.life.list[i]`: `{body, water, air, made, births, deaths, gone, age, split, cells: [4], lines, past}`. Ячейки по порядку: север-вода, север-суша, юг-вода, юг-суша; у каждой `{area, energy, material, waste, ready, charge, acc}`. `acc` копит свет, наибольший поток и крайние температуры между экологическими шагами (`params.ecoStep`). `air` — добавка к парниковому эффекту от отходов, `made` — от действий групп. Сумма «сырьё + отходы + тела» постоянна: `matterOf(habitat)`.

**Линия**: `{id: 'l0001', parent, root, origin: 'genesis'|'mutation'|'migration'|'implant'|'script', born, gen, births, balance, guild: 'producer'|'decomposer'|'consumer'|'parasite', medium: 'sea'|'land', tOpt, tWidth, upkeep, copyE, copyM, rate, eff, mut, spores, complexity, n: [4], rest: [4]}`; `n` — активные, `rest` — в покое, целые. Исчезнувшие — в `past: [{id, parent, origin, born, gone, why, guild}]`, `why`: `age, cold, heat, hunger, toxin, extremes, eaten, flash`.

Зарождение: интенсивность `λ = lambda0 · energy · material · stability · medium`, факторы от 0 до 1, не раньше `originTime` непрерывно подходящих условий и только в пустой ячейке. `originMode: 'threshold'` — без случайности, по накоплению ∫λ dt = 1. Событие `life.origin` содержит все факторы. Темп λ относится к каждой водной ячейке отдельно; ∫λ dt копится с момента, когда условия сошлись, выдержка идёт тогда же. Вспышка, унёсшая не меньше десятой части особей, даёт `life.struck` с `by: 'flash'`.

| Модуль | Функции |
|---|---|
| `systems/life.js` | `makeHabitat(body, {water, material})`, `liveStep(habitat, {seed, step, p, planet, t, newLine})`, `sense(habitat, planet, dt, light)`, `population(h)`, `aliveIn(line)`, `matterOf(h)`, `share(запас, заявки, веса)`, `fitness(line, T, medium)`, `liquid(T)`, `cull(h, доля)`, `TRAITS`, `GUILDS` |
| `systems/minds.js` | `judge(прежний, преемники)` → `[{heir, body, cause, memory}]`, `sameAsBefore(субъект, past)` → `{body, cause, memory}`, `POLICIES`, `CRITERIA` |
| `systems/society.js` | `trend(записи)`, `front({x, t, c}, from, to, t0, h)` — доля такта, на которой фронт догнал точку (−1 — уже прошёл, null — впереди), `GOALS`, `DEEDS`, `CLAIMS` |
| `laws/techs.js` | `TECHS: {ключ: {label, needs, cost, upkeep, effect}}`, `techClosed(список)` |
| `history/series.js` | `createSeries({world, name, values, seeds, horizon, event, noise: 'common'\|'separate', metric?, body?})` → `{series, diagnostics}`; `series.work(stop?)`, `.rows`, `.done`, `.finished`, `.summary()`; `wilson(k, n)`; `OUTCOMES`, `SERIES_LIMITS` |
| `io/tables.js` | `seriesCsv(plan, rows)` |

**Субъект** — `world.minds.subjects[i]`: `{id: 's0001', members: [носители], core: [носители при возникновении], memory: [{id, by, t, text}], parents, born, running, gap, copyOf}`. Носители, связанные удержавшимися связями, — один субъект. Связь не слабее `joinAt` в течение `joinTime` соединяет; слабее `partAt` в течение `partTime` — разъединяет; между порогами сохраняется прежнее. Память при распаде — по `memoryPolicy`: `copy`, `carrier`, `elder`. Прекратившиеся — в `past` (`why: 'распад' | 'объединение' | …`).

**Группа** — `world.society.groups[i]`: `{id, name, body, line, people, energy, goal, tech, shelter: 0…1, archive, hypotheses, order, last, born, parents, model, seen, sent, disputes}`. Запись архива: `{id, by, topic: 'flux'|'flash'|'end'|'place'|'claim', about, value, error, unit, event — когда случилось, span — неопределённость этого времени, received, via: 'own'|'message'|'probe', from, limit, missed, repeats, device, noise}`. `missed: true` — ниже предела обнаружения. Поток приведён к расстоянию. Все наблюдения относятся к прошлому источника: свет идёт со скоростью `c`. Без письменности хранятся последние 5 записей.

Гипотеза: `{about, claim: 'steady'|'fading'|'growing', slope, error, hits, misses, last, status: 'open'|'confirmed'|'refuted'}`: строится по трём записям, проверяется только записями, сделанными позже, и каждой — один раз. `level` и `slope` — значение и наклон ln(потока) в момент `at`; `made` — когда выдвинута; `used` — ID уже учтённых записей из архива. `work` у группы — что строится сейчас.

Сообщения (`world.society.messages`) идут от места отправки со скоростью `c`, догоняют получателя и не зависят от судьбы отправителя; нужен канал между группами и радиосвязь у обеих сторон (`message.missed` — у получателя её нет), соседям по планете — ничего. Зонды (`probes`) летят к телу со скоростью `probeSpeed` с грузом `people`, `records`, `energy` или `life`. Вещество сверхновой — облако, его граница бьёт группы и жизнь один раз (`front.hit`, `life.struck` с `by: 'front'`).

Команды: `life.implant {body, n?, cell?, traits?}`, `habitat.set {body, set: {material?, waste?, made?}}`; `mind.add {name?, body?}`, `mind.link {a, b, strength}`, `mind.record {carrier, text}`, `mind.replace {carrier, name?, body?}`, `mind.copy {subject}`, `mind.pause {subject, on: true|false}`, `mind.remove {carrier}`; `group.add {…}`, `group.edit {id, set}`, `group.remove {id}`, `group.link {a, b, on?}`, `group.order {id, deed: ключ DEEDS | null, args?: {to, share, tech, cargo: 'records'|'life', take}}`, `archive.lose {id}`. Просьба `rest` действует, пока её не снимут; остальные исполняются один раз, как только возможно. `trade {to: ID группы, share?}`: соседям по планете запас переходит сразу (`group.shared`), остальным — кораблём, нужны полёты. Лишнее поле в описании любой из этих команд — отказ.

События: `life.origin`, `life.line`, `life.vanished {why}`, `life.extinct`, `life.struck`, `life.implanted`, `life.arrived` (миграция), `habitat.edited`, `group.arose`; `mind.added|linked|recorded|replaced|copied|paused|resumed|reduced`, `mind.merged|parted|ended`; `group.added|edited|removed|linked|unlinked|ordered|observed|saw|foresaw|modelled|sheltered|changed|vanished`, `tech.gained|lost`, `claim.made|confirmed|refuted|disputed` (`independent: true` — к тому же выводу пришли без обмена), `message.sent|received|missed|lost`, `probe.sent|arrived|lost`, `front.hit`, `archive.lost`, `society.ended {life}`.

Задания: `life.genesis {body, window, generations?}`, `society.lastlight {star, after, people?, records?}`, `society.warning {near, far}`, `society.question {group}` (срок вышел — `open`, вопрос остался открытым), `mind.split {a, b}` (носители из двух половин; нужна запись, сделанная, пока они едины), `mind.ship {subject}`.

Серия: величина записывается в конце опыта — при исходе или на горизонте. `median` — по всем опытам; если половина не дождалась исхода, `median: null, late: true`.

Начальные миры: `genesisConfig({lambda0, …параметры})`, `wasteConfig({recycler})`, `ladderConfig()`, `lastLightConfig({fuelTime, goal, tech})`, `observatoriesConfig({link, c})`, `questionConfig({fuelTime, noise})`, `theseusConfig()`, `splitMindConfig({bridge})`.

Слияние тел: среда, носители и группы большего тела переходят к преемнику (часть гибнет), меньшего — гибнут. Удаление тела правкой уносит его жителей в той же команде (`systems/evict.js`). `partAt` не может быть выше `joinAt`.

Файлы 0.3 получают новые параметры со значениями по умолчанию; хеш прежнего вида проверяется до переноса.

## Событийные миры (R5)

Профиль `event.network.v1`, такт 1/10 T, тел нет. Описание: `{profile, seed, params: {paradigm, …}, net: {nodes: [], links: [], …}}`; узлы и связи добавляются теми же правилами, что и командами. Мир: `w.net`, `w.entities` пуст. `paradigms/index.js`: `EVENT, PARADIGMS, makeNet, convert(w, to), NET_COMMANDS, stepNet, netMeasures(w), checkNet`.

| `paradigm` | `net` кроме узлов и связей | узел (`net.add`) | связь (`net.link`) | действие (`net.act`) | параметры |
|---|---|---|---|---|---|
| `idealism` | `features: [имена], values` | `name, community, primal, view: {f1: 0…}` | `a, b` — сообщества | — | `quorum` q, `window` w, `noticeRate, driftRate, hearRate, meeting: conflict\|agree\|plural, privateMemory: stream\|shared` |
| `panpsychism` | `records: [{carrier, text}]` | `name, x: [2], inner: 0…1` | `a, b, ab, ba` — сила туда и обратно | `record {carrier, text}, replace {carrier, name?}, copy {subject}, pause {subject, on}` (`on: true` — остановить) | `joinAt, joinTime, partAt, partTime, memoryPolicy, innerRate, noteRate, keepParts` |
| `process` | — | `name, parts: [роли]` | `a, b` | `stop, resume, replace {part}, copy {name?}`, всем нужен `id` | `beatTime, turnover, identityBy: structure\|cause\|matter, foldAt` |
| `information` | — | `name, bits: '0101', rule: hold\|copy\|majority\|xor` | `a, b, delay` (тактов), `capacity` (бит за такт) | `send {from, to, bits, name?}` | `memoryBudget, opsBudget, overflow: queue\|drop` |
| `emergentism` | — | `name, facts: [0…63]` | `a, b` | — | `exchangeRate, forgetRate, flowTime, detector, detectAt, detectTime, actAt, feedback: −1…1` |
| `holography` | `width, height, marks: [ячейки]` | `cell` (и `net.remove {cell}`) | — | — | `cellBits, storage: boundary\|volume\|equal, holoOverflow: block\|lose, moveRate` |
| `twolevel` | — | `name, gap` (ΔE) | — | `measure {id}, prepare {id}` | `hbar > 0, copies, sampleTime` |
| `agent` | `agents: [{name, at, goal}]` | `name, x: [2]` | `a, b, open` | `place {at, goal, name?}, aim {id, goal}, dismiss {id}` | `planHorizon` (0…100), `moveTime, flipRate` |

Действие называет поле `do`: `net.act {do: 'send', from, to, bits}`. `net.set {id, set}`, `net.remove {id}`, `net.unlink {a, b}`. `net.reform {paradigm}` принимается только первой командой новой ветви; событие `net.reformed {from, to, kept: {nodes, links}, lost: [], invented: []}`. У исполнителя — `reform {paradigm, name?}`. Величины — `history/metrics-net.js`, у каждой поле `net: парадигма`. Общая вещь (`paradigms/idealism.js: registry(net, params)`): `{world, feature, status: settled|conflict|open, value, sources}`.

События: `net.added|removed|linked|unlinked|edited|reformed`, `stream.persuaded`, `common.settled|conflict|lost`, `chain.stopped|resumed|replaced|copied|renewed`, `packet.sent|delivered|dropped`, `group.noticed|faded`, `holo.blurred|clear`, `level.prepared|measured`, `agent.placed|aimed|dismissed|replanned|stuck|arrived`; у панпсихизма — `mind.*`.

## Сооружения и умозрительная космология (R5)

`w.structures = {rules, counters, gates, strings, transit, zones}` — только если что-то поставлено. В описании мира: `structures: {gates: [], strings: [], zones: []}` теми же полями.

- `gate.add {name?, a: {x, n, r}, b: {x, n, r}, delay, capacity, classes: [], cooldown, loss: return|lose|hold}`; `n` — наружу. Тело входит, если его путь за подшаг пересёк диск с лицевой стороны. `gate.edit {id, set}`, `gate.cut|restore {id, end: 'a'|'b'}`, `gate.remove {id}`. Груз в пути — `transit: [{id, gate, from, body, place, v, entered, due, waiting}]`: его нет среди тел, но он в массе, хеше и файле. События `gate.entered|left|refused|waiting|returned|lost|held`.
- `string.add {name?, a, b, tension, core, mode: active|decor}`, `string.edit`, `string.remove`. `strings.js: stringField(list, G, p)`, `perturbation(w, {center, half, n})` → `{cells: [{x, string, bodies, share}]}`.
- `zone.add {name?, x, r, drag, push, from, until}`, `zone.edit`, `zone.remove` — местный закон: торможение и постоянное ускорение внутри шара.
- `body.impulse {id, j: [3]}` — Δv = j/m, импульс во внешнем счёте.
- Космос: `params.branes = 'on'`, `cosmos.branes: {gap, speed, layers: [{name, stock}, {name, stock}]}`, команда `brane.edit`; параметры `braneSpeed, braneTouch, braneShare, braneBounce, branePull`; событие `brane.touched {toB, toA, before, after, speed}`. `params.quantum = 'on'`, `cosmos.quantum: {states, matrix, start}`, команда `quantum.edit {matrix}`; `quantumTime, quantumCopies`; событие `quantum.jump`. `grid.disturb {amplitude, length, slope}`; `structure.js: spectrum(grid)`.

## Роли (R5)

`config.role`: `sandbox, architect, demiurge, researcher, inner`. `demiurge` — `budget` (10): импульс `max(1, ⌈|j|⌉)`, тело `2 + ⌈m⌉` (трассер — 2), местный закон 5; остальное запрещено. `researcher` требует `study: {hidden: [id], noise, every, probes, tries, span}`; команды `study.probe {x, v}`, `study.model {model: {bodies: [{m, x, v}]}}`, `study.test {}` — χ² на число ≤ 2 засчитывается. `inner` — `group: 'g0001'`, команда только `group.order` с `id: 'self'` и местными именами. `config.rules: {allow: [виды]|null, max|null, after?}` действуют при любой роли; пакет считается по числу правок.

`roles/project.js: projectFrame(frame, w, events)` — кадр закрытой роли собирается из разрешённых полей заново; `sealed: true`. Запросы вне `OPEN_REQUESTS` отвечают `role.sealed`. `disclose` раскрывает мир и записывается в партию. `roles/detect.js: detect(society)` → `{sigma, level: hidden|doubtful|plain, clues}` только по архивам групп; записи о своей орбите ведутся при `params.orbitSurvey = 'on'`.

Запросы: `quote {kind, payload}` → цена, остаток, кого затронет; `consequences`; `disclose`; `study.fit {model, search}`; `party.export`; `keep`; `perturbation`; `spectrum`; `reform`.

## Серии, сценарии, архив (R5)

`history/series.js: createSeries(plan)`. План: `{world, axes: [{name, values}] (до 3) | name + values, seeds: число|[строки], horizon, event, noise: common|separate, metric?, body?, until: event|horizon, maxErrors?, seconds?, memory?}`. Считать — `work()` или `take() → startRun(plan, job).work() → put(index, row, spent)`; `release()` возвращает взятое. `stats.js`: `wilson, quantile, survival, summarize, bootstrap, paired, histogram`. Опытов не больше 240; остановленные (`stopped`) и сорвавшиеся (`error`) в доли не входят.

Исполнитель: `batch.start {…план, threads}`, `.estimate, .pause {on}, .threads {threads}, .take {id}, .put {id, index, row, spent}, .plan, .rows, .paired {a, b, what}` (`a`, `b` — массивы значений по осям, `what` — `event, time, metric`), `.csv, .file, .stop`; чужой серии служат `job.load {plan}` и `job.run {job}`. Потоки держит страница (`ui/pool.js`).

`scenarios/editor.js`: сценарий `{title, text, config, rules, goal, trials: {success, near, bypass}, view}`; цель `{label, combine: all|any, done: [], fail: [], deadline?, hints: [до 3]}`; условие — `event {kind, count?, who?}`, `interval {metric, body?, op, value, hold}`, `aggregate {fn, metric, body?, over, op, value}`, `role {what: commands|spent|trace, op, value}`. `verify(s)` прогоняет три пробы; `scenarioFile, puzzleFile, readScenario`. Запросы `scenario.capture, scenario.verify, scenario.trial`.

`io/zip.js` (`zip, unzip, ZIP_LIMITS`), `io/archive.js` (`packArchive, readArchive`), `io/series-file.js`. `observation/axes.js`: `AXES, MODELS, checkAxes(a), nearest(a), levelOf(параметр)`.

## Вложенные миры (R6, §9.4)

`w.nested = {rules, counters: {sim, copy}, sims, copies}` — только если мир запускали; в дочернем мире `w.outer = {level, depth, inbox, jolts, outbox, suspects}`. Законы: `params.nesting = 'on'` вместе с `society`; пределы `nestDepth` (1), `nestActive` (1), `nestQuota`, `nestPower`, цены `nestCost`, `nestMemory`, `nestChannel`. Смена предела — `param.set`, то есть запись в журнале и паспорте.

- Мир `sim`: `{id: n0001, root, parent: копия|null, host, hostName, level, rate, keep, due, acc, given, spent, paid, memory, flow, ticks, sent, heard, mail, phase, why, log, world}`. Инвариант: `given = spent + acc`. Квота общая на `root`: мир и всё восстановленное из его копий.
- Такт: плата за память (стоит и на паузе; нечем — конец), затем `orderOf(q, h)` — сколько тактов положено по темпу (`due`) и сколько операций докупить, покупка `min(недостающее, мощность, запас сверх keep, квота)`, затем целые такты потомка. `opsOf(w)` и `cellsOf(w)` зависят только от состояния.
- `phase`: `running, slow, paused, exhausted, halted, ended`; каждая смена — событие и строка в `log`. У `ended` нет `world`.
- Команды: `nest.create {group, template: pair|climate|people|thinkers | config, rate?, keep?, name?}`, `nest.copy {id, to?}` (к другой группе — со скоростью c), `nest.restore {copy}`, `nest.send {id, text}`, `nest.push {id, body, j}`, `nest.pace {id, rate?, keep?}`, `nest.pause {id, on}`, `nest.stop {id}`, `nest.drop {copy}`. В описании мира: `nested: {sims: [...]}`.
- Дела групп: `nest, backup, speak, revive` (`group.order`, `args: {template, text, to}`); первые три группа делает и сама.
- На экране путь `enter {id: 'd1/n0001'}`; события потомка — с приставкой `n0001:`; правка внутри — только `body.impulse`, она превращается в `nest.push`.

## Другие носители (R6, §9.4)

`w.exotic = {rules, counters, list: [{id: x0001, kind: plasma|network|swarm, name, nodes, links, charge, order, stable, sync, parent, born}]}`; `params.exotic = 'on'`. Шесть правил каждой формы — `laws/forms.js`. Команды `form.add {kind, nodes, links?, name?, charge?, order?}`, `form.remove {id}`, `form.link {id, a, b, on}`; в описании мира `exotic: {forms: [...]}`.

## Расширения (R6, §15.3)

`{format: 'architect.extension', schemaVersion: '1.0', class: law|instrument, id, version, title, note?, params: {k: {value, unit}}, …}`. Закон: `when?`, `writes: [{to: acceleration|heating, value}]`. Прибор: `value, over: body|total|mean|max, every, error, delay`. Выражение — число, имя величины, `$параметр`, `{value, unit}` или `[операция, …]`; `laws/expr.js: compile(tree, {params})` проверяет типы и размерности, `OPS`, `VARS`, `WORLD_VARS`, `EXPR_LIMITS` (256 узлов, глубина 16, 2·10⁶ операций на такт).

`w.laws = [{id, hash, since, def}]`, `w.gauges = [{id: j001, hash, body, def, next, count, queue, log, lost}]`. Команды `law.install {def}`, `law.remove {id}` — до старта или в начале новой ветви; `gauge.add {def, body?}`, `gauge.remove {id}` — в любой момент. В хеш входит смысл правила (`hash`), а не название.

`readFile` → `kind: 'snapshot'`, `missing`, если правила мира или операции в нём неизвестны сборке: исполнитель показывает мир (`frame.frozen`) и отвергает всё, что его двигает.

Реестр представлений страницы — `runtime/extensions.js`: прибор обязан объявить `reads, error, delay`, закон — `version, phase`.

## Досье тезисов и Philosynth (R6, §15.4)

`io/thesis.js`: `{source: {system, concept, title, revision, …}, theses: [{id, text, kind, interpretation, limits, comments, forms: [{id, rule, title, interpretation, assumptions, limits, expected}]}], rules: [{id, version, title, config}], experiments, equivalences}`. `editDossier(d, kind, q)`, `runExperiment`, `recordExperiment`, `equivalence`, `renewDossier`, `dossierText`; файл `architect.thesis` 1.0. Досье лежит и в файле опыта (`thesis`), на мир и хеши не влияет.

`io/philosynth.js`: `readPhilosynth(html)` читает HTML-выгрузку с `philosynth-state` версии 2; `attachDossier(html, file, report)` вставляет досье между метками, `detachDossier` возвращает исходный файл байт в байт.

Запросы: `thesis.get|new|edit|drop|run|open|record|compare|file|report|attach`.

## Файл прототипа 1.0

`{version: '1.0', cosmology, philosophy, parameters: {gravityConstant, …}, objects: [{type, position:[3], velocity:[3], mass, …}], statistics: {totalTime}, camera}`

## Команды

`{id, tick, seq, branchId?, actorId?, kind, payload}`. На текущий такт — исполняется сразу (и на паузе), на будущий — ждёт, на прошедший — отказ `command.late`. Повтор `id` — предупреждение `command.duplicate`.

| kind | payload |
|---|---|
| `body.add` | поля тела без ID |
| `body.remove` | `{id}` |
| `body.edit` | `{id, set: {name?, kind?, m?, r?, x?, v?, …поля компонентов: {climate: {albedo}}}, fuel?: 'fraction'\|'absolute'}`; `fuel` — что сохранить при смене массы звезды, по умолчанию долю |
| `instrument.add` / `instrument.remove` | `{kind, name?, body?, x?, threshold?}` / `{id}` |
| `param.set` | `{name, value}` |
| `task.start` | `{kind, args}`: `orbit.circular {primary, secondary}`, `pair.bound {primary, secondary, planet?, turns?}`, `star.supernova {star}`, `galaxy.encounter {a, b}`; у всех — `deadline?` |
| `task.cancel` | — |
| `batch` | `{commands: [{kind, payload}]}` — целиком или никак |

## Событие и диагностика

Событие: `{id, tick, time, phase, kind, participants, causes, ruleId, origin: 'law'|'author', facts, visibility}`. `time` точнее такта: учитывает долю такта. `participants[0]` — главное тело.

Виды: `body.added|removed|edited|merged`, `tracer.captured`, `compact.merged {energy, mass, at}`, `param.changed`, `task.started|done|failed|cancelled`, `star.giant`, `star.whitedwarf|supernova|collapsed {progenitor, remnant, remnantMass, ejected, cloud, flash}`, `star.born {mass, cloud, left}`, `cloud.failed`, `quasar.quenched`, `climate.entered|left {temperature, flux, stress, source}`, `galaxy.encounter`, `galaxy.merged|flyby {closest, gasBefore, gasLost, lasted}`, `instrument.added|removed`, `signal.received {instrument, emitted, received, delay, distance, value}`.

Диагностика: `{code, path, severity: 'error'|'warning', message, fix?}`.

## Порядок такта

Команды → толчки → подшаги (полушаг скорости → перемещение → столкновения → силы → полушаг скорости) → границы чисел и баланс энергии → выброс удара → звёзды → ядра → облака → галактики → климат → рождения → жизнь → субъекты → общества → сигналы → задания. Новое тело участвует в динамике со следующего такта. Подшагов обычно один, при сближении — до 256. Сбой возвращает прежний мир с `halted`: `number.range`, `balance.energy`, `contact.halt`, `contact.limit`, `bodies.limit`, `gravity.coincident`.

## Исполнитель

Запросы (`host.handle`): `new, validate, play, speed, stops, step, command, fork, pairSpeed, undo, select, rename, remove, seek, series, compare, bodiesOf, hash, export, saved, explain, until, inspect, inspection, stopInspection, discard, commit`. 
| Запрос | Поля | Замечание |
|---|---|---|
| `new` | `config, task?` | `task` = `{kind, args}` |
| `play` / `speed` / `stops` / `step` | `on` / `value` (T в секунду) / `on` / `n` | `step` ставит на паузу |
| `command` | `kind, payload` | всегда на текущий такт; при просмотре прошлого создаёт ветвь |
| `fork` | `from?, tick?, name?, change?, commands?` | `change` — только описание, правку несут `commands` |
| `pairSpeed` | `factor, inCopy, from?, tick?, name?` | доля круговой скорости |
| `seek` | `tick` или `null` | просмотр; `hash` и `export universe` относятся к показанному такту |
| `series` | `have: {ветвь: {stride, tick}}` | только недостающее |
| `inspect` → `commit` | `text` | разбор без замены мира, затем замена. `pending: true` — сверка идёт порциями в `pump()`; `inspection` сообщает ход, `stopInspection` прерывает, `discard` забывает |
| `explain` | `event` | предыстория и то же событие в соседних ветвях |
| `until` | `kinds, limit?` | считать до ближайшего события этих видов |

`validate` отвечает `ok: true` всегда, смотреть `diagnostics`. Пакет проверяется после каждой команды, поэтому поменять два тела местами одним пакетом нельзя: нужна промежуточная точка.

На каждый приходит `{type:'reply', req, gen, ok, diagnostics, …}` и кадр `{type:'frame', gen, …}`. `gen` растёт при смене мира: сообщения старого мира интерфейс отбрасывает.

## Добавлено в 0.7

Все новые поля состояния необязательны: файл без них открывается и считается как прежде.

| Где | Поле | Смысл |
|---|---|---|
| ячейка среды | `calm`, `burn` | привычный свет и пережитая вспышка |
| гало | `px, py` | импульс, полученный с газом |
| зонд | `range`, `take` | остаток хода; группа, которая его перехватила |
| прибор | `range`, `gain`, `broken`, `downs: [[с, по]]` | дальность, показание / отклик, неисправность и её сроки; запись несёт `gain` |
| субъект | `goal {kind, since, members, records}` | цель и точка отсчёта |
| ветвь файла | `noise`, `checks` | политика случайности; до восьми контрольных снимков |
| файл | `math`, `runtime`, `coefficients`, `view` | чем считалось; постоянные законов; камера, слои, вкладки |

Команды: `instrument.edit {id, set: {name?, threshold?, range?, gain?, broken?}}`, `mind.goal {subject, goal}` (`null` — снять), `probe.intercept {id, by}`, `probe.remove {id}`.

Запросы: `peek {branch, tick}` — другая ветвь в тот же момент, сокращённым кадром; `translate {to}` — таблица перевода профиля и описание нового мира; `events {from, limit}` — хроника целиком; `compare {…, align, body}` — с совмещением по виду события; `export {only: 'branch', view}`; `inspect {text, stages}`; `commit {readonly}`. Закрытым ролям `peek`, `translate` и `events` недоступны.

Закон в `laws/modules.js` объявляет `requires, provides, conflicts, reads, writes, phase, parameters, observables, tests, status`; `reads[поле].still` — поле существует и без пишущего закона. Карточку нового закона (`dev/cards.mjs`) требует `npm run release`.

## 0.8

- `scenarios/begin.js`: `beginWorld(config)` — `createWorld` либо `{start: мир, rules?}`; `startOf(w)` — описание начала по миру; `firstTick(w)`.
- `laws/translate.js`: `translateWorld(w, to)` → `{config: {start}, table, lost, notes, ds}`.
- `paradigms/collective.js`: `watch(прежнее, {ids, hits, memory, at, time, tau, h, t, emit})` → `{counters, flows, groups}`; лежит в `world.watch` или `world.net.watch`, в хеш не входит.
- Встреча галактик: `encounters[].tide = [отдала a, отдала b]`, если обмен включён.
- Корабль-перехватчик: `probes[]` с `cargo: {kind: 'catch'}`, `target` — ID корабля. События `probe.chasing`, `probe.caught`, `probe.missed`.
- Кадр: `rootTick`, `watch`. Запрос `scenario.base` → `{config: {start}}`.
- Камера: `cam.fly(on)`, `cam.look`, `cam.move(вперёд, вправо, вверх)`.
