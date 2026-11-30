"""
Проверка корректности модели Кадзуэ.

Запуск:  python3 kz_check.py [путь к kazue.blend] [папка для отчёта]

Что проверяется:
  1. Пропорции в позе «стоит» против таблицы долей роста Дриллиса — Контини
     (классическая антропометрическая таблица; выведена по мужской выборке,
     для женщин плечи обычно уже, таз — шире).
  2. Сетка тела: замкнутость (после сшивания частей), ориентация нормалей,
     симметрия относительно плоскости X = 0.
  3. Веса скелета: сумма весов, число влияний на вершину (в glTF — не больше 4).
  4. Позы: опора на пол, растяжение и сжатие рёбер кожи, проступание
     одних слоёв сквозь другие (кожа, бельё, одежда).
"""

import json
import os
import sys

import numpy as np
import bpy
import bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import kz_poses as PS  # noqa: E402


H_REF = 1.58

# Доли роста по Дриллису — Контини (уровни над полом и длины сегментов)
CANON_LEVELS = {
    "подбородок": 0.870,
    "плечевой сустав": 0.818,
    "соски": 0.720,
    "локоть (руки опущены)": 0.630,
    "тазобедренный сустав": 0.530,
    "запястье (руки опущены)": 0.485,
    "кончики пальцев": 0.377,
    "колено": 0.285,
    "лодыжка": 0.039,
}

CANON_LENGTHS = {
    "голова (подбородок — макушка)": 0.130,
    "плечо": 0.186,
    "предплечье": 0.146,
    "кисть": 0.108,
    "бедро": 0.245,
    "голень": 0.246,
    "стопа (длина)": 0.152,
    "стопа (ширина)": 0.055,
    "ширина плеч": 0.259,
    "ширина таза": 0.191,
}


# ---------------------------------------------------------------------------
# Вспомогательное
# ---------------------------------------------------------------------------

def evaluated(obj):
    """Вершины и нормали сетки после деформации скелетом (мир)."""
    dg = bpy.context.evaluated_depsgraph_get()
    ev = obj.evaluated_get(dg)
    me = ev.to_mesh()
    mw = obj.matrix_world
    v = np.array([tuple(mw @ x.co) for x in me.vertices])
    n = np.array([tuple((mw.to_3x3() @ x.normal).normalized()) for x in me.vertices])
    faces = [tuple(p.vertices) for p in me.polygons]
    ev.to_mesh_clear()
    return v, n, faces


def bvh_of(v, faces):
    return BVHTree.FromPolygons([tuple(p) for p in v], faces)


def bone_head(arm, name):
    return np.array(arm.matrix_world @ arm.pose.bones[name].head)


def bone_tail(arm, name):
    return np.array(arm.matrix_world @ arm.pose.bones[name].tail)


def body_objects():
    return [o for o in bpy.data.objects if o.type == "MESH" and o.name.startswith("Body_")]


# ---------------------------------------------------------------------------
# 1. Пропорции
# ---------------------------------------------------------------------------

def proportions(arm):
    PS.POSE_BUILDERS["Pose_Stand"](arm)
    bpy.context.view_layer.update()
    parts = {o.name: evaluated(o) for o in body_objects()}
    allv = np.vstack([p[0] for p in parts.values()])
    height = allv[:, 2].max()
    H = height

    hands = parts["Body_Hands"][0]
    head = parts["Body_Head"][0]
    torso = np.vstack([parts["Body_Torso"][0], parts["Body_UpperArms"][0]])
    legs = parts["Body_Legs"][0]
    feet = parts["Body_Feet"][0]
    left_foot = feet[feet[:, 0] > 0]

    # подбородок — нижняя из выступающих вперёд точек лица (шея под челюстью глубже)
    chin = head[(np.abs(head[:, 0]) < 0.01) & (head[:, 1] < -0.045)][:, 2].min()
    tor = parts["Body_Torso"][0]
    breast = tor[(tor[:, 2] > 1.05) & (tor[:, 2] < 1.25)]
    nipple_z = breast[np.argmin(breast[:, 1])][2]

    levels = {
        "подбородок": chin,
        "плечевой сустав": bone_head(arm, "upper_arm.L")[2],
        "соски": nipple_z,
        "локоть (руки опущены)": bone_head(arm, "forearm.L")[2],
        "тазобедренный сустав": bone_head(arm, "thigh.L")[2],
        "запястье (руки опущены)": bone_head(arm, "hand.L")[2],
        "кончики пальцев": hands[:, 2].min(),
        "колено": bone_head(arm, "shin.L")[2],
        "лодыжка": bone_head(arm, "foot.L")[2],
    }
    seg = lambda a, b: float(np.linalg.norm(bone_head(arm, b) - bone_head(arm, a)))
    shoulder_band = torso[(torso[:, 2] > 1.20) & (torso[:, 2] < 1.30)]
    hip_band = legs[(legs[:, 2] > 0.78) & (legs[:, 2] < 0.92)]
    lengths = {
        "голова (подбородок — макушка)": height - chin,
        "плечо": seg("upper_arm.L", "forearm.L"),
        "предплечье": seg("forearm.L", "hand.L"),
        "кисть": float(np.linalg.norm(bone_head(arm, "hand.L") - hands[hands[:, 0] > 0][np.argmin(hands[hands[:, 0] > 0][:, 2])])),
        "бедро": seg("thigh.L", "shin.L"),
        "голень": seg("shin.L", "foot.L"),
        "стопа (длина)": left_foot[:, 1].max() - left_foot[:, 1].min(),
        "стопа (ширина)": left_foot[:, 0].max() - left_foot[:, 0].min(),
        "ширина плеч": shoulder_band[:, 0].max() - shoulder_band[:, 0].min(),
        "ширина таза": hip_band[:, 0].max() - hip_band[:, 0].min(),
    }
    rows = []
    for k, frac in CANON_LEVELS.items():
        rows.append(("уровень", k, levels[k], frac * H, levels[k] / H, frac))
    for k, frac in CANON_LENGTHS.items():
        rows.append(("длина", k, lengths[k], frac * H, lengths[k] / H, frac))
    return H, rows


# ---------------------------------------------------------------------------
# 2. Сетка тела
# ---------------------------------------------------------------------------

def mesh_health():
    bpy.ops.object.select_all(action="DESELECT")
    copies = []
    for o in body_objects():
        c = o.copy()
        c.data = o.data.copy()
        bpy.context.scene.collection.objects.link(c)
        c.modifiers.clear()
        c.parent = None
        copies.append(c)
    for c in copies:
        c.select_set(True)
    bpy.context.view_layer.objects.active = copies[0]
    bpy.ops.object.join()
    joined = bpy.context.view_layer.objects.active
    bm = bmesh.new()
    bm.from_mesh(joined.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    boundary = sum(1 for e in bm.edges if e.is_boundary)
    nonmanifold = sum(1 for e in bm.edges if not e.is_manifold and not e.is_boundary)
    volume = bm.calc_volume(signed=True)
    v = np.array([tuple(x.co) for x in bm.verts])
    faces = [tuple(x.index for x in f.verts) for f in bm.faces]
    bvh = bvh_of(v, faces)
    mirrored = v * np.array([-1, 1, 1])
    d = np.array([bvh.find_nearest(Vector(p))[3] for p in mirrored])
    nfaces = len(bm.faces)
    bm.free()
    bpy.data.objects.remove(joined, do_unlink=True)
    return {
        "граней": nfaces,
        "открытых рёбер после сшивания": boundary,
        "неманифолдных рёбер": nonmanifold,
        "объём, л": round(volume * 1000, 2),
        "нормали наружу": volume > 0,
        "асимметрия: медиана, мм": round(float(np.median(d)) * 1000, 3),
        "асимметрия: максимум, мм": round(float(d.max()) * 1000, 3),
    }


# ---------------------------------------------------------------------------
# 3. Веса
# ---------------------------------------------------------------------------

def weights_health(arm):
    bones = {b.name for b in arm.data.bones if b.use_deform}
    total = over4 = bad_sum = 0
    lost = []
    for o in bpy.data.objects:
        if o.type != "MESH":
            continue
        names = {g.index: g.name for g in o.vertex_groups}
        for v in o.data.vertices:
            w = sorted((g.weight for g in v.groups if names.get(g.group) in bones and g.weight > 1e-4),
                       reverse=True)
            total += 1
            s = sum(w)
            if abs(s - 1.0) > 0.01:
                bad_sum += 1
            if len(w) > 4:
                over4 += 1
                lost.append(sum(w[4:]) / s)
    return {
        "вершин": total,
        "сумма весов ≠ 1": bad_sum,
        "больше 4 влияний": over4,
        "теряемая доля веса при обрезке до 4: макс.": round(max(lost), 3) if lost else 0.0,
    }


# ---------------------------------------------------------------------------
# 4. Позы
# ---------------------------------------------------------------------------

# (внутренний слой, внешний слой, пояснение): внутренний не должен выходить наружу
LAYER_PAIRS = [
    ("Under_Top", "Shirt", "майка под рубашкой"),
    ("Under_Top", "Coverall", "майка под комбинезоном"),
    ("Under_Shorts", "Trousers", "шорты под брюками"),
    ("Under_Shorts", "Coverall", "шорты под комбинезоном"),
    ("Body_Neckline", "Shirt", "шея и вырез под рубашкой"),
    ("Body_Forearms", "Shirt", "предплечья под закатанными рукавами"),
    ("Body_Forearms", "Coverall", "предплечья под рукавами комбинезона"),
    ("Body_Forearms", "Gloves", "предплечья под крагами перчаток"),
    ("Shirt", "Trousers", "заправленная рубашка под брюками"),
    ("Coverall", "Belt", "комбинезон под ремнём"),
    ("Boots", "Coverall", "голенища под штанинами"),
    ("Body_Legs", "Trousers", "ноги под брюками"),
    ("Body_Torso", "Shirt", "корпус под рубашкой"),
    ("Body_Torso", "Coverall", "корпус под комбинезоном"),
    ("Body_UpperArms", "Shirt", "плечи под рукавами"),
    ("Body_Legs", "Coverall", "ноги под комбинезоном"),
    ("Body_Hands", "Gloves", "кисти в перчатках"),
    ("Body_Feet", "Shoes", "стопы в туфлях"),
    ("Body_Feet", "Boots", "стопы в ботинках"),
    # дополнительный гардероб
    ("Skirt", "Jacket", "юбка под баской жакета"),
    ("Body_Legs", "Skirt", "ноги под юбкой"),
    ("Body_Torso", "Bikini_Top", "корпус под лифом купальника"),
    ("Body_Legs", "Bikini_Bottom", "бёдра под купальником"),
    ("Hair", "Hat", "волосы под шляпой"),
    ("HomeTrousers", "Cardigan", "домашние брюки под кардиганом"),
    ("Body_Torso", "Cardigan", "корпус под кардиганом"),
    ("Shirt", "LabCoat", "рубашка под халатом"),
    ("Trousers", "LabCoat", "брюки под халатом"),
    ("Body_Forearms", "Jacket", "предплечья в рукавах жакета"),
    ("Body_Forearms", "LabCoat", "предплечья в рукавах халата"),
    ("Body_Wrists", "Jacket", "запястья у манжет жакета"),
    ("Body_Wrists", "Cardigan", "запястья у манжет кардигана"),
    ("Body_Wrists", "LabCoat", "запястья у манжет халата"),
    ("Body_Wrists", "Gloves", "запястья под крагами перчаток"),
]


def poke_through(inner, outer, depth=0.005, body_bvh=None, min_depth=0.0):
    """
    Сколько вершин inner проступило сквозь outer и насколько (мм).
    Луч идёт от вершины внутрь (против её нормали): если на глубине до depth
    он встречает лицевую сторону внешнего слоя — значит, вершина оказалась
    снаружи ткани. Там, где внешнего слоя нет, луч ничего не встречает.
    """
    vi, ni, _ = inner
    vo, no, fo = outer
    bvh = bvh_of(vo, fo)
    count, worst = 0, 0.0
    for p, n in zip(vi, ni):
        n = Vector(n)
        if body_bvh is not None:
            # изнанка ткани (нормаль смотрит к телу) не может «проступить» наружу
            loc, _, _, _ = body_bvh.find_nearest(Vector(p))
            if loc is not None and n.dot(Vector(p) - loc) < 0:
                continue
        hit, nb, _, t = bvh.ray_cast(Vector(p) - n * 1e-4, -n, depth)
        if hit is None:
            continue
        if Vector(nb).dot(n) > 0.3 and t >= min_depth:  # лицевая сторона ткани
            count += 1
            worst = max(worst, t)
    return count, worst


def skin_strain(rest, posed, faces):
    edges = set()
    for f in faces:
        for i in range(len(f)):
            a, b = f[i], f[(i + 1) % len(f)]
            edges.add((min(a, b), max(a, b)))
    e = np.array(list(edges))
    l0 = np.linalg.norm(rest[e[:, 0]] - rest[e[:, 1]], axis=1)
    l1 = np.linalg.norm(posed[e[:, 0]] - posed[e[:, 1]], axis=1)
    r = l1 / np.maximum(l0, 1e-9)
    return float(np.percentile(r, 0.5)), float(np.percentile(r, 99.5)), float(r.min()), float(r.max())


def poses_check(arm):
    names = [o.name for o in bpy.data.objects if o.type == "MESH"]
    R = __import__("kz_rig")
    R.reset_pose(arm)
    bpy.context.view_layer.update()
    rest = {o.name: evaluated(o) for o in body_objects()}
    report = {}
    for pose in ("Pose_Stand", "Pose_Kneel", "Pose_Window", "Pose_Draw"):
        PS.POSE_BUILDERS[pose](arm)
        bpy.context.view_layer.update()
        ev = {n: evaluated(bpy.data.objects[n]) for n in names}
        body_v = np.vstack([ev[o.name][0] for o in body_objects()])
        body_f, base = [], 0
        for o in body_objects():
            body_f += [tuple(i + base for i in f) for f in ev[o.name][2]]
            base += len(ev[o.name][0])
        body_bvh = bvh_of(body_v, body_f)
        strain = {}
        for o in body_objects():
            lo, hi, mn, mx = skin_strain(rest[o.name][0], ev[o.name][0], rest[o.name][2])
            strain[o.name] = [round(lo, 2), round(hi, 2)]
        layers = []
        for inner, outer, label in LAYER_PAIRS:
            if inner in ev and outer in ev:
                c, w = poke_through(ev[inner], ev[outer], body_bvh=body_bvh)
                layers.append((label, c, round(w * 1000, 1)))
        report[pose] = {
            "нижняя точка тела, мм": round(float(body_v[:, 2].min()) * 1000, 1),
            "растяжение кожи (0.5 и 99.5 процентиль)": strain,
            "проступания": layers,
        }
    R.reset_pose(arm)
    return report


# ---------------------------------------------------------------------------

def main(blend, out_dir):
    bpy.ops.wm.open_mainfile(filepath=blend)
    arm = bpy.data.objects["Kazue_Armature"]
    if arm.animation_data:
        arm.animation_data.action = None
    for col in bpy.data.collections:
        col.hide_viewport = False
    os.makedirs(out_dir, exist_ok=True)
    H, rows = proportions(arm)
    result = {
        "рост, м": round(H, 4),
        "пропорции": [
            {"что": k, "тип": t, "модель, см": round(m * 100, 1), "канон, см": round(c * 100, 1),
             "откл., см": round((m - c) * 100, 1), "доля роста": round(fm, 3), "канон доли": fc}
            for t, k, m, c, fm, fc in rows
        ],
        "сетка тела": mesh_health(),
        "веса": weights_health(arm),
        "позы": poses_check(arm),
    }
    path = os.path.join(out_dir, "check_report.json")
    with open(path, "w", encoding="utf-8") as f:
        json.dump(result, f, ensure_ascii=False, indent=2, default=_plain)


def _plain(x):
    """numpy-типы → обычные числа для JSON."""
    if isinstance(x, (np.bool_,)):
        return bool(x)
    if isinstance(x, (np.integer,)):
        return int(x)
    return float(x)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, "..", "model", "kazue.blend"),
         sys.argv[2] if len(sys.argv) > 2 else os.path.join(HERE, "build"))
