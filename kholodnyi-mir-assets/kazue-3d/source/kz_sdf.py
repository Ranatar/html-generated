"""
Тело Кадзуэ как поле расстояний (SDF).

Тело собирается из скруглённых конусов и эллипсоидов, которые
объединяются «мягким минимумом» — так суставы и переходы получаются
плавными, без вздутий, свойственных метаболам. Затем поверхность
извлекается алгоритмом marching cubes и сохраняется в .npz
(вершины и треугольники), откуда её забирает сборка в Blender.

Запуск (обычный Python 3, без Blender):
    python3 kz_sdf.py out/body_raw.npz
"""

import sys
import math
import time

import numpy as np
from skimage import measure

import kz_params as P


# ---------------------------------------------------------------------------
# Сетка
# ---------------------------------------------------------------------------

VOXEL = 0.002  # 2 мм

BOUNDS_MIN = np.array([-0.64, -0.17, -0.004])
BOUNDS_MAX = np.array([0.64, 0.16, 1.600])


class Grid:
    """Регулярная сетка значений SDF, изначально «пустота» (большое расстояние)."""

    def __init__(self, vmin, vmax, voxel):
        self.vmin = np.asarray(vmin, dtype=np.float64)
        self.voxel = voxel
        self.shape = tuple(
            int(math.ceil((vmax[i] - vmin[i]) / voxel)) + 1 for i in range(3)
        )
        self.field = np.full(self.shape, 1.0, dtype=np.float32)

    def region(self, lo, hi):
        """Срез сетки и координаты её точек для ограничивающего ящика [lo, hi]."""
        i0 = np.clip(np.floor((np.asarray(lo) - self.vmin) / self.voxel).astype(int), 0, None)
        i1 = np.minimum(
            np.ceil((np.asarray(hi) - self.vmin) / self.voxel).astype(int) + 1,
            np.array(self.shape),
        )
        if np.any(i1 <= i0):
            return None, None
        sl = tuple(slice(i0[k], i1[k]) for k in range(3))
        axes = [self.vmin[k] + self.voxel * np.arange(i0[k], i1[k]) for k in range(3)]
        px, py, pz = np.meshgrid(*axes, indexing="ij")
        pts = np.stack([px, py, pz], axis=-1).astype(np.float32)
        return sl, pts


# ---------------------------------------------------------------------------
# Примитивы SDF (по формулам И. Кильеса)
# ---------------------------------------------------------------------------

def sd_round_cone(p, a, b, ra, rb):
    """Скруглённый конус: сфера ra в точке a, сфера rb в точке b, гладкая оболочка."""
    a = np.asarray(a, dtype=np.float32)
    b = np.asarray(b, dtype=np.float32)
    ba = b - a
    l2 = float(np.dot(ba, ba))
    rr = ra - rb
    a2 = l2 - rr * rr
    il2 = 1.0 / l2

    pa = p - a
    y = np.einsum("...i,i->...", pa, ba)
    z = y - l2
    xv = pa * l2 - y[..., None] * ba
    x2 = np.einsum("...i,...i->...", xv, xv)
    y2 = y * y * l2
    z2 = z * z * l2

    k = np.sign(rr) * rr * rr * x2
    d = np.empty_like(y)

    m1 = np.sign(z) * a2 * z2 > k
    m2 = (~m1) & (np.sign(y) * a2 * y2 < k)
    m3 = ~(m1 | m2)

    d[m1] = np.sqrt(x2[m1] + z2[m1]) * il2 - rb
    d[m2] = np.sqrt(x2[m2] + y2[m2]) * il2 - ra
    d[m3] = (np.sqrt(x2[m3] * a2 * il2) + y[m3] * rr) * il2 - ra
    return d


def sd_ellipsoid(p, c, r, axes=None):
    """
    Эллипсоид с центром c и полуосями r.
    axes — необязательная тройка ортонормированных осей (локальный базис).
    """
    q = p - np.asarray(c, dtype=np.float32)
    if axes is not None:
        m = np.asarray(axes, dtype=np.float32)  # строки — оси
        q = np.einsum("...j,ij->...i", q, m)
    r = np.asarray(r, dtype=np.float32)
    k0 = np.linalg.norm(q / r, axis=-1)
    k1 = np.linalg.norm(q / (r * r), axis=-1)
    return k0 * (k0 - 1.0) / np.maximum(k1, 1e-9)


def smin(a, b, k):
    """Мягкий минимум (гладкое объединение) с радиусом сглаживания k."""
    if k <= 0:
        return np.minimum(a, b)
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0.0, 1.0)
    return b * (1 - h) + a * h - k * h * (1 - h)


def smax(a, b, k):
    """Мягкий максимум (гладкое пересечение / вычитание)."""
    return -smin(-a, -b, k)


# ---------------------------------------------------------------------------
# Описание тела
# ---------------------------------------------------------------------------

class Shape:
    """Примитив с операцией: 'union' (объединение) или 'cut' (вычитание)."""

    def __init__(self, kind, params, k=0.02, op="union", pad=0.0):
        self.kind = kind
        self.params = params
        self.k = k
        self.op = op
        self.pad = pad

    def bbox(self):
        m = self.k + 0.01 + self.pad
        if self.kind == "loft":
            lo, hi = self.params.bbox()
            return lo - m, hi + m
        if self.kind == "cone":
            a, b, ra, rb = self.params
            lo = np.minimum(a, b) - max(ra, rb) - m
            hi = np.maximum(a, b) + max(ra, rb) + m
        else:
            c, r = self.params[0], self.params[1]
            rmax = max(r)
            lo = np.asarray(c) - rmax - m
            hi = np.asarray(c) + rmax + m
        return lo, hi

    def distance(self, pts):
        if self.kind == "loft":
            return self.params.distance(pts)
        if self.kind == "cone":
            a, b, ra, rb = self.params
            return sd_round_cone(pts, a, b, ra, rb)
        c, r = self.params[0], self.params[1]
        axes = self.params[2] if len(self.params) > 2 else None
        return sd_ellipsoid(pts, c, r, axes)


def cone(a, b, ra, rb, k=0.02):
    return Shape("cone", (np.array(a), np.array(b), ra, rb), k)


def ell(c, r, k=0.02, axes=None, op="union"):
    params = (np.array(c), r) if axes is None else (np.array(c), r, axes)
    return Shape("ell", params, k, op)


def _v(a):
    return np.asarray(a, dtype=np.float64)


def _norm(a):
    a = _v(a)
    return a / np.linalg.norm(a)


class HeadLoft:
    """
    Голова как «лофт»: на каждой высоте z сечение — половинки эллипсов
    (спереди глубина лица f, сзади глубина затылка b, по бокам ширина a).
    Профили заданы по точкам и сглажены монотонным сплайном PCHIP.
    Расстояние приближённое, но вблизи поверхности достаточно точное.
    """

    AXIS_Y = 0.012  # ось головы по Y (лицо — в сторону -Y)

    # z: высота; a: полуширина; f: глубина вперёд от оси; b: глубина назад
    PROFILE = [
        # z       a       f      b      — лицо круглое и короткое снизу, подбородок
        #                                 мягкий и чуть вперёд (кадр 06)
        (1.3720, 0.0120, 0.060, 0.014),
        (1.3780, 0.0235, 0.066, 0.022),
        (1.3880, 0.0385, 0.072, 0.034),
        (1.4000, 0.0525, 0.078, 0.046),
        (1.4150, 0.0625, 0.083, 0.060),
        (1.4320, 0.0695, 0.086, 0.074),
        (1.4500, 0.0732, 0.088, 0.086),
        (1.4700, 0.0750, 0.088, 0.093),
        (1.5000, 0.0755, 0.087, 0.097),
        (1.5250, 0.0725, 0.080, 0.094),
        (1.5500, 0.0635, 0.066, 0.083),
        (1.5650, 0.0525, 0.052, 0.068),
        (1.5750, 0.0375, 0.036, 0.048),
        (1.5800, 0.0150, 0.015, 0.020),
        (1.5815, 0.0010, 0.001, 0.001),
    ]

    def __init__(self):
        from scipy.interpolate import PchipInterpolator
        z = np.array([r[0] for r in self.PROFILE])
        self.z0, self.z1 = z[0], z[-1]
        self.fa = PchipInterpolator(z, [r[1] for r in self.PROFILE])
        self.ff = PchipInterpolator(z, [r[2] for r in self.PROFILE])
        self.fb = PchipInterpolator(z, [r[3] for r in self.PROFILE])

    def bbox(self):
        return (np.array([-0.08, -0.09, self.z0 - 0.005]),
                np.array([0.08, 0.12, self.z1 + 0.005]))

    def distance(self, p):
        x, y, z = p[..., 0], p[..., 1] - self.AXIS_Y, p[..., 2]
        zc = np.clip(z, self.z0, self.z1)
        a = np.maximum(self.fa(zc), 1e-4)
        f = np.maximum(self.ff(zc), 1e-4)
        b = np.maximum(self.fb(zc), 1e-4)
        depth = np.where(y < 0, f, b)
        # спереди сечение чуть «квадратнее» — широкая плоскость лица
        e = np.where(y < 0, 2.35, 2.0)
        r = (np.abs(x / a) ** e + np.abs(y / depth) ** e) ** (1.0 / e)
        scale = np.minimum(a, depth)
        d = (r - 1.0) * scale
        # за пределами по высоте — расстояние до торца
        d = np.maximum(d, np.maximum(self.z0 - z, z - self.z1))
        return d.astype(np.float32)


def head_shapes():
    """
    Голова и шея. Черты лица в объёме — сдержанные, как в рисунке раскадровки:
    тонкая спинка и маленький кончик носа, лёгкий надбровный валик, неглубокие
    глазницы под декаль глаз, мягкий подбородок; круглые щёки задаёт обвод лофта. Линии век, бровей,
    ноздрей и рта рисуются текстурой (kz_textures).
    """
    C = P.CENTER
    eye = C["eye_line"]
    shapes = [
        # шея: мягкий переход под челюсть
        cone((0, 0.018, 1.300), (0, 0.016, 1.420), 0.040, 0.034, k=0.030),
        # голова
        Shape("loft", HeadLoft(), k=0.022),
        # спинка носа — от переносицы к кончику
        cone((0, -0.0740, eye - 0.002), (0, -0.0780, eye - 0.022), 0.0020, 0.0034, k=0.006),
        # кончик носа, чуть вздёрнутый
        ell((0, -0.0770, eye - 0.0245), (0.0050, 0.0032, 0.0032), k=0.006),
        # верхняя губа и нижняя губа — едва заметные объёмы
        # (выступают над обводом лица на 1–2 мм)
        ell((0, -0.0650, C["mouth_line"] + 0.0030), (0.0095, 0.0026, 0.0026), k=0.005),
        ell((0, -0.0640, C["mouth_line"] - 0.0042), (0.0080, 0.0026, 0.0030), k=0.005),
        # мягкий подбородок — чуть впереди обвода
        ell((0, -0.0520, 1.3860), (0.0160, 0.0095, 0.0115), k=0.012),
        # уши
        ell((0.0725, 0.018, 1.455), (0.008, 0.016, 0.025), k=0.008),
        ell((-0.0725, 0.018, 1.455), (0.008, 0.016, 0.025), k=0.008),
    ]
    for s in (1, -1):
        # надбровный валик
        shapes.append(ell((0.030 * s, -0.0725, eye + 0.020), (0.022, 0.0055, 0.0050), k=0.010))
        # неглубокая глазница
        shapes.append(ell((0.032 * s, -0.0870, eye + 0.001), (0.0190, 0.0080, 0.0105),
                          k=0.008, op="cut"))
    return shapes


def torso_shapes():
    return [
        # таз
        ell((0, 0.006, 0.884), (0.136, 0.094, 0.104), k=0.03),
        # ягодицы
        ell((0.056, 0.048, 0.852), (0.066, 0.060, 0.074), k=0.03),
        ell((-0.056, 0.048, 0.852), (0.066, 0.060, 0.074), k=0.03),
        # низ живота
        ell((0, -0.020, 0.930), (0.108, 0.068, 0.080), k=0.03),
        # талия
        ell((0, 0.010, 1.012), (0.110, 0.076, 0.090), k=0.04),
        # грудная клетка
        ell((0, 0.006, 1.146), (0.126, 0.088, 0.128), k=0.04),
        # верх груди и плечевой пояс
        ell((0, 0.012, 1.245), (0.140, 0.074, 0.070), k=0.04),
        # грудь — скромная
        ell((0.057, -0.060, 1.150), (0.052, 0.042, 0.048), k=0.03),
        ell((-0.057, -0.060, 1.150), (0.052, 0.042, 0.048), k=0.03),
        # лопатки
        ell((0.060, 0.070, 1.205), (0.050, 0.025, 0.070), k=0.03),
        ell((-0.060, 0.070, 1.205), (0.050, 0.025, 0.070), k=0.03),
    ]


def arm_shapes(side):
    J = P.joints(side)
    sh, el, wr = _v(J["shoulder"]), _v(J["elbow"]), _v(J["wrist"])
    mid = el + (wr - el) * 0.38
    s = side
    return [
        # трапеция: от шеи к плечу
        cone((0.030 * s, 0.022, 1.312), sh + _v((-0.010 * s, 0.004, 0.006)), 0.040, 0.044, k=0.03),
        # дельтовидная
        ell(sh + _v((0.006 * s, 0.0, -0.016)), (0.044, 0.044, 0.052), k=0.03),
        # плечо
        cone(sh, el, 0.039, 0.029, k=0.02),
        # предплечье
        cone(el, mid, 0.029, 0.030, k=0.012),
        cone(mid, wr, 0.030, 0.023, k=0.012),
    ]


def hand_shapes(side):
    J = P.joints(side)
    wr = _v(J["wrist"])
    d, w, n = (np.asarray(a, dtype=np.float64) for a in P.hand_frame(side))
    shapes = []

    # ладонь — эллипсоид в базисе кисти
    palm_c = wr + d * 0.050 + n * 0.002
    shapes.append(ell(palm_c, (0.047, 0.040, 0.0135), k=0.012, axes=np.stack([d, w, n])))

    # пальцы — по общим цепочкам суставов (те же точки станут костями)
    for name, points, radii in P.finger_chains(side):
        k = 0.006 if name == "thumb" else 0.0035
        for seg in range(3):
            shapes.append(cone(points[seg], points[seg + 1], radii[seg], radii[seg + 1], k=k))

    # запястье
    shapes.append(cone(wr - d * 0.010, wr + d * 0.022, 0.022, 0.024, k=0.010))
    return shapes


def leg_shapes(side):
    J = P.joints(side)
    hip, knee, ankle = _v(J["hip"]), _v(J["knee"]), _v(J["ankle"])
    s = side
    calf_c = knee + (ankle - knee) * 0.30
    return [
        cone(hip + _v((0.002 * s, 0, 0.010)), knee, 0.075, 0.041, k=0.04),
        ell((0.086 * s, 0.000, 0.745), (0.060, 0.063, 0.120), k=0.04),
        cone(knee, calf_c, 0.041, 0.045, k=0.03),
        cone(calf_c, ankle, 0.046, 0.029, k=0.03),
        ell(calf_c + _v((0, 0.020, 0.010)), (0.040, 0.040, 0.085), k=0.03),
    ]


def foot_shapes(side):
    J = P.joints(side)
    ankle, ball, toe, heel = (_v(J[k]) for k in ("ankle", "ball", "toe", "heel"))
    return [
        ell(heel, (0.030, 0.032, 0.030), k=0.015),
        cone(ankle + _v((0, 0, -0.025)), ball, 0.033, 0.025, k=0.015),
        ell((toe + ball) / 2 + _v((0, 0, -0.002)), (0.039, 0.034, 0.017), k=0.012),
    ]


def all_shapes():
    shapes = []
    shapes += torso_shapes()
    shapes += head_shapes()
    for side in (1, -1):
        shapes += arm_shapes(side)
        shapes += hand_shapes(side)
        shapes += leg_shapes(side)
        shapes += foot_shapes(side)
    return shapes


# ---------------------------------------------------------------------------
# Построение
# ---------------------------------------------------------------------------

def build(out_path):
    t0 = time.time()
    grid = Grid(BOUNDS_MIN, BOUNDS_MAX, VOXEL)
    print("сетка", grid.shape, "вокселей:", np.prod(grid.shape))

    for shape in all_shapes():
        lo, hi = shape.bbox()
        sl, pts = grid.region(lo, hi)
        if sl is None:
            continue
        d = shape.distance(pts).astype(np.float32)
        if shape.op == "union":
            grid.field[sl] = smin(grid.field[sl], d, shape.k)
        else:
            grid.field[sl] = smax(grid.field[sl], -d, shape.k)

    # плоская подошва: срез по полу
    z = grid.vmin[2] + VOXEL * np.arange(grid.shape[2], dtype=np.float32)
    floor = (0.0015 - z).astype(np.float32)
    grid.field = np.maximum(grid.field, floor[None, None, :])

    print("поле готово за %.1f c" % (time.time() - t0))
    verts, faces, _, _ = measure.marching_cubes(
        grid.field, level=0.0, spacing=(VOXEL, VOXEL, VOXEL)
    )
    verts = verts + grid.vmin
    print("поверхность: вершин %d, треугольников %d, %.1f c"
          % (len(verts), len(faces), time.time() - t0))
    np.savez_compressed(out_path, verts=verts.astype(np.float32), faces=faces.astype(np.int32))


if __name__ == "__main__":
    build(sys.argv[1] if len(sys.argv) > 1 else "body_raw.npz")
