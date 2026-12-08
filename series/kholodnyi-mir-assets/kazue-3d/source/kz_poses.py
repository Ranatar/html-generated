"""
Позы Кадзуэ. Каждая поза — действие Blender из одного ключа (кадр 1),
в glTF становится отдельной анимацией с тем же именем.

Позы по кадрам раскадровки:
  Pose_A       — исходная A-поза (как смоделирована);
  Pose_Stand   — стоит, руки опущены;
  Pose_Kneel   — кадр 06 «Ливень»: на коленях у кабельного канала,
                 рука в перчатке на краю, голова повёрнута назад;
  Pose_Window  — кадр 07 «Старт из диспетчерской»: подалась к окну,
                 руки на подоконнике, взгляд вверх;
  Pose_Draw    — кадр 04 «Ночная столовая»: наклон над чертежом,
                 правая рука с карандашом, левая придерживает лист;
  Idle_Breath  — дыхание стоя (цикл 4 с);
  Pose_Sit     — кадр 04: сидит за столом, предплечья на столешнице;
  Pose_Hide    — наклон, чтобы спрятать вещь: колени согнуты, руки у пола,
                 взгляд через плечо;
  Pose_Door    — сцена 24 «Кадзуэ за дверью»: приоткрывает дверь правой рукой,
                 заглядывает в щель, подавшись вперёд и вбок;
  Swim_Crawl   — плавание кролем (цикл 1,5 с): гребок, поворот корпуса,
                 работа ног, вдох в сторону.

Позы с реквизитом (Pose_Console, Pose_Listen, Pose_Bedside, Pose_Dig,
Pose_Carry, Pose_Radio, Pose_Phone, Pose_Road) — в kz_poses_more.
"""

import math

import bpy
from mathutils import Vector

import kz_rig as R


def _s(side, x, y, z):
    """Вектор с отражением по X для стороны side."""
    return Vector((x * side, y, z))


def _arms_down(arm, spread=0.12, elbow_forward=0.14):
    for side, sfx in ((1, ".L"), (-1, ".R")):
        R.aim_bone(arm, "upper_arm" + sfx, _s(side, spread, 0.015, -1.0), twist_deg=0)
        R.aim_bone(arm, "forearm" + sfx, _s(side, spread * 0.4, -elbow_forward, -1.0))
        R.aim_bone(arm, "hand" + sfx, _s(side, spread * 0.25, -elbow_forward * 0.5, -1.0))
        R.curl_fingers(arm, sfx, 14, thumb_deg=6)


def pose_stand(arm):
    R.reset_pose(arm)
    # руки чуть отведены: кисти не касаются бёдер и не входят в широкие вещи
    _arms_down(arm, spread=0.20)
    # лёгкая опора на правую ногу
    R.rotate_bone(arm, "hips", (0, 1, 0), 2.0)
    R.rotate_bone(arm, "spine", (0, 1, 0), -2.5)
    R.rotate_bone(arm, "head", (0, 0, 1), 4.0)


def pose_kneel(arm):
    """Кадр 06: стоит на коленях, опираясь левой рукой, обернулась назад."""
    R.reset_pose(arm)
    hips = arm.pose.bones["hips"]
    # таз опускается на высоту стоящих на коленях бёдер
    hips.location = (0.0, 0.0, 0.0)
    R._update()
    m = hips.matrix.copy()
    m.translation = m.translation + Vector((0.0, 0.10, -0.40))
    hips.matrix = m
    R._update()
    R.rotate_bone(arm, "hips", (1, 0, 0), 6)
    for side, sfx in ((1, ".L"), (-1, ".R")):
        R.aim_bone(arm, "thigh" + sfx, _s(side, 0.05, -0.30, -1.0))
        # голени назад и чуть вверх, стопы стоят на подогнутых пальцах:
        # голеностоп остаётся близко к естественному углу
        R.aim_bone(arm, "shin" + sfx, _s(side, 0.02, 1.0, 0.16))
        R.aim_bone(arm, "foot" + sfx, _s(side, 0.0, -0.20, -1.0))
        R.aim_bone(arm, "toe" + sfx, _s(side, 0.0, -1.0, -0.05))
    # корпус подаётся вперёд к краю канала
    R.rotate_bone(arm, "spine", (1, 0, 0), 16)
    R.rotate_bone(arm, "chest", (1, 0, 0), 10)
    R.rotate_bone(arm, "upper_chest", (0, 0, 1), -14)
    # голова и шея — назад через правое плечо, к Циури
    R.rotate_bone(arm, "neck", (0, 0, 1), -22)
    R.rotate_bone(arm, "head", (0, 0, 1), -22)
    R.rotate_bone(arm, "head", (1, 0, 0), -8)
    # левая рука упирается в край, правая — тоже вперёд, ладонью вниз
    R.aim_bone(arm, "upper_arm.L", Vector((0.25, -0.55, -0.8)))
    R.aim_bone(arm, "forearm.L", Vector((0.05, -0.5, -0.85)))
    R.aim_bone(arm, "hand.L", Vector((0.0, -1.0, -0.15)), twist_deg=-70)
    R.aim_bone(arm, "upper_arm.R", Vector((-0.2, -0.5, -0.85)))
    R.aim_bone(arm, "forearm.R", Vector((0.0, -0.55, -0.83)))
    R.aim_bone(arm, "hand.R", Vector((0.05, -1.0, -0.2)), twist_deg=70)
    R.curl_fingers(arm, ".L", 8, thumb_deg=4)
    R.curl_fingers(arm, ".R", 10, thumb_deg=4)
    settle_on_floor(arm)


def settle_on_floor(arm):
    """Опускает или поднимает таз так, чтобы нижняя точка тела легла на пол."""
    parts = [o for o in bpy.data.objects if o.type == "MESH" and o.name.startswith("Body_")]
    if not parts:
        return
    R._update()
    dg = bpy.context.evaluated_depsgraph_get()
    zmin = min(min((o.matrix_world @ v.co).z for v in o.evaluated_get(dg).to_mesh().vertices)
               for o in parts)
    hips = arm.pose.bones["hips"]
    m = hips.matrix.copy()
    m.translation = m.translation - Vector((0.0, 0.0, zmin))
    hips.matrix = m
    R._update()


def pose_window(arm):
    """Кадр 07: подалась вперёд к наклонному окну, взгляд вверх на ракету."""
    R.reset_pose(arm)
    R.rotate_bone(arm, "spine", (1, 0, 0), 10)
    R.rotate_bone(arm, "chest", (1, 0, 0), 8)
    R.rotate_bone(arm, "neck", (1, 0, 0), -14)
    R.rotate_bone(arm, "head", (1, 0, 0), -18)
    for side, sfx in ((1, ".L"), (-1, ".R")):
        R.aim_bone(arm, "upper_arm" + sfx, _s(side, 0.25, -0.55, -0.80))
        R.aim_bone(arm, "forearm" + sfx, _s(side, -0.55, -0.80, 0.05))
        R.aim_bone(arm, "hand" + sfx, _s(side, -0.45, -0.85, -0.25))
        R.curl_fingers(arm, sfx, 22, thumb_deg=10)


def pose_draw(arm):
    """Кадр 04: склонилась над чертежом, правая рука ведёт карандаш."""
    R.reset_pose(arm)
    R.rotate_bone(arm, "spine", (1, 0, 0), 14)
    R.rotate_bone(arm, "chest", (1, 0, 0), 12)
    R.rotate_bone(arm, "neck", (1, 0, 0), 10)
    R.rotate_bone(arm, "head", (1, 0, 0), 14)
    R.rotate_bone(arm, "head", (0, 1, 0), 5)
    R.aim_bone(arm, "upper_arm.R", Vector((-0.30, -0.45, -0.84)))
    R.aim_bone(arm, "forearm.R", Vector((0.35, -0.93, -0.12)))
    R.aim_bone(arm, "hand.R", Vector((0.30, -0.90, -0.30)), twist_deg=40)
    R.curl_fingers(arm, ".R", 34, thumb_deg=18)
    R.aim_bone(arm, "upper_arm.L", Vector((0.32, -0.40, -0.86)))
    R.aim_bone(arm, "forearm.L", Vector((-0.30, -0.95, -0.10)))
    R.aim_bone(arm, "hand.L", Vector((-0.35, -0.92, -0.18)), twist_deg=-60)
    R.curl_fingers(arm, ".L", 8, thumb_deg=4)


def _move_hips(arm, offset):
    hips = arm.pose.bones["hips"]
    R._update()
    m = hips.matrix.copy()
    m.translation = m.translation + Vector(offset)
    hips.matrix = m
    R._update()


def pose_sit(arm):
    """Кадр 04: сидит на стуле высотой ~46 см, предплечья на столе перед собой."""
    R.reset_pose(arm)
    _move_hips(arm, (0.0, 0.03, -0.40))
    for side, sfx in ((1, ".L"), (-1, ".R")):
        R.aim_bone(arm, "thigh" + sfx, _s(side, 0.06, -1.0, 0.02))
        R.aim_bone(arm, "shin" + sfx, _s(side, 0.02, 0.10, -1.0))
        R.aim_bone(arm, "foot" + sfx, _s(side, 0.0, -1.0, -0.45))
    R.rotate_bone(arm, "spine", (1, 0, 0), 10)
    R.rotate_bone(arm, "chest", (1, 0, 0), 6)
    R.rotate_bone(arm, "head", (1, 0, 0), 12)
    for side, sfx in ((1, ".L"), (-1, ".R")):
        R.aim_bone(arm, "upper_arm" + sfx, _s(side, 0.20, -0.45, -0.87))
        R.aim_bone(arm, "forearm" + sfx, _s(side, -0.45, -0.89, 0.02))
        R.aim_bone(arm, "hand" + sfx, _s(side, -0.30, -0.95, -0.05))
        R.curl_fingers(arm, sfx, 18, thumb_deg=8)
    settle_on_floor(arm)


def pose_hide(arm):
    """Наклон, чтобы спрятать вещь у пола; колени согнуты, оглядывается через плечо."""
    R.reset_pose(arm)
    _move_hips(arm, (0.0, 0.08, -0.12))
    R.rotate_bone(arm, "hips", (1, 0, 0), 30)
    R.rotate_bone(arm, "spine", (1, 0, 0), 20)
    R.rotate_bone(arm, "chest", (1, 0, 0), 12)
    for side, sfx in ((1, ".L"), (-1, ".R")):
        R.aim_bone(arm, "thigh" + sfx, _s(side, 0.10, -0.55, -0.83))
        R.aim_bone(arm, "shin" + sfx, _s(side, 0.02, 0.35, -0.94))
        R.aim_bone(arm, "foot" + sfx, _s(side, 0.04, -0.85, -0.53))
    # руки опускают вещь к полу перед собой
    for side, sfx in ((1, ".L"), (-1, ".R")):
        R.aim_bone(arm, "upper_arm" + sfx, _s(side, 0.18, -0.40, -0.90))
        R.aim_bone(arm, "forearm" + sfx, _s(side, -0.05, -0.30, -0.95))
        R.aim_bone(arm, "hand" + sfx, _s(side, -0.10, -0.40, -0.91), twist_deg=-40 * side)
        R.curl_fingers(arm, sfx, 28, thumb_deg=12)
    # оглядывается назад через левое плечо
    R.rotate_bone(arm, "upper_chest", (0, 0, 1), 14)
    R.rotate_bone(arm, "neck", (0, 0, 1), 28)
    R.rotate_bone(arm, "head", (0, 0, 1), 26)
    R.rotate_bone(arm, "head", (1, 0, 0), -22)
    settle_on_floor(arm)


def pose_door(arm):
    """Сцена 24: приоткрывает дверь и заглядывает, подавшись вправо и вперёд."""
    R.reset_pose(arm)
    # вес на левой ноге, правая чуть отставлена
    R.rotate_bone(arm, "hips", (0, 1, 0), 3)
    R.aim_bone(arm, "thigh.R", Vector((-0.08, 0.16, -1.0)))
    R.aim_bone(arm, "shin.R", Vector((-0.02, 0.20, -1.0)))
    R.aim_bone(arm, "thigh.L", Vector((0.04, -0.04, -1.0)))
    # корпус подаётся вперёд и вправо, к щели
    R.rotate_bone(arm, "spine", (1, 0, 0), 9)
    R.rotate_bone(arm, "spine", (0, 1, 0), -7)
    R.rotate_bone(arm, "chest", (0, 1, 0), -6)
    R.rotate_bone(arm, "neck", (0, 1, 0), -10)
    R.rotate_bone(arm, "head", (0, 1, 0), -12)
    R.rotate_bone(arm, "head", (0, 0, 1), -10)
    R.rotate_bone(arm, "head", (1, 0, 0), 6)
    # правая рука тянет край двери на уровне груди
    R.aim_bone(arm, "upper_arm.R", Vector((-0.25, -0.86, -0.44)))
    R.aim_bone(arm, "forearm.R", Vector((0.05, -0.99, 0.06)))
    R.aim_bone(arm, "hand.R", Vector((0.10, -0.99, 0.04)), twist_deg=70)
    R.curl_fingers(arm, ".R", 48, thumb_deg=20)
    # левая рука опущена и чуть согнута — вся опора на правой руке у двери
    R.aim_bone(arm, "upper_arm.L", Vector((0.20, -0.10, -1.0)))
    R.aim_bone(arm, "forearm.L", Vector((0.05, -0.45, -0.89)))
    R.aim_bone(arm, "hand.L", Vector((0.0, -0.40, -0.92)))
    R.curl_fingers(arm, ".L", 20, thumb_deg=8)


# --- плавание кролем ---------------------------------------------------------

def _blend_dirs(keys, phase):
    """Направление по фазе 0..2π: линейно между четырьмя опорными (через каждые π/2)."""
    q = (phase % (2 * math.pi)) / (math.pi / 2)
    i = int(q) % 4
    t = q - int(q)
    a, b = Vector(keys[i]), Vector(keys[(i + 1) % 4])
    return (a * (1 - t) + b * t).normalized()


# опорные направления плеча и предплечья (для левой руки; правая — зеркально)
_SWIM_UPPER = [(0.12, -1.0, 0.00), (0.15, -0.25, -1.0), (0.25, 1.0, -0.15), (0.75, 0.05, 0.55)]
_SWIM_FORE = [(0.10, -1.0, 0.02), (0.05, 0.30, -1.0), (0.20, 1.0, 0.05), (0.10, -0.45, -0.60)]


def pose_swim(arm, phase=0.0):
    """Плавание кролем в фазе phase (0..2π) левой руки; тело лежит лицом вниз."""
    R.reset_pose(arm)
    # тело горизонтально: таз повёрнут вперёд на 90°; высота такая, чтобы
    # гребущая рука не уходила ниже нуля (пола в этой позе просмотрщик не рисует)
    R.rotate_bone(arm, "hips", (1, 0, 0), 90)
    _move_hips(arm, (0.0, 0.0, -0.12))
    # поворот корпуса вокруг его оси — к гребущей руке
    R.rotate_bone(arm, "spine", (0, 1, 0), 22 * math.sin(phase))
    R.rotate_bone(arm, "chest", (0, 1, 0), 10 * math.sin(phase))
    for side, sfx, ph in ((1, ".L", phase), (-1, ".R", phase + math.pi)):
        up = _blend_dirs(_SWIM_UPPER, ph)
        fo = _blend_dirs(_SWIM_FORE, ph)
        R.aim_bone(arm, "upper_arm" + sfx, _s(side, up.x, up.y, up.z))
        R.aim_bone(arm, "forearm" + sfx, _s(side, fo.x, fo.y, fo.z))
        R.aim_bone(arm, "hand" + sfx, _s(side, fo.x * 0.8, fo.y, fo.z - 0.15))
        R.curl_fingers(arm, sfx, 10, thumb_deg=4)
        # ноги: шесть ударов за цикл, ноги в противофазе
        kick = 0.16 * math.sin(3 * phase + (0 if side > 0 else math.pi))
        R.aim_bone(arm, "thigh" + sfx, _s(side, 0.05, 1.0, kick))
        R.aim_bone(arm, "shin" + sfx, _s(side, 0.03, 1.0, kick * 1.6 - 0.06))
        R.aim_bone(arm, "foot" + sfx, _s(side, 0.0, 1.0, -0.75))
    # вдох в сторону правой руки, когда она проносится над водой
    breath = max(0.0, math.sin(phase + math.pi / 2)) ** 2
    R.rotate_bone(arm, "neck", (0, 1, 0), -35 * breath)
    R.rotate_bone(arm, "head", (0, 1, 0), -30 * breath)
    R.rotate_bone(arm, "head", (1, 0, 0), -12)


def _record_swim(arm, steps=8, period_frames=36):
    act = R.new_action(arm, "Swim_Crawl")
    for i in range(steps + 1):
        phase = 2 * math.pi * i / steps
        pose_swim(arm, phase)
        R.key_pose(arm, 1 + round(period_frames * i / steps))
    R.stash_action(arm, act)
    return act


def _record(arm, name, builder, frames=(1,)):
    act = R.new_action(arm, name)
    builder(arm)
    for f in frames:
        R.key_pose(arm, f)
    R.stash_action(arm, act)
    return act


def _record_breath(arm):
    act = R.new_action(arm, "Idle_Breath")
    fps = bpy.context.scene.render.fps
    period = 4 * fps
    for i, phase in enumerate((0.0, 0.5, 1.0)):
        pose_stand(arm)
        amount = math.sin(phase * math.pi)  # 0 → 1 → 0
        R.rotate_bone(arm, "chest", (1, 0, 0), -1.4 * amount)
        R.rotate_bone(arm, "upper_chest", (1, 0, 0), -1.0 * amount)
        R.rotate_bone(arm, "head", (1, 0, 0), 2.0 * amount)
        for sfx in (".L", ".R"):
            R.rotate_bone(arm, "shoulder" + sfx, (0, 1, 0), (1.5 if sfx == ".L" else -1.5) * amount)
        R.key_pose(arm, 1 + int(round(phase * period)))
    R.stash_action(arm, act)
    return act


def record_all(arm):
    bpy.context.scene.render.fps = 24
    _record(arm, "Pose_A", R.reset_pose)
    _record(arm, "Pose_Stand", pose_stand)
    _record(arm, "Pose_Kneel", pose_kneel)
    _record(arm, "Pose_Window", pose_window)
    _record(arm, "Pose_Draw", pose_draw)
    _record(arm, "Pose_Sit", pose_sit)
    _record(arm, "Pose_Hide", pose_hide)
    _record(arm, "Pose_Door", pose_door)
    _record_breath(arm)
    _record_swim(arm)
    for name, builder in _MORE.POSES.items():
        _record(arm, name, builder)
    R.reset_pose(arm)


def _with_half_joints(builder):
    """Поза + полусуставы (для проверок, превью и экспорта по POSE_BUILDERS)."""
    def wrapped(arm, *args, **kwargs):
        builder(arm, *args, **kwargs)
        R.update_half_joints(arm)
    wrapped.__name__ = builder.__name__
    return wrapped


POSE_BUILDERS = {
    "Pose_A": R.reset_pose,
    "Pose_Stand": pose_stand,
    "Pose_Kneel": pose_kneel,
    "Pose_Window": pose_window,
    "Pose_Draw": pose_draw,
    "Pose_Sit": pose_sit,
    "Pose_Hide": pose_hide,
    "Pose_Door": pose_door,
    "Swim_Crawl": pose_swim,
}

# позы с реквизитом — в отдельном модуле (он сам использует этот)
import kz_poses_more as _MORE  # noqa: E402

POSE_BUILDERS.update(_MORE.POSES)
POSE_BUILDERS = {name: _with_half_joints(fn) for name, fn in POSE_BUILDERS.items()}

# Для проверки совместимости: циклы — по нескольким фазам
LOOP_SAMPLES = {
    "Swim_Crawl": [_with_half_joints(lambda arm, k=k: pose_swim(arm, 2 * math.pi * k / 4)) for k in range(4)],
    "Idle_Breath": [POSE_BUILDERS["Pose_Stand"]],
}
