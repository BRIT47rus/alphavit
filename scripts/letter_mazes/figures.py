"""Original layered figurines. Coordinates are shared by Blender and the print SVG."""
from math import cos, sin, pi

ink='30213B'
white='FFF8E9'
red='F54250'
pink='FF8096'
gold='FFB21E'
sun='FFDD43'
orange='FE7C1B'
lime='9ED238'
leaf='3DA64A'
mint='23BFA9'
sky='63C9F0'
blue='3370CE'
iris='9354C9'
wood='AA6338'
tan='EBA756'
cream='FFDFAC'
gray='8297AF'
silver='C2D3E5'
navy='374874'
sides=(-1,1)

def points(coords):
    return list(zip(coords[::2],coords[1::2]))

def ring(x,y,r,n=5,start=-pi/2):
    return [(x+r*cos(start+i*2*pi/n),y+r*sin(start+i*2*pi/n)) for i in range(n)]

def figure(name):
    parts=[]
    def e(c,x,y,rx,ry=None,a=0):
        parts.append(('ellipse',c,(x,y,rx,ry or rx,a)))
    def poly(c,*coords):
        parts.append(('poly',c,points(coords)))
    def line(c,w,*coords):
        parts.append(('line',c,(w,points(coords))))
    def box(c,x,y,w,h,r=8):
        ps=[]
        r=min(w/2,h/2,r)
        for i,(dx,dy) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)]):
            for j in range(6):
                a=(i+j/5)*pi/2
                ps.append((x+dx*(w/2-r)+r*cos(a),y+dy*(h/2-r)+r*sin(a)))
        parts.append(('poly',c,ps))
    def star(c,x,y,r,n=5):
        ps=ring(x,y,r,2*n)
        parts.append(('poly',c,[(u,v) if i%2==0 else ((u+x)/2,(v+y)/2) for i,(u,v) in enumerate(ps)]))
    def eye(x,y,r=6):
        e(ink,x,y,r,r*1.22)
        e(white,x-r*.28,y-r*.38,r*.28)
    def smile(x,y,w=8):
        line(ink,4,x-w,y,x-w*.6,y+5,x,y+6,x+w*.6,y+5,x+w,y)
    def face(x=0,y=0,w=21,blush=True):
        for s in sides:
            eye(x+w*s,y,5.6 if w>16 else 4.5)
            if blush:e(pink,x+(w+8)*s,y+9,7,4)
        smile(x,y+5,7)
    def sprig(x=0,y=-44):
        line(wood,6,x,y+11,x-3,y-14)
        e(leaf,x+16,y-10,20,9,-25)
    def paws(c):
        for s in sides:e(c,s*42,48,18,12)
    def flower(c,x,y,r=13,n=6):
        for u,v in ring(x,y,r,n):e(c,u,v,r*.75)
        e(gold,x,y,r*.75)
    def wheel(x,y,r=16):
        e(navy,x,y,r)
        e(silver,x,y,r*.55)
    def stripes(c,y):
        for i in (-1,0,1):line(c,5,i*17,y,i*17,y+14)
    def rays(x,y,r,c,n):
        for i in range(n):
            a=2*pi*i/n
            line(c,8,x+cos(a)*(r+9),y+sin(a)*(r+9),x+cos(a)*(r+21),y+sin(a)*(r+21))

    mammals={
        'белка':orange,'волк':gray,'енот':gray,'единорог':white,'жираф':gold,
        'заяц':silver,'йорк':tan,'кот':orange,'корова':white,'лиса':orange,
        'лев':gold,'мышка':gray,'мишка':wood,'собака':tan,'слон':silver,
        'тигр':orange,'хомяк':tan,'щенок':cream,'йети':white,'дракон':lime,
    }
    birds={
        'аист':white,'воробей':tan,'гусь':white,'журавль':silver,'индюк':wood,
        'пингвин':navy,'попугай':leaf,'сова':wood,'утка':lime,'филин':iris,
        'фламинго':pink,'цыплёнок':sun,'цапля':sky,'щегол':gold,
    }
    if name in mammals:
        c=mammals[name]
        if name in ('лев','йети'):
            for x,y in ring(0,0,49,12):e(wood if name=='лев' else silver,x,y,22)
        if name in ('жираф','корова','дракон','йети'):
            for s in sides:
                line(wood if name=='жираф' else gold,10,s*21,-32,s*25,-63)
                if name=='жираф':e(wood,s*25,-65,9)
        if name=='единорог':
            poly(gold,-12,-35,0,-80,13,-35)
            e(iris,-16,-41,25,16)
        for s in sides:
            x=s*42
            if name in ('лиса','кот','волк','йорк','единорог','дракон'):
                poly(c,s*13,-31,s*53,-68,s*56,-8)
                poly(pink,s*27,-28,s*47,-53,s*49,-17)
            elif name in ('заяц','собака','щенок','жираф','корова','слон'):
                rx,ry,cy,angle={'заяц':(16,44,-49,14),'слон':(34,44,0,12),
                                 'жираф':(15,26,-32,45),'корова':(17,26,-30,65)}.get(name,(20,36,-5,18))
                x=s*(23 if name=='заяц' else 54)
                e(wood if name in ('собака','щенок') else c,x,cy,rx,ry,s*angle)
                if name not in ('собака','щенок'):e(pink,x,cy,rx*.57,ry*.68,s*angle)
            else:
                r=31 if name=='мышка' else 21
                e(c,x,-34,r)
                e(pink,x,-34,r*.61)
        e(sky if name=='йети' else c,0,5,57,51)
        if name in ('жираф','корова','собака','щенок','йорк'):
            e(wood if name!='корова' else navy,-27,-12,18,21)
            e(wood if name!='корова' else navy,13,-32,13,9)
        if name=='енот':
            for s in sides:e(navy,24*s,1,25,16,15*s)
        if name in ('тигр','кот'):
            for i in (-1,0,1):poly(ink if name=='тигр' else wood,i*16-5,-38,i*16+5,-38,i*16,-19)
            for s in sides:
                for y in [6,21]:line(ink,5,s*50,y,s*39,y+3)
        if name in ('лиса','волк','хомяк','белка'):
            for s in sides:e(cream,s*25,22,28,21,-24*s)
        if name=='хомяк':paws(cream)
        for s in sides:eye(s*25,1)
        if name=='слон':
            line(gray,19,0,12,0,43,9,59,25,57,30,46)
            for y in (22,34):line(navy,3,-7,y,7,y)
        elif name in ('корова','жираф','единорог','дракон'):
            e(pink if name=='корова' else cream,0,26,34,21)
            for s in sides:e(wood,14*s,20,4,5)
            smile(0,30)
        else:
            e(cream,0,24,24,19)
            e(ink,0,15,9,6)
            if name=='белка':box(white,0,34,12,16,3)
            smile(0,26)
            if name in ('кот','мышка','тигр'):
                for s in sides:
                    for y in [23,31]:line(ink,3,s*26,y,s*61,y+(y-25)*2)
            if name=='щенок':e(red,0,37,8,9)
    elif name in birds:
        c=birds[name]
        if name in ('аист','гусь','журавль','цапля','фламинго'):
            for x in (-19,12):line(orange,6,x,26,x,61,x-12,61)
            e(c,6,16,52,29)
            e(gray if c==white else c,23,11,34,17,-15)
            line(c,26,-27,13,-19,-11,-22,-39)
            e(c,-25,-41,24)
            poly(orange,-40,-49,-77,-35,-40,-32)
            eye(-30,-45,5)
            if name=='журавль':e(red,-25,-61,13,6)
            if name=='фламинго':line(ink,8,-64,-36,-66,-27)
            if name=='гусь':box(orange,-43,-35,26,11)
        else:
            if name=='индюк':
                for i in range(7):
                    a=i*pi/6
                    e(orange if i%2 else red,52*cos(a),-46*sin(a),15,32,90-i*30)
            if name in ('сова','филин'):
                for s in sides:poly(c,s*55,-66,s*49,-18,s*8,-29)
            if name in ('попугай','цыплёнок'):
                for i in (0,1):e(red if name=='попугай' else gold,i*15,-49,8,19,33*i)
            for s in sides:
                e(orange,22*s,52,17,9)
                e(c,46*s,19,16,29,-s*27)
            e(c,0,1,51,55)
            e(cream,0,26,32,24)
            for s in sides:
                e(red if name=='щегол' else white,s*21,-10,21)
                eye(s*21,-10,10 if name in ('сова','филин') else 7)
            if name=='утка':e(orange,0,8,25,11)
            else:poly(orange,-11,4,0,18,11,4)
            if name=='индюк':e(red,10,17,6,13)
            if name=='филин':
                for s in sides:line(navy,6,s*8,-23,s*42,-37)
    elif name in ('ёж','ехидна'):
        for i in range(13):
            a=i*pi/12
            x,y=48*cos(a),-46*sin(a)
            poly(wood,x-14,y+16,72*cos(a),-70*sin(a),x+14,y+16)
        e(wood,0,1,63,45)
        e(cream,0,13,49,36)
        if name=='ехидна':
            poly(tan,-17,9,0,62,17,9)
            e(ink,0,55,7)
        else:
            e(ink,0,18,9,6)
            smile(0,28)
            e(red,24,-49,17)
            sprig(24,-59)
        for s in sides:eye(22*s,9)
        paws(tan)
    elif name in ('гном','йог','юнга','эльф','хоккеист','неваляшка'):
        if name=='неваляшка':
            e(red,0,32,48,43)
            for s in sides:e(red,s*44,18,17)
            e(gold,0,43,10)
            e(red,0,-31,39)
            e(cream,0,-26,31)
            face(0,-29,13,False)
        else:
            for s in sides:
                if name=='эльф':poly(cream,41*s,-8,72*s,-30,49*s,17)
                else:e(cream,s*48,10,12,15)
            e(cream,0,9,50,48)
            if name in ('гном','йог'):
                for x in (-25,0,25):e(white if name=='гном' else wood,x,39-abs(x)*.32,22,30)
            if name in ('гном','эльф'):
                c=red if name=='гном' else leaf
                poly(c,-51,-20,20,-72,50,-20)
                box(c,0,-21,112,17)
                e(gold,20,-70,10)
            elif name=='йог':
                e(orange,0,-27,52,25)
                e(orange,0,-50,21)
                e(red,0,-10,5)
            elif name=='юнга':
                e(sky,0,-31,58,22)
                box(navy,0,-17,96,16)
                star(gold,0,-30,12)
                for i in range(2):box(blue,0,52+i*12,68+i*10,8)
            else:
                e(blue,0,-17,60,44)
                box(white,0,8,90,35)
                box(red,0,-38,15,35)
            face(0,5,21)
            if name=='хоккеист':
                for y in (24,38):line(navy,5,-45,y,45,y)
                for s in sides:line(navy,4,32*s,20,26*s,49)
    elif name in ('акула','дельфин','кит','ёрш','рыба','щука'):
        c={'акула':gray,'дельфин':sky,'кит':blue,'ёрш':orange,'щука':leaf}.get(name,gold)
        fin=red if c in (orange,gold) else mint if c==leaf else blue
        poly(fin,-27,0,-72,-33,-65,0,-72,30)
        if name=='ёрш':
            for i in range(-2,3):poly(red,16*i-9,-22,16*i-7,-50,16*i+10,-21)
        elif name=='кит':
            for s in sides:
                line(sky,5,0,-32,s*9,-59,s*23,-64)
                e(sky,s*30,-62,9,5,s*30)
        else:poly(fin,-21,-21,6,-57,20,-21)
        e(c,6,0,55,26 if c in (leaf,gray) else 39)
        if name in ('дельфин','щука'):e(c,52,5,25,11)
        e(fin,-9,16,19,10,-27)
        if name=='щука':
            for i in range(3):e(lime,-23+i*16,-11,5)
        eye(32,-9,7)
        if name=='акула':
            for x in (4,11):line(navy,3,x,-7,x-3,4)
            poly(white,32,8,39,19,46,9)
        smile(41,6)
    elif name in ('жаба','лягушка','ящерица','черепаха'):
        c=lime if name in ('лягушка','ящерица') else leaf
        if name in ('жаба','лягушка'):
            for s in sides:
                e(c,29*s,-29,24)
                e(white,29*s,-29,16)
                eye(29*s,-29,9)
            e(c,0,11,60,37)
            e(cream,0,22,44,21)
            for s in sides:e(pink,40*s,5,9,5)
            smile(0,8,18)
            if name=='жаба':
                for x in (-12,0,12):e(lime,x,-9,5)
        else:
            for x in (-21,24):
                for s in sides:e(lime,x,s*28,10,19,22*s)
            if name=='ящерица':line(leaf,12,-30,5,-58,6,-66,-10,-61,-29,-45,-31)
            e(leaf,-10,0,44,35 if name=='черепаха' else 21)
            if name=='черепаха':
                for x,y in ring(-10,0,19,6):e(lime,x,y,10)
            else:
                for x in (-32,-13,6):e(gold,x,0,6)
            e(lime,48,-3,25,26)
            eye(52,-10,5)
            smile(58,0,6)
    elif name in ('бабочка','жук','шмель','пчела','оса','улитка'):
        if name!='улитка':
            for s in sides:
                line(ink,4,14*s,-25,26*s,-54)
                e(ink,26*s,-55,5)
        if name=='бабочка':
            for s in sides:
                e(iris,39*s,-17,27,41,38*s)
                e(pink,s*37,31,26,28)
                e(gold,s*49,-24,14)
                e(sun,s*39,33,10)
            e(navy,0,11,12,43)
            e(tan,0,-28,21)
            face(0,-29,10,False)
        elif name=='жук':
            for s in sides:
                for i in range(3):line(ink,5,s*32,i*23-12,s*57,i*23-18,s*61,i*23-11)
            e(ink,0,-32,29)
            e(red,0,14,47,50)
            for s in sides:
                eye(s*11,-38)
                e(white,s*12,-40,4)
                for x,y in [(19,-8),(31,16),(15,39)]:e(ink,s*x,y,8)
            line(ink,5,0,-34,0,61)
        elif name=='улитка':
            box(lime,-4,36,137,26)
            e(lime,36,11,25,34)
            e(orange,-18,0,46)
            line(gold,8,-51,12,-50,-15,-24,-31,5,-17,10,9,-14,23,-29,10,-19,-3)
            for s in sides:
                line(leaf,5,36+9*s,-9,36+17*s,-43)
                eye(36+17*s,-43)
            smile(37,3)
        else:
            for s in sides:e(sky,36*s,1,24,39,36*s)
            e(ink,0,16,33 if name=='оса' else 42,46)
            for y in (17,40):box(gold if name=='шмель' else sun,0,y,57 if name=='оса' else 72,13)
            e(gold if name=='шмель' else sun,0,-16,34,32)
            face(0,-21,15,False)
    elif name in ('уж','змея','червяк'):
        c={'уж':mint,'змея':lime,'червяк':pink}[name]
        for j in range(10):
            x=-58+11*j
            e(c,x,22+16*sin(j*.92),14+j*.5)
        if name!='червяк':
            for j in range(5):e(c,46-j*4,25-j*12,18)
        e(c,29,-23,34)
        if name=='уж':
            for s in sides:e(gold,29+s*27,-38,9)
        face(29,-29,15,False)
        if name=='змея':line(red,4,32,-10,42,6,52,3)
    elif name=='осьминог':
        for s in sides:
            for j in range(4):line(iris,14,(8+j*10)*s,14,(10+j*17)*s,54-j*9,(14+j*18)*s,44-j*9)
        e(iris,0,-14,47,45)
        face(0,-14)
    elif name in ('апельсин','яблоко','лимон','огурец','слива','груша','дыня','помидор','хурма','тыква','ананас','жёлудь','орех'):
        c={'апельсин':orange,'яблоко':red,'лимон':sun,'огурец':leaf,'слива':iris,
           'груша':lime,'дыня':gold,'помидор':red,'хурма':orange,'тыква':orange,
           'ананас':gold,'жёлудь':tan,'орех':wood}[name]
        if name=='груша':e(c,0,-20,32,39)
        if name=='ананас':
            for k in (-1,0,1):e(leaf,17*k,-49,12,32,k*38)
        if name=='огурец':
            e(leaf,0,0,36,69,32)
            for x,y in [(-9,-36),(26,-31),(-21,32),(-34,19)]:e(lime,x,y,4)
            face(0,-6,16,False)
        else:
            if name in ('тыква','дыня'):
                for x in (-32,32,0):e(c,x,4,32,47)
            elif name=='яблоко':
                for x in (-19,19):e(red,x,5,40,52)
            elif name=='лимон':
                for s in sides:e(sun,s*57,0,11,10)
                e(sun,0,0,58,44)
            elif name in ('жёлудь','ананас','слива','орех'):
                e(c,0,8,44,56)
                if name=='жёлудь':box(wood,0,-34,103,34,17)
                if name=='ананас':
                    for x in (-21,0,21):line(wood,3,x-5,33,x,39,x+5,33)
                if name=='орех':e(tan,0,-30,42,20)
            elif name=='груша':e(c,0,20,50,42)
            else:e(c,0,0,58,54)
            if name not in ('ананас','дыня','орех'):sprig(0,-45)
            if name in ('помидор','хурма'):star(leaf,0,-43,26)
            if name=='апельсин':e(cream,-27,-29,11,4,-35)
            face(0,3 if name=='груша' else -3)
    elif name in ('клубника','земляника','ягода'):
        c=pink if name=='ягода' else red
        e(c,0,0,52,57)
        for x,y in [(-29,-22),(0,-26),(29,-22),(-17,30),(17,30),(0,44)]:e(sun,x,y,3,5)
        for s in (-1,0,1):e(leaf,24*s,-48,11,23,s*64)
        face()
    elif name in ('вишня','черешня'):
        for s in sides:
            line(leaf,6,0,-53,34*s,16)
            e(red if name=='вишня' else pink,34*s,26,32)
            face(34*s,21,13,False)
        sprig(0,-43)
    elif name in ('виноград','ежевика','изюм','шишка'):
        c={'виноград':iris,'изюм':wood,'ежевика':navy,'шишка':tan}[name]
        for j in range(4):
            for i in range(4-j):
                e(c,(i-(3-j)/2)*28,35-j*24,16,21 if name=='шишка' else 16)
        sprig(0,-43)
        face(0,-4,20,False)
    elif name=='арбуз':
        for c,r in [(leaf,71),(lime,62),(red,55)]:
            parts.append(('poly',c,[(r*cos(i*pi/40),r*sin(i*pi/40)*1.23-32) for i in range(41)]))
        for i in range(5):
            a=.44+.56*i
            e(ink,45*cos(a),54*sin(a)-32,3,5)
        face(0,-12,16,False)
    elif name=='банан':
        poly(sun,-65,-20,-54,8,-23,26,5,24,32,7,48,-27,46,-46,58,-50,66,-18,60,17,38,42,6,56,-31,51,-56,30,-72,0)
        line(wood,9,46,-49,58,-52)
        face(0,33,13,False)
    elif name=='морковь':
        for s in (-1,0,1):e(leaf,s*18,-41,10,28,s*35)
        poly(orange,-41,-27,41,-27,7,66,-7,66)
        face(0,-11,15,False)
        line(wood,4,-18,22,0,22)
    elif name=='горох':
        e(leaf,0,7,71,30)
        for x in (-40,0,40):
            e(lime,x,-3,21)
            eye(x-7,-4,3)
            eye(x+7,-4,3)
    elif name in ('ель','ёлка','дерево','ива','юкка'):
        box(wood,0,34,21,58)
        if name in ('ель','ёлка'):
            for y in (47,16,-14):poly(leaf,-(52+y*.22),y,0,y-62,52+y*.22,y)
            if name=='ёлка':
                star(sun,0,-63,19)
                for x,y in [(-21,-3),(12,-23),(20,21),(-30,32)]:e(red,x,y,8)
        elif name=='юкка':
            for s in range(-2,3):e(leaf if s%2 else lime,s*19,-24,10,51,s*24)
            box(orange,0,43,78,43)
        else:
            for x,y in [(-30,-6),(32,-9),(0,-36),(0,-9)]:e(leaf if name=='ива' else lime,x,y,32)
            if name=='ива':
                for s in sides:
                    for x in [30,46,59]:e(leaf,s*x,15,9,39)
    elif name in ('ирис','роза','ромашка','тюльпан','фиалка','хлопок','цветок'):
        line(leaf,8,0,-11,0,64)
        for s in sides:e(lime,s*21,40,26,11,-s*30)
        if name in ('тюльпан','роза'):
            e(red,0,-25,36,39)
            for s in sides:e(pink,s*19,-21,18,37,-s*32)
            if name=='роза':e(red,0,-22,19)
        else:
            c={'ирис':blue,'ромашка':white,'фиалка':iris,'хлопок':white,'цветок':pink}[name]
            if name=='хлопок':
                for x,y in [(-22,-18),(26,-18),(0,-38)]:e(white,x,y,29)
            else:flower(c,0,-23,30,9 if name=='ромашка' else 5)
    elif name in ('автобус','машина','трактор','экскаватор'):
        c={'автобус':gold,'машина':red,'трактор':leaf,'экскаватор':orange}[name]
        if name=='автобус':
            box(c,0,0,140,84,17)
            for x in (-44,0,44):box(sky,x,-12,34,32)
        else:
            box(c,-10,-14,75,64,15)
            box(sky,-10,-21,56,35)
            box(c,0,19,128,40,12)
        if name=='экскаватор':
            line(gold,14,32,8,66,-48,95,13)
            poly(navy,95,1,71,16,75,33,102,31)
        if name=='трактор':line(navy,8,45,-6,45,-37)
        wheel(-38,37,30 if name=='трактор' else 17)
        wheel(42,37)
    elif name in ('лодка','яхта'):
        if name=='яхта':
            line(wood,5,-4,23,-4,-70)
            poly(sky,3,-61,3,6,56,6)
            poly(sun,-10,-44,-10,6,-50,6)
        else:
            for s in sides:
                line(wood,6,-s*44,-35,s*48,37)
                e(tan,-s*43,-35,19,8,s*36)
        poly(red,-73,13,73,13,41,52,-40,52)
        for x in (-26,0,26):e(white,x,30,7)
    elif name in ('дом','юрта','этаж','цирк','замок','шкаф'):
        if name in ('этаж','шкаф'):
            box(wood if name=='шкаф' else cream,0,0,102,134)
            if name=='шкаф':
                for s in sides:
                    box(tan,23*s,0,40,117)
                    e(gold,s*11,0,5)
            else:
                box(red,0,0,114,42)
                for x in (-31,0,31):
                    for y in (-40,0,40):box(sky,x,y,18,24,2)
                poly(navy,-88,-10,-61,0,-88,10)
        else:
            c=red if name!='юрта' else sky
            box(cream,0,18,114,75)
            if name=='замок':
                for x in (-45,0,45):
                    y=-23 if x==0 else 0
                    box(tan,x,11+y,37,87,2)
                    poly(red,x-24,y-31,x,y-64,x+24,y-31)
                    box(sky,x,y-12,13,20)
            elif name=='юрта':
                e(cream,0,-16,57,32)
                box(red,0,-10,115,13)
                e(wood,0,-46,19,7)
            else:
                poly(c,-70,-13,0,-66,70,-13)
                if name=='цирк':
                    for x in (-45,-23,23,45):box(red,x,19,12,72,2)
                    star(gold,0,-32,23)
                else:
                    for s in sides:box(sky,35*s,14,24,28)
            box(wood,0,35,28,44,6)
    elif name in ('дождь','облако','туча'):
        y=0 if name=='облако' else -23
        c=gray if name=='туча' else sky
        for x,dy,r in [(-40,8,29),(2,-9,40),(43,7,28)]:e(c,x,y+dy,r)
        box(c,0,y+13,105,49,22)
        face(0,y)
        if name=='дождь':
            for x in (-38,0,38):line(blue,10,x,32,x-8,53)
        if name=='туча':poly(gold,0,13,27,13,6,35,21,35,-22,73,-10,43,-26,43)
    elif name in ('солнце','луна','звезда','Юпитер','мяч','ёлочный шар','шар','йо-йо','часы'):
        if name=='звезда':star(gold,0,3,76)
        if name=='солнце':
            rays(0,0,44,gold,12)
            e(sun,0,0,46)
        if name=='луна':
            e(gold,-6,0,62)
            e(white,24,-15,47)
            star(orange,29,-17,27)
            eye(-39,4)
        if name=='Юпитер':
            e(tan,0,0,61)
            for y in (-39,-10,19,41):box(cream if y<0 else wood,0,y,88 if abs(y)>35 else 112,11)
            e(orange,23,15,19,11)
        if name=='мяч':
            e(sky,0,0,62)
            e(white,0,0,38,61)
            e(red,0,0,17,60)
        if name=='ёлочный шар':
            e(gold,0,-58,15)
            e(white,0,-58,9)
            box(wood,0,-45,27,18)
            e(red,0,10,54)
            star(gold,0,10,34)
        if name=='шар':
            line(blue,4,0,17,-6,42,6,74)
            poly(red,0,17,-9,41,9,41)
            e(red,0,-19,44,52)
            e(white,-22,-43,7,12,28)
        if name=='йо-йо':
            line(ink,4,-21,-19,29,-58,55,-42,60,-21)
            e(blue,-15,4,48)
            e(red,7,21,48)
            star(sun,7,21,33)
        if name=='часы':
            box(blue,0,0,53,144)
            e(gold,0,0,54)
            e(white,0,0,43)
            line(ink,7,0,-27,0,0,21,11)
        if name in ('солнце','звезда','шар'):face(0,-14 if name=='шар' else -4,16)
    elif name in ('бублик','пончик','кекс','торт','эскимо','яйцо','хлеб','сыр','гриб','еда'):
        if name in ('бублик','пончик'):
            e(tan,0,2,63,58)
            if name=='пончик':e(pink,0,-5,59,48)
            e(white,0,-3,23,21)
            for i,(x,y) in enumerate(ring(0,0,39,9)):e(cream if name=='бублик' else [blue,gold,red][i%3],x,y,5,3,i*29)
        if name=='кекс':
            poly(pink,-48,0,48,0,36,55,-36,55)
            for x in (-27,0,27):e(cream,x,-11,28)
            e(cream,0,-30,29)
            e(red,0,-53,13)
            face(0,21,17,False)
        if name=='торт':
            box(pink,0,21,120,67)
            box(cream,0,34,121,13)
            for x in (-32,0,32):
                box(sky,x,-29,11,36)
                e(gold,x,-57,7,10)
            box(white,0,-8,125,24)
        if name=='эскимо':
            box(tan,0,41,19,61)
            box(wood,0,-16,84,108,32)
            stripes(cream,-54)
            face(0,1)
        if name=='яйцо':
            e(white,0,0,49,66)
            face()
        if name=='хлеб':
            box(tan,0,6,133,81,39)
            for x in (-34,0,34):e(cream,x,-17,8,17,36)
            face(0,14)
        if name=='сыр':
            poly(gold,-62,-6,36,-50,62,-8,62,41,-62,41)
            poly(sun,-62,-6,36,-50,62,-8)
            for x,y in [(-40,16),(2,29),(38,10),(24,-24)]:e(orange,x,y,10)
        if name=='гриб':
            box(cream,0,23,64,78,28)
            e(red,0,-20,68,39)
            for x,y in [(-33,-23),(3,-41),(36,-17)]:e(white,x,y,10)
            face(0,30,13,False)
        if name=='еда':
            e(sky,0,0,57)
            e(white,0,0,44)
            e(sun,0,0,27)
            line(gray,6,-73,50,-73,-28)
            e(gray,-73,-36,11,18)
            line(gray,6,72,50,72,-25)
            for x in (63,72,81):line(gray,4,x,-46,x,-20,72,-20)
    elif name in ('йод','йогурт','мёд','чай','чайник','ведро','ёмкость'):
        if name=='чайник':
            e(red,39,0,30)
            e(white,39,0,19)
            poly(red,-20,-6,-70,-32,-53,14,-16,29)
            e(red,0,8,46)
            box(gold,0,-37,58,14)
            e(red,0,-50,11)
        elif name=='чай':
            e(blue,40,0,27)
            e(white,40,0,18)
            box(sky,-9,10,93,76,21)
            e(wood,-9,-26,46,12)
            e(blue,-5,50,65,8)
            for x in (-21,7):line(gray,5,x,-46,x-5,-56,x,-68)
        elif name in ('ведро','йогурт'):
            if name=='ведро':
                e(gray,0,-24,49,47)
                e(white,0,-24,43,41)
            poly(sky,-52,-31,52,-31,38,57,-38,57)
            box(red,0,-32,116,14)
            if name=='йогурт':e(pink,0,-39,45,11)
            face(0,5)
        else:
            c={'мёд':gold,'йод':wood,'ёмкость':sky}[name]
            box(c,0,11,84,92,19)
            box(red,0,-45,61 if name=='йод' else 84,24)
            box(cream,0,10,80,48)
            if name=='йод':
                box(red,0,10,36,12)
                box(red,0,10,12,36)
            elif name=='мёд':flower(orange,0,10,13)
            else:face(0,6,18,False)
    elif name in ('жилет','футболка','халат','юбка','варежка','носок','шапка','шарф','бант'):
        if name=='юбка':
            poly(pink,-38,-41,38,-41,69,49,-69,49)
            box(iris,0,-42,81,17)
            for x in (-31,0,31):line(iris,5,x*.5,-16,x,42)
        elif name=='варежка':
            e(red,-38,10,22,32,-40)
            box(red,6,-2,79,107,37)
            box(white,6,51,84,24)
            star(white,7,-5,26,6)
        elif name=='носок':
            box(blue,-13,-10,54,104,17)
            box(blue,10,35,101,47,22)
            box(sky,-13,-53,62,24)
            e(sky,40,36,20,22)
        elif name=='шапка':
            e(white,0,-50,20)
            e(red,0,2,56,55)
            box(cream,0,38,125,31)
            star(sun,0,-7,22)
        elif name=='шарф':
            for x in (-23,27):
                box(red,x,9,35,95)
                for i in (-10,0,10):line(gold,5,x+i,47,x+i,68)
            box(red,0,-27,124,44,21)
            box(gold,0,-27,123,12)
        elif name=='бант':
            for s in sides:
                poly(red,0,7,s*28,0,s*43,54,s*14,46)
                e(pink,s*34,-7,29,39,s*24)
            e(red,0,-7,20)
        else:
            c={'жилет':leaf,'халат':sky,'футболка':blue}[name]
            if name!='жилет':
                for s in sides:box(c,47*s,-9 if name=='халат' else -24,35,78 if name=='халат' else 43)
            box(c,0,4,82,110)
            poly(white,-21,-53,21,-53,0,-17)
            if name!='футболка':line(navy,4,0,-15,0,53)
            else:star(sun,0,8,24)
            if name=='халат':box(white,0,13,93,13)
            if name=='жилет':
                for s in sides:box(lime,s*21,28,22,18)
    elif name=='барабан':
        box(red,0,9,119,77)
        for x in (-37,0,37):line(gold,5,x-18,-20,x,41,x+18,-20)
        e(cream,0,-28,61,15)
        for s in sides:
            line(wood,6,26*s,-29,66*s,-65)
            e(tan,21*s,-26,9)
    elif name=='гитара':
        line(wood,22,0,5,46,-56)
        e(tan,-22,23,41,38)
        e(tan,3,-8,32)
        e(wood,-11,11,16)
        for k in (-4,4):line(cream,3,-30+k,35,43+k,-55)
        box(wood,48,-57,29,25)
    elif name in ('ёршик','щётка'):
        line(sky,14,0,-34,0,65)
        if name=='ёршик':
            for j in range(6):box(mint,0,-55+j*11,64 if j else 40,10)
        else:
            for j in range(6):box(blue,18,-57+j*10,34,8)
            box(pink,-9,-32,23,63)
    elif name=='зонт':
        line(wood,8,0,-62,0,49,-10,59,-24,55,-26,41)
        e(red,0,-17,66,34)
        e(sun,0,-17,28,34)
    elif name=='игла':
        line(red,6,24,-33,58,-26,65,21,34,39,12,22)
        poly(gray,17,-50,37,-37,-43,67)
        e(gray,31,-43,13,26,34)
        e(white,31,-43,6,15,34)
    elif name=='игра':
        box(red,0,0,111,111,22)
        for x in (-27,27):
            for y in (-27,27):e(white,x,y,10)
        e(white,0,0,10)
    elif name=='ключ':
        line(gold,19,-9,12,57,-48)
        for i in range(2):line(gold,12,31+18*i,-25-16*i,48+18*i,-7-16*i)
        e(gold,-30,29,35)
        e(white,-30,29,16)
    elif name in ('ножницы','щипцы'):
        for s in sides:
            line(gray,11,-s*28,39,s*40,-55)
            if name=='ножницы':
                e(red,-s*26,43,23)
                e(white,-s*26,43,13)
            else:box(sky,s*38,-48,22,42)
        if name=='щипцы':line(gray,9,-28,39,0,59,28,39)
        e(gold,0,1,8)
    elif name=='ноты':
        line(iris,10,-32,32,-32,-39,41,-56,41,16)
        line(iris,8,-32,-21,41,-38)
        for x,y in [(-46,36),(27,21)]:e(iris,x,y,24,16,-24)
    elif name=='нос':
        poly(cream,-16,-61,16,-61,32,31,-29,31)
        for s in sides:
            e(cream,26*s,21,22)
            e(wood,s*24,31,9,6)
        e(tan,0,19,23,28)
    elif name=='ухо':
        e(cream,0,-11,48,55)
        e(cream,-10,33,27,34)
        line(tan,11,-25,-14,-19,-35,7,-42,25,-24,22,-4,1,16,-7,34)
    elif name=='нитки':
        box(tan,0,0,61,115)
        for y in (-54,54):box(wood,0,y,93,15)
        for y in range(-39,45,13):box(pink,0,y,83,14)
        line(red,5,31,21,59,33,64,61)
    elif name=='очки':
        line(navy,7,-75,-24,-48,0,42,0,75,-24)
        for s in sides:
            e(navy,s*37,8,33)
            e(sky,s*37,8,26)
            line(white,6,s*37-9,7,s*37+3,-6)
    elif name=='подарок':
        box(red,0,10,109,91)
        box(pink,0,-25,126,23)
        for s in sides:e(gold,21*s,-47,24,13,-s*33)
        box(gold,0,10,19,93)
    elif name=='ракета':
        poly(orange,-18,33,0,70,19,33)
        poly(red,-51,49,0,37,51,49,0,-38)
        e(silver,0,-14,31,55)
        poly(red,-25,-43,0,-75,25,-43)
        e(blue,0,-15,17)
        e(sky,0,-15,11)
    elif name=='радуга':
        for k,c in enumerate([red,orange,sun,lime,sky,blue,iris]):
            r=75-k*9
            parts.append(('line',c,(9,[(r*cos(a*pi/28),32-r*sin(a*pi/28)) for a in range(29)])))
        for s in sides:e(white,45*s,39,35,17)
    elif name=='робот':
        line(navy,7,0,-42,0,-63)
        e(red,0,-67,10)
        box(blue,0,2,139,49)
        box(silver,0,3,111,91,19)
        box(navy,0,-7,91,45,16)
        for s in sides:e(mint,22*s,-7,10)
        smile(0,27,15)
    elif name=='утюг':
        box(blue,9,-19,80,54)
        box(white,9,-19,53,27)
        poly(sky,-68,37,-36,-13,45,-13,65,37)
        box(navy,0,36,142,13)
        e(red,18,11,8)
    elif name=='удочка':
        line(wood,9,-55,65,5,-58,42,-61)
        line(blue,3,42,-61,49,42,39,56,27,47,26,37)
        e(red,46,-2,9,15)
        e(navy,-19,30,17)
    elif name=='флаг':
        line(wood,9,-40,-62,-40,70)
        for j,c in enumerate([white,blue,red]):box(c,11,-43+j*22,98,22,1)
    elif name=='фонарь':
        e(navy,0,-47,24)
        e(white,0,-47,14)
        box(gold,0,6,71,81)
        for x in (-31,31):line(navy,7,x,-36,x,49)
        poly(navy,-52,-32,0,-57,52,-32)
        box(navy,0,51,95,16)
        star(sun,0,6,23)
    elif name=='цепь':
        for i in (-1,0,1):
            e(gold,i*37,-i*29,21,36,48)
            e(white,i*37,-i*29,11,25,48)
        for s in sides:line(gold,9,s*10,-s*9,s*30,-s*25)
    elif name=='цифра':
        line(blue,22,-39,-23,-29,-48,4,-56,29,-45,35,-19,17,6,-37,51,40,51)
    elif name=='экран':
        box(navy,0,30,26,48)
        box(gray,0,53,77,14)
        box(navy,0,-12,134,91)
        box(sky,0,-13,117,73)
        line(white,6,-45,-18,-29,-34)
        face(0,-16)
    elif name in ('щит','эмблема'):
        if name=='щит':
            poly(blue,-57,-54,0,-65,57,-54,46,26,0,66,-46,26)
        else:
            star(gold,0,0,69,12)
            e(red,0,0,47)
        star(sun,0,-5,37)
    elif name=='юла':
        line(red,13,0,-63,0,62)
        e(blue,0,5,62,41)
        e(sun,0,-4,65,25)
        e(red,0,-21,43,15)
        e(gold,0,-57,14,10)
    elif name=='якорь':
        line(blue,11,0,-38,0,54)
        line(blue,10,-38,-19,38,-19)
        line(blue,11,-57,13,-39,39,0,55,39,39,57,13)
        for s in sides:poly(blue,36*s,18,64*s,-2,69*s,32)
        e(blue,0,-49,19)
        e(white,0,-49,9)
    else:
        raise ValueError(name)
    return parts
