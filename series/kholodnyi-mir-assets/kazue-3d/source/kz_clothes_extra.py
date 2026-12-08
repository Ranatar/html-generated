"""
Третья очередь гардероба — по сценам библии «Холодного мира»:

  Дождевик с капюшоном — тропические ливни на Мадагаскаре (Циури под дождём
      тащит ящик архива): прорезиненный плащ ниже колена с поясом, пуговицами
      и клапанами карманов; капюшон — отдельной вещью.
  Рабочая куртка — послевоенная одежда инженеров площадки (в библии у Рёмера,
      Кулагина, Сикейры и Циури — рабочие куртки): выцветший синий твил,
      до бедра, с манжетами, нагрудными карманами и планкой.
  Кимоно для аудиенции при дворе (Кадзуэ просит императора Сумихито о
      частном разговоре): тёмное индиго, узор сакуры и волн у подола и на
      рукавах-тамото, белый воротник нижнего кимоно, золотой оби с
      о-тайко, обиагэ, обидзимэ; таби и дзори.
"""

import math

import numpy as np
import bpy
import bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree

import kz_params as P
import kz_blender_util as U
import kz_clothes as CL
import kz_clothes_more as CM

L = P.LEVELS


def _sleeve_taper(v, off, cuff, start=0.15, span=0.75, x_from=0.22):
    """Рукав сужается от локтя к манжете до запаса cuff (как у халата)."""
    for side in (1, -1):
        J = P.joints(side)
        sel = v[:, 0] * side > x_from
        if not np.any(sel):
            continue
        _, t = U.point_segment_distance(v[sel], J["elbow"], J["wrist"])
        k = np.clip((t - start) / span, 0, 1)
        off[sel] = off[sel] * (1 - k) + cuff * k
    return off


# ---------------------------------------------------------------------------
# Дождевик и капюшон
# ---------------------------------------------------------------------------

def build_raincoat(info, collection, under=()):
    m = CM.long_sleeve_mask(info, t_end=0.95) | info.mask(["lower"], zmin=0.92)

    def offset(v):
        arms = np.clip((np.abs(v[:, 0]) - 0.17) / 0.06, 0, 1) * 0.010
        off = CM.neck_taper(v, 0.0200 + arms, keep=0.55)
        return _sleeve_taper(v, off, 0.012)

    top = CL.shell(info, "Raincoat", m, offset, collection, smooth_repeat=12, gap=0.0090,
                   thickness=0.0022,
                   cuts=[CL.cut_neckline(), CL.cut_arms(0.95), CL.cut_below(0.935)])
    CM.clear_over(top, under, 0.0100)
    parts = [top]
    parts.append(CL.collar(top, "Raincoat_Collar", collection, width_back=0.034, width_front=0.062,
                           lift=0.0030))
    parts += CL.sleeve_rolls(top, "Raincoat_Cuff", collection, radius=0.0070, rolls=1)
    CL.finish_shell(top)

    def skirt_offset(z, a):
        flare = np.clip((0.90 - z) / 0.55, 0, 1) * 0.040
        waist = np.clip((z - 0.90) / 0.06, 0, 1) * 0.010
        return 0.0270 + flare + waist

    lower = CM.hull_loft(info, "Raincoat_Lower", 0.995, 0.330, skirt_offset, collection, gap=0.024,
                         thickness=0.0022)
    CM.clear_over(lower, under, 0.0110)
    CL.finish_shell(lower)
    CM.weights_from_body(lower, info, smooth_repeat=14)
    belt = CL.waist_band(lower, 0.982, collection, "Raincoat_Belt", height=0.042, lift=0.0025)
    CM.weights_from_body(belt, info, smooth_repeat=4)
    flaps = []
    for s in (1, -1):
        f = CL.surface_patch(lower, (0.110 * s, -0.4, 0.835), (1, 0, 0), (0, 0, 1),
                             0.140, 0.050, collection, "Raincoat_Flap_%d" % (s > 0), nv=8, lift=0.0030)
        CM.weights_from_body(f, info, smooth_repeat=4)
        flaps.append(f)
    buttons = []
    hits = CL.front_points(top, np.arange(L["v_bottom"] - 0.010, 0.95, -0.080), x=0.030)
    hits += CL.front_points(lower, np.arange(0.92, 0.42, -0.10), x=0.030)
    for k, (p, n) in enumerate(hits):
        buttons.append(CL.button(p + n * 0.0014, n, collection, "Raincoat_Button_%d" % k, radius=0.0085,
                                 depth=0.0030))
    return {"Raincoat": parts + [lower, belt] + flaps, "Raincoat_Buttons": buttons}


def _bvh(obj):
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bm.transform(obj.matrix_world)
    tree = BVHTree.FromBMesh(bm)
    bm.free()
    return tree


def _clear_radially(obj, tree, center, gap):
    """
    Зазор от волос по лучам из центра головы: вершина не ближе gap к самому
    дальнему пересечению луча с волосами (нормали волос для этого не нужны —
    у причёски они могут смотреть внутрь).
    """
    verts = U.vertices_np(obj)
    for i, co in enumerate(verts):
        d = Vector(co) - center
        length = d.length
        if length < 1e-6:
            continue
        d.normalize()
        far = 0.0
        origin = center.copy()
        travelled = 0.0
        for _ in range(8):
            hit, _, _, t = tree.ray_cast(origin, d, 0.4)
            if hit is None:
                break
            travelled += t
            far = travelled
            origin = hit + d * 1e-4
            travelled += 1e-4
        if far + gap > length:
            verts[i] = np.array(center + d * (far + gap))
    U.set_vertices_np(obj, verts)


def build_hood(info, collection, hair):
    """
    Капюшон: оболочка-эллипсоид вокруг головы с волосами (marching cubes),
    вырез для лица спереди, низ — до шеи; отодвинут от волос и тела.
    """
    from skimage import measure
    hv = U.vertices_np(hair)
    lo, hi = hv.min(axis=0), hv.max(axis=0)
    c = np.array([0.0, (lo[1] + hi[1]) / 2 + 0.004, 1.462])
    r = np.array([max(abs(lo[0]), abs(hi[0])) + 0.020, (hi[1] - lo[1]) / 2 + 0.024,
                  hi[2] - c[2] + 0.020])
    voxel = 0.003
    g0 = c - r - 0.03
    g0[2] = 1.26
    g1 = c + r + 0.03
    n = np.ceil((g1 - g0) / voxel).astype(int) + 1
    axes = [np.linspace(g0[k], g0[k] + voxel * (n[k] - 1), n[k]) for k in range(3)]
    X, Y, Z = np.meshgrid(*axes, indexing="ij")
    # эллипсоид; ниже центра — расширяется к плечам (капюшон ложится на воротник)
    sz = np.where(Z < c[2], 1.0 + np.clip((c[2] - Z) / 0.18, 0, 1) * 0.25, 1.0)
    q = np.sqrt(((X - c[0]) / (r[0] * sz)) ** 2 + ((Y - c[1]) / (r[1] * sz)) ** 2 + ((Z - c[2]) / r[2]) ** 2)
    field = (q - 1.0) * r.min()
    field[:, :, 0] = 1.0
    verts, faces, _, _ = measure.marching_cubes(field.astype(np.float32), 0.0, spacing=(voxel,) * 3)
    verts = verts + g0
    obj = U.mesh_from_arrays("Raincoat_Hood", verts.astype(np.float64), faces[:, ::-1], collection)
    U.decimate(obj, 5000)
    # вырез для лица: эллипс спереди
    centers = U.face_centers_np(obj)
    x, y, z = centers[:, 0], centers[:, 1], centers[:, 2]
    face_hole = (y < c[1] - 0.010) & ((x / 0.078) ** 2 + ((z - 1.452) / 0.112) ** 2 < 1.0)
    low = z < L["neck_base"] - 0.004
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bm.faces.ensure_lookup_table()
    bmesh.ops.delete(bm, geom=[f for f, d in zip(bm.faces, face_hole | low) if d], context="FACES")
    bm.to_mesh(obj.data)
    bm.free()
    CL.smooth_boundaries(obj, iterations=20)
    U.smooth(obj, factor=0.4, repeat=4)
    _clear_radially(obj, _bvh(hair), Vector(tuple(c)), 0.007)
    CL.ensure_clearance(obj, info, 0.008)
    U.smart_uv(obj)
    U.solidify(obj, 0.0022, offset=-1.0)
    U.shade_smooth(obj)
    return {"Raincoat_Hood": [obj]}


# ---------------------------------------------------------------------------
# Рабочая куртка
# ---------------------------------------------------------------------------

def build_work_jacket(info, collection, under=()):
    m = CM.long_sleeve_mask(info, t_end=0.90) | info.mask(["lower"], zmin=0.92)

    def offset(v):
        arms = np.clip((np.abs(v[:, 0]) - 0.17) / 0.06, 0, 1) * 0.008
        off = CM.neck_taper(v, 0.0150 + arms, keep=0.55)
        # у локтя под курткой закатанный рукав рубашки — сужение только ниже
        return _sleeve_taper(v, off, 0.011, start=0.42, span=0.45)

    top = CL.shell(info, "WorkJacket", m, offset, collection, smooth_repeat=10, gap=0.0075,
                   thickness=0.0020,
                   cuts=[CL.cut_neckline(), CL.cut_arms(0.90), CL.cut_below(0.935)])
    # два прохода: закатанные рукава рубашки (валики) иначе прорезают рукав
    CM.clear_over(top, under, 0.0070)
    CM.cover_under_points(top, under, 0.0040)
    parts = [top]
    parts.append(CL.collar(top, "WorkJacket_Collar", collection, width_back=0.030, width_front=0.048))
    parts += CL.sleeve_rolls(top, "WorkJacket_Cuff", collection, radius=0.0060, rolls=1)
    CL.finish_shell(top)

    def hem_offset(z, a):
        # верх полы уходит под край верха куртки (тот кончается на 0.935)
        return 0.0200 - np.clip((z - 0.885) / 0.050, 0, 1) * 0.0105

    lower = CM.hull_loft(info, "WorkJacket_Lower", 0.955, 0.815, hem_offset, collection, rows=16,
                         gap=0.016, thickness=0.0020)
    CM.clear_over(lower, under, 0.0080)
    CL.finish_shell(lower)
    CM.weights_from_body(lower, info, smooth_repeat=8)
    hem = CL.waist_band(lower, 0.830, collection, "WorkJacket_Hem", height=0.030, lift=0.0015)
    CM.weights_from_body(hem, info, smooth_repeat=4)
    # поясной шов: планка закрывает стык верха и полы
    seam = CL.waist_band(top, 0.938, collection, "WorkJacket_Seam", height=0.026, lift=0.0018)
    CM.weights_from_body(seam, info, smooth_repeat=4)
    parts += [lower, hem, seam]
    pockets = []
    for s in (1, -1):
        p = CL.surface_patch(top, (0.075 * s, -0.3, 1.130), (1, 0, 0), (0, 0, 1),
                             0.085, 0.095, collection, "WorkJacket_Pocket_%d" % (s > 0), lift=0.0022)
        f = CL.surface_patch(top, (0.075 * s, -0.3, 1.186), (1, 0, 0), (0, 0, 1),
                             0.090, 0.030, collection, "WorkJacket_Flap_%d" % (s > 0), nv=8, lift=0.0036)
        pockets += [p, f]
    parts += pockets
    stitches = [CL.stitch_overlay(p_, collection) for p_ in pockets]
    placket = CL.placket(top, L["v_bottom"] + 0.004, 0.95, collection, "WorkJacket_Placket")
    parts.append(placket)
    buttons = []
    hits = CL.front_points(top, np.arange(L["v_bottom"] - 0.012, 0.95, -0.075))
    hits += CL.front_points(lower, [0.88])
    for k, (p, n) in enumerate(hits):
        buttons.append(CL.button(p + n * 0.0012, n, collection, "WorkJacket_Button_%d" % k, radius=0.0062))
    return {"WorkJacket": parts, "WorkJacket_Buttons": buttons, "WorkJacket_Stitch": stitches}


# ---------------------------------------------------------------------------
# Кимоно
# ---------------------------------------------------------------------------

def cut_kimono_neck(v_bottom=1.170, half_top=0.050, back_rise=0.020):
    """
    Вырез кимоно: сзади воротник отстаёт от шеи и сидит ниже (эмон),
    спереди — глубокий V запахом.
    """
    top = L["neck_base"] + 0.010
    k = half_top / (top - v_bottom)
    planes = [((0, 0, top), (0, 0, 1), None)]
    for s in (1, -1):
        no = np.array([s * 1.0, 0.0, -k])
        planes.append(((0, 0, v_bottom), no / np.linalg.norm(no),
                       lambda c: c[1] < 0.0 and c[2] > v_bottom - 0.01))
    # эмон: сзади вырез опущен
    planes.append(((0, 0.03, top - back_rise), (0, 0.45, 0.89), lambda c: c[1] > 0.02))

    def remove(c):
        x, y, z = c[:, 0], c[:, 1], c[:, 2]
        v = (y < 0.0) & (z > v_bottom) & (np.abs(x) < k * (z - v_bottom))
        back = (y > 0.02) & (z > top - back_rise - (y - 0.03) * 0.5)
        return (z > top) | v | back

    return CL.Cut(planes, remove)


def _rounded_rect(hw, top, bottom, radius, n_side=6):
    """Контур скруглённого прямоугольника в плоскости (w, d): d вниз от оси."""
    r = min(radius, hw * 0.95, (bottom - top) / 2 * 0.95)
    pts = []
    corners = [(hw - r, bottom - r, 0.0), (-hw + r, bottom - r, 0.5 * math.pi),
               (-hw + r, top + r, math.pi), (hw - r, top + r, 1.5 * math.pi)]
    for cx, cy, a0 in corners:
        for i in range(n_side + 1):
            a = a0 + 0.5 * math.pi * i / n_side
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def tamoto_sleeve(side, collection, name):
    """
    Рукав-тамото: плоский мешок, свисающий с руки (в A-позе — по её линии),
    от плеча до запястья; у запястья мешок сходится к проймe вокруг руки.
    Развёртка: u — вдоль руки, v — от нижнего края мешка (0) вверх (узор у нижнего края).
    Веса: плечо → предплечье по длине рукава (рукав следует за рукой).
    """
    J = P.joints(side)
    sh, el, wr = (np.asarray(J[k], float) for k in ("shoulder", "elbow", "wrist"))
    l1, l2 = np.linalg.norm(el - sh), np.linalg.norm(wr - el)
    total = l1 + l2
    stations = 30
    loop_n = 4 * 7

    def at(t):
        s = t * total
        if s <= l1:
            p = sh + (el - sh) * (s / l1)
            a = (el - sh) / l1
        else:
            p = el + (wr - el) * ((s - l1) / l2)
            a = (wr - el) / l2
        return p, a

    def smooth(e0, e1, x):
        k = np.clip((x - e0) / (e1 - e0), 0, 1)
        return k * k * (3 - 2 * k)

    verts, uvs, weights = [], [], []
    for i in range(stations):
        t = 0.10 + (0.935 - 0.10) * i / (stations - 1)
        p, a = at(t)
        down = np.array([0.0, 0.0, -1.0])
        d = down - a * np.dot(down, a)
        d /= np.linalg.norm(d)
        w = np.cross(a, d)
        # глубина мешка ниже оси руки: нарастает от плеча, у запястья сходится
        depth = 0.060 + 0.250 * smooth(0.16, 0.42, t) * (1 - smooth(0.80, 0.93, t))
        hw = 0.056 - 0.012 * smooth(0.6, 0.93, t)
        top = -0.056 + 0.010 * smooth(0.6, 0.93, t)
        contour = _rounded_rect(hw, top, depth, 0.045)
        # контур — равномерно по длине
        cpts = np.array(contour)
        seg = np.linalg.norm(np.diff(np.vstack([cpts, cpts[:1]]), axis=0), axis=1)
        cum = np.concatenate([[0], np.cumsum(seg)])
        samples = np.linspace(0, cum[-1], loop_n, endpoint=False)
        for sv in samples:
            j = np.searchsorted(cum, sv, side="right") - 1
            f = (sv - cum[j]) / max(seg[j], 1e-9)
            q = cpts[j] + (cpts[(j + 1) % len(cpts)] - cpts[j]) * f
            verts.append(p + w * q[0] + d * q[1])
            uvs.append((t, 1.0 - np.clip((q[1] - top) / (0.31 - top), 0, 1)))  # низ мешка — низ картинки
            weights.append(smooth(0.42, 0.62, t))
    faces = []
    for i in range(stations - 1):
        for j in range(loop_n):
            a_ = i * loop_n + j
            b_ = i * loop_n + (j + 1) % loop_n
            faces.append((a_, b_, b_ + loop_n, a_ + loop_n) if side > 0 else (a_, a_ + loop_n, b_ + loop_n, b_))
    obj = CL.mesh_object(name, verts, faces, collection, uvs)
    sfx = ".L" if side > 0 else ".R"
    g_up = obj.vertex_groups.new(name="upper_arm" + sfx)
    g_fo = obj.vertex_groups.new(name="forearm" + sfx)
    for vi, wf in enumerate(weights):
        if wf < 0.999:
            g_up.add([vi], 1.0 - wf, "REPLACE")
        if wf > 0.001:
            g_fo.add([vi], wf, "REPLACE")
    obj["kz_weights_ready"] = True
    # нормали наружу
    p0 = obj.data.polygons[len(obj.data.polygons) // 2]
    pc, _ = at(0.5)
    if p0.normal.dot(Vector(np.asarray(p0.center) - pc)) < 0:
        obj.data.flip_normals()
    U.solidify(obj, 0.0018, offset=-1.0)
    return obj


def build_kimono(info, collection):
    """Кимоно: верх (оболочка), полы до щиколоток, рукава-тамото, воротники."""
    m = CM.long_sleeve_mask(info, t_end=0.88) | info.mask(["lower"], zmin=0.92)

    def offset(v):
        off = CM.neck_taper(v, 0.0110 + np.clip((np.abs(v[:, 0]) - 0.17) / 0.06, 0, 1) * 0.004, keep=0.6)
        return _sleeve_taper(v, off, 0.010)

    top = CL.shell(info, "Kimono", m, offset, collection, smooth_repeat=10, gap=0.0075,
                   thickness=0.0018, cuts=[cut_kimono_neck(), CL.cut_arms(0.88), CL.cut_below(0.935)])
    collar = CL.collar(top, "Kimono_Collar", collection, width_back=0.024, width_front=0.030, lift=0.0028)
    CL.finish_shell(top)

    # нижнее кимоно (дзюбан): виден только белый воротник внутри выреза кимоно
    jm = info.mask(["torso", "neckline"], zmin=1.10) | info.mask(["head"], zmax=L["neck_base"] + 0.03)
    juban = CL.shell(info, "Kimono_Juban", jm, 0.0055, collection, smooth_repeat=8, gap=0.0040, thickness=0.0012,
                     cuts=[cut_kimono_neck(v_bottom=1.205, half_top=0.040, back_rise=0.012),
                           CL.cut_below(1.12),
                           # только полоса у выреза: на плечах дзюбан проступал бы сквозь кимоно
                           CL.Cut([((0.095, 0, 0), (1, 0, 0), None), ((-0.095, 0, 0), (-1, 0, 0), None)],
                                  lambda c: np.abs(c[:, 0]) > 0.095)])
    juban_collar = CL.collar(juban, "Kimono_JubanCollar", collection, width_back=0.012,
                             width_front=0.018, lift=0.0016)
    CL.finish_shell(juban)

    def robe_offset(z, a):
        # кимоно запахнуто плотно и прямо: лёгкий запас, к подолу почти без расширения
        return 0.0100 + np.clip((0.40 - z) / 0.35, 0, 1) * 0.006 + np.clip((z - 0.93) / 0.06, 0, 1) * 0.004

    robe = CM.hull_loft(info, "Kimono_Robe", 0.995, 0.045, robe_offset, collection, rows=56,
                        gap=0.008, thickness=0.0018, uv_unit=True)
    CL.finish_shell(robe)
    CM.weights_from_body(robe, info, smooth_repeat=16)
    # запах: кромка левой полы (правой на картинке), идущая от выреза к подолу
    edge = _overlap_edge(robe, collection)
    sleeves = [tamoto_sleeve(s, collection, "Kimono_Tamoto_%d" % (s > 0)) for s in (1, -1)]
    return {"Kimono": [top, collar], "Kimono_Robe": [robe, edge], "Kimono_Juban": [juban, juban_collar],
            "Kimono_Tamoto": sleeves}


def _overlap_edge(robe, collection, x0=0.030, width=0.012):
    """
    Кромка запаха спереди: узкая полоса по поверхности полы — от пояса
    наискосок к подолу (левая пола поверх правой).
    """
    tree = _bvh(robe)
    rows = []
    for i in range(30):
        z = 0.98 - (0.98 - 0.05) * i / 29
        x = -x0 - (z < 0.6) * 0.0 - 0.025 * (0.98 - z)
        row = []
        for dx in (0.0, width):
            origin = Vector((x + dx, -0.40, z))
            hit, n, _, _ = tree.ray_cast(origin, Vector((0, 1, 0)), 0.5)
            if hit is None:
                hit, n = Vector((x + dx, -0.15, z)), Vector((0, -1, 0))
            row.append(hit + n * 0.0012)
        rows.append(row)
    verts = [r[0] for r in rows] + [r[1] for r in rows]
    faces = CL.grid_faces(2, len(rows))
    uvs = [(i / (len(rows) - 1), k) for k in (0, 1) for i in range(len(rows))]
    obj = CL.mesh_object("Kimono_Edge", verts, faces, collection, uvs)
    U.solidify(obj, 0.0012, offset=1.0)
    return obj


def build_obi(info, kimono_top, robe, collection):
    """Оби на высоте под грудью, о-тайко сзади, обиагэ над поясом, обидзимэ по середине."""
    # оби лежит выше линии талии — по верху кимоно (полы начинаются ниже)
    band = CL.waist_band(kimono_top, 1.045, collection, "Obi", height=0.150, lift=0.0060)
    obiage = CL.waist_band(kimono_top, 1.126, collection, "Obi_Obiage", height=0.014, lift=0.0050)
    cord = CL.waist_band(band, 1.045, collection, "Obi_Obijime", height=0.010, lift=0.0030)
    # о-тайко: «барабан» сзади — скруглённый короб на спине, ниже пояса
    v = U.vertices_np(band)
    back_y = float(v[:, 1].max())
    import kz_props as PR
    mb = PR.MeshBuilder()
    mb.add(*PR.box((0.0, back_y + 0.035, 0.990), ((1, 0, 0), (0, 1, 0), (0, 0, 1)),
                   (0.140, 0.032, 0.115), bevel=0.022, segments=4), "Obi")
    mb.add(*PR.box((0.0, back_y + 0.010, 1.075), ((1, 0, 0), (0, 1, 0), (0, 0, 1)),
                   (0.130, 0.018, 0.035), bevel=0.012, segments=3), "Obi")
    taiko = []
    for k, (verts, faces, _) in enumerate(mb.parts):
        taiko.append(CL.mesh_object("Obi_Taiko_%d" % k, verts, faces, collection))
        recalc_normals(taiko[-1])
        U.smart_uv(taiko[-1])
    # узелок обидзимэ спереди
    knot = CL.mesh_object("Obi_Knot", *PR.ellipsoid((0.0, -0.001, 1.045), ((1, 0, 0), (0, 1, 0), (0, 0, 1)),
                                                     (0.012, 0.006, 0.009))[:2], collection)
    hit = _bvh(cord).ray_cast(Vector((0, -0.4, 1.045)), Vector((0, 1, 0)), 0.5)[0]
    if hit is not None:
        knot.location = Vector((0, hit.y - 0.004, 0))
        U.select_only(knot)
        bpy.ops.object.transform_apply(location=True, rotation=False, scale=False)
    for o in [band, obiage, cord, knot] + taiko:
        CM.weights_from_body(o, info, smooth_repeat=6)
    return {"Obi": [band] + taiko, "Obi_Obiage": [obiage], "Obi_Obijime": [cord, knot]}


def build_tabi_zori(info, collection):
    """Таби (белые носки по колодке) и дзори: плоская подошва и ремешок-ханао."""
    import kz_sdf
    last = CL.LastInfo.get(info, collection)
    m = last.mask(["feet", "lower"], zmax=0.150)
    tabi = CL.shell(last, "Tabi", m, 0.0022, collection, smooth_repeat=4, gap=0.0015,
                    thickness=0.0012, cuts=[CL.cut_above(0.125)])
    CL.flatten_sole(tabi, below=0.010)
    CL.finish_shell(tabi)
    CL.flatten_sole(tabi, floor=0.012, below=0.0025)
    parts = {"Tabi": [tabi], "Zori": [], "Zori_Strap": []}
    for side in (1, -1):
        J = P.joints(side)
        ax = J["ankle"][0]
        s = side
        # подошва — контур колодки на уровне пола, расширенный на 6 мм
        sl = kz_sdf.shoe_last(side)
        ys = np.linspace(0.072, -0.150, 40)
        pts_r, pts_l = [], []
        for y in ys:
            xs = np.linspace(ax - 0.08, ax + 0.08, 161)
            q = np.stack([xs, np.full_like(xs, y), np.full_like(xs, 0.006)], -1).astype(np.float32)
            inside = xs[sl.distance(q) < 0.006]
            if len(inside) == 0:
                continue
            pts_r.append((inside.max(), y))
            pts_l.append((inside.min(), y))
        outline = pts_r + pts_l[::-1]
        import kz_props as PR
        verts, faces = PR.plate([(x, y, 0.006) for x, y in outline], (0, 0, 1), 0.012)
        sole = CL.mesh_object("Zori_%d" % (s > 0), verts, faces, collection)
        recalc_normals(sole)
        U.smart_uv(sole)
        parts["Zori"].append(sole)
        # ханао: от точки между большим и вторым пальцем — двумя ремешками к бокам
        front = Vector((ax + 0.002 * s - 0.016 * s, -0.098, 0.013))
        peak_i = Vector((ax - 0.022 * s, -0.080, 0.034))
        peak_o = Vector((ax + 0.026 * s, -0.080, 0.032))
        end_i = Vector((ax - 0.036 * s, -0.050, 0.013))
        end_o = Vector((ax + 0.042 * s, -0.052, 0.013))
        for name, path in (("i", [front, front + Vector((0, 0.004, 0.012)), peak_i, end_i]),
                           ("o", [front, front + Vector((0, 0.004, 0.012)), peak_o, end_o])):
            # отодвинуть точки ремешка от колодки (поверх таби)
            path = [_push_out(sl, p_, 0.0048) for p_ in path]
            smooth_path = _catmull(path, 14)
            verts, faces = PR.tube(smooth_path, 0.0035, n=8)
            strap = CL.mesh_object("Zori_Strap_%d%s" % (s > 0, name), verts, faces, collection)
            U.smart_uv(strap)
            parts["Zori_Strap"].append(strap)
    CL.LastInfo.discard()
    return parts


def recalc_normals(obj):
    """Нормали замкнутой сетки — наружу."""
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(obj.data)
    bm.free()


def _push_out(sdf, p, gap):
    q = np.array([tuple(p)], np.float32)
    for _ in range(6):
        d = float(sdf.distance(q)[0])
        if d >= gap:
            break
        h = 0.0005
        g = np.array([(sdf.distance(q + np.eye(3, dtype=np.float32)[k] * h)[0]
                       - sdf.distance(q - np.eye(3, dtype=np.float32)[k] * h)[0]) / (2 * h) for k in range(3)])
        g /= max(np.linalg.norm(g), 1e-9)
        q = q + g[None, :] * (gap - d)
    return Vector(q[0])


def _catmull(points, per_segment):
    pts = [Vector(p) for p in points]
    pts = [pts[0]] + pts + [pts[-1]]
    out = []
    for i in range(1, len(pts) - 2):
        p0, p1, p2, p3 = pts[i - 1], pts[i], pts[i + 1], pts[i + 2]
        for k in range(per_segment):
            t = k / per_segment
            t2, t3 = t * t, t * t * t
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2
                              + (-p0 + 3 * p1 - 3 * p2 + p3) * t3))
    out.append(pts[-2])
    return out
