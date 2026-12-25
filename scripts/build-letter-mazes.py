"""Лабиринты-буквы для /pechat/labirinty/ (2026-12-24, вариант 2).

Буква рисуется шрифтом (Arial Bold: контур и форма всегда верные), внутри неё
идеальный лабиринт (остовное дерево по клеткам: путь от входа до выхода есть
всегда, тупиков-карманов нет). Вход слева и выход справа - проёмы в контуре,
у каждого - стрелка и картинка-слово (иконки из showcase/src/assets).

Запуск: python scripts/build-letter-mazes.py [--only a,b] [--seed-base 1]
Пишет showcase/src/assets/labirinty/bukva-<slug>-<n>.webp (1024x1024, белый фон).
Данные вариантов - showcase/src/data/letterMazes.mjs (slug, variants[start, goal]).
"""
import argparse
import json
import math
import os
import random
import subprocess
import unicodedata
from collections import deque

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
ASSETS = os.path.join(ROOT, 'showcase', 'src', 'assets')
OUT = os.path.join(ASSETS, 'labirinty')
FONT = r'C:\Windows\Fonts\arialbd.ttf'
SIZE = 1024
CELL = 22          # размер клетки лабиринта, px
OUTLINE = 12       # толщина контура буквы
WALL = 8           # толщина стен лабиринта
ICON = 150         # сторона картинки-слова
MARGIN_ERODE = 9   # стены не заходят в контур

def load_data():
    # данные выгружаем файлом в UTF-8 (вывод node в консоль Windows ломает кириллицу)
    tmp = os.path.join(os.environ.get('TEMP', '.'), 'letter-mazes-data.json')
    node = (
        "import fs from 'node:fs';"
        "import { LETTER_MAZES } from './showcase/src/data/letterMazes.mjs';"
        "import { RASKRASKI } from './showcase/src/data/raskraski.mjs';"
        "import { BZ_WORDS } from './showcase/src/data/bukvyZadaniya.mjs';"
        "const img={}, emoji={};"
        "for (const k of Object.keys(BZ_WORDS)) { if (BZ_WORDS[k].img) img[k]=BZ_WORDS[k].img; emoji[k]=BZ_WORDS[k].emoji; }"
        "const letters = Object.fromEntries(RASKRASKI.map(r=>[r.slug,r.letter]));"
        f"fs.writeFileSync({json.dumps(tmp)}, JSON.stringify({{mazes: LETTER_MAZES, img, emoji, letters}}), 'utf8');"
    )
    out = subprocess.run(['node', '--input-type=module', '-e', node], cwd=ROOT, capture_output=True, text=True)
    if out.returncode:
        raise SystemExit(out.stderr)
    with open(tmp, encoding='utf-8') as f:
        return json.load(f)


def glyph_mask(letter):
    if letter == 'Ё':
        # в шрифте нет глифа Ё (точки выходят квадратами): буква Е + две точки вручную
        base = glyph_mask_at('Е', 620, 440)
        d = ImageDraw.Draw(base)
        bb = base.getbbox()
        cx = (bb[0] + bb[2]) / 2
        top = bb[1]
        r = 34
        for dx in (-70, 70):
            d.ellipse([cx + dx - r, top - 110 - r, cx + dx + r, top - 110 + r], fill=255)
        return base
    return glyph_mask_at(letter, 720, 470)


def glyph_mask_at(letter, target_h, target_w):
    font = ImageFont.truetype(FONT, 1000)
    bbox = font.getbbox(letter)
    w, h = bbox[2] - bbox[0], bbox[3] - bbox[1]
    scale = min(target_h / h, target_w / w)
    font = ImageFont.truetype(FONT, int(1000 * scale))
    bbox = font.getbbox(letter)
    w, h = bbox[2] - bbox[0], bbox[3] - bbox[1]
    img = Image.new('L', (SIZE, SIZE), 0)
    d = ImageDraw.Draw(img)
    x = (SIZE - w) // 2 - bbox[0]
    y = (SIZE - h) // 2 - bbox[1]
    d.text((x, y), letter, font=font, fill=255)
    return img


def cells_of(mask):
    # клетки: центры в сетке CELL, внутри маски (с отступом от контура)
    inner = mask.filter(ImageFilter.MinFilter(2 * MARGIN_ERODE + 1))
    px = inner.load()
    off = SIZE // 2 % CELL
    cols = list(range(off, SIZE, CELL))
    rows = list(range(off, SIZE, CELL))
    inside = {}
    for r, cy in enumerate(rows):
        for c, cx in enumerate(cols):
            if px[cx, cy] > 127:
                inside[(r, c)] = (cx, cy)
    return inside, rows, cols


def largest_component(inside):
    seen = set(); best = []
    for start in inside:
        if start in seen: continue
        comp = []; q = deque([start]); seen.add(start)
        while q:
            r, c = q.popleft(); comp.append((r, c))
            for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                n = (r + dr, c + dc)
                if n in inside and n not in seen:
                    seen.add(n); q.append(n)
        if len(comp) > len(best): best = comp
    return set(best)


def perfect_maze(cells, rnd):
    # остовное дерево (recursive backtracker): связи между соседними клетками
    start = min(cells)
    visited = {start}; links = set(); stack = [start]
    while stack:
        r, c = stack[-1]
        nbrs = [(r + dr, c + dc) for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1))]
        nbrs = [n for n in nbrs if n in cells and n not in visited]
        if not nbrs:
            stack.pop(); continue
        n = rnd.choice(nbrs)
        links.add(frozenset((stack[-1], n)))
        visited.add(n); stack.append(n)
    return links


def opening_candidates(mask, cells, side):
    # клетки главной компоненты, у которых соседняя по сетке клетка уже вне буквы
    dc = -1 if side == 'L' else 1
    return [(r, c) for (r, c) in cells if (r, c + dc) not in cells]


cells_coord = {}


def draw_maze(letter, variant, rnd, icons, out_path):
    mask = glyph_mask(letter)
    global cells_coord
    inside, rows, cols = cells_of(mask)
    cells = largest_component(inside)
    cells_coord = {k: inside[k] for k in cells}
    px = mask.load()

    left = opening_candidates(mask, cells, 'L')
    right = opening_candidates(mask, cells, 'R')
    if not left or not right:
        raise RuntimeError(f'нет проёмов у {letter}')
    # входы: самые левые/правые 30% кандидатов, выбор по варианту
    left.sort(key=lambda k: cells_coord[k][0]); right.sort(key=lambda k: -cells_coord[k][0])
    entrance = rnd.choice(left[: max(1, len(left) * 3 // 10)])
    exit_ = rnd.choice(right[: max(1, len(right) * 3 // 10)])

    links = perfect_maze(cells, rnd)
    # стены: между соседними клетками без связи (внутри маски)
    img = Image.new('RGB', (SIZE, SIZE), (255, 255, 255))
    d = ImageDraw.Draw(img)

    # контур буквы: тонкая кромка маски
    edge = ImageChops.subtract(mask, mask.filter(ImageFilter.MinFilter(2 * (OUTLINE // 2) + 1)))
    img.paste((0, 0, 0), mask=edge)

    half = CELL / 2
    for (r, c) in cells:
        cx, cy = cells_coord[(r, c)]
        for dr, dc in ((0, 1), (1, 0)):
            n = (r + dr, c + dc)
            if n not in cells: continue
            if frozenset(((r, c), n)) in links: continue
            nx, ny = cells_coord[n]
            if dc:  # вертикальная стена между (r,c) и (r,c+1)
                x = cx + half; d.line([(x, cy - half), (x, cy + half)], fill=(0, 0, 0), width=WALL)
            else:
                y = cy + half; d.line([(cx - half, y), (cx + half, y)], fill=(0, 0, 0), width=WALL)

    # проёмы: вырезаем контур у входа и выхода
    def punch(k, side):
        cx, cy = cells_coord[k]
        edge_x = cx - (CELL // 2 + OUTLINE + 2) if side == 'L' else cx + (CELL // 2 + OUTLINE + 2)
        # граница маски в этой строке
        xs = [x for x in range(SIZE) if px[x, cy] > 127]
        bx = min(xs) if side == 'L' else max(xs)
        if side == 'L':
            d.rectangle([bx - OUTLINE - 3, cy - 14, bx + 6, cy + 14], fill=(255, 255, 255))
        else:
            d.rectangle([bx - 6, cy - 14, bx + OUTLINE + 3, cy + 14], fill=(255, 255, 255))
        return bx

    # проверка прохода по пикселям: внешняя область - это то, что достижимо с края
    # картинки ДО пробивания проёмов (контур тогда замкнут)
    ext = exterior_pixels(img)
    bxL = punch(entrance, 'L')
    bxR = punch(exit_, 'R')
    ey = cells_coord[entrance][1]; xy = cells_coord[exit_][1]
    ok_path = pixel_path(img, ext, (cells_coord[entrance][0], ey), (cells_coord[exit_][0], xy))

    # иконки и стрелки
    def paste_icon(path, cx, cy):
        ic = Image.open(path).convert('RGB')
        g = ic.convert('L').point(lambda v: 255 if v < 245 else 0)
        bb = g.getbbox()
        if bb: ic = ic.crop(bb)
        ic.thumbnail((ICON, ICON), Image.LANCZOS)
        img.paste(ic, (int(cx - ic.width / 2), int(cy - ic.height / 2)))
        return ic

    def arrow(x1, y1, x2, y2):
        d.line([(x1, y1), (x2, y2)], fill=(0, 0, 0), width=5)
        ang = math.atan2(y2 - y1, x2 - x1)
        L = 18
        p1 = (x2 - L * math.cos(ang - 0.45), y2 - L * math.sin(ang - 0.45))
        p2 = (x2 - L * math.cos(ang + 0.45), y2 - L * math.sin(ang + 0.45))
        d.polygon([(x2, y2), p1, p2], fill=(0, 0, 0))

    # левая иконка (старт): слева от входа, на высоте входа
    lx = 20 + ICON // 2
    ly = min(max(ey, ICON // 2 + 10), SIZE - ICON // 2 - 10)
    ic = paste_icon(icons['start'], lx, ly)
    arrow(lx + ic.width // 2 + 14, ly, bxL - 22, ey)

    rx = SIZE - 20 - ICON // 2
    ry = min(max(xy, ICON // 2 + 10), SIZE - ICON // 2 - 10)
    ic2 = paste_icon(icons['goal'], rx, ry)
    arrow(bxR + OUTLINE + 22, xy, rx - ic2.width // 2 - 14, ry)

    img.save(out_path, 'WEBP', quality=82, method=6)
    return dict(entrance=cells_coord[entrance], exit=cells_coord[exit_], cells=len(cells), path_ok=ok_path)


def exterior_pixels(img):
    # белые пиксели, связанные с краем картинки (шаг 2 px)
    g = img.convert('L').resize((SIZE // 2, SIZE // 2), Image.NEAREST)
    w, h = g.size
    px = g.load()
    seen = bytearray(w * h)
    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            if px[x, y] > 127 and not seen[y * w + x]: seen[y * w + x] = 1; q.append((x, y))
    for y in range(h):
        for x in (0, w - 1):
            if px[x, y] > 127 and not seen[y * w + x]: seen[y * w + x] = 1; q.append((x, y))
    while q:
        x, y = q.popleft()
        for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
            if 0 <= nx < w and 0 <= ny < h and px[nx, ny] > 127 and not seen[ny * w + nx]:
                seen[ny * w + nx] = 1; q.append((nx, ny))
    return seen, w


def pixel_path(img, ext, a, b):
    # путь от входа до выхода по белым пикселям, не заходя во внешнюю область
    seen_ext, w = ext
    g = img.convert('L').resize((SIZE // 2, SIZE // 2), Image.NEAREST)
    px = g.load()
    h = SIZE // 2
    start = (a[0] // 2, a[1] // 2)
    goal = (b[0] // 2, b[1] // 2)
    seen = bytearray(w * h)
    q = deque([start]); seen[start[1] * w + start[0]] = 1
    while q:
        x, y = q.popleft()
        if (x, y) == goal: return True
        for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
            if 0 <= nx < w and 0 <= ny < h and px[nx, ny] > 127 and not seen[ny * w + nx] and not seen_ext[ny * w + nx]:
                seen[ny * w + nx] = 1; q.append((nx, ny))
    return False


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--only', default='')
    ap.add_argument('--seed-base', type=int, default=1)
    args = ap.parse_args()
    data = load_data()
    os.makedirs(OUT, exist_ok=True)
    only = set(s for s in args.only.split(',') if s)
    pool = sorted(data['img'].keys())
    subs = []
    for m in data['mazes']:
        slug = m['slug']
        if only and slug not in only: continue
        letter = unicodedata.normalize('NFC', data['letters'][slug])
        used = set(w for v in m['variants'] for w in (v['start'], v['goal']) if w in data['img'])
        for i, v in enumerate(m['variants']):
            n = i + 1
            icons = {}
            for key in ('start', 'goal'):
                w = v[key]
                if w not in data['img']:
                    cand = [p for p in pool if p not in used]
                    rep = random.Random(f'{slug}-{n}-{key}').choice(cand)
                    used.add(rep)
                    subs.append((slug, n, key, w, rep))
                    v[key] = rep
                    v[key + 'Emoji'] = data['emoji'].get(rep, '')
                    w = rep
                icons[key] = os.path.join(ASSETS, data['img'][w] + '.webp')
            rnd = random.Random(f'{slug}-{n}-{args.seed_base}')
            out = os.path.join(OUT, f'bukva-{slug}-{n}.webp')
            info = draw_maze(letter, v, rnd, icons, out)
            print(slug, n, letter, info, flush=True)
    if subs:
        with open(os.path.join(ROOT, 'scripts', 'letter-mazes-substitutions.json'), 'w', encoding='utf-8') as f:
            json.dump(subs, f, ensure_ascii=False, indent=1)
    print('замены слов без картинок:', len(subs))


if __name__ == '__main__':
    main()


