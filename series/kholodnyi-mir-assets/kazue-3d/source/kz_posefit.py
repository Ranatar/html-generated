"""
Совместимость вещей с позами («позоспецифичность»).

Для каждой вещи из манифеста и каждой позы (у циклов — в нескольких фазах)
измеряется:
  - проступание видимого тела сквозь вещь: вершины частей тела, которые эта вещь
    не скрывает (и волос — для головного убора), вышедшие наружу сквозь ткань;
  - растяжение и сжатие ткани: длины рёбер вещи в позе против покоя
    (0,5 и 99,5 процентили) — сравниваются с растяжением тела под вещью в той
    же позе (тело само деформируется в сгибах — это не вина вещи);
  - уход под пол.
Поверх измерений — смысловые правила (например, плавают только в купальнике).

Результат: docs/pose_fit.json (все числа) и списки допустимых поз с причинами
отказа для outfits.json (поля garments[].poses и garments[].poseNotes).
"""

import json
import os

import numpy as np
import bpy
from mathutils import Vector

from mathutils.bvhtree import BVHTree

import kz_check as K
import kz_manifest as MF
import kz_poses as PS
import kz_rig as R


# Пороги: вещь не подходит к позе, если
POKE_LIMIT = 30          # видимое тело проступает больше чем в стольких вершинах,
POKE_DEPTH = 0.0015      # считая только проступания глубже 1,5 мм
STRETCH_RATIO = 1.30     # ткань растягивается сильнее тела под ней во столько раз
SQUASH_RATIO = 1.30      # ткань сминается сильнее тела под ней во столько раз
FLOOR_LIMIT = -0.010     # вещь ниже пола, м (не проверяется в позах без пола)
COVER_DIST = 0.035       # часть тела «под вещью», если её вершины ближе этого к ткани
COVER_SHARE = 0.10       # ... хотя бы у такой доли вершин

# Смысловые правила: в позе допустимы только перечисленные вещи
SEMANTIC_ONLY = {
    "swim": {
        "allowed": ["bikini_top", "bikini_bottom"],
        "reason": "в воде — только купальник или бельё",
    },
}


def _samples(clip):
    if clip in PS.LOOP_SAMPLES:
        return PS.LOOP_SAMPLES[clip]
    return [PS.POSE_BUILDERS[clip]]


def _eval_many(names):
    return {n: K.evaluated(bpy.data.objects[n]) for n in names if n in bpy.data.objects}


def _bbox_filter(inner, outer_v, margin=0.02):
    v, n, f = inner
    lo = outer_v.min(axis=0) - margin
    hi = outer_v.max(axis=0) + margin
    keep = np.all((v >= lo) & (v <= hi), axis=1)
    return v[keep], n[keep], f


MIN_EDGE = 0.003  # рёбра короче 3 мм (кромка толщины ткани) в растяжении не учитываются


def _strain(rest_v, posed_v, faces):
    """
    0,5 и 99,5 процентили отношения длин рёбер (поза / покой).
    Короткие рёбра кромки толщины не учитываются: миллиметровый сдвиг даёт на них
    огромное «растяжение», которого на глаз не видно.
    """
    edges = set()
    for f in faces:
        for i in range(len(f)):
            a, b = f[i], f[(i + 1) % len(f)]
            edges.add((min(a, b), max(a, b)))
    e = np.array(list(edges))
    l0 = np.linalg.norm(rest_v[e[:, 0]] - rest_v[e[:, 1]], axis=1)
    l1 = np.linalg.norm(posed_v[e[:, 0]] - posed_v[e[:, 1]], axis=1)
    keep = l0 > MIN_EDGE
    if keep.sum() < 20:  # мелкие детали (жемчуг) — все рёбра
        keep = l0 > 1e-6
    r = l1[keep] / l0[keep]
    return float(np.percentile(r, 0.5)), float(np.percentile(r, 99.5))


def _covered_parts(rest_body, rest_garment_meshes):
    """Части тела, над которыми лежит вещь (в покое)."""
    covered = set()
    for v, n, f in rest_garment_meshes:
        tree = K.bvh_of(v, f)
        for part, (pv, pn, pf) in rest_body.items():
            near = 0
            step = max(1, len(pv) // 400)
            sample = pv[::step]
            for p in sample:
                hit = tree.find_nearest(Vector(p), COVER_DIST)
                if hit[0] is not None:
                    near += 1
            if near >= COVER_SHARE * len(sample):
                covered.add(part)
    return covered


def analyse(arm, out_path=None):
    garments = MF.GARMENTS + MF.EXTRA_GARMENTS + MF.STORY_GARMENTS
    body_parts = [o.name for o in K.body_objects()]
    garment_meshes = sorted({m for g in garments for m in g["meshes"]})
    names = body_parts + garment_meshes + ["Hair"]

    for col in bpy.data.collections:
        col.hide_viewport = False
    if arm.animation_data:
        arm.animation_data.action = None

    R.reset_pose(arm)
    rest = _eval_many(garment_meshes)
    rest_body = _eval_many(body_parts)
    covered = {g["id"]: _covered_parts(rest_body, [rest[m] for m in g["meshes"] if m in rest])
               for g in garments}

    results = {g["id"]: {} for g in garments}
    for pose in MF.POSES:
        pid, clip = pose["id"], pose["clip"]
        worst = {g["id"]: {"poke": 0, "lo": 9.0, "hi": 0.0, "floor": 9.0,
                           "body_lo": 9.0, "body_hi": 0.0} for g in garments}
        for builder in _samples(clip):
            builder(arm)
            bpy.context.view_layer.update()
            ev = _eval_many(names)
            body_strain = {p: _strain(rest_body[p][0], ev[p][0], rest_body[p][2]) for p in body_parts}
            for g in garments:
                hides = set(g["hides"]) | set(MF.ALWAYS_HIDDEN_FOR_CHECK)
                folded = MF.FOLDED_ELBOW_POSES.get(pid, [])
                inner = [p for p in body_parts
                         if p not in hides and p not in MF.SKIP_FOR_CHECK and p not in folded]
                if any(m.startswith("Hat") for m in g["meshes"]):
                    inner.append("Hair")
                w = worst[g["id"]]
                for m in g["meshes"]:
                    if m not in ev:
                        continue
                    outer = ev[m]
                    for part in inner:
                        sub = _bbox_filter(ev[part], outer[0])
                        if len(sub[0]) == 0:
                            continue
                        c, _ = K.poke_through(sub, outer, min_depth=POKE_DEPTH)
                        w["poke"] += c
                    lo, hi = _strain(rest[m][0], outer[0], rest[m][2])
                    w["lo"] = min(w["lo"], lo)
                    w["hi"] = max(w["hi"], hi)
                    w["floor"] = min(w["floor"], float(outer[0][:, 2].min()))
                for part in covered[g["id"]]:
                    lo, hi = body_strain[part]
                    w["body_lo"] = min(w["body_lo"], lo)
                    w["body_hi"] = max(w["body_hi"], hi)
        for gid, w in worst.items():
            results[gid][pid] = w
    R.reset_pose(arm)

    allowed, notes = {}, {}
    for g in garments:
        gid = g["id"]
        allowed[gid], notes[gid] = [], {}
        for pose in MF.POSES:
            pid = pose["id"]
            w = results[gid][pid]
            reasons = []
            rule = SEMANTIC_ONLY.get(pid)
            if rule and gid not in rule["allowed"]:
                reasons.append(rule["reason"])
            if w["poke"] > POKE_LIMIT:
                reasons.append("сквозь вещь проступает тело (%d вершин)" % w["poke"])
            ref_hi = w["body_hi"] if w["body_hi"] > 0 else 1.0
            ref_lo = w["body_lo"] if w["body_lo"] < 9 else 1.0
            if w["hi"] > ref_hi * STRETCH_RATIO:
                reasons.append("ткань растягивается до %.0f%% длины (тело под ней — до %.0f%%)"
                               % (w["hi"] * 100, ref_hi * 100))
            if w["lo"] < ref_lo / SQUASH_RATIO:
                reasons.append("ткань сминается до %.0f%% длины (тело под ней — до %.0f%%)"
                               % (w["lo"] * 100, ref_lo * 100))
            if pose.get("floor", True) and w["floor"] < FLOOR_LIMIT:
                reasons.append("уходит под пол на %.0f мм" % (-w["floor"] * 1000))
            w["reasons"] = reasons
            if reasons:
                notes[gid][pid] = "; ".join(reasons)
            else:
                allowed[gid].append(pid)

    if out_path:
        os.makedirs(os.path.dirname(out_path), exist_ok=True)
        with open(out_path, "w", encoding="utf-8") as f:
            json.dump({
                "пороги": {
                    "проступание, вершин": POKE_LIMIT,
                    "сгиб локтя — не считаются": MF.FOLDED_ELBOW_POSES,
                    "проступание, мин. глубина, м": POKE_DEPTH,
                    "растяжение: во сколько раз сильнее тела под вещью": STRETCH_RATIO,
                    "сжатие: во сколько раз сильнее тела под вещью": SQUASH_RATIO,
                    "ниже пола, м": FLOOR_LIMIT,
                    "смысловые правила": SEMANTIC_ONLY,
                },
                "части тела под вещью": {k: sorted(v) for k, v in covered.items()},
                "замеры": results,
                "допустимые позы": allowed,
            }, f, ensure_ascii=False, indent=2, default=K._plain)
    return allowed, notes


if __name__ == "__main__":
    import sys
    bpy.ops.wm.open_mainfile(filepath=sys.argv[1])
    allowed, notes = analyse(bpy.data.objects["Kazue_Armature"], sys.argv[2])
    for gid, poses in allowed.items():
        print(gid, poses, notes.get(gid, {}))
