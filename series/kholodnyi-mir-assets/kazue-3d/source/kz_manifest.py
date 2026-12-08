"""
Манифест outfits.json для просмотрщика: части тела, слоты, вещи,
комплекты и позы. Формат описан в CONTRACT.md.
"""

import json


CHARACTER = {
    "name": "Кадзуэ Осанаи",
    "summary": (
        "Япония, около 28 лет, специалист по наведению на международном космодроме "
        "на Мадагаскаре. Компетентный инженер. Верит, что люди могут работать сообща, "
        "не отказываясь от верности своей стране. Облик: прямые чёрные волосы до "
        "подбородка, светлая рубашка с закатанными рукавами."
    ),
    "sources": [
        "«Холодный мир» — библия сериала, раздел «Пятёрка сотрудников космодрома»",
        "Кадр 04 «Ночная столовая» — светлая рубашка, каре с чёлкой",
        "Кадр 06 «Ливень: Циури останавливает тягач» — рабочий комбинезон, нашивка, ремень, перчатки",
        "Кадр 07 «Старт из диспетчерской» — рубашка в тёплом свете пуска",
    ],
}

BODY_PARTS = [
    {"id": "Body_Torso", "name": "Корпус", "meshes": ["Body_Torso"]},
    {"id": "Body_UpperArms", "name": "Плечи", "meshes": ["Body_UpperArms"]},
    {"id": "Body_Hands", "name": "Кисти", "meshes": ["Body_Hands"]},
    {"id": "Body_Legs", "name": "Ноги", "meshes": ["Body_Legs"]},
    {"id": "Body_Forearms", "name": "Предплечья", "meshes": ["Body_Forearms"]},
    {"id": "Body_Wrists", "name": "Запястья", "meshes": ["Body_Wrists"]},
    {"id": "Body_Feet", "name": "Стопы", "meshes": ["Body_Feet"]},
    {"id": "Under_Top", "name": "Майка", "meshes": ["Under_Top"]},
    {"id": "Under_Shorts", "name": "Шорты", "meshes": ["Under_Shorts"]},
]

ALWAYS_VISIBLE = [
    "Body_Head", "Body_Neckline",
    "Face_Eyes", "Face_Brows", "Face_Mouth", "Hair",
]

SLOTS = [
    {"id": "top", "name": "Верх"},
    {"id": "bottom", "name": "Низ"},
    {"id": "feet", "name": "Обувь"},
    {"id": "hands", "name": "Руки"},
    {"id": "outer", "name": "Поверх"},
    {"id": "waist", "name": "Пояс"},
    {"id": "badge", "name": "Знаки"},
    {"id": "head", "name": "Головной убор"},
    {"id": "neck", "name": "Украшения"},
    {"id": "ears", "name": "Гарнитура", "kind": "prop"},
    {"id": "prop_r", "name": "В правой руке", "kind": "prop"},
]

# Реквизит: надевается сам вместе с позой (поле props у позы) и снимается при
# переходе в позу, которой нет в его списке poses (autoRemove)
PROP_GARMENTS = [
    {"id": "pencil", "name": "Карандаш", "description": "Пишет в журнале смены, ведёт линию по чертежу.",
     "slots": ["prop_r"], "meshes": ["Pencil"], "poses": ["draw", "console"]},
    {"id": "headset", "name": "Гарнитура", "description": "Наушники диспетчера с микрофоном на штанге.",
     "slots": ["ears"], "meshes": ["Headset"],
     "poses": ["console", "sit", "draw", "window", "stand", "breath", "apose"]},
    {"id": "handset", "name": "Телефонная трубка", "description": "Карболитовая трубка с витым шнуром (карточка 39).",
     "slots": ["prop_r"], "meshes": ["Handset"], "poses": ["phone"]},
    {"id": "radio_mic", "name": "Тангента рации", "description": "Ручной микрофон с витым шнуром к поясу (карточка 28).",
     "slots": ["prop_r"], "meshes": ["RadioMic"], "poses": ["radio"]},
    {"id": "shovel", "name": "Лопата", "description": "Штыковая лопата с деревянным черенком (карточка 33).",
     "slots": ["prop_r"], "meshes": ["Shovel"], "poses": ["dig"]},
    {"id": "archive_box", "name": "Архивный ящик", "description": "Картонный ящик с верёвочной ручкой и ярлыком (карточка 33).",
     "slots": ["prop_r"], "meshes": ["ArchiveBox"], "poses": ["carry"]},
    {"id": "flashlight", "name": "Фонарь", "description": "Армейский фонарь в оливковой краске (карточка 18).",
     "slots": ["prop_r"], "meshes": ["Flashlight"], "poses": ["road"]},
]
for _g in PROP_GARMENTS:
    _g.setdefault("hides", [])
    _g.setdefault("requires", [])
    _g["autoRemove"] = True

# Вещи дополнительного гардероба — не с кадров, придуманы в духе мира сериала
EXTRA_GARMENTS = [
    {
        "id": "jacket",
        "name": "Жакет",
        "description": "Приталенный тёмно-синий жакет с лацканами, баской и клапанами карманов, на трёх пуговицах.",
        "slots": ["top"],
        "meshes": ["Jacket"],
        "hides": ["Body_Torso", "Body_UpperArms", "Body_Forearms", "Under_Top"],
        "requires": [],
    },
    {
        "id": "skirt",
        "name": "Юбка-карандаш",
        "description": "Ниже колена, из той же ткани, что жакет.",
        "slots": ["bottom"],
        "meshes": ["Skirt"],
        "hides": ["Under_Shorts"],
        "requires": [],
    },
    {
        "id": "necklace",
        "name": "Жемчужная нить",
        "description": "Короткая нить жемчуга к официальному костюму.",
        "slots": ["neck"],
        "meshes": ["Necklace"],
        "hides": [],
        "requires": [],
    },
    {
        "id": "bikini_top",
        "name": "Лиф купальника",
        "description": "Бандо в горошек, по моде 1950-х.",
        "slots": ["top"],
        "meshes": ["Bikini_Top"],
        "hides": ["Under_Top"],
        "requires": [],
        # под купальником только бельё: его скрыть, а не утапливать (у подмышек
        # утопленная майка видна по шву)
        "hideMode": "hide",
    },
    {
        "id": "bikini_bottom",
        "name": "Трусики купальника",
        "description": "Высокая посадка, в горошек.",
        "slots": ["bottom"],
        "meshes": ["Bikini_Bottom"],
        "hides": ["Under_Shorts"],
        "requires": [],
        # под купальником только бельё: его скрыть, а не утапливать (у подмышек
        # утопленная майка видна по шву)
        "hideMode": "hide",
    },
    {
        "id": "hat",
        "name": "Соломенная шляпа",
        "description": "Широкие поля, красная лента.",
        "slots": ["head"],
        "meshes": ["Hat"],
        "hides": [],
        "requires": [],
    },
    {
        "id": "sandals",
        "name": "Сандалии",
        "description": "Кожаная подошва, ремешки через пальцы и вокруг щиколотки.",
        "slots": ["feet"],
        "meshes": ["Sandals"],
        "hides": [],
        "requires": [],
    },
    {
        "id": "cardigan",
        "name": "Вязаный кардиган",
        "description": "Свободный, на пуговицах, с мягкими манжетами.",
        "slots": ["top"],
        "meshes": ["Cardigan"],
        "hides": ["Body_Torso", "Body_UpperArms", "Body_Forearms", "Under_Top"],
        "requires": [],
    },
    {
        "id": "home_trousers",
        "name": "Фланелевые брюки",
        "description": "Широкие домашние брюки в клетку, с манжетами-резинками.",
        "slots": ["bottom"],
        "meshes": ["HomeTrousers"],
        "hides": ["Body_Legs", "Under_Shorts"],
        "requires": [],
    },
    {
        "id": "slippers",
        "name": "Тапочки",
        "description": "Войлочные, без задника.",
        "slots": ["feet"],
        "meshes": ["Slippers"],
        "hides": [],
        "requires": [],
    },
    {
        "id": "labcoat",
        "name": "Белый халат",
        "description": "Рабочий халат до колен с поясом, нагрудным и боковыми карманами — поверх рубашки и брюк.",
        "slots": ["outer"],
        "meshes": ["LabCoat"],
        "hides": ["Body_Torso", "Body_UpperArms", "Under_Top"],
        "requires": [],
    },
]

# Третья очередь — по сценам библии
STORY_GARMENTS = [
    {
        "id": "raincoat",
        "name": "Дождевик",
        "description": "Прорезиненный плащ ниже колена с поясом, клапанами карманов и крупными пуговицами — для тропических ливней.",
        "slots": ["outer"],
        "meshes": ["Raincoat"],
        "hides": ["Body_Torso", "Body_UpperArms", "Body_Forearms", "Under_Top", "Under_Shorts"],
        "requires": [],
    },
    {
        "id": "raincoat_hood",
        "name": "Капюшон",
        "description": "Капюшон дождевика поверх волос.",
        "slots": ["head"],
        "meshes": ["Raincoat_Hood"],
        "hides": [],
        "requires": ["raincoat"],
    },
    {
        "id": "work_jacket",
        "name": "Рабочая куртка",
        "description": "Послевоенная куртка из выцветшего синего твила, до бедра, с манжетами и нагрудными карманами — как у инженеров площадки.",
        "slots": ["outer"],
        "meshes": ["WorkJacket"],
        "hides": ["Body_Torso", "Body_UpperArms", "Body_Forearms", "Under_Top"],
        "requires": [],
    },
    {
        "id": "kimono",
        "name": "Кимоно",
        "description": "Тёмное индиго, сакура и волны сэйгаиха у подола и на рукавах-тамото, белый воротник нижнего кимоно.",
        "slots": ["top", "bottom"],
        "meshes": ["Kimono"],
        "hides": ["Body_Torso", "Body_UpperArms", "Body_Forearms", "Body_Legs", "Under_Top", "Under_Shorts"],
        "requires": [],
    },
    {
        "id": "obi",
        "name": "Оби",
        "description": "Золотистая парча с узором «кикко», бант о-тайко на спине, розовое обиагэ и красный шнур обидзимэ.",
        "slots": ["waist"],
        "meshes": ["Obi"],
        "hides": [],
        "requires": ["kimono"],
    },
    {
        "id": "tabi_zori",
        "name": "Таби и дзори",
        "description": "Белые носки таби и сандалии дзори с бордовыми ремешками-ханао.",
        "slots": ["feet"],
        "meshes": ["TabiZori"],
        "hides": ["Body_Feet"],
        "requires": [],
    },
]

GARMENTS = [
    {
        "id": "shirt",
        "name": "Светлая рубашка",
        "description": "Отложной воротник, расстёгнута на две пуговицы, рукава закатаны до локтя, нагрудный карман.",
        "slots": ["top"],
        "meshes": ["Shirt"],
        "hides": ["Body_Torso", "Body_UpperArms", "Under_Top"],
        "requires": [],
        "variants": [
            {"id": "white", "name": "Светлая (кадр 04)", "material": "Shirt",
             "texture": "model/textures/shirt_white.png"},
            {"id": "rose", "name": "Тёплая (кадр 07)", "material": "Shirt",
             "texture": "model/textures/shirt_rose.png"},
        ],
    },
    {
        "id": "trousers",
        "name": "Тёмные брюки",
        "description": "Прямой крой, рубашка заправлена.",
        "slots": ["bottom"],
        "meshes": ["Trousers"],
        "hides": ["Body_Legs", "Under_Shorts"],
        "requires": [],
    },
    {
        "id": "coverall",
        "name": "Рабочий комбинезон",
        "description": "Бежевый, с закатанными рукавами, планкой на пуговицах и двумя нагрудными карманами (кадр 06).",
        "slots": ["top", "bottom"],
        "meshes": ["Coverall"],
        "hides": ["Body_Torso", "Body_UpperArms", "Body_Legs", "Under_Top", "Under_Shorts"],
        "requires": [],
    },
    {
        "id": "patch",
        "name": "Нашивка с флагом",
        "description": "Знак державы на левом рукаве комбинезона (кадр 06).",
        "slots": ["badge"],
        "meshes": ["Coverall_Patch"],
        "hides": [],
        "requires": ["coverall"],
    },
    {
        "id": "belt",
        "name": "Ремень",
        "description": "Коричневый кожаный ремень с металлической пряжкой поверх комбинезона.",
        "slots": ["waist"],
        "meshes": ["Belt"],
        "hides": [],
        "requires": ["coverall"],
    },
    {
        "id": "gloves",
        "name": "Рабочие перчатки",
        "description": "Светлые тканевые перчатки (кадр 06).",
        "slots": ["hands"],
        "meshes": ["Gloves"],
        "hides": ["Body_Hands", "Body_Wrists"],
        "requires": [],
    },
    {
        "id": "shoes",
        "name": "Туфли",
        "description": "Коричневые кожаные туфли на низком ходу.",
        "slots": ["feet"],
        "meshes": ["Shoes"],
        "hides": ["Body_Feet"],
        "requires": [],
        "variants": [
            {"id": "brown", "name": "Коричневые", "material": "Shoes",
             "texture": "model/textures/leather_shoes.png"},
            {"id": "black", "name": "Чёрные", "material": "Shoes",
             "texture": "model/textures/leather_shoes_black.png"},
        ],
    },
    {
        "id": "boots",
        "name": "Рабочие ботинки",
        "description": "Коричневые ботинки до щиколотки, под штанинами комбинезона.",
        "slots": ["feet"],
        "meshes": ["Boots"],
        "hides": ["Body_Feet"],
        "requires": [],
    },
]

OUTFITS = [
    {
        "id": "canteen",
        "name": "Ночная смена",
        "source": "кадр 04, библия",
        "description": "Светлая рубашка с закатанными рукавами, тёмные брюки, туфли — как в столовой после смены.",
        "garments": ["shirt", "trousers", "shoes"],
        "variants": {"shirt": "white", "shoes": "brown"},
    },
    {
        "id": "launch",
        "name": "Старт",
        "source": "кадр 07",
        "description": "Та же рубашка в тёплом свете пуска за окном диспетчерской.",
        "garments": ["shirt", "trousers", "shoes"],
        "variants": {"shirt": "rose", "shoes": "brown"},
    },
    {
        "id": "downpour",
        "name": "Ливень",
        "source": "кадр 06",
        "description": "Рабочий комбинезон с нашивкой, ремень, перчатки и ботинки — у кабельного канала под тропическим ливнем.",
        "garments": ["coverall", "patch", "belt", "gloves", "boots"],
    },
    {
        "id": "base",
        "name": "Без одежды (бельё)",
        "source": "служебный",
        "description": "Базовое тело с бельём — для проверки и для подгонки своей одежды в редакторе.",
        "garments": [],
    },
]

STORY_OUTFITS = [
    {
        "id": "rain",
        "name": "Под ливнем",
        "source": "библия: тропические ливни на Мадагаскаре",
        "description": "Дождевик с капюшоном поверх рубашки и брюк, рабочие ботинки.",
        "garments": ["shirt", "trousers", "boots", "raincoat", "raincoat_hood"],
        "variants": {"shirt": "white"},
    },
    {
        "id": "postwar",
        "name": "Рабочая куртка",
        "source": "библия: рабочие куртки инженеров площадки",
        "description": "Послевоенная рабочая куртка, светлая рубашка, тёмные брюки, ботинки.",
        "garments": ["shirt", "trousers", "boots", "work_jacket"],
        "variants": {"shirt": "white"},
    },
    {
        "id": "court",
        "name": "Аудиенция при дворе",
        "source": "библия: Кадзуэ просит императора о частном разговоре",
        "description": "Кимоно с узором у подола, парчовый оби с о-тайко, таби и дзори.",
        "garments": ["kimono", "obi", "tabi_zori"],
    },
]

EXTRA_OUTFITS = [
    {
        "id": "reception",
        "name": "Официальный приём",
        "source": "придумано (не с кадров)",
        "description": "Тёмно-синий костюм с юбкой-карандашом, жемчуг, чёрные туфли — на приёме делегаций.",
        "garments": ["jacket", "skirt", "necklace", "shoes"],
        "variants": {"shoes": "black"},
    },
    {
        "id": "beach",
        "name": "Пляж",
        "source": "придумано (не с кадров)",
        "description": "Раздельный купальник по моде 1950-х, соломенная шляпа, сандалии — мадагаскарский берег.",
        "garments": ["bikini_top", "bikini_bottom", "hat", "sandals"],
    },
    {
        "id": "swimming",
        "name": "Купание",
        "source": "придумано (не с кадров)",
        "description": "Только купальник — для плавания (шляпу и сандалии в воду не берут).",
        "garments": ["bikini_top", "bikini_bottom"],
    },
    {
        "id": "home",
        "name": "Дома",
        "source": "придумано (не с кадров)",
        "description": "Вязаный кардиган, фланелевые брюки, тапочки.",
        "garments": ["cardigan", "home_trousers", "slippers"],
    },
    {
        "id": "labcoat_outfit",
        "name": "В халате",
        "source": "придумано (не с кадров)",
        "description": "Белый халат поверх рубашки и брюк — для работы в диспетчерской.",
        "garments": ["shirt", "trousers", "shoes", "labcoat"],
        "variants": {"shirt": "white", "shoes": "brown"},
    },
]

POSES = [
    {"id": "stand", "name": "Стоит", "clip": "Pose_Stand"},
    {"id": "breath", "name": "Дыхание", "clip": "Idle_Breath", "loop": True},
    {"id": "kneel", "name": "У канала (кадр 06)", "clip": "Pose_Kneel"},
    {"id": "window", "name": "У окна (кадр 07)", "clip": "Pose_Window", "expression": "smile"},
    {"id": "draw", "name": "Над чертежом (кадр 04)", "clip": "Pose_Draw",
     "props": ["pencil"], "expression": "focus"},
    {"id": "sit", "name": "Сидит за столом (кадр 04)", "clip": "Pose_Sit", "expression": "downcast"},
    {"id": "console", "name": "За пультом", "clip": "Pose_Console",
     "props": ["headset", "pencil"], "expression": "focus"},
    {"id": "listen", "name": "Слушает у двери (карточка 24)", "clip": "Pose_Listen", "expression": "listen"},
    {"id": "bedside", "name": "У кровати (карточка 23)", "clip": "Pose_Bedside", "expression": "calm"},
    {"id": "dig", "name": "Копает (карточка 33)", "clip": "Pose_Dig",
     "props": ["shovel"], "expression": "focus"},
    {"id": "carry", "name": "Несёт ящик (карточка 33)", "clip": "Pose_Carry", "props": ["archive_box"]},
    {"id": "radio", "name": "По рации (карточка 28)", "clip": "Pose_Radio",
     "props": ["radio_mic"], "expression": "speak"},
    {"id": "phone", "name": "У телефона (карточка 39)", "clip": "Pose_Phone",
     "props": ["handset"], "expression": "listen"},
    {"id": "road", "name": "Дорога под холмом (карточка 18)", "clip": "Pose_Road",
     "props": ["flashlight"], "expression": "listen"},
    {"id": "door", "name": "За дверью (сцена 24)", "clip": "Pose_Door"},
    {"id": "hide", "name": "Прячет вещь", "clip": "Pose_Hide"},
    {"id": "swim", "name": "Плавание кролем", "clip": "Swim_Crawl", "loop": True, "floor": False},
    {"id": "apose", "name": "A-поза (исходная)", "clip": "Pose_A"},
]

# Для проверки совместимости поз (kz_posefit): какие части тела не проверять
# на проступание сквозь вещи — по умолчанию проверяются все видимые.
ALWAYS_HIDDEN_FOR_CHECK = []
# Позы с туго согнутым локтем: предплечье прижато к плечу (у живого человека
# мягкие ткани здесь сжимаются), проступание предплечья у сгиба не считается
FOLDED_ELBOW_POSES = {
    "phone": ["Body_Forearms", "Body_Wrists"],
}
SKIP_FOR_CHECK = []


def expressions():
    """Выражения лица — из kz_textures.EXPRESSIONS (там же их рисование)."""
    import kz_textures as T
    out = []
    for e in T.EXPRESSIONS:
        files = T.expression_files(e)
        out.append({"id": e["id"], "name": e["name"], "source": e["source"],
                    "textures": {m: "model/textures/" + f for m, f in files.items()}})
    return out


def manifest():
    return {
        "model": "model/kazue.gltf",
        "coverInset": 0.006,
        "character": CHARACTER,
        "bodyParts": BODY_PARTS,
        "alwaysVisible": ALWAYS_VISIBLE,
        "slots": SLOTS,
        "garments": GARMENTS + EXTRA_GARMENTS + STORY_GARMENTS + PROP_GARMENTS,
        "outfits": OUTFITS[:3] + STORY_OUTFITS + EXTRA_OUTFITS + OUTFITS[3:],
        "poses": POSES,
        "expressions": expressions(),
        "defaultExpression": "calm",
        "defaultOutfit": "canteen",
        "defaultPose": "stand",
    }


def write_manifest(path, pose_fit=None):
    """
    pose_fit — (allowed, notes) из kz_posefit.analyse: у каждой вещи появляются
    поля poses (допустимые позы) и poseNotes (почему в остальных — нет).
    """
    data = manifest()
    if pose_fit:
        allowed, notes = pose_fit
        for g in data["garments"]:
            if g.get("autoRemove"):
                continue  # у реквизита позы заданы по смыслу
            g["poses"] = allowed.get(g["id"], [p["id"] for p in POSES])
            if notes.get(g["id"]):
                g["poseNotes"] = notes[g["id"]]
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write("\n")
