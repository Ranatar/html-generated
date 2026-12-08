"""
Одежда Кадзуэ.

Комплект «Ночная смена» (кадры 04, 07; библия — «светлая рубашка
с закатанными рукавами»): рубашка с отложным воротником, расстёгнутая
на две пуговицы, рукава закатаны до локтя, нагрудный карман;
тёмные брюки прямого кроя; туфли на низком каблуке.

Комплект «Ливень» (кадр 06): бежевый рабочий комбинезон с закатанными
рукавами, нагрудными карманами и планкой, нашивка с флагом на левом рукаве,
коричневый ремень с пряжкой, рабочие перчатки, ботинки.

Бельё (майка и шорты) — всегда под одеждой, чтобы при снятых вещах
модель оставалась одетой.

Принцип построения оболочек: грани тела нужной области копируются
(вместе с весами скелета), раздуваются вдоль нормалей, сглаживаются, после
чего каждая вершина отодвигается от тела не ближе заданного зазора.
"""

import math

import numpy as np
import bpy
import bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree

import kz_params as P
import kz_blender_util as U
import kz_rig as R

L = P.LEVELS


# ---------------------------------------------------------------------------
# Общие операции над оболочками
# ---------------------------------------------------------------------------

class BodyInfo:
    """Сведения о теле, нужные для одежды: объект, области граней, BVH."""

    def __init__(self, body, regions):
        self.obj = body
        self.regions = regions
        self.centers = U.face_centers_np(body)
        self.bones, _ = R.nearest_bone_per_point(self.centers)
        bm = bmesh.new()
        bm.from_mesh(body.data)
        self.bvh = BVHTree.FromBMesh(bm)
        bm.free()

    def mask(self, regions, zmin=-1.0, zmax=9.0):
        m = np.isin(self.regions, regions)
        z = self.centers[:, 2]
        return m & (z >= zmin) & (z <= zmax)

    def arm_t(self):
        """Для граней предплечий — доля пути от локтя к запястью (иначе -1)."""
        t = np.full(len(self.centers), -1.0)
        for side in (1, -1):
            J = P.joints(side)
            sel = np.isin(self.bones, ["forearm.L" if side > 0 else "forearm.R"])
            if np.any(sel):
                _, tt = U.point_segment_distance(self.centers[sel], J["elbow"], J["wrist"])
                t[sel] = tt
        return t


def ensure_clearance(obj, info, min_gap, iterations=2):
    """Отодвигает вершины оболочки от тела, если они ближе min_gap."""
    for _ in range(iterations):
        verts = U.vertices_np(obj)
        for i, co in enumerate(verts):
            loc, nrm, _, _ = info.bvh.find_nearest(Vector(co))
            if loc is None:
                continue
            d = (Vector(co) - loc).dot(nrm)
            if d < min_gap:
                verts[i] = np.array(loc + nrm * min_gap)
        U.set_vertices_np(obj, verts)


def smooth_boundaries(obj, iterations=25, flatten_below=None):
    """
    Сглаживает открытые края (после выбора граней тела они «ступенчатые»).
    Контуры ниже flatten_below по высоте выравниваются в горизонталь (подолы).
    """
    v = U.vertices_np(obj)
    for lp in boundary_loops(obj):
        p = v[lp].copy()
        for _ in range(iterations):
            p = 0.5 * p + 0.25 * (np.roll(p, 1, axis=0) + np.roll(p, -1, axis=0))
        if flatten_below is not None and p[:, 2].mean() < flatten_below:
            p[:, 2] = p[:, 2].mean()
        v[lp] = p
    U.set_vertices_np(obj, v)


class Cut:
    """
    Разрез оболочки плоскостью: plane_co, plane_no — точка и нормаль;
    отрезается сторона, куда смотрит нормаль (если keep_mask(центры) не
    оставляет грань). Несколько плоскостей + общий предикат удаления
    позволяют вырезать V-образный вырез.
    """

    def __init__(self, planes, remove):
        self.planes = planes      # [(точка, нормаль, фильтр вершин или None)]
        self.remove = remove      # remove(центры граней N×3) → bool-маска


def apply_cuts(obj, cuts):
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    for cut in cuts:
        for co, no, vfilter in cut.planes:
            geom = list(bm.verts) + list(bm.edges) + list(bm.faces)
            if vfilter is not None:
                faces = [f for f in bm.faces if vfilter(np.array(f.calc_center_median()))]
                edges = {e for f in faces for e in f.edges}
                verts = {v for f in faces for v in f.verts}
                geom = list(verts) + list(edges) + faces
            bmesh.ops.bisect_plane(bm, geom=geom, dist=1e-6,
                                   plane_co=Vector(co), plane_no=Vector(no),
                                   clear_inner=False, clear_outer=False)
        bm.faces.ensure_lookup_table()
        centers = np.array([tuple(f.calc_center_median()) for f in bm.faces])
        kill_mask = cut.remove(centers)
        kill = [f for f, k in zip(bm.faces, kill_mask) if k]
        bmesh.ops.delete(bm, geom=kill, context="FACES")
        loose = [v for v in bm.verts if not v.link_faces]
        bmesh.ops.delete(bm, geom=loose, context="VERTS")
    bm.to_mesh(obj.data)
    bm.free()
    obj.data.update()


def cut_below(z):
    return Cut([((0, 0, z), (0, 0, 1), None)], lambda c: c[:, 2] < z)


def cut_above(z):
    return Cut([((0, 0, z), (0, 0, 1), None)], lambda c: c[:, 2] > z)


def cut_arms(t, keep="shoulder"):
    """
    Поперечный разрез обеих рук на доле t пути от локтя к запястью.
    keep="shoulder" — остаётся часть к плечу (рукав), "hand" — к кисти (перчатка).
    """
    planes, tests = [], []
    for side in (1, -1):
        J = P.joints(side)
        el, wr = np.asarray(J["elbow"]), np.asarray(J["wrist"])
        axis = (wr - el) / np.linalg.norm(wr - el)
        co = el + (wr - el) * t
        sel = lambda c, s=side: c[0] * s > 0.20
        planes.append((co, axis, sel))
        tests.append((side, co, axis))

    def remove(c):
        out = np.zeros(len(c), dtype=bool)
        for side, co, axis in tests:
            on_side = c[:, 0] * side > 0.20
            beyond = (c - co) @ axis > 0
            out |= on_side & (beyond if keep == "shoulder" else ~beyond)
        return out

    return Cut(planes, remove)


def cut_neckline():
    """Вырез расстёгнутого ворота: по шее горизонтально и V спереди."""
    top = L["neck_base"] + 0.004
    vb = L["v_bottom"]
    half_top = 0.058
    k = half_top / (top + 0.03 - vb)
    planes = [((0, 0, top), (0, 0, 1), None)]
    for s in (1, -1):
        no = np.array([s * 1.0, 0.0, -k])
        planes.append(((0, 0, vb), no / np.linalg.norm(no), lambda c: c[1] < 0.0 and c[2] > vb - 0.01))

    def remove(c):
        x, y, z = c[:, 0], c[:, 1], c[:, 2]
        v = (y < 0.0) & (z > vb) & (np.abs(x) < k * (z - vb))
        return (z > top) | v

    return Cut(planes, remove)


def shell(info, name, face_mask, offset, collection, smooth_repeat=6, gap=0.003,
          thickness=0.0016, flatten_below=None, cuts=()):
    """
    Оболочка одежды из граней тела.
    offset — число или функция offset(vertices) → массив сдвигов по вершинам.
    """
    obj = U.duplicate_faces(info.obj, name, face_mask, collection)
    verts = U.vertices_np(obj)
    off = offset(verts) if callable(offset) else offset
    U.inflate(obj, off)
    if smooth_repeat:
        U.smooth(obj, factor=0.6, repeat=smooth_repeat)
    ensure_clearance(obj, info, gap)
    smooth_boundaries(obj, flatten_below=flatten_below)
    U.smooth(obj, factor=0.3, repeat=2)
    ensure_clearance(obj, info, gap * 0.8, iterations=1)
    smooth_boundaries(obj, iterations=6, flatten_below=flatten_below)
    if cuts:
        apply_cuts(obj, cuts)
    U.smart_uv(obj)
    obj["kz_thickness"] = thickness
    return obj


def finish_shell(obj):
    """Толщина ткани (после того как с оболочки сняты все контуры)."""
    t = obj.get("kz_thickness", 0.0)
    if t > 0:
        U.solidify(obj, t, offset=-1.0)
    U.shade_smooth(obj)


def boundary_loops(obj):
    """Контуры открытых краёв сетки: список массивов индексов вершин по порядку."""
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bm.verts.ensure_lookup_table()
    edges = [e for e in bm.edges if e.is_boundary]
    nbr = {}
    for e in edges:
        a, b = e.verts[0].index, e.verts[1].index
        nbr.setdefault(a, []).append(b)
        nbr.setdefault(b, []).append(a)
    seen = set()
    loops = []
    for start in nbr:
        if start in seen:
            continue
        loop = [start]
        seen.add(start)
        prev, cur = None, start
        while True:
            nxt = [v for v in nbr[cur] if v != prev and v not in seen]
            if not nxt:
                break
            prev, cur = cur, nxt[0]
            loop.append(cur)
            seen.add(cur)
        if len(loop) > 8:
            loops.append(np.array(loop))
    bm.free()
    return loops


def loop_points(obj, loop):
    v = U.vertices_np(obj)
    n = U.normals_np(obj)
    return v[loop], n[loop]


def _resample_closed(pts, nrm, count):
    closed = np.vstack([pts, pts[:1]])
    seg = np.linalg.norm(np.diff(closed, axis=0), axis=1)
    s = np.concatenate([[0], np.cumsum(seg)])
    target = np.linspace(0, s[-1], count, endpoint=False)
    rp = np.stack([np.interp(target, s, closed[:, k]) for k in range(3)], axis=1)
    nn = np.vstack([nrm, nrm[:1]])
    rn = np.stack([np.interp(target, s, nn[:, k]) for k in range(3)], axis=1)
    rn /= np.linalg.norm(rn, axis=1)[:, None]
    return rp, rn


def mesh_object(name, verts, faces, collection, uvs=None):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], faces)
    me.validate()
    if uvs is not None:
        layer = me.uv_layers.new(name="UVMap")
        for poly in me.polygons:
            for li in poly.loop_indices:
                layer.data[li].uv = uvs[me.loops[li].vertex_index]
    obj = bpy.data.objects.new(name, me)
    U.link(obj, collection)
    U.shade_smooth(obj)
    return obj


def grid_faces(rows, cols, closed_cols=False):
    faces = []
    cc = cols if closed_cols else cols - 1
    for r in range(rows - 1):
        for c in range(cc):
            a = r * cols + c
            b = r * cols + (c + 1) % cols
            faces.append((a, b, b + cols, a + cols))
    return faces


# ---------------------------------------------------------------------------
# Детали
# ---------------------------------------------------------------------------

def collar(shell_obj, name, collection, width_back=0.026, width_front=0.040, lift=0.0025):
    """
    Отложной воротник по контуру выреза: невысокая стойка сзади и
    полоса, лежащая на плечах и груди; спереди переходит в лацканы V-выреза.
    """
    loops = boundary_loops(shell_obj)
    neck = max(loops, key=lambda lp: U.vertices_np(shell_obj)[lp][:, 2].mean())
    pts, nrm = loop_points(shell_obj, neck)
    pts, nrm = _resample_closed(pts, nrm, 64)
    center = pts.mean(axis=0)

    # направление «от выреза» по поверхности, сглаженное вдоль контура
    away = []
    for p, n in zip(pts, nrm):
        a = p - center
        a[2] *= 0.25
        a -= n * np.dot(a, n)
        away.append(a / max(np.linalg.norm(a), 1e-9))
    away = np.array(away)
    for _ in range(8):
        away = 0.5 * away + 0.25 * (np.roll(away, 1, axis=0) + np.roll(away, -1, axis=0))
        away /= np.linalg.norm(away, axis=1)[:, None]

    # внешние ряды прижимаются к поверхности рубашки (воротник лежит по плечам)
    bm = bmesh.new()
    bm.from_mesh(shell_obj.data)
    bvh = BVHTree.FromBMesh(bm)
    bm.free()

    def on_surface(q, height):
        loc, sn, _, _ = bvh.find_nearest(Vector(q))
        if loc is None:
            return q
        return np.array(loc + sn * height)

    rows = []
    for p, n, a in zip(pts, nrm, away):
        front = np.clip(-(p[1] - center[1]) / 0.04, 0.0, 1.0)
        # широкие лацканы — только спереди, по бокам и сзади воротник узкий
        w = width_back + (width_front - width_back) * front ** 2
        stand = (1.0 - front) * 0.010
        up = np.array([0.0, 0.0, 1.0])
        p0 = p + n * 0.0008
        p1 = p + n * 0.0030 + up * stand
        p2 = on_surface(p + a * (w * 0.40), lift + 0.0035 + stand * 0.25)
        p3 = on_surface(p + a * w, lift)
        rows.append([p0, p1, p2, p3])
    rows = np.array(rows)
    count, across = rows.shape[0], rows.shape[1]
    verts = rows.transpose(1, 0, 2).reshape(-1, 3)
    faces = grid_faces(across, count, closed_cols=True)
    uvs = [(c / count, r / (across - 1)) for r in range(across) for c in range(count)]
    obj = mesh_object(name, verts, faces, collection, uvs)
    U.solidify(obj, 0.0016, offset=0.0)
    return obj


def sleeve_rolls(shell_obj, name, collection, radius=0.0065, rolls=2):
    """Закатанные рукава: валики-«бублики» по краю каждого рукава."""
    loops = boundary_loops(shell_obj)
    v = U.vertices_np(shell_obj)
    objs = []
    for lp in loops:
        p = v[lp]
        if abs(p[:, 0].mean()) < 0.25:  # рукава — далеко от оси тела
            continue
        side = 1 if p[:, 0].mean() > 0 else -1
        J = P.joints(side)
        axis = np.asarray(J["wrist"]) - np.asarray(J["elbow"])
        axis /= np.linalg.norm(axis)
        pts, nrm = loop_points(shell_obj, lp)
        pts, nrm = _resample_closed(pts, nrm, 40)
        ring_n = 8
        verts, uvs = [], []
        for k in range(rolls):
            base_shift = -axis * (radius * 1.7 * k)
            for i, (pp, nn) in enumerate(zip(pts, nrm)):
                c = pp + base_shift + nn * radius * 0.85
                for j in range(ring_n):
                    a = 2 * math.pi * j / ring_n
                    verts.append(c + nn * math.cos(a) * radius + axis * math.sin(a) * radius)
                    uvs.append((i / len(pts), j / ring_n))
        faces = []
        npts = len(pts)
        for k in range(rolls):
            off = k * npts * ring_n
            for i in range(npts):
                for j in range(ring_n):
                    a = off + i * ring_n + j
                    b = off + i * ring_n + (j + 1) % ring_n
                    c2 = off + ((i + 1) % npts) * ring_n + (j + 1) % ring_n
                    d = off + ((i + 1) % npts) * ring_n + j
                    faces.append((a, d, c2, b))
        objs.append(mesh_object("%s_%s" % (name, "L" if side > 0 else "R"), verts, faces, collection, uvs))
    return objs


def surface_patch(target, center, right, up, width, height, collection, name,
                  lift=0.0020, normal=None, **_unused):
    """
    Заплатка (карман, клапан, нашивка) из граней самой ткани target:
    берутся грани, обращённые в сторону normal и попадающие в прямоугольник
    width × height (оси right, up вокруг center), приподнимаются на lift
    и обрезаются четырьмя плоскостями в ровный прямоугольник.
    UV — 0..1 по осям right (u) и up (v).
    """
    center = np.asarray(center, dtype=np.float64)
    right = np.asarray(right, dtype=np.float64)
    right /= np.linalg.norm(right)
    up = np.asarray(up, dtype=np.float64)
    up /= np.linalg.norm(up)
    normal = np.cross(right, up) if normal is None else np.asarray(normal, dtype=np.float64)
    normal /= np.linalg.norm(normal)

    centers = U.face_centers_np(target)
    fnorm = np.array([tuple(p.normal) for p in target.data.polygons])
    rel = centers - center
    margin = 0.012
    mask = (np.abs(rel @ right) < width / 2 + margin) \
        & (np.abs(rel @ up) < height / 2 + margin) \
        & (fnorm @ normal > 0.25)
    # из нескольких слоёв (лицо/изнанка, перед/спина) — ближайший к стороне normal
    if np.any(mask):
        depth = rel @ normal
        front = depth[mask].max()
        mask &= depth > front - 0.03

    obj = U.duplicate_faces(target, name, mask, collection)
    for g in list(obj.vertex_groups):
        obj.vertex_groups.remove(g)
    for _ in range(2):
        obj.data.materials.clear()
    U.inflate(obj, lift)
    planes = []
    for axis, half in ((right, width / 2), (up, height / 2)):
        for sgn in (1, -1):
            planes.append((center + axis * half * sgn, axis * sgn, None))

    def remove(c):
        r = c - center
        return (np.abs(r @ right) > width / 2) | (np.abs(r @ up) > height / 2)

    apply_cuts(obj, [Cut(planes, remove)])

    me = obj.data
    if not me.uv_layers:
        me.uv_layers.new(name="UVMap")
    uv = me.uv_layers.active
    for poly in me.polygons:
        for li in poly.loop_indices:
            co = np.array(me.vertices[me.loops[li].vertex_index].co)
            r = co - center
            uv.data[li].uv = (r @ right / width + 0.5, r @ up / height + 0.5)
    U.shade_smooth(obj)
    return obj


def stitch_overlay(patch, collection, lift=0.0004):
    """Копия заплатки чуть выше неё — под прозрачную текстуру строчки."""
    obj = patch.copy()
    obj.data = patch.data.copy()
    obj.name = patch.name + "_Stitch"
    U.link(obj, collection)
    U.inflate(obj, lift)
    return obj


def button(location, normal, collection, name, radius=0.0052, depth=0.0022, segments=14):
    n = Vector(normal).normalized()
    t = n.orthogonal().normalized()
    b = n.cross(t)
    loc = Vector(location)
    verts = []
    for ring_z in (0.0, depth):
        for i in range(segments):
            a = 2 * math.pi * i / segments
            verts.append(loc + n * ring_z + (t * math.cos(a) + b * math.sin(a)) * radius)
    verts.append(loc + n * (depth + 0.0004))
    faces = []
    for i in range(segments):
        j = (i + 1) % segments
        faces.append((i, j, segments + j, segments + i))
    top = 2 * segments
    for i in range(segments):
        faces.append((segments + i, segments + (i + 1) % segments, top))
    return mesh_object(name, verts, faces, collection)


def front_points(target, zs, x=0.0):
    """Точки на передней поверхности target вдоль вертикали x (лучи спереди)."""
    bm = bmesh.new()
    bm.from_mesh(target.data)
    bvh = BVHTree.FromBMesh(bm)
    bm.free()
    out = []
    for z in zs:
        hit, n, _, _ = bvh.ray_cast(Vector((x, -0.5, z)), Vector((0, 1, 0)), 1.0)
        if hit is not None:
            out.append((hit, n))
    return out


def placket(target, z_top, z_bottom, collection, name, width=0.024, lift=0.0009):
    """Планка застёжки — узкая полоса по центру переда."""
    zs = np.linspace(z_top, z_bottom, 28)
    hits = front_points(target, zs)
    verts, uvs = [], []
    for k, (p, n) in enumerate(hits):
        side = Vector((1, 0, 0))
        side = (side - n * side.dot(n)).normalized()
        for s in (-1, 1):
            verts.append(p + n * lift + side * (s * width / 2))
            uvs.append(((s + 1) / 2, k / (len(hits) - 1)))
    faces = grid_faces(len(hits), 2)
    return mesh_object(name, verts, faces, collection, uvs)


def waist_band(target, z, collection, name, height=0.034, lift=0.0028, segments=80):
    """Пояс/ремень по сечению оболочки на высоте z (лучи от оси наружу)."""
    bm = bmesh.new()
    bm.from_mesh(target.data)
    bvh = BVHTree.FromBMesh(bm)
    bm.free()
    rows = []
    for dz in (-height / 2, height / 2):
        row = []
        for i in range(segments):
            a = 2 * math.pi * i / segments
            d = Vector((math.sin(a), -math.cos(a), 0.0))
            # луч начинается между корпусом и руками: иначе в A-позе боковые
            # лучи сначала попадают в локти
            origin = Vector((0.0, 0.01, z + dz)) + d * 0.20
            hit, n, _, _ = bvh.ray_cast(origin, -d, 0.25)
            if hit is None:
                hit = Vector((0, 0.01, z + dz)) + d * 0.12
                n = d
            nh = Vector((n.x, n.y, 0)).normalized()
            row.append(hit + nh * lift)
        rows.append(row)
    verts = rows[0] + rows[1]
    faces = grid_faces(2, segments, closed_cols=True)
    uvs = [(i / segments, r) for r in (0, 1) for i in range(segments)]
    obj = mesh_object(name, verts, faces, collection, uvs)
    # нормали полосы — наружу от оси тела, толщина — наружу
    p0 = obj.data.polygons[0]
    radial = Vector((p0.center.x, p0.center.y - 0.01, 0.0))
    if p0.normal.dot(radial) < 0:
        obj.data.flip_normals()
    U.solidify(obj, 0.004, offset=1.0)
    return obj


def buckle(location, normal, collection, name, w=0.044, h=0.040, t=0.006):
    """Пряжка ремня — рамка из четырёх брусков."""
    n = Vector(normal).normalized()
    right = Vector((1, 0, 0))
    right = (right - n * right.dot(n)).normalized()
    up = n.cross(right).normalized()
    if up.z < 0:
        up = -up
    loc = Vector(location) + n * 0.003
    bar = 0.007
    pieces = [
        (loc + up * (h / 2 - bar / 2), w, bar),
        (loc - up * (h / 2 - bar / 2), w, bar),
        (loc + right * (w / 2 - bar / 2), bar, h),
        (loc - right * (w / 2 - bar / 2), bar, h),
        (loc, bar * 0.6, h * 0.9),  # язычок
    ]
    verts, faces = [], []
    for c, sx, sy in pieces:
        base = len(verts)
        for dz in (0, t):
            for cx, cy in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                verts.append(c + right * (cx * sx / 2) + up * (cy * sy / 2) + n * dz)
        faces += [
            (base, base + 1, base + 2, base + 3),
            (base + 4, base + 7, base + 6, base + 5),
            (base, base + 4, base + 5, base + 1),
            (base + 1, base + 5, base + 6, base + 2),
            (base + 2, base + 6, base + 7, base + 3),
            (base + 3, base + 7, base + 4, base),
        ]
    obj = mesh_object(name, verts, faces, collection)
    for p in obj.data.polygons:
        p.use_smooth = False
    return obj


def flatten_sole(obj, floor=0.0, below=0.006):
    """Подошва: всё, что ниже below над полом, — ровно на пол."""
    v = U.vertices_np(obj)
    low = v[:, 2] < floor + below
    v[low, 2] = floor
    U.set_vertices_np(obj, v)


def assign_material_by(obj, mat_index, predicate):
    centers = U.face_centers_np(obj)
    for p, c in zip(obj.data.polygons, centers):
        if predicate(c):
            p.material_index = mat_index


# ---------------------------------------------------------------------------
# Вещи
# ---------------------------------------------------------------------------

def _loose_torso(base, lower_extra, tuck=False):
    """
    Сдвиг оболочки: свободнее к талии (рубашка, комбинезон).
    tuck=True — ниже пояса брюк ткань прилегает (рубашка заправлена).
    """
    def f(v):
        z = v[:, 2]
        k = np.clip((1.12 - z) / 0.12, 0, 1)
        off = base + lower_extra * k
        if tuck:
            t = np.clip((L["waistband"] + 0.03 - z) / 0.05, 0, 1)
            off = off * (1 - t) + 0.0025 * t
        return off
    return f


def build_underwear(info, collection):
    top_mask = info.mask(["torso"], zmin=0.95, zmax=1.262)
    top = shell(info, "Under_Top", top_mask, 0.0012, collection, smooth_repeat=2,
                gap=0.0010, thickness=0.0)
    shorts_mask = info.mask(["lower"], zmin=0.775)
    shorts = shell(info, "Under_Shorts", shorts_mask, 0.0012, collection, smooth_repeat=2,
                   gap=0.0010, thickness=0.0)
    for o in (top, shorts):
        finish_shell(o)
    return {"Under_Top": [top], "Under_Shorts": [shorts]}


def build_shirt(info, collection):
    t = info.arm_t()
    m = info.mask(["torso", "upper_arm", "neckline"]) \
        | info.mask(["head"], zmax=L["neck_base"] + 0.03) \
        | (np.isin(info.regions, ["forearm", "wrist"]) & (t < L["sleeve_t"] + 0.12)) \
        | info.mask(["lower"], zmin=L["shirt_hem"])
    obj = shell(info, "Shirt", m, _loose_torso(0.0065, 0.007, tuck=True), collection,
                smooth_repeat=8, gap=0.0030,
                cuts=[cut_neckline(), cut_arms(L["sleeve_t"])])
    parts = [obj]
    parts.append(collar(obj, "Shirt_Collar", collection))
    parts += sleeve_rolls(obj, "Shirt_Roll", collection)
    finish_shell(obj)
    parts.append(placket(obj, L["v_bottom"] + 0.004, L["shirt_hem"] + 0.03,
                         collection, "Shirt_Placket"))
    # нагрудный карман слева (сторона персонажа +X)
    parts.append(surface_patch(obj, (0.070, -0.2, 1.135), (1, 0, 0), (0, 0, 1),
                               0.078, 0.088, collection, "Shirt_Pocket", lift=0.0020))
    parts.append(surface_patch(obj, (0.070, -0.2, 1.184), (1, 0, 0), (0, 0, 1),
                               0.084, 0.026, collection, "Shirt_PocketFlap", nv=8, lift=0.0034))
    stitches = [stitch_overlay(p_, collection) for p_ in parts[-2:]]
    buttons = []
    for k, (p, n) in enumerate(front_points(obj, np.arange(L["v_bottom"] - 0.012, 0.95, -0.072))):
        if k == 0:
            continue  # верхняя пуговица расстёгнута — петля, без пуговицы
        buttons.append(button(p + n * 0.0009, n, collection, "Shirt_Button_%d" % k))
    return {"Shirt": parts, "Shirt_Buttons": buttons, "Shirt_Stitch": stitches}


def build_trousers(info, collection):
    m = info.mask(["lower", "feet"], zmin=L["trouser_hem"] - 0.03)

    def offset(v):
        z = v[:, 2]
        waist = np.clip((z - 0.88) / 0.06, 0, 1) * 0.009
        return 0.0080 + waist + np.clip((0.50 - z) / 0.40, 0, 1) * 0.016

    obj = shell(info, "Trousers", m, offset, collection, smooth_repeat=8, gap=0.0085,
                cuts=[cut_below(L["trouser_hem"])])
    finish_shell(obj)
    band = waist_band(obj, L["waistband"] - 0.012, collection, "Trousers_Band",
                      height=0.032, lift=0.0015)
    return {"Trousers": [obj, band]}


class LastInfo(BodyInfo):
    """
    «Колодки» — источник оболочек обуви вместо граней тела: голени и гладкие
    стопы без пальцев (kz_sdf.shoe_last), сетка marching cubes. Обувь, снятая с
    тела с пальцами, повторяла бы их (бугры на носке, зубчатая подошва).
    Зазор оболочки по-прежнему отсчитывается от настоящего тела (bvh тела),
    веса потом переносятся с тела по ближайшей точке (как у всей одежды).
    """

    _cache = None

    def __init__(self, body_info, collection, voxel=0.0022, z_top=0.30):
        import kz_sdf
        from skimage import measure
        lo = np.array([-0.17, -0.165, -0.004])
        hi = np.array([0.17, 0.105, z_top + 0.01])
        n = np.ceil((hi - lo) / voxel).astype(int) + 1
        xs, ys, zs = (np.linspace(lo[k], lo[k] + voxel * (n[k] - 1), n[k]) for k in range(3))
        grid = np.stack(np.meshgrid(xs, ys, zs, indexing="ij"), -1).reshape(-1, 3).astype(np.float32)
        field = np.full(len(grid), 1.0, np.float32)
        for side in (1, -1):
            sel = grid[:, 0] * side > -0.01
            pts = grid[sel]
            leg = kz_sdf.leg_shapes(side)[0]
            d = kz_sdf.smin(leg.distance(pts), kz_sdf.shoe_last(side).distance(pts), 0.012)
            field[sel] = np.minimum(field[sel], d)
        field = field.reshape(n)
        # срез сверху — открытая труба голени, чтобы верх не замыкался
        field[:, :, -1] = 1.0
        verts, faces, _, _ = measure.marching_cubes(field, 0.0, spacing=(voxel,) * 3)
        verts = verts + lo
        obj = U.mesh_from_arrays("ShoeLast_Source", verts.astype(np.float64), faces[:, ::-1], collection)
        U.decimate(obj, 16000)
        U.shade_smooth(obj)
        centers = U.face_centers_np(obj)
        regions = np.where(centers[:, 2] < 0.09, "feet", "lower")
        self.obj = obj
        self.regions = regions
        self.centers = centers
        self.bones, _ = R.nearest_bone_per_point(centers)
        self.bvh = body_info.bvh
        self.body_info = body_info

    @classmethod
    def get(cls, body_info, collection):
        if cls._cache is None or cls._cache.body_info is not body_info:
            cls._cache = cls(body_info, collection)
        return cls._cache

    @classmethod
    def discard(cls):
        """Удалить сетку-источник из сцены (после постройки всей обуви)."""
        if cls._cache is not None:
            bpy.data.objects.remove(cls._cache.obj, do_unlink=True)
            cls._cache = None


def build_footwear(info, collection, name, top, offset, texture_mat_count=2):
    info = LastInfo.get(info, collection)
    m = info.mask(["feet", "lower"], zmax=top + 0.03)
    obj = shell(info, name, m, offset, collection, smooth_repeat=4, gap=min(offset * 0.7, 0.002),
                cuts=[cut_above(top)])
    flatten_sole(obj, below=0.010)
    finish_shell(obj)
    flatten_sole(obj, below=0.004)
    return obj


def build_shoes(info, collection):
    obj = build_footwear(info, collection, "Shoes", L["shoe_top"], 0.0042)
    return {"Shoes": [obj]}


def build_boots(info, collection):
    obj = build_footwear(info, collection, "Boots", L["boot_top"], 0.0058)
    return {"Boots": [obj]}


def build_coverall(info, collection):
    t = info.arm_t()
    m = info.mask(["torso", "upper_arm", "neckline"]) \
        | info.mask(["head"], zmax=L["neck_base"] + 0.03) \
        | (np.isin(info.regions, ["forearm", "wrist"]) & (t < L["sleeve_t"] + 0.12)) \
        | info.mask(["lower", "feet"], zmin=L["coverall_hem"] - 0.03)

    def offset(v):
        z = v[:, 2]
        base = _loose_torso(0.0095, 0.010)(v)
        legs = np.clip((0.75 - z) / 0.55, 0, 1) * 0.018
        return base + legs

    obj = shell(info, "Coverall", m, offset, collection, smooth_repeat=10, gap=0.0090,
                thickness=0.0020,
                cuts=[cut_neckline(), cut_arms(L["sleeve_t"]), cut_below(L["coverall_hem"])])
    parts = [obj]
    parts.append(collar(obj, "Coverall_Collar", collection, width_back=0.036, width_front=0.055))
    parts += sleeve_rolls(obj, "Coverall_Roll", collection, radius=0.0078)
    finish_shell(obj)
    parts.append(placket(obj, L["v_bottom"] + 0.004, 0.80, collection, "Coverall_Placket",
                         width=0.030))
    for s in (1, -1):
        parts.append(surface_patch(obj, (0.072 * s, -0.2, 1.130), (1, 0, 0), (0, 0, 1),
                                   0.082, 0.092, collection, "Coverall_Pocket_%d" % (s > 0),
                                   lift=0.0022))
        parts.append(surface_patch(obj, (0.072 * s, -0.2, 1.182), (1, 0, 0), (0, 0, 1),
                                   0.088, 0.028, collection, "Coverall_Flap_%d" % (s > 0),
                                   nv=8, lift=0.0036))
    stitches = [stitch_overlay(p_, collection) for p_ in parts[-4:]]
    buttons = []
    for k, (p, n) in enumerate(front_points(obj, np.arange(L["v_bottom"] - 0.012, 0.82, -0.085))):
        if k == 0:
            continue
        buttons.append(button(p + n * 0.0010, n, collection, "Coverall_Button_%d" % k,
                              radius=0.0060))

    # нашивка на левом рукаве: снаружи плеча, вдоль руки
    J = P.joints(1)
    d = np.asarray(J["arm_dir"])
    center = np.asarray(J["shoulder"]) + d * 0.085
    out = np.array([-d[2], 0.0, d[0]])  # перпендикуляр к руке, наружу-вверх
    out /= np.linalg.norm(out)
    # смотрим на рукав снаружи: up — к плечу (−d), нормаль — наружу от руки,
    # right = up × normal; при таком базисе древко флага (левый край текстуры)
    # оказывается спереди, как принято для нашивки на левом рукаве
    up = -d
    normal = out
    right = np.cross(up, normal)
    patch = surface_patch(obj, center, right, up, 0.072, 0.051,
                          collection, "Coverall_Patch", lift=0.0024, normal=normal)
    return {"Coverall": parts, "Coverall_Buttons": buttons, "Coverall_Stitch": stitches,
            "Coverall_Patch": [patch]}


def build_belt(coverall, collection):
    band = waist_band(coverall, L["belt"], collection, "Belt", height=0.034, lift=0.0030)
    hits = front_points(coverall, [L["belt"]])
    parts = [band]
    if hits:
        p, n = hits[0]
        parts.append(buckle(p + n * 0.006, n, collection, "Belt_Buckle"))
    return {"Belt": [band], "Belt_Buckle": parts[1:]}


def build_gloves(info, collection):
    t = info.arm_t()
    m = info.mask(["hand"]) | (np.isin(info.regions, ["forearm", "wrist"]) & (t > L["glove_t"] - 0.12))
    obj = shell(info, "Gloves", m, 0.0026, collection, smooth_repeat=1, gap=0.0018,
                thickness=0.0012, cuts=[cut_arms(L["glove_t"], keep="hand")])
    finish_shell(obj)
    return {"Gloves": [obj]}
