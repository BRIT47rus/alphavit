"""blender --background --factory-startup --python scripts/render-room.py"""
from pathlib import Path
import runpy
import sys
kit = runpy.run_path(str(Path(__file__).with_name('render-logogames.py')))
globals().update({k:v for k,v in kit.items() if not k.startswith('_')})
out = out / 'play'
out.mkdir(exist_ok=True)
render.__globals__['out'] = out
scene.render.resolution_x,scene.render.resolution_y = 960,824
scene.cycles.samples=10
cam.location = (9,-9,11.06)
cam.rotation_euler = (Vector((0,0,2.06))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.ortho_scale = 13.7
lavender=paint('Lilac',(.66,.5,1))
cream=paint('Cream wall',(1,.8,.55))
walnut=paint('Walnut',(.41,.14,.05))
leaf=paint('Leaf',(.28,.85,.07))
g=group()
box(g,walnut,0,0,-.23,8.48,8.48,.45,.16)
for j in range(12):
    box(g,wood if j%2 else cream,0,(j-5.5)*.69,0,8.36,.68,.13,.04)
box(g,lavender,-4.06,0,2.38,.26,8.35,4.87)
box(g,ice,0,4.06,2.38,8.34,.26,4.87)
box(g,milk,0,3.88,.26,8,.17,.4)
box(g,milk,-3.87,0,.26,.17,8,.4)
for x in [-.94,.94]:
    for z in [2.15,3.43]: box(g,blue,x+.34,3.88,z,1.91,.16,1.35)
for x in [-1.6,.34,2.28]: box(g,milk,x,3.78,2.79,.16,.29,2.83)
for z in [1.4,2.79,4.18]: box(g,milk,.34,3.78,z,4.06,.31,.16)
ball(g,lemon,1.52,3.72,3.47,.38,.08,.38)
for x in [-1.73,2.42]:
    for k in range(3): box(g,pink,x+.21*(k-1),3.49,2.86,.28,.46,3.07,.14)
# A little cushion bed is always present.
ball(g,violet,-.68,.74,.28,1.25,1.13,.3)
ball(g,pink,-.68,.74,.42,1.15,1.03,.31)
render('room')
# Рыжий котёнок лежит на подушке и смотрит на ребёнка.
fur=paint('Apricot',(1,.34,.034))
stripe=paint('Ginger',(.7,.14,.01))
pet=group(-.68,.74,.66,45)
ball(pet,fur,-.05,.12,.42,.79,.75,.58)
ball(pet,fur,-.81,.04,.31,.27,.63,.24)
ball(pet,milk,-.83,-.51,.31,.23)
for k in [-1,1]:
    ball(pet,milk,k*.46,-.57,.19,.29,.38,.2)
head=group()
head.parent=pet
head.location=(0,-.16,1.21)
head.rotation_euler.x=-.43
ball(head,fur,0,0,0,1.04,.85,.91)
for k in [-1,1]:
    for m,y,r in [(fur,0,.52),(pink,-.23,.32)]:
        bpy.ops.mesh.primitive_cone_add(vertices=3,radius1=r,radius2=.07,depth=.85 if m==fur else .57,
            location=(k*.66,y,.72),rotation=(0,k*.27,pi/2))
        soften(finish(head,m),.065)
    if '--sleep' in sys.argv:
        for j in range(-5,6):
            ball(head,ink,k*.42+j*.027,-.78-k*j*.011,.077+.002*j*j,.033)
    else:
        ball(head,ink,k*.42,-.754,.1,.15,.12,.186)
        ball(head,milk,k*.42-.036,-.867,.17,.045)
    ball(head,milk,k*.18,-.83,-.2,.27,.13,.19)
    ball(head,pink,k*.655,-.637,-.13,.116,.057,.062)
    ball(head,stripe,k*.26,-.594,.57,.072,.085,.185)
ball(head,stripe,0,-.62,.59,.083,.087,.23)
ball(head,walnut,0,-.965,-.08,.115,.065,.07)
if '--sleep' in sys.argv:
    render('sleep')
    sys.exit(0)
render('kitten')
if '--base-only' in sys.argv:
    sys.exit(0)

# Render transparent object layers through the same orthographic camera.
g=group(-.55,-.84,.12)
ball(g,mint,0,0,0,2.61,2.16,.057)
ball(g,milk,0,0,.04,2.39,1.92,.055)
ball(g,ice,0,0,.08,2.18,1.71,.053)
render('rug')
g=group(-3.23,1.97,.1)
for y in [-1.49,1.49]: box(g,walnut,0,y,1.63,1.1,.17,3.27)
for z in [.14,1.16,2.16,3.19]: box(g,wood,0,0,z,1.18,3.23,.18)
for j in range(3):
    for i in range(8):
        h=.58+(i*j%3)*.1
        box(g,[pink,red,gold,mint,blue,violet][(i+j)%6],0,(i-3.5)*.34,.25+j+h/2,.83,.3,h,.05)
        box(g,milk,.42,(i-3.5)*.34,.44+j,.04,.29,.07,.015)
render('shelf')
g=group(.48,2.89,.1)
for x in [-.93,.93]: box(g,walnut,x,0,.5,.3,.81,1)
box(g,wood,0,0,1,2.7,1.1,.26)
box(g,blue,0,0,1.8,2.36,.9,1.42,.24)
box(g,ice,0,-.41,1.8,2.14,.28,1.13)
for x,z,m in [(-.59,1.77,gold),(.46,2,red)]:
    ball(g,m,x,-.56,z,.3,.12,.19)
    ball(g,m,x-.27,-.56,z,.12,.1,.18)
    ball(g,ink,x+.14,-.67,z+.04,.04)
for j in range(12): ball(g,lemon if j%2 else milk,(j-5.5)*.17,-.55,1.32,.104,.09,.08)
render('tank')
g=group(-3.03,-2.36,.1)
box(g,violet,0,0,.43,1.23,1.25,.84,.24)
box(g,pink,0,0,.91,1.38,1.4,.32,.14)
for i in range(7):
    a=2*pi*i/7
    ball(g,leaf if i%2 else mint,.44*cos(a),.44*sin(a),1.52+.22*(i%3),.39,.33,.79)
render('plant')
g=group(3.12,2.97,.09)
ball(g,red,0,0,.17,.59,.59,.17)
box(g,gold,0,0,1.3,.16,.16,2.4)
bpy.ops.mesh.primitive_cone_add(vertices=40,radius1=.89,radius2=.49,depth=1.13,location=(0,0,2.85))
soften(finish(g,lemon),.09)
ball(g,gold,0,0,3.46,.17)
render('lamp')
g=group(2.98,.6,.1)
box(g,blue,0,0,.51,1.64,1.8,.89,.34)
box(g,blue,.59,0,1.15,.59,1.8,1.99,.29)
for y in [-.76,.76]: box(g,ice,0,y,.93,1.7,.39,1.3,.19)
box(g,milk,-.14,0,.99,1.33,1.21,.31)
render('chair')
g=group(-1.38,-2.75,.15,18)
for i,m in enumerate([blue,pink,gold]):
    box(g,m,0,0,.18+.33*i,1.31,.92,.35,.08)
    box(g,milk,0,-.48,.18+.33*i,1.12,.055,.18,.02)
render('books')
g=group(1.4,-2.61,.14)
for i,m in enumerate([mint,red,gold]):
    box(g,m,i%2*.73,0,.4+i//2*.77,.77,.77,.77,.13)
    ball(g,milk,i%2*.73,-.37,.4+i//2*.77,.16,.04,.16)
render('blocks')
g=group(2.03,-1.06,.89)
ball(g,lemon,0,0,0,.71)
ring(g,red,0,0,0,.65,.11)
ball(g,blue,0,0,.57,.45,.45,.19)
render('ball')
g=group(-3.81,-1.63,3.34)
box(g,gold,0,0,0,.21,2.45,1.94)
box(g,milk,.12,0,0,.11,2.19,1.69)
for i in range(5):ball(g,pink,.22,.46*cos(i*pi*.4),.46*sin(i*pi*.4),.09,.37,.31)
ball(g,gold,.34,0,0,.1,.29,.29)
render('frame')
g=group(-.16,-1.22,.33)
ball(g,wood,0,0,.48,.55,.49,.5)
ball(g,wood,0,0,1.12,.68,.64,.65)
for x in [-.44,.44]:
    ball(g,walnut,x,0,1.61,.26)
    ball(g,pink,x,-.18,1.61,.14)
    ball(g,ink,x*.57,-.56,1.27,.09)
    ball(g,wood,x,-.29,.29,.27)
ball(g,milk,0,-.56,.99,.32,.21,.23)
ball(g,ink,0,-.76,1.06,.13,.09,.094)
g.rotation_euler.z=.72
render('bear')
