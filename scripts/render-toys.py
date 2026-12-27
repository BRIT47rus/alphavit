"""Blender 5.3 -b --factory-startup --python scripts/render-toys.py -- ABSOLUTE_OUTPUT_DIRECTORY"""
import bpy
import json
import sys
from pathlib import Path
from mathutils import Vector, Matrix

dest = Path(sys.argv[sys.argv.index('--') + 1])
data = json.loads((dest / 'toys.json').read_text(encoding='utf-8'))
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'
sc.cycles.samples = 10
sc.cycles.use_denoising = True
sc.render.film_transparent = True
sc.render.image_settings.file_format = 'PNG'
sc.render.image_settings.color_mode = 'RGBA'
sc.render.resolution_x = sc.render.resolution_y = 320
sc.render.resolution_percentage = 100
sc.view_settings.view_transform = 'AgX'
sc.view_settings.look = 'AgX - Medium High Contrast'
sc.world = bpy.data.worlds.new('Studio')
sc.world.color = (.53, .49, .47)
bpy.ops.object.camera_add()
cam = sc.camera = bpy.context.object
cam.data.type = 'ORTHO'
cam.rotation_euler = Vector((-2.35, 7.6, -3.4)).to_track_quat('-Z','Y').to_euler()
rotation = cam.rotation_euler.to_matrix()
def light(pos, watts, size, color):
    bpy.ops.object.light_add(type='AREA', location=pos)
    lamp = bpy.context.object
    lamp.rotation_euler = (Vector((0,0,.8))-lamp.location).to_track_quat('-Z','Y').to_euler()
    lamp.data.energy = watts
    lamp.data.shape = 'DISK'
    lamp.data.size = size
    lamp.data.color = color
light((-3,-4,6), 500, 4, (1,.94,.87))
light((4,-3,3), 190, 3.5, (.76,.85,1))
light((1,2.4,4), 390, 2.4, (1,.84,.59))

def vectors(values):
    return [values[i:i+3] for i in range(0,len(values),3)]

meshes, mats = {}, {}
font = Path('C:/Windows/Fonts/arialbd.ttf')
bold = bpy.data.fonts.load(str(font)) if font.is_file() else None
def piece(item):
    gid = str(item['g'])
    rgb = tuple(item['rgb'])
    if item.get('text'):
        c = bpy.data.curves.new('Letters', 'FONT')
        c.body = item['text']
        c.align_x = c.align_y = 'CENTER'
        if bold:
            c.font = bold
        c.size = min(.78, 1.41 / len(c.body))
        c.extrude = .006
        rgb = (.024,.012,.05)
    else:
        if gid not in meshes:
            raw = data['geometry'][gid]
            m = bpy.data.meshes.new(gid)
            m.from_pydata(vectors(raw['verts']), [], vectors(raw['idx']))
            m.validate()
            m.update()
            m.shade_smooth()
            meshes[gid] = m
        c = meshes[gid]
    obj = bpy.data.objects.new('Part', c)
    sc.collection.objects.link(obj)
    mat = item['matrix']
    obj.matrix_world = Matrix(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1))) @ Matrix([mat[n:n+4] for n in range(0,16,4)]).transposed()
    if rgb not in mats:
        p = bpy.data.materials.new('Paint')
        if not p.use_nodes:
            p.use_nodes = True
        node = p.node_tree.nodes.get('Principled BSDF')
        node.inputs['Base Color'].default_value = (*rgb,1)
        node.inputs['Roughness'].default_value = .35
        mats[rgb] = p
    if not c.materials:
        c.materials.append(mats[rgb])
    obj.material_slots[0].link = 'OBJECT'
    obj.material_slots[0].material = mats[rgb]
    return obj

for name, items in data['toys'].items():
    target = dest / (name+'.png')
    if target.exists():
        continue
    objs = [piece(it) for it in items]
    bpy.context.view_layer.update()
    inv = rotation.transposed()
    points = []
    for ob in objs:
        if ob.type != 'MESH':
            continue
        matrix = inv.to_4x4() @ ob.matrix_world
        points.extend(matrix @ v.co for v in ob.data.vertices)
    low = Vector([min(p[k] for p in points) for k in range(3)])
    high = Vector([max(p[k] for p in points) for k in range(3)])
    cam.location = rotation @ ((high+low)*.5 + Vector((0,0,9)))
    cam.data.ortho_scale = max(high.x-low.x,high.y-low.y)*1.13
    sc.render.filepath = str(target)
    bpy.ops.render.render(write_still=True)
    for obj in objs:
        bpy.data.objects.remove(obj, do_unlink=True)
