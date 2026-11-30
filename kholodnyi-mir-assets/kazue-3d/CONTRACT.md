# Контракт между моделью и просмотрщиком

Корень комплекта: `/home/claude/work/kazue/` (в архиве — папка `kazue/`).

```
kazue/
  index.html                 просмотрщик (внешние css/js, ничего не встроено)
  css/viewer.css
  js/main.js                 точка входа (ES-модуль)
  js/...                     прочие модули просмотрщика
  vendor/three/              локальная копия three.js (build/three.module.js + examples/jsm/...)
  outfits.json               манифест одежды, поз и частей тела
  model/kazue.gltf           glTF 2.0, JSON с отступами
  model/kazue.bin
  model/textures/*.png       все текстуры внешние
  serve.py / serve.bat / serve.mjs   локальный сервер (ES-модули и fetch не работают с file://)
```

## Сцена glTF

- Единицы — метры, Y вверх (стандарт glTF), рост ~1.58 м, ступни на y = 0, лицом к +Z.
- Один скелет (Armature), все сетки — SkinnedMesh, привязаны к нему.
- Имена сеток (node.name) уникальны и совпадают с манифестом.
- Материалы — PBR c baseColorTexture; просмотрщик сам заменяет их на toon-материалы,
  сохраняя `map` (и `color`), с возможностью вернуть исходные PBR.
- Анимации glTF — позы (короткие клипы) и, возможно, зацикленное дыхание.

## outfits.json

```json
{
  "model": "model/kazue.gltf",
  "character": { "name": "Кадзуэ Осанаи", "summary": "...", "sources": ["..."] },
  "bodyParts": [
    { "id": "Body_Torso", "meshes": ["Body_Torso"] }
  ],
  "alwaysVisible": ["Body_Head", "Hair", "Face_Eyes", "Face_Brows", "Face_Mouth"],
  "slots": [
    { "id": "top",    "name": "Верх" },
    { "id": "bottom", "name": "Низ" },
    { "id": "hands",  "name": "Руки" },
    { "id": "feet",   "name": "Обувь" },
    { "id": "waist",  "name": "Пояс" },
    { "id": "badge",  "name": "Знаки" }
  ],
  "garments": [
    {
      "id": "shirt",
      "name": "Светлая рубашка",
      "slots": ["top"],
      "meshes": ["Shirt"],
      "hides": ["Body_Torso", "Body_UpperArms"],
      "requires": [],
      "variants": [
        { "id": "white", "name": "Светлая (кадр 04)", "material": "Shirt", "texture": "model/textures/shirt_white.png" },
        { "id": "rose",  "name": "Розоватая (кадр 07)", "material": "Shirt", "texture": "model/textures/shirt_rose.png" }
      ]
    }
  ],
  "outfits": [
    { "id": "canteen", "name": "Ночная смена", "source": "кадры 04, 07", "description": "...",
      "garments": ["shirt", "trousers", "shoes"], "variants": { "shirt": "white" } }
  ],
  "poses": [
    { "id": "stand", "name": "Стоит", "clip": "Pose_Stand" }
  ],
  "defaultOutfit": "canteen",
  "defaultPose": "stand"
}
```

Правила:
- Гарменты занимают слоты; надевание гармента снимает все другие, пересекающиеся с ним по слотам
  (комбинезон занимает `top` и `bottom`).
- `requires` — гарменты, без которых этот не надевается (например, нашивка требует комбинезон);
  при снятии требуемого снимается и зависимый.
- Видимость частей тела: часть скрыта, если её `id` есть в `hides` хотя бы одного надетого гармента.
- `variants` — смена текстуры у материала с именем `material` (без перезагрузки модели).
- Слот может остаться пустым (кроме того, что тело всё равно видно — бельё есть в базе тела).
- `garments[].poses` — id поз, в которых вещь допустима (нет поля — во всех);
  `garments[].poseNotes` — { id позы: почему нет }. Поза недоступна, если её не допускает
  хотя бы одна надетая вещь; вещь не надевается в позе, которую она не допускает.
- `poses[].floor: false` — поза без опоры (плавание): просмотрщик скрывает пол.
