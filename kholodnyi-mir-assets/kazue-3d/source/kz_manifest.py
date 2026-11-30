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
]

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
    },
    {
        "id": "bikini_bottom",
        "name": "Трусики купальника",
        "description": "Высокая посадка, в горошек.",
        "slots": ["bottom"],
        "meshes": ["Bikini_Bottom"],
        "hides": ["Under_Shorts"],
        "requires": [],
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
        "hides": ["Body_Torso", "Body_UpperArms", "Body_Forearms", "Under_Top"],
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
    {"id": "window", "name": "У окна (кадр 07)", "clip": "Pose_Window"},
    {"id": "draw", "name": "Над чертежом (кадр 04)", "clip": "Pose_Draw"},
    {"id": "sit", "name": "Сидит за столом (кадр 04)", "clip": "Pose_Sit"},
    {"id": "door", "name": "За дверью (сцена 24)", "clip": "Pose_Door"},
    {"id": "hide", "name": "Прячет вещь", "clip": "Pose_Hide"},
    {"id": "swim", "name": "Плавание кролем", "clip": "Swim_Crawl", "loop": True, "floor": False},
    {"id": "apose", "name": "A-поза (исходная)", "clip": "Pose_A"},
]

# Для проверки совместимости поз (kz_posefit): какие части тела не проверять
# на проступание сквозь вещи — по умолчанию проверяются все видимые.
ALWAYS_HIDDEN_FOR_CHECK = []
SKIP_FOR_CHECK = []


def manifest():
    return {
        "model": "model/kazue.gltf",
        "character": CHARACTER,
        "bodyParts": BODY_PARTS,
        "alwaysVisible": ALWAYS_VISIBLE,
        "slots": SLOTS,
        "garments": GARMENTS + EXTRA_GARMENTS,
        "outfits": OUTFITS[:3] + EXTRA_OUTFITS + OUTFITS[3:],
        "poses": POSES,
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
            g["poses"] = allowed.get(g["id"], [p["id"] for p in POSES])
            if notes.get(g["id"]):
                g["poseNotes"] = notes[g["id"]]
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write("\n")
