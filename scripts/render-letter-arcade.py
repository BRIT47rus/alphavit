"""blender -b --factory-startup --python scripts/render-letter-arcade.py -- OUTPUT_DIRECTORY"""
import importlib
import math
from pathlib import Path
import sys

sys.dont_write_bytecode = True
out = sys.argv.index('--') + 1
sys.argv[out] = str(Path(sys.argv[out]).resolve())
sys.path.insert(0, str(Path(__file__).resolve().parent))
studio = importlib.import_module('render-playsets')
box, orb, star, roll = studio.box, studio.orb, studio.star, studio.roll
mat, shot, clear = studio.mat, studio.shot, studio.clear
gold, honey, white, cream = studio.gold, studio.honey, studio.white, studio.cream
ink, navy = studio.dark, studio.navy
sun = mat('FFCC23', .25, .16, .26)
blush = mat('FF6040')
walnut = mat('99441B')
toffee = mat('E78728')
maple = mat('FFDA8F')
leaf = mat('60D920', .24)


def smiling_star(y):
    star(0, y, -.04, .91, sun)
    for d in (-1, 1):
        orb((d*.181, y-.157, .035), (.064, .041, .102), ink)
        orb((d*.19, y-.193, .072), .024, white)
        orb((d*.273, y-.161, -.092), (.076, .024, .044), blush)
        orb((d*.053, y-.167, -.117), (.073, .027, .026), ink, (0, -d*.49, 0))


def cards():
    clear()
    smiling_star(0)
    shot('pair-star', .04, 1.84, (0,-10,0), 156, 156)
    for name, tint, face in [('blue','1258BC','328DF3'), ('aqua','007A87','0BBEB1'), ('lilac','5922A9','9257EC')]:
        clear()
        box((0,0,0), (2.49,.72,2.48), mat(tint), .347)
        box((0,-.076,.042), (2.435,.687,2.387), honey, .332)
        box((0,-.127,.043), (2.351,.672,2.30), mat(face,.28), .321)
        for d in (-1,1):
            for e in (-1,1):
                star(d*.80,-.48,e*.774+.049,.135,cream)
                orb((d*.94,-.46,e*.458+.04), .041, white)
                orb((d*.495,-.46,e*.92+.04), .052, gold)
        smiling_star(-.49)
        shot('pair-'+name, 0, 2.507, (0,-10,.12), 288, 288)


def apples():
    for final in [False, True]:
        clear()
        fruit = mat('FFA204' if final else 'F92F43', .21, .22 if final else 0)
        for d in (-1,1):
            orb((d*.314,0,-.114),(.861,.816,1.046),fruit,(0,d*.185,0))
        orb((-.068,0,1.064),(.082,.083,.46),walnut,(0,-.28,0))
        orb((.393,0,1.171),(.511,.117,.204),leaf,(0,-.461,0))
        orb((.316,-.111,1.145),(.364,.024,.022),studio.green,(0,-.432,0))
        roll((0,-.716,-.145),.882,.218,honey if not final else walnut,b=.102)
        roll((0,-.806,-.145),.806,.117,cream,b=.052)
        orb((-.7,-.544,.655),(.17,.067,.078),white,(0,-.54,0))
        if final:
            star(.878,-.81,.622,.294,sun)
        shot('apple-gold' if final else 'apple-red', .17, 2.78, (0,-10,0), 220, 220)


def block():
    clear()
    # The open centre shows the syllable colour assigned at runtime.
    for width,height,rail,y,depth,color in [
        (3.4,2.24,.24,0,.275,walnut),
        (3.397,2.194,.217,-.125,.241,toffee),
        (3.379,2.093,.186,-.234,.21,maple),
        (3.154,1.888,.084,-.318,.09,toffee)
    ]:
        for d in (-1,1):
            box((d*(width-rail)/2,y,.062), (rail,depth,height), color,rail*.47)
            box((0,y-.002,.062+d*(height-rail)/2), (width,depth,rail),color,rail*.47)
    for x in [-1.588,1.588]:
        for z in [-.883,1.006]:
            roll((x,-.348,z),.084,.062,honey,b=.024)
            orb((x,-.38,z),(.054,.029,.054),cream)
    shot('syllable-block', .07, 3.42, (0,-10,1.146), 384, 260)


cards()
apples()
block()
