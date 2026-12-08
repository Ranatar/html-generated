"""
Волосы Кадзуэ: прямое чёрное каре до подбородка с чёлкой до бровей
(библия: «прямые чёрные волосы до подбородка»; кадры 04, 06, 07).

Строится из прядей-лент с толщиной: каждая прядь идёт от макушки по
поверхности черепа (форма берётся из того же поля, что и тело — kz_sdf.HeadLoft),
ниже линии наибольшей ширины свисает вертикально и у кончика чуть
подворачивается внутрь, как у каре. Под прядями — сплошная «шапка»,
чтобы между прядями не просвечивала кожа.

UV: u — по окружности сечения пряди, v — по высоте в мире (от подбородка
до макушки), поэтому блик-«ореол» в текстуре ложится общим кольцом.
"""

import math

import numpy as np
import bpy

import kz_params as P
import kz_blender_util as U
from kz_sdf import HeadLoft


CENTER = np.array([0.0, 0.012, 1.478])  # центр «сферы» для направлений прядей
V_BOTTOM = 1.345
V_TOP = 1.590

_loft = HeadLoft()


def skull_point(direction, offset):
    """Точка на поверхности головы + offset вдоль луча из CENTER."""
    d = np.asarray(direction, dtype=np.float64)
    d = d / np.linalg.norm(d)
    lo, hi = 0.0, 0.2
    for _ in range(40):  # бисекция по знаку поля
        mid = 0.5 * (lo + hi)
        p = (CENTER + d * mid).astype(np.float32)[None, :]
        if _loft.distance(p)[0] < 0:
            lo = mid
        else:
            hi = mid
    return CENTER + d * (lo + offset)


def sph(theta, phi):
    """Направление по полярному углу от верха theta и азимуту phi (0 — вперёд, -Y)."""
    return np.array([
        math.sin(theta) * math.sin(phi),
        -math.sin(theta) * math.cos(phi),
        math.cos(theta),
    ])


# ---------------------------------------------------------------------------
# Пути прядей
# ---------------------------------------------------------------------------

def bang_path(phi, layer, n=22, length_jitter=0.0):
    """Прядь чёлки: от макушки вперёд по лбу до уровня бровей."""
    t_root = math.radians(8 + 4 * layer)
    # кончики чёлки — у верхнего края бровей, брови видны из-под прядей (кадр 06)
    end_z = P.CENTER["brow_line"] + 0.0045 + 0.006 * (abs(phi) / math.radians(55)) ** 2 + length_jitter
    offset = 0.010 - 0.003 * layer
    pts = []
    theta = t_root
    step = math.radians(2.0)
    while True:
        p = skull_point(sph(theta, phi), offset + 0.002 * math.sin(min(theta, 1.4)))
        pts.append(p)
        if p[2] <= end_z + 0.035 or theta > math.radians(95):
            break
        theta += step
    # дальше чёлка свисает почти вертикально, чуть вперёд от лба
    last = pts[-1]
    normal = last - np.array([0.0, CENTER[1], last[2]])
    normal[2] = 0.0
    normal /= max(np.linalg.norm(normal), 1e-6)
    z0 = last[2]
    for i in range(1, 8):
        k = i / 7.0
        z = z0 + (end_z - z0) * k
        p = last + normal * (0.002 * k) + np.array([0, 0, z - z0])
        pts.append(p)
    return _resample(np.array(pts), n)


def long_path(phi, layer, n=30, length_jitter=0.0):
    """Длинная прядь: по черепу до наибольшей ширины, затем вертикально вниз."""
    t_root = math.radians(6 + 5 * layer)
    offset = 0.011 - 0.004 * layer
    back = math.cos(phi)  # 1 спереди, -1 сзади
    # каре: сзади чуть короче, у лица — по линию подбородка
    end_z = 1.378 + 0.012 * max(0.0, -back) - 0.006 * max(0.0, back) + length_jitter
    pts = []
    theta = t_root
    best_r = 0.0
    while theta < math.radians(100):
        p = skull_point(sph(theta, phi), offset)
        r = math.hypot(p[0] - CENTER[0], p[1] - CENTER[1])
        pts.append(p)
        if r < best_r - 1e-5 or p[2] < 1.47:
            break
        best_r = max(best_r, r)
        theta += math.radians(2.5)
    top = pts[-1]
    radial = np.array([top[0] - CENTER[0], top[1] - CENTER[1], 0.0])
    r0 = np.linalg.norm(radial)
    radial /= r0
    z0 = top[2]
    steps = 16
    for i in range(1, steps + 1):
        k = i / steps
        z = z0 + (end_z - z0) * k
        # к кончику — небольшой подворот внутрь (каре)
        inward = 0.010 * (k ** 3)
        # лёгкое расширение объёма в середине длины
        bulge = 0.004 * math.sin(k * math.pi)
        r = r0 + bulge - inward
        p = np.array([CENTER[0], CENTER[1], 0.0]) + radial * r
        p[2] = z
        pts.append(p)
    return _resample(np.array(pts), n)


def _resample(pts, n):
    seg = np.linalg.norm(np.diff(pts, axis=0), axis=1)
    s = np.concatenate([[0.0], np.cumsum(seg)])
    target = np.linspace(0.0, s[-1], n)
    return np.stack([np.interp(target, s, pts[:, k]) for k in range(3)], axis=1)


# ---------------------------------------------------------------------------
# Геометрия пряди
# ---------------------------------------------------------------------------

RING = 6


def strand_geometry(path, width, thickness, tip_taper=0.30, jitter=0.0):
    """
    Лента с овальным сечением вдоль пути. Возвращает (вершины, грани, uv по углам).
    Ширина лежит по касательной к голове, толщина — по нормали от головы.
    """
    n = len(path)
    verts, uvs_v = [], []
    for i in range(n):
        p = path[i]
        t = path[min(i + 1, n - 1)] - path[max(i - 1, 0)]
        t /= np.linalg.norm(t)
        out = p - np.array([CENTER[0], CENTER[1], min(p[2], CENTER[2])])
        out -= t * np.dot(out, t)
        out /= max(np.linalg.norm(out), 1e-9)
        b = np.cross(t, out)
        k = i / (n - 1)
        # сужение к кончику: острые концы прядей, как на кадрах
        taper = 1.0 if k < 1 - tip_taper else max(0.05, (1 - k) / tip_taper)
        w = width * (0.75 + 0.25 * min(1.0, k * 4)) * taper
        th = thickness * (0.6 + 0.4 * taper)
        for j in range(RING):
            a = 2 * math.pi * j / RING
            verts.append(p + b * math.cos(a) * w * 0.5 + out * math.sin(a) * th * 0.5)
            uvs_v.append((j / RING, (p[2] - V_BOTTOM) / (V_TOP - V_BOTTOM)))
    faces = []
    for i in range(n - 1):
        for j in range(RING):
            a = i * RING + j
            b2 = i * RING + (j + 1) % RING
            faces.append((a, b2, b2 + RING, a + RING))
    # заглушки на концах
    faces.append(tuple(range(RING - 1, -1, -1)))
    last = (n - 1) * RING
    faces.append(tuple(last + j for j in range(RING)))
    return np.array(verts), faces


def hair_cap(offset=0.0055, n_phi=64, n_theta=26):
    """Сплошная шапка под прядями: от макушки до линии роста волос."""
    verts = []
    for it in range(n_theta + 1):
        for ip in range(n_phi):
            phi = 2 * math.pi * ip / n_phi
            front = max(0.0, math.cos(phi))
            # линия роста: надо лбом высоко, по бокам и сзади — до ушей и затылка
            theta_max = math.radians(104 - 52 * front ** 1.5)
            theta = theta_max * (it / n_theta) ** 0.9 + 1e-3
            verts.append(skull_point(sph(theta, phi), offset))
    faces = []
    for it in range(n_theta):
        for ip in range(n_phi):
            a = it * n_phi + ip
            b = it * n_phi + (ip + 1) % n_phi
            faces.append((a, a + n_phi, b + n_phi, b))
    return np.array(verts), faces


def build_hair(collection):
    all_v, all_f, all_uv = [], [], []

    def add(verts, faces, uv_mode="strand"):
        base = sum(len(v) for v in all_v)
        all_v.append(verts)
        for f in faces:
            all_f.append(tuple(base + i for i in f))
        if uv_mode == "cap":
            for p in verts:
                all_uv.append((0.5, (p[2] - V_BOTTOM) / (V_TOP - V_BOTTOM)))
        else:
            n = len(verts) // RING
            for i in range(n):
                for j in range(RING):
                    p = verts[i * RING + j]
                    all_uv.append((j / RING, (p[2] - V_BOTTOM) / (V_TOP - V_BOTTOM)))

    rng = np.random.default_rng(7)

    cap_v, cap_f = hair_cap()
    add(cap_v, cap_f, uv_mode="cap")

    bang_limit = math.radians(56)
    for layer in (0, 1):
        # длинные пряди вокруг головы: крупные, с разбросом ширины и длины
        count = 30
        for i in range(count):
            phi = bang_limit + (2 * math.pi - 2 * bang_limit) * (i + 0.5 * layer + 0.5) / count
            phi += rng.normal(0, 0.015)
            path = long_path(phi, layer, length_jitter=rng.normal(0, 0.004))
            width = 0.031 * rng.uniform(0.85, 1.15)
            v, f = strand_geometry(path, width=width, thickness=0.0085, tip_taper=0.17)
            add(v, f)
        # чёлка
        count = 12
        for i in range(count):
            u = (i + 0.5 + 0.5 * layer) / count
            phi = -bang_limit * 0.98 + 2 * bang_limit * 0.98 * u
            path = bang_path(phi, layer, length_jitter=rng.normal(0, 0.0025))
            width = 0.0175 * rng.uniform(0.85, 1.15)
            v, f = strand_geometry(path, width=width, thickness=0.0065, tip_taper=0.26)
            add(v, f)

    verts = np.concatenate(all_v)
    me = bpy.data.meshes.new("Hair")
    me.from_pydata(verts.tolist(), [], all_f)
    me.validate()
    uv = me.uv_layers.new(name="UVMap")
    for poly in me.polygons:
        for li in poly.loop_indices:
            vi = me.loops[li].vertex_index
            uv.data[li].uv = all_uv[vi]
    obj = bpy.data.objects.new("Hair", me)
    U.link(obj, collection)
    U.shade_smooth(obj)
    return obj
