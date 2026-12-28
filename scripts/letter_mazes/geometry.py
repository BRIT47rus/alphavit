"""Quad patches follow the strokes. Shared edges are the only possible passages."""
from math import cos, sin, pi, dist, atan2, sqrt
from collections import defaultdict
from random import Random

def avg(*ps):
    return tuple(sum(a)/len(a) for a in zip(*ps))

def mix(a,b,t):
    return tuple(v+(w-v)*t for v,w in zip(a,b))

def edge(a,b):
    return tuple(sorted((a,b)))

def grid(letter):
    # A cell edge belongs either to two neighbours or the perimeter.
    edges=defaultdict(list)
    centers=[]
    def patch(w,h,point):
        for i in range(w):
            for j in range(h):
                quad=[point(i+di,j+dj) for di,dj in [(0,0),(1,0),(1,1),(0,1)]]
                for a,b in zip(quad,quad[1:]+quad[:1]):
                    edges[edge(a,b)].append(len(centers))
                centers.append(avg(*quad))
    if letter=='a':
        def foot(i,j,right=False):
            y=40+66*j
            x=286-21*j+(60+3*min(j,3))*i
            return (1000-x if right else x,y)
        def band(i,j):
            return mix(foot(3,j),foot(3,j,True),i/(2 if j<=3 else 5))
        for right in [False,True]:
            patch(3,11,lambda i,j:foot(i,j,right))
        patch(2,3,band)
        patch(5,3,lambda i,j:band(i,j+6))
        gates=[edge(foot(1,11,b),foot(2,11,b)) for b in [False,True]]
    elif letter=='o':
        def circle(i,j):
            a=2*pi*(i%28)/28
            r=205+69*j
            return 500+r*cos(a),445+r*sin(a)
        patch(28,3,circle)
        gates=[edge(circle(i,3),circle(i+1,3)) for i in (10,3)]
    else:
        gates=strokes(letter,patch)
    assert all(len(edges[e])==1 for e in gates)
    return edges,centers,gates

def maze(letter,level):
    edges,c,gates=grid(letter)
    start,end=[edges[e][0] for e in gates]
    adj=defaultdict(list)
    for e,ns in edges.items():
        if len(ns)==2:
            a,b=ns
            adj[a].append((b,e))
            adj[b].append((a,e))
    rnd=Random(f'{letter}-{level}-7')
    candidates=[]
    for _ in range(150):
        stack=[start]
        tree={start:(None,gates[0])}
        while stack:
            i=-1 if rnd.random()<(.42,.68,.87)[level-1] else rnd.randrange(len(stack))
            n=stack[i]
            opts=[(m,e) for m,e in adj[n] if m not in tree]
            if not opts:
                stack.pop(i)
                continue
            m,e=rnd.choice(opts)
            tree[m]=(n,e)
            stack.append(m)
        assert len(tree)==len(c)
        route=[avg(*gates[1])]
        n=end
        while n is not None:
            parent,e=tree[n]
            route.extend([c[n],avg(*e)])
            n=parent
        route.reverse()
        if letter in ('o','a') and min(p[1] for p in route)>160:continue
        candidates.append((len(route),route,tree))
    candidates.sort(key=lambda t:t[0])
    _,route,tree=candidates[int((len(candidates)-1)*(.08,.51,.89)[level-1])]
    opened={e for _,e in tree.values()}|set(gates)
    # Round degree-two bends. Keep junctions and end caps aligned.
    walls=[]
    for outer in (True,False):
        links=defaultdict(list)
        for e,nodes in edges.items():
            if e in opened or (len(nodes)==1)!=outer:continue
            a,b=e
            links[a].append(b)
            links[b].append(a)
        used=set()
        for a in sorted(links,key=lambda a:len(links[a])==2):
            for b in links[a]:
                if edge(a,b) in used:continue
                ps=[a,b]
                used.add(edge(a,b))
                while len(links[ps[-1]])==2:
                    p=next(x for x in links[ps[-1]] if x!=ps[-2])
                    if edge(ps[-1],p) in used:break
                    used.add(edge(ps[-1],p))
                    ps.append(p)
                walls.append((outer,smooth(ps,22 if outer else 14,letter=='o')))
    # Attach T-junctions at rounded corners to the actual curve, including
    # in the thinner colouring outline. A free end has no other incident edge.
    for border,ps in walls:
        if border:continue
        for end in (0,-1):
            point=ps[end]
            if not any(point in e and e not in opened and len(ns)==1 for e,ns in edges.items()):continue
            nearest=min((p for outer,curve in walls if outer for p in curve),key=lambda p:dist(point,p))
            if dist(nearest,point)<19:
                ps[end]=nearest
    return walls,route

def smooth(ps,r,polar=False):
    closed=ps[0]==ps[-1]
    result=[avg(ps[0],ps[1])] if closed else [ps[0]]
    if closed:ps=ps+[ps[1]]
    for a,b,c in zip(ps,ps[1:],ps[2:]):
        if polar:
            def radius(p):return dist(p,(500,445))
            if abs(radius(a)-radius(b))<.01 and abs(radius(b)-radius(c))<.01:
                p,q=avg(a,b),avg(b,c)
            else:
                p,q=mix(b,a,r/dist(a,b)),mix(b,c,r/dist(c,b))
        else:
            p,q=mix(b,a,min(.49,r/dist(a,b))),mix(b,c,min(.49,r/dist(c,b)))
        for i in range(11):
            t=i/10
            result.append(mix(mix(p,b,t),mix(b,q,t),t))
    result.append(result[0] if closed else ps[-1])
    return result


# Grid units, measured before the page margins. Warps keep diagonals parallel
# to the strokes and bend the walls around the bowls of curved letters.
def strokes(l,patch):
    width,height=12,14
    rects=[]
    curves=[]
    extras=[]
    bottom=l in ('l','p','m','n','i','j','zh','kh','sh','k','ya','yu')
    targets=[1.5,10.5]
    def rect(x,y,w,h):rects.append((x,y,w,h))
    def bar(x=0):rect(x,0,3,height)
    def corners(x,y,w,h,r,which='1234'):
        for index,(cx,cy,sx,sy) in enumerate([(x,y,1,1),(x+w,y,-1,1),(x+w,y+h,-1,-1),(x,y+h,1,-1)]):
            if str(index+1) in which:curves.append((cx,cy,sx,sy,r))
    if l in ('e','yo','g'):
        bar()
        rect(3,0,9,3)
        if l!='g':
            rect(3,6,7,2)
            rect(3,11,9,3)
        targets=[10.5,1.5] if l=='g' else [1.5,10.5]
    elif l in ('p','n','ch','ts','sh','shch','i','j'):
        if l in ('sh','shch'):width=15
        if l in ('ts','shch'):height=12
        if l=='ch':
            rect(0,0,3,9)
            rect(3,6,6,3)
            corners(0,0,12,9,4,'4')
        else:bar()
        bar(width-3)
        if l=='p':rect(3,0,6,3)
        if l=='n':rect(3,6,6,3)
        if l in ('ts','shch','sh'):
            rect(3,height-3,width-6,3)
            if l!='ts':rect(6,0,3,height-3)
            if l!='sh':
                rect(width-2,height,3,2)
                rect(width,height-3,1,3)
                width+=1
                height+=2
        if l in ('i','j'):
            extras.append((6,4,lambda i,j:(3+i,9+j-8*i/6)))
        targets=[1.5,width-1.5]
    elif l in ('b','v','r','ya','z'):
        # The lower bowl of Б, both bowls of В, and the mirrored bowl of Я.
        if l=='z':
            rect(9,0,3,14)
            for y,h in [(0,3),(6,2),(11,3)]:rect(1 if y==6 else 0,y,8 if y==6 else 9,h)
        else:
            bar()
            rect(3,0,9,3)
            rect(3,6,9,2 if l in ('b','v') else 3)
            if l!='b':rect(9,3,3,3)
            if l in ('b','v'):
                rect(3,11,9,3)
                rect(9,8,3,3)
            if l=='ya':
                extras.append((3,5,lambda i,j:(5+i+j*.8,9+j)))
        if l in ('z','v'):
            corners(0,0,12,7,3.5,'23')
            corners(0,7,12,7,3.5,'23')
        if l=='b':corners(0,6,12,8,4,'23')
        if l in ('r','ya'):corners(0,0,12,9,4.5,'23')
        if l=='r':targets=[8.5,1.5]
        if l=='z':targets=[1.5,1.5]
    elif l in ('s','eh'):
        bar()
        for y in (0,11):
            rect(3,y,9,3)
        rect(9,3,3,1)
        rect(9,10,3,1)
        if l=='eh':rect(3,6,5,2)
        corners(0,0,12,14,5.8,'14')
        corners(0,0,12,14,4,'23')
        targets=[7.5,7.5] if l=='s' else [4.5,4.5]
    elif l=='t':
        width=13
        rect(0,0,13,3)
        rect(5,3,3,11)
        targets=[1.5,6.5]
    elif l in ('kh','k','zh','u'):
        if l=='zh':width=15
        middle=(width-4)/2
        if l=='k':
            bar()
            rect(3,5,4,4)
        elif l=='zh':
            bar(6)
            rect(4,5,2,4)
            rect(9,5,2,4)
        else:
            rect(middle,5,4,4)
        for right in (False,True):
            if l=='k' and not right:continue
            for top in (True,False):
                if l=='u' and not top and right:continue
                end=4 if l=='zh' else middle
                if l=='k':end=5
                def arm(i,j,right=right,top=top,end=end):
                    x=i*(1.5-j/10)+end*j/5
                    return (width-x if right else x,j if top else 14-j)
                extras.append((2,5,arm))
        if l=='u':targets=[10.5,1.5]
        targets[1]=width-1.5 if l!='u' else 1.5
    elif l=='m':
        width=15
        # Two broad lanes along the diagonals; four narrow ones would pinch.
        for x in (0,12):
            rect(x,4,3,10)
            extras.append((3,2,lambda i,j,x=x:(x+i,2*j)))
        extras.append((3,2,lambda i,j:(6+i,6+2*j)))
        for right in [False,True]:
            def v(i,j,right=right):
                return (12-i if right else 3+i,2*j+2*i)
            extras.append((3,2,v))
        targets=[1.5,13.5]
    elif l in ('l','d'):
        width=14
        height=14 if l=='l' else 12
        rect(6,0,2,3)
        for right in [False,True]:
            def leg(i,j,right=right):
                x=3+i-2*max(0,j-3)/(height-3)
                return (14-x if right else x,j)
            extras.append((3,height,leg))
        if l=='d':
            rect(0,12,14,3)
            rect(0,15,3,2)
            rect(11,15,3,2)
            targets=[6.5,12.5]
        else:targets=[2.5,11.5]
    elif l=='f':
        width=15
        bar(6)
        for x in (0,9):
            rect(x,2,6,3)
            rect(x,9,6,3)
            rect(0 if x==0 else 12,5,3,4)
        corners(0,2,15,10,5)
        targets=[7.5,7.5]
    elif l=='yu':
        width=16
        bar()
        rect(3,6,2,2)
        rect(5,0,3,14)
        rect(13,0,3,14)
        rect(8,0,5,3)
        rect(8,11,5,3)
        corners(5,0,11,14,5.5)
        targets=[1.5,10.5]
    else:raise ValueError(l)
    # Reserve room for the two characters and for the diacritics on Ё and Й.
    h=17 if l=='d' else height
    y0=185 if not bottom else 43
    if l in ('j','yo'):y0+=103
    sx=min(874/width,65)
    sy=(806-y0)/h
    def warp(x,y):
        for cx,cy,s,t,r in curves:
            a,b=(x-cx)*s,(y-cy)*t
            if 0<=a<r and 0<=b<r:
                u,v=r-a,r-b
                x+=.48*s*u*(1-sqrt(1-.5*(v/r)**2))
                y+=.48*t*v*(1-sqrt(1-.5*(u/r)**2))
        if l in ('ya','eh'):x=width-x
        return round(500+sx*(x-width/2),5),round(y0+sy*y,5)
    faces=[]
    def add(w,h,pt):
        def point(i,j):return warp(*pt(i,j))
        patch(w,h,point)
        for i in range(w):
            for j in (0,h):
                faces.append((point(i,j)[1]>500,edge(point(i,j),point(i+1,j))))
    for x,y,w,r in rects:add(w,r,lambda i,j:(x+i,y+j))
    for w,r,fn in extras:add(w,r,fn)
    gates=[]
    for down,target in zip((bottom,True),targets):
        x=500+(target-width/2)*sx
        y=y0+sy*h if down else y0
        gates.append(min((e for d,e in faces if d==down),key=lambda e:dist(avg(*e),(x,y))))
    return gates

def layout(l):
    _,_,gates=grid(l)
    a,b=[avg(*e) for e in gates]
    both=a[1]>500
    if l=='o':return [(119,901),(881,901)], [[(141,801),(153,784),(186,758)],[(814,758),(847,784),(859,801)]]
    icons=[]
    lines=[]
    for index,(x,y) in enumerate([a,b]):
        down=1 if y>500 else -1
        direction=(1 if index==0 else -1) if both else (1 if x<500 else -1)
        # When both feet point down the characters may need to sit outside.
        if both and b[0]-a[0]<535:direction*=-1
        if not 91<=x+direction*164<=909:direction*=-1
        ix=x+direction*164
        iy=900 if down==1 else 85
        if l=='a':ix,iy=(307 if index==0 else 683),890
        if l=='yo' and index==0:ix=460
        icons.append((ix,iy))
        curve=[(ix-94*direction,iy),(x,iy),(x,y+down*26)]
        lines.append(curve[::-1] if index else curve)
    return icons,lines

def arrows(l):
    for a,b,c in layout(l)[1]:
        line=[mix(mix(a,b,t/30),mix(b,c,t/30),t/30) for t in range(31)]
        angle=atan2(b[1]-c[1],b[0]-c[0])
        yield line,[(c[0]+22*cos(angle+s),c[1]+22*sin(angle+s)) for s in (-.72,.72)]

def accents(l):
    if l=='yo':
        for x in [355,645]:
            yield [(x+37*cos(i*pi/20),208+37*sin(i*pi/20)) for i in range(41)]
    if l=='j':
        yield [(500+125*cos(i*pi/36),39+61*sin(i*pi/36)) for i in range(37)]

def stars(l):
    if l=='a':return [(117,204,43),(873,326,33),(509,875,24)]
    if l=='o':return [(123,115,41),(901,156,32),(506,936,25)]
    icons,lines=layout(l)
    if icons[0][1]>500:
        return [(31,112,21),(967,690,21)] if l in ('zh','sh','m','yu') else [(53,106,28),(953,689,25)]
    return [(839 if max(icons[0][0],lines[0][1][0])<700 else 139,86,33),
            (160 if min(icons[1][0],lines[1][1][0])>300 else 837,903,31)]
