"""
Скелет Кадзуэ: кости по точкам суставов из kz_params, привязка сеток,
позы (действия Blender → анимации glTF).
"""

import math

import bpy
import numpy as np
from mathutils import Vector, Matrix, Quaternion

import kz_params as P
import kz_blender_util as U


ARMATURE_NAME = "Kazue_Armature"


def bone_table():
    """
    Таблица костей: имя → (голова, хвост, родитель, деформирует ли).
    Имена с суффиксами .L / .R — как принято в Blender (зеркалирование поз).
    """
    C = P.CENTER
    t = {}
    t["root"] = ((0, 0, 0), (0, 0.15, 0), None, False)
    t["hips"] = (C["pelvis"], C["waist"], "root", True)
    t["spine"] = (C["waist"], C["chest"], "hips", True)
    t["chest"] = (C["chest"], C["upper_chest"], "spine", True)
    t["upper_chest"] = (C["upper_chest"], C["neck"], "chest", True)
    t["neck"] = (C["neck"], C["head"], "upper_chest", True)
    t["head"] = (C["head"], C["head_top"], "neck", True)

    for side, sfx in ((1, ".L"), (-1, ".R")):
        J = P.joints(side)
        d, w, n = P.hand_frame(side)
        hand_tip = P.add(J["wrist"], d, 0.088)
        t["shoulder" + sfx] = (J["clavicle"], J["shoulder"], "upper_chest", True)
        t["upper_arm" + sfx] = (J["shoulder"], J["elbow"], "shoulder" + sfx, True)
        t["forearm" + sfx] = (J["elbow"], J["wrist"], "upper_arm" + sfx, True)
        t["hand" + sfx] = (J["wrist"], hand_tip, "forearm" + sfx, True)
        for name, points, _ in P.finger_chains(side):
            parent = "hand" + sfx
            for i in range(3):
                bname = "%s.%02d%s" % (name, i + 1, sfx)
                t[bname] = (points[i], points[i + 1], parent, True)
                parent = bname
        t["thigh" + sfx] = (J["hip"], J["knee"], "hips", True)
        t["shin" + sfx] = (J["knee"], J["ankle"], "thigh" + sfx, True)
        t["foot" + sfx] = (J["ankle"], J["ball"], "shin" + sfx, True)
        t["toe" + sfx] = (J["ball"], J["toe"], "foot" + sfx, True)
    return t


# Направление «рулона» костей: ось Z кости смотрит вперёд (-Y) для тела и ног,
# для рук — вниз-вперёд. Это даёт предсказуемые оси вращения в позах.
def _roll_axis(name):
    if name.startswith(("upper_arm", "forearm", "hand", "shoulder")):
        return Vector((0, -1, 0))
    if any(name.startswith(f) for f in ("index", "middle", "ring", "pinky", "thumb")):
        return Vector((0, -1, 0))
    return Vector((0, -1, 0))


def build_armature(collection=None):
    arm_data = bpy.data.armatures.new(ARMATURE_NAME)
    arm_data.display_type = "OCTAHEDRAL"
    arm = bpy.data.objects.new(ARMATURE_NAME, arm_data)
    U.link(arm, collection)
    U.select_only(arm)
    bpy.ops.object.mode_set(mode="EDIT")

    table = bone_table()
    for name, (head, tail, parent, deform) in table.items():
        eb = arm_data.edit_bones.new(name)
        eb.head = U.to_vec(head)
        eb.tail = U.to_vec(tail)
        eb.use_deform = deform
        eb.align_roll(_roll_axis(name))
    for name, (head, tail, parent, deform) in table.items():
        if parent:
            eb = arm_data.edit_bones[name]
            eb.parent = arm_data.edit_bones[parent]
            # кости, начинающиеся в хвосте родителя, соединяем
            if (eb.parent.tail - eb.head).length < 1e-4:
                eb.use_connect = True
    bpy.ops.object.mode_set(mode="OBJECT")
    return arm


# ---------------------------------------------------------------------------
# Привязка
# ---------------------------------------------------------------------------

def bind_auto(mesh_obj, arm):
    """Автоматические веса (тепловой метод Blender)."""
    bpy.ops.object.select_all(action="DESELECT")
    mesh_obj.select_set(True)
    arm.select_set(True)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.parent_set(type="ARMATURE_AUTO")


def bind_rigid(mesh_obj, arm, bone_name):
    """Вся сетка — на одну кость (волосы, пуговицы)."""
    mesh_obj.parent = arm
    group = mesh_obj.vertex_groups.new(name=bone_name)
    group.add(list(range(len(mesh_obj.data.vertices))), 1.0, "REPLACE")
    mod = mesh_obj.modifiers.new("Armature", "ARMATURE")
    mod.object = arm


def bind_transfer(mesh_obj, source_obj, arm):
    """
    Веса переносятся с тела по ближайшей точке поверхности
    (для деталей одежды: воротник, манжеты, ремень, карманы).
    """
    mesh_obj.parent = arm
    for g in source_obj.vertex_groups:
        if g.name not in mesh_obj.vertex_groups:
            mesh_obj.vertex_groups.new(name=g.name)
    mod = mesh_obj.modifiers.new("WeightTransfer", "DATA_TRANSFER")
    mod.object = source_obj
    mod.use_vert_data = True
    mod.data_types_verts = {"VGROUP_WEIGHTS"}
    mod.vert_mapping = "POLYINTERP_NEAREST"
    mod.layers_vgroup_select_src = "ALL"
    mod.layers_vgroup_select_dst = "NAME"
    U.select_only(mesh_obj)
    bpy.ops.object.datalayout_transfer(modifier=mod.name)
    U.apply_modifier(mesh_obj, mod)
    arm_mod = mesh_obj.modifiers.new("Armature", "ARMATURE")
    arm_mod.object = arm


def transfer_weights(obj, source):
    """Веса скелета на сетку obj — с ближайшей точки поверхности source."""
    for g in source.vertex_groups:
        if g.name not in obj.vertex_groups:
            obj.vertex_groups.new(name=g.name)
    mod = obj.modifiers.new("WeightTransfer", "DATA_TRANSFER")
    mod.object = source
    mod.use_vert_data = True
    mod.data_types_verts = {"VGROUP_WEIGHTS"}
    mod.vert_mapping = "POLYINTERP_NEAREST"
    mod.layers_vgroup_select_src = "ALL"
    mod.layers_vgroup_select_dst = "NAME"
    U.select_only(obj)
    bpy.ops.object.datalayout_transfer(modifier=mod.name)
    U.apply_modifier(obj, mod)


def nearest_bone_per_point(points, deform_only=True):
    """Для каждой точки — имя ближайшей кости (по расстоянию до отрезка)."""
    table = bone_table()
    names = [n for n, v in table.items() if (v[3] or not deform_only)]
    dists = np.stack(
        [U.point_segment_distance(points, table[n][0], table[n][1])[0] for n in names],
        axis=1,
    )
    idx = np.argmin(dists, axis=1)
    return np.array(names)[idx], dists


# ---------------------------------------------------------------------------
# Позы
# ---------------------------------------------------------------------------

def _update():
    bpy.context.view_layer.update()


def aim_bone(arm, name, direction, twist_deg=0.0):
    """
    Поворачивает кость так, чтобы она смотрела в направлении direction
    (в пространстве арматуры), с минимальным поворотом от текущей позы.
    """
    pb = arm.pose.bones[name]
    _update()
    current = pb.matrix.copy()
    head = current.to_translation()
    y_now = (current.to_3x3() @ Vector((0, 1, 0))).normalized()
    target = Vector(direction).normalized()
    rot = y_now.rotation_difference(target)
    if twist_deg:
        rot = Quaternion(target, math.radians(twist_deg)) @ rot
    new3 = rot.to_matrix() @ current.to_3x3()
    m = new3.to_4x4()
    m.translation = head
    pb.matrix = m
    _update()


def rotate_bone(arm, name, axis, angle_deg):
    """Поворот кости вокруг оси (в пространстве арматуры) через её начало."""
    pb = arm.pose.bones[name]
    _update()
    current = pb.matrix.copy()
    head = current.to_translation()
    rot = Quaternion(Vector(axis).normalized(), math.radians(angle_deg)).to_matrix()
    m = (rot @ current.to_3x3()).to_4x4()
    m.translation = head
    pb.matrix = m
    _update()


def curl_fingers(arm, side_sfx, amount_deg, thumb_deg=None):
    """Сгибает фаланги пальцев вокруг их локальной оси X."""
    for f in ("index", "middle", "ring", "pinky", "thumb"):
        deg = amount_deg if f != "thumb" else (thumb_deg if thumb_deg is not None else amount_deg * 0.5)
        for i in (1, 2, 3):
            pb = arm.pose.bones["%s.%02d%s" % (f, i, side_sfx)]
            pb.rotation_mode = "XYZ"
            pb.rotation_euler.x += math.radians(deg * (1.0 if i > 1 else 0.6))
    _update()


def reset_pose(arm):
    for pb in arm.pose.bones:
        pb.rotation_mode = "QUATERNION"
        pb.rotation_quaternion = (1, 0, 0, 0)
        pb.rotation_euler = (0, 0, 0)
        pb.location = (0, 0, 0)
        pb.scale = (1, 1, 1)
    _update()


def key_pose(arm, frame):
    """Ставит ключи всем костям (поворот, положение) на кадре frame."""
    update_half_joints(arm)
    for pb in arm.pose.bones:
        if pb.rotation_mode != "QUATERNION":
            q = pb.matrix_basis.to_quaternion()
            pb.rotation_mode = "QUATERNION"
            pb.rotation_quaternion = q
        pb.keyframe_insert("rotation_quaternion", frame=frame)
        pb.keyframe_insert("location", frame=frame)


def new_action(arm, name):
    act = bpy.data.actions.new(name)
    act.use_fake_user = True
    if arm.animation_data is None:
        arm.animation_data_create()
    arm.animation_data.action = act
    return act


def stash_action(arm, act):
    """Кладёт действие в отдельную NLA-дорожку — так экспортёр glTF видит все позы."""
    track = arm.animation_data.nla_tracks.new()
    track.name = act.name
    start = int(act.frame_range[0])
    strip = track.strips.new(act.name, start, act)
    strip.name = act.name
    track.mute = True
    arm.animation_data.action = None


# ---------------------------------------------------------------------------
# Полусуставы (корректирующие кости) в тазобедренных и плечевых суставах
# ---------------------------------------------------------------------------
#
# При линейном скиннинге кожа в сгибе сустава смешивает две кости, и на больших
# углах (бедро вперёд на 90°, рука вниз из A-позы) складка схлопывается:
# у паха кожа продавливается, у подмышки сжимается. Полусустав — кость в том же
# суставе, которая поворачивается на половину угла дочерней кости; вершинам
# переходной полосы часть веса отдаётся ей, и сгиб получается округлым.
# Её поворот вычисляется при постановке позы и запекается в ключи — поэтому
# полусуставы работают в любом формате (glTF, FBX), без логики в просмотрщике.

HALF_JOINTS = [
    # (полукость, родитель, дочерняя кость, кости «со стороны тела»)
    ("thigh_half.L", "hips", "thigh.L", ("hips", "spine")),
    ("thigh_half.R", "hips", "thigh.R", ("hips", "spine")),
    ("upper_arm_half.L", "shoulder.L", "upper_arm.L", ("shoulder.L", "upper_chest", "chest")),
    ("upper_arm_half.R", "shoulder.R", "upper_arm.R", ("shoulder.R", "upper_chest", "chest")),
]


def add_half_joints(arm, body, share=1.0):
    """
    Добавляет полукости и переносит на них веса переходной полосы тела:
    у вершины с весами a (дочерняя кость) и p (кости со стороны тела)
    m = min(a, p) · share; полукость получает 2m, дочерняя и телесные теряют по m.
    """
    U.select_only(arm)
    bpy.ops.object.mode_set(mode="EDIT")
    eb = arm.data.edit_bones
    for name, parent, child, _ in HALF_JOINTS:
        src = eb[child]
        b = eb.new(name)
        b.head = src.head.copy()
        b.tail = src.head + (src.tail - src.head) * 0.35
        b.roll = src.roll
        b.parent = eb[parent]
        b.use_deform = True
    bpy.ops.object.mode_set(mode="OBJECT")

    groups = {g.name: g for g in body.vertex_groups}
    for name, _, child, torso in HALF_JOINTS:
        half = body.vertex_groups.new(name=name)
        gi_child = groups[child].index
        gi_torso = {groups[t].index: t for t in torso if t in groups}
        for v in body.data.vertices:
            w = {g.group: g.weight for g in v.groups}
            a = w.get(gi_child, 0.0)
            p = sum(w.get(i, 0.0) for i in gi_torso)
            m = min(a, p) * share
            if m <= 1e-4:
                continue
            half.add([v.index], 2 * m, "REPLACE")
            groups[child].add([v.index], a - m, "REPLACE")
            for i, tname in gi_torso.items():
                wi = w.get(i, 0.0)
                if wi > 0:
                    groups[tname].add([v.index], wi - m * wi / p, "REPLACE")


def update_half_joints(arm):
    """Ставит каждой полукости половину поворота её дочерней кости."""
    for name, _, child, _ in HALF_JOINTS:
        if name not in arm.pose.bones:
            continue
        q = arm.pose.bones[child].matrix_basis.to_quaternion()
        hb = arm.pose.bones[name]
        hb.rotation_mode = "QUATERNION"
        hb.rotation_quaternion = Quaternion().slerp(q, 0.5)
    _update()
