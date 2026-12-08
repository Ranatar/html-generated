"""
Декали лица: глаза, брови, рот — тонкие копии граней лица, приподнятые
над кожей на доли миллиметра, с UV в проекции спереди (как в kz_textures).
Копии наследуют веса скелета головы и двигаются вместе с ней.
"""

import numpy as np

import kz_blender_util as U
from kz_textures import FACE_BOX


LIFT = 0.0005  # подъём над кожей, м

# Области декалей (x0, x1, z0, z1): не пересекаются, чтобы не было наложений.
REGIONS = {
    "Face_Brows": (-0.060, 0.060, 1.4775, 1.4990),
    "Face_Eyes": (-0.062, 0.062, 1.4440, 1.4775),
    "Face_Mouth": (-0.060, 0.060, 1.3900, 1.4440),
}


def build_face_decals(head_obj, collection):
    centers = U.face_centers_np(head_obj)
    normals = np.array([tuple(p.normal) for p in head_obj.data.polygons])
    front = (centers[:, 1] < -0.030) & (normals[:, 1] < -0.25)

    decals = {}
    for name, (x0, x1, z0, z1) in REGIONS.items():
        mask = front & (centers[:, 0] > x0) & (centers[:, 0] < x1) \
            & (centers[:, 2] > z0) & (centers[:, 2] < z1)
        obj = U.duplicate_faces(head_obj, name, mask, collection)
        U.inflate(obj, LIFT)
        project_front_uv(obj)
        decals[name] = obj
    return decals


def project_front_uv(obj):
    """UV = положение вершины в квадрате FACE_BOX (вид спереди)."""
    me = obj.data
    if not me.uv_layers:
        me.uv_layers.new(name="UVMap")
    uv = me.uv_layers.active
    x0, x1, z0, z1 = FACE_BOX
    for poly in me.polygons:
        for li in poly.loop_indices:
            co = me.vertices[me.loops[li].vertex_index].co
            uv.data[li].uv = ((co.x - x0) / (x1 - x0), (co.z - z0) / (z1 - z0))


# ---------------------------------------------------------------------------
# Нормали лица для toon-затенения
# ---------------------------------------------------------------------------

# Эллипсоид, нормали которого переносятся на лицо: тогда ступени toon-света
# ложатся на лицо крупными чистыми формами, как в рисованной анимации,
# а мелкий рельеф (нос, надбровья, губы) не даёт пятен теней.
FACE_PROXY_CENTER = np.array([0.0, 0.020, 1.458])
FACE_PROXY_RADII = np.array([0.075, 0.096, 0.104])


def _smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0.0, 1.0)
    return t * t * (3 - 2 * t)


NECK_AXIS = np.array([0.0, 0.016])  # ось шеи в плоскости XY


def toon_face_normals(objs):
    """
    Пользовательские нормали лица и шеи для toon-затенения.
    Поле нормалей «образца»: на шее — цилиндр вокруг оси шеи, на лице — эллипсоид
    FACE_PROXY, между ними (под подбородком) плавный переход. Вес смеси с
    собственными нормалями — 1 на лице и шее, 0 к ушам, затылку и линии волос,
    поэтому швов с остальной кожей нет. Тени тогда ложатся крупными формами,
    без пятен от носа, губ и линии челюсти.
    """
    for obj in objs:
        me = obj.data
        v = U.vertices_np(obj)
        n_own = U.normals_np(obj)
        z = v[:, 2]
        q = (v - FACE_PROXY_CENTER) / FACE_PROXY_RADII ** 2
        n_ell = q / np.linalg.norm(q, axis=1)[:, None]
        facing = -n_ell[:, 1]
        # лицевая часть доворачивается вперёд: граница тени уходит к краю щеки,
        # а не режет лицо по диагонали (приём рисованной анимации)
        front_bias = 0.55 * _smoothstep(0.2, 0.7, facing)
        n_ell = n_ell + np.array([0.0, -1.0, 0.0]) * front_bias[:, None]
        n_ell /= np.linalg.norm(n_ell, axis=1)[:, None]
        n_cyl = np.zeros_like(v)
        n_cyl[:, :2] = v[:, :2] - NECK_AXIS
        n_cyl /= np.maximum(np.linalg.norm(n_cyl, axis=1), 1e-9)[:, None]
        t = _smoothstep(1.372, 1.402, z)  # 0 — шея, 1 — лицо
        n_proxy = n_cyl * (1 - t)[:, None] + n_ell * t[:, None]
        n_proxy /= np.linalg.norm(n_proxy, axis=1)[:, None]
        w_face = _smoothstep(0.05, 0.45, facing) * t
        # шея — начиная с её основания (ниже 1,30 м — грудь, её нормали не трогаем)
        w_neck = _smoothstep(1.300, 1.325, z) * (1 - t)
        w = np.clip(w_face + w_neck, 0.0, 1.0) * (1.0 - _smoothstep(1.515, 1.545, z))
        n = n_own * (1 - w[:, None]) + n_proxy * w[:, None]
        n /= np.linalg.norm(n, axis=1)[:, None]
        me.normals_split_custom_set_from_vertices([tuple(x) for x in n])
