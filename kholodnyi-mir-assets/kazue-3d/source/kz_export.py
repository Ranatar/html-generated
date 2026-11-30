"""
Экспорт модели:
  model/kazue.gltf + kazue.bin + textures/  — glTF 2.0 (JSON с отступами),
                                              для просмотрщика и любых редакторов;
  model/fbx/kazue.fbx                        — FBX 7.4 со скелетом и позами
                                              (текстуры — ссылками на ../textures);
  model/obj/kazue.obj + kazue.mtl            — статичная A-поза, все вещи
                                              отдельными объектами;
  model/kazue.blend                          — исходная сцена Blender
                                              (текстуры — относительными путями).
"""

import json
import os

import bpy

import kz_blender_util as U
import kz_poses as PS
import kz_preview as PV


def _all_collections_visible(visible):
    for col in bpy.data.collections:
        if col.name.startswith("Outfit_") or col.name in ("Underwear", "Body", "Face", "Hair"):
            col.hide_viewport = not visible
            col.hide_render = not visible


def pretty_gltf(path):
    with open(path, "r", encoding="utf-8") as f:
        data = json.load(f)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write("\n")


def export_gltf(model_dir):
    """
    По спецификации glTF скин-сетки лучше держать в корне сцены (их собственное
    преобразование игнорируется), поэтому на время экспорта сетки отвязываются
    от объекта скелета; модификатор Armature при этом остаётся.
    """
    path = os.path.join(model_dir, "kazue.gltf")
    reparent = []
    for obj in bpy.data.objects:
        if obj.type == "MESH" and obj.parent is not None and obj.parent.type == "ARMATURE":
            reparent.append((obj, obj.parent))
            mw = obj.matrix_world.copy()
            obj.parent = None
            obj.matrix_world = mw
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLTF_SEPARATE",
        export_texture_dir="textures",
        export_image_format="AUTO",
        export_yup=True,
        export_apply=False,
        export_skins=True,
        export_animations=True,
        export_animation_mode="ACTIONS",
        export_force_sampling=True,
        export_def_bones=False,
        export_materials="EXPORT",
        export_extras=False,
        use_visible=False,
        use_selection=False,
    )
    for obj, parent in reparent:
        mw = obj.matrix_world.copy()
        obj.parent = parent
        obj.matrix_world = mw
    pretty_gltf(path)
    return path


def export_fbx(model_dir):
    out_dir = os.path.join(model_dir, "fbx")
    os.makedirs(out_dir, exist_ok=True)
    bpy.ops.export_scene.fbx(
        filepath=os.path.join(out_dir, "kazue.fbx"),
        use_selection=False,
        object_types={"ARMATURE", "MESH"},
        apply_unit_scale=True,
        axis_forward="-Z",
        axis_up="Y",
        add_leaf_bones=False,
        primary_bone_axis="Y",
        secondary_bone_axis="X",
        use_armature_deform_only=False,
        bake_anim=True,
        bake_anim_use_all_actions=True,
        bake_anim_use_nla_strips=False,
        bake_anim_force_startend_keying=True,
        path_mode="RELATIVE",
        embed_textures=False,
        mesh_smooth_type="OFF",
    )


def export_obj(model_dir, arm):
    out_dir = os.path.join(model_dir, "obj")
    os.makedirs(out_dir, exist_ok=True)
    arm.data.pose_position = "REST"
    bpy.context.view_layer.update()
    bpy.ops.wm.obj_export(
        filepath=os.path.join(out_dir, "kazue.obj"),
        export_selected_objects=False,
        apply_modifiers=True,
        export_animation=False,
        forward_axis="NEGATIVE_Z",
        up_axis="Y",
        export_uv=True,
        export_normals=True,
        export_materials=True,
        path_mode="RELATIVE",
        export_object_groups=False,
        export_material_groups=False,
        export_triangulated_mesh=False,
    )
    arm.data.pose_position = "POSE"


def save_blend(model_dir):
    path = os.path.join(model_dir, "kazue.blend")
    bpy.ops.wm.save_as_mainfile(filepath=path, relative_remap=True, compress=True)
    bpy.ops.file.make_paths_relative()
    bpy.ops.wm.save_as_mainfile(filepath=path, relative_remap=True, compress=True)


def export_all(model_dir, meshes, arm):
    from kz_rig import reset_pose
    if arm.animation_data:
        arm.animation_data.action = None
    reset_pose(arm)
    _all_collections_visible(True)
    export_gltf(model_dir)
    export_fbx(model_dir)
    export_obj(model_dir, arm)
    # в .blend: надет комплект «Ночная смена», поза «Стоит»
    for col in bpy.data.collections:
        if col.name.startswith("Outfit_") and col.name not in ("Outfit_Shirt", "Outfit_Trousers", "Outfit_Shoes"):
            col.hide_viewport = True
            col.hide_render = True
    PS.POSE_BUILDERS["Pose_Stand"](arm)
    save_blend(model_dir)


# ---------------------------------------------------------------------------
# Пробные рендеры
# ---------------------------------------------------------------------------

OUTFITS_FOR_PREVIEW = {
    "canteen": ["Outfit_Shirt", "Outfit_Trousers", "Outfit_Shoes"],
    "downpour": ["Outfit_Coverall", "Outfit_Patch", "Outfit_Belt", "Outfit_Gloves", "Outfit_Boots"],
    "underwear": [],
    "reception": ["Outfit_Jacket", "Outfit_Skirt", "Outfit_Necklace", "Outfit_Shoes"],
    "beach": ["Outfit_BikiniTop", "Outfit_BikiniBottom", "Outfit_Hat", "Outfit_Sandals"],
    "home": ["Outfit_Cardigan", "Outfit_HomeTrousers", "Outfit_Slippers"],
    "labcoat": ["Outfit_Shirt", "Outfit_Trousers", "Outfit_Shoes", "Outfit_LabCoat"],
    "rain": ["Outfit_Shirt", "Outfit_Trousers", "Outfit_Boots", "Outfit_Raincoat", "Outfit_RaincoatHood"],
    "postwar": ["Outfit_Shirt", "Outfit_Trousers", "Outfit_Boots", "Outfit_WorkJacket"],
    "court": ["Outfit_Kimono", "Outfit_Obi", "Outfit_TabiZori"],
}

# Позы с реквизитом для превью: в «Ночной смене», с реквизитом позы
PROP_POSES_FOR_PREVIEW = {
    "Pose_Console": ["Outfit_Prop_Headset", "Outfit_Prop_Pencil"],
    "Pose_Listen": [],
    "Pose_Bedside": [],
    "Pose_Dig": ["Outfit_Prop_Shovel"],
    "Pose_Carry": ["Outfit_Prop_ArchiveBox"],
    "Pose_Radio": ["Outfit_Prop_RadioMic"],
    "Pose_Phone": ["Outfit_Prop_Handset"],
    "Pose_Road": ["Outfit_Prop_Flashlight"],
}


def preview_renders(out_dir, arm, cols):
    os.makedirs(out_dir, exist_ok=True)
    PV.setup_render(width=480, height=780, samples=16)
    for outfit, visible in OUTFITS_FOR_PREVIEW.items():
        for name, col in cols.items():
            if name.startswith("Outfit_"):
                col.hide_render = name not in visible
                col.hide_viewport = name not in visible
        # бельё видно только без одежды (в просмотрщике его скрывают вещи)
        under = bpy.data.collections.get("Underwear")
        if under:
            under.hide_render = under.hide_viewport = bool(visible)
        for pose in ("Pose_A", "Pose_Stand"):
            PS.POSE_BUILDERS[pose](arm)
            prefix = os.path.join(out_dir, "%s_%s" % (outfit, pose))
            PV.render_view(prefix + "_front.png", (0, -4.0, 0.85), (0, 0, 0.80), ortho_scale=1.75)
            PV.render_view(prefix + "_34.png", (2.2, -3.2, 1.1), (0, 0, 0.80), lens=55)
            PV.render_view(prefix + "_back.png", (0.8, 4.0, 1.0), (0, 0, 0.80), lens=55)
        PS.POSE_BUILDERS["Pose_Stand"](arm)
        PV.render_view(os.path.join(out_dir, "%s_face.png" % outfit), (0.35, -1.15, 1.48),
                       (0, 0, 1.45), lens=100)
    for pose, props in PROP_POSES_FOR_PREVIEW.items():
        visible = OUTFITS_FOR_PREVIEW["canteen"] + props
        for name, col in cols.items():
            if name.startswith("Outfit_"):
                col.hide_render = name not in visible
                col.hide_viewport = name not in visible
        PS.POSE_BUILDERS[pose](arm)
        PV.render_view(os.path.join(out_dir, "props_%s_34.png" % pose), (1.6, -2.6, 1.15), (0, -0.1, 0.80),
                       lens=50)
