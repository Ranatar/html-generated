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
    {"id": "Body_Feet", "name": "Стопы", "meshes": ["Body_Feet"]},
    {"id": "Under_Top", "name": "Майка", "meshes": ["Under_Top"]},
    {"id": "Under_Shorts", "name": "Шорты", "meshes": ["Under_Shorts"]},
]

ALWAYS_VISIBLE = [
    "Body_Head", "Body_Neckline", "Body_Forearms",
    "Face_Eyes", "Face_Brows", "Face_Mouth", "Hair",
]

SLOTS = [
    {"id": "top", "name": "Верх"},
    {"id": "bottom", "name": "Низ"},
    {"id": "feet", "name": "Обувь"},
    {"id": "hands", "name": "Руки"},
    {"id": "waist", "name": "Пояс"},
    {"id": "badge", "name": "Знаки"},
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
        "hides": ["Body_Hands"],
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
        "variants": {"shirt": "white"},
    },
    {
        "id": "launch",
        "name": "Старт",
        "source": "кадр 07",
        "description": "Та же рубашка в тёплом свете пуска за окном диспетчерской.",
        "garments": ["shirt", "trousers", "shoes"],
        "variants": {"shirt": "rose"},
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

POSES = [
    {"id": "stand", "name": "Стоит", "clip": "Pose_Stand"},
    {"id": "breath", "name": "Дыхание", "clip": "Idle_Breath", "loop": True},
    {"id": "kneel", "name": "У канала (кадр 06)", "clip": "Pose_Kneel"},
    {"id": "window", "name": "У окна (кадр 07)", "clip": "Pose_Window"},
    {"id": "draw", "name": "Над чертежом (кадр 04)", "clip": "Pose_Draw"},
    {"id": "apose", "name": "A-поза (исходная)", "clip": "Pose_A"},
]


def manifest():
    return {
        "model": "model/kazue.gltf",
        "character": CHARACTER,
        "bodyParts": BODY_PARTS,
        "alwaysVisible": ALWAYS_VISIBLE,
        "slots": SLOTS,
        "garments": GARMENTS,
        "outfits": OUTFITS,
        "poses": POSES,
        "defaultOutfit": "canteen",
        "defaultPose": "stand",
    }


def write_manifest(path):
    with open(path, "w", encoding="utf-8") as f:
        json.dump(manifest(), f, ensure_ascii=False, indent=2)
        f.write("\n")
