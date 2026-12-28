"""blender --background --factory-startup --python scripts/render-expedition.py"""
import runpy, sys
from pathlib import Path
kit = runpy.run_path(str(Path(__file__).with_name('render-logogames.py')))
globals().update({k:v for k,v in kit.items() if not k.startswith('_')})
out=out/'trip'
out.mkdir(exist_ok=True)
render.__globals__['out']=out
green=paint('Lime',(.31,.79,.066))
jade=paint('Spruce',(.03,.43,.29))
sand=paint('Cookie',(.78,.33,.115))
stone=paint('Night',(.11,.125,.33))
lilac=paint('Lavender',(.75,.49,1))
palette=[red,gold,mint,violet,blue,green,pink,ice,lemon,lilac]
def lens(size,pixels,pitch):
    scene.render.resolution_x=scene.render.resolution_y=pixels
    scene.cycles.samples=7
    cam.location=(0,-20*cos(pitch),20*sin(pitch))
    cam.rotation_euler=(-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.data.ortho_scale=size
def cone(g,m,x,y,z,r,h,n=12,top=0):
    bpy.ops.mesh.primitive_cone_add(vertices=n,radius1=r,radius2=top,depth=h,location=(x,y,z))
    soften(finish(g,m),.055)
def wheel(g,m,x,y,z,r,t):
    ring(g,m,x,y,z,r,t)
    bpy.context.object.rotation_euler.x=pi/2
def face(g,x,y,z,s=1):
    for k in (-1,1):
        ball(g,ink,x+k*.35*s,y,z,.11*s,.09*s,.14*s)
        ball(g,milk,x+k*.35*s-.022*s,y-.074*s,z+.04*s,.031*s)
        ball(g,pink,x+k*.59*s,y+.07*s,z-.15*s,.11*s,.045*s,.065*s)
def hut(g,x,y,z,m,roof,s=1):
    box(g,m,x,y,z+s*.68,1.72*s,1.4*s,1.46*s,.11)
    cone(g,roof,x,y,z+1.82*s,1.68*s,1.13*s,4)
    bpy.context.object.rotation_euler.z=pi/4
    box(g,stone,x,y-.72*s,z+.45*s,.54*s,.14,.94*s,.065)
    for k in [-1,1]: box(g,lemon,x+k*.55*s,y-.72*s,z+.89*s,.32*s,.13,.46*s,.05)
    ball(g,gold,x+.15*s,y-.81*s,z+.42*s,.058*s)
def flower(g,x,y,z,s,col):
    for i in range(5):
        a=i*2*pi/5
        ball(g,col,x+s*cos(a),y,z+s*sin(a),s*.78)
    ball(g,lemon,x,y-s*.46,z,s*.94)
def gem(g,x,y,z,s,m):
    cone(g,m,x,y,z+.64*s,.64*s,1.45*s,6,.51*s)
    cone(g,m,x,y,z+1.62*s,.51*s,.55*s,6)
def island(i):
    g=group(0,0,-1.08,(-1)**i*13)
    turf=[green,lemon,lilac,mint,green,green,lemon,ice,mint,green,green][i]
    for z,r,h,m in [(-.45,2.35,.84,sand),(-.11,2.54,.65,wood),(.18,2.62,.51,turf)]:
        cone(g,m,0,0,z,r,h,24,r+.14)
    for j in range(6):
        x=(-1)**j*(1.62+.24*(j//2))
        y=-1.17+.7*(j//2)
        ball(g,[jade,mint,green][j%3],x,y,.56,.37,.37,.45+.17*(j%3))
    for j in range(3): ball(g,milk,.23*sin(j*2),-2.17+.41*j,.461,.37,.18,.052)
    for k in (-1,1): flower(g,k*1.42,-1.33,.76,.14,pink if k<0 else milk)
    if i==0:
        hut(g,0,.29,.45,wood,red,1.21)
        for k in [-1,1]:
            cone(g,milk,1.33*k,-.28,1.32,.54,1.83,16,.54)
            cone(g,blue,1.33*k,-.28,2.73,.73,1.24)
            ball(g,lemon,1.33*k,-.28,3.36,.14)
            box(g,stone,1.33*k,-.8,1.63,.27,.1,.53)
    if i==1:
        for k in [-1,1]:box(g,stone,0,k*.56,.56,4.6,.13,.15)
        if '--motion' in sys.argv:
            render('rails')
            g=group(0,0,-1.08,-13)
        box(g,red,0,0,1.12,3.48,1.53,.53)
        box(g,blue,-.9,0,2.1,1.42,1.46,1.68)
        box(g,ice,-.92,-.74,2.29,.83,.11,.81)
        box(g,gold,-.91,0,3.03,1.82,1.76,.25)
        box(g,mint,.72,0,1.75,1.72,1.38,1.01,.43)
        cone(g,stone,1.12,0,2.54,.25,.72,12,.41)
        for x in [-1.21,0,1.18]:
            ball(g,stone,x,-.78,.96,.49,.2,.49)
            ball(g,gold,x,-.98,.96,.22,.07,.22)
        if '--motion' in sys.argv:
            render('express')
            return
        for j in range(3):ball(g,milk,.97-j*.4,0,3.25+j*.31,.22+j*.08)
    if i==2:
        ball(g,stone,0,.31,1.3,1.78,1.17,1.72)
        ball(g,ink,0,-.61,1.07,.93,.46,1.17)
        for j in range(5):gem(g,(-1)**j*(.91+.21*j),-.91+j*.21,.44,.65+j*.23,[pink,blue,ice,violet,mint][j])
    if i==3:
        ball(g,violet,0,0,1.5,1.56,1.19,1.16)
        ring(g,stone,0,0,2.14,1.29,.21)
        ball(g,mint,0,0,2.22,1.23,1.23,.18)
        for j in range(7): ball(g,[pink,mint,ice][j%3],.84*sin(j*2),.17,2.51+j*.23,.12+j*.027)
        for k in (-1,1): wheel(g,gold,k*1.51,0,1.84,.31,.11)
        face(g,0,-1.16,1.66,1.25)
    if i==4:
        for x,z in [(-1.07,1.69),(0,2.88),(1.07,1.53)]:
            box(g,jade,x,0,z/2+.16,.14,.16,z)
            flower(g,x,-.09,z,.67 if x==0 else .51,pink if x else milk)
    if i==5:
        hut(g,-.89,.49,.44,milk,red,1.06)
        hut(g,.91,-.18,.44,ice,blue,.91)
    if i==6:
        hut(g,-.47,.4,.45,milk,violet)
        wheel(g,stone,.65,-1,2.07,.89,.17)
        ball(g,ice,.65,-1,2.07,.83,.11,.83)
        box(g,red,1.49,-1,.87,.35,.38,1.34)
        bpy.context.object.rotation_euler.y=-.64
        ball(g,milk,.35,-1.12,2.35,.17,.05,.27)
    if i==7:
        for x,h in [(-.68,3.24),(.85,2.21)]:
            cone(g,blue,x,.33,.42+h/2,h*.46,h,8)
            cone(g,milk,x,.33,.43+h*.8,h*.195,h*.43,8)
        for j in range(3):ball(g,milk,.6+j*.43,-.7,2.92,.55,.41,.72 if j==1 else .46)
    if i==8:
        for y in range(3):
            for x in range(3):box(g,palette[3*y+x],(x-1)*.93,0,.91+y*.91,.91,1.34,.91,.15)
    if i==9:
        box(g,stone,0,0,1.77,3.01,1.71,2.69,.31)
        box(g,blue,0,-.87,1.77,2.58,.17,2.29,.15)
        wheel(g,gold,0,-1.04,1.79,.76,.14)
        for j in range(3):
            box(g,lemon,0,-1.07,1.79,.15,.18,1.48)
            bpy.context.object.rotation_euler.y=j*pi/3
        ball(g,red,0,-1.24,1.79,.32)
    if i==10:
        box(g,red,0,0,1.79,2.43,1.35,2.68,.39)
        box(g,ink,0,-.66,2.52,1.78,.16,.28)
        box(g,milk,0,-.73,1.68,1.88,.11,1.09,.06)
        for k in [-1,1]:
            box(g,wood,k*.43,-.8,1.88,1.09,.07,.11)
            bpy.context.object.rotation_euler.y=.59*k
        ball(g,pink,0,-.85,1.56,.2,.12,.2)
    render('port-'+str(i))
lens(6.65,420,.54)
if '--motion' in sys.argv:
    island(1)
    sys.exit(0)
for i in range(11):
    if not (out/('port-'+str(i)+'.webp')).exists():island(i)
# Collectibles. Standalone miniatures viewed from the front.
lens(5.45,216,.27)
scene.cycles.samples=5
bpy.ops.object.light_add(type='AREA',location=(-2,-5,4))
light=bpy.context.object
light.rotation_euler=(-light.location).to_track_quat('-Z','Y').to_euler()
light.data.energy,light.data.size=540,5
abc='АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ'
for category,total in enumerate([33,20,15,12,10,15]):
    for i in range(total):
        name='mini-%d-%d'%(category,i)
        if (out/(name+'.webp')).exists():continue
        g=group(0,0,0,(-1)**i*12)
        a,b=palette[i%10],palette[(i+3+i//10)%10]
        if category==0:
            box(g,a,0,0,0,3.26,1.64,3.29,.47)
            box(g,milk,0,-.81,-.42,2.58,.14,1.98,.2)
            word(g,ink,0,-.96,-.43,abc[i],2.02)
            bpy.context.object.rotation_euler.x=pi/2
            face(g,0,-.86,1.01,1.23)
            for k in (-1,1):
                ball(g,b,k*.88,-.19,-1.74,.52,.66,.37)
                ball(g,b,k*1.76,0,-.47,.38,.48,.47)
        if category==1:
            # bear, rabbit, kitten, pig, puppy and their colour variants
            kind=i%5
            for k in [-1,1]:
                if kind==2 or kind==3:
                    cone(g,a,k,0,1.12,.75,1.45,3)
                    bpy.context.object.rotation_euler.y=k*.32
                elif kind==4:
                    ball(g,b,k*1.38,0,.41,.56,.49,1.02)
                else:
                    h=1.11 if kind==1 else .66
                    ball(g,a,k*.91,0,1.17,.59,.43,h)
                    ball(g,pink,k*.91,-.3,1.17,.36,.22,h*.69)
                ball(g,a,k*.62,-.39,-1.43,.58,.62,.55)
            ball(g,b,0,0,-.99,1.09,.87,.87)
            ball(g,a,0,0,.15,1.54,1.19,1.31)
            face(g,0,-1.13,.36,1.39)
            ball(g,pink if kind==3 else milk,0,-1.13,-.13,.55,.22,.38)
            if kind==3:
                for k in [-1,1]:ball(g,sand,.2*k,-1.36,-.12,.093)
            else: ball(g,ink,0,-1.37,-.01,.183,.081,.12)
            if i>=10:flower(g,.96,-.78,1.17,.26,b)
        if category==2:
            g.rotation_euler.z=.61
            ball(g,a,-.14,.28,-.63,1.19,1.44,1.12)
            for k in (-1,1):
                ball(g,a,k*.69,-.06,-1.43,.51,.67,.55)
                ball(g,b,k*.73,-.71,-1.47,.23,.14,.24)
            for j in range(4):cone(g,b,0,.41+j*.43,.64-j*.27,.41,.91,5)
            ball(g,a,0,-.58,.52,1.39,1.12,1.17)
            face(g,0,-1.6,.7,1.36)
            ball(g,milk,0,-1.55,.11,1.11,.61,.59)
            for k in (-1,1):
                ball(g,sand,k*.31,-2.06,.36,.09)
                if i%3==1: cone(g,b,k*.74,-.66,1.55,.32,.83)
            if i%3==2:cone(g,b,0,-1.79,.81,.21,.8)
            if i%3==0:ball(g,b,0,-.35,1.57,.21,.65,.55)
        if category==3:
            hut(g,0,0,-1.86,a,b,1.47)
            if i%2:cone(g,b,1.23,0,-.36,.49,2.96,10,.49)
            if i%3:flower(g,-1.28,-1,-.89,.29,b)
        if category==4:
            cone(g,milk,0,0,0,1.02,2.54,24,.78)
            cone(g,a,0,0,1.72,.78,1.11,24)
            wheel(g,b,0,-.92,.33,.53,.13)
            ball(g,blue,0,-.92,.33,.48,.14,.48)
            for k in (-1,1):
                cone(g,a,k,-.08,-1,.53,1.52,9,.06)
                ball(g,gold,k*.49,0,-1.69,.33,.34,.61)
            box(g,a,0,-.98,-.67,1.16,.13,.29)
        if category==5:
            gem(g,0,0,-1.82,2.1,a)
            for k in (-1,1):
                gem(g,k*1.19,-.47,-1.87,1.19+(i%3)*.2,b)
            face(g,0,-1.17,-.42,1.24)
        render(name)

# Wearables for the room share the kitten's camera and head transform.
scene.render.resolution_x,scene.render.resolution_y=960,824
cam.location=(9,-9,11.06)
cam.rotation_euler=(Vector((0,0,2.06))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.ortho_scale=13.7
for i in range(6):
    pet=group(-.68,.74,.66,45)
    h=group()
    h.parent=pet
    h.location=(0,-.16,1.21)
    h.rotation_euler.x=-.43
    if i==0:
        for k in (-1,1):wheel(h,violet,k*.42,-.91,.1,.318,.051)
        box(h,violet,0,-.91,.14,.24,.06,.075)
    if i==1:
        cone(h,gold,0,-.1,.91,.5,.32,12,.57)
        for j in range(6):
            x,y=.43*cos(pi*j/3),.43*sin(pi*j/3)-.1
            cone(h,gold,x,y,1.24,.19,.46,6)
            ball(h,pink,x,y,1.49,.075)
    if i==2:
        cone(h,blue,0,0,.97,.58,.68,24,.52)
        ball(h,blue,0,0,.71,.86,.83,.104)
        cone(h,gold,0,0,.83,.6,.13,24,.59)
    if i==3:
        ball(h,red,0,-.43,-.82,.83,.51,.18)
        box(h,red,-.38,-.89,-.99,.33,.12,.58)
    if i==4:
        for k in (-1,1):ball(h,pink,k*.22,-.78,-.76,.24,.14,.18)
        ball(h,gold,0,-.89,-.76,.131)
    if i==5:
        flower(h,.67,-.52,.67,.219,pink)
    render('wear-'+str(i))
