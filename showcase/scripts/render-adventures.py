"""blender --background --factory-startup --python scripts/render-adventures.py"""
from pathlib import Path
import runpy
import sys

kit = runpy.run_path(str(Path(__file__).with_name('render-logogames.py')))
globals().update({k:v for k,v in kit.items() if not k.startswith('_')})
out = out / 'play'
out.mkdir(exist_ok=True)
render.__globals__['out'] = out
scene.render.resolution_x = scene.render.resolution_y = 360
scene.cycles.samples = 10
cam.data.ortho_scale = 5
green = paint('Grass',(.22,.72,.05))
brown = paint('Chestnut',(.34,.08,.025))
gray = paint('Stone',(.23,.32,.49))
navy = paint('Night',(.04,.04,.22))

def save(name):
    if '--missing' in sys.argv and (out/(name+'.webp')).exists():
        for o in list(scene.objects):
            if o.type not in ('CAMERA','LIGHT'):
                bpy.data.objects.remove(o,do_unlink=True)
    else:
        render(name)

def wheel(g,x,y,z,r):
    ball(g,navy,x,y,z,r,r,.16)
    ring(g,red,x,y,z+.13,r*.75,r*.18)
    ball(g,gold,x,y,z+.15,r*.35,r*.35,.14)

def crystal(g,x,y,z,m):
    bpy.ops.mesh.primitive_cone_add(vertices=6,radius1=.1,radius2=1.38,depth=1.75,location=(x,y-.45,z),rotation=(-pi/2,0,0))
    soften(finish(g,m),.09)
    bpy.ops.mesh.primitive_cone_add(vertices=6,radius1=1.38,radius2=.8,depth=.68,location=(x,y+.77,z),rotation=(-pi/2,0,0))
    soften(finish(g,m),.08)

for i,l in enumerate('АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ'):
    g=group(0,0,0,0,-12)
    m=red if l in 'АЕЁИОУЫЭЮЯ' else violet if l in 'ЪЬ' else blue
    word(g,m,0,0,0,l,4.35)
    o=bpy.context.object
    o.data.extrude=.29
    o.data.bevel_depth=.06
    bpy.context.view_layer.update()
    scale=3.9/max(o.dimensions)
    o.scale=(scale,scale,scale)
    o.location.y=-sum(v[1] for v in o.bound_box)*scale/8
    save('abc-'+str(i))

g=group()
box(g,navy,0,0,0,4.42,4.38,1.3,.44)
box(g,blue,0,0,.64,4.18,4.1,.22,.11)
box(g,ink,0,0,.75,3.54,3.56,.12,.06)
for x,y in [(-1.25,-.9),(1.2,-.95),(0,-.7),(.7,.5),(-.95,.52)]:
    star(g,x,y,.98,.55)
crystal(g,0,0,1,mint)
save('safe')
g=group()
box(g,ice,0,0,0,4.5,4.47,.65,.31)
box(g,blue,0,0,.3,4,3.98,.25,.12)
for side in [-1,1]:
    box(g,gold,-2,side*1.25,.25,.62,.9,.52,.2)
    for x in [-1.6,1.6]: ball(g,milk,x,1.57*side,.47,.12)
save('door')
g=group()
ring(g,navy,0,0,0,1.96,.28)
for i in range(12):
    a=pi*i/6
    ball(g,lemon,1.95*cos(a),1.95*sin(a),.28,.116)
for a in [0,60,120]: box(g,gold,0,0,0,.4,3.35,.32,.15,a)
ball(g,red,0,0,.21,.69,.69,.33)
star(g,0,0,.54,.49)
save('dial')
for opened in [False,True]:
    g=group(0,-.32,0,-5,9)
    box(g,brown,0,-.39,0,3.85,1.92,1.74,.22)
    for side in (-1,1): box(g,gold,side*1.35,-.4,0,.4,1.98,1.81)
    box(g,gold,0,.46,0,3.98,.24,1.86)
    box(g,gold,0,.06,.94,.86,.98,.32)
    ball(g,ink,0,.15,1.15,.16)
    box(g,ink,0,-.04,1.15,.17,.4,.1)
    if opened:
        box(g,red,0,1.19,-.9,3.8,1.45,.42,.19)
        for i in range(7):
            ball(g,lemon if i%2 else gold,.51*(i-3),.81+.24*(i%2),0,.41)
        star(g,0,1.69,.13,.93)
    else:
        box(g,red,0,1.07,0,3.86,1.11,1.69,.43)
        for side in (-1,1): box(g,gold,side*1.35,1.07,0,.4,1.16,1.76)
    save('treasure' if opened else 'chest')

for mat,name in [(red,'red'),(blue,'blue')]:
    for opened in [False,True]:
        g=group(0,-.5,0,0,-6)
        box(g,milk,0,0,0,3.55,2.77,1.7,.16)
        box(g,mat,0,-1.34,0,3.82,.33,1.84)
        box(g,wood,1.15,1.91,-.36,.51,1.23,.7)
        for side in [-1,1]:
            box(g,mat,side*.95,1.73,0,2.61,.54,2,.19,-side*29)
            box(g,wood,side*1.16,.22,.89,.84,1.04,.2)
            box(g,lemon if opened else ice,side*1.16,.22,.99,.67,.85,.1)
            box(g,milk,side*1.16,.22,1.06,.08,.9,.07)
            box(g,milk,side*1.16,.22,1.06,.73,.08,.07)
        box(g,ink if opened else mat,0,-.42,.9,1.14,1.92,.17)
        if opened:
            box(g,mat,-.58,-.38,1.21,.26,1.9,.85)
            star(g,0,-.26,1,.43)
        else: ball(g,gold,.34,-.52,1.03,.095)
        ball(g,mat,0,1.22,1,.43,.43,.19)
        star(g,0,1.22,1.23,.32)
        save('house-'+mat.name.lower()+('-open' if opened else ''))

g=group()
ball(g,violet,0,-.46,0,1.83,1.52,1.38)
for side in [-1,1]:
    ball(g,navy,side*1.05,-1.76,0,.4)
    ring(g,gold,side*1.74,.04,0,.4,.13)
box(g,navy,0,.67,0,3.71,.56,2.36,.27)
ball(g,mint,0,.94,0,1.59,.18,1.01)
for x,y,r in [(-1,1.53,.25),(-.23,1.08,.32),(.45,1.78,.44),(1.11,1.24,.21)]:
    ball(g,mint,x,y,0,r)
    ball(g,milk,x-r*.3,y+r*.3,r*.85,r*.21)
star(g,0,-.45,1.4,.75)
save('pot')
g=group(0,0,0,18)
ball(g,pink,0,-.53,0,1.54)
box(g,ice,0,1,0,1.12,1.2,1.1,.26)
box(g,wood,0,1.87,0,1.11,.67,1.21,.22)
box(g,gold,0,1.45,0,1.49,.31,1.33)
smile(g,0,-.52,1.53,1.3)
save('potion')
g=group(0,0,0,-38)
box(g,violet,0,-.53,0,.45,3.69,.47,.19)
box(g,pink,0,-2.16,0,.48,.41,.5)
star(g,0,1.44,0,1.3)
save('wand')
for m,name in [(ice,'cyan'),(pink,'rose')]:
    crystal(group(),0,0,0,m)
    save('gem-'+name)
g=group(0,0,0,0,-12)
box(g,mint,0,-.45,0,3.82,1.43,1.4,.44)
box(g,blue,1,.53,0,1.91,2.76,1.57,.26)
box(g,ice,1,.91,.84,1.29,1.23,.23)
box(g,red,1,1.91,0,2.41,.4,1.89,.2)
box(g,gold,-1.13,.53,0,.74,1.36,.79)
box(g,red,-1.13,1.16,0,1.09,.4,1.25)
smile(g,-.95,-.41,.71,1.08)
for x in [-1.37,-.27,1.08]: wheel(g,x,-1.12,.72,.52 if x<0 else .78)
save('engine')
g=group()
box(g,gold,0,-.17,0,4.37,2.59,1.02,.37)
box(g,red,0,1.1,0,4.56,.34,1.21)
box(g,milk,0,-.1,.51,3.92,1.8,.21)
for x in [-1.3,1.3]: wheel(g,x,-1.57,.37,.59)
save('car')
g=group(0,0,0,38)
box(g,blue,0,-1.54,0,.54,1.96,.59,.22)
ring(g,gold,0,.69,0,1.31,.24)
save('lens')
g=group()
ball(g,gray,0,0,0,2,1.72,1.34)
smile(g,0,-.1,1.34,1.73)
for x,y in [(-1,.74),(.77,.96)]: ball(g,ice,x,y,.94,.24,.14,.12)
save('stone')
g=group()
for x,y,r in [(0,.75,1.35),(-1.18,-.21,1.1),(1.23,-.27,1.04),(0,-.53,1.41)]:
    ball(g,ice,x,y,0,r)
ball(g,ice,0,-.09,.54,1.62,1.38,1.12)
smile(g,0,-.11,1.66,1.62)
save('cloud')
g=group()
ball(g,green,0,-.3,0,1.68)
smile(g,0,-.46,1.65,1.74)
for k in [-1,1]:
    box(g,violet,k*.85,1.42,0,.18,1.41,.2,.08,-k*22)
    ball(g,pink,k*1.06,2,0,.3)
save('bug')
g=group()
for j in range(7):
    ball(g,mint if j%2 else green,0,(j-3)*.51,0,1.36-.091*(j-3)**2,.66,1)
smile(g,0,.37,1,1.27)
save('cocoon')
g=group()
for k in [-1,1]:
    ball(g,pink,k*1.17,.77,0,1.12,1.4,.44)
    ball(g,gold,k*1.14,-1,0,.91,1,.4)
    ball(g,lemon,k*1.36,1.13,.42,.51,.61,.16)
    ball(g,red,k*1.19,-1.12,.4,.47,.55,.13)
ball(g,violet,0,-.21,.44,.49,1.47,.53)
ball(g,mint,0,.84,.66,.72)
smile(g,0,.83,1.38,.88)
save('butterfly')
for kind in ['medal','coin','star']:
    g=group()
    if kind=='medal':
        for k in [-1,1]: box(g,red,k*.72,1,0,.88,2.51,.19,.09,-k*24)
        g.location.y=-.35
    if kind!='star':
        r=1.68 if kind=='medal' else 2.19
        ball(g,gold,0,0,.31,r,r,.49)
        ring(g,lemon,0,0,.55,r*.85,.13)
    star(g,0,0,1,2.35 if kind=='star' else 1.21,lemon if kind=='star' else gold)
    if kind=='star': smile(g,0,0,1.52,1.47)
    save(kind)
g=group()
ball(g,wood,0,-.95,0,2.33,.85,1.16)
ball(g,green,0,-.54,0,2.26,.68,1.23)
for x,r in [(-1,.96),(1.38,.61)]:
    box(g,brown,x,.31,0,.27,1.64,.3)
    ball(g,mint,x,.9,0,r,r*1.32,r)
    ball(g,green,x-.44,.72,.35,r*.54)
for x in [-1.6,-.8,0,.8,1.6]:ball(g,gold,x,-.62,.92,.16)
save('island')
