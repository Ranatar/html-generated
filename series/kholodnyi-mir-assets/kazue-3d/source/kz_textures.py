"""
Текстуры Кадзуэ, нарисованные кодом (PIL + numpy), без Blender.

Лицо рисуется в «проекции спереди»: квадрат FACE_BOX в плоскости XZ
(x — вправо от зрителя = левая сторона персонажа, z — вверх). Декали лица
в kz_face получают UV в той же проекции, поэтому линии точно ложатся на места.

Запуск:  python3 kz_textures.py <папка для текстур>
"""

import os
import sys
import math

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

import kz_params as P


FACE_BOX = (-0.075, 0.075, 1.370, 1.520)  # x0, x1, z0, z1 (метры)
FACE_SIZE = 1024
SS = 4  # суперсэмплинг для сглаживания линий


# ---------------------------------------------------------------------------
# Общие помощники
# ---------------------------------------------------------------------------

def rgba(name, alpha=255):
    r, g, b = P.PALETTE[name]
    return (r, g, b, alpha)


class FaceCanvas:
    """Холст в метрических координатах лица (с суперсэмплингом)."""

    def __init__(self, size=FACE_SIZE):
        self.out_size = size
        self.size = size * SS
        self.img = Image.new("RGBA", (self.size, self.size), (0, 0, 0, 0))
        self.draw = ImageDraw.Draw(self.img)

    def px(self, x, z):
        x0, x1, z0, z1 = FACE_BOX
        u = (x - x0) / (x1 - x0)
        v = (z - z0) / (z1 - z0)
        return (u * self.size, (1.0 - v) * self.size)

    def m(self, meters):
        """Перевод длины в пиксели холста."""
        return meters / (FACE_BOX[1] - FACE_BOX[0]) * self.size

    def polygon(self, pts, fill):
        self.draw.polygon([self.px(x, z) for x, z in pts], fill=fill)

    def ellipse(self, cx, cz, rx, rz, fill):
        x, y = self.px(cx, cz)
        self.draw.ellipse(
            [x - self.m(rx), y - self.m(rz), x + self.m(rx), y + self.m(rz)], fill=fill
        )

    def stroke(self, pts, widths, fill):
        """Линия переменной толщины: цепочка кружков и трапеций."""
        for i in range(len(pts) - 1):
            (xa, za), (xb, zb) = pts[i], pts[i + 1]
            wa, wb = widths[i], widths[i + 1]
            pa, pb = np.array(self.px(xa, za)), np.array(self.px(xb, zb))
            d = pb - pa
            nrm = np.array([-d[1], d[0]]) / max(np.linalg.norm(d), 1e-6)
            quad = [
                tuple(pa + nrm * self.m(wa) / 2),
                tuple(pb + nrm * self.m(wb) / 2),
                tuple(pb - nrm * self.m(wb) / 2),
                tuple(pa - nrm * self.m(wa) / 2),
            ]
            self.draw.polygon(quad, fill=fill)
            r = self.m(wb) / 2
            self.draw.ellipse([pb[0] - r, pb[1] - r, pb[0] + r, pb[1] + r], fill=fill)

    def save(self, path):
        out = self.img.resize((self.out_size, self.out_size), Image.LANCZOS)
        out.save(path, optimize=True)


def bezier(p0, p1, p2, p3, n=24):
    t = np.linspace(0.0, 1.0, n)[:, None]
    p0, p1, p2, p3 = (np.array(p, dtype=np.float64) for p in (p0, p1, p2, p3))
    pts = (1 - t) ** 3 * p0 + 3 * (1 - t) ** 2 * t * p1 + 3 * (1 - t) * t ** 2 * p2 + t ** 3 * p3
    return [tuple(p) for p in pts]


# ---------------------------------------------------------------------------
# Лицо
# ---------------------------------------------------------------------------

EYE_X = 0.0320
EYE_Z = P.CENTER["eye_line"]
EYE_SIZE = 2048  # глаза — крупнее разрешение, они видны в портрете

INK = (20, 16, 18, 255)          # линия век — почти чёрная, тёплая
IRIS_TOP = (30, 30, 38, 255)     # радужка тёмная, серо-синеватая, как на кадре 06
IRIS_BOTTOM = (82, 88, 102, 255)
PUPIL = (10, 10, 14, 255)
SCLERA = (248, 246, 242, 255)
SCLERA_SHADE = (214, 218, 230, 255)
SKIN_LINE = (150, 100, 86, 255)


def _lerp(c0, c1, t):
    return tuple(int(round(c0[i] + (c1[i] - c0[i]) * t)) for i in range(4))


def _eye_shape(side, openness=1.0, smile=0.0):
    """
    Контур одного глаза: верхнее и нижнее веко (списки точек x, z).
    Глаз круглый и крупный, внешний угол чуть приподнят (кадр 06).
    side = +1 — левый глаз персонажа (+X, справа на текстуре).

    openness — раскрытие (1 — обычное, 0 — веки сомкнуты): верхнее веко
    опускается к линии, соединяющей уголки глаза;
    smile — «улыбка глазами»: нижнее веко приподнимается и уплощается.
    """
    s = side
    cx, cz = EYE_X * s, EYE_Z
    k = 1.15  # глаз крупнее — как на кадре 06
    inner = (cx - 0.0128 * k * s, cz - 0.0012 * k)
    outer = (cx + 0.0142 * k * s, cz + 0.0022 * k)
    upper = bezier(inner, (cx - 0.0090 * k * s, cz + 0.0098 * k), (cx + 0.0070 * k * s, cz + 0.0110 * k),
                   outer, n=40)
    lower = bezier(inner, (cx - 0.0070 * k * s, cz - 0.0090 * k), (cx + 0.0080 * k * s, cz - 0.0086 * k),
                   outer, n=40)
    if openness != 1.0 or smile != 0.0:
        n = len(upper)
        mid = [(inner[0] + (outer[0] - inner[0]) * i / (n - 1),
                inner[1] + (outer[1] - inner[1]) * i / (n - 1)) for i in range(n)]
        up_k = openness * (1.0 - 0.12 * smile)
        low_k = 1.0 - 0.75 * smile
        upper = [(ux, mz + (uz - mz) * up_k) for (ux, uz), (mx, mz) in zip(upper, mid)]
        lower = [(lx, mz + (lz - mz) * low_k) for (lx, lz), (mx, mz) in zip(lower, mid)]
    return upper, lower


def _clip(layer, mask_pts, canvas):
    mask = Image.new("L", (canvas.size, canvas.size), 0)
    ImageDraw.Draw(mask).polygon([canvas.px(x, z) for x, z in mask_pts], fill=255)
    return Image.composite(layer.img, Image.new("RGBA", layer.img.size), mask)


def _draw_closed_eye(c, side, smile=0.0):
    """Закрытый глаз: дуга сомкнутых век выпуклостью вниз, ресницы у внешнего угла."""
    s = side
    cx, cz = EYE_X * s, EYE_Z
    k = 1.15
    inner = (cx - 0.0128 * k * s, cz - 0.0004)
    outer = (cx + 0.0142 * k * s, cz + 0.0012)
    sag = -0.0040 if smile <= 0 else 0.0030  # при улыбке дуга выгибается вверх
    arc = bezier(inner, (cx - 0.0060 * s, cz + sag), (cx + 0.0060 * s, cz + sag), outer, n=36)
    n = len(arc)
    widths = [0.0005 + 0.0010 * math.sin(math.pi * min(0.97, 0.15 + i / n)) for i in range(n)]
    c.stroke(arc, widths, INK)
    for k2, (dx, dz) in enumerate(((0.0010, -0.0020), (0.0018, -0.0016), (0.0024, -0.0008))):
        px, pz = arc[int(n * (0.70 + 0.09 * k2))]
        c.stroke([(px, pz), (px + dx * s, pz + dz)], [0.0005, 0.0002], INK)
    crease = [(x, z + 0.0034) for x, z in arc[12:-4]]
    c.stroke(crease, np.linspace(0.0002, 0.0004, len(crease)), SKIN_LINE)


def draw_eyes(path, openness=1.0, look=(0.0, 0.0), smile=0.0, closed=False):
    """
    Глаза. look — смещение радужки (dx, dz) в метрах (+dx — к левому плечу
    персонажа, +dz — вверх); раскрытие и улыбка — см. _eye_shape.
    """
    c = FaceCanvas(EYE_SIZE)
    for side in (1, -1):
        s = side
        if closed:
            _draw_closed_eye(c, side, smile)
            continue
        cx, cz = EYE_X * s, EYE_Z
        upper, lower = _eye_shape(side, openness, smile)
        opening = upper + lower[::-1]

        # --- всё, что внутри глаза, рисуем на слое и обрезаем веками ---
        inside = FaceCanvas(EYE_SIZE)
        inside.polygon(opening, SCLERA)
        # тень верхнего века на белке
        shade = [(x, z - 0.0022) for x, z in upper]
        inside.polygon(upper + shade[::-1], SCLERA_SHADE)
        # радужка: крупная, сверху темнее; верх уходит под веко
        icx, icz = cx - 0.0004 * s + look[0], cz + 0.0006 + look[1]
        rx, rz = 0.0079, 0.0094
        steps = 24
        for i in range(steps):
            t = i / (steps - 1)
            k = 1.0 - t * 0.55
            inside.ellipse(icx, icz - (1 - k) * rz * 0.55, rx * k, rz * k,
                           _lerp(IRIS_TOP, IRIS_BOTTOM, t ** 1.4))
        # тёмный ободок радужки
        ring = FaceCanvas(EYE_SIZE)
        ring.ellipse(icx, icz, rx, rz, (16, 16, 22, 255))
        ring.ellipse(icx, icz, rx * 0.90, rz * 0.90, (0, 0, 0, 0))
        inside.img = Image.alpha_composite(inside.img, ring.img)
        inside.draw = ImageDraw.Draw(inside.img)
        # зрачок
        inside.ellipse(icx, icz + 0.0004, 0.0039, 0.0047, PUPIL)
        # блики: крупный сверху со стороны света (для обоих глаз — слева на
        # текстуре); внутри глаза — чтобы прикрытое веко их срезало
        inside.ellipse(icx - 0.0032, icz + 0.0034, 0.0024, 0.0022, (255, 255, 255, 255))
        inside.ellipse(icx + 0.0034, icz - 0.0040, 0.0011, 0.0010, (255, 255, 255, 220))
        # тень века на радужке
        lid_shadow = [(x, z - 0.0014) for x, z in upper]
        inside.polygon(upper + lid_shadow[::-1], (14, 14, 20, 230))
        clipped = _clip(inside, opening, c)
        c.img = Image.alpha_composite(c.img, clipped)
        c.draw = ImageDraw.Draw(c.img)

        # верхнее веко: толстая линия, к внешнему углу толще, с росчерком вниз
        n = len(upper)
        widths = [0.0006 + 0.0012 * min(1.0, (i / (n - 1)) * 1.4) for i in range(n)]
        c.stroke(upper, widths, INK)
        ox, oz = upper[-1]
        flick = bezier((ox, oz), (ox + 0.0020 * s, oz - 0.0002),
                       (ox + 0.0032 * s, oz - 0.0010), (ox + 0.0036 * s, oz - 0.0022), n=12)
        c.stroke(flick, np.linspace(0.0016, 0.0003, len(flick)), INK)
        # несколько ресниц у внешнего угла
        for k, (dx, dz) in enumerate(((0.0012, 0.0024), (0.0020, 0.0018), (0.0026, 0.0010))):
            px, pz = upper[int(n * (0.72 + 0.09 * k))]
            c.stroke([(px, pz), (px + dx * s, pz + dz)], [0.0006, 0.0002], INK)

        # складка века — тонкая линия над веком, внешние две трети; при
        # опущенном веке складка остаётся на месте (веко уходит под неё)
        base_upper, _ = _eye_shape(side)
        crease = [(x, z + 0.0024 + 0.0004 * math.sin(math.pi * i / 24))
                  for i, (x, z) in enumerate(base_upper[14:-2])]
        c.stroke(crease, np.linspace(0.0002, 0.00045, len(crease)), SKIN_LINE)

        # нижнее веко: короткая тонкая линия у внешнего угла и штрих у внутреннего
        outer_low = lower[int(len(lower) * 0.55):]
        c.stroke(outer_low, np.linspace(0.0002, 0.0006 + 0.0004 * smile, len(outer_low)),
                 (50, 36, 36, 235))
        inner_low = lower[2:7]
        c.stroke(inner_low, [0.0003] * len(inner_low), (120, 80, 74, 200))
        if smile > 0:
            # щёчная складка под нижним веком — признак улыбки глазами
            cheek = [(x, z - 0.0026) for x, z in lower[12:34]]
            c.stroke(cheek, [0.0003] * len(cheek), (190, 130, 118, 150))
        # слёзный уголок
        ix, iz = upper[0]
        c.ellipse(ix + 0.0010 * s, iz - 0.0004, 0.0008, 0.0006, (214, 150, 140, 200))
    c.save(path)


def draw_brows(path, inner=0.0, outer=0.0):
    """
    Брови — тонкие короткие штрихи с изломом, высоко над глазом (кадр 06).
    inner / outer — подъём внутреннего и внешнего конца, м (минус — опустить:
    нахмуриться внутренним концом, «грустные» брови — подъём внутреннего).
    """
    c = FaceCanvas()
    z = EYE_Z + 0.0225
    for side in (1, -1):
        s = side
        pts = bezier((0.0160 * s, z - 0.0010 + inner), (0.0250 * s, z + 0.0026 + inner * 0.7 + outer * 0.3),
                     (0.0370 * s, z + 0.0030 + inner * 0.3 + outer * 0.7), (0.0470 * s, z - 0.0018 + outer),
                     n=30)
        n = len(pts)
        widths = [0.0002 + 0.0013 * math.sin(math.pi * min(0.95, 0.12 + i / n)) ** 0.8 for i in range(n)]
        c.stroke(pts, widths, rgba("brow", 240))
    c.save(path)


MOUTH_LINE = (98, 56, 54, 240)
MOUTH_INSIDE = (92, 38, 44, 255)
TONGUE = (176, 92, 96, 255)


def draw_mouth(path, shape="neutral", open_amount=0.0):
    """
    Ноздри двумя точками и рот. shape:
      neutral — маленький рот и короткий штрих нижней губы (кадр 06);
      smile   — уголки приподняты (кадр 07);
      down    — уголки чуть опущены (взгляд вниз, кадр 04);
      open    — рот приоткрыт на open_amount метров (говорит).
    """
    c = FaceCanvas()
    nz = EYE_Z - 0.0265
    for s in (1, -1):
        c.ellipse(0.0034 * s, nz, 0.00085, 0.00065, (120, 76, 66, 230))
    z = P.CENTER["mouth_line"]
    if shape == "open":
        w = 0.0058
        h = max(open_amount, 0.0015)
        top = bezier((-w, z), (-w * 0.4, z + 0.0006), (w * 0.4, z + 0.0006), (w, z), n=24)
        bottom = bezier((w, z), (w * 0.5, z - h * 1.1), (-w * 0.5, z - h * 1.1), (-w, z), n=24)
        c.polygon(top + bottom, MOUTH_INSIDE)
        tongue = bezier((w * 0.6, z - h * 0.55), (w * 0.3, z - h * 0.95), (-w * 0.3, z - h * 0.95),
                        (-w * 0.6, z - h * 0.55), n=16)
        c.polygon(tongue, TONGUE)
        c.stroke(top, [0.0005 + 0.0003 * math.sin(math.pi * i / 23) for i in range(24)], MOUTH_LINE)
        c.stroke(bottom, [0.0003] * 24, (120, 66, 64, 220))
        lip = bezier((-0.0030, z - h - 0.0028), (-0.0012, z - h - 0.0034), (0.0012, z - h - 0.0034),
                     (0.0030, z - h - 0.0028), n=16)
        c.stroke(lip, [0.0006] * 16, (176, 116, 100, 150))
        c.save(path)
        return
    if shape == "smile":
        line = bezier((-0.0076, z + 0.0014), (-0.0030, z - 0.0010), (0.0030, z - 0.0010),
                      (0.0076, z + 0.0014), n=24)
        lip_z = z - 0.0044
    elif shape == "down":
        line = bezier((-0.0062, z - 0.0010), (-0.0022, z + 0.0004), (0.0022, z + 0.0004),
                      (0.0062, z - 0.0010), n=24)
        lip_z = z - 0.0040
    else:
        line = bezier((-0.0068, z - 0.0004), (-0.0025, z + 0.0004), (0.0025, z + 0.0004),
                      (0.0068, z - 0.0004), n=24)
        lip_z = z - 0.0040
    c.stroke(line, [0.0005 + 0.0004 * math.sin(math.pi * i / 23) for i in range(24)], MOUTH_LINE)
    lip = bezier((-0.0032, lip_z), (-0.0012, lip_z - 0.0006), (0.0012, lip_z - 0.0006),
                 (0.0032, lip_z), n=16)
    c.stroke(lip, [0.0006] * 16, (176, 116, 100, 170))
    c.save(path)


# ---------------------------------------------------------------------------
# Выражения лица: наборы параметров для трёх текстур-декалей
# ---------------------------------------------------------------------------

EXPRESSIONS = [
    {"id": "calm", "name": "Спокойное", "source": "кадр 06 — обычное лицо",
     "eyes": {}, "brows": {}, "mouth": {}},
    {"id": "smile", "name": "Улыбка", "source": "кадр 07 — лёгкая улыбка",
     "eyes": {"smile": 0.55, "openness": 0.92}, "brows": {"inner": 0.0010, "outer": 0.0006},
     "mouth": {"shape": "smile"}},
    {"id": "listen", "name": "Прислушивается", "source": "карточка 24 — слушает у двери",
     "eyes": {"look": (0.0032, 0.0004), "openness": 1.04}, "brows": {"inner": 0.0016, "outer": 0.0004},
     "mouth": {}},
    {"id": "downcast", "name": "Взгляд вниз", "source": "кадр 04 — опущенный взгляд",
     "eyes": {"look": (0.0, -0.0030), "openness": 0.62}, "brows": {"inner": 0.0018, "outer": -0.0010},
     "mouth": {"shape": "down"}},
    {"id": "focus", "name": "Сосредоточенное", "source": "работа за пультом, карточки 12–14",
     "eyes": {"openness": 0.84, "look": (0.0, -0.0008)}, "brows": {"inner": -0.0016, "outer": 0.0004},
     "mouth": {}},
    {"id": "speak", "name": "Говорит", "source": "переговоры по рации, карточка 28",
     "eyes": {}, "brows": {"inner": 0.0008, "outer": 0.0004},
     "mouth": {"shape": "open", "open_amount": 0.0046}},
    {"id": "closed", "name": "Глаза закрыты", "source": "сон / вслушивается с закрытыми глазами",
     "eyes": {"closed": True}, "brows": {"inner": 0.0004}, "mouth": {}},
]


def expression_files(expr):
    """Имена файлов трёх текстур выражения (спокойное — базовые файлы)."""
    if expr["id"] == "calm":
        return {"Face_Eyes": "face_eyes.png", "Face_Brows": "face_brows.png", "Face_Mouth": "face_mouth.png"}
    files = {}
    for mat, key, base in (("Face_Eyes", "eyes", "face_eyes"), ("Face_Brows", "brows", "face_brows"),
                           ("Face_Mouth", "mouth", "face_mouth")):
        files[mat] = (base + "_" + expr["id"] + ".png") if expr[key] else (base + ".png")
    return files


def draw_expressions(out_dir):
    for expr in EXPRESSIONS:
        if expr["id"] == "calm":
            continue
        files = expression_files(expr)
        if expr["eyes"]:
            draw_eyes(os.path.join(out_dir, files["Face_Eyes"]), **expr["eyes"])
        if expr["brows"]:
            draw_brows(os.path.join(out_dir, files["Face_Brows"]), **expr["brows"])
        if expr["mouth"]:
            draw_mouth(os.path.join(out_dir, files["Face_Mouth"]), **expr["mouth"])


# ---------------------------------------------------------------------------
# Волосы
# ---------------------------------------------------------------------------

def draw_hair(path, w=64, h=512):
    """Вертикальная полоса: тёмные волосы, синеватый блик-«ореол» у макушки."""
    v = np.linspace(1.0, 0.0, h)[:, None]  # строка 0 — верх текстуры (v = 1)
    base = np.array(P.PALETTE["hair"], dtype=np.float64)
    hi = np.array(P.PALETTE["hair_highlight"], dtype=np.float64)
    # блик на высоте ~1.545 м (v ≈ 0.82)
    band = np.exp(-((v - 0.80) / 0.045) ** 2) * 0.85
    # к кончикам чуть светлее и теплее — рассеяние на концах прядей
    tips = np.clip((0.25 - v) / 0.25, 0, 1) * 0.25
    col = base[None, None, :] * (1 - band[..., None]) + hi[None, None, :] * band[..., None]
    col = col + tips[..., None] * np.array([18, 18, 22])
    col = np.repeat(col, w, axis=1)
    # тонкие продольные штрихи по ширине пряди
    u = np.linspace(0, 1, w)[None, :]
    col *= (0.92 + 0.08 * np.cos(u * 2 * math.pi * 3))[..., None]
    Image.fromarray(np.clip(col, 0, 255).astype(np.uint8), "RGB").save(path, optimize=True)


# ---------------------------------------------------------------------------
# Ткани и кожа (бесшовные)
# ---------------------------------------------------------------------------

def _noise(size, scale, seed):
    """Плавный бесшовный шум: сумма случайных гармоник."""
    rng = np.random.default_rng(seed)
    y, x = np.mgrid[0:size, 0:size] / size
    out = np.zeros((size, size))
    for _ in range(18):
        fx, fy = rng.integers(1, scale + 1, 2)
        ph = rng.uniform(0, 2 * math.pi)
        out += np.cos(2 * math.pi * (fx * x + fy * y) + ph) / (fx + fy)
    return out / np.abs(out).max()


def fabric(path, color, weave=96, twill=False, roughness=0.10, seed=1, size=1024):
    y, x = np.mgrid[0:size, 0:size] / size
    if twill:
        pattern = 0.5 + 0.5 * np.cos(2 * math.pi * weave * (x + y))
    else:
        pattern = 0.5 + 0.25 * (np.cos(2 * math.pi * weave * x) + np.cos(2 * math.pi * weave * y))
    grain = np.random.default_rng(seed).normal(0, 1, (size, size))
    grain = np.array(Image.fromarray(((grain + 3) * 40).clip(0, 255).astype(np.uint8)).filter(
        ImageFilter.GaussianBlur(0.7))) / 255.0 - 0.47
    mottle = _noise(size, 6, seed + 10)
    k = 1.0 + (pattern - 0.5) * roughness + grain * roughness * 0.6 + mottle * 0.035
    col = np.array(color, dtype=np.float64)[None, None, :] * k[..., None]
    Image.fromarray(np.clip(col, 0, 255).astype(np.uint8), "RGB").save(path, optimize=True)


def leather(path, color, seed=3, size=512):
    n1 = _noise(size, 24, seed)
    grain = np.random.default_rng(seed).normal(0, 1, (size, size))
    grain = np.array(Image.fromarray(((grain + 3) * 40).clip(0, 255).astype(np.uint8)).filter(
        ImageFilter.GaussianBlur(1.2))) / 255.0 - 0.47
    k = 1.0 + n1 * 0.06 + grain * 0.10
    col = np.array(color, dtype=np.float64)[None, None, :] * k[..., None]
    Image.fromarray(np.clip(col, 0, 255).astype(np.uint8), "RGB").save(path, optimize=True)


# ---------------------------------------------------------------------------
# Нашивка с флагом (кадр 06: флаг с лучами на рукаве комбинезона)
# ---------------------------------------------------------------------------

def draw_patch(path, w=512, h=360):
    S = 3
    W, H = w * S, h * S
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    border = int(0.06 * H)
    # подложка нашивки и окантовка
    d.rounded_rectangle([0, 0, W - 1, H - 1], radius=int(0.05 * H), fill=(150, 140, 118, 255))
    field = [border, border, W - border, H - border]
    d.rectangle(field, fill=(238, 232, 220, 255))
    # солнце со смещением к древку и 16 лучей
    cx = field[0] + (field[2] - field[0]) * 0.45
    cy = (field[1] + field[3]) / 2
    rays = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    rd = ImageDraw.Draw(rays)
    red = (188, 40, 44, 255)
    far = 2.0 * W
    for i in range(16):
        a0 = 2 * math.pi * (i - 0.25) / 16
        a1 = 2 * math.pi * (i + 0.25) / 16
        rd.polygon([(cx, cy), (cx + far * math.cos(a0), cy + far * math.sin(a0)),
                    (cx + far * math.cos(a1), cy + far * math.sin(a1))], fill=red)
    mask = Image.new("L", (W, H), 0)
    ImageDraw.Draw(mask).rectangle(field, fill=255)
    img.paste(rays, (0, 0), Image.composite(rays, Image.new("RGBA", (W, H)), mask).split()[3])
    r = (field[3] - field[1]) * 0.27
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=red)
    # строчка по краю
    step = int(0.045 * H)
    inset = border // 2
    for x in range(inset + step // 2, W - inset, step):
        d.line([(x, inset), (x + step * 0.5, inset)], fill=(90, 80, 64, 255), width=S * 2)
        d.line([(x, H - inset), (x + step * 0.5, H - inset)], fill=(90, 80, 64, 255), width=S * 2)
    for y in range(inset + step // 2, H - inset, step):
        d.line([(inset, y), (inset, y + step * 0.5)], fill=(90, 80, 64, 255), width=S * 2)
        d.line([(W - inset, y), (W - inset, y + step * 0.5)], fill=(90, 80, 64, 255), width=S * 2)
    # квадрат 512×512 (степень двойки): UV нашивки растягивают его обратно
    # на прямоугольник 72×51 мм, так что пропорции рисунка сохраняются
    img.resize((w, w), Image.LANCZOS).save(path, optimize=True)


# ---------------------------------------------------------------------------
# Строчка по краю карманов и клапанов (прозрачная декаль)
# ---------------------------------------------------------------------------

def draw_stitch(path, w=512, h=512):
    S = 2
    W, H = w * S, h * S
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    edge = int(0.030 * W)
    shade = (60, 50, 40, 150)
    # тёмная кромка — тень от края заплатки
    d.rectangle([0, 0, W - 1, H - 1], outline=shade, width=edge)
    # пунктир строчки внутри
    inset = int(0.085 * W)
    dash, gap = int(0.040 * W), int(0.025 * W)
    col = (70, 60, 50, 190)
    lw = max(2, int(0.010 * W))
    for x in range(inset, W - inset, dash + gap):
        x1 = min(x + dash, W - inset)
        d.line([(x, inset), (x1, inset)], fill=col, width=lw)
        d.line([(x, H - inset), (x1, H - inset)], fill=col, width=lw)
    for y in range(inset, H - inset, dash + gap):
        y1 = min(y + dash, H - inset)
        d.line([(inset, y), (inset, y1)], fill=col, width=lw)
        d.line([(W - inset, y), (W - inset, y1)], fill=col, width=lw)
    img.resize((w, h), Image.LANCZOS).save(path, optimize=True)


# ---------------------------------------------------------------------------
# Ткани дополнительного гардероба
# ---------------------------------------------------------------------------

def polka(path, base, dot=(244, 240, 232), size=512, cells=12, radius=0.22):
    """Ткань в горошек (купальник): бесшовная решётка со сдвигом рядов."""
    S = 3
    W = size * S
    img = Image.new("RGB", (W, W), base)
    d = ImageDraw.Draw(img)
    step = W / cells
    r = step * radius
    for row in range(-1, cells + 1):
        for col in range(-1, cells + 1):
            cx = (col + 0.5 * (row % 2)) * step + step / 2
            cy = row * step + step / 2
            d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=dot)
    img.resize((size, size), Image.LANCZOS).save(path, optimize=True)


def plaid(path, base, size=1024, seed=31):
    """Фланель в клетку (домашние брюки): мягкие полосы двух ширин."""
    y, x = np.mgrid[0:size, 0:size] / size
    col = np.array(base, dtype=np.float64)[None, None, :].repeat(size, 0).repeat(size, 1)
    for freq, width, tint in ((8, 0.18, (-28, -24, -20)), (8, 0.05, (40, 36, 30)), (24, 0.08, (-14, -10, -8))):
        bx = (np.cos(2 * math.pi * freq * x) > math.cos(math.pi * width)).astype(float)
        by = (np.cos(2 * math.pi * freq * y) > math.cos(math.pi * width)).astype(float)
        k = np.clip(bx + by, 0, 1.5)[..., None] * 0.6
        col = col + k * np.array(tint)[None, None, :]
    fuzz = np.random.default_rng(seed).normal(0, 4, (size, size, 1))
    Image.fromarray(np.clip(col + fuzz, 0, 255).astype(np.uint8), "RGB").save(path, optimize=True)


def knit(path, base, size=512, seed=41):
    """Вязка «косичкой»: вертикальные петли."""
    y, x = np.mgrid[0:size, 0:size] / size
    loops = 0.5 + 0.5 * np.cos(2 * math.pi * 40 * x) * np.cos(2 * math.pi * 30 * y + np.cos(2 * math.pi * 40 * x))
    k = 0.90 + 0.14 * loops
    noise = np.random.default_rng(seed).normal(0, 0.02, (size, size))
    col = np.array(base, dtype=np.float64)[None, None, :] * (k + noise)[..., None]
    Image.fromarray(np.clip(col, 0, 255).astype(np.uint8), "RGB").save(path, optimize=True)


def straw(path, base, size=512, seed=51):
    """Плетёная солома: шахматное плетение с лёгким разбросом тона."""
    y, x = np.mgrid[0:size, 0:size] / size
    n = 24
    cell = (np.floor(x * n) + np.floor(y * n)) % 2
    along = np.where(cell > 0, np.cos(2 * math.pi * n * y), np.cos(2 * math.pi * n * x))
    k = 0.86 + 0.12 * (0.5 + 0.5 * along) + 0.05 * cell
    noise = np.random.default_rng(seed).normal(0, 0.03, (size, size))
    col = np.array(base, dtype=np.float64)[None, None, :] * (k + noise)[..., None]
    Image.fromarray(np.clip(col, 0, 255).astype(np.uint8), "RGB").save(path, optimize=True)


# ---------------------------------------------------------------------------

# ---------------------------------------------------------------------------
# Кимоно и оби
# ---------------------------------------------------------------------------

def _sakura(draw, cx, cy, r, petal, center, ss):
    """Цветок сакуры: пять округлых лепестков с вырезом и серединка."""
    for k in range(5):
        a = -math.pi / 2 + 2 * math.pi * k / 5
        px, py = cx + math.cos(a) * r * 0.55, cy + math.sin(a) * r * 0.55
        rr = r * 0.48
        draw.ellipse([px - rr, py - rr, px + rr, py + rr], fill=petal)
        # выемка на конце лепестка
        nx, ny = cx + math.cos(a) * r * 1.02, cy + math.sin(a) * r * 1.02
        nr = r * 0.13
        draw.ellipse([nx - nr, ny - nr, nx + nr, ny + nr], fill=None)
    cr = r * 0.20
    draw.ellipse([cx - cr, cy - cr, cx + cr, cy + cr], fill=center)


def kimono_pattern(path, base, size=2048, seed=71):
    """
    Узор кимоно: верх картинки — однотонное индиго, низ — сакура и волны (в UV низ
    картинки — v = 0 — приходится на подол и нижний край рукавов-тамото).
    Верх — однотонное индиго с лёгкой фактурой, к низу — рассыпь сакуры,
    у самого края — золотые волны сэйгаиха. По u узор зациклен.
    """
    fabric(path, base, weave=180, roughness=0.05, seed=seed, size=size)
    img = Image.open(path).convert("RGBA")
    ss = 2
    big = img.resize((size * ss, size * ss), Image.BICUBIC)
    layer = Image.new("RGBA", big.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    W = size * ss
    rng = np.random.default_rng(seed)
    # волны сэйгаиха: ряды концентрических полукружий в полосе v 0.80..0.97
    gold = (214, 182, 112, 255)
    r0 = W / 64
    row = 0
    v = 0.80 * W
    while v < 0.97 * W:
        offset = (r0 if row % 2 else 0)
        x = -2 * r0 + offset
        while x < W + 2 * r0:
            for k, frac in enumerate((1.0, 0.75, 0.5, 0.25)):
                rr = r0 * frac
                col = gold if k % 2 == 0 else (base[0], base[1], base[2], 255)
                for xx in (x, x - W, x + W):
                    d.pieslice([xx - rr, v - rr, xx + rr, v + rr], 180, 360, fill=col)
            x += 2 * r0
        v += r0 * 0.5
        row += 1
    # сакура: плотность растёт к низу, в полосе волн — крупнее
    petals = [(244, 238, 236, 255), (236, 184, 192, 255), (250, 214, 220, 255)]
    for _ in range(240):
        v = 0.45 + 0.52 * rng.random()
        if rng.random() > min(1.0, (v - 0.42) / 0.45) * 0.75:
            continue
        x = rng.random() * W
        y = v * W
        r = W * (0.010 + 0.012 * rng.random()) * (1.0 + 0.6 * (v > 0.78))
        petal = petals[rng.integers(len(petals))]
        for xx in (x, x - W, x + W):
            _sakura(d, xx, y, r, petal, (214, 160, 70, 255), ss)
    big = Image.alpha_composite(big, layer)
    big.resize((size, size), Image.LANCZOS).convert("RGB").save(path, optimize=True)


def obi_brocade(path, base, size=1024, seed=81):
    """Парча оби: золотистая основа и узор «кикко» (шестиугольники) потемнее."""
    fabric(path, base, weave=240, roughness=0.08, seed=seed, size=size)
    img = Image.open(path).convert("RGB")
    d = ImageDraw.Draw(img)
    dark = tuple(int(c * 0.72) for c in base)
    light = tuple(min(255, int(c * 1.14)) for c in base)
    r = size / 16
    h = r * math.sqrt(3) / 2
    row = 0
    y = 0.0
    while y < size + h:
        x = (r * 1.5 if row % 2 else 0.0)
        while x < size + r:
            pts = [(x + r * math.cos(math.pi / 3 * k), y + r * math.sin(math.pi / 3 * k)) for k in range(6)]
            d.polygon(pts, outline=dark)
            inner = [(x + r * 0.55 * math.cos(math.pi / 3 * k), y + r * 0.55 * math.sin(math.pi / 3 * k))
                     for k in range(6)]
            d.polygon(inner, outline=light)
            x += r * 3
        y += h
        row += 1
    img.save(path, optimize=True)


def rubber(path, color, size=512, seed=91):
    """Прорезиненная ткань плаща: ровная, с мелкой зернистостью и бликами складок."""
    fabric(path, color, weave=120, roughness=0.03, seed=seed, size=size)


def build_all(out_dir):
    os.makedirs(out_dir, exist_ok=True)
    j = lambda name: os.path.join(out_dir, name)
    draw_eyes(j("face_eyes.png"))
    draw_brows(j("face_brows.png"))
    draw_mouth(j("face_mouth.png"))
    draw_expressions(out_dir)
    draw_hair(j("hair.png"))
    pal = P.PALETTE
    fabric(j("shirt_white.png"), pal["shirt_white"], weave=110, roughness=0.07, seed=11)
    fabric(j("shirt_rose.png"), pal["shirt_rose"], weave=110, roughness=0.07, seed=12)
    fabric(j("trousers.png"), pal["trousers"], weave=200, twill=True, roughness=0.07, seed=13)
    fabric(j("coverall.png"), pal["coverall"], weave=180, twill=True, roughness=0.06, seed=14)
    fabric(j("gloves.png"), pal["gloves"], weave=60, roughness=0.16, seed=15, size=512)
    fabric(j("underwear.png"), pal["underwear"], weave=140, roughness=0.05, seed=16, size=512)
    leather(j("leather_shoes.png"), pal["shoes"], seed=21)
    leather(j("leather_boots.png"), pal["boots"], seed=22)
    leather(j("leather_belt.png"), pal["belt"], seed=23)
    draw_patch(j("patch_flag.png"))
    draw_stitch(j("stitch.png"))
    # дополнительный гардероб
    leather(j("leather_shoes_black.png"), pal["shoes_black"], seed=24)
    fabric(j("suit.png"), pal["suit"], weave=220, twill=True, roughness=0.05, seed=61)
    polka(j("bikini.png"), pal["bikini"])
    straw(j("straw.png"), pal["straw"])
    leather(j("leather_sandals.png"), pal["sandals"], seed=25)
    knit(j("knit.png"), pal["knit"])
    plaid(j("flannel.png"), pal["flannel"])
    fabric(j("slippers.png"), pal["slippers"], weave=50, roughness=0.18, seed=62, size=512)
    fabric(j("labcoat.png"), pal["labcoat"], weave=160, roughness=0.04, seed=63)
    # третья очередь
    rubber(j("raincoat.png"), pal["raincoat"])
    fabric(j("work_jacket.png"), pal["work_jacket"], weave=190, twill=True, roughness=0.09, seed=64)
    fabric(j("kimono_plain.png"), pal["kimono"], weave=180, roughness=0.05, seed=65)
    kimono_pattern(j("kimono_pattern.png"), pal["kimono"])
    obi_brocade(j("obi.png"), pal["obi"])
    fabric(j("tabi.png"), pal["tabi"], weave=120, roughness=0.05, seed=66, size=512)


if __name__ == "__main__":
    build_all(sys.argv[1] if len(sys.argv) > 1 else "textures")
