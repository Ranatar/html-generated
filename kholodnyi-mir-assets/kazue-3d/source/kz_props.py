"""
Реквизит Кадзуэ: карандаш, гарнитура, телефонная трубка, тангента рации,
лопата, архивный ящик, фонарь.

Каждый предмет строится в мировых координатах своей «опорной» позы — там,
где он должен оказаться в руке, по фактической раме хвата кисти
(kz_poses_more.grip_frame), — затем переводится в положение покоя обратной
матрицей деформации кости и жёстко привязывается к этой кости. В других
позах, где предмет допустим, он просто следует за кистью.

Гарнитура привязана к голове и строится сразу в покое: дуга оголовья
обходит фактическую сетку волос с зазором.
"""

import math

import numpy as np
import bpy
import bmesh
from mathutils import Vector

import kz_blender_util as U
import kz_rig as R
import kz_poses as PS
import kz_poses_more as PM


# ---------------------------------------------------------------------------
# Примитивы (numpy): вершины N×3 и грани-списки
# ---------------------------------------------------------------------------

class MeshBuilder:
    """Накопитель сетки: части добавляются по очереди, у каждой — свой материал."""

    def __init__(self):
        self.parts = []  # (verts, faces, material)

    def add(self, verts, faces, material):
        self.parts.append((np.asarray(verts, float), faces, material))


def _frame(axis):
    """Два единичных вектора, перпендикулярных оси и друг другу."""
    a = Vector(axis).normalized()
    ref = Vector((0, 0, 1)) if abs(a.z) < 0.9 else Vector((1, 0, 0))
    u = a.cross(ref).normalized()
    v = a.cross(u).normalized()
    return a, u, v


def tube(points, radius, n=12, caps=True, up=None):
    """
    Труба по ломаной points с радиусом radius (число или список по точкам).
    Сечения ориентированы переносом рамы вдоль кривой — без перекручивания.
    """
    pts = [Vector(p) for p in points]
    radii = radius if isinstance(radius, (list, tuple, np.ndarray)) else [radius] * len(pts)
    verts, faces = [], []
    _, u, v = _frame(pts[1] - pts[0])
    if up is not None:
        t0 = (pts[1] - pts[0]).normalized()
        u = (Vector(up) - t0 * Vector(up).dot(t0)).normalized()
        v = t0.cross(u).normalized()
    prev_t = (pts[1] - pts[0]).normalized()
    for i, p in enumerate(pts):
        if i == 0:
            t = prev_t
        elif i == len(pts) - 1:
            t = (pts[i] - pts[i - 1]).normalized()
        else:
            t = ((pts[i + 1] - pts[i]).normalized() + (pts[i] - pts[i - 1]).normalized()).normalized()
        q = prev_t.rotation_difference(t)
        u, v = q @ u, q @ v
        prev_t = t
        for j in range(n):
            a = 2 * math.pi * j / n
            verts.append(p + (u * math.cos(a) + v * math.sin(a)) * radii[i])
    for i in range(len(pts) - 1):
        for j in range(n):
            a = i * n + j
            b = i * n + (j + 1) % n
            faces.append((a, b, b + n, a + n))
    if caps:
        c0 = len(verts)
        verts.append(pts[0])
        c1 = len(verts)
        verts.append(pts[-1])
        last = (len(pts) - 1) * n
        for j in range(n):
            faces.append((c0, (j + 1) % n, j))
            faces.append((c1, last + j, last + (j + 1) % n))
    return [tuple(x) for x in verts], faces


def cylinder(p0, p1, r0, r1=None, n=16, rings=1):
    p0, p1 = Vector(p0), Vector(p1)
    r1 = r0 if r1 is None else r1
    pts = [p0 + (p1 - p0) * (i / rings) for i in range(rings + 1)]
    rad = [r0 + (r1 - r0) * (i / rings) for i in range(rings + 1)]
    return tube(pts, rad, n=n)


def box(center, axes, half, bevel=0.0, segments=2):
    """
    Параллелепипед с центром center, осями axes (3 единичных вектора) и
    полуразмерами half; bevel > 0 — скруглённые рёбра (через сжатие
    подразделённого куба к скруглённому).
    """
    c = Vector(center)
    ax = [Vector(a).normalized() for a in axes]
    h = np.array(half, float)
    # куб, подразделённый на segments по каждой оси (только поверхность)
    verts, faces, index = [], [], {}
    s = segments

    def vid(i, j, k):
        key = (i, j, k)
        if key not in index:
            p = np.array([i, j, k], float) / s * 2 - 1  # -1..1
            local = p * h
            if bevel > 0:
                inner = np.clip(local, -(h - bevel), h - bevel)
                d = local - inner
                ln = np.linalg.norm(d)
                if ln > 1e-12:
                    local = inner + d / ln * bevel
            index[key] = len(verts)
            verts.append(tuple(c + ax[0] * local[0] + ax[1] * local[1] + ax[2] * local[2]))
        return index[key]

    for axis in range(3):
        for side in (0, s):
            for a in range(s):
                for b in range(s):
                    def p(da, db):
                        q = [0, 0, 0]
                        q[axis] = side
                        q[(axis + 1) % 3] = a + da
                        q[(axis + 2) % 3] = b + db
                        return vid(*q)
                    quad = (p(0, 0), p(1, 0), p(1, 1), p(0, 1))
                    faces.append(quad if side == s else quad[::-1])
    return verts, faces


def ellipsoid(center, axes, radii, nu=16, nv=10):
    c = Vector(center)
    ax = [Vector(a).normalized() for a in axes]
    verts, faces = [], []
    for i in range(nv + 1):
        th = math.pi * i / nv
        for j in range(nu):
            ph = 2 * math.pi * j / nu
            p = (ax[0] * (math.sin(th) * math.cos(ph) * radii[0])
                 + ax[1] * (math.sin(th) * math.sin(ph) * radii[1])
                 + ax[2] * (math.cos(th) * radii[2]))
            verts.append(tuple(c + p))
    for i in range(nv):
        for j in range(nu):
            a = i * nu + j
            b = i * nu + (j + 1) % nu
            faces.append((a, a + nu, b + nu, b))
    return verts, faces


def plate(outline, normal, thickness):
    """
    Пластина по контуру outline (точки в одной плоскости, контур звёздный
    относительно центра — например, след стопы): крышки — веером от центра.
    """
    n = Vector(normal).normalized() * (thickness / 2)
    center = sum((Vector(p) for p in outline), Vector()) / len(outline)
    top = [tuple(Vector(p) + n) for p in outline]
    bot = [tuple(Vector(p) - n) for p in outline]
    k = len(outline)
    verts = top + bot + [tuple(center + n), tuple(center - n)]
    ct, cb = 2 * k, 2 * k + 1
    faces = []
    for i in range(k):
        j = (i + 1) % k
        faces.append((ct, i, j))
        faces.append((cb, j + k, i + k))
        faces.append((i, i + k, j + k, j))
    return verts, faces


# ---------------------------------------------------------------------------
# Перевод в покой и привязка
# ---------------------------------------------------------------------------

def to_rest(arm, bone, verts):
    """Мировые (позы) координаты → координаты покоя кости bone."""
    R._update()
    pb = arm.pose.bones[bone]
    inv = (pb.matrix @ arm.data.bones[bone].matrix_local.inverted()).inverted()
    return [tuple(inv @ Vector(v)) for v in verts]


def make_objects(builder, name, arm, bone, collection, in_pose=True):
    """
    Части MeshBuilder → объекты (по одному на материал) с весом 1 на кость bone.
    in_pose=True — вершины заданы в текущей позе и переводятся в покой.
    """
    objs, mats = [], []
    for k, (verts, faces, material) in enumerate(builder.parts):
        if in_pose:
            verts = to_rest(arm, bone, verts)
        me = bpy.data.meshes.new("%s_%d" % (name, k))
        me.from_pydata([tuple(v) for v in verts], [], [tuple(f) for f in faces])
        me.validate()
        me.update()
        obj = bpy.data.objects.new(me.name, me)
        collection.objects.link(obj)
        bm = bmesh.new()
        bm.from_mesh(me)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(me)
        bm.free()
        U.smart_uv(obj)
        U.shade_smooth(obj)
        g = obj.vertex_groups.new(name=bone)
        g.add(list(range(len(me.vertices))), 1.0, "REPLACE")
        objs.append(obj)
        mats.append(material)
    return objs, mats


# ---------------------------------------------------------------------------
# Предметы
# ---------------------------------------------------------------------------

def shovel_line():
    """Черенок лопаты в Pose_Dig (мировые координаты): верх и острие штыка."""
    top = Vector((-0.115, -0.215, 0.905))
    tip = Vector((0.010, -0.640, 0.000))
    return top, tip


def _ear_outside_hair(side):
    """Точка на внешней поверхности волос у уха стороны side (в покое)."""
    hair = bpy.data.objects.get("Hair")
    z, y = 1.452, 0.018
    x = 0.090 * side
    if hair is not None:
        v = np.array([tuple(hair.matrix_world @ p.co) for p in hair.data.vertices])
        sel = (np.abs(v[:, 2] - z) < 0.012) & (np.abs(v[:, 1] - y) < 0.018) & (v[:, 0] * side > 0)
        if np.any(sel):
            x = side * float(np.max(np.abs(v[sel, 0])))
    return Vector((x, y, z))


def handset_targets(arm):
    """Точки трубки в текущей позе: ухо (снаружи волос) и место у подбородка."""
    ear = PM.bone_point(arm, "head", _ear_outside_hair(-1) + Vector((-0.004, 0, 0)))
    mouth = PM.bone_point(arm, "head", (-0.050, -0.118, 1.362))
    return ear, mouth


def handset_outward(arm):
    a = PM.bone_point(arm, "head", (0.0, 0.010, 1.45))
    b = PM.bone_point(arm, "head", (-0.1, 0.010, 1.45))
    return (b - a).normalized()


def build_pencil(arm, col):
    """Карандаш в правой руке (опорная поза — Pose_Console), острие вниз-вперёд."""
    PS.POSE_BUILDERS["Pose_Console"](arm)
    pb = arm.pose.bones
    thumb = pb["thumb.03.R"].tail
    index = pb["index.03.R"].tail
    p = (thumb + index) / 2
    axis = (pb["index.03.R"].tail - pb["index.01.R"].head).normalized()
    axis = (axis + Vector((0, 0, -0.35))).normalized()
    tip = p + axis * 0.026
    back = tip - axis * 0.175
    mb = MeshBuilder()
    body_end = tip - axis * 0.020
    mb.add(*cylinder(back, body_end, 0.0037, n=6), "Prop_PencilBody")
    mb.add(*cylinder(body_end, tip, 0.0036, 0.0006, n=6, rings=2), "Prop_Wood")
    return make_objects(mb, "Pencil", arm, "hand.R", col)


def build_headset(arm, col):
    """Гарнитура диспетчера: оголовье поверх волос, два наушника, микрофон на штанге."""
    R.reset_pose(arm)
    hair = bpy.data.objects.get("Hair")
    center = Vector((0.0, 0.016, 1.452))
    pts = []
    v = np.array([tuple(hair.matrix_world @ p.co) for p in hair.data.vertices]) if hair else None
    for i in range(25):
        a = math.pi * i / 24  # 0 — правое ухо (-X), π — левое (+X)
        d = Vector((-math.cos(a), 0, math.sin(a)))
        r = 0.095
        if v is not None:
            rel = v - np.array(center)
            sel = np.abs(rel[:, 1]) < 0.014
            proj = rel[sel][:, [0, 2]] @ np.array([d.x, d.z])
            perp = np.abs(rel[sel][:, [0, 2]] @ np.array([-d.z, d.x]))
            near = perp < 0.012
            if np.any(near):
                r = float(np.max(proj[near])) + 0.0045
        pts.append(center + d * r)
    mb = MeshBuilder()
    band = [p for p in pts[2:-2]]
    mb.add(*tube(band, [0.0045] * len(band), n=8, up=(0, 1, 0)), "Prop_Black")
    for side, end in ((-1, pts[0]), (1, pts[-1])):
        out = Vector((side, 0, 0))
        cup_c = Vector((end.x, center.y, 1.448)) + out * 0.004
        mb.add(*cylinder(cup_c - out * 0.003, cup_c + out * 0.020, 0.031, 0.029, n=20), "Prop_Black")
        mb.add(*cylinder(cup_c - out * 0.0045, cup_c - out * 0.0010, 0.026, n=20), "Prop_Leather")
        # скоба от наушника к оголовью
        mb.add(*tube([cup_c + out * 0.012, cup_c + out * 0.012 + Vector((0, 0, 0.040)),
                      band[0 if side < 0 else -1]], 0.0030, n=6), "Prop_Metal")
    # микрофон на гибкой штанге от правого наушника к губам
    rc = Vector((pts[0].x, center.y, 1.448)) + Vector((-0.020, 0, 0))
    boom = [rc + Vector((0.000, -0.012, -0.010)), rc + Vector((0.010, -0.050, -0.030)),
            Vector((-0.060, -0.085, 1.402)), Vector((-0.032, -0.100, 1.400))]
    mb.add(*tube(boom, 0.0024, n=6), "Prop_Metal")
    mb.add(*ellipsoid(boom[-1] + Vector((0.006, -0.002, 0)), ((1, 0, 0), (0, 1, 0), (0, 0, 1)),
                      (0.010, 0.0075, 0.0075)), "Prop_Black")
    return make_objects(mb, "Headset", arm, "head", col, in_pose=False)


def build_handset(arm, col):
    """Телефонная трубка (карболит) у правого уха — опорная поза Pose_Phone."""
    PS.POSE_BUILDERS["Pose_Phone"](arm)
    ear, mouth = handset_targets(arm)
    out = handset_outward(arm)
    axis = (mouth - ear).normalized()
    mb = MeshBuilder()
    bar0 = ear + out * 0.030 + axis * 0.012
    bar1 = mouth + out * 0.030 - axis * 0.012
    mid = (bar0 + bar1) / 2 + out * 0.006
    mb.add(*tube([bar0, bar0 + (mid - bar0) * 0.5, mid, mid + (bar1 - mid) * 0.5, bar1],
                 [0.0125, 0.0135, 0.0140, 0.0135, 0.0125], n=14), "Prop_Bakelite")
    for c, r in ((ear, 0.027), (mouth, 0.025)):
        mb.add(*cylinder(c + out * 0.002, c + out * 0.030, r * 0.92, r, n=20), "Prop_Bakelite")
    # витой шнур от микрофонного конца вниз
    start = mouth + out * 0.020 - axis * 0.010
    helix = []
    for i in range(121):
        t = i / 120
        center = start + Vector((0.02, 0.03, -0.38)) * t
        a = t * 2 * math.pi * 16
        helix.append(center + Vector((math.cos(a), math.sin(a), 0)) * 0.0055)
    mb.add(*tube(helix, 0.0016, n=5), "Prop_Bakelite")
    return make_objects(mb, "Handset", arm, "hand.R", col)


def build_radio_mic(arm, col):
    """Тангента рации у губ — опорная поза Pose_Radio; витой шнур к поясу."""
    PS.POSE_BUILDERS["Pose_Radio"](arm)
    g = PM.grip_frame(arm, ".R", 0.016)
    k = g["K"]
    mouth = PM.bone_point(arm, "head", (-0.022, -0.070, 1.402))
    f = mouth - g["center"]
    f = (f - k * f.dot(k)).normalized()
    side = k.cross(f).normalized()
    c = g["center"] + k * 0.008
    mb = MeshBuilder()
    mb.add(*box(c, (k, f, side), (0.046, 0.014, 0.027), bevel=0.007, segments=4), "Prop_Black")
    mb.add(*cylinder(c + k * 0.020 + f * 0.012, c + k * 0.020 + f * 0.0155, 0.016, n=20), "Prop_Metal")
    mb.add(*box(c - k * 0.005 + side * 0.026, (k, f, side), (0.012, 0.007, 0.004), bevel=0.002), "Prop_Metal")
    start = c - k * 0.046
    end = PM.bone_point(arm, "hips", (-0.150, -0.020, 0.960))
    helix = []
    for i in range(141):
        t = i / 140
        center = start + (end - start) * t + Vector((-0.04, 0.0, -0.10)) * math.sin(math.pi * t)
        a = t * 2 * math.pi * 22
        _, u, v = _frame(end - start)
        helix.append(center + (u * math.cos(a) + v * math.sin(a)) * 0.0050)
    mb.add(*tube(helix, 0.0015, n=5), "Prop_Black")
    return make_objects(mb, "RadioMic", arm, "hand.R", col)


def build_shovel(arm, col):
    """Штыковая лопата — опорная поза Pose_Dig."""
    PS.POSE_BUILDERS["Pose_Dig"](arm)
    top, tip = shovel_line()
    axis = (tip - top).normalized()
    width = axis.cross(Vector((0, 0, 1))).normalized()
    face = width.cross(axis).normalized()
    socket = tip - axis * 0.29
    mb = MeshBuilder()
    mb.add(*cylinder(top, socket + axis * 0.02, 0.0175, 0.0185, n=14, rings=6), "Prop_Wood")
    mb.add(*cylinder(socket, socket + axis * 0.07, 0.020, 0.016, n=14), "Prop_Steel")
    blade_top = socket + axis * 0.06
    outline = [blade_top - width * 0.095, blade_top + width * 0.095,
               blade_top + width * 0.098 + axis * 0.15, tip - axis * 0.035 + width * 0.035,
               tip, tip - axis * 0.035 - width * 0.035, blade_top - width * 0.098 + axis * 0.15]
    # штык чуть выгнут: края назад
    bent = [p + face * (0.010 * ((p - blade_top).dot(width) / 0.098) ** 2) for p in outline]
    mb.add(*plate(bent, face, 0.0030), "Prop_Steel")
    mb.add(*box(blade_top - face * 0.001, (width, axis, face), (0.098, 0.006, 0.004), bevel=0.002), "Prop_Steel")
    return make_objects(mb, "Shovel", arm, "hand.R", col)


def build_box(arm, col):
    """Картонный архивный ящик с верёвочной ручкой — опорная поза Pose_Carry."""
    PS.POSE_BUILDERS["Pose_Carry"](arm)
    g = PM.grip_frame(arm, ".R", 0.009)
    c = g["center"]
    top_z = c.z - 0.050
    ax = (Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1)))
    bc = Vector((c.x, c.y, top_z - 0.135))
    mb = MeshBuilder()
    mb.add(*box(bc, ax, (0.060, 0.170, 0.135), bevel=0.004, segments=3), "Prop_Cardboard")
    mb.add(*box(Vector((bc.x, bc.y, top_z - 0.012)), ax, (0.063, 0.173, 0.014), bevel=0.003), "Prop_Cardboard")
    # ярлык «архив» на боковой стороне (наружу — к -X)
    mb.add(*box(Vector((bc.x - 0.0625, bc.y, bc.z + 0.03)), ax, (0.0012, 0.060, 0.035)), "Prop_Paper")
    # верёвочная ручка: дуга над крышкой, хват — по её вершине
    arc = []
    for i in range(17):
        t = i / 16
        a = math.pi * t
        arc.append(Vector((c.x, c.y - 0.055 * math.cos(a), top_z + 0.002 + 0.050 * math.sin(a))))
    mb.add(*tube(arc, 0.0045, n=8), "Prop_Rope")
    return make_objects(mb, "ArchiveBox", arm, "hand.R", col)


def build_flashlight(arm, col):
    """Армейский фонарь — опорная поза Pose_Road, луч по оси костяшек вперёд."""
    PS.POSE_BUILDERS["Pose_Road"](arm)
    g = PM.grip_frame(arm, ".R", 0.017)
    k, c = g["K"], g["center"]
    mb = MeshBuilder()
    mb.add(*cylinder(c - k * 0.070, c + k * 0.045, 0.0165, n=16, rings=3), "Prop_Olive")
    mb.add(*cylinder(c + k * 0.045, c + k * 0.090, 0.0175, 0.0270, n=20, rings=2), "Prop_Olive")
    mb.add(*cylinder(c + k * 0.090, c + k * 0.096, 0.0262, n=20), "Prop_Lens")
    mb.add(*box(c - k * 0.030 + g["B"] * 0.0175, (k, g["N"], g["B"]), (0.008, 0.005, 0.003),
                bevel=0.0015), "Prop_Metal")
    return make_objects(mb, "Flashlight", arm, "hand.R", col)


# id вещи → (имя сетки, построитель, кость)
PROPS = [
    ("pencil", "Pencil", build_pencil),
    ("headset", "Headset", build_headset),
    ("handset", "Handset", build_handset),
    ("radio_mic", "RadioMic", build_radio_mic),
    ("shovel", "Shovel", build_shovel),
    ("archive_box", "ArchiveBox", build_box),
    ("flashlight", "Flashlight", build_flashlight),
]


def build_all(arm, collection_for, assemble):
    """
    Строит весь реквизит; collection_for(name) → коллекция Outfit_Prop_<name>,
    assemble — функция сборки из build_kazue (соединяет части с материалами).
    """
    meshes = {}
    for _, name, builder in PROPS:
        col = collection_for("Outfit_Prop_" + name)
        objs, mats = builder(arm, col)
        meshes[name] = assemble(name, objs, mats, None, arm, col, rebind=False)
        R.reset_pose(arm)
    return meshes
