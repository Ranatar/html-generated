# Контракты модулей

Всё в `src/core`, `laws`, `systems`, `scenarios`, `history`, `observation`, `io` и `runtime/host.js` работает в Node без DOM.

## Мир

Неизменяемый объект, который переживает JSON. Ни одна функция не меняет переданный мир; снимок — это ссылка на него.

```
{ format, schema, engine, rules, worldId, branchId, profile, seed,
  step: {num, den},            // длительность такта — дробь; время = tick·num/den
  params: {G, epsilon, noiseSigma, contact: 'merge'|'halt'},
  tick, revision, halted: null | {code, message, tick, facts},
  entities: [{id, line, kind: 'star'|'planet'|'body', name, m, r, x:[3], v:[3], spin:[3], heat, parents:[id], tracer}],
  pending: [команды будущих тактов], applied: [id команд], counters: {body, event, attempt},
  ledger: {external: {energy, mass, momentum, angular}}, reference: {tick, energy, momentum, angular, center, external},
  tasks: [{attempt, kind, args, status: 'active'|'done'|'failed'|'cancelled', reason, startTick, endTick, progress}],
  party: {role, scenario} }
```

`entities` упорядочены по ID (`core/ids.js`, `cmpId`). ID тел: `b0001`, не переиспользуются. У слияния новый ID и `parents`.

## Функции

| Модуль | Функция | Возвращает |
|---|---|---|
| `core/world.js` | `createWorld({profile, seed, step?, params?, bodies:[{kind,name,m,r,x,v,tracer?}], role?, scenario?})` | `{world \| null, diagnostics}` |
| | `physicalHash(w)`, `progressHash(w)` | sha-256; имена, ветвь и ревизия в физический хеш не входят |
| | `timeOf(w)`, `stepLength(w)`, `bodyOf(w, id)` | |
| `core/commands.js` | `apply(w, commands)` | `{world, events, diagnostics, accepted}` |
| `core/step.js` | `step(w)` | `{world, events, diagnostics, ok}`; при сбое `ok: false`, мир прежний с `halted` |
| | `run(w, ticks, until?)` | `{world, events, ok, diagnostics}` |
| `core/philox.js` | `philox(c0..c3, k0, k1)`, `uniform2(addr)`, `normal2(addr)`, `hazard(rate, dt)`, `occurs(addr, rate, dt)` | addr = `{seed, system, lineage, kind, tick, sample?}` |
| `systems/gravity.js` | `accelerations(bodies, G, epsilon)` | Float64Array 3n, порядок как у `bodies` |
| | `invariants(bodies, G, epsilon)` | `{kinetic, potential, heat, energy, mass, momentum, angular, center}` |
| `systems/orbit.js` | `circularSpeed(G, M, r, epsilon?)`, `barycentric(m1, m2, relX, relV)` → `[{x,v},{x,v}]` | |
| | `elements(a, b, G)` | `{distance, speed, energy, e, eVec, j, bound, semiMajor, periapsis, apoapsis, period}` |
| `scenarios/catalog.js` | `pairConfig({masses, distance, speedFactor, G, epsilon, noiseSigma, seed})` | конфигурация двух тел вокруг центра масс |
| `history/timeline.js` | `createTimeline(w)`; `advance(tl, n, shouldStop?)`; `issue(tl, command)`; `fork(tl, {from?, tick?, name?, change?})`; `worldAt(tl, branchId, tick, revision?)`; `activeBranch(tl)` | `tl` изменяема, миры внутри — нет; у ветви `root, head, log, marks, events, forkTick, forkHash` |
| `history/recorder.js` | `drift(w)` | `invariants` + `energyError` (доля), `momentumError`, `angularError` |
| `history/compare.js` | `firstDivergence(rowsA, rowsB, metric, tolerance)` | `{tick \| null, a, b, common}`; ряды — `branch.recorder.list()` |
| `io/files.js` | `worldFile(w)`, `experimentFile(tl, {title})` | объект; в файл — `JSON.stringify` |
| | `readFile(text)` | `{kind: 'universe'\|'experiment'\|'legacy'\|null, world?, data?, diagnostics}`; `null` — отказ |
| | `restoreExperiment(data)` | `{timeline, report:[{id, name, expected, actual, match}]}` — пересчёт с начала; `match: null` — слишком долго, взят снимок |
| `io/legacy1.js` | `readLegacy(data)` → `{config, report, diagnostics}`; `reconstruct(config)` → как `createWorld` | |
| `io/storage.js` | `createStorage({get, set, del})` → `{list(), save(text, meta), load(slot)}` | `save` → `{ok: true, revision}` или `{ok: false, reason}` |
| `observation/automata.js` | `TWINS`, `trace(world, actions, instrument?)`, `compareWorlds(a, b, {actions, instrument, maxPairs})` | `verdict: 'distinguished'\|'equivalent'\|'undecided'`, `actions` — кратчайший опыт |
| `runtime/host.js` | `createHost({post, now})` → `{handle(msg), pump(), frame()}` | часы передаются снаружи |

## Файл прототипа 1.0

`{version: '1.0', cosmology, philosophy, parameters: {gravityConstant, …}, objects: [{type, position:[3], velocity:[3], mass, …}], statistics: {totalTime}, camera}`

## Команды

`{id, tick, seq, branchId?, actorId?, kind, payload}`. На текущий такт — исполняется сразу (и на паузе), на будущий — ждёт, на прошедший — отказ `command.late`. Повтор `id` — предупреждение `command.duplicate`.

| kind | payload |
|---|---|
| `body.add` | поля тела без ID |
| `body.remove` | `{id}` |
| `body.edit` | `{id, set: {name?, kind?, m?, r?, x?, v?}}` |
| `param.set` | `{name, value}` |
| `task.start` | `{kind: 'orbit.circular', args: {primary, secondary}}` |
| `task.cancel` | — |
| `batch` | `{commands: [{kind, payload}]}` — целиком или никак |

## Событие и диагностика

Событие: `{id, tick, time, phase, kind, participants, causes, ruleId, origin: 'law'|'author', facts, visibility}`. Виды: `body.added|removed|edited|merged`, `param.changed`, `task.started|done|failed|cancelled`.

Диагностика: `{code, path, severity: 'error'|'warning', message, fix?}`.

## Порядок такта

Команды → толчки → подшаги (полушаг скорости → перемещение → столкновения → силы → полушаг скорости) → границы чисел и баланс энергии → задания. Обычно подшаг один; при сближении — до 256. Сбой возвращает прежний мир с `halted`: `number.range`, `balance.energy`, `contact.halt`, `contact.limit`, `gravity.coincident`.

## Исполнитель

Запросы (`host.handle`): `new, validate, play, speed, stops, step, command, fork, pairSpeed, undo, select, rename, remove, seek, series, compare, bodiesOf, hash, export, saved, inspect, commit`. 
| Запрос | Поля | Замечание |
|---|---|---|
| `new` | `config, task?` | `task` = `{kind, args}` |
| `play` / `speed` / `stops` / `step` | `on` / `value` (T в секунду) / `on` / `n` | `step` ставит на паузу |
| `command` | `kind, payload` | всегда на текущий такт; при просмотре прошлого создаёт ветвь |
| `fork` | `from?, tick?, name?, change?, commands?` | `change` — только описание, правку несут `commands` |
| `pairSpeed` | `factor, inCopy, from?, tick?, name?` | доля круговой скорости |
| `seek` | `tick` или `null` | просмотр; `hash` и `export universe` относятся к показанному такту |
| `series` | `have: {ветвь: {stride, tick}}` | только недостающее |
| `inspect` → `commit` | `text` | разбор без замены мира, затем замена |

`validate` отвечает `ok: true` всегда, смотреть `diagnostics`. Пакет проверяется после каждой команды, поэтому поменять два тела местами одним пакетом нельзя: нужна промежуточная точка.

На каждый приходит `{type:'reply', req, gen, ok, diagnostics, …}` и кадр `{type:'frame', gen, …}`. `gen` растёт при смене мира: сообщения старого мира интерфейс отбрасывает.
