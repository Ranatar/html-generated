"""
Позы с реквизитом (по библии и раскадровке «Холодного мира»):

  Pose_Console  — за пультом диспетчерской: сидит, в гарнитуре, правая рука
                  пишет карандашом в журнале, левая на ручке пульта;
  Pose_Listen   — карточка 24: слушает у двери — правая ладонь на двери,
                  голова наклонена правым ухом к ней, левая рука у груди;
  Pose_Bedside  — карточка 23: на коленях у кровати, предплечья на краю
                  кровати, глаза на уровне постели;
  Pose_Dig      — карточка 33: копает лопатой — ноги расставлены, колени
                  согнуты, правая рука вверху черенка, левая ниже;
  Pose_Carry    — карточка 33: несёт архивный ящик за ручку одной рукой,
                  корпус отклонён в противоположную сторону;
  Pose_Radio    — карточка 28: говорит по рации, тангента у губ;
  Pose_Phone    — карточка 39: слушает телефонную трубку у правого уха;
  Pose_Road     — карточка 18: ночная дорога под холмом — фонарь в правой
                  руке светит вперёд, левая рука вытянута вперёд.

Помощники: ik_arm — двухзвенная IK для руки (плечо — предплечье), orient_hand —
поворот кисти вокруг её оси так, чтобы линия костяшек легла по заданной оси,
place_grip — итеративно ставит точку хвата кисти в нужное место; grip_frame —
рама хвата (центр, ось костяшек, сторона ладони), по ней строится реквизит.
"""

import math

from mathutils import Vector

import kz_rig as R
import kz_poses as PS

_s = PS._s
FINGERS = ("index", "middle", "ring", "pinky")


# ---------------------------------------------------------------------------
# Помощники
# ---------------------------------------------------------------------------

def bone_point(arm, bone, rest_point):
    """Где в текущей позе окажется точка rest_point (в покое), жёстко связанная с костью."""
    R._update()
    pb = arm.pose.bones[bone]
    deform = pb.matrix @ arm.data.bones[bone].matrix_local.inverted()
    return deform @ Vector(rest_point)


def ik_arm(arm, sfx, wrist_target, pole):
    """
    Плечо и предплечье так, чтобы запястье (конец предплечья) встало в
    wrist_target; локоть уходит в сторону pole. Недостижимая цель — рука
    вытягивается к ней.
    """
    R._update()
    up = arm.pose.bones["upper_arm" + sfx]
    la = arm.data.bones["upper_arm" + sfx].length
    lf = arm.data.bones["forearm" + sfx].length
    s = up.head.copy()
    d = Vector(wrist_target) - s
    dist = min(max(d.length, abs(la - lf) + 1e-3), la + lf - 1e-4)
    axis = d.normalized()
    a = (la * la - lf * lf + dist * dist) / (2 * dist)
    h = math.sqrt(max(la * la - a * a, 0.0))
    p = Vector(pole) - axis * Vector(pole).dot(axis)
    if p.length < 1e-6:
        p = Vector((0, 0, -1)) - axis * axis.z
    p.normalize()
    elbow = s + axis * a + p * h
    R.aim_bone(arm, "upper_arm" + sfx, elbow - s)
    R._update()
    fore = arm.pose.bones["forearm" + sfx]
    R.aim_bone(arm, "forearm" + sfx, s + axis * dist - fore.head)


def knuckle_axis(arm, sfx):
    """Ось костяшек: от основания мизинца к основанию указательного."""
    R._update()
    pb = arm.pose.bones
    return (pb["index.01" + sfx].head - pb["pinky.01" + sfx].head).normalized()


def orient_hand(arm, sfx, direction, knuckles):
    """
    Кисть смотрит в direction, а поворотом вокруг этой оси линия костяшек
    подводится как можно ближе к оси knuckles (перебор угла с уточнением).
    """
    name = "hand" + sfx
    R.aim_bone(arm, name, direction)
    pb = arm.pose.bones[name]
    base = pb.matrix.copy()
    axis = Vector(direction).normalized()
    want = Vector(knuckles).normalized()

    def score(angle):
        pb.matrix = base
        R.rotate_bone(arm, name, axis, angle)
        return knuckle_axis(arm, sfx).dot(want)

    best = max(range(0, 360, 15), key=score)
    best = max((best + d for d in range(-12, 13, 3)), key=score)
    pb.matrix = base
    R.rotate_bone(arm, name, axis, best)


def palm_down(arm, sfx, direction):
    """Кисть смотрит в direction ладонью вниз (линия костяшек — горизонтально)."""
    side = 1 if sfx == ".L" else -1
    d = Vector(direction).normalized()
    k = d.cross(Vector((0, 0, 1))) * side
    orient_hand(arm, sfx, d, k)


def grip_frame(arm, sfx, radius=0.014):
    """
    Рама хвата кисти: центр «кулака» (там проходит ось ручки радиуса radius),
    ось костяшек K, направление к ладони N (куда сгибаются пальцы), B = K × N.
    """
    R._update()
    pb = arm.pose.bones
    heads = [pb[f + ".01" + sfx].head for f in FINGERS]
    tips = [pb[f + ".03" + sfx].tail for f in FINGERS]
    m = sum(heads, Vector()) / 4
    t = sum(tips, Vector()) / 4
    k = (heads[0] - heads[3]).normalized()
    hand = pb["hand" + sfx]
    hy = (hand.tail - hand.head).normalized()
    n = (t - m)
    n = (n - k * n.dot(k)).normalized()
    center = m - hy * 0.006 + n * (radius + 0.008)
    return {"center": center, "K": k, "N": n, "B": k.cross(n).normalized(), "hand_dir": hy}


def place_grip(arm, sfx, grip_target, knuckles, direction, pole, radius=0.014,
               curl=70, thumb=40, iterations=4):
    """Ставит кисть так, чтобы центр хвата пришёлся в grip_target."""
    R.curl_fingers(arm, sfx, curl, thumb_deg=thumb)
    target = Vector(grip_target)
    wrist = target - Vector(direction).normalized() * 0.07
    for _ in range(iterations):
        ik_arm(arm, sfx, wrist, pole)
        orient_hand(arm, sfx, direction, knuckles)
        g = grip_frame(arm, sfx, radius)["center"]
        wrist = wrist + (target - g)
    ik_arm(arm, sfx, wrist, pole)
    orient_hand(arm, sfx, direction, knuckles)


def _shoulder(arm, sfx):
    R._update()
    return arm.pose.bones["upper_arm" + sfx].head.copy()


def _head_point(arm, rest_point):
    return bone_point(arm, "head", rest_point)


# ---------------------------------------------------------------------------
# Позы
# ---------------------------------------------------------------------------

def pose_console(arm):
    """За пультом: сидит, правая рука пишет в журнале, левая — на ручке пульта."""
    PS.pose_sit(arm)
    R.rotate_bone(arm, "head", (1, 0, 0), 4)
    R.rotate_bone(arm, "head", (0, 1, 0), 4)
    sr = _shoulder(arm, ".R")
    sl = _shoulder(arm, ".L")
    # правая кисть — пишущая: ладонью вниз, пальцы держат карандаш
    # (в pose_sit пальцы уже согнуты на 18°/8° — добавляем до 34°/18°)
    R.curl_fingers(arm, ".R", 16, thumb_deg=10)
    ik_arm(arm, ".R", sr + Vector((0.12, -0.30, -0.25)), Vector((-0.6, 0.2, -0.8)))
    palm_down(arm, ".R", Vector((0.30, -0.90, -0.25)))
    # левая — на ручке пульта дальше вперёд и левее, ладонью вниз
    ik_arm(arm, ".L", sl + Vector((0.02, -0.38, -0.20)), Vector((0.6, 0.2, -0.8)))
    palm_down(arm, ".L", Vector((-0.15, -0.95, -0.25)))
    R.curl_fingers(arm, ".L", 22, thumb_deg=10)


def pose_listen(arm):
    """Карточка 24: прислушивается у двери, дверь справа от неё."""
    R.reset_pose(arm)
    PS._arms_down(arm, spread=0.16)
    # вес на правой ноге, корпус наклонён к двери
    R.rotate_bone(arm, "hips", (0, 1, 0), -3)
    R.aim_bone(arm, "thigh.L", Vector((0.10, -0.02, -1.0)))
    R.rotate_bone(arm, "spine", (0, 1, 0), -6)
    R.rotate_bone(arm, "chest", (0, 1, 0), -5)
    R.rotate_bone(arm, "neck", (0, 1, 0), -10)
    R.rotate_bone(arm, "head", (0, 1, 0), -14)   # правое ухо к двери
    R.rotate_bone(arm, "head", (0, 0, 1), 8)
    R.rotate_bone(arm, "head", (1, 0, 0), 6)
    # правая ладонь плашмя на двери (плоскость x ≈ -0.27) на уровне плеча
    sr = _shoulder(arm, ".R")
    ik_arm(arm, ".R", Vector((-0.255, sr.y - 0.10, sr.z + 0.02)), Vector((0.2, 0.4, -1.0)))
    orient_hand(arm, ".R", Vector((-0.12, -0.30, 0.95)), (0, -1, 0))
    R.curl_fingers(arm, ".R", -6, thumb_deg=0)
    # левая рука перед грудью (не касаясь ткани), пальцы полусогнуты
    sl = _shoulder(arm, ".L")
    ik_arm(arm, ".L", sl + Vector((-0.12, -0.20, -0.12)), Vector((0.6, 0.2, -1.0)))
    R.aim_bone(arm, "hand.L", Vector((-0.55, -0.55, 0.62)))
    R.curl_fingers(arm, ".L", 30, thumb_deg=14)
    PS.settle_on_floor(arm)


def pose_bedside(arm):
    """Карточка 23: на коленях у кровати, предплечья на краю, глаза на уровне постели."""
    R.reset_pose(arm)
    PS._move_hips(arm, (0.0, 0.02, -0.40))
    for side, sfx in ((1, ".L"), (-1, ".R")):
        R.aim_bone(arm, "thigh" + sfx, _s(side, 0.04, -0.12, -1.0))
        R.aim_bone(arm, "shin" + sfx, _s(side, 0.0, 1.0, 0.06))
        R.aim_bone(arm, "foot" + sfx, _s(side, 0.0, 0.25, -1.0))
        R.aim_bone(arm, "toe" + sfx, _s(side, 0.0, 1.0, -0.05))
    PS.settle_on_floor(arm)
    # корпус склонён к кровати: локти на краю постели (~0.57 над полом),
    # предплечья горизонтально, накрест; голова опущена на руки — глаза
    # на уровне постели
    R.rotate_bone(arm, "spine", (1, 0, 0), 24)
    R.rotate_bone(arm, "chest", (1, 0, 0), 18)
    R.rotate_bone(arm, "upper_chest", (1, 0, 0), 8)
    R.rotate_bone(arm, "neck", (1, 0, 0), 6)
    R.rotate_bone(arm, "head", (1, 0, 0), -6)
    R.rotate_bone(arm, "head", (0, 1, 0), 16)
    for side, sfx in ((1, ".L"), (-1, ".R")):
        sh = _shoulder(arm, sfx)
        elbow = Vector((0.150 * side, sh.y - 0.245, 0.590))
        R.aim_bone(arm, "upper_arm" + sfx, elbow - sh)
        d = _s(side, -0.78, -0.62, -0.02)
        R.aim_bone(arm, "forearm" + sfx, d)
        palm_down(arm, sfx, d)
        R.curl_fingers(arm, sfx, 16, thumb_deg=6)


def pose_dig(arm):
    """Карточка 33: копает: ноги врозь, колени согнуты, лопата перед собой."""
    import kz_props as PR
    R.reset_pose(arm)
    PS._move_hips(arm, (0.0, 0.04, -0.07))
    R.rotate_bone(arm, "hips", (1, 0, 0), 14)
    R.aim_bone(arm, "thigh.L", Vector((0.16, -0.40, -0.92)))
    R.aim_bone(arm, "shin.L", Vector((0.06, 0.18, -1.0)))
    R.aim_bone(arm, "foot.L", Vector((0.05, -1.0, -0.35)))
    R.aim_bone(arm, "thigh.R", Vector((-0.14, 0.12, -1.0)))
    R.aim_bone(arm, "shin.R", Vector((-0.04, 0.30, -1.0)))
    R.aim_bone(arm, "foot.R", Vector((-0.10, -1.0, -0.55)))
    PS.settle_on_floor(arm)
    R.rotate_bone(arm, "spine", (1, 0, 0), 16)
    R.rotate_bone(arm, "chest", (1, 0, 0), 10)
    R.rotate_bone(arm, "upper_chest", (0, 0, 1), 10)
    R.rotate_bone(arm, "head", (1, 0, 0), 10)
    top, bottom = PR.shovel_line()
    axis = (bottom - top).normalized()
    # правая — у верха черенка, хват сверху; левая — ниже, сколько достаёт
    place_grip(arm, ".R", top + axis * 0.05, -axis, Vector((0.25, -0.6, -0.75)),
               Vector((-0.8, 0.3, -0.4)), radius=0.016)
    sl = _shoulder(arm, ".L")
    best = 0.18
    for k in range(18, 60):
        t = k / 100.0
        p = top + (bottom - top) * t
        if (p - sl).length <= 0.47:
            best = t
    place_grip(arm, ".L", top + (bottom - top) * best, -axis, Vector((-0.45, -0.55, -0.70)),
               Vector((0.8, 0.2, -0.6)), radius=0.016)


def pose_carry(arm):
    """Карточка 33: несёт ящик за ручку правой рукой, корпус отклонён влево."""
    R.reset_pose(arm)
    PS._arms_down(arm, spread=0.20)
    R.rotate_bone(arm, "hips", (0, 1, 0), 3)
    R.rotate_bone(arm, "spine", (0, 1, 0), 4)
    R.rotate_bone(arm, "chest", (0, 1, 0), 3)
    R.rotate_bone(arm, "head", (0, 1, 0), -4)
    R.rotate_bone(arm, "head", (0, 0, 1), -6)
    # левая рука чуть отведена — противовес
    R.aim_bone(arm, "upper_arm.L", Vector((0.40, 0.0, -1.0)))
    R.aim_bone(arm, "forearm.L", Vector((0.42, -0.12, -1.0)))
    R.aim_bone(arm, "hand.L", Vector((0.35, -0.10, -1.0)))
    sr = _shoulder(arm, ".R")
    place_grip(arm, ".R", Vector((sr.x - 0.135, sr.y - 0.02, 0.72)), (0, -1, 0),
               Vector((-0.12, 0.0, -1.0)), Vector((-0.3, 1.0, 0.0)), radius=0.009)
    PS.settle_on_floor(arm)


def pose_radio(arm):
    """Карточка 28: говорит по рации — тангента у губ в правой руке."""
    R.reset_pose(arm)
    PS._arms_down(arm, spread=0.20)
    R.rotate_bone(arm, "hips", (0, 1, 0), 2.0)
    R.rotate_bone(arm, "head", (1, 0, 0), 8)
    R.rotate_bone(arm, "head", (0, 0, 1), -6)
    mouth = _head_point(arm, (-0.022, -0.130, 1.402))
    place_grip(arm, ".R", mouth + Vector((-0.010, 0.010, -0.045)), (0.15, 0.0, 1.0),
               Vector((0.55, -0.45, 0.30)), Vector((-0.6, 0.3, -1.0)), radius=0.016, curl=62, thumb=30)


def pose_phone(arm):
    """Карточка 39: телефонная трубка у правого уха, голова чуть склонена к ней."""
    import kz_props as PR
    R.reset_pose(arm)
    PS._arms_down(arm, spread=0.20)
    R.rotate_bone(arm, "hips", (0, 1, 0), 2.0)
    R.rotate_bone(arm, "head", (0, 1, 0), -8)
    R.rotate_bone(arm, "head", (1, 0, 0), 5)
    ear, mouth = PR.handset_targets(arm)
    axis = (ear - mouth).normalized()
    center = ear + (mouth - ear) * 0.50 + PR.handset_outward(arm) * 0.036
    # локоть внизу перед грудью
    # кисть — пальцами вверх-назад, запястье впереди под подбородком
    place_grip(arm, ".R", center, axis, Vector((0.35, 0.45, 0.82)),
               Vector((-0.75, -0.30, -0.60)), radius=0.014, curl=64, thumb=36)
    # левая рука свободно опущена (как в Pose_Stand — задана в _arms_down выше)


def pose_road(arm):
    """Карточка 18: ночная дорога — шаг левой вперёд, фонарь вперёд, левая рука вытянута."""
    R.reset_pose(arm)
    R.aim_bone(arm, "thigh.L", Vector((0.04, -0.30, -1.0)))
    R.aim_bone(arm, "shin.L", Vector((0.0, -0.05, -1.0)))
    R.aim_bone(arm, "foot.L", Vector((0.0, -1.0, -0.40)))
    R.aim_bone(arm, "thigh.R", Vector((-0.03, 0.24, -1.0)))
    R.aim_bone(arm, "shin.R", Vector((-0.01, 0.40, -1.0)))
    R.aim_bone(arm, "foot.R", Vector((0.0, -0.90, -0.55)))
    PS.settle_on_floor(arm)
    R.rotate_bone(arm, "spine", (1, 0, 0), 5)
    R.rotate_bone(arm, "upper_chest", (0, 0, 1), -6)
    R.rotate_bone(arm, "head", (1, 0, 0), 4)
    sr = _shoulder(arm, ".R")
    # фонарь — у груди справа, луч вперёд и чуть вниз
    place_grip(arm, ".R", sr + Vector((0.02, -0.33, -0.22)), (0.0, -0.85, -0.25),
               Vector((0.15, -0.45, -0.85)), Vector((-0.6, 0.2, -0.9)), radius=0.017)
    # левая вытянута вперёд, ладонь раскрыта
    sl = _shoulder(arm, ".L")
    ik_arm(arm, ".L", sl + Vector((-0.06, -0.47, -0.08)), Vector((0.5, 0.0, -1.0)))
    palm_down(arm, ".L", Vector((-0.08, -1.0, 0.05)))
    R.rotate_bone(arm, "hand.L", Vector((-0.08, -1.0, 0.05)), 35)  # ладонь чуть к дороге
    R.curl_fingers(arm, ".L", 8, thumb_deg=4)


POSES = {
    "Pose_Console": pose_console,
    "Pose_Listen": pose_listen,
    "Pose_Bedside": pose_bedside,
    "Pose_Dig": pose_dig,
    "Pose_Carry": pose_carry,
    "Pose_Radio": pose_radio,
    "Pose_Phone": pose_phone,
    "Pose_Road": pose_road,
}
