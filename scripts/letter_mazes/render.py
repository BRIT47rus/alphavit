"""Render the letter walls with Blender in background mode. See build-letter-mazes.py."""
import sys, json, bpy
from math import cos, sin, pi, radians
from pathlib import Path
base=Path(__file__).parent
sys.dont_write_bytecode=True
sys.path.insert(0,str(base))
from figures import figure
from geometry import maze, arrows, accents, stars
size=1280
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.engine='BLENDER_WORKBENCH'
sh=sc.display.shading
sh.light='STUDIO'
sh.studio_light='paint.sl'
sh.color_type='MATERIAL'
sh.show_cavity=True
sh.cavity_type='WORLD'
sh.show_specular_highlight=True
sh.show_shadows=False
sc.display.render_aa='8'
sc.render.resolution_x=sc.render.resolution_y=size
sc.render.resolution_percentage=100
sc.view_settings.view_transform='Standard'
sc.render.image_settings.file_format='PNG'
sc.render.image_settings.color_mode='RGBA'
sc.render.film_transparent=True
bpy.ops.object.camera_add(location=(0,0,20))
cam=sc.camera=bpy.context.object
cam.data.type='ORTHO'
cam.data.ortho_scale=10
mats={}
def mat(color):
    if color in mats:return mats[color]
    m=mats[color]=bpy.data.materials.new(color)
    rgb=tuple((int(color[i:i+2],16)/255)**2.2 for i in [0,2,4])+(1,)
    m.diffuse_color=rgb
    return m

gold='FFAE13'
pink='FF7472'
def loc(x,y,z):return ((x-500)*.01,(500-y)*.01,z*.01)
def ball(x,y,z,rx,color,ry=None,rz=None,ang=0):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=16,location=loc(x,y,z))
    obj=bpy.context.object
    obj.scale=(rx/100,(ry or rx)/100,(rz or rx)/100)
    obj.rotation_euler.z=radians(ang)
    obj.data.materials.append(mat(color))
    for f in obj.data.polygons:f.use_smooth=True
    return obj
def tube(ps,z,r,color,caps=True):
    cu=bpy.data.curves.new('Line','CURVE')
    cu.dimensions='3D'
    cu.bevel_depth=r*.01
    cu.bevel_resolution=3
    cu.use_fill_caps=True
    spline=cu.splines.new('POLY')
    if ps[0]==ps[-1]:
        spline.use_cyclic_u=True
        caps=False
        ps=ps[:-1]
    spline.points.add(len(ps)-1)
    for p,(x,y) in zip(spline.points,ps):
        p.co=(*loc(x,y,z),1)
    o=bpy.data.objects.new('Line',cu)
    sc.collection.objects.link(o)
    cu.materials.append(mat(color))
    if caps:
        for x,y in [ps[0],ps[-1]]:ball(x,y,z,r,color)

def extrude(ps,z,h,b,color):
    cu=bpy.data.curves.new('Shape','CURVE')
    cu.dimensions='2D'
    cu.fill_mode='BOTH'
    cu.extrude=h/200
    cu.bevel_depth=b/100
    cu.bevel_resolution=6
    spline=cu.splines.new('POLY')
    spline.points.add(len(ps)-1)
    for p,(x,y) in zip(spline.points,ps):p.co=(*loc(x,y,0),1)
    spline.use_cyclic_u=True
    o=bpy.data.objects.new('Shape',cu)
    sc.collection.objects.link(o)
    o.location.z=z/100
    cu.materials.append(mat(color))
def star(x,y,r,tilt):
    ps=[(x+cos(i*pi/5+tilt)*r*(.73 if i%2==0 else .39),y+sin(i*pi/5+tilt)*r*(.73 if i%2==0 else .39)) for i in range(10)]
    extrude(ps,r*.39,r*.27,r*.25,gold)

# Render six separate models in a 3 × 2 atlas. One layer per shape
# keeps the line work identical to the corresponding colouring picture.
def atlas(pairs):
    sc.render.resolution_x=1200
    sc.render.resolution_y=800
    scale=1.62
    for i,pair in enumerate(pairs):
        for j,key in enumerate(('start','goal')):
            x=(i+.5)*1000/3
            y=(j+1)*1000/3
            def coords(ps):
                return [(x+u*scale,y+v*scale) for u,v in ps]
            for k,(kind,color,data) in enumerate(figure(pair[key])):
                z=k*30
                if kind=='ellipse':
                    u,v,rx,ry,a=data
                    ball(x+u*scale,y+v*scale,z,rx*scale,color,ry*scale,min(14,rx*scale*.67,ry*scale*.67),-a)
                elif kind=='poly':
                    extrude(coords(data),z,5,3.8,color)
                else:
                    width,ps=data
                    tube(coords(ps),z,scale*width/2,color)

if __name__ == '__main__':
    args=sys.argv[sys.argv.index('--')+1:]
    dest=Path(args[0])
    dest.mkdir(exist_ok=True,parents=True)
    manifest=json.loads((dest/'pairs.json').read_text(encoding='utf8')) if (dest/'pairs.json').exists() else {}
    stock=set(bpy.data.objects)
    palettes=[('007D83','009585'),('3846A4','4966CE'),('903081','B5418C'),
              ('076595','138AC1'),('7236A7','9654C7'),('087C51','27984D')]
    for task in args[1:]:
        path=dest/(task+'.png')
        if path.exists():continue
        for o in set(bpy.data.objects)-stock:bpy.data.objects.remove(o,do_unlink=True)
        bpy.data.orphans_purge(do_recursive=True)
        mats.clear()
        if task in manifest:
            atlas(manifest[task])
        else:
            letter,n=task.split('-')
            level=int(n)
            sc.render.resolution_x=sc.render.resolution_y=size
            walls,route=maze(letter,level)
            outer,inner=palettes[((0 if letter=='a' else 1 if letter=='o' else sum(map(ord,letter)))+level-1)%len(palettes)]
            for border,ps in walls:
                r=(9.6 if border else 7) if letter in ('a','o','l','p','n') else (7.5 if border else 5.3)
                tube(ps,r,r,outer if border else inner)
            for ps in accents(letter):tube(ps,10,10,outer)
            for (line,tips),color in zip(arrows(letter),['118742','DF3547']):
                tube(line,6,6,color)
                for t in tips:tube([t,line[-1]],6,6,color)
            for x,y,r in stars(letter):
                star(x,y,r,.18-pi/2)
                if r>=30:
                    sign=1 if x<500 else -1
                    ball(x+sign*50,y-53,8,8,inner)
                    ball(x-sign*48,y+47,7,7,pink)
        sc.render.filepath=str(path)
        bpy.ops.render.render(write_still=True)
