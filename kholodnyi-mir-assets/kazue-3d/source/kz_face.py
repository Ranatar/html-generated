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
    "Face_Mouth": (-0.060, 0.060, 1.3820, 1.4440),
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
FACE_PROXY_CENTER = np.array([0.0, 0.020, 1.452])
FACE_PROXY_RADII = np.array([0.074, 0.096, 0.112])


def _smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def toon_face_normals(objs):
    """
    Пользовательские нормали лица: смесь собственных нормалей и нормалей
    эллипсоида FACE_PROXY. Вес смеси — 1 на лице, плавно 0 к шее, ушам
    и линии волос, поэтому швов с остальной кожей нет.
    """
    for obj in objs:
        me = obj.data
        v = U.vertices_np(obj)
        n_own = U.normals_np(obj)
        q = (v - FACE_PROXY_CENTER) / FACE_PROXY_RADII ** 2
        n_ell = q / np.linalg.norm(q, axis=1)[:, None]
        facing = -n_ell[:, 1]  # насколько точка смотрит вперёд
        w = _smoothstep(0.05, 0.45, facing) \
            * _smoothstep(1.352, 1.382, v[:, 2]) \
            * (1.0 - _smoothstep(1.515, 1.545, v[:, 2]))
        n = n_own * (1 - w[:, None]) + n_ell * w[:, None]
        n /= np.linalg.norm(n, axis=1)[:, None]
        me.normals_split_custom_set_from_vertices([tuple(x) for x in n])
