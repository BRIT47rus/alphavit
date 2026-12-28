"""Blender -b --factory-startup -P scripts/render-puzzle-toys.py -- OUTPUT_DIRECTORY"""
import importlib
import math
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
studio = importlib.import_module('render-playsets')
box, orb, star, roll = studio.box, studio.orb, studio.star, studio.roll
mat, shot, clear = studio.mat, studio.shot, studio.clear
gold, honey, white, cream = studio.gold, studio.honey, studio.white, studio.cream
ink, blue, red, navy = studio.dark, studio.blue, studio.red, studio.navy
aqua = mat('0EC9D4', .26)
oak = mat('BD5424')
caramel = mat('EE943C')
maple = mat('FFE4A4')
darkwood = mat('833524')
shiny = mat('FFDE45', .22, .27, .46)


def chest(opened):
    clear()
    # Крышка вращается вокруг задней петли. Проекция основания одинакова.
    angle = math.radians(103 if opened else 0)

    def lid(x, depth, z, dims, color, bevel):
        y1 = .52 + depth*math.cos(angle) + z*math.sin(angle)
        z1 = 1.17 - depth*math.sin(angle) + z*math.cos(angle)
        box((x, y1, z1), dims, color, bevel, (-angle, 0, 0))

    box((0, 0, .655), (2.39, 1.2, 1.03), blue, .13)
    for i in range(3):
        box((0, -.586, .393+.257*i), (2.33, .123, .24), aqua, .045)
    box((0, 0, .22), (2.5, 1.32, .19), honey, .075)
    box((0, 0, 1.09), (2.52, 1.32, .17), gold, .072)
    lid(0, -.52, .332, (2.45, 1.28, .684), blue, .225)
    lid(0, -.52, .07, (2.52, 1.32, .151), honey, .06)
    lid(0, -.52, -.022, (2.12, 1.04, .10), navy, .045)
    for d in (-1, 1):
        x = d*.919
        lid(x, -.52, .352, (.237, 1.369, .75), gold, .094)
        box((x, -.609, .631), (.233, .16, 1.015), honey, .052)
        for z in (.394, .897):
            orb((x, -.707, z), (.062, .038, .062), cream)
        box((x, 0, .107), (.41, 1.177, .19), oak, .073)
        orb((d*.596, -.663, .642), (.069, .035, .07), gold)
    if opened:
        for i in range(-5, 6):
            for j in range(2):
                roll((i*.193, -.15-.22*j, 1.12+.113*j), .194, .15, honey if j==0 else gold,
                     (math.pi/2+.28*math.cos(i), i*.34, i*.53), .024)
        star(0, -.56, 1.941, .744, shiny)
        for d in (-1, 1):
            orb((d*.167, -.692, 1.946), (.055, .039, .087), ink)
            orb((d*.171, -.727, 1.978), .018, white)
            orb((d*.053, -.697, 1.805), (.068, .023, .029), ink, (0, -d*.4, 0))
            star(d*1.109, -.32, 2.35, .176, shiny)
        star(0, -.683, .66, .332, gold)
    else:
        roll((0, -.69, .902), .376, .202, honey, b=.052)
        roll((0, -.798, .902), .29, .059, gold)
        roll((0, -.844, .977), .109, .054, ink)
        box((0, -.842, .826), (.115, .066, .23), ink, .017)
    shot('chest-open' if opened else 'chest', 1.344, 2.846, (-.83, -10, 1.32), 352, 352)


def rim(size, thickness, y, depth, color, bevel):
    # Overlapping rails with rounded ends, leaving the centre transparent.
    for d in (-1, 1):
        centre = d*(size-thickness)/2
        box((centre, y, 0), (thickness, depth, size), color, bevel)
        box((0, y-.004, centre), (size, depth, thickness), color, bevel)


def puzzle_frame():
    clear()
    rim(5.35, .217, 0, .3, darkwood, .064)
    rim(5.336, .204, -.129, .223, caramel, .071)
    rim(5.179, .059, -.231, .083, maple, .023)
    for x in (-2.568, 2.568):
        for z in (-2.568, 2.568):
            roll((x, -.241, z), .128, .134, honey, b=.035)
            star(x, -.323, z, .096, cream)
    shot('puzzle-frame', 0, 5.416, (0, -10, 0), 768, 768)


def key():
    clear()
    box((0, 0, 0), (2.31, .506, 2.281), oak, .237)
    box((0, -.161, .051), (2.307, .421, 2.237), caramel, .209)
    box((0, -.268, .094), (2.275, .351, 2.168), maple, .169)
    box((0, -.411, .094), (1.942, .126, 1.848), oak, .062)
    shot('letter-key', 0, 2.39, (0, -10, 1.493), 288, 288)
    clear()
    box((0, 0, 0), (2.28, .421, 2.28), honey, .208)
    box((0, -.141, 0), (2.194, .326, 2.194), cream, .162)
    box((0, -.274, 0), (1.878, .124, 1.878), navy, .062)
    box((0, -.316, 0), (1.746, .072, 1.73), ink, .034)
    shot('letter-socket', 0, 2.39, (0, -10, 0), 196, 196)


chest(False)
chest(True)
puzzle_frame()
key()
