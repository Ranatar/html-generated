"""
Материалы: Principled BSDF с текстурой цвета (или однотонные).
Текстуры подключаются внешними файлами из папки model/textures.
Имена материалов совпадают с теми, на которые ссылается outfits.json.
"""

import os

import bpy

import kz_params as P


def _srgb_to_linear(c):
    c = c / 255.0
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def color(name):
    r, g, b = P.PALETTE[name]
    return (_srgb_to_linear(r), _srgb_to_linear(g), _srgb_to_linear(b), 1.0)


class MaterialLibrary:
    def __init__(self, texture_dir):
        self.texture_dir = texture_dir
        self.cache = {}

    def get(self, name, texture=None, rgb=None, roughness=0.8, metallic=0.0,
            alpha=False, double_sided=False):
        if name in self.cache:
            return self.cache[name]
        mat = bpy.data.materials.new(name)
        mat.use_nodes = True
        nodes = mat.node_tree.nodes
        bsdf = nodes.get("Principled BSDF")
        bsdf.inputs["Roughness"].default_value = roughness
        bsdf.inputs["Metallic"].default_value = metallic
        if rgb is not None:
            bsdf.inputs["Base Color"].default_value = rgb
            mat.diffuse_color = rgb
        if texture:
            path = os.path.join(self.texture_dir, texture)
            img = bpy.data.images.load(path, check_existing=True)
            tex = nodes.new("ShaderNodeTexImage")
            tex.image = img
            tex.location = (-400, 200)
            mat.node_tree.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
            if alpha:
                mat.node_tree.links.new(tex.outputs["Alpha"], bsdf.inputs["Alpha"])
        if alpha:
            mat.surface_render_method = "BLENDED"
        mat.use_backface_culling = not double_sided
        self.cache[name] = mat
        return mat


def build_library(texture_dir):
    lib = MaterialLibrary(texture_dir)
    lib.get("Skin", rgb=color("skin"), roughness=0.6)
    lib.get("Hair", texture="hair.png", roughness=0.45)
    lib.get("Face_Eyes", texture="face_eyes.png", alpha=True, roughness=0.3)
    lib.get("Face_Brows", texture="face_brows.png", alpha=True)
    lib.get("Face_Mouth", texture="face_mouth.png", alpha=True)
    lib.get("Underwear", texture="underwear.png")
    lib.get("Shirt", texture="shirt_white.png", double_sided=True)
    lib.get("Shirt_Buttons", rgb=(0.80, 0.78, 0.72, 1.0), roughness=0.3)
    lib.get("Trousers", texture="trousers.png", double_sided=True)
    lib.get("Shoes", texture="leather_shoes.png", roughness=0.4)
    lib.get("Coverall", texture="coverall.png", double_sided=True)
    lib.get("Coverall_Buttons", rgb=(0.20, 0.18, 0.16, 1.0), roughness=0.4)
    lib.get("Coverall_Patch", texture="patch_flag.png", alpha=True)
    lib.get("Belt", texture="leather_belt.png", roughness=0.5)
    lib.get("Belt_Buckle", rgb=color("buckle"), roughness=0.35, metallic=0.8)
    lib.get("Stitch", texture="stitch.png", alpha=True)
    lib.get("Gloves", texture="gloves.png")
    lib.get("Boots", texture="leather_boots.png", roughness=0.45)
    # дополнительный гардероб
    lib.get("Jacket", texture="suit.png", double_sided=True, roughness=0.7)
    lib.get("Jacket_Buttons", rgb=(0.02, 0.02, 0.025, 1.0), roughness=0.3)
    lib.get("Skirt", texture="suit.png", double_sided=True, roughness=0.7)
    lib.get("Necklace", rgb=color("pearl"), roughness=0.22, metallic=0.1)
    lib.get("Bikini", texture="bikini.png", double_sided=True, roughness=0.6)
    lib.get("Hat", texture="straw.png", double_sided=True, roughness=0.85)
    lib.get("Hat_Band", rgb=color("hat_band"), double_sided=True, roughness=0.6)
    lib.get("Sandals", texture="leather_sandals.png", double_sided=True, roughness=0.5)
    lib.get("Cardigan", texture="knit.png", double_sided=True, roughness=0.95)
    lib.get("Cardigan_Buttons", rgb=(0.30, 0.20, 0.13, 1.0), roughness=0.4)
    lib.get("HomeTrousers", texture="flannel.png", double_sided=True, roughness=0.95)
    lib.get("Slippers", texture="slippers.png", double_sided=True, roughness=0.95)
    lib.get("LabCoat", texture="labcoat.png", double_sided=True, roughness=0.8)
    lib.get("LabCoat_Buttons", rgb=(0.85, 0.84, 0.80, 1.0), roughness=0.3)
    # третья очередь гардероба
    lib.get("Raincoat", texture="raincoat.png", double_sided=True, roughness=0.32)
    lib.get("Raincoat_Buttons", rgb=(0.025, 0.025, 0.022, 1.0), roughness=0.3)
    lib.get("WorkJacket", texture="work_jacket.png", double_sided=True, roughness=0.9)
    lib.get("WorkJacket_Buttons", rgb=(0.05, 0.045, 0.04, 1.0), roughness=0.4)
    lib.get("Kimono", texture="kimono_plain.png", double_sided=True, roughness=0.55)
    lib.get("Kimono_Pattern", texture="kimono_pattern.png", double_sided=True, roughness=0.55)
    lib.get("Kimono_Collar", rgb=color("kimono_collar"), double_sided=True, roughness=0.5)
    lib.get("Kimono_Juban", rgb=color("juban"), double_sided=True, roughness=0.6)
    lib.get("Obi", texture="obi.png", double_sided=True, roughness=0.45, metallic=0.15)
    lib.get("Obi_Obiage", rgb=color("obiage"), double_sided=True, roughness=0.7)
    lib.get("Obi_Obijime", rgb=color("obijime"), roughness=0.6)
    lib.get("Tabi", texture="tabi.png", double_sided=True, roughness=0.85)
    lib.get("Zori", rgb=color("zori"), roughness=0.45)
    lib.get("Zori_Strap", rgb=color("zori_strap"), roughness=0.7)
    # реквизит — однотонные материалы (цвета линейные)
    lib.get("Prop_PencilBody", rgb=(0.32, 0.05, 0.04, 1.0), roughness=0.4)
    lib.get("Prop_Wood", rgb=(0.52, 0.33, 0.17, 1.0), roughness=0.7)
    lib.get("Prop_Black", rgb=(0.018, 0.018, 0.020, 1.0), roughness=0.45)
    lib.get("Prop_Leather", rgb=(0.035, 0.028, 0.024, 1.0), roughness=0.6)
    lib.get("Prop_Metal", rgb=(0.45, 0.45, 0.46, 1.0), roughness=0.35, metallic=0.9)
    lib.get("Prop_Steel", rgb=(0.22, 0.22, 0.23, 1.0), roughness=0.55, metallic=0.85)
    lib.get("Prop_Bakelite", rgb=(0.012, 0.010, 0.010, 1.0), roughness=0.25)
    lib.get("Prop_Cardboard", rgb=(0.36, 0.24, 0.13, 1.0), roughness=0.9)
    lib.get("Prop_Paper", rgb=(0.80, 0.77, 0.68, 1.0), roughness=0.9)
    lib.get("Prop_Rope", rgb=(0.45, 0.38, 0.27, 1.0), roughness=0.95)
    lib.get("Prop_Olive", rgb=(0.085, 0.10, 0.045, 1.0), roughness=0.6)
    lib.get("Prop_Lens", rgb=(0.95, 0.92, 0.75, 1.0), roughness=0.1)
    return lib
