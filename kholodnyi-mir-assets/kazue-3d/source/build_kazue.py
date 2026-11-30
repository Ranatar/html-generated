"""
Сборка 3D-модели Кадзуэ Осанаи («Холодный мир») целиком.

Требуется Python 3.11+ с модулями bpy (Blender как модуль, 4.2+/5.x),
numpy, scipy, scikit-image, pillow:
    pip install bpy numpy scipy scikit-image pillow

Запуск из папки source/:
    python3 build_kazue.py            — полная сборка в ../model
    python3 build_kazue.py --preview  — плюс пробные рендеры в ../model/preview

Этапы:
  1. текстуры (kz_textures)              → model/textures/*.png
  2. поверхность тела из SDF (kz_sdf)    → build/body_raw.npz
  3. тело, скелет, автоматические веса   (kz_body, kz_rig)
  4. одежда — оболочки и детали          (kz_clothes)
  5. разбиение тела на части, лицо, волосы (kz_body, kz_face, kz_hair)
  6. материалы, позы                     (kz_materials, kz_poses)
  7. экспорт: glTF, FBX, OBJ, .blend, outfits.json (kz_export, kz_manifest)
"""

import os
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import bpy  # noqa: E402

import kz_params as P  # noqa: E402
import kz_sdf  # noqa: E402
import kz_textures  # noqa: E402
import kz_blender_util as U  # noqa: E402
import kz_body as B  # noqa: E402
import kz_rig as R  # noqa: E402
import kz_clothes as CL  # noqa: E402
import kz_clothes_more as CM  # noqa: E402
import kz_clothes_extra as CX  # noqa: E402
import kz_face as F  # noqa: E402
import kz_hair as H  # noqa: E402
import kz_materials as M  # noqa: E402
import kz_poses as PS  # noqa: E402
import kz_export as EX  # noqa: E402
import kz_manifest as MF  # noqa: E402
import kz_posefit as PF  # noqa: E402


ROOT = os.path.normpath(os.path.join(HERE, ".."))
MODEL_DIR = os.path.join(ROOT, "model")
TEXTURE_DIR = os.path.join(MODEL_DIR, "textures")
BUILD_DIR = os.path.join(HERE, "build")


def log(msg, t0=[time.time()]):
    print("[%6.1f c] %s" % (time.time() - t0[0], msg), flush=True)


def transfer_weights(obj, source):
    """Веса скелета на деталь одежды — с ближайшей точки поверхности source."""
    R.transfer_weights(obj, source)


def rebind_to_body(obj, body, smooth_repeat=3):
    """
    Веса вещи заново — по ближайшей точке тела в окончательном положении вершин.
    Оболочки снимаются с тела вместе с весами, но потом сглаживаются и
    отодвигаются, и вершина уходит от «своей» точки тела на сантиметры; если
    оставить унаследованные веса, слои разной толщины в позах расходятся.
    """
    for g in list(obj.vertex_groups):
        obj.vertex_groups.remove(g)
    R.transfer_weights(obj, body)
    if smooth_repeat:
        U.select_only(obj)
        bpy.ops.object.mode_set(mode="WEIGHT_PAINT")
        bpy.ops.object.vertex_group_smooth(group_select_mode="ALL", factor=0.5, repeat=smooth_repeat)
        bpy.ops.object.mode_set(mode="OBJECT")


def assemble(name, parts, materials, body, arm, collection, weight_source=None, rebind=True,
             weight_smooth=3):
    """
    Собирает одну сетку для манифеста из частей: у каждой части свой материал
    (materials — список имён по частям или одно имя на все).
    Оболочки уже несут веса (скопированы с тела). Деталям (воротник, карманы,
    пуговицы, ремень) веса переносятся с той оболочки, на которой они лежат, —
    иначе в позах деталь и ткань под ней расходятся на миллиметры.
    """
    if isinstance(materials, str):
        materials = [materials] * len(parts)
    if rebind:
        # все части вещи получают веса с тела по своему положению
        for obj in parts:
            for mod in list(obj.modifiers):
                obj.modifiers.remove(mod)
            if not obj.get("kz_weights_ready"):
                rebind_to_body(obj, body, smooth_repeat=weight_smooth)
    if weight_source is None:
        weight_source = parts[0] if len(parts[0].vertex_groups) else body
    for obj, mat_name in zip(parts, materials):
        obj.data.materials.clear()
        obj.data.materials.append(bpy.data.materials[mat_name])
        if len(obj.vertex_groups) == 0:
            transfer_weights(obj, weight_source)
        for mod in list(obj.modifiers):
            obj.modifiers.remove(mod)
        obj.parent = None
    main = parts[0]
    if len(parts) > 1:
        bpy.ops.object.select_all(action="DESELECT")
        for obj in parts:
            obj.select_set(True)
        bpy.context.view_layer.objects.active = main
        bpy.ops.object.join()
    main.name = name
    main.data.name = name
    for c in list(main.users_collection):
        c.objects.unlink(main)
    collection.objects.link(main)
    main.parent = arm
    mod = main.modifiers.new("Armature", "ARMATURE")
    mod.object = arm
    return main


def clean_weights(arm):
    """
    Оставляет у каждой вершины не больше 4 костей (предел glTF и многих движков)
    и нормализует сумму весов к 1 — одинаково для glTF, FBX и .blend.
    """
    deform = [b.name for b in arm.data.bones if b.use_deform]
    for obj in bpy.data.objects:
        if obj.type != "MESH" or not obj.vertex_groups:
            continue
        for g in list(obj.vertex_groups):
            if g.name not in deform:
                obj.vertex_groups.remove(g)
        U.select_only(obj)
        bpy.ops.object.mode_set(mode="WEIGHT_PAINT")
        bpy.ops.object.vertex_group_clean(group_select_mode="ALL", limit=0.002)
        bpy.ops.object.vertex_group_limit_total(group_select_mode="ALL", limit=4)
        bpy.ops.object.vertex_group_normalize_all(group_select_mode="ALL", lock_active=False)
        bpy.ops.object.mode_set(mode="OBJECT")


def build(preview=False):
    os.makedirs(TEXTURE_DIR, exist_ok=True)
    os.makedirs(BUILD_DIR, exist_ok=True)

    log("текстуры")
    kz_textures.build_all(TEXTURE_DIR)

    raw = os.path.join(BUILD_DIR, "body_raw.npz")
    log("поле расстояний тела")
    kz_sdf.build(raw)

    log("сцена Blender")
    U.reset_scene()
    root = U.get_collection("Kazue")
    cols = {}

    def col(name):
        if name not in cols:
            c = bpy.data.collections.new(name)
            root.children.link(c)
            cols[name] = c
        return cols[name]

    lib = M.build_library(TEXTURE_DIR)

    log("тело и скелет")
    body = B.import_body(raw, col("Body"))
    arm = R.build_armature(root)
    R.bind_auto(body, arm)
    regions = B.face_regions(body)
    log("полусуставы в тазу и плечах")
    R.add_half_joints(arm, body)
    info = CL.BodyInfo(body, regions)

    work = col("_work")
    log("одежда: бельё")
    meshes = {}
    for name, parts in CL.build_underwear(info, work).items():
        meshes[name] = assemble(name, parts, "Underwear", body, arm, col("Underwear"))

    log("одежда: рубашка")
    shirt = CL.build_shirt(info, work)
    meshes["Shirt"] = assemble("Shirt", shirt["Shirt"] + shirt["Shirt_Buttons"] + shirt["Shirt_Stitch"],
                               ["Shirt"] * len(shirt["Shirt"]) + ["Shirt_Buttons"] * len(shirt["Shirt_Buttons"])
                               + ["Stitch"] * len(shirt["Shirt_Stitch"]),
                               body, arm, col("Outfit_Shirt"))

    log("одежда: брюки, туфли")
    meshes["Trousers"] = assemble("Trousers", CL.build_trousers(info, work)["Trousers"],
                                  "Trousers", body, arm, col("Outfit_Trousers"))
    meshes["Shoes"] = assemble("Shoes", CL.build_shoes(info, work)["Shoes"], "Shoes",
                               body, arm, col("Outfit_Shoes"))

    log("одежда: комбинезон, нашивка, ремень")
    cov = CL.build_coverall(info, work)
    coverall_shell = cov["Coverall"][0]
    belt = CL.build_belt(coverall_shell, work)
    meshes["Coverall_Patch"] = assemble("Coverall_Patch", cov["Coverall_Patch"], "Coverall_Patch",
                                        body, arm, col("Outfit_Patch"),
                                        weight_source=coverall_shell)
    meshes["Belt"] = assemble("Belt", belt["Belt"] + belt["Belt_Buckle"],
                              ["Belt"] + ["Belt_Buckle"] * len(belt["Belt_Buckle"]),
                              body, arm, col("Outfit_Belt"), weight_source=coverall_shell)
    meshes["Coverall"] = assemble("Coverall", cov["Coverall"] + cov["Coverall_Buttons"] + cov["Coverall_Stitch"],
                                  ["Coverall"] * len(cov["Coverall"]) + ["Coverall_Buttons"] * len(cov["Coverall_Buttons"])
                                  + ["Stitch"] * len(cov["Coverall_Stitch"]),
                                  body, arm, col("Outfit_Coverall"))

    log("одежда: перчатки, ботинки")
    meshes["Gloves"] = assemble("Gloves", CL.build_gloves(info, work)["Gloves"], "Gloves",
                                body, arm, col("Outfit_Gloves"))
    meshes["Boots"] = assemble("Boots", CL.build_boots(info, work)["Boots"], "Boots",
                               body, arm, col("Outfit_Boots"))

    log("гардероб: приём")
    suit = CM.build_suit(info, work)
    meshes["Jacket"] = assemble("Jacket", suit["Jacket"] + suit["Jacket_Buttons"],
                                ["Jacket"] * len(suit["Jacket"]) + ["Jacket_Buttons"] * len(suit["Jacket_Buttons"]),
                                body, arm, col("Outfit_Jacket"))
    meshes["Skirt"] = assemble("Skirt", suit["Skirt"], "Skirt", body, arm, col("Outfit_Skirt"))
    meshes["Necklace"] = assemble("Necklace", CM.build_necklace(info, work)["Necklace"], "Necklace",
                                  body, arm, col("Outfit_Necklace"))

    log("гардероб: пляж")
    bikini = CM.build_bikini(info, work)
    meshes["Bikini_Top"] = assemble("Bikini_Top", bikini["Bikini_Top"], "Bikini",
                                    body, arm, col("Outfit_BikiniTop"))
    meshes["Bikini_Bottom"] = assemble("Bikini_Bottom", bikini["Bikini_Bottom"], "Bikini",
                                       body, arm, col("Outfit_BikiniBottom"))
    meshes["Sandals"] = assemble("Sandals", CM.build_sandals(info, work)["Sandals"], "Sandals",
                                 body, arm, col("Outfit_Sandals"))

    log("гардероб: дома")
    meshes["HomeTrousers"] = assemble("HomeTrousers", CM.build_home_trousers(info, work)["HomeTrousers"],
                                      "HomeTrousers", body, arm, col("Outfit_HomeTrousers"))
    card = CM.build_cardigan(info, work, under=[meshes["HomeTrousers"]])
    meshes["Cardigan"] = assemble("Cardigan", card["Cardigan"] + card["Cardigan_Buttons"],
                                  ["Cardigan"] * len(card["Cardigan"]) + ["Cardigan_Buttons"] * len(card["Cardigan_Buttons"]),
                                  body, arm, col("Outfit_Cardigan"))
    meshes["Slippers"] = assemble("Slippers", CM.build_slippers(info, work)["Slippers"], "Slippers",
                                  body, arm, col("Outfit_Slippers"))
    CL.LastInfo.discard()  # сетка колодок больше не нужна

    log("гардероб: халат")
    lab = CM.build_labcoat(info, work, under=[meshes["Shirt"], meshes["Trousers"]])
    lab_parts = lab["LabCoat"] + lab["LabCoat_Lower"] + lab["LabCoat_Buttons"] + lab["LabCoat_Stitch"]
    lab_mats = (["LabCoat"] * (len(lab["LabCoat"]) + len(lab["LabCoat_Lower"]))
                + ["LabCoat_Buttons"] * len(lab["LabCoat_Buttons"]) + ["Stitch"] * len(lab["LabCoat_Stitch"]))
    meshes["LabCoat"] = assemble("LabCoat", lab_parts, lab_mats, body, arm, col("Outfit_LabCoat"))

    log("гардероб: дождевик, рабочая куртка")
    under = [meshes["Shirt"], meshes["Trousers"]]
    rc = CX.build_raincoat(info, work, under=under)
    meshes["Raincoat"] = assemble("Raincoat", rc["Raincoat"] + rc["Raincoat_Buttons"],
                                  ["Raincoat"] * len(rc["Raincoat"]) + ["Raincoat_Buttons"] * len(rc["Raincoat_Buttons"]),
                                  body, arm, col("Outfit_Raincoat"))
    wj = CX.build_work_jacket(info, work, under=under)
    meshes["WorkJacket"] = assemble(
        "WorkJacket", wj["WorkJacket"] + wj["WorkJacket_Buttons"] + wj["WorkJacket_Stitch"],
        ["WorkJacket"] * len(wj["WorkJacket"]) + ["WorkJacket_Buttons"] * len(wj["WorkJacket_Buttons"])
        + ["Stitch"] * len(wj["WorkJacket_Stitch"]),
        body, arm, col("Outfit_WorkJacket"))

    log("гардероб: кимоно")
    ki = CX.build_kimono(info, work)
    kimono_parts = ki["Kimono"] + ki["Kimono_Robe"] + ki["Kimono_Juban"] + ki["Kimono_Tamoto"]
    kimono_mats = (["Kimono", "Kimono_Collar"] + ["Kimono_Pattern", "Kimono_Collar"]
                   + ["Kimono_Juban", "Kimono_Juban"] + ["Kimono_Pattern"] * len(ki["Kimono_Tamoto"]))
    obi = CX.build_obi(info, ki["Kimono"][0], ki["Kimono_Robe"][0], work)
    meshes["Obi"] = assemble("Obi", obi["Obi"] + obi["Obi_Obiage"] + obi["Obi_Obijime"],
                             ["Obi"] * len(obi["Obi"]) + ["Obi_Obiage"] + ["Obi_Obijime"] * len(obi["Obi_Obijime"]),
                             body, arm, col("Outfit_Obi"))
    meshes["Kimono"] = assemble("Kimono", kimono_parts, kimono_mats, body, arm, col("Outfit_Kimono"))
    tz = CX.build_tabi_zori(info, work)
    meshes["TabiZori"] = assemble("TabiZori", tz["Tabi"] + tz["Zori"] + tz["Zori_Strap"],
                                  ["Tabi"] + ["Zori"] * len(tz["Zori"]) + ["Zori_Strap"] * len(tz["Zori_Strap"]),
                                  body, arm, col("Outfit_TabiZori"))

    log("тело: части")
    B.freeze_normals(body)
    parts = B.split_parts(body, regions, col("Body"))
    for region, obj in parts.items():
        meshes[obj.name] = assemble(obj.name, [obj], "Skin", body, arm, col("Body"), rebind=False)

    log("лицо")
    head = meshes["Body_Head"]
    for name, obj in F.build_face_decals(head, col("Face")).items():
        meshes[name] = assemble(name, [obj], name, body, arm, col("Face"), rebind=False)

    log("лицо: нормали для toon-затенения")
    F.toon_face_normals([meshes["Body_Head"], meshes["Body_Neckline"]] + [meshes[n] for n in F.REGIONS])

    log("волосы")
    hair = H.build_hair(col("Hair"))
    hair.data.materials.append(bpy.data.materials["Hair"])
    R.bind_rigid(hair, arm, "head")
    meshes["Hair"] = hair

    log("капюшон дождевика")
    hood = CX.build_hood(info, col("Outfit_RaincoatHood"), hair)
    # капюшон — жёстко на голове, как волосы (веса по шее растягивали бы его)
    for o in hood["Raincoat_Hood"]:
        o.vertex_groups.new(name="head").add(list(range(len(o.data.vertices))), 1.0, "REPLACE")
    meshes["Raincoat_Hood"] = assemble("Raincoat_Hood", hood["Raincoat_Hood"], "Raincoat",
                                       body, arm, col("Outfit_RaincoatHood"), rebind=False)

    log("шляпа")
    hat = CM.build_hat(col("Outfit_Hat"))
    for name, parts_ in (("Hat", hat["Hat"]), ("Hat_Band", hat["Hat_Band"])):
        for o in parts_:
            o.data.materials.append(bpy.data.materials[name])
    bpy.ops.object.select_all(action="DESELECT")
    for o in hat["Hat"] + hat["Hat_Band"]:
        o.select_set(True)
    bpy.context.view_layer.objects.active = hat["Hat"][0]
    bpy.ops.object.join()
    hat_obj = bpy.context.view_layer.objects.active
    hat_obj.name = hat_obj.data.name = "Hat"
    R.bind_rigid(hat_obj, arm, "head")
    meshes["Hat"] = hat_obj

    log("реквизит")
    import kz_props as PR
    for name, obj in PR.build_all(arm, col, assemble).items():
        meshes[name] = obj

    # исходное тело и рабочая коллекция больше не нужны
    bpy.data.objects.remove(body, do_unlink=True)
    for obj in list(work.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    root.children.unlink(work)
    bpy.data.collections.remove(work)

    log("веса: не больше 4 влияний, сумма 1")
    clean_weights(arm)

    log("позы")
    PS.record_all(arm)

    # в .blend по умолчанию надет комплект «Ночная смена»
    for name in cols:
        if name.startswith("Outfit_") and name not in ("Outfit_Shirt", "Outfit_Trousers", "Outfit_Shoes"):
            cols[name].hide_viewport = True
            cols[name].hide_render = True

    if preview:
        log("пробные рендеры")
        EX.preview_renders(os.path.join(MODEL_DIR, "preview"), arm, cols)

    log("совместимость вещей с позами")
    fit = PF.analyse(arm, os.path.join(ROOT, "docs", "pose_fit.json"))

    log("экспорт")
    EX.export_all(MODEL_DIR, meshes, arm)
    MF.write_manifest(os.path.join(ROOT, "outfits.json"), fit)
    log("готово")


if __name__ == "__main__":
    build(preview="--preview" in sys.argv)
