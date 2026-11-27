#!/usr/bin/env python3
"""
Подгонка раскрасок под холст (src/app/coloring-canvas.tsx).

Оригиналы (сканы) лежат в assets/paints/source/ - при первом запуске сюда
копируется всё из assets/paints/. Из них скрипт делает квадратные webp в
assets/paints/ (имена файлов не меняются, require() в data/coloringData.ts
остаётся прежним):
  1. срезает полосу EDGE_CUT у края - там тонкая тёмная рамка и тень скана;
  2. осветляет серую «бумагу» до чисто белой (точка PAPER);
  3. обрезает по контуру (линии темнее INK) и вписывает в квадрат так, чтобы
     рисунок занимал FILL стороны - остальное белые поля (отступ от края).

Запуск (Pillow: python -m pip install pillow):
  python scripts/fit-paints.py
Повторный запуск идемпотентен: читает всегда из source/.
"""
from pathlib import Path
import shutil

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
PAINTS = ROOT / "assets" / "paints"
SOURCE = PAINTS / "source"

FILL = 0.86  # доля квадрата, которую занимает рисунок (поля по ~7% с каждой стороны)
OUT = 1024  # сторона выходного квадрата, px
EDGE_CUT = 0.015  # полоса у края (доля стороны): рамка и тени скана
INK = 200  # порог тёмной линии контура
PAPER = 220  # белая точка: всё светлее уходит в чистый белый


def fit(src: Path, dst: Path) -> tuple:
    im = Image.open(src).convert("RGB")
    w, h = im.size

    mask = im.convert("L").point(lambda v: 255 if v < INK else 0)
    draw = ImageDraw.Draw(mask)
    cut_x, cut_y = int(w * EDGE_CUT), int(h * EDGE_CUT)
    draw.rectangle([0, 0, w, cut_y], fill=0)
    draw.rectangle([0, h - cut_y, w, h], fill=0)
    draw.rectangle([0, 0, cut_x, h], fill=0)
    draw.rectangle([w - cut_x, 0, w, h], fill=0)
    left, top, right, bottom = mask.getbbox()

    im = im.point(lambda v: min(255, int(v * 255 / PAPER)))

    side = int(round(max(right - left, bottom - top) / FILL))
    cx, cy = (left + right) / 2, (top + bottom) / 2
    pad = side
    big = Image.new("RGB", (w + 2 * pad, h + 2 * pad), (255, 255, 255))
    big.paste(im, (pad, pad))
    x0 = int(round(cx + pad - side / 2))
    y0 = int(round(cy + pad - side / 2))
    square = big.crop((x0, y0, x0 + side, y0 + side))
    square = square.resize((OUT, OUT), Image.LANCZOS)
    square.save(dst, "WEBP", quality=92, method=6)
    return (right - left, bottom - top, side)


def main() -> None:
    if not SOURCE.exists():
        SOURCE.mkdir(parents=True)
    # Новые оригиналы (владелец добавил webp в paints/) копируем в source,
    # уже обработанные не трогаем - source остаётся эталоном.
    copied = 0
    for f in PAINTS.glob("*.webp"):
        src_copy = SOURCE / f.name
        if not src_copy.exists():
            shutil.copy2(f, src_copy)
            copied += 1
    if copied:
        print(f"скопированы новые оригиналы: {copied}")

    for src in sorted(SOURCE.glob("*.webp")):
        dst = PAINTS / src.name
        cw, ch, side = fit(src, dst)
        print(f"{src.name}: контур {cw}x{ch} -> квадрат {side}px -> {dst.name} ({OUT}px)")


if __name__ == "__main__":
    main()
