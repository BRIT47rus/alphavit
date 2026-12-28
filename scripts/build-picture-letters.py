"""Export the existing toy geometry plus extra words for the letter search.
Run from the repo root with Python, Pillow, PyMuPDF and Node installed.
"""
from pathlib import Path
import subprocess
import json

from PIL import Image
import pymupdf
from letter_mazes.figures import figure, ink, white

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT/'showcase/src/data'
ART = ROOT/'showcase/src/assets/raskraski'


def symbols():
    js = """import { LETTER_MAZES } from './showcase/src/data/letterMazes.mjs';
    console.log(JSON.stringify(LETTER_MAZES.flatMap(l=>l.variants.flatMap(v=>[v.start,v.goal]))));"""
    words = json.loads(subprocess.check_output(['node','--input-type=module','-e',js],cwd=ROOT))
    shapes = {word:figure(word) for word in words}
    # The three additional letters occur inside words or at the end.
    def poly(color,*coords):
        return ('poly',color,list(zip(coords[::2],coords[1::2])))
    def ball(color,x,y,r,h=None):
        return ('ellipse',color,(x,y,r,h or r,0))
    def box(color,x,y,w,h):
        return poly(color,x,y,x+w,y,x+w,y+h,x,y+h)
    def line(*coords):
        return ('line',ink,(4,list(zip(coords[::2],coords[1::2]))))
    sky,blue,red,gold,teal,tan='A4E3FE','4188DA','F96456','FFBC27','55BFA7','CA824D'
    shapes.update({
        'подъезд':[box(tan,-51,-49,102,108),box(blue,-34,-30,68,89),box(sky,-24,-19,48,34),
            line(0,-19,0,15),box(red,-62,-58,124,15),ball(gold,23,30,4),box(sky,-58,53,116,10)],
        'съёмка':[box(blue,-31,-47,62,23),box(red,36,-40,15,12),box(teal,-64,-30,128,78),
            ball(sky,0,8,32),ball(blue,0,8,22),ball(white,-7,0,7),box(white,38,-19,16,11)],
        'подъём':[poly(blue,-65,58,7,-35,67,58),poly(white,-18,-3,7,-35,28,-1,12,-8,4,3,-6,-9),
            line(7,-34,7,-65),box(red,7,-65,39,19),poly(gold,-60,0,-36,-32,-36,-15,-2,-15,-2,4,-36,4,-36,22)],
        'объявление':[box(tan,-60,-53,120,107),box(white,-43,-41,86,77),ball(red,0,-39,6),
            line(-26,-18,26,-18),line(-26,-3,15,-3),line(-26,13,26,13),line(-17,25,-17,36),line(0,25,0,36),line(17,25,17,36)],
        'разъём':[box(sky,-38,-62,76,60),box(white,-28,-52,56,31),box(blue,-48,-14,96,59),
            box(teal,-14,45,28,20),line(-21,10,21,10),line(-21,23,21,23)],
        'подъёмный кран':[box(gold,-31,-47,24,108),box(gold,-65,-48,129,15),box(blue,-48,-32,45,37),
            line(47,-33,47,13,55,23,47,32,36,25),box(blue,-50,50,63,11),poly(gold,-60,-48,-20,-65,55,-48)],
        'медведь':figure('мишка'),
        'гвоздь':[box(sky,-12,-43,24,82),poly(blue,-12,39,0,64,12,39),box(blue,-35,-57,70,15)],
        'кисть':[poly(gold,-9,61,-15,-10,15,-10,9,61),box(sky,-19,-18,38,25),
            poly(blue,-19,-18,-27,-35,-22,-51,-2,-67,7,-46,22,-39,19,-18)],
    })
    return shapes


def simplify(value):
    if isinstance(value,(tuple,list)):
        return [simplify(v) for v in value]
    return round(value,1) if isinstance(value,float) else value


def paper(parts):
    for kind,color,data in parts:
        fill = 'black' if color==ink else 'white'
        if kind=='ellipse':
            x,y,rx,ry,a=data
            yield f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" transform="rotate({a} {x} {y})" fill="{fill}"/>'
        elif kind=='poly':
            pts=' '.join(f'{x},{y}' for x,y in data)
            yield f'<polygon points="{pts}" fill="{fill}"/>'
        else:
            w,ps=data
            pts=' '.join(f'{x},{y}' for x,y in ps)
            yield f'<polyline points="{pts}" fill="none" stroke-width="{min(w,4)}"/>'


def main():
    shapes={key:simplify(parts) for key,parts in symbols().items()}
    (DATA/'picture-words.json').write_text(json.dumps(shapes,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf8')
    for slug,word,d in [
        ('podezd','подъезд','M86 275H219V745H330C555 745 555 502 330 502H219'),
        ('syr','сыр','M109 275V745H224C389 745 389 502 224 502H109M493 275V745'),
        ('medved','медведь','M143 275V745H282C520 745 520 502 282 502H143')
    ]:
        pic=''.join(paper(shapes[word]))
        svg=f"""<svg width="1024" height="1024" xmlns="http://www.w3.org/2000/svg" fill="none" stroke-linecap="round" stroke-linejoin="round">
          <path d="{d}" stroke="black" stroke-width="108"/><path d="{d}" stroke="white" stroke-width="91"/>
          <g transform="translate(773 526) scale(3)" stroke="black" stroke-width="2.6">{pic}</g>
        </svg>"""
        with pymupdf.open(stream=svg.encode(),filetype='svg') as doc:
            pm=doc[0].get_pixmap(matrix=pymupdf.Matrix(2,2))
            im=Image.frombytes('RGB',(pm.width,pm.height),pm.samples)
            for sub,size in [('',1024),('preview',320)]:
                im.resize((size,size),Image.Resampling.LANCZOS).save(ART/sub/(slug+'.webp'),quality=96)

if __name__=='__main__':
    main()
