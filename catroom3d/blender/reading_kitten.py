"""Render the existing kitten rig in front of a turning picture book.

Blender 5.3 in background mode. See catroom3d/README.md. Never saves the source blend.
"""
import bpy
import sys
from pathlib import Path
from math import sin, cos, pi
from mathutils import Vector, Matrix

out = Path(sys.argv[sys.argv.index('--') + 1]).resolve()
out.mkdir(parents=True, exist_ok=True)
scene = bpy.context.scene
rig = bpy.data.objects['CatRig']
rig.animation_data_clear()
bones = rig.pose.bones
for b in bones:
    b.matrix_basis.identity()
face = bpy.data.objects['CatMesh'].data.shape_keys
face.animation_data_clear()
scene.render.engine = 'CYCLES'
scene.cycles.samples = 9
scene.cycles.max_bounces = 3
scene.cycles.use_denoising = True
scene.render.use_persistent_data = True
scene.render.film_transparent = True
scene.render.resolution_percentage = 100
scene.render.resolution_x = scene.render.resolution_y = 288
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.world = bpy.data.worlds.new('Vanilla')
scene.world.color = (.57,.51,.47)

def aim(o, at):
    o.rotation_euler = (Vector(at)-o.location).to_track_quat('-Z','Y').to_euler()

bpy.ops.object.camera_add(location=(.132,-6,1.35))
cam=scene.camera=bpy.context.object
cam.data.type='ORTHO'
cam.data.ortho_scale=2.06
aim(cam,(.132,-.22,.128))

for pos,color,power,size in [((-3,-4,4),(1,.83,.68),425,4),
                            ((3,-2,2),(.72,.86,1),220,3),
                            ((1,1.5,2.4),(1,.76,.44),360,2)]:
    bpy.ops.object.light_add(type='AREA',location=pos)
    lamp=bpy.context.object
    lamp.data.energy=power
    lamp.data.size=size
    lamp.data.color=color
    aim(lamp,(0,0,.25))

def material(name,rgb):
    mat=bpy.data.materials.new(name)
    mat.diffuse_color=(*rgb,1)
    mat.use_nodes=True
    shader=mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value=(*rgb,1)
    shader.inputs['Roughness'].default_value=.56
    mat.roughness=.56
    return mat

green=material('Jade',(.016,.286,.24))
dark=material('Sea pine',(.01,.14,.12))
cream=material('Vanilla paper',(1,.86,.54))
white=material('Ivory',(1,.97,.79))
gold=material('Honey',(1,.48,.029))
ribbon=material('Cherry',(.82,.05,.043))

def finish(o,mat,width=.008):
    o.data.materials.append(mat)
    if width:
        bevel=o.modifiers.new('Soft edge','BEVEL')
        bevel.width=width
        bevel.segments=4
        bevel.harden_normals=True
    return o

def box(pos,dim,mat,bevel=.008):
    bpy.ops.mesh.primitive_cube_add(size=1,location=pos)
    o=bpy.context.object
    o.dimensions=dim
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    return finish(o,mat,bevel)

def star(parent,x,y,z,r):
    pts=[(x+r*sin(i*pi/5)*(.53 if i%2 else 1), y+d, z+r*cos(i*pi/5)*(.53 if i%2 else 1))
         for d in (0,-.031) for i in range(10)]
    mesh=bpy.data.meshes.new('Star')
    mesh.from_pydata(pts,[],[list(range(10)),list(range(19,9,-1))]+
                     [(i,i+10,10+(i+1)%10,(i+1)%10) for i in range(10)])
    o=bpy.data.objects.new('Star',mesh)
    scene.collection.objects.link(o)
    o.parent=parent
    return finish(o,gold,r*.07)

spine=(.132,-.865,-.433)
for side in [-1,1]:
    bpy.ops.object.empty_add(location=spine)
    half=bpy.context.object
    half.rotation_euler=(.045*side*.4,-.115*side,.345*side)
    def cover(x,y,z,w,d,h,mat,bevel=.008):
        o=box((x*side,y,z),(w,d,h),mat,bevel)
        o.parent=half
    cover(.405,0,-.013,.82,.078,.815,green,.032)
    cover(.40,.078,.012,.756,.116,.71,cream,.027)
    for k in range(3):
        cover(.40,.04+k*.035,.02+.005*k,.759,.012,.717,white,.005)
    for z in (-.296,.296):
        cover(.409,-.044,z,.633,.012,.017,gold)
    for x in (.094,.721):
        cover(x,-.044,0,.016,.012,.595,gold)
    if side==1:
        star(half,.408,-.047,.015,.201)
        for x,z in [(.219,.177),(.612,-.145),(.565,.192)]:
            star(half,x,-.048,z,.036)
    else:
        cover(.32,-.058,.113,.113,.022,.509,ribbon)
        star(half,-.32,-.077,-.077,.046)
box(spine,(.126,.135,.82),dark,.045)
for dz in [-.291,.291]:
    box((spine[0],spine[1]-.01,spine[2]+dz),(.128,.14,.036),gold,.015)

def turning_leaf():
    # Flexible paper hinged at the gutter. Its free edge lags behind the spine.
    mesh=bpy.data.meshes.new('Paper')
    n=24
    mesh.from_pydata([(0,0,0)]*((n+1)*2),[],[(2*i,2*i+1,2*i+3,2*i+2) for i in range(n)])
    leaf=bpy.data.objects.new('Page',mesh)
    scene.collection.objects.link(leaf)
    finish(leaf,white,0)
    leaf.modifiers.new('Thickness','SOLIDIFY').thickness=.009
    return leaf

leaf=turning_leaf()
def turn_page(p):
    leaf.hide_render=p<=0 or p>=1
    for i in range(25):
        u=i/24
        angle=pi*p-.28*u*sin(pi*p)
        x=.715*u*cos(angle)
        y=.13+.33*abs(x)+.23*u*sin(angle)
        for k in range(2):
            z=-.34+.694*k+.115*abs(x)+(.165+.103*k)*sin(pi*p)*u
            leaf.data.vertices[2*i+k].co=Vector(spine)+Vector((x,y,z))
    leaf.data.update()

def point(name,xyz):
    bone=bones[name]
    m=bone.matrix.copy()
    direction=m.to_3x3().col[1].rotation_difference(Vector(xyz))
    bone.matrix=Matrix.Translation(m.translation)@(direction.to_matrix()@m.to_3x3()).to_4x4()
    bpy.context.view_layer.update()

def pose(look,down,roll,wave,smile,turn):
    for b in bones:
        b.matrix_basis.identity()
    bpy.context.view_layer.update()
    h=bones['Head']
    for axis,angle in [('X',down),('Y',look),('Z',roll)]:
        h.rotation_quaternion.rotate(Matrix.Rotation(angle,3,axis))
    face.key_blocks['Smile'].value=smile
    face.key_blocks['Cheeks'].value=.7*smile
    for s,k in [('L',1),('R',-1)]:
        up=wave if k==1 else 0
        point('UpperArm.'+s,(k*(.51+.39*up),-.87+.24*up,.04+.68*up))
        point('LowerArm.'+s,(k*(.32+.06*up+.49*sin(look*41)*up),-.89+.52*up,.30+.66*up))
        bones['Ear.'+s].rotation_quaternion.rotate(Matrix.Rotation(k*(.13*smile+turn*.09),3,'Z'))
    turn_page(turn)
    bpy.context.view_layer.update()

def poses():
    # 0 resting. 1–15 scan the spread, turn a page and look up.
    yield (0,0,0,0,.32,0)
    for i in range(1,16):
        t=i/16
        bend=min(1,sin(t*pi)*1.57)
        yield (-.24*sin(2*pi*t)*bend,.32*bend,.037*sin(2*pi*t),0,.28,max(0,min(1,(i-6)/8)))
    # 16–29 lift a paw and wave twice.
    for i in range(1,15):
        t=i/15
        wave=min(1,sin(pi*t)*1.8)
        yield (.038*sin(4*pi*t),-.047*wave,-.13*sin(t*pi),wave,.32+.68*wave,0)
    # 30–35 head tilt, played in reverse to come back to rest.
    for i in range(1,7):
        t=sin(i/12*pi)
        yield (.09*t,.10*t,.174*t,0,.32,0)

def plush_heart():
    # Rounded sewn heart, with two domed panels joined around the outside.
    red=material('Strawberry',(.91,.036,.10))
    sides=64
    vs=[]
    fs=[]
    for j in range(1,24):
        a=pi*j/24
        for i in range(sides):
            t=2*pi*i/sides
            x=sin(t)**3
            z=(13*cos(t)-5*cos(2*t)-2*cos(3*t)-cos(4*t)+2)/16
            vs.append((x*sin(a),.52*cos(a),z*sin(a)))
            if j>1:
                left=(j-2)*sides+i
                right=(j-2)*sides+(i+1)%sides
                fs.append((left,right,right+sides,left+sides))
    fs += [tuple(reversed(range(sides))),tuple(range(22*sides,23*sides))]
    mesh=bpy.data.meshes.new('Heart')
    mesh.from_pydata(vs,[],fs)
    mesh.update()
    for f in mesh.polygons:
        f.use_smooth=True
    o=bpy.data.objects.new('Cuddle',mesh)
    scene.collection.objects.link(o)
    return finish(o,red,0)

def cuddle(i,heart):
    t=sin(i*pi/22)**2
    pose(-.08*t,.126*t,-.182*t,0,.32+.68*t,0)
    for s,k in [('L',1),('R',-1)]:
        point('UpperArm.'+s,(k*(.51-.45*t),-.87,.04+.21*t))
        point('LowerArm.'+s,(k*(.32-.76*t),-.89,.30+.145*t))
    heart.scale=(.31*t,)*3
    heart.location=(.132,-.946,-.48+.413*t)
    heart.rotation_euler=(-.15,.31*(1-t),0)
    bpy.context.view_layer.update()

if '--cuddle' in sys.argv:
    plush=plush_heart()
    for i in ([5,11] if '--sample' in sys.argv else range(12)):
        cuddle(i,plush)
        scene.render.filepath=str(out/('cuddle%02d.png'%i))
        bpy.ops.render.render(write_still=True)
    plush.hide_render=True

for i,p in enumerate(() if '--prizes' in sys.argv or '--cuddle' in sys.argv else poses()):
    pose(*p)
    scene.render.filepath=str(out/('frame%02d.png'%i))
    bpy.ops.render.render(write_still=True)

# Small keepsakes are separate layers so they remain sharp in the profile.
for o in scene.objects:
    if o.type=='MESH':
        o.hide_render=True
scene.render.resolution_x=scene.render.resolution_y=156
cam.location=(0,-6,1.12)
aim(cam,(0,0,0))
cam.data.ortho_scale=2.2
sky=material('Summer sky',(.15,.68,.92))
amber=material('Orange',(.88,.183,.022))
def ring(parent,position,radius,tube,mat,vertical=False):
    bpy.ops.mesh.primitive_torus_add(major_radius=radius,minor_radius=tube,location=position,
                                  rotation=(pi/2 if vertical else 0,0,0))
    o=finish(bpy.context.object,mat,0)
    o.parent=parent
    bpy.ops.object.shade_smooth()

def ball(parent,position,scale,mat):
    bpy.ops.mesh.primitive_uv_sphere_add(location=position)
    o=finish(bpy.context.object,mat,0)
    o.scale=scale
    o.parent=parent
    bpy.ops.object.shade_smooth()

for item in ([] if '--cuddle' in sys.argv else ['bell','lens','star']):
    bpy.ops.object.empty_add()
    base=bpy.context.object
    if item=='bell':
        base.rotation_euler=(.06,-.22,.13)
        ring(base,(0,0,.68),.139,.072,amber,True)
        ball(base,(0,0,.015),(.567,.567,.657),gold)
        ball(base,(0,0,-.619),(.18,.18,.18),amber)
        bpy.ops.mesh.primitive_cone_add(vertices=64,radius1=.676,radius2=.55,depth=.427,location=(0,0,-.287))
        finish(bpy.context.object,gold,.055).parent=base
        ring(base,(0,0,-.451),.621,.101,gold)
        ring(base,(0,0,-.279),.595,.047,green)
        star(base,0,-.56,.092,.183)
    elif item=='lens':
        base.rotation_euler=(.04,-.704,-.17)
        ring(base,(0,0,.317),.529,.103,green,True)
        ring(base,(0,-.048,.317),.473,.054,gold,True)
        ball(base,(0,0,.317),(.471,.112,.471),sky)
        ball(base,(-.233,-.094,.453),(.054,.039,.127),white)
        box((0,0,-.588),(.27,.26,.797),ribbon,.124).parent=base
        ring(base,(0,0,-.37),.132,.047,gold)
    else:
        base.rotation_euler=(.055,.128,.145)
        star(base,0,0,0,.994)
        for s in [-1,1]:
            ball(base,(s*.186,-.051,.085),(.063,.053,.099),dark)
            ball(base,(s*.318,-.048,-.073),(.1,.033,.055),ribbon)
    scene.render.filepath=str(out/(item+'.png'))
    bpy.ops.render.render(write_still=True)
    for o in base.children:
        o.hide_render=True
