"""
Пробные рендеры Cycles (без дисплея) для проверки формы во время сборки.
"""

import math

import bpy
from mathutils import Vector


def _look_at(cam, target):
    direction = Vector(target) - cam.location
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()


def setup_render(width=560, height=900, samples=24):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = samples
    scene.cycles.use_denoising = False
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.film_transparent = False
    world = bpy.data.worlds.get("PreviewWorld") or bpy.data.worlds.new("PreviewWorld")
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs[0].default_value = (0.62, 0.62, 0.66, 1.0)
    bg.inputs[1].default_value = 0.8
    scene.world = world

    if "PreviewSun" not in bpy.data.objects:
        sun_data = bpy.data.lights.new("PreviewSun", "SUN")
        sun_data.energy = 3.0
        sun = bpy.data.objects.new("PreviewSun", sun_data)
        sun.rotation_euler = (math.radians(50), 0, math.radians(-30))
        scene.collection.objects.link(sun)


def render_view(path, location, target, ortho_scale=None, lens=60):
    scene = bpy.context.scene
    cam = bpy.data.objects.get("PreviewCam")
    if cam is None:
        cam = bpy.data.objects.new("PreviewCam", bpy.data.cameras.new("PreviewCam"))
        scene.collection.objects.link(cam)
    cam.location = Vector(location)
    if ortho_scale:
        cam.data.type = "ORTHO"
        cam.data.ortho_scale = ortho_scale
    else:
        cam.data.type = "PERSP"
        cam.data.lens = lens
    _look_at(cam, target)
    scene.camera = cam
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)


def standard_views(prefix, full=True, face=True):
    """Набор ракурсов: спереди, сбоку, три четверти, лицо."""
    if full:
        render_view(prefix + "_front.png", (0, -4.0, 0.85), (0, 0, 0.80), ortho_scale=1.75)
        render_view(prefix + "_side.png", (4.0, 0, 0.85), (0, 0, 0.80), ortho_scale=1.75)
        render_view(prefix + "_34.png", (2.0, -3.2, 1.0), (0, 0, 0.80), lens=55)
    if face:
        render_view(prefix + "_face.png", (0.0, -1.2, 1.47), (0, 0, 1.46), lens=110)
        render_view(prefix + "_face34.png", (0.75, -0.95, 1.50), (0, 0, 1.46), lens=110)
