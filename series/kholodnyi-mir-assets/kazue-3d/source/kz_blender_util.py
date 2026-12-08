"""
Общие вспомогательные функции для сборки в Blender (модуль bpy).
"""

import math

import bpy
import bmesh
import numpy as np
from mathutils import Vector


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0
    return scene


def link(obj, collection=None):
    (collection or bpy.context.scene.collection).objects.link(obj)
    return obj


def get_collection(name):
    col = bpy.data.collections.get(name)
    if col is None:
        col = bpy.data.collections.new(name)
        bpy.context.scene.collection.children.link(col)
    return col


def mesh_from_arrays(name, verts, faces, collection=None):
    """Создаёт объект-сетку из массивов numpy (вершины N×3, треугольники M×3)."""
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts.tolist(), [], faces.tolist())
    me.validate()
    me.update()
    obj = bpy.data.objects.new(name, me)
    link(obj, collection)
    return obj


def select_only(obj):
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj


def apply_modifier(obj, mod):
    select_only(obj)
    bpy.ops.object.modifier_apply(modifier=mod.name)


def decimate(obj, target_faces):
    faces = len(obj.data.polygons)
    if faces <= target_faces:
        return
    mod = obj.modifiers.new("Decimate", "DECIMATE")
    mod.decimate_type = "COLLAPSE"
    mod.ratio = target_faces / faces
    mod.use_collapse_triangulate = False
    apply_modifier(obj, mod)


def smooth(obj, factor=0.5, repeat=5, group=None):
    mod = obj.modifiers.new("Smooth", "SMOOTH")
    mod.factor = factor
    mod.iterations = repeat
    if group:
        mod.vertex_group = group
    apply_modifier(obj, mod)


def shade_smooth(obj):
    for p in obj.data.polygons:
        p.use_smooth = True


def vertices_np(obj):
    me = obj.data
    arr = np.empty(len(me.vertices) * 3, dtype=np.float64)
    me.vertices.foreach_get("co", arr)
    return arr.reshape(-1, 3)


def set_vertices_np(obj, arr):
    obj.data.vertices.foreach_set("co", arr.astype(np.float64).ravel())
    obj.data.update()


def normals_np(obj):
    me = obj.data
    arr = np.empty(len(me.vertices) * 3, dtype=np.float64)
    me.vertices.foreach_get("normal", arr)
    return arr.reshape(-1, 3)


def face_centers_np(obj):
    me = obj.data
    arr = np.empty(len(me.polygons) * 3, dtype=np.float64)
    me.polygons.foreach_get("center", arr)
    return arr.reshape(-1, 3)


def duplicate_faces(src, name, face_mask, collection=None):
    """
    Копирует отмеченные грани объекта src в новый объект.
    Группы вершин (веса скелета), UV и нормали копируются вместе с гранями.
    """
    new = src.copy()
    new.data = src.data.copy()
    new.name = name
    new.data.name = name
    link(new, collection)
    for mod in list(new.modifiers):
        new.modifiers.remove(mod)

    bm = bmesh.new()
    bm.from_mesh(new.data)
    bm.faces.ensure_lookup_table()
    kill = [f for f in bm.faces if not face_mask[f.index]]
    bmesh.ops.delete(bm, geom=kill, context="FACES")
    loose = [v for v in bm.verts if not v.link_faces]
    bmesh.ops.delete(bm, geom=loose, context="VERTS")
    bm.to_mesh(new.data)
    bm.free()
    new.data.update()
    return new


def inflate(obj, offsets):
    """Сдвигает вершины вдоль нормалей. offsets — число или массив по вершинам."""
    v = vertices_np(obj)
    n = normals_np(obj)
    off = np.broadcast_to(np.asarray(offsets, dtype=np.float64), (len(v),))
    set_vertices_np(obj, v + n * off[:, None])


def solidify(obj, thickness, offset=-1.0):
    mod = obj.modifiers.new("Solidify", "SOLIDIFY")
    mod.thickness = thickness
    mod.offset = offset
    # «ровная толщина» даёт выбросы на складках (между пальцами, в паху) — выключена
    mod.use_even_offset = False
    mod.use_quality_normals = True
    apply_modifier(obj, mod)


def smart_uv(obj, angle=66.0, margin=0.01):
    select_only(obj)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(angle), island_margin=margin)
    bpy.ops.object.mode_set(mode="OBJECT")


def point_segment_distance(points, a, b):
    """Расстояние от точек (N×3) до отрезка ab."""
    a = np.asarray(a, dtype=np.float64)
    b = np.asarray(b, dtype=np.float64)
    ab = b - a
    t = np.clip(((points - a) @ ab) / max(ab @ ab, 1e-12), 0.0, 1.0)
    proj = a + t[:, None] * ab
    return np.linalg.norm(points - proj, axis=1), t


def to_vec(a):
    return Vector((float(a[0]), float(a[1]), float(a[2])))
