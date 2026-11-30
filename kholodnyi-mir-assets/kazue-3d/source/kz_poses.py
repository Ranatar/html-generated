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
  Idle_Breath  — дыхание стоя (цикл 4 с).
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
    _arms_down(arm)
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
    _record_breath(arm)
    R.reset_pose(arm)


POSE_BUILDERS = {
    "Pose_A": R.reset_pose,
    "Pose_Stand": pose_stand,
    "Pose_Kneel": pose_kneel,
    "Pose_Window": pose_window,
    "Pose_Draw": pose_draw,
}
