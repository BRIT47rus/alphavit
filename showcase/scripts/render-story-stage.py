"""Blender -b --factory-startup --python scripts/render-story-stage.py"""
import runpy
from pathlib import Path
from math import sin,cos,pi
kit=runpy.run_path(str(Path(__file__).with_name('render-logogames.py')))
globals().update({k:v for k,v in kit.items() if not k.startswith('_')})
out=out/'story'
out.mkdir(exist_ok=True)
render.__globals__['out']=out
scene.render.resolution_x,scene.render.resolution_y=1120,600
scene.cycles.samples=9
cam.location=(0,-16,4.35)
cam.rotation_euler=(Vector((0,0,1.3))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.ortho_scale=12
moss=paint('Grass',(.28,.78,.055))
fir=paint('Pine',(.015,.39,.2))
trunk=paint('Cinnamon',(.5,.18,.054))
azure=paint('Cloud blue',(.32,.68,.99))
indigo=paint('Night',(.07,.04,.22))
iris=paint('Iris',(.19,.12,.43))
for night in [False,True]:
    g=group()
    ball(g,iris if night else moss,0,0,-1.15,10,8,2.4)
    for sign in (-1,1):
        for j in range(3):
            x=sign*(1.9+j*1.98)
            y=3.3+j*.27
            ball(g,(indigo if j%2 else iris) if night else (azure if j%2 else mint),x,y,.17,2,1.63,1.94+j*.38)
            if night:
                for k in range(4):
                    f=group(sign*(1.5+j*1.65+.37*k),1-j*.36,.84,0,sign*(k-2)*9)
                    box(f,[violet,blue,ice,pink][k],0,0,.32,.38,.38,.91+.77*(k%2),.12)
            else:
                for k in [-1,0,1]:
                    ball(g,milk,x+sign*k*.45,3.8,2.76+.38*(j%2),.51,.34,.26 if k else .45)
                for k in range(2):
                    x=sign*(1.89+1.57*j+k*.78)
                    y=1.42+.21*j
                    z=1.92+.83*k
                    box(g,trunk,x,y,1.24,.23,.23,1.34)
                    ball(g,fir if k else moss,x,y,z,.71,.65,.85+.3*k)
                    for h in [-1,1]:
                        ball(g,gold if k else red,x+.24*h,y-.62,z+.27*h,.108)
        for j in range(12):
            x=sign*(1.31+j*.44)
            y=-1.52+.58*sin(j*2.7)
            ball(g,(iris if j%2 else indigo) if night else (mint if j%2 else fir),x,y,.88,.57,.53,.42+.14*(j%3))
            if j%2:
                for k in range(5):
                    a=2*pi*k/5
                    ball(g,[ice,violet][j%3==0] if night else [milk,pink,gold][j%3],x+.174*cos(a),y-.34,1.39+.174*sin(a),.128)
                ball(g,lemon,x,y-.43,1.39,.136)
    render('summit' if night else 'meadow')
