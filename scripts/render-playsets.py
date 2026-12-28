"""Blender 5.3 -b --factory-startup --python scripts/render-playsets.py -- OUTPUT_DIRECTORY"""
import bpy
import math
import sys
from pathlib import Path
from mathutils import Vector

dest = Path(sys.argv[sys.argv.index('--') + 1])
dest.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'
sc.cycles.samples = 12
sc.cycles.use_denoising = True
sc.render.film_transparent = True
sc.render.image_settings.file_format = 'PNG'
sc.render.image_settings.color_mode = 'RGBA'
sc.render.resolution_percentage = 100
sc.view_settings.view_transform = 'AgX'
sc.view_settings.look = 'AgX - Medium High Contrast'
sc.world = bpy.data.worlds.new('Studio')
sc.world.color = (.62, .60, .58)
bpy.ops.object.camera_add()
cam = sc.camera = bpy.context.object
cam.data.type = 'ORTHO'

def light(pos, watts, size, color):
    bpy.ops.object.light_add(type='AREA', location=pos)
    lamp = bpy.context.object
    lamp.rotation_euler = (Vector((0,0,1.3))-lamp.location).to_track_quat('-Z','Y').to_euler()
    lamp.data.energy = watts
    lamp.data.shape = 'DISK'
    lamp.data.size = size
    lamp.data.color = color

light((-3,-4,6),520,4,(1,.91,.80))
light((4,-3,3),220,3.5,(.76,.86,1))
light((0,3,5),620,3,(1,.84,.68))
def mat(rgb,rough=.39,metal=0,glow=0):
    m=bpy.data.materials.new(rgb)
    m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    value=tuple((c/255)**2.2 for c in bytes.fromhex(rgb))+(1,)
    p.inputs['Base Color'].default_value=value
    p.inputs['Roughness'].default_value=rough
    p.inputs['Metallic'].default_value=metal
    p.inputs['Emission Color'].default_value=value
    p.inputs['Emission Strength'].default_value=glow
    return m

cream=mat('FFF2C8')
white=mat('FFFDF3')
honey=mat('FFB32A',.28,.2)
gold=mat('FFDE50',.23,.25)
blue=mat('297CEC')
red=mat('F43047')
peach=mat('FF7E50')
navy=mat('222750')
wood=mat('C96629')
mint=mat('24CFBB')
grass=mat('8AD346')
green=mat('1DA36E')
lit=mat('FFB324',.28,0,1.45)
glass=mat('58D9F9',.23)
dark=mat('163044',.29,.3)
iron=mat('9CAEBF',.26,.65)
teal=mat('078887')
purple=mat('8B53E8')
def finish(material,bevel=0,rot=(0,0,0)):
    o=bpy.context.object
    o.rotation_euler=rot
    if material: o.data.materials.append(material)
    if bevel:
        b=o.modifiers.new('Round','BEVEL')
        b.width=bevel
        b.segments=5
        o.modifiers.new('Normals','WEIGHTED_NORMAL')
    return o

def box(pos,dim,m,b=.045,rot=(0,0,0)):
    bpy.ops.mesh.primitive_cube_add(size=1,location=pos)
    bpy.context.object.dimensions=dim
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    return finish(m,b,rot)

def orb(pos,scale,m,rot=(0,0,0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=40,ring_count=24,location=pos)
    bpy.context.object.scale=scale if type(scale)==tuple else (scale,)*3
    bpy.ops.object.shade_smooth()
    return finish(m,0,rot)

def roll(pos,r,d,m,rot=(math.pi/2,0,0),b=.02):
    bpy.ops.mesh.primitive_cylinder_add(vertices=64,radius=r,depth=d,location=pos)
    return finish(m,b,rot)

def star(x,y,z,r,m):
    points=[]
    for i in range(10):
        a=i*math.pi/5
        s=r if i%2==0 else .54*r
        points.append((s*math.sin(a),s*math.cos(a)))
    mesh=bpy.data.meshes.new("Star")
    mesh.from_pydata([(u,d,v) for d in (-r*.17,r*.17) for u,v in points],[],
        [list(reversed(range(10))),list(range(10,20))]+[(i,(i+1)%10,(i+1)%10+10,i+10) for i in range(10)])
    o=bpy.data.objects.new('Star',mesh)
    sc.collection.objects.link(o)
    o.location=(x,y,z)
    bpy.context.view_layer.objects.active=o
    return finish(m,r*.075)

def shot(name,z,span,angle=(0,-8,.6),w=480,h=480):
    if (dest/(name+'.png')).exists():return
    cam.rotation_euler=(-Vector(angle)).to_track_quat('-Z','Y').to_euler()
    cam.location=Vector((0,0,z))+Vector(angle)
    cam.data.ortho_scale=span
    cam.data.shift_x=-.10 if name.startswith('vault') else 0
    sc.render.resolution_x=w
    sc.render.resolution_y=h
    sc.render.filepath=str(dest/(name+'.png'))
    bpy.ops.render.render(write_still=True)

def clear():
    for obj in list(sc.objects):
        if obj.type=='MESH':bpy.data.objects.remove(obj,do_unlink=True)

def house(name,roof,accent,sign):
    clear()
    # Rounded lawn, painted porch, windows, shutters, chimney and individual shingles.
    orb((0,.02,.22),(1.69,1.05,.24),grass)
    orb((0,.02,.16),(1.65,1.01,.18),green)
    box((0,0,1.04),(2.12,1.5,1.44),cream,.13)
    for i in range(7):
        size=2.06-i*.28
        box((0,0,1.73+i*.105),(size,1.46,.21),white,.065)
    box((.67,.24,2.14),(.32,.44,1),accent,.055)
    box((.67,.24,2.68),(.44,.55,.18),roof,.055)
    for side in (-1,1):
        a=side*.605
        box((side*.609,0,2.06),(1.62,1.95,.25),roof,.11,(0,a,0))
        for j in range(7):
            box((side*.61,-.80+j*.274,2.15),(1.64,.302,.23),roof,.102,(0,a,0))
        box((side*.61,-.95,2.03),(1.62,.17,.13),accent,.055,(0,a,0))
        box((side*.72,-.78,1.06),(.49,.16,.59),roof,.078)
        box((side*.72,-.85,.78),(.58,.24,.1),accent,.04)
        box((side*.72,-.868,1.06),(.41,.056,.482),glass,.024)
        for dim in [(.05,.06,.5),(.42,.06,.054)]:
            box((side*.72,-.921,1.07),dim,white,.014)
        for j in range(3):
            orb((side*(1.15+.16*j),-.25,.53),(.23,.24,.32-.064*j),green if j!=1 else grass)
        for j in range(3):
            orb((side*(1.09+j*.12),-.48,.6-j*.07),.063,gold if j%2 else peach)
    box((0,-.8,.85),(.69,.26,1.02),wood,.14)
    box((0,-.91,.837),(.57,.16,.91),roof,.078)
    orb((.163,-1.02,.826),.066,honey)
    box((0,-.98,.37),(.84,.34,.15),wood,.06)
    roll((0,-.83,1.861),.298,.15,roof)
    roll((0,-.94,1.861),.238,.09,cream)
    star(0,-1.035,1.861,.195,honey)
    orb((1.215,.38,.84),(.32,.31,.565),green)
    orb((-1.29,.38,.88),(.315,.30,.71),grass)
    angle=(sign*1.52,-8,1.38)
    shot(name,1.45,3.55,angle)
    for o in sc.objects:
        if o.type=='MESH' and o.active_material==glass:o.active_material=lit
    for side in (-1,1):
        for j in range(3):
            x=side*(.58+j*.26)
            z=.43+.075*(j%2)
            for i in range(5):
                a=i*math.pi*2/5
                orb((x+.08*math.sin(a),-.8,z+.08*math.cos(a)),.068,white if j%2 else peach)
            orb((x,-.866,z),.066,gold)
    shot(name+'-lit',1.45,3.55,angle)

def balloon(name,m,trim):
    clear()
    # Pinched hand-sewn hot air balloon with alternating fabric panels.
    vs=[]; faces=[]; bands=[]
    for j in range(33):
        a=math.pi*(.06+.94*j/32)
        z=1.86-math.cos(a)*1.02
        for i in range(160):
            t=i*math.pi/80
            radius=math.sin(a)*(.99-.16*math.cos(a))*(1+.035*math.cos(10*t))
            vs.append((math.sin(t)*radius,math.cos(t)*radius,z))
            if j:
                k=160*j+i
                l=160*j+(i+1)%160
                faces.append((k-160,k,l,l-160))
                bands.append(((i+8)//16)%2)
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(vs,[],faces)
    o=bpy.data.objects.new(name,mesh)
    sc.collection.objects.link(o)
    o.data.materials.append(m)
    o.data.materials.append(trim)
    for f,b in zip(mesh.polygons,bands):f.use_smooth=True;f.material_index=b
    roll((0,0,2.87),.12,.09,gold,(0,0,0))
    roll((0,0,.922),.34,.138,trim,(0,0,0))
    for sign in (-1,1):
        box((sign*.26,0,.69),(.04,.04,.57),wood,.014,(0,sign*.15,0))
        box((sign*.12,0,.68),(.035,.035,.59),honey,.012)
    box((0,0,.29),(.64,.56,.47),wood,.12)
    box((0,0,.476),(.73,.65,.14),honey,.066)
    box((0,-.285,.283),(.59,.052,.11),m,.022)
    star(0,-.345,.295,.168,gold)
    roll((0,-.818,1.918),.812,.155,m,b=.057)
    roll((0,-.954,1.918),.75,.224,cream,b=.052)
    roll((0,-1.064,1.918),.698,.04,white,b=.018)
    shot(name,1.49,3.01,(0,-8,.12),416,416)

def machine():
    clear()
    axis=(0,math.pi/2,0)
    roll((0,0,.55),.243,9.98,dark,axis)
    for side in (-1,1):
        roll((side*4.8,0,.55),.324,.32,iron,axis)
        roll((side*5.06,0,.55),.369,.32,dark,axis)
        roll((side*5.19,0,.55),.35,.098,honey,axis)
        box((side*4.36,-.24,.454),(.7,.57,.79),teal,.14)
        box((side*4.35,-.3,.86),(.52,.39,.166),mint,.078)
        orb((side*4.36,-.558,.53),(.13,.04,.13),honey)
    box((0,-.256,.183),(9.63,.66,.42),teal,.15)
    box((0,-.524,.13),(9.47,.112,.12),mint,.052)
    roll((0,-.529,.468),.085,8.12,iron,axis)
    for i in range(65):
        box(((i-32)*.12,-.604,.252),(.015,.021,.135 if i%5==2 else .069),cream,.006)
    shot('platen',.5,10.6,(0,-9,1),1320,140)
    clear()
    box((0,0,.42),(.755,.45,.61),dark,.13)
    box((0,-.21,.438),(.642,.29,.492),red,.12)
    for side in (-1,1):box((side*.23,0,.807),(.109,.13,.42),honey,.053,(0,side*.33,0))
    orb((0,-.37,.43),(.121,.06,.121),gold)
    shot('hammer',.54,1.13,(0,-8,1),144,144)


def vault():
    clear()
    for side in (-1,1):
        box((side*.7,0,.15),(.39,1.08,.29),dark,.11)
    box((0,0,1.12),(2.14,1.5,2.1),teal,.29)
    box((0,-.7,1.14),(1.98,.28,1.94),mint,.195)
    box((0,-.83,1.14),(1.78,.13,1.74),dark,.13)
    for i in range(3):
        for j in range(4-i):
            x=(j-(3-i)*.5)*.371
            box((x,-.925,.45+i*.22),(.358,.36,.25),honey,.053)
            box((x,-1.082,.514+i*.22),(.31,.09,.081),gold,.03)
    star(0,-1.014,1.39,.45,gold)
    for x,z in ((-.57,1.55),(.57,1.16),(.54,1.72),(-.49,1.157)):
        star(x,-.934,z,.127,cream)
    # Pivot a real door with a combination dial around its hinge for the open state.
    bpy.ops.object.empty_add(type='PLAIN_AXES',location=(-.9,-1.16,1.12))
    hinge=bpy.context.object
    bpy.context.view_layer.update()
    bodies=set(sc.objects)
    box((0,-1.182,1.12),(1.78,.26,1.73),blue,.158)
    box((0,-1.302,1.12),(1.57,.087,1.54),teal,.1)
    roll((.09,-1.379,1.12),.618,.17,navy,b=.052)
    roll((.09,-1.48,1.12),.546,.183,honey,b=.042)
    roll((.09,-1.588,1.12),.322,.186,dark,b=.065)
    roll((.09,-1.685,1.12),.211,.1,iron,b=.041)
    for i in range(12):
        a=i*math.pi/6
        box((.09+.432*math.sin(a),-1.583,1.12+.432*math.cos(a)),(.05,.037,.113),cream,.016,(0,a,0))
    box((.09,-1.75,1.209),(.072,.038,.16),red,.017)
    for o in set(sc.objects)-bodies:
        o.parent=hinge
        o.matrix_parent_inverse=hinge.matrix_world.inverted()
    for z in (.59,1.63):roll((-.877,-1.16,z),.106,.371,iron,(0,0,0))
    for angle,suffix in [(0,''),(-.63,'-turn'),(-1.77,'-open')]:
        hinge.rotation_euler.z=angle
        shot('vault'+suffix,1.166,4.27,(2.2,-9,2.28),448,448)

def lens():
    clear()
    box((.54,0,.62),(.344,.36,1.37),teal,.16,(0,-.785,0))
    for k in (.273,.712):
        box((k,-.006,1.16-k),(.373,.396,.118),honey,.045,(0,-.785,0))
    for d,material,r in ((0,dark,.124),(-.117,honey,.074)):
        bpy.ops.mesh.primitive_torus_add(major_radius=.785,minor_radius=r,
           major_segments=64,minor_segments=20,location=(-.34,d,1.5),rotation=(math.pi/2,0,0))
        finish(material)
        bpy.ops.object.shade_smooth()
    orb((-.34,0,1.5),(.72,.108,.72),glass)
    orb((-.62,-.116,1.821),(.211,.046,.09),white,(0,-.71,0))
    orb((-.784,-.11,1.56),.062,white)
    shot('lens',1.25,2.66,(0,-8,.35),256,256)

def shelf():
    clear()
    for x in (-3.5,3.5):
        box((x,0,.3),(.48,.71,.47),wood,.088)
        orb((x,-.37,.275),(.085,.044,.085),honey)
    box((0,0,.565),(9.86,1.28,.327),wood,.145)
    box((0,0,.726),(9.91,1.289,.16),honey,.075)
    box((0,-.647,.565),(9.53,.036,.047),peach,.016)
    shot('shelf',.506,10.06,(0,-9,1.24),960,104)

if __name__ == '__main__':
    house('vowels',red,peach,1)
    house('consonants',blue,mint,-1)
    balloon('berry',red,peach)
    balloon('ocean',blue,glass)
    balloon('mango',honey,gold)
    balloon('iris',purple,peach)
    balloon('lime',teal,grass)
    machine()
    vault()
    lens()
    shelf()
