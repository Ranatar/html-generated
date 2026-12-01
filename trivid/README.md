# Тривид

Редактор объёма по трём видам: спереди, сбоку, сверху. Объём — пересечение вытянутых силуэтов; поверх этого — части со сложением и вычитанием, глубина в видах, тела вращения, ручная правка вокселей, кадры анимации. Выход — пиксельные спрайты (свободная камера или ровная 2:1), карты для движков, листы с JSON, GIF, .vox, .obj, .glTF.

## Где открыть

- `../trivid.html` — вся страница одним файлом: открывается двойным щелчком, без сервера.
- `site/` — та же страница файлами (`index.html`, `app.js`, `worker.js`); рендер идёт в Worker из отдельного файла. Для неё нужен сервер: GitHub Pages или `python3 -m http.server` в папке `site/`.

На GitHub Pages репозитория (действие `.github/workflows/static.yml` выкладывает его целиком) это адреса
`https://ranatar.github.io/html-generated/trivid.html` и `https://ranatar.github.io/html-generated/trivid/site/`.
Сервер Тривиду не нужен: проекты хранятся в IndexedDB браузера, файлы отдаются обычным скачиванием. Хранилище привязано к адресу — у Pages, у файла с диска и у страницы на claude.ai проекты свои.

Страница рассчитана на Chrome 100+ и Firefox 100+ (в том числе Chrome 109 на Windows 7 и Firefox 115 ESR): сборка понижает синтаксис, в CSS нет `light-dark()`.

## Устройство

```
src/core/   ядро без DOM — работает на странице, в Worker и в Node
  model.js    проект → кадры → части → виды; сборка объёма, мёртвые пиксели, проекции, примеры
  camera.js   свободная камера и пиксельная (8 ракурсов, целочисленный шаг)
  render.js   лучи по вокселям: свет, AO, тени, sel-out, внутренний контур, дизеринг, чистка
  io.js       JSON v2 (RLE + base64), чертёж PNG, ZIP, PNG, GIF, .vox, .obj, .glTF, лист JSON, .gpl
src/ui/     страница: editor.js (холст), main.js (панели, история, предпросмотр, экспорт), util.js
src/worker.js  рендер в отдельном потоке
aseprite/   расширение для Aseprite (Lua-порт ядра + диалог)
test/       тесты ядра (node --test) и сверка Lua-ядра с JS (lupa)
cli.mjs     пакетный режим
build.mjs   сборка: dist/trivid.html (один файл) и site/ (файлами)
site/       собранная многофайловая страница — её отдаёт Pages
```

Оси: X вправо, Y вверх, Z к зрителю. Вид спереди — столбец x, строка r → Y = N−1−r; сбоку (с +X) — столбец u → Z = N−1−u; сверху — строка r → Z = r. Глубина пикселя — на сколько вокселей материал отступает от своей стороны.

## Команды

```
npm i                      # esbuild
node build.mjs             # → dist/trivid.html (≈180 КБ) и site/
cp dist/trivid.html ../trivid.html   # обновить однофайловую версию в корне репозитория
node --test test/core.test.mjs
node test/lua-ref.mjs chair /tmp/ref.json && python3 test/lua_test.py /tmp/ref.json aseprite/trivid.lua   # нужен pip install lupa
node cli.mjs чертежи/ --out листы/ --dirs 8 --cam pixel --mode lit --ao 50 --outline selout [--dx]
```

Пакетный режим принимает чертежи PNG 2N×2N и проекты JSON; на каждый вход пишет `имя.png`, `имя_normal.png` и `имя.json` (формат Aseprite/TexturePacker: кадры, теги направлений, точка опоры).

## Расширение для Aseprite

Скачайте «Расширение Aseprite (ZIP)» на странице или упакуйте `aseprite/trivid.lua` и `aseprite/package.json.txt` (как `package.json`) в zip, переименуйте в `.aseprite-extension` и откройте двойным щелчком. Команда — Edit → FX → «Тривид: объём по трём видам…». Спрайт должен быть 2N×2N в раскладке Тривида. Диалог показывает поворот и собирает лист направлений в новый спрайт (слои цвета и нормалей). Расширение — одна часть без глубины и правок; полная модель — на странице.

## Формат проекта v2

`{format:'trivid', version:2, N, palette[≤64], fps, sym, parts:[{id,name,mode:add|sub,kind:views|lathe,visible}], frames:[{data:{id:{off,col,ins}}, edits:[[индекс, цвет]]}], view}` — виды `col` и `ins` упакованы RLE + base64. Проект v1 открывается как одна часть.
