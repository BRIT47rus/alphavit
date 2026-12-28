"""Blender --background --factory-startup --python scripts/render-logogames.py"""
from pathlib import Path
from math import pi, sin, cos, radians
import bpy
from mathutils import Vector

out = Path(__file__).resolve().parents[1] / 'src/assets/logogames'
out.mkdir(exist_ok=True)
scene = bpy.context.scene
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete()
scene.render.engine = 'CYCLES'
scene.cycles.samples = 14
scene.cycles.max_bounces = 4
scene.cycles.use_denoising = True
scene.render.film_transparent = True
scene.render.resolution_x, scene.render.resolution_y = 720, 432
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'WEBP'
scene.render.image_settings.color_mode = 'RGBA'
scene.render.image_settings.quality = 91
scene.view_settings.view_transform = 'Khronos PBR Neutral'
scene.world.color = (.42, .42, .55)
scene.world.use_nodes = False
font = bpy.data.fonts.load('C:/Windows/Fonts/ariblk.ttf')
bpy.ops.object.camera_add(location=(0,-5,20))
cam = scene.camera = bpy.context.object
cam.rotation_euler = (-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.type = 'ORTHO'
cam.data.ortho_scale = 7.6
for pos, power, size, tint in [
        ((-5,4,8),980,5,(1,.91,.79)), ((4,-3,6),370,4,(.76,.85,1)), ((3,5,1),680,3,(1,.9,1))]:
    bpy.ops.object.light_add(type='AREA',location=pos)
    lamp = bpy.context.object
    lamp.rotation_euler = (-lamp.location).to_track_quat('-Z','Y').to_euler()
    lamp.data.energy, lamp.data.size, lamp.data.color = power, size, tint

def paint(name, rgb):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    shader = next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    shader.inputs['Base Color'].default_value = (*rgb,1)
    shader.inputs['Roughness'].default_value = .31
    return m

blue = paint('Blue',(.045,.27,.93))
mint = paint('Mint',(.015,.72,.55))
ice = paint('Aqua',(.21,.8,1))
red = paint('Coral',(1,.075,.075))
pink = paint('Pink',(1,.145,.45))
gold = paint('Mango',(1,.49,.012))
lemon = paint('Lemon',(1,.77,.08))
violet = paint('Violet',(.37,.095,.9))
milk = paint('Cream',(1,.956,.82))
ink = paint('Ink',(.025,.012,.055))
wood = paint('Wood',(1,.56,.27))

def group(x=0,y=0,z=0,turn=0,tilt=0):
    g = bpy.data.objects.new('Toy',None)
    scene.collection.objects.link(g)
    g.location = (x,y,z)
    g.rotation_euler = (0,radians(tilt),radians(turn))
    return g

def finish(g,m):
    o = bpy.context.object
    o.parent = g
    o.data.materials.append(m)
    return o

def soften(o,r):
    bevel = o.modifiers.new('Round','BEVEL')
    bevel.width, bevel.segments = r, 6
    o.modifiers.new('Normals','WEIGHTED_NORMAL')

def box(g,m,x,y,z,w,h,d,r=.12,a=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z))
    o = finish(g,m)
    o.scale = (w,h,d)
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.rotation_euler.z = radians(a)
    soften(o,r)

def ball(g,m,x,y,z,r,h=None,d=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=40,ring_count=24,location=(x,y,z))
    o = finish(g,m)
    o.scale = (r,h or r,d or r)
    bpy.ops.object.shade_smooth()

def ring(g,m,x,y,z,r,t):
    bpy.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=t,major_segments=64,minor_segments=20,location=(x,y,z))
    finish(g,m)
    bpy.ops.object.shade_smooth()

def word(g,m,x,y,z,s,size):
    bpy.ops.object.text_add(location=(x,y,z))
    t = finish(g,m).data
    t.font,t.body,t.size = font,s,size
    t.align_x,t.align_y = 'CENTER','CENTER'
    t.extrude,t.bevel_depth,t.bevel_resolution = .05,.017,4

def star(g,x,y,z,r,m=gold):
    pts = [(sin(i*pi/5)*r*(.56 if i%2 else 1),cos(i*pi/5)*r*(.56 if i%2 else 1),h*r)
           for h in (-.22,.22) for i in range(10)]
    faces = [list(range(10)),list(range(19,9,-1))]+[(i,10+i,10+(i+1)%10,(i+1)%10) for i in range(10)]
    mesh = bpy.data.meshes.new('Star')
    mesh.from_pydata(pts,[],faces)
    o = bpy.data.objects.new('Star',mesh)
    scene.collection.objects.link(o)
    o.parent,o.location = g,(x,y,z)
    o.data.materials.append(m)
    soften(o,r*.13)

def smile(g,x,y,z,k=1):
    for side in (-1,1):
        X = x+side*.32*k
        ball(g,ink,X,y,z,.085*k,.12*k,.065*k)
        ball(g,milk,X-.017*k,y+.04*k,z+.06*k,.025*k)
        ball(g,pink,x+side*.5*k,y-.135*k,z-.02*k,.1*k,.06*k,.046*k)
    bpy.ops.curve.primitive_bezier_curve_add(location=(x,y,z))
    c = finish(g,ink).data
    c.bevel_depth = .037*k
    c.bevel_resolution = 4
    pts = c.splines[0].bezier_points
    pts.add(1)
    for p,(u,v) in zip(pts,[(-.132,-.07),(0,-.165),(.132,-.07)]):
        p.co = (u*k,v*k,0)
        p.handle_left_type = p.handle_right_type = 'AUTO'

def block(x,y,s,m,angle,tilt=0,w=1.7):
    g = group(x,y,0,angle,tilt)
    box(g,m,0,0,0,w,1.64,1.2,.24)
    box(g,milk,0,0,.57,w-.27,1.37,.16,.08)
    word(g,m,0,.025,.66,s,1.46 if len(s)==1 else 1.1)

def render(name):
    scene.render.filepath = str(out / (name+'.webp'))
    bpy.ops.render.render(write_still=True)
    for obj in list(scene.objects):
        if obj.type not in ('CAMERA','LIGHT'):
            bpy.data.objects.remove(obj,do_unlink=True)

if __name__ == '__main__':
    g = group(-.48,0,0,12,-10)
    box(g,blue,0,0,0,2.85,3.58,.44,.21)
    box(g,milk,0,0,.26,2.49,3.17,.15,.07)
    box(g,gold,0,1.46,.42,1.38,.52,.25,.12)
    for i,m in enumerate((red,mint,blue)):
        y = .76-i*.61
        ball(g,m,-.79,y,.38,.146,.146,.07)
        box(g,ice,.25,y,.38,1.35,.145,.11,.05)
    smile(g,0,-1.02,.35,.93)
    g = group(1.43,-.22,.74,-32,12)
    box(g,gold,0,.12,0,.57,2.48,.56,.13)
    box(g,pink,0,1.41,0,.57,.53,.56,.13)
    box(g,mint,0,1.09,0,.6,.24,.6,.08)
    for y,r,m in [(-1.31,.38,wood),(-1.61,.16,ink)]:
        bpy.ops.mesh.primitive_cone_add(vertices=8,radius1=r,radius2=.04,depth=r*1.65,location=(0,y,0),rotation=(pi/2,0,0))
        soften(finish(g,m),.035)
    render('dz')

    block(-1.03,-.78,'Б',blue,6,-12)
    block(1,-.78,'В',mint,-6,12)
    block(.04,1.02,'А',red,-9,8)
    star(group(-2.15,1,0,15),0,0,0,.6)
    render('letters')

    g = group(-.15,-.05,0,-12,-10)
    box(g,violet,0,-1.67,0,2,.43,.7,.2)
    box(g,blue,0,-1.23,0,.4,.8,.42)
    box(g,blue,0,-.78,0,2.56,.31,.41)
    for side in (-1,1):
        box(g,blue,side*1.17,-.18,0,.31,1.5,.41)
        ball(g,gold,side*1.17,.43,.15,.22)
        for j in range(3):
            box(g,[pink,gold,mint][j],side*(1.72+.45*j),.52,0,.28,[.63,1.25,.55][j],.34,.135)
    box(g,pink,0,.64,0,1.91,2.56,1.49,.72)
    for i,w in enumerate((1.27,1.07,.73)):
        box(g,violet,0,.85+i*.27,.72-i*i*.028,w,.14,.15,.065)
    smile(g,0,.17,.755,1.24)
    render('voice')

    g=group(-.65,0,0,9,-14)
    ring(g,blue,0,.8,0,.94,.26)
    box(g,gold,0,-.51,0,2.94,2.15,1.12,.4)
    ball(g,ink,0,-.22,.57,.33,.33,.08)
    box(g,ink,0,-.69,.57,.35,.73,.14,.065)
    g=group(1.55,-.38,.96,-37,13)
    ring(g,mint,0,.86,0,.57,.235)
    box(g,mint,0,-.69,0,.4,1.98,.45,.17)
    for y in (-.91,-1.48): box(g,mint,.32,y,0,.8,.36,.45,.16)
    render('key')

    block(-1.46,.19,'СА',violet,12,-10,2.27)
    block(1.45,-.31,'ЛАТ',red,-10,10,2.8)
    star(group(.51,1.27,0,-12),0,0,0,.69)
    star(group(-.93,-1.35,0,10),0,0,0,.47,mint)
    render('syllables')

    g = group(-.48,-.68,0,-8,-9)
    box(g,violet,0,-.12,0,2.7,1.92,1.64,.38)
    box(g,pink,0,.48,0,2.77,.52,1.7,.17)
    box(g,violet,0,.86,0,3.63,.38,2,.18)
    smile(g,0,-.35,.83,1.43)
    g=group(1.56,0,.53,34,12)
    box(g,blue,0,-.56,0,.38,2.58,.38,.16)
    box(g,lemon,0,-1.65,0,.41,.46,.41,.14)
    star(g,0,1.19,0,1.03)
    word(group(-1.54,1.26,0,15),red,0,0,0,'К',1.73)
    render('magic')

    for i,(x,y,m,s) in enumerate([(-2,-.35,blue,'РА'),(-.56,-.69,mint,'РО'),(.92,-.42,gold,'РУ')]):
        g=group(x,y,0)
        ball(g,m,0,0,0,.83)
        ball(g,milk,0,0,.67,.59,.59,.23)
        word(g,ink,0,0,.89,s,.72)
        ball(g,violet,0,-.84,0,.31,.22,.28)
    g=group(2.03,.6,.35,-8)
    ball(g,pink,0,0,0,1.04)
    smile(g,0,0,1.01,1.18)
    for side in (-1,1):
        box(g,violet,.45*side,1,0,.13,.73,.13,.06,-20*side)
        ball(g,gold,.57*side,1.4,0,.225)
    star(group(-1.31,1.35,0,13),0,0,0,.54)
    render('circles')

    for x,m,s,a in [(-1.46,blue,'А',6),(1.46,mint,'М',-6)]:
        g=group(x,-.45,0,a,a*-1.7)
        box(g,m,0,0,0,2.28,2.07,1.27,.22)
        for side in (-1,1):
            box(g,red if x<0 else gold,.62*side,1.26,0,1.99,.53,1.62,.19,-34*side)
        word(g,milk,0,0,.69,s,1.88)
    render('houses')

    g=group(-.38,.46,0,40,-12)
    box(g,violet,0,-2.34,0,.62,2.18,.62,.28)
    box(g,gold,0,-1.68,0,.68,.5,.68,.15)
    ring(g,blue,0,0,0,1.39,.24)
    ball(g,ice,0,0,0,1.32,1.32,.24)
    word(g,ink,0,0,.26,'З',2.21)
    bpy.context.object.rotation_euler.z = radians(-40)
    star(group(-2.23,-.84,0,17),0,0,0,.55)
    star(group(1.83,1.04,0,-12),0,0,0,.62,pink)
    render('first')

    g=group(-1.43,.14,0,12,-18)
    box(g,blue,0,0,0,2.52,2.56,1.61,.31)
    word(g,milk,0,.35,.86,'Т',1.53)
    smile(g,0,-.52,.814,1.29)
    g=group(1.3,-.04,.34,-8,6)
    for x,y,r in [(0,.53,1.15),(-.84,-.21,.86),(.87,-.15,.91),(0,-.53,.83)]:
        ball(g,mint,x,y,0,r)
    ball(g,mint,0,0,.38,1.23,1.18,.82)
    word(g,milk,0,.47,1.16,'М',1.25)
    smile(g,0,-.32,1.18,1.03)
    render('soft')

    g = group(0,.02,0,-9,14)
    for j,row in enumerate(['0110110','1222221','1233321','0123210','0012100','0001000']):
        for i,n in enumerate(row):
            if int(n): box(g,[None,red,pink,gold][int(n)],(i-3)*.65,(2.5-j)*.65,int(n)*.14,.632,.632,.72,.108)
    star(group(-2.4,-.81,0,16),0,0,0,.53,mint)
    star(group(2.5,.82,0,-12),0,0,0,.44)
    render('mosaic')
