"""Blender -b --factory-startup -P scripts/render-railway.py -- OUTPUT_DIRECTORY
Shared studio, lighting, materials and orthographic camera from render-playsets.
"""
import math
import sys
from pathlib import Path
import importlib

sys.path.insert(0, str(Path(__file__).resolve().parent))
studio = importlib.import_module('render-playsets')

box, roll, orb, star = studio.box, studio.roll, studio.orb, studio.star
mat, clear, shot = studio.mat, studio.clear, studio.shot
white, cream, honey, gold = studio.white, studio.cream, studio.honey, studio.gold
red, blue, mint, navy = studio.red, studio.blue, studio.mint, studio.navy
dark, iron, lit, glass = studio.dark, studio.iron, studio.lit, studio.glass
fur, stripe, pink, ink = mat('FF9136'), mat('CC4614'), mat('FF6976'), mat('260C21', .2)
cherry, aqua, jade = mat('C51E42'), mat('04A6C3'), mat('00A662')
violet = mat('8536E8')
up = (0, 0, 0)
side = (0, math.pi / 2, 0)


def driver(x, y, z, s, happy):
    def at(a, b, c):
        return x + a*s, y + b*s, z + c*s

    def oval(a, b, c, u, v, w, m, turn=0):
        orb(at(a,b,c), (u*s,v*s,w*s), m, (0,turn,0))

    for d in (-1, 1):
        for depth, radius, color in [(0,.58,fur),(-.13,.37,pink)]:
            box(at(d*.52,depth,.49), (s*radius,s*radius*.65,s*radius),
                color, radius*s*.23, (0,-d*.52,0))
    oval(0,0,0,.865,.60,.69,fur)
    for i in (-1,0,1):
        oval(i*.225,-.375,.52,.057,.073,.165 if i==0 else .109,stripe,i*.26)
    for d in (-1,1):
        oval(d*.17,-.50,-.255,.303,.135,.234,cream)
        oval(d*.54,-.453,-.164,.13,.048,.077,pink)
        if happy:
            for a in range(-4,5):
                oval(d*.345+a*.033,-.555,.034+.11*(1-(a/4)**2),.05,.05,.05,ink)
        else:
            oval(d*.342,-.531,.052,.125,.082,.162,ink)
            oval(d*.342-.031,-.609,.11,.041,.016,.045,white)
        oval(d*.49,-.41,-.575,.199,.17,.145,cream)
        oval(d*.13,-.639,-.28,.092,.02,.025,ink,-d*.36)
        oval(d*.05,-.639,-.28,.069,.021,.027,ink,d*.44)
    oval(0,-.644,-.162,.095,.055,.067,ink)


def wheel(x, y, radius, color, z=None):
    z = z or radius+.07
    for i,(r,m) in enumerate([(1,navy),(.83,color),(.55,honey),(.31,cream)]):
        roll((x,y-.061*i,z),radius*r,.152 if i==0 else .084,m,b=.032)


def engine():
    clear()
    box((0,0,.57),(3.29,1.05,.31),cherry,.115)
    box((0,-.03,.69),(3.18,1.1,.135),honey,.053)
    box((.83,0,.96),(1.41,1.03,.68),aqua,.12)
    box((.83,.43,1.64),(1.39,.15,1.48),navy,.095)
    for x in (.238,1.43):
        box((x,-.398,1.68),(.149,.174,1.43),blue,.064)
    box((.84,0,2.38),(1.65,1.29,.19),cherry,.09)
    box((.84,0,2.495),(1.53,1.17,.169),red,.082)
    driver(.83,-.47,1.702,.602,False)
    for x,r,d,m in [(-.61,.506,1.55,blue),(-1.27,.536,.154,honey),(-.138,.524,.105,honey),
                    (-1.432,.418,.223,navy),(-1.562,.288,.137,lit)]:
        roll((x,0,1.131),r,d,m,side,.041)
    for z,r,h,m in [(1.74,.19,.52,red),(1.97,.28,.22,cherry),(2.108,.312,.127,honey),
                    (2.171,.23,.036,navy)]:
        roll((-1.019,0,z),r,h,m,up,.036)
    orb((-.417,0,1.593),(.215,.215,.298),gold)
    star(-.69,-.523,1.13,.285,gold)
    for x,r in [(-1.19,.315),(-.413,.315),(.738,.478)]:
        wheel(x,-.56,r,red)
    box((-.216,-.827,.361),(1.974,.107,.099),iron,.049,(0,-.076,0))
    for x in (-1.143,.72):
        roll((x,-.888,.381+.076*x),.094,.067,honey)
    shot('express',1.30,3.8,(-1.16,-10,1.38),512,384)


def carriage(name, paint):
    clear()
    box((0,0,.546),(3.10,.85,.155),navy,.07)
    for x in (-.91,.91):
        wheel(x,-.39,.322,paint)
    box((0,0,1.386),(2.78,.872,1.727),paint,.149)
    box((0,-.43,1.389),(2.527,.136,1.403),cream,.067)
    box((0,-.48,1.39),(2.424,.093,1.319),white,.045)
    box((0,0,2.206),(2.921,1.031,.235),paint,.107)
    box((0,-.03,.672),(2.914,.977,.165),paint,.074)
    for x in (-1.294,1.294):
        for z in (.688,2.202):
            orb((x,-.51,z),(.068,.056,.068),honey)
    shot(name,1.192,3.12,(0,-10,1.058),400,320)


def racer(happy):
    clear()
    box((.0,0,.576),(2.45,.939,.563),cherry,.221)
    box((.0,0,.766),(2.55,.976,.4),red,.182)
    box((-.06,-.477,.67),(2.202,.059,.089),honey,.029)
    box((-.98,0,1.021),(.24,.885,.585),aqua,.118,(0,-.276,0))
    orb((.86,0,.897),(.405,.445,.255),red)
    orb((1.186,-.246,.886),(.111,.145,.145),lit)
    driver(-.137,-.21,1.55,.91,happy)
    for x in (-.777,.777):
        wheel(x,-.448,.359,aqua)
    star(0,-.578,.688,.246,gold)
    shot('racer-win' if happy else 'racer',1.205,2.86,(1.06,-10,1.59),320,288)


def tracks():
    clear()
    for i in range(-12,13):
        box((i*.6,0,.13),(.377,1.15,.202),studio.wood,.052)
    for y in (-.362,.362):
        box((0,y,.251),(14.975,.164,.144),dark,.052)
        box((0,y,.337),(14.975,.176,.088),iron,.04)
    shot('track',.214,15.2,(0,-10,3.9),1216,80)


engine()
for name, color in [('first',blue),('middle',violet),('last',jade)]:
    carriage(name,color)
racer(False)
racer(True)
tracks()
