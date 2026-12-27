"""Blender 5, run in background with --factory-startup --python scripts/render-find-cats.py -- ABSOLUTE_OUTPUT_DIR"""
from pathlib import Path
import math
import sys
import bpy
from mathutils import Vector

dest = Path(sys.argv[sys.argv.index('--') + 1]).resolve()
dest.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 8
scene.cycles.use_denoising = True
scene.render.film_transparent = True
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.render.resolution_x = scene.render.resolution_y = 384
scene.render.resolution_percentage = 100
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.world = bpy.data.worlds.new('Studio')
scene.world.color = (.55, .52, .5)
bpy.ops.object.camera_add(location=(0, -9, 0), rotation=(math.pi / 2, 0, 0))
scene.camera = bpy.context.object
scene.camera.data.type = 'ORTHO'
scene.camera.data.ortho_scale = 3.08

def light(pos, energy, size, color):
    bpy.ops.object.light_add(type='AREA', location=pos)
    lamp = bpy.context.object
    lamp.rotation_euler = (-Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
    lamp.data.energy, lamp.data.shape, lamp.data.size, lamp.data.color = energy, 'DISK', size, color

light((-3,-4,5), 450, 4, (1,.87,.7))
light((3,-3,1), 180, 4, (.73,.87,1))
light((2,2,4), 550, 3, (1,.8,.55))

def paint(mat, color):
    mat.diffuse_color = (*color, 1)
    mat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value = (*color, 1)

def material(name, color, rough=.53):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    paint(m, color)
    m.node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value = rough
    return m

coat = material('Fur', (1,.30,.028))
stripe = material('Stripes', (.46,.065,.01))
pink = material('Rose', (.97,.22,.21))
cream = material('Vanilla', (1,.82,.59))
iris = material('Iris', (.08,.38,.26), .24)
ink = material('Cocoa', (.028,.009,.006))
black = material('Pupils', (.004,.002,.003), .23)
white = material('Catchlight', (1,1,1))
white.node_tree.nodes.get('Principled BSDF').inputs['Emission Color'].default_value = (1,1,1,1)
white.node_tree.nodes.get('Principled BSDF').inputs['Emission Strength'].default_value = 2

def ball(pos, dims, mat, roll=0):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=32, location=pos)
    obj = bpy.context.object
    obj.scale = dims
    obj.rotation_euler[1] = roll
    obj.data.materials.append(mat)
    bpy.ops.object.shade_smooth()
    return obj

def line(points, mat, radius):
    c = bpy.data.curves.new('Stroke', 'CURVE')
    c.dimensions = '3D'
    c.bevel_depth = radius
    c.bevel_resolution = 4
    s = c.splines.new('BEZIER')
    s.bezier_points.add(len(points)-1)
    for p, xyz in zip(s.bezier_points, points):
        p.co = xyz
        p.handle_left_type = p.handle_right_type = 'AUTO'
    o = bpy.data.objects.new('Stroke', c)
    scene.collection.objects.link(o)
    c.materials.append(mat)

def ear(side, inside):
    # Rounded triangular shells and recessed pink inner pads.
    outline = [(.15,.55), (1.11,1.48), (1.19,.12)]
    if inside:
        outline = [(.47,.67), (1.01,1.26), (1.09,.38)]
    y = -.275 if inside else .04
    m = bpy.data.meshes.new('Ear')
    verts = [(side*x, y+d, z) for d in (-.12,.12) for x,z in outline]
    m.from_pydata(verts, [], [(0,1,2),(5,4,3),(0,3,4,1),(1,4,5,2),(2,5,3,0)])
    obj = bpy.data.objects.new('Ear',m)
    scene.collection.objects.link(obj)
    m.materials.append(pink if inside else coat)
    bpy.context.view_layer.objects.active = obj
    mod = obj.modifiers.new('Round','BEVEL')
    mod.width = .087 if inside else .115
    mod.segments = 6

ball((0,.13,-.88),(.86,.64,.65),coat)
ball((0,-.17,-1.03),(.55,.53,.49),cream)
ball((0,0,.03),(1.205,.9,.992),coat)
for side in [-1,1]:
    ear(side, False)
    ear(side, True)
    ball((side*.53,-.695,.022),(.374,.173,.403),ink)
    ball((side*.53,-.725,.013),(.347,.18,.37),iris)
    ball((side*.53,-.78,.047),(.286,.162,.312),black)
    ball((side*.53-.099,-.93,.19),(.087,.029,.087),white)
    ball((side*.53+.105,-.94,.008),(.037,.013,.037),white)
    ball((side*.19,-.839,-.374),(.285,.139,.214),cream)
    line([(0,-.989,-.352),(side*.085,-.99,-.421),(side*.176,-.982,-.365)],ink,.016)
    for i in range(3):
        line([(side*.41,-.94,-.36-i*.06),(side*.85,-.83,-.345-i*.102),
              (side*1.41,-.7,-.26-i*.19)],cream,.013)
    for i in range(2):
        ball((side*1.032,-.437,-.18-i*.161),(.164,.04,.049),stripe,side*(-.22+i*.28))
    ball((side*.585,-.585,-1.082),(.394,.4,.317),cream)
    for j in [-1,0,1]:
        ball((side*.585+j*.184,-.818,-1.154),(.147,.164,.16),cream)
    for i in range(2):
        line([(side*(.35+i*.21),-.69,.521),(side*(.45+i*.21),-.642,.563),
              (side*(.531+i*.208),-.56,.57)],stripe,.032)
for j in [-1,0,1]:
    points = []
    for z in [1.01,.92,.79,.69 if j else .539]:
        x = j*(.26-.16*(1-z))
        y = -.9*math.sqrt(max(.01,1-(x/1.205)**2-((z-.03)/.992)**2))
        points.append((x,y+.026,z))
    line(points, stripe, .076 if not j else .065)
ball((0,-.986,-.289),(.129,.066,.089),pink)
ball((-.03,-1.048,-.254),(.033,.014,.017),cream)

for name, fur, markings, eyes in [
    ('apricot',(1,.255,.013),(.42,.055,.005),(.023,.44,.28)),
    ('mist',(.215,.284,.394),(.052,.073,.113),(.83,.37,.017)),
    ('snow',(.96,.865,.71),(.5,.273,.14),(.012,.33,.7)),
    ('cocoa',(.118,.05,.04),(.036,.012,.008),(.46,.656,.049))]:
    paint(coat, fur)
    paint(stripe, markings)
    paint(iris, eyes)
    scene.render.filepath = str(dest / ('kitten-'+name+'.png'))
    bpy.ops.render.render(write_still=True)
