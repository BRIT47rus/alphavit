"""Лабиринты для витрины. Python 3 + Pillow, Node, Blender 5.3 (фоновые рендеры).

python scripts/build-letter-mazes.py [--only a,yo] [--blender .../blender.exe]
Для продолжения прерванного рендера используйте тот же --cache DIR.
После изменения геометрии, палитры или слов нужен новый каталог кэша.
"""
import argparse
import json
from pathlib import Path
import shutil
import subprocess
from tempfile import TemporaryDirectory
from math import cos, sin, pi
from PIL import Image, ImageFilter, ImageDraw, ImageChops

from letter_mazes.geometry import maze, layout, arrows, accents, stars
from letter_mazes.figures import figure, ink

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'showcase/src/assets/labirinty'
RENDER = ROOT / 'scripts/letter_mazes/render.py'


def pairs():
    js = """import {LETTER_MAZES} from './showcase/src/data/letterMazes.mjs';
    console.log(JSON.stringify(Object.fromEntries(LETTER_MAZES.map(m=>[m.slug,m.variants]))));"""
    return json.loads(subprocess.check_output(['node', '--input-type=module', '-e', js], cwd=ROOT))


def render(cache, data, blender):
    icons = cache / 'icons'
    icons.mkdir(exist_ok=True, parents=True)
    (icons / 'pairs.json').write_text(json.dumps(data), encoding='utf8')
    tasks = [f'{slug}-{n}' for slug in data for n in range(1,4)]
    for dest, names in [(cache / 'final', tasks), (icons, list(data))]:
        if all((dest / (key+'.png')).exists() for key in names):
            continue
        subprocess.run([blender,'-b','--factory-startup','--python-exit-code','1',
                        '--python',str(RENDER),'--',str(dest),*names], check=True)


def path(ps, width, closed=False, fill='none'):
    coords = ' '.join(f'{x:.2f},{y:.2f}' for x,y in ps)
    return f'<polyline points="{coords}" stroke-width="{width}" fill="{fill}"/>' if not closed else (
        f'<polygon points="{coords}" stroke-width="{width}" fill="{fill}"/>')


def character(word):
    for kind, color, data in figure(word):
        if kind == 'line':
            w, pts = data
            if w <= 6 or color == ink:
                yield path(pts, min(w,4))
            else:
                yield path(pts, w+2)
                yield path(pts, w-3).replace('<polyline ', '<polyline stroke="white" ')
        elif kind == 'poly':
            yield path(data, 3.2, True, 'white')
        else:
            x,y,rx,ry,a = data
            fill = 'black' if color == ink or (rx < 6 and color != 'FFF8E9') else 'white'
            sw = 0 if rx < 3 else 3.2
            yield (f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" transform="rotate({a} {x} {y})" '
                   f'stroke-width="{sw}" fill="{fill}"/>')


def outline(slug, walls, figures):
    yield '<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="1280" viewBox="0 0 1000 1000">'
    yield '<rect width="1000" height="1000" fill="white"/>'
    yield '<g stroke="black" stroke-linecap="round" stroke-linejoin="round" fill="none">'
    for outer, ps in walls:
        yield path(ps, 10 if outer else 6)
    for ps in accents(slug):
        yield path(ps, 10)
    for curve, tips in arrows(slug):
        yield path(curve, 8)
        yield path([tips[0],curve[-1],tips[1]], 8)
    for x,y,r in stars(slug):
        pts = [(x+cos(i*pi/5-1.39)*r*(1 if i%2==0 else .54),
                y+sin(i*pi/5-1.39)*r*(1 if i%2==0 else .54)) for i in range(10)]
        yield path(pts, 4, True)
    for word,x,y,scale in figures:
        yield f'<g transform="translate({x} {y}) scale({scale:.4f})">'
        yield from character(word)
        yield '</g>'
    yield '</g></svg>'


def add_layer(canvas, layer, blur, offset):
    alpha = layer.getchannel('A')
    shade = alpha.filter(ImageFilter.GaussianBlur(blur)).point(lambda a: a*.24)
    canvas.paste((32,54,88), (0,offset), shade)
    canvas.paste(layer, (0,0), alpha)


def generate(cache, slug, variants):
    atlas = Image.open(cache / 'icons' / (slug+'.png')).convert('RGBA')
    last = 0
    for level, pair in enumerate(variants, 1):
        walls, route = maze(slug, level)
        if len(route) <= last:
            raise ValueError(f'{slug}: варианты должны идти по возрастанию длины пути')
        last = len(route)
        field = Image.open(cache / 'final' / f'{slug}-{level}.png').convert('RGBA')
        scale = field.width / 1000
        chars = Image.new('RGBA',field.size)
        specs = []
        for j, ((x,y),key) in enumerate(zip(layout(slug)[0], ('start','goal'))):
            tile = atlas.crop(((level-1)*400,j*400,level*400,(j+1)*400))
            left,top,right,bottom = tile.getbbox()
            radius = max(200-left, right-200, 200-top, bottom-200)
            factor = min(1.3, 74*1.944/radius)
            specs.append((pair[key],x,y,factor))
            side = round(400*scale*factor/1.944)
            chars.alpha_composite(tile.resize((side,side), Image.Resampling.LANCZOS),
                                  (round(x*scale-side/2),round(y*scale-side/2)))
        if ImageChops.multiply(field.getchannel('A'), chars.getchannel('A')).getextrema()[1]>32:
            raise ValueError(f'{slug}-{level}: перекрытие картинки и поля')
        canvas = Image.new('RGB', field.size, 'white')
        add_layer(canvas, field, 4, 5)
        add_layer(canvas, chars, 8, 8)
        name = f'bukva-{slug}-{level}'
        target = OUT / (name+'.webp')
        canvas.save(target, quality=91, method=5)
        (OUT / (name+'.svg')).write_text('\n'.join(outline(slug,walls,specs)),encoding='utf8')
        # Trace a broad pencil through the actual encoded print asset.
        mask = Image.new('L', field.size)
        ImageDraw.Draw(mask).line([(x*scale,y*scale) for x,y in route],255,width=18,joint='curve')
        lo = Image.composite(
            Image.open(target).convert('L'), Image.new('L', field.size,255), mask).getextrema()[0]
        if lo < 180:
            raise ValueError(f'{name}: проверьте проход, яркость {lo}')
        print(name, len(route)//2, lo, flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--blender', default=shutil.which('blender') or
                        'C:/Program Files/Blender Foundation/Blender 5.3/blender.exe')
    parser.add_argument('--only', default='')
    parser.add_argument('--cache', type=Path)
    args = parser.parse_args()
    data = pairs()
    if args.only:
        data = {slug:data[slug] for slug in args.only.split(',')}
    OUT.mkdir(exist_ok=True, parents=True)
    # Blender interprets braces and # in Windows sandbox TEMP paths as templates.
    with TemporaryDirectory(dir=RENDER.parent, prefix='render-') as tmp:
        cache = (args.cache or Path(tmp)).resolve()
        render(cache,data,args.blender)
        for slug,variants in data.items():
            generate(cache,slug,variants)


if __name__ == '__main__':
    main()

