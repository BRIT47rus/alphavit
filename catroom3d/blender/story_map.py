"""Small painted playsets for the reading trail. Blender 5.3, background, factory scene."""
import bpy as b, sys, random, math
from math import sin,cos,pi
from pathlib import Path
from mathutils import Vector
arg=sys.argv[sys.argv.index('--')+1:]
out=Path(arg[0]).resolve()
out.mkdir(parents=True,exist_ok=True)
s=b.context.scene
s.render.engine='CYCLES'
s.cycles.samples=4 if 'draft' in arg else 10
s.cycles.max_bounces=3
s.cycles.use_denoising=True
s.render.film_transparent=True
s.render.image_settings.file_format='PNG'
s.render.image_settings.color_mode='RGBA'
s.view_settings.view_transform='AgX'
s.view_settings.look='AgX - Medium High Contrast'
s.world=b.data.worlds.new('Sunlight')
s.world.color=(.61,.68,.78)
s.render.resolution_percentage=100
for obj in list(s.objects):
    if obj.type=='MESH':obj.hide_render=True
s.objects['Light'].hide_render=True
cam=s.camera
cam.data.type='ORTHO'
def light(loc,power,size,color):
    b.ops.object.light_add(type='AREA',location=loc)
    l=b.context.object
    l.data.energy=power;l.data.size=size;l.data.color=color
    l.rotation_euler=(-l.location).to_track_quat('-Z','Y').to_euler()
light((-7,-6,14),2300,6,(1,.87,.69))
light((6,4,8),950,6,(1,.89,.76))
def render(name,w,h,scale,center=(0,0,0),angle=.72):
    s.render.resolution_x=w;s.render.resolution_y=h
    cam.data.ortho_scale=scale
    cam.rotation_euler=(angle,0,0)
    cam.location=Vector(center)+Vector((0,-sin(angle)*36,cos(angle)*36))
    s.render.filepath=str(out/(name+'.png'))
    b.ops.render.render(write_still=True)
pal={}
def mat(name,hexcode):
    c=tuple((int(hexcode[i:i+2],16)/255)**2.2 for i in (0,2,4))
    m=b.data.materials.new(name);m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*c,1)
    p.inputs['Roughness'].default_value=.69
    pal[name]=m
for pair in ('grass:aed675 meadow:c5df80 moss:82bd66 mint:60c58a pine:339974 fir:22775f lime:95cb4f '
 'sand:ffda8b cream:fff1c2 water:45cbd7 foam:a1eff0 blue:4382bd sky:78c8f4 coral:f25a47 rose:f39a9e '
 'teal:137979 wood:ab5f39 honey:de9550 gold:ffae22 lemon:ffde4a cocoa:63382e ink:32324a '
 'snow:fff9e8 stone:9bacbf purple:8062b8 lilac:bb9edf navy:424c93 pink:dd5b94 blush:ffaca6').split():
    mat(*pair.split(':'))
base={}
for typ in ('ball','box','cone','cyl','ring','roof'):
    if typ=='ball':b.ops.mesh.primitive_uv_sphere_add(segments=20,ring_count=12)
    if typ=='box':b.ops.mesh.primitive_cube_add(size=2)
    if typ=='cone':b.ops.mesh.primitive_cone_add(vertices=24,radius1=1,radius2=.06,depth=2)
    if typ=='roof':b.ops.mesh.primitive_cone_add(vertices=4,radius1=1.4,radius2=.02,depth=2,rotation=(0,0,pi/4))
    if typ=='cyl':b.ops.mesh.primitive_cylinder_add(vertices=32,depth=2)
    if typ=='ring':b.ops.mesh.primitive_torus_add(major_radius=1,minor_radius=.12,major_segments=32,minor_segments=10)
    obj=b.context.object;obj.hide_render=True
    if typ=='box':
        bevel=obj.modifiers.new('Round','BEVEL');bevel.width=.16;bevel.segments=3
        b.ops.object.modifier_apply(modifier=bevel.name)
    for f in obj.data.polygons:f.use_smooth=typ in ('ball','ring') or (typ in ('cone','cyl') and len(f.vertices)==4)
    base[typ]=obj.data
meshes={}
def make(typ,c,x,y,z,a,d=None,h=None,rot=(0,0,0)):
    if (typ,c) not in meshes:
        m=base[typ].copy();m.materials.append(pal[c]);meshes[typ,c]=m
    o=b.data.objects.new(typ,meshes[typ,c])
    scene.objects.link(o)
    o.location=(x,y,z);o.scale=(a,d if d is not None else a,h if h is not None else a);o.rotation_euler=rot
    return o
def ball(*args):return make('ball',*args)
def box(*args):return make('box',*args)
def cyl(c,x,y,z,r,h,rot=(0,0,0)):return make('cyl',c,x,y,z,r,r,h,rot)
def cone(c,x,y,z,r,h):return make('cone',c,x,y,z,r,r,h)
def ring(c,x,y,z,r,rot=(0,0,0)):return make('ring',c,x,y,z,r,r,r,rot)
def start(name):
    global scene
    if 'scene' in globals():scene.hide_render=True
    scene=b.data.collections.new(name);s.collection.children.link(scene)
def line(c,pts,r):
    curve=b.data.curves.new('path','CURVE');curve.dimensions='3D'
    curve.bevel_depth=r;curve.bevel_resolution=3;curve.use_fill_caps=True
    spline=curve.splines.new('BEZIER');spline.bezier_points.add(len(pts)-1)
    for p,pt in zip(spline.bezier_points,pts):
        p.co=pt;p.handle_left_type=p.handle_right_type='AUTO'
    curve.materials.append(pal[c])
    stroke=b.data.objects.new('path',curve)
    scene.objects.link(stroke)
    return stroke
def tree(x,y,k,kind=0):
    cyl('wood',x,y,.36*k,.102*k,.36*k)
    if kind==0:
        for j,c in enumerate(['fir','pine','mint']):
            cone(c,x,y,k*(.71+.32*j),k*(.51-.079*j),.52*k)
    else:
        for a,d,z,r in [(0,0,1,.56),(.29,-.04,.8,.35),(-.32,.07,.85,.35)]:
            ball(['lime','mint','rose','gold'][kind-1],x+a*k,y+d*k,k*z,r*k,r*k,r*k*1.15)
        if kind==1:
            for a,z in [(-.27,1.12),(.15,.89),(.28,1.27)]:ball('coral',x+a*k,y-.47*k,z*k,.082*k)
def flower(x,y,k,c):
    for i in range(5):
        ball(c,x+k*cos(i*1.257),y+k*sin(i*1.257),.072,k*.77,k*.77,k*.47)
    ball('gold',x,y,.106,k*.69)
def flag(x,y,z,k=1):
    cyl('wood',x,y,z+.26*k,.029*k,.31*k)
    ball('gold',x,y,z+.59*k,.06*k)
    box('coral',x+.2*k,y,z+.433*k,.208*k,.03*k,.12*k)
def house(x,y,k,roof,done):
    box('cream',x,y,.5*k,.61*k,.51*k,.485*k)
    box('wood',x,y,.107*k,.65*k,.547*k,.078*k)
    box('teal',x,y-.53*k,.4*k,.18*k,.049*k,.3*k)
    ball('gold',x+.1*k,y-.59*k,.38*k,.032*k)
    for sign in [-1,1]:
        box('honey',x+sign*.394*k,y-.52*k,.437*k,.169*k,.065*k,.189*k)
        if done:
            if 'lit' not in pal:mat('lit','ffdd67')
            p=pal['lit'].node_tree.nodes.get('Principled BSDF')
            p.inputs['Emission Color'].default_value=(1,.54,.035,1)
            p.inputs['Emission Strength'].default_value=2.8
        box('lit' if done else 'sky',x+sign*.394*k,y-.597*k,.437*k,.139*k,.018*k,.16*k)
    make('roof',roof,x,y,1.335*k,.735*k,.63*k,.442*k,(0,0,pi/4))
    cyl('wood',x+.29*k,y+.12*k,1.45*k,.116*k,.35*k)
    cyl('cream',x+.29*k,y+.12*k,1.77*k,.145*k,.071*k)
    if done and scene.name=='Pusha':
        for i in range(3):ball('snow',x+(.32+.103*i)*k,y+.12*k,(2+.22*i)*k,(.091+.032*i)*k)
def place(i,x,y,done):
    if i==0:
        for a,d,k,n in [(-.81,0,1,0),(-.44,.65,.93,1),(.05,.38,1.22,0),(.66,.56,.95,0),(.94,-.28,.79,1)]:
            tree(x+a,y+d,k if done else k*.78,n)
        for a,d,k in [(-.58,-.48,.94),(.45,-.33,.67)]:
            cyl('cream',x+a,y+d,.25*k,.126*k,.27*k)
            ball('coral',x+a,y+d,.52*k,.33*k,.33*k,.21*k)
            for n in range(3):ball('snow',x+a+(.17*n-.17)*k,y+d-.149*k,.683*k,.047*k)
        if done:tree(x-.16,y-.41,.62,3)
    if i==1:
        for j in range(-5,6):
            z=.18+.23*(1-(j/5)**2)
            if done or j not in (-1,0,1):box('honey' if j%2 else 'sand',x+j*.245,y,z,.114,.55,.074)
            for a in [-.52,.52]:
                if abs(j) in (2,5):
                    cyl('wood',x+j*.245,y+a,z+.14,.095,.38)
                    ball('gold',x+j*.245,y+a,z+.54,.11)
        for a in [-.52,.52]:
            for j in ([-5,0,5],) if done else ([-5,-2],[2,5]):
                line('wood',[(x+.245*n,y+a,.826-.24*(n/5)**2) for n in j],.051)
    if i==2:
        house(x-.57,y+.38,.78,'teal',done);house(x+.42,y-.085,1.07,'coral',done)
        tree(x+1.15,y+.68,.75,1)
        for n in range(5):box('snow',x-1.19+.201*n,y-.78,.195,.065,.045,.20)
        box('cream',x-.78,y-.797,.224,.53,.045,.045)
    if i==3:
        for n in range(17):box('wood',x-1.96+.239*n,y,.075,.069,.46,.045)
        for d in [-.29,.29]:box('ink',x-.05,y+d,.119,2.01,.039,.039)
    if i==7: # Movable train, projected separately from the tracks.
        for j in [-.88,.53]:
            box('coral',x+j,y,.472,.64,.386,.155)
            for off in [-.36,.36]:
                cyl('ink',x+j+off,y-.39,.352,.218,.074,(pi/2,0,0))
                cyl('gold',x+j+off,y-.477,.352,.108,.037,(pi/2,0,0))
        box('teal',x-.88,y,.77,.551,.356,.184)
        for j in range(4):ball(['rose','lime','gold','sky'][j],x-1.25+j*.25,y,.976,.165)
        cyl('teal',x+.795,y,.839,.324,.451,(0,pi/2,0))
        box('gold',x+.118,y,1,.325,.41,.408)
        box('sky',x+.118,y-.41,1.091,.221,.021,.206)
        box('coral',x+.118,y,1.483,.437,.49,.092)
        cyl('ink',x+1,y,1.257,.145,.278)
        cyl('coral',x+1,y,1.515,.185,.076)
    if i==4:
        box('cream',x,y,.56,1,.55,.53)
        for a,d,k in [(0,.38,1.92),(-.839,-.32,1.26),(.839,-.32,1.26)]:
            cyl('snow',x+a,y+d,k/2,.349,k/2)
            cone('purple' if a else 'coral',x+a,y+d,k+.435,.482,.571)
            box('navy',x+a,y+d-.349,k-.231,.081,.024,.148)
            flag(x+a,y+d,k+.921,.68)
        for n in range(4):box('snow',x-.49+.326*n,y-.44,1.151,.092,.113,.177)
        box('wood',x,y-.562,.379,.278,.041,.362)
        ball('wood',x,y-.556,.717,.278,.049,.215)
    if i==5:
        ball('foam',x,y,.042,2.042,1.56,.056);ball('water',x,y,.082,1.945,1.423,.052)
        ball('sand',x,y,.14,1.46,1.13,.135)
        box('honey',x,y,.322,.977,.691,.068)
        box('cream',x,y,.398,.9,.62,.043)
        for j,c in enumerate(['coral','gold','mint','sky','purple']):
            ball(c,x-.71+j*.336,y+.217-.24*sin(j*1.3),.468,.148,.148,.067)
        box('wood',x+.61,y-.16,.816,.069,.068,.859,(0,.51,0))
        box('gold',x+.943,y-.16,1.425,.098,.102,.197,(0,.51,0))
        ball('pink',x+1.102,y-.16,1.708,.149,.158,.306,(0,.51,0))
        tree(x-1,y+.63,.68,1)
    if i==6:
        ball('moss',x,y,.12,1.586,1.22,.42)
        cyl('cream',x,y,.709,.847,.408)
        ball('navy',x,y,1.11,.808,.808,.809)
        cyl('gold',x,y,1.12,.88,.075)
        for a in [-.52,0,.52]:box('blue',x+a,y-math.sqrt(.72-a*a),.801,.09,.047,.172)
        for t,k,l,c in [(0,.213,.688,'blue'),(.55,.263,.151,'gold'),(.722,.242,.023,'ink')]:
            cyl(c,x+.42+.81*t,y-.29,1.62+.586*t,k,l,(0,.945,0))
        for a in [-1.06,1.06]:tree(x+a,y+.426,.61)

def landscape(phone,done):
    rnd=random.Random(784)
    W,H=(9,15) if phone else (16,10)
    name=('tall' if phone else 'wide')+('-home' if done else '')
    start(name)
    coords=([(2.12,11.75),(6.4,11.65),(6.5,8.46),(2.05,8.4),(2,5.13),(6.5,5.15),(4.6,1.95)] if phone else
        [(2.15,6.9),(6.05,6.55),(10,6.83),(14,6.5),(13,2.45),(8,2.38),(3,2.57)])
    def pt(x,y):return (x-W/2,(H/2-y)/cos(.72))
    box('grass',0,0,-.27,W,H,.27)
    for i in range(60):
        a,d=pt(rnd.uniform(0,W),rnd.uniform(0,H))
        ball(rnd.choice(['meadow','moss','grass','grass']),a,d,-.119,rnd.uniform(1,3),rnd.uniform(1,3),.145)
    # A winding stream with a pale bank under the arched bridge.
    bx,by=coords[1]
    river=[(bx-1.32,H+2),(bx-.96,by+1.84),(bx,by),(bx-.055,by-1.18)]
    river+=([(4.4,9),(4.13,7),(4.88,5.5),(6.42,5.15),(8.5,4),(11,4.33)] if phone else
            [(7,4.65),(8.68,3.83),(8,2.38),(6.45,.33),(7,-2)])
    for c,z,r in [('sand',-.57,.954),('foam',-.345,.828),('water',-.19,.749)]:
        line(c,[(*pt(a,d),z) for a,d in river],r).scale.z=.13
    for j in range(6):
        a,d=coords[j];u,v=coords[j+1]
        points=[]
        for k in range(6):
            q=k/5
            x=a+(u-a)*q+.26*sin(q*pi)*(-1)**j
            y=d+(v-d)*q+.34*sin(q*pi)
            points.append((*pt(x,y),.225))
        if j not in (0,1):line('sand',points,.215).scale.z=.157
        else:
            bank=points[:5] if j==0 else points[2:]
            line('sand',bank,.215).scale.z=.157
        for k in range(1,10):
            q=k/10
            x=a+(u-a)*q+.26*sin(q*pi)*(-1)**j
            y=d+(v-d)*q+.34*sin(q*pi)
            ball('cream',*pt(x,y),.071,.061,.074,.019)
    for n in range(270 if phone else 365):
        a=rnd.uniform(-.3,W+.3);d=rnd.uniform(-.4,H+.4)
        if any(((a-x)/1.8)**2+((d-y)/1.9)**2<1 for x,y in coords):continue
        if any(math.hypot(a-x,d-y)<1.15 for x,y in river):continue
        x,y=pt(a,d)
        if n<69 and (a<1 or a>W-1 or d<1 or d>H-.77):tree(x,y,rnd.uniform(.41,1.12),rnd.choice([0,0,0,1,2,3]))
        elif n%4==0:flower(x,y,rnd.uniform(.048,.089),rnd.choice(['snow','lemon','pink']))
        elif n%4==1:
            ball('stone',x,y,.092,.14,.118,.103)
            ball('cream',x+.12,y,.07,.083,.081,.081)
        else:
            for k in [-1,1]:ball('mint' if n%2 else 'lime',x+.05*k,y,.092,.048,.041,.138,(0,k*.49,0))
    if phone:
        # Two short crossings upstream. Keep the broken quest bridge the only gap.
        for i in range(5):
            x,y=pt(6.31-.08*sin(i*.84),9.44+i*.256)
            ball('cream',x,y,.11,.265,.164,.081)
        for i in range(4):
            x,y=pt(3.96+i*.273,8.77+.026*sin(i*1.35))
            ball('cream',x,y,.109,.124,.267,.082)
    for i,(a,d) in enumerate(coords):
        x,y=pt(a,d)
        place(i,x,y,done)
        if i==1:
            for dx,dy in [(-.21,1.02),(-.48,-1.46),(.23,-.91),(.36,1.48)]:
                ball('foam',x+dx,y+dy,.111,.19,.03,.016)
    unit=53 if 'draft' in arg else (100 if phone else 94)
    render(name,W*unit,H*unit,max(W,H))

if 'motion' in arg:
    start('Express')
    place(7,0,0,False)
    render('express',384,192,3.52,(0,0,.92))
    for frame in range(5):
        start('Wings'+str(frame))
        angle=.075+.32*frame
        for side in (-1,1):
            def wing(c,x,y,z,a,d,h):
                ball(c,side*(x*cos(angle)-z*sin(angle)),y,x*sin(angle)+z*cos(angle),a,d,h,(0,-side*angle,0))
            wing('purple',.398,.169,0,.392,.388,.082)
            wing('lilac',.411,.188,.053,.31,.294,.074)
            wing('pink',.334,-.233,0,.284,.266,.08)
            wing('blush',.341,-.239,.054,.19,.172,.07)
            wing('snow',.542,.226,.103,.086,.093,.037)
            line('ink',[(0,.27,.11),(side*.084,.464,.16),(side*.165,.52,.161)],.021)
            ball('gold',side*.165,.52,.161,.046)
        ball('ink',0,-.04,.135,.086,.369,.086)
        ball('cocoa',0,.286,.166,.128)
        render('wing'+str(frame),112,112,1.84,(0,0,.122),.36)

if 'map' in arg:
    for phone in ([True] if 'phone' in arg else [False,True]):
        for done in ([False] if 'draft' in arg else [False,True]):
            landscape(phone,done)

if 'bunny' in arg:
    start('Pusha')
    light((1,-6,3),365,5,(1,.94,.92))
    ball('snow',0,0,.73,.61,.52,.71)
    ball('cream',0,-.18,.65,.53,.43,.56)
    for a in (-1,1):
        ball('snow',a*.39,-.25,.238,.32,.4,.215)
        ball('blush',a*.39,-.575,.256,.178,.094,.123)
        bend=.19*a if a<0 else .39*a
        ball('snow',a*.5,0,2.49,.254,.214,.715,(0,bend,0))
        ball('rose',a*.5,-.13,2.49,.16,.11,.566,(0,bend,0))
    ball('snow',0,-.09,1.675,.92,.686,.718)
    for a in (-1,1):
        ball('snow',a*.47,-.32,1.49,.408,.339,.315)
        ball('blush',a*.573,-.642,1.49,.131,.045,.078)
        x=a*.335
        ball('ink',x,-.723,1.729,.114,.068,.153)
        ball('snow',x-.033,-.78,1.791,.04)
        ball('snow',x+.047,-.785,1.682,.021)
        ball('cream',a*.108,-.737,1.515,.16,.071,.12)
        line('cocoa',[(0,-.826,1.531),(.084*a,-.821,1.472),(.149*a,-.81,1.505)],.015)
        ball('teal',a*.187,-.568,1.062,.211,.102,.143,(0,-a*.31,0))
    ball('coral',0,-.833,1.57,.084,.055,.056)
    ball('gold',0,-.68,1.041,.116)
    ball('snow',-.552,-.34,.767,.201,.235,.327,(0,-.62,0))
    ball('snow',.671,-.31,1.026,.204,.226,.36,(0,.629,0))
    ball('rose',.747,-.509,1.122,.1,.052,.094)
    render('pusha',440,488,3.49,(0,0,1.574),1.425)
    box('grass',0,1,-.17,8,8,.17)
    box('sky',0,5,2,8,.25,5)
    house(1.46,1.63,1.23,'coral',True)
    for x,y,k in [(-1.8,1.31,1.72),(-1,2.75,1.53),(2.54,.45,.94)]:tree(x,y,k,2)
    for x,y,k in [(-1.72,-1.87,.223),(-1.22,-2,.159),(1.358,-.91,.197),(1.91,-1.562,.26)]:
        flower(x,y,k,'snow' if x<0 else 'lemon')
    render('photo',640,512,4.47,(0,0,1.476),1.31)
