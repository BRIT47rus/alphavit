"""Generate cutting paths and catalogue thumbnails. Python + numpy, Pillow, PyMuPDF."""
import json
import subprocess
from pathlib import Path

import numpy as np
import pymupdf
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'src/assets/trafarety'
SCALE = 4
PAD = 40

# Rasterise only for measuring the outside of the drawing. The worksheet
# keeps the original vector artwork and a single closed quadratic path.
def raster(art, size, view):
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="{view}">{art}</svg>'
    with pymupdf.open(stream=svg.encode(), filetype='svg') as doc:
        pix = doc[0].get_pixmap()
        return Image.frombytes('RGB', (pix.width, pix.height), pix.samples)


def boundary(mask):
    y, x = np.where(mask)
    start = (int(x[0]), int(y[0]))
    edges = {}
    # Traverse clockwise, keeping the ink on the right.
    for dy, dx, sx, sy, ex, ey in [(-1,0,0,0,1,0),(0,1,1,0,1,1),
                                    (1,0,1,1,0,1),(0,-1,0,1,0,0)]:
        y, x = np.where(mask & ~np.roll(mask, (-dy,-dx), axis=(0,1)))
        edges.update(zip(zip(x+sx,y+sy), zip(x+ex,y+ey)))
    point = start
    curve = []
    while point in edges:
        curve.append(point)
        point = edges.pop(point)
        if point == start:
            return np.asarray(curve, dtype=float)


def smooth(points):
    # Sparse uniform samples with two passes of corner rounding.
    n = max(24, len(points)//14)
    p = points[np.linspace(0, len(points), n, endpoint=False, dtype=int)] / SCALE - PAD
    for _ in range(2):
        p = (np.roll(p,1,0) + 2*p + np.roll(p,-1,0))/4
    def pair(xy):
        return ' '.join(f'{v:.1f}'.removesuffix('.0') for v in xy)
    m = (p + np.roll(p,-1,0))/2
    return 'M'+pair(m[-1])+'Q'+' '.join(pair(a)+' '+pair(b) for a,b in zip(p,m))+'Z',p


def outline(art):
    size = 100+2*PAD
    img = raster(art, size*SCALE, f'-{PAD} -{PAD} {size} {size}')
    mask = np.array(img.convert('L')) < 185
    y,x = np.where(mask)
    # Increase the radius only for detached decorations. Check the actual
    # path encloses every marked pixel with room to spare for scissors.
    expanded = mask.copy()
    for step in range(1, 28):
        sides = [np.roll(expanded, shift, axis=axis) for axis in (0,1) for shift in (-SCALE,SCALE)]
        # A continuous first dilation keeps fine isolated strokes intact.
        if step==1:
            expanded = np.array(Image.fromarray(mask.astype('uint8')).filter(ImageFilter.MaxFilter(9)))>0
        else:
            expanded |= np.logical_or.reduce(sides)
            if step%3==0:
                expanded |= np.roll(expanded, 2, 0)|np.roll(expanded,-2,0)
                expanded |= np.roll(expanded, 2, 1)|np.roll(expanded,-2,1)
        if step not in (4,6,9,13,18,24,27):
            continue
        blur = Image.fromarray(expanded.astype('uint8')*255).filter(ImageFilter.GaussianBlur(step*1.35))
        edge = boundary(np.asarray(blur)>102)
        if edge is None:
            continue
        d, p = smooth(edge)
        test = raster(f'<path d="{d}" stroke="white" stroke-width="3" fill="black"/>',size*SCALE,f'-{PAD} -{PAD} {size} {size}')
        if np.max(np.asarray(test)[y,x,0]) < 20:
            lo,hi = p.min(axis=0),p.max(axis=0)
            cx,cy = (lo+hi)/2
            return dict(d=d, x=round(cx,1), y=round(cy,1), size=round(max(hi-lo)+3,1))
    raise ValueError('Could not enclose all details')


def main():
    js = """
    import { STENCILS } from './src/data/trafarety.mjs';
    import { drawing } from './scripts/stencil-motifs.mjs';
    const colors = ['#ffd88a','#9de4d1','#ffb6ad','#aed9ff','#d9c4fa'];
    console.log(JSON.stringify(STENCILS.map(({slug},i)=>[slug,drawing(slug),drawing(slug,colors[i%colors.length]), colors[i%colors.length]])));
    """
    items = json.loads(subprocess.check_output(['node','--input-type=module','-e',js],cwd=ROOT))
    OUT.mkdir(exist_ok=True)
    cuts = {}
    for slug,art,preview,color in items:
        try:
            cut = cuts[slug] = outline(art)
        except ValueError:
            print(slug)
            raise
        x,y,d,r = cut['x'],cut['y'],cut['d'],cut['size']*.64
        sticker = f'''<circle cx="{x}" cy="{y}" r="{r}" fill="{color}"/>
        <path d="{d}" fill="#20384c" fill-opacity="0.18" transform="translate(0 2)"/>
        <path d="{d}" fill="white" stroke="#283c54" stroke-width=".65"/>{preview}'''
        img = raster(sticker,512,f'{x-r} {y-r} {2*r} {2*r}')
        img.resize((256,256),Image.Resampling.LANCZOS).save(OUT/(slug+'.webp'), quality=91)
    payload = json.dumps(cuts,ensure_ascii=False,indent=2)
    (ROOT/'src/data/stencil-cuts.json').write_text(payload+'\n',encoding='utf8')
    print(len(cuts),'closed paths and previews')


if __name__ == '__main__':
    main()
