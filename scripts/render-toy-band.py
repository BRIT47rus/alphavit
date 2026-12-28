"""blender -b --factory-startup -P scripts/render-toy-band.py -- OUTPUT_DIRECTORY"""
import importlib
import math
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
out = sys.argv.index('--') + 1
sys.argv[out] = str(Path(sys.argv[out]).resolve())
s = importlib.import_module('render-playsets')
orb, mat, box, roll = s.orb, s.mat, s.box, s.roll
white, cream, honey, gold = s.white, s.cream, s.honey, s.gold
rose, nose, blush = mat('FF517A'), mat('2B1230'), mat('FF8163')
glint = mat('FFFFFF', .18, 0, .88)
fur = {
    'panda': white, 'cat': mat('FF9927'), 'frog': mat('64DF42'),
    'bunny': white, 'bear': mat('BC6732'), 'penguin': mat('18528B'),
    'pig': mat('FF91AE'), 'lion': honey,
}


def singer(name, singing):
    s.clear()
    color = fur[name]
    if name == 'lion':
        for i in range(12):
            a = math.tau*i/12
            orb((.9*math.sin(a), .04, .81*math.cos(a)), .32, s.peach)
    orb((0, 0, 0), (1.01, .748, .876), color)
    if name in ('bear','cat','lion'):
        orb((0, -.686, -.226), (.52, .126, .365), cream)
    if name == 'penguin':
        orb((0,-.55,-.149),(.82,.242,.653),white)
    for d in (-1, 1):
        if name == 'bunny':
            orb((d*.515,.045,.864),(.248,.229,.529),white,(0,d*.36,0))
            orb((d*.558,-.12,.961),(.141,.094,.343),rose,(0,d*.36,0))
        elif name == 'frog':
            orb((d*.522,0,.574),.42,color)
        elif name in ('cat', 'pig'):
            for j in range(9):
                orb((d*(.603+.038*j),.02,.502+j*.071),.416-j*.039,color)
                if j < 7:
                    orb((d*(.69+.031*j),-.23+j*.025,.626+j*.057),.188-j*.024,rose)
        elif name != 'penguin':
            orb((d*.796,.04,.624),.36,nose if name == 'panda' else color)
            if name != 'panda':
                orb((d*.8,-.211,.624),(.204,.071,.207),blush)
        if name == 'panda':
            orb((d*.397,-.642,.12),(.292,.113,.315),nose,(0,-d*.48,0))
        z = .486 if name == 'frog' else .139
        y = -.759 if name in ('panda','penguin') else -.69
        if name == 'frog':
            orb((d*.45,-.51,z),(.287,.166,.286),white)
        if singing:
            for j in (-1,1):
                orb((d*.419+j*.069,y-.011,z),(.098,.044,.043),
                    white if name == 'panda' else nose,(0,j*.48,0))
        else:
            orb((d*.42,y,z),(.116,.083,.148),nose)
            orb((d*.394,y-.076,z+.06),.046,glint)
        orb((d*.617,-.6,-.16),(.153,.056,.091),blush,(0,0,d*.6))
    if name == 'pig':
        orb((0,-.739,-.031),(.27,.083,.162),rose)
        for d in [-1,1]:
            orb((d*.115,-.811,-.031),(.04,.023,.064),nose)
    elif name != 'frog':
        orb((0,-.812,-.06),(.173 if name=='penguin' else .118,.072,.08),
            honey if name=='penguin' else nose)
    if singing:
        orb((0,-.814,-.343),(.182,.051,.21),nose)
        orb((0,-.85,-.45),(.118,.027,.071),rose)
    else:
        for d in [-1,1]:
            orb((d*.085,-.817,-.291),(.11,.028,.034),nose,(0,-d*.429,0))
    s.shot('band-'+name+('-sing' if singing else ''), .18 if name=='bunny' else .025,
           2.54,(0,-10,0),172,172)


def pearl():
    s.clear()
    # Semi-transparent shell leaves the theme colour underneath the letter.
    shell = mat('3E5895',.19,.25)
    nodes, links = shell.node_tree.nodes, shell.node_tree.links
    blend = nodes.new('ShaderNodeMixShader')
    glass = nodes.new('ShaderNodeBsdfTransparent')
    angle = nodes.new('ShaderNodeLayerWeight')
    amount = nodes.new('ShaderNodeMath')
    amount.operation = 'MULTIPLY'
    amount.inputs[1].default_value = .64
    links.new(angle.outputs['Facing'], amount.inputs[0])
    links.new(amount.outputs[0], blend.inputs[0])
    links.new(glass.outputs[0], blend.inputs[1])
    links.new(nodes.get('Principled BSDF').outputs[0], blend.inputs[2])
    links.new(blend.outputs[0], nodes.get('Material Output').inputs[0])
    orb((0,0,0),1,shell)
    orb((-.468,-.762,.597),(.263,.05,.101),glint,(0,-.674,0))
    orb((-.724,-.72,.314),.056,glint)
    orb((.618,-.716,-.588),(.171,.04,.049),white,(0,-.785,0))
    s.shot('bubble-glass',0,2.01,(0,-10,0),224,224)


def bomb():
    s.clear()
    orb((0,0,-.18),.939,s.navy)
    roll((.13,0,.74),.309,.27,honey,(0,.191,0),.044)
    for j in range(15):
        orb((.165+.035*j,0,.84+.072*j-.0048*j*j),.062,cream)
    s.star(.676,-.035,.885,.36,s.lit)
    s.star(.676,-.119,.885,.224,glint)
    for d in [-1,1]:
        orb((d*.34,-.844,-.11),(.14,.08,.2),white)
        orb((d*.328,-.919,-.135),(.076,.03,.107),nose)
        orb((d*.49,-.823,-.354),(.114,.036,.071),rose)
        orb((d*.075,-.935,-.342),(.101,.024,.038),glint,(0,-d*.46,0))
    s.shot('match-spark',.06,2.46,(0,-10,.6),288,288)


pearl()
bomb()
for animal in fur:
    for state in [False, True]:
        singer(animal, state)
