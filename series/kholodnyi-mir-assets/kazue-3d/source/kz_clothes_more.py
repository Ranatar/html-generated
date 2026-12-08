"""
Дополнительный гардероб Кадзуэ (не с кадров раскадровки — придуман в духе мира
сериала: техника и мода на уровне 1950-х, тропический остров).

  «Приём»    — приталенный жакет с лацканами, юбка-карандаш ниже колена,
               жемчужная нить, чёрные туфли (вариант туфель);
  «Пляж»     — раздельный купальник по моде 50-х (лиф-бандо и высокие трусики),
               соломенная шляпа с лентой, сандалии;
  «Дома»     — вязаный кардиган, свободные фланелевые брюки, тапочки без задника;
  «Халат»    — белый рабочий халат до колен с поясом (поверх рубашки и брюк).

Юбки и полы халата не снимаются с тела (оболочка облегала бы каждую ногу
отдельно): они строятся «трубкой» по выпуклой оболочке сечений тела (hull_loft).
"""

import math

import numpy as np
import bpy
import bmesh
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
from scipy.spatial import ConvexHull

import kz_params as P
import kz_blender_util as U
import kz_rig as R
import kz_clothes as CL

L = P.LEVELS


# ---------------------------------------------------------------------------
# Помощники
# ---------------------------------------------------------------------------

def bvh_of(obj):
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    tree = BVHTree.FromBMesh(bm)
    bm.free()
    return tree


def clear_from(obj, bvh, gap, iterations=2):
    """Отодвигает вершины obj наружу от поверхности bvh, если они ближе gap."""
    for _ in range(iterations):
        verts = U.vertices_np(obj)
        for i, co in enumerate(verts):
            loc, nrm, _, _ = bvh.find_nearest(Vector(co))
            if loc is None:
                continue
            d = (Vector(co) - loc).dot(nrm)
            if d < gap:
                verts[i] = np.array(loc + nrm * gap)
        U.set_vertices_np(obj, verts)


def hull_radius(points2d, center, angles):
    """Расстояние от center до выпуклой оболочки points2d по каждому направлению."""
    hull = ConvexHull(points2d)
    poly = points2d[hull.vertices]
    out = np.zeros(len(angles))
    for k, a in enumerate(angles):
        d = np.array([math.sin(a), -math.cos(a)])
        best = 0.0
        for i in range(len(poly)):
            p0, p1 = poly[i], poly[(i + 1) % len(poly)]
            e = p1 - p0
            m = np.array([[d[0], -e[0]], [d[1], -e[1]]])
            if abs(np.linalg.det(m)) < 1e-12:
                continue
            t, s = np.linalg.solve(m, p0 - center)
            if t > 0 and -1e-6 <= s <= 1 + 1e-6:
                best = max(best, t)
        out[k] = best
    return out


def hull_loft(info, name, z_top, z_bottom, offset_fn, collection, rows=44, segments=80,
              xlimit=0.24, gap=0.006, thickness=0.0018, uv_unit=False):
    """
    Трубка ткани по выпуклой оболочке горизонтальных сечений тела от z_top
    до z_bottom. offset_fn(z, angle) — запас ткани от оболочки, м.
    Руки в A-позе отсекаются по |x| < xlimit.
    uv_unit=True — развёртка 0..1 (u — по окружности, v — от подола (0) к верху (1);
    в UV низ картинки — v = 0): узор, нарисованный внизу текстуры, ложится
    у подола; иначе — плитка 4 повтора на метр.
    """
    verts = U.vertices_np(info.obj)
    verts = verts[np.abs(verts[:, 0]) < xlimit]
    center = np.array([0.0, 0.010])
    angles = np.linspace(0.0, 2 * math.pi, segments, endpoint=False)
    zs = np.linspace(z_top, z_bottom, rows)
    radii = []
    for z in zs:
        slab = verts[np.abs(verts[:, 2] - z) < 0.008][:, :2]
        radii.append(hull_radius(slab, center, angles))
    radii = np.array(radii)
    # сглаживание вдоль высоты и по окружности
    for _ in range(3):
        radii[1:-1] = 0.25 * radii[:-2] + 0.5 * radii[1:-1] + 0.25 * radii[2:]
        radii = 0.25 * np.roll(radii, 1, axis=1) + 0.5 * radii + 0.25 * np.roll(radii, -1, axis=1)

    pts, uvs = [], []
    for i, z in enumerate(zs):
        for k, a in enumerate(angles):
            r = radii[i, k] + offset_fn(z, a)
            pts.append((center[0] + math.sin(a) * r, center[1] - math.cos(a) * r, z))
            if uv_unit:
                uvs.append((k / segments, (z - z_bottom) / (z_top - z_bottom)))
            else:
                uvs.append((k / segments * 4.0, (z_top - z) * 4.0))
    faces = []
    for i in range(rows - 1):
        for k in range(segments):
            a = i * segments + k
            b = i * segments + (k + 1) % segments
            faces.append((a, a + segments, b + segments, b))
    obj = CL.mesh_object(name, pts, faces, collection, uvs)
    CL.ensure_clearance(obj, info, gap)
    obj["kz_thickness"] = thickness
    return obj


def weights_from_body(obj, info, smooth_repeat=0):
    """Веса скелета — с ближайшей точки тела; при необходимости сглаживаются."""
    R.transfer_weights(obj, info.obj)
    obj["kz_weights_ready"] = True
    if smooth_repeat:
        U.select_only(obj)
        bpy.ops.object.mode_set(mode="WEIGHT_PAINT")
        bpy.ops.object.vertex_group_smooth(group_select_mode="ALL", factor=0.5, repeat=smooth_repeat)
        bpy.ops.object.mode_set(mode="OBJECT")


def lathe(name, profile, collection, segments=64, center=(0.0, 0.0, 0.0), scale_y=1.0):
    """Тело вращения: profile — список (радиус, высота) снизу вверх или изнутри наружу."""
    pts, uvs = [], []
    for i, (r, z) in enumerate(profile):
        for k in range(segments):
            a = 2 * math.pi * k / segments
            pts.append((center[0] + math.sin(a) * r, center[1] - math.cos(a) * r * scale_y, center[2] + z))
            uvs.append((k / segments * 6.0, i / (len(profile) - 1) * 2.0))
    faces = []
    for i in range(len(profile) - 1):
        for k in range(segments):
            a = i * segments + k
            b = i * segments + (k + 1) % segments
            faces.append((a, b, b + segments, a + segments))
    return CL.mesh_object(name, pts, faces, collection, uvs)


def neck_taper(v, offsets, keep=0.35):
    """
    У толстых вещей запас ткани у шеи уменьшается до доли keep: иначе
    оболочка вокруг шеи раздувается «воронкой», и воротник ложится полкой.
    """
    z = v[:, 2]
    t = np.clip((z - 1.25) / 0.07, 0.0, 1.0)
    t = t * t * (3 - 2 * t)
    return offsets * (1 - t) + offsets * keep * t


def clear_over(obj, under, gap, reach=0.03, smooth_repeat=2):
    """
    Отодвигает вещь obj от вещей under (надетых под ней) лучами вдоль нормалей obj:
    луч внутрь находит нижнюю вещь ближе gap, луч наружу — проступившую сквозь obj.
    Учитываются только лицевые стороны нижней вещи (изнанка и кромки — нет),
    поэтому ткань не сминается у края юбки, пуговиц и воротников.
    """
    trees = [bvh_of(u) for u in under if u is not None]
    if not trees:
        return
    verts = U.vertices_np(obj)
    normals = U.normals_np(obj)
    moved = 0
    for i, (co, n) in enumerate(zip(verts, normals)):
        p = Vector(co)
        nv = Vector(n)
        need = 0.0
        for tree in trees:
            hit, hn, _, t = tree.ray_cast(p + nv * 1e-4, -nv, gap)
            if hit is not None and Vector(hn).dot(nv) > 0.3:
                need = max(need, gap - t)
            hit, hn, _, t = tree.ray_cast(p - nv * 1e-4, nv, reach)
            if hit is not None and Vector(hn).dot(nv) > 0.3:
                need = max(need, t + gap)
        if need > 0:
            verts[i] = co + n * need
            moved += 1
    U.set_vertices_np(obj, verts)
    if moved and smooth_repeat:
        U.smooth(obj, factor=0.3, repeat=smooth_repeat)


def cover_under_points(obj, under, gap, radius=0.018, iterations=3):
    """
    Обратная проверка к clear_over: каждая вершина нижних вещей under, оказавшаяся
    снаружи obj (или ближе gap к его поверхности), расталкивает вершины obj вокруг
    ближайшей точки — с плавным спадом на радиусе radius. Ловит узкие детали
    (валики закатанных рукавов, пуговицы), мимо которых проходят лучи clear_over.
    """
    from mathutils.kdtree import KDTree
    pts = []
    for u in under:
        if u is None:
            continue
        mw = u.matrix_world
        pts += [tuple(mw @ v.co) for v in u.data.vertices]
    if not pts:
        return
    pts = np.array(pts)
    for _ in range(iterations):
        tree = bvh_of(obj)
        verts = U.vertices_np(obj)
        kd = KDTree(len(verts))
        for i, co in enumerate(verts):
            kd.insert(Vector(co), i)
        kd.balance()
        push = np.zeros_like(verts)
        magnitude = np.zeros(len(verts))
        count = 0
        for p in pts:
            loc, n, _, dist = tree.find_nearest(Vector(p), 0.03)
            if loc is None:
                continue
            d = (Vector(p) - loc).dot(n)
            if d < -gap:
                continue
            need = d + gap
            count += 1
            for co, idx, r in kd.find_range(loc, radius):
                m = need * (1.0 - r / radius) ** 2
                if m > magnitude[idx]:
                    magnitude[idx] = m
                    push[idx] = np.array(n) * m
        if not count:
            break
        U.set_vertices_np(obj, verts + push)
        U.smooth(obj, factor=0.25, repeat=1)


def long_sleeve_mask(info, t_end=0.93):
    t = info.arm_t()
    return info.mask(["torso", "upper_arm", "neckline"]) \
        | info.mask(["head"], zmax=L["neck_base"] + 0.03) \
        | (np.isin(info.regions, ["forearm", "wrist"]) & (t < t_end + 0.06))


# ---------------------------------------------------------------------------
# Приём: жакет, юбка-карандаш, жемчуг
# ---------------------------------------------------------------------------

def build_suit(info, collection):
    def skirt_offset(z, a):
        # лёгкое сужение к подолу — силуэт карандаша
        taper = np.clip((0.62 - z) / 0.20, 0, 1) * -0.006
        return 0.0075 + taper

    skirt = hull_loft(info, "Skirt", 0.985, 0.405, skirt_offset, collection, gap=0.0060)
    CL.finish_shell(skirt)
    weights_from_body(skirt, info, smooth_repeat=12)

    m = long_sleeve_mask(info) | info.mask(["lower"], zmin=0.86)

    def offset(v):
        z = v[:, 2]
        hips = np.clip((0.99 - z) / 0.10, 0, 1) * 0.016  # баска поверх юбки
        return neck_taper(v, 0.0085 + hips)

    jacket = CL.shell(info, "Jacket", m, offset, collection, smooth_repeat=10, gap=0.0060,
                      thickness=0.0022,
                      cuts=[CL.cut_neckline(), CL.cut_arms(0.93), CL.cut_below(0.875)])
    clear_over(jacket, [skirt], 0.0050)
    parts = [jacket]
    parts.append(CL.collar(jacket, "Jacket_Lapels", collection, width_back=0.022, width_front=0.058))
    CL.finish_shell(jacket)
    buttons = []
    for k, (p, n) in enumerate(CL.front_points(jacket, [1.170, 1.095, 1.020])):
        buttons.append(CL.button(p + n * 0.0010, n, collection, "Jacket_Button_%d" % k, radius=0.0068))
    for s in (1, -1):
        parts.append(CL.surface_patch(jacket, (0.085 * s, -0.2, 0.925), (1, 0, 0), (0, 0, 1),
                                      0.085, 0.026, collection, "Jacket_Flap_%d" % (s > 0), lift=0.0025))
    return {"Jacket": parts, "Jacket_Buttons": buttons, "Skirt": [skirt]}


def build_necklace(info, collection, beads=58, radius=0.0042):
    """Жемчужная нить: спереди опускается к ключицам, сзади лежит выше воротника."""
    bvh = info.bvh
    parts = []
    for i in range(beads):
        a = 2 * math.pi * i / beads
        front = 0.5 + 0.5 * math.cos(a)  # 1 спереди, 0 сзади
        z = 1.352 - 0.052 * front ** 1.6
        d = Vector((math.sin(a), -math.cos(a), 0.0))
        origin = Vector((0.0, 0.014, z)) + d * 0.20
        hit, n, _, _ = bvh.ray_cast(origin, -d, 0.25)
        if hit is None:
            continue
        c = hit + n * (radius + 0.0012)
        bead = bpy.data.meshes.new("bead")
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=10, v_segments=6, radius=radius)
        bmesh.ops.translate(bm, verts=bm.verts, vec=c)
        bm.to_mesh(bead)
        bm.free()
        obj = bpy.data.objects.new("Necklace_%02d" % i, bead)
        U.link(obj, collection)
        U.shade_smooth(obj)
        parts.append(obj)
    return {"Necklace": parts}


# ---------------------------------------------------------------------------
# Пляж: купальник, шляпа, сандалии
# ---------------------------------------------------------------------------

def build_bikini(info, collection):
    top_mask = info.mask(["torso"], zmin=1.085, zmax=1.225)
    top = CL.shell(info, "Bikini_Top", top_mask, 0.0030, collection, smooth_repeat=6,
                   gap=0.0022, thickness=0.0015,
                   cuts=[CL.cut_below(1.103), CL.cut_above(1.205)])
    CL.finish_shell(top)

    planes = []
    tests = []
    for s in (1, -1):
        p0 = np.array([0.025 * s, 0.0, 0.770])
        n = np.array([-0.55 * s, 0.0, 1.0])
        n /= np.linalg.norm(n)
        planes.append((p0, n, lambda c, s=s: c[0] * s > 0.0))
        tests.append((s, p0, n))

    def remove(c):
        out = np.zeros(len(c), dtype=bool)
        for s, p0, n in tests:
            out |= (c[:, 0] * s > 0) & ((c - p0) @ n < 0)
        return out

    bottom_mask = info.mask(["lower", "torso"], zmin=0.70, zmax=0.965)
    bottom = CL.shell(info, "Bikini_Bottom", bottom_mask, 0.0030, collection, smooth_repeat=6,
                      gap=0.0022, thickness=0.0015,
                      cuts=[CL.cut_above(0.945), CL.Cut(planes, remove)])
    CL.finish_shell(bottom)
    return {"Bikini_Top": [top], "Bikini_Bottom": [bottom]}


def build_hat(collection):
    """Соломенная шляпа с широкими полями и лентой; сидит чуть сдвинутой на затылок."""
    crown_c = (0.0, 0.020, 1.528)
    rx, ry = 0.100, 1.16  # ry — сплющенность по Y (голова длиннее спереди назад)
    crown_profile = [(rx, 0.0), (rx * 0.99, 0.030), (rx * 0.95, 0.060),
                     (rx * 0.82, 0.088), (rx * 0.55, 0.104), (0.001, 0.109)]
    crown = lathe("Hat", crown_profile, collection, center=crown_c, scale_y=ry)
    brim_profile = [(rx, 0.0), (0.150, -0.010), (0.200, -0.026), (0.228, -0.040)]
    brim = lathe("Hat_Brim", brim_profile, collection, center=crown_c, scale_y=1.08)
    band = lathe("Hat_Band", [(rx * 1.008, 0.002), (rx * 1.004, 0.026)], collection,
                 center=crown_c, scale_y=ry)
    for o in (crown, brim, band):
        U.solidify(o, 0.0025, offset=0.0)
        # наклон назад на 8° вокруг оси X, через центр тульи
        o.data.transform(Matrix.Translation(Vector(crown_c))
                         @ Matrix.Rotation(math.radians(-8), 4, "X")
                         @ Matrix.Translation(-Vector(crown_c)))
    return {"Hat": [crown, brim], "Hat_Band": [band]}


def build_sandals(info, collection):
    ball_y = P.joints(1)["ball"][1]
    last = CL.LastInfo.get(info, collection)
    sole_mask = last.mask(["feet"], zmax=0.040)
    sole = CL.shell(last, "Sandals", sole_mask, 0.0045, collection, smooth_repeat=3, gap=0.003,
                    thickness=0.0, cuts=[CL.cut_above(0.016)])
    CL.flatten_sole(sole, below=0.010)
    U.solidify(sole, 0.004, offset=-1.0)
    U.shade_smooth(sole)
    centers = info.centers
    strap_mask = np.isin(info.regions, ["feet"]) & (np.abs(centers[:, 1] - (ball_y + 0.012)) < 0.011) \
        & (centers[:, 2] > 0.010)
    strap = CL.shell(info, "Sandals_Strap", strap_mask, 0.0028, collection, smooth_repeat=2,
                     gap=0.002, thickness=0.0015)
    CL.finish_shell(strap)
    ankle_mask = info.mask(["feet", "lower"], zmin=0.062, zmax=0.082)
    ankle = CL.shell(info, "Sandals_Ankle", ankle_mask, 0.0028, collection, smooth_repeat=2,
                     gap=0.002, thickness=0.0015)
    CL.finish_shell(ankle)
    return {"Sandals": [sole, strap, ankle]}


# ---------------------------------------------------------------------------
# Дома: кардиган, фланелевые брюки, тапочки
# ---------------------------------------------------------------------------

def build_cardigan(info, collection, under=()):
    m = long_sleeve_mask(info) | info.mask(["lower"], zmin=0.84)

    def offset(v):
        z = v[:, 2]
        return neck_taper(v, 0.0110 + np.clip((1.02 - z) / 0.06, 0, 1) * 0.016)

    obj = CL.shell(info, "Cardigan", m, offset, collection, smooth_repeat=12, gap=0.0080,
                   thickness=0.0030,
                   cuts=[CL.cut_neckline(), CL.cut_arms(0.92), CL.cut_below(0.855)])
    clear_over(obj, under, 0.0050)
    parts = [obj]
    parts.append(CL.collar(obj, "Cardigan_Band", collection, width_back=0.014, width_front=0.016,
                           lift=0.002))
    parts += CL.sleeve_rolls(obj, "Cardigan_Cuff", collection, radius=0.0060, rolls=1)
    CL.finish_shell(obj)
    buttons = []
    for k, (p, n) in enumerate(CL.front_points(obj, np.arange(L["v_bottom"] - 0.018, 0.88, -0.07))):
        buttons.append(CL.button(p + n * 0.0012, n, collection, "Cardigan_Button_%d" % k, radius=0.0060))
    return {"Cardigan": parts, "Cardigan_Buttons": buttons}


def build_home_trousers(info, collection):
    m = info.mask(["lower", "feet"], zmin=L["trouser_hem"] - 0.03)

    def offset(v):
        z = v[:, 2]
        waist = np.clip((z - 0.88) / 0.06, 0, 1) * 0.008
        return 0.0140 + waist + np.clip((0.60 - z) / 0.50, 0, 1) * 0.018

    obj = CL.shell(info, "HomeTrousers", m, offset, collection, smooth_repeat=10, gap=0.0120,
                   thickness=0.0020, cuts=[CL.cut_below(L["trouser_hem"] + 0.010)])
    parts = [obj]
    parts += _hem_cuffs(obj, collection)
    CL.finish_shell(obj)
    return {"HomeTrousers": parts}


def _hem_cuffs(obj, collection, radius=0.0055):
    """Мягкие манжеты-резинки по низу брючин."""
    out = []
    v = U.vertices_np(obj)
    for lp in CL.boundary_loops(obj):
        if v[lp][:, 2].mean() > 0.3:
            continue
        pts, nrm = CL.loop_points(obj, lp)
        pts, nrm = CL._resample_closed(pts, nrm, 40)
        ring_n = 8
        verts, uvs = [], []
        up = np.array([0.0, 0.0, 1.0])
        for i, (p, n) in enumerate(zip(pts, nrm)):
            c = p + n * radius * 0.6 + up * radius * 0.6
            for j in range(ring_n):
                a = 2 * math.pi * j / ring_n
                verts.append(c + n * math.cos(a) * radius + up * math.sin(a) * radius)
                uvs.append((i / len(pts), j / ring_n))
        faces = []
        for i in range(len(pts)):
            for j in range(ring_n):
                a = i * ring_n + j
                b = i * ring_n + (j + 1) % ring_n
                c2 = ((i + 1) % len(pts)) * ring_n + (j + 1) % ring_n
                d = ((i + 1) % len(pts)) * ring_n + j
                faces.append((a, d, c2, b))
        out.append(CL.mesh_object("HomeTrousers_Cuff_%d" % len(out), verts, faces, collection, uvs))
    return out


def build_slippers(info, collection):
    last = CL.LastInfo.get(info, collection)
    m = last.mask(["feet"], zmax=0.075)
    obj = CL.shell(last, "Slippers", m, 0.0060, collection, smooth_repeat=4, gap=0.0045,
                   thickness=0.0,
                   cuts=[CL.cut_above(0.060),
                         CL.Cut([((0, 0.005, 0), (0, 1, 0), None)],
                                lambda c: (c[:, 1] > 0.005) & (c[:, 2] > 0.014))])
    CL.flatten_sole(obj, below=0.010)
    U.solidify(obj, 0.0035, offset=-1.0)
    U.shade_smooth(obj)
    CL.flatten_sole(obj, below=0.004)
    return {"Slippers": [obj]}


# ---------------------------------------------------------------------------
# Белый рабочий халат
# ---------------------------------------------------------------------------

def build_labcoat(info, collection, under=()):
    m = long_sleeve_mask(info) | info.mask(["lower"], zmin=0.92)

    def offset(v):
        arms = np.clip((np.abs(v[:, 0]) - 0.17) / 0.06, 0, 1) * 0.010
        off = neck_taper(v, 0.0175 + arms, keep=0.55)
        # рукав сужается от локтя к манжете: у запястья запас ~9 мм, а не 27 —
        # иначе в широкий раструб видно внутренность рукава
        for side in (1, -1):
            J = P.joints(side)
            sel = v[:, 0] * side > 0.22
            if not np.any(sel):
                continue
            _, t = U.point_segment_distance(v[sel], J["elbow"], J["wrist"])
            k = np.clip((t - 0.15) / 0.75, 0, 1)
            off[sel] = off[sel] * (1 - k) + 0.009 * k
        return off

    top = CL.shell(info, "LabCoat", m, offset, collection, smooth_repeat=12, gap=0.0080,
                   thickness=0.0020,
                   cuts=[CL.cut_neckline(), CL.cut_arms(0.92), CL.cut_below(0.935)])
    clear_over(top, under, 0.0090)
    parts = [top]
    parts.append(CL.collar(top, "LabCoat_Collar", collection, width_back=0.026, width_front=0.056))
    CL.finish_shell(top)

    def skirt_offset(z, a):
        flare = np.clip((0.90 - z) / 0.40, 0, 1) * 0.022
        # верх полы — с запасом над поясом брюк, его закрывает пояс халата
        waist = np.clip((z - 0.90) / 0.06, 0, 1) * 0.010
        return 0.0240 + flare + waist

    lower = hull_loft(info, "LabCoat_Lower", 0.995, 0.470, skirt_offset, collection, gap=0.022)
    clear_over(lower, under, 0.0100)
    CL.finish_shell(lower)
    weights_from_body(lower, info, smooth_repeat=12)
    belt = CL.waist_band(lower, 0.980, collection, "LabCoat_Belt", height=0.040, lift=0.0020)
    weights_from_body(belt, info, smooth_repeat=4)

    for s in (1, -1):
        p = CL.surface_patch(lower, (0.105 * s, -0.4, 0.780), (1, 0, 0), (0, 0, 1),
                             0.120, 0.135, collection, "LabCoat_Pocket_%d" % (s > 0), lift=0.0025)
        weights_from_body(p, info, smooth_repeat=4)
        parts.append(p)
    chest = CL.surface_patch(top, (0.075, -0.3, 1.135), (1, 0, 0), (0, 0, 1),
                             0.080, 0.090, collection, "LabCoat_ChestPocket", lift=0.0025)
    parts.append(chest)
    stitches = [CL.stitch_overlay(p_, collection) for p_ in parts[-3:]]
    buttons = []
    hits = CL.front_points(top, np.arange(L["v_bottom"] - 0.015, 0.95, -0.085))
    hits += CL.front_points(lower, np.arange(0.92, 0.52, -0.095))
    for k, (p, n) in enumerate(hits):
        buttons.append(CL.button(p + n * 0.0012, n, collection, "LabCoat_Button_%d" % k, radius=0.0065))
    return {"LabCoat": parts, "LabCoat_Lower": [lower, belt], "LabCoat_Buttons": buttons,
            "LabCoat_Stitch": stitches}
