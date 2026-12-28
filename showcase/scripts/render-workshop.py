"""Blender -b --factory-startup --python scripts/render-workshop.py"""
from pathlib import Path
import runpy
tools=runpy.run_path(str(Path(__file__).with_name('render-logogames.py')))
globals().update({k:v for k,v in tools.items() if not k.startswith('_')})
out=out/'workshop'
out.mkdir(exist_ok=True)
render.__globals__['out']=out
scene.cycles.samples=9
scene.render.resolution_x=scene.render.resolution_y=320
cam.data.ortho_scale=5.1
green=paint('Leaf',(.34,.81,.04))
brown=paint('Cocoa',(.36,.075,.026))
coral=paint('Orange',(1,.23,.043))
for n,m,fin in [('fish',gold,coral),('bluefish',ice,blue),('berryfish',pink,violet)]:
    g=group()
    for sign in (-1,1):
        ball(g,fin,1.58,sign*.46,0,.61,.41,.19)
        bpy.context.object.rotation_euler.z=sign*.71
        ball(g,fin,-.03,sign*.96,0,.68,.38,.2)
    ball(g,m,-.33,0,0,1.67,1.27,.64)
    ball(g,fin,.52,-.37,.51,.5,.28,.14)
    ball(g,milk,-1.23,.25,.53,.42)
    ball(g,ink,-1.3,.27,.87,.217)
    ball(g,milk,-1.36,.33,1.04,.07)
    ball(g,pink,-1.12,-.29,.57,.17,.1,.07)
    for i in range(3):ball(g,milk,-.14+.38*i,.55-.12*i,.57,.092)
    render(n)
g=group()
box(g,ice,0,0,0,3.98,3.87,1.25,.49)
box(g,milk,0,0,.61,3.48,3.36,.11,.05)
for x,y in [(-1.6,1.41),(-1.24,1.41),(1.54,-1.34)]:
    ball(g,ice,x,y,.81,.17,.28,.1)
    bpy.context.object.rotation_euler.z=-.6
render('ice')
g=group()
box(g,coral,0,-.8,0,3.74,1.8,1.44,.36)
box(g,gold,0,-.08,.32,4,.34,1.54)
for x in (-1.24,1.24):box(g,gold,x,-.86,.75,.32,1.53,.1)
box(g,milk,0,.57,0,2.1,1.33,.75)
ball(g,green,.48,1.36,0,.77,.32,.17)
bpy.context.object.rotation_euler.z=.53
ball(g,mint,-.37,1.2,0,.56,.27,.14)
bpy.context.object.rotation_euler.z=-.56
smile(g,0,-.84,.77,1.37)
render('sprout')
for i in range(5):
    g=group(0,-.45,0,-3,-9)
    box(g,brown,0,-.23,0,3.58,1.67,2.1,.28)
    for h in [-.73,-.14,.37]:box(g,coral,0,h,1.03,3.32,.46,.15,.07)
    for x in [-1.34,1.34]:box(g,gold,x,-.23,0,.32,1.74,2.28)
    box(g,gold,0,-1.02,0,3.66,.25,2.24)
    box(g,gold,0,.49,0,3.68,.24,2.28)
    for u in [-1,-.48,0,.48,1]:
        ball(g,lemon,u,.59,.19,.42,.3,.34)
    lid=group(0,.61,-1.05)
    lid.parent=g
    lid.rotation_euler.x=-i*.39
    box(lid,coral,0,.44,1.04,3.55,1.05,2.19,.33)
    for x in [-1.34,1.34]:box(lid,gold,x,.44,1.04,.35,1.16,2.24,.17)
    box(lid,gold,0,-.05,2.21,.83,.97,.18,.09)
    ball(lid,ink,0,-.01,2.32,.14)
    box(lid,ink,0,-.18,2.32,.16,.34,.07,.03)
    render('box-'+str(i))
g=group()
for i in range(8):
    a=pi*i/4
    box(g,gold,1.76*cos(a),1.76*sin(a),0,.55,.44,.28,.12,i*45)
ball(g,lemon,0,0,0,1.47,1.47,.73)
smile(g,0,0,.73,1.65)
render('sun')
g=group()
for j in range(3):
    ball(g,[coral,gold,red][j],0,-1.1+.36*j,0,1.42+.26*j,.29,.45)
box(g,brown,-.25,.52,0,.16,2.6,.21)
for j in range(6):
    box(g,[milk,ice][j%2],.54-j*.12,.02+j*.31,0,1.49-j*.23,.32,.29,.08)
render('boat')
g=group()
for j in range(7):
    a=2*pi*j/7
    ball(g,pink,1.18*cos(a),1.18*sin(a),0,.74,.74,.31)
ball(g,lemon,0,0,.21,1,1,.4)
smile(g,0,0,.64,1.16)
render('flower')
