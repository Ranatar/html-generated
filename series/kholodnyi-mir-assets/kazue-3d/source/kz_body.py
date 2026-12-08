"""
Тело в Blender: импорт поверхности из kz_sdf, прореживание, сглаживание,
привязка к скелету и разбиение на части (для скрытия под одеждой).
"""

import numpy as np
import bpy
import bmesh

import kz_params as P
import kz_blender_util as U
import kz_rig as R


BODY_FACES = 46000   # всё тело, кроме головы
HEAD_FACES = 16000   # голова и шея — отдельный, более плотный бюджет
HEAD_LEVEL = 1.335


def _decimate_two_pass(obj):
    """
    Прореживание в два прохода: сначала только голова до HEAD_FACES,
    затем всё остальное до BODY_FACES (голова защищена группой вершин).
    В модификаторе Decimate группа вершин — область, которую прореживают.
    """
    group_name = "_head_density"
    group = obj.vertex_groups.new(name=group_name)
    v = U.vertices_np(obj)
    group.add(np.where(v[:, 2] > HEAD_LEVEL)[0].tolist(), 1.0, "REPLACE")
    centers = U.face_centers_np(obj)
    total = len(centers)
    head = int((centers[:, 2] > HEAD_LEVEL).sum())

    mod = obj.modifiers.new("DecimateHead", "DECIMATE")
    mod.ratio = (total - head + HEAD_FACES) / total
    mod.vertex_group = group_name
    U.apply_modifier(obj, mod)

    mod = obj.modifiers.new("DecimateBody", "DECIMATE")
    mod.ratio = (BODY_FACES + HEAD_FACES) / len(obj.data.polygons)
    mod.vertex_group = group_name
    mod.invert_vertex_group = True
    U.apply_modifier(obj, mod)
    # ссылка на группу после применения модификатора устаревает — ищем по имени
    obj.vertex_groups.remove(obj.vertex_groups[group_name])


def import_body(npz_path, collection):
    data = np.load(npz_path)
    obj = U.mesh_from_arrays("Body", data["verts"], data["faces"], collection)
    _decimate_two_pass(obj)
    # убрать вырожденные грани после прореживания
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-6)
    bm.to_mesh(obj.data)
    bm.free()
    # лёгкое сглаживание после marching cubes и прореживания
    U.smooth(obj, factor=0.5, repeat=3)
    # треугольники от прореживания → по возможности четырёхугольники
    U.select_only(obj)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.tris_convert_to_quads(face_threshold=0.7, shape_threshold=0.7)
    bpy.ops.object.mode_set(mode="OBJECT")
    U.shade_smooth(obj)
    return obj


# ---------------------------------------------------------------------------
# Области тела по ближайшей кости и уровням
# ---------------------------------------------------------------------------

def face_regions(obj):
    """
    Метка области для каждой грани тела:
      head, neckline, torso, upper_arm, forearm, wrist, hand, lower, feet.
    """
    centers = U.face_centers_np(obj)
    bones, _ = R.nearest_bone_per_point(centers)
    z = centers[:, 2]
    regions = np.empty(len(centers), dtype=object)

    for i, b in enumerate(bones):
        base = b.split(".")[0]
        if base in ("neck", "head"):
            regions[i] = "head"
        elif base in ("upper_arm",):
            regions[i] = "upper_arm"
        elif base in ("forearm",):
            regions[i] = "forearm"
        elif base in ("hand", "thumb", "index", "middle", "ring", "pinky"):
            regions[i] = "hand"
        elif base in ("thigh", "shin", "foot", "toe"):
            regions[i] = "lower"
        else:
            regions[i] = "torso"

    # таз ниже линии пояса относится к «низу» (под брюками)
    regions[(regions == "torso") & (z < P.LEVELS["waistband"])] = "lower"
    # ступни и щиколотки
    regions[(regions == "lower") & (z < P.LEVELS["ankle_cut"])] = "feet"
    # верх предплечья (под закатанным рукавом) считаем плечом
    fa = regions == "forearm"
    if np.any(fa):
        for side, sfx in ((1, ".L"), (-1, ".R")):
            J = P.joints(side)
            sel = fa & (np.sign(centers[:, 0]) == side)
            _, t = U.point_segment_distance(centers[sel], J["elbow"], J["wrist"])
            idx = np.where(sel)[0]
            regions[idx[t < P.LEVELS["sleeve_t"]]] = "upper_arm"
            regions[idx[t > P.LEVELS["wrist_t"]]] = "wrist"
    # вырез рубашки: шея и V на груди остаются видимыми
    regions[neckline_mask(centers) & np.isin(regions, ["torso", "head"])] = "neckline"
    regions[(regions == "head") & (z < P.LEVELS["neck_base"])] = "neckline"
    return regions


def neckline_mask(points):
    """V-образный вырез расстёгнутой рубашки (две верхние пуговицы)."""
    x, y, z = points[:, 0], points[:, 1], points[:, 2]
    top = P.LEVELS["neck_base"] + 0.03
    bottom = P.LEVELS["v_bottom"]
    # ширина выреза линейно растёт от низа V к шее
    half = np.interp(z, [bottom, top], [0.0, 0.060])
    front = y < 0.02
    return front & (z > bottom) & (z < top) & (np.abs(x) < half)


BODY_PARTS = {
    "head": "Body_Head",
    "neckline": "Body_Neckline",
    "torso": "Body_Torso",
    "upper_arm": "Body_UpperArms",
    "forearm": "Body_Forearms",
    "wrist": "Body_Wrists",
    "hand": "Body_Hands",
    "lower": "Body_Legs",
    "feet": "Body_Feet",
}


def split_parts(body, regions, collection):
    """Разделяет привязанное тело на части; возвращает {регион: объект}."""
    parts = {}
    for region, name in BODY_PARTS.items():
        mask = regions == region
        if not np.any(mask):
            continue
        parts[region] = U.duplicate_faces(body, name, mask, collection)
    return parts


def freeze_normals(obj):
    """
    Сохраняет текущие сглаженные нормали как пользовательские,
    чтобы после разрезания тела на части швы не были видны при затенении.
    """
    me = obj.data
    normals = [tuple(v.normal) for v in me.vertices]
    me.normals_split_custom_set_from_vertices(normals)
