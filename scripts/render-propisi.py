"""python -B scripts/render-propisi.py [path/to/blender.exe]
Blender 5.3 renders transparent atlases. Pillow packs the tiles as WebP.
"""
import json
from math import cos, sin, pi
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
TILE = 420
COLS = 3


def models(name, ball, line, shape):
    snow, blue, ice, teal = 'F7FCFF', '2475AB', '91DDF2', '068E91'
    navy, orange, red, pink = '213653', 'FF8C2C', 'E64D50', 'F48788'
    cocoa, honey, cream = '975532', 'CE8546', 'FFDFB0'
    sides = (-1, 1)

    def eyes(y, z, dx):
        for s in sides:
            ball(s*dx, y, z, 6, navy, 8)
            ball(s*dx-2, y-3, z+6, 2, snow)
            ball(s*(dx+11), y+10, z-1, 8, pink, 4)

    def bobble(y, z, r, color):
        for s in sides:
            ball(48*s, y+21, z, 12, color, 14)
        ball(0, y, z, r, color, 33)
        for i in range(-4,5):
            ball(i*11, y+15, z+31, 8, ice, 12)
        ball(4, y-32, z+34, 15, snow)
        for i in range(8):
            ball(4+11*cos(i*pi/4), y-32+11*sin(i*pi/4), z+37, 6, snow)

    if name == 'зимний мишка':
        ball(0,62,28,57,honey,41)
        for s in sides:
            ball(57*s,-12,46,22,cocoa)
            ball(57*s,-12,65,13,cream)
        ball(0,6,74,63,honey,54)
        eyes(2,130,25)
        ball(0,21,133,26,cream,19)
        ball(0,15,154,10,navy,7)
        line([(-9,26),(0,31),(9,26)],157,2,navy)
        bobble(-48,122,53,blue)
        ball(0,55,138,63,blue,15)
        for i in range(-4,5):
            ball(i*13,55,153,6,ice if i%2==0 else teal,13)
        for s in sides:
            ball(54*s,74,163,25,honey,18)
            for j in range(3):
                ball(54*s+(j-1)*10,79,180,3,cocoa,5)
    elif name == 'снеговик':
        for s in sides:
            line([(36*s,42),(73*s,14),(82*s,1)],25,4,cocoa)
            line([(73*s,14),(89*s,12)],25,4,cocoa)
        ball(0,43,50,52,snow,47)
        ball(0,-15,69,46,snow,42)
        eyes(-15,116,21)
        shape([(-3,-10),(22,-4),(-3,1)],133,4,3,orange)
        line([(-9,6),(0,10),(9,6)],132,2,navy)
        bobble(-57,115,46,red)
        ball(0,23,130,49,teal,11)
        ball(26,42,137,10,teal,27,8,17)
        for y in (46,68):ball(-4,y,120,5,navy)
    elif name == 'ёлки':
        for j,(x,y,r) in enumerate([(-52,36,.61),(52,48,.57),(0,10,1)]):
            z=20+j*90
            line([(x,y),(x,y+74*r)],z,8*r,cocoa)
            for i in range(3):
                w=(51-8*i)*r
                b=y+(55-40*i)*r
                shape([(x-w,b),(x,b-62*r),(x+w,b)],z+i*18+6,6,6*r,teal if i%2==0 else blue)
                shape([(x-w*.73,b-21*r),(x,b-62*r),(x+w*.73,b-21*r),
                       (x+8*r,b-27*r),(x-10*r,b-17*r)],z+i*18+14,3,4*r,snow)
    elif name == 'карандаш':
        shape([(-33,-53),(33,-53),(33,50),(-33,50)],12,6,5,'FFAB24')
        shape([(-32,55),(32,55),(0,91)],13,5,3,cream)
        shape([(-9,82),(9,82),(0,94)],23,2,1,navy)
        ball(0,-63,24,37,red,24)
        line([(-31,-41),(31,-41)],42,9,ice)
        eyes(0,40,13)
        line([(-7,14),(0,19),(7,14)],48,2,navy)
    elif name == 'носорог':
        for s in sides:
            ball(s*46,-41,10,18,blue,33,12,-s*25)
        ball(0,0,34,67,'8CAAC7',57)
        eyes(-11,91,30)
        ball(0,28,101,51,'C3D3E0',33)
        shape([(-13,18),(4,-27),(13,18)],141,4,4,cream)
        for s in sides:ball(25*s,34,137,6,navy)
    elif name == 'шарики':
        for i,c in enumerate([blue,red,'FFC323']):
            x=(i-1)*49
            y=-47 if i==1 else -14
            line([(x,y+30),(0,79)],10,2,navy)
            ball(x,y,50+i*18,35,c,42)
            ball(x-14,y-20,92+i*18,5,snow,10,3,-28)
    elif name == 'съёмка':
        shape([(-72,-36),(72,-36),(72,48),(-72,48)],20,8,9,blue)
        line([(-48,-49),(-19,-49)],30,10,red)
        for i,(r,c) in enumerate([(46,snow),(37,navy),(25,teal)]):
            ball(0,6,60+42*i,r,c)
        ball(-9,-2,172,8,snow)
    elif name == 'подъём':
        shape([(-81,60),(11,-61),(78,60)],30,6,5,blue)
        shape([(-19,-25),(11,-61),(31,-25),(0,-15)],50,3,5,snow)
        line([(-75,8),(-24,-58),(-28,-32)],80,6,orange)
        line([(-24,-58),(-50,-50)],80,6,orange)
    elif name == 'подъезд':
        shape([(-61,-62),(61,-62),(61,55),(-61,55)],14,5,4,'FFBE62')
        for x in (-28,28):shape([(x-16,-49),(x+16,-49),(x+16,-22),(x-16,-22)],33,4,3,blue)
        shape([(-25,-6),(25,-6),(25,59),(-25,59)],37,4,2,teal)
        ball(14,27,49,5,snow)
        for i in range(3):line([(-33-9*i,55+i*11),(33+9*i,55+i*11)],55,6,blue)
        line([(-40,-10),(40,-10)],44,6,red)
    else:
        from figures import figure
        for i,(kind,c,data) in enumerate(figure({'ёжик':'ёж','медведь':'мишка'}.get(name,name))):
            z=i*21
            if kind=='ellipse':
                x,y,rx,ry,a=data
                ball(x,y,z,rx,c,ry,min(10,rx*.75,ry*.75),-a)
            elif kind=='poly':
                shape(data,z,4,2.2,c)
            else:
                w,ps=data
                line(ps,z,w/2,c)


def render():
    sys.dont_write_bytecode=True
    sys.path.insert(0,str(ROOT/'scripts/letter_mazes'))
    from render import ball, tube, extrude, sc, bpy, mats
    dest=Path(sys.argv[-1])
    names=json.loads((dest/'names.json').read_text(encoding='utf8'))
    sc.render.resolution_x=sc.render.resolution_y=TILE*COLS
    stock=set(bpy.data.objects)
    scale=1000/COLS/224
    for index in range(0,len(names),COLS**2):
        for obj in set(bpy.data.objects)-stock:
            bpy.data.objects.remove(obj,do_unlink=True)
        bpy.data.orphans_purge(do_recursive=True)
        mats.clear()
        for j,name in enumerate(names[index:index+COLS**2]):
            x=(j%COLS+.5)*1000/COLS
            y=(j//COLS+.5)*1000/COLS
            def coords(ps):
                return [(x+u*scale,y+v*scale) for u,v in ps]
            def sphere(u,v,z,rx,c,ry=None,rz=None,a=0):
                ball(x+u*scale,y+v*scale,z*scale,rx*scale,c,(ry or rx)*scale,(rz or rx)*scale,a)
            def line(ps,z,r,c):
                tube(coords(ps),z*scale,r*scale,c)
            def poly(ps,z,h,b,c):
                extrude(coords(ps),z*scale,h*scale,b*scale,c)
            models(name,sphere,line,poly)
        sc.render.filepath=str(dest/f'{index}.png')
        bpy.ops.render.render(write_still=True)


def build():
    import subprocess, shutil, tempfile
    from PIL import Image
    out=ROOT/'showcase/src/assets/propisi'
    out.mkdir(exist_ok=True)
    js="import {FIGURES} from './showcase/src/data/propisi.mjs'; console.log(JSON.stringify(FIGURES))"
    manifest=json.loads(subprocess.check_output(['node','--input-type=module','-e',js],cwd=ROOT))
    exe=sys.argv[1] if len(sys.argv)>1 else shutil.which('blender') or 'C:/Program Files/Blender Foundation/Blender 5.3/blender.exe'
    names=list(dict.fromkeys(manifest.values()))
    with tempfile.TemporaryDirectory(dir=ROOT/'scripts') as tmp:
        dest=Path(tmp)
        (dest/'names.json').write_text(json.dumps(names),encoding='utf8')
        subprocess.run([exe,'-b','--factory-startup','--python-exit-code','1','--python',str(Path(__file__).resolve()),'--',tmp],check=True)
        for key,word in manifest.items():
            i=names.index(word)
            chunk,j=divmod(i,COLS**2)
            x,y=j%COLS*TILE,j//COLS*TILE
            with Image.open(dest/f'{chunk*COLS**2}.png') as atlas:
                tile=atlas.crop((x,y,x+TILE,y+TILE))
                assert tile.getbbox() and min(tile.getbbox()[:2])>0 and max(tile.getbbox()[2:])<TILE,word
                tile.save(out/(key+'.webp'),quality=94,method=5)


if __name__=='__main__':
    if 'bpy' in sys.modules:
        render()
    else:
        build()
