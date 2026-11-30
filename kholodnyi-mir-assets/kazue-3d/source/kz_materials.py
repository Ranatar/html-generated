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
    return lib
