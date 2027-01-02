# Отчёт выпуска 0.8.0

Файл собирает `npm run release`. Проверки плана — в `status.md`, замеры — в `bench.md`.

- Страница: хеш `425264b4ccb2e69622f70d0c3f0ee7a1056779e3439815ccd4ee5cba58eb9385`.
- Ядро считалось: Intel(R) Xeon(R) Processor @ 2.80GHz, linux 6.18.44-fc-v5796, Node v22.24.0.
- Браузер: Chromium 159.0.8154.112; по HTTP, модули из src/ без сборки; рисование — canvas 2d; хранилище доступно; расчёт — worker; экран 1366 × 768 пикс, плотность 1.
- **Не запускалось**: Firefox, настоящая Windows 7, телефон и планшет. Узкие экраны проверялись окном 360 и 768 пикселей с касанием, которое изображает браузер.
- Временно недоступного нет; суженное по сравнению с планом перечислено в `decisions.md`.

## Если что-то сломалось

1. Потеряли мир — на главном экране есть три автосохранения и ваши точки; файл опыта открывается кнопкой «Открыть».
2. Расчёт остановился — страница предложит сохранить отчёт и вернуться к автосохранению.
3. Нужна прежняя версия — `git checkout` нужного коммита папки `physics/architect`: она ни от чего снаружи не зависит.
4. Ошибку описывают отчётом (клавиша M, «Сохранить отчёт») и файлом опыта. У численной ошибки первый расходящийся такт называет сверка файла при открытии; у ошибки экрана `npm run e2e` кладёт снимок в `/tmp/shots`, а последовательность действий — сам сценарий проверки.

## Миры каталога после 240 тактов

Ожидаемое — хеш из `worlds.json`, фактическое — этот прогон.

| Мир | Зерно | Тактов | Ожидаемый | Полученный | Итог |
|---|---|---|---|---|---|
| orbit | `orbit-0001` | 240 | `669612b8cb8a` | `669612b8cb8a` | совпал |
| sandbox | `sandbox-0001` | 240 | `c0f541f8d2a6` | `c0f541f8d2a6` | совпал |
| solar | `solar-0001` | 240 | `74db4de11bab` | `74db4de11bab` | совпал |
| binary | `binary-0001` | 240 | `432bd4955818` | `432bd4955818` | совпал |
| binarystart | `binarystart-0001` | 240 | `f1a5459aabbd` | `f1a5459aabbd` | совпал |
| nova | `nova-0001` | 240 | `401cd5a5beb4` | `401cd5a5beb4` | совпал |
| collapse | `collapse-0001` | 240 | `76fdcdda9ae6` | `76fdcdda9ae6` | совпал |
| cloud | `cloud-0001` | 240 | `de76eebbf1b3` | `de76eebbf1b3` | совпал |
| merger | `merger-0001` | 240 | `e3d6aa38800f` | `e3d6aa38800f` | совпал |
| galaxies | `galaxies-0001` | 240 | `488835b74f5c` | `488835b74f5c` | совпал |
| flyby | `flyby-0001` | 240 | `5cb4b154ca13` | `5cb4b154ca13` | совпал |
| rotation | `rotation-0001` | 240 | `16817483eb09` | `16817483eb09` | совпал |
| cluster | `cluster-0001` | 240 | `594e2a77c923` | `594e2a77c923` | совпал |
| bigbang | `bigbang-0001` | 240 | `a6d95aabf17f` | `a6d95aabf17f` | совпал |
| starless | `starless-0001` | 240 | `bf11f8d2f141` | `bf11f8d2f141` | совпал |
| steady | `steady-0001` | 240 | `7402904df2a8` | `7402904df2a8` | совпал |
| cyclic | `cyclic-0001` | 240 | `f3bb87f5acb6` | `f3bb87f5acb6` | совпал |
| inflation | `inflation-0001` | 240 | `8ed2b71d2f34` | `8ed2b71d2f34` | совпал |
| lambda | `lambda-0001` | 240 | `4b4fa4963096` | `4b4fa4963096` | совпал |
| ages | `ages-0001` | 240 | `af032ccd3d14` | `af032ccd3d14` | совпал |
| multiverse | `multiverse-0001` | 240 | `41764de5dd69` | `41764de5dd69` | совпал |
| genesis | `genesis-0001` | 240 | `8ff93c9d5dbd` | `8ff93c9d5dbd` | совпал |
| waste | `waste-0001` | 240 | `a2bb06ab07de` | `a2bb06ab07de` | совпал |
| ladder | `ladder-0001` | 240 | `84126e2dbe1b` | `84126e2dbe1b` | совпал |
| lastlight | `lastlight-0001` | 240 | `26017b500520` | `26017b500520` | совпал |
| observatories | `observatories-0001` | 240 | `f85421883700` | `f85421883700` | совпал |
| question | `question-0001` | 240 | `be1131a125f2` | `be1131a125f2` | совпал |
| theseus | `theseus-0001` | 240 | `2c64c03447f3` | `2c64c03447f3` | совпал |
| nested | `nested-0001` | 240 | `c43971772ff5` | `c43971772ff5` | совпал |
| carriers | `carriers-0001` | 240 | `cf17fa075a06` | `cf17fa075a06` | совпал |
| trace | `trace-0001` | 240 | `16e38ff24153` | `16e38ff24153` | совпал |
| hidden | `hidden-0001` | 240 | `f34e0d2553ed` | `f34e0d2553ed` | совпал |
| inner | `inner-0001` | 240 | `cfe0c6fd6f00` | `cfe0c6fd6f00` | совпал |
| idealism | `idealism-0001` | 240 | `9acd0088f8e4` | `9acd0088f8e4` | совпал |
| panpsychism | `panpsychism-0001` | 240 | `498179143479` | `498179143479` | совпал |
| process | `process-0001` | 240 | `65602b0a5c1e` | `65602b0a5c1e` | совпал |
| information | `information-0001` | 240 | `2abd8839b5ad` | `2abd8839b5ad` | совпал |
| emergentism | `emergentism-0001` | 240 | `9a3dec9c46d7` | `9a3dec9c46d7` | совпал |
| holography | `holography-0001` | 240 | `507bf9835e5c` | `507bf9835e5c` | совпал |
| twolevel | `twolevel-0001` | 240 | `6173f4e8b2f2` | `6173f4e8b2f2` | совпал |
| agent | `agent-0001` | 240 | `d260f667da07` | `d260f667da07` | совпал |
| comet | `comet-0001` | 240 | `6de3bbf42c75` | `6de3bbf42c75` | совпал |
| current | `current-0001` | 240 | `7d042342bf90` | `7d042342bf90` | совпал |
| wormhole | `wormhole-0001` | 240 | `d02a74e71840` | `d02a74e71840` | совпал |
| string | `string-0001` | 240 | `650d0caed4bd` | `650d0caed4bd` | совпал |
| branes | `branes-0001` | 240 | `c58406e8847c` | `c58406e8847c` | совпал |
| quantum | `quantum-0001` | 240 | `48eca9cb1bda` | `48eca9cb1bda` | совпал |
| splitmind | `splitmind-0001` | 240 | `0662d313bcbb` | `0662d313bcbb` | совпал |
