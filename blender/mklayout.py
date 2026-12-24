# Writes the one plan that both versions of the market are built from: layout.json here for Blender, and ../worlds/market/layout.js for the page.
import json
PINK=[1.0,.16,.52]; CYAN=[.12,.85,1.0]; AMBER=[1.0,.55,.16]; WARM=[1.0,.66,.34]; TEAL=[.1,1.0,.72]
VIOLET=[.52,.25,1.0]; RED=[1.0,.13,.10]; LIME=[.62,1.0,.22]; COOL=[.62,.82,1.0]
L={}
L['bounds']={'x':[-6,6],'z':[-16,14],'south':17.2,'north':-16.5}
L['start']=[0,11.2]
# stalls: x,z centre; d depth across the street; w length along it; face +1 looks east, -1 looks west
L['stalls']=[
 {'id':'noodle','x':-4.35,'z':-3.0,'d':2.7,'w':5.2,'h':2.75,'face':1,'name':'LOW TIDE','sub':'NOODLES','color':AMBER,'canopy':[.62,.12,.10],'canopy2':[.80,.66,.46]},
 {'id':'parts','x':-4.6,'z':5.6,'d':2.2,'w':3.8,'h':2.6,'face':1,'name':'ODD SOCKET','sub':'PARTS','color':CYAN,'canopy':[.08,.22,.30],'canopy2':[.12,.34,.42]},
 {'id':'umbrella','x':-4.6,'z':-11.2,'d':2.2,'w':3.8,'h':2.6,'face':1,'name':'UMBRA','sub':'RAIN GEAR','color':VIOLET,'canopy':[.20,.12,.36],'canopy2':[.32,.20,.50]},
 {'id':'fruit','x':4.6,'z':7.0,'d':2.2,'w':3.9,'h':2.6,'face':-1,'name':'HALO FRUIT','sub':'FRESH','color':LIME,'canopy':[.10,.34,.20],'canopy2':[.74,.72,.56]},
 {'id':'tanks','x':4.5,'z':-0.8,'d':2.4,'w':4.6,'h':2.7,'face':-1,'name':'TIDE TANKS','sub':'LIVE','color':CYAN,'canopy':[.06,.18,.34],'canopy2':[.10,.30,.46]},
 {'id':'flowers','x':4.6,'z':-9.6,'d':2.2,'w':3.9,'h':2.6,'face':-1,'name':'GUTTER ROSE','sub':'BLOOMS','color':PINK,'canopy':[.46,.10,.24],'canopy2':[.70,.44,.50]},
]
L['kiosk']={'x':0.5,'z':-8.0,'r':1.35,'h':2.5,'name':'NINE LANTERN','sub':'TEA','color':AMBER}
L['cart']={'x':1.15,'z':2.7,'w':1.7,'d':0.95,'rot':0.35,'name':'EMBER','sub':'SKEWERS','color':RED}
# blade signs stick out from the walls. x is the wall side, w how far out, h height
L['blades']=[
 {'side':-1,'y':5.4,'z':8.6,'w':1.0,'h':3.4,'color':PINK,'glyphs':'ABCD','style':'neon'},
 {'side':-1,'y':6.0,'z':1.4,'w':1.15,'h':4.2,'color':CYAN,'glyphs':'EFGHA','style':'box'},
 {'side':-1,'y':5.2,'z':-8.2,'w':0.95,'h':3.2,'color':LIME,'glyphs':'CGB','style':'neon'},
 {'side':-1,'y':7.2,'z':-14.0,'w':1.2,'h':4.4,'color':RED,'glyphs':'HDFA','style':'box'},
 {'side':1,'y':5.8,'z':3.4,'w':1.15,'h':4.2,'color':AMBER,'glyphs':'FBHC','style':'box'},
 {'side':1,'y':5.2,'z':10.6,'w':0.95,'h':3.0,'color':TEAL,'glyphs':'GAE','style':'neon'},
 {'side':1,'y':6.2,'z':-5.6,'w':1.1,'h':4.0,'color':PINK,'glyphs':'DEBG','style':'neon'},
 {'side':1,'y':5.6,'z':-13.2,'w':1.0,'h':3.2,'color':CYAN,'glyphs':'BHF','style':'box'},
]
# flat signs on the walls (facing the street)
L['walls']=[
 {'side':-1,'y':5.6,'z':5.0,'w':2.8,'h':1.1,'color':VIOLET,'text':'ROOMS'},
 {'side':1,'y':5.0,'z':7.2,'w':3.0,'h':1.0,'color':RED,'text':'NIGHT MOTH'},
 {'side':1,'y':5.2,'z':-1.4,'w':3.2,'h':1.3,'color':TEAL,'text':'DRY CLEAN'},
 {'side':-1,'y':5.8,'z':-11.4,'w':2.8,'h':1.0,'color':PINK,'text':'KARAOKE 9F'},
 {'side':1,'y':5.2,'z':-9.8,'w':2.6,'h':1.0,'color':AMBER,'text':'PAWN'},
]
L['bigsign']={'x':-4.55,'y':4.35,'z':-2.4,'w':4.4,'h':1.75,'rot':0.62,'text':'LOW TIDE','color':[1.0,.42,.12],'color2':CYAN}
L['gate']={'z':-15.4,'y':4.1,'w':7.6,'h':1.1,'text':'LANTERN ROW','color':[1.0,.30,.22]}
L['bridge']={'z':-18.6,'y':5.6,'w':3.2,'h':1.0}
L['screen']={'x':0.0,'y':11.2,'z':-24,'w':8.5,'h':5.6}
import math
def arc(cx,cy,r,a0,a1,n=10,ry=None): return [[round(cx+math.cos(math.radians(a0+(a1-a0)*i/n))*r,3),round(cy+math.sin(math.radians(a0+(a1-a0)*i/n))*(ry or r),3)] for i in range(n+1)]
L['glyphs']={ # an invented alphabet: strokes in a 1x1 box, y down
 'A':[arc(.5,.34,.25,0,360,14),[[.30,.62],[.14,.95]],[[.5,.66],[.5,.95]],[[.70,.62],[.86,.95]]],
 'B':[[[.14,.92],[.5,.08],[.86,.92]],arc(.5,.66,.12,0,360,8)],
 'C':[arc(.46,.5,.38,60,300,14),[[.46,.5],[.92,.5]],arc(.46,.5,.13,0,360,8)],
 'D':[[[.12,.14],[.88,.14]],arc(.5,.14,.33,0,180,10),[[.5,.47],[.5,.94]],[[.26,.94],[.74,.94]]],
 'E':[arc(.5,.30,.36,180,360,10),arc(.5,.62,.36,180,360,10),arc(.5,.94,.36,180,360,10,.30)],
 'F':[[[.12,.12],[.88,.12],[.12,.88],[.88,.88]],arc(.80,.42,.10,0,360,8),arc(.20,.58,.10,0,360,8)],
 'G':[[[.5,.05],[.90,.5],[.5,.95],[.10,.5],[.5,.05]],[[.5,.30],[.5,.70]],[[.33,.5],[.67,.5]]],
 'H':[arc(.32,.40,.22,180,360,8),arc(.76,.40,.22,180,300,6),[[.10,.40],[.10,.90]],[[.54,.40],[.54,.90]],[[.10,.90],[.90,.90]],[[.76,.62],[.90,.62]]],
}
L['cells']=[[-2.35,9.4],[2.75,4.15],[-5.1,1.15],[4.95,-5.2],[-2.7,-13.6]]
L['cook']=[-2.35,-3.0]
L['npcs']=[
 {'id':'cook','x':-4.75,'z':-3.0,'ry':1.57,'act':'cook','top':[.86,.84,.78],'pants':[.16,.17,.2],'hair':[.05,.05,.06],'hat':'band'},
 {'id':'v1','x':-4.9,'z':5.4,'ry':1.57,'act':'work','top':[.18,.42,.50],'pants':[.10,.11,.14],'hair':[.35,.10,.06],'hat':'goggles'},
 {'id':'v2','x':-4.9,'z':-11.2,'ry':1.57,'act':'idle','top':[.36,.22,.55],'pants':[.10,.10,.14],'hair':[.7,.7,.74],'hat':''},
 {'id':'v3','x':4.95,'z':7.1,'ry':-1.57,'act':'idle','top':[.50,.58,.24],'pants':[.20,.16,.12],'hair':[.07,.05,.04],'hat':'cap'},
 {'id':'v4','x':5.15,'z':-0.8,'ry':-1.57,'act':'work','top':[.12,.24,.46],'pants':[.09,.10,.13],'hair':[.06,.06,.08],'hat':'band'},
 {'id':'v5','x':4.95,'z':-9.6,'ry':-1.57,'act':'idle','top':[.72,.30,.42],'pants':[.16,.12,.18],'hair':[.14,.08,.05],'hat':''},
 {'id':'v6','x':0.5,'z':-8.0,'ry':0.0,'act':'work','top':[.58,.28,.14],'pants':[.14,.12,.12],'hair':[.05,.05,.05],'hat':'cap'},
 {'id':'c1','x':-2.62,'z':-4.4,'ry':-1.57,'act':'sit','top':[.24,.27,.33],'pants':[.08,.09,.12],'hair':[.06,.04,.04],'hat':''},
 {'id':'c2','x':-2.62,'z':-1.5,'ry':-1.45,'act':'sit','top':[.55,.42,.20],'pants':[.12,.13,.18],'hair':[.16,.09,.05],'hat':'cap'},
 {'id':'c3','x':2.7,'z':7.6,'ry':1.7,'act':'idle','top':[.60,.16,.16],'pants':[.10,.10,.13],'hair':[.05,.05,.07],'hat':'','umb':[1.0,.35,.45]},
 {'id':'c4','x':2.6,'z':-1.9,'ry':1.5,'act':'look','top':[.30,.34,.40],'pants':[.10,.12,.16],'hair':[.45,.30,.14],'hat':''},
 {'id':'c5','x':-1.55,'z':-7.0,'ry':2.5,'act':'talk','top':[.16,.36,.34],'pants':[.09,.09,.11],'hair':[.05,.05,.05],'hat':'','umb':[.35,.85,1.0]},
 {'id':'c6','x':-0.95,'z':-6.1,'ry':-0.75,'act':'talk','top':[.44,.20,.40],'pants':[.12,.11,.15],'hair':[.20,.07,.05],'hat':''},
 {'id':'w1','path':[[-1.4,12.0],[-1.7,4.4],[-1.5,-1.0],[-2.0,-5.2],[-1.9,-10.0],[-0.2,-13.2],[2.2,-10.5],[2.5,-6.0],[1.4,-1.5],[2.9,1.4],[2.6,5.4],[1.6,8.4],[1.0,12.2]],'speed':1.05,'act':'walk','top':[.20,.22,.28],'pants':[.07,.08,.10],'hair':[.05,.05,.06],'hat':'','umb':[1.0,.75,.3]},
 {'id':'w2','path':[[1.2,-12.6],[2.7,-8.0],[2.3,-3.5],[0.4,0.2],[-1.2,1.6],[-2.2,6.0],[-0.8,9.6],[1.4,10.4],[2.2,6.2],[-0.5,4.8],[-1.2,0.0],[-1.7,-8.8],[-1.2,-12.4]],'speed':1.25,'act':'walk','top':[.52,.40,.30],'pants':[.10,.10,.14],'hair':[.10,.06,.04],'hat':'cap'},
]
# loose props: type,x,z,rot,scale
L['props']=[
 ['scooter',-3.0,9.0,1.25,1],['vending',5.45,3.0,0,1],['vending2',-5.45,9.6,0,1],['crates',2.9,10.0,.2,1],['crates',-5.1,-6.9,.1,1],
 ['crates',5.0,-3.9,-.2,.9],['barrel',4.95,4.3,0,1],['barrel',5.35,-6.4,0,1],['barrel',-5.35,2.9,0,1],['bags',5.2,11.6,.4,1],['bags',-5.2,-14.4,1.2,1],
 ['bench',-5.0,12.0,0,1],['planter',3.0,-12.9,0,1],['planter',-3.0,12.7,0,1],['drum',-2.9,-14.6,0,1],['crates',4.6,-14.0,.5,1.05],
 ['cone',2.0,-14.4,0,1],['cone',0.2,-14.7,0,1],['cone',-1.5,-14.5,0,1],
]
L['strings']=[ # hanging light strings: a, b, sag, kind
 [[-5.9,4.9,11.0],[5.9,5.1,9.4],.75,'bulb'],[[-5.9,5.0,3.2],[5.9,4.6,4.9],.7,'lantern'],[[-5.9,4.7,0.4],[5.9,5.2,-3.2],.8,'bulb'],
 [[-5.9,5.3,-6.4],[5.9,4.8,-6.9],.7,'lantern'],[[-5.9,4.6,-9.4],[5.9,5.0,-12.4],.75,'bulb'],[[-5.9,5.2,-13.2],[5.9,5.2,-14.0],.7,'lantern'],
]
L['buildings']=[ # side, z0, z1, height, wall kind, tint
 [-1,3.4,17.2,13,'plaster',[.50,.47,.44]],[-1,-7.0,3.4,16,'brick',[.46,.30,.25]],[-1,-16.5,-7.0,14,'panel',[.38,.42,.46]],
 [1,5.2,17.2,15,'panel',[.42,.40,.44]],[1,-7.6,5.2,13,'plaster',[.36,.44,.45]],[1,-16.5,-7.6,17,'brick',[.38,.28,.30]],
]
# lights: pos, colour, intensity, radius of the source, normal (or null for all round), tag
Li=[]
def li(p,c,i,r=.2,n=None,t='base'): Li.append({'p':[round(v,3) for v in p],'c':c,'i':i,'r':r,'n':n,'t':t})
for s in L['stalls']:
    f=s['face']; warm=WARM if s['id'] in('noodle','fruit','flowers') else (COOL if s['id'] in('parts','tanks') else [.85,.62,1.0])
    k=2 if s['w']<5 else 3
    for j in range(k):
        z=s['z']+((j+.5)/k-.5)*s['w']*.86
        li([s['x']+f*.25,s['h']-.42,z],warm,(2.7 if s['id']=='noodle' else 2.0),.12)
    # the lit name board over the counter
    li([s['x']+f*(s['d']/2+.42),s['h']+.32,s['z']],s['color'],2.2,.7,[f,-.25,0])
ta=[s for s in L['stalls'] if s['id']=='tanks'][0]
li([ta['x']-1.05,1.35,ta['z']-1.1],[.1,.75,1.0],1.6,.5,[-1,0,0]); li([ta['x']-1.05,1.35,ta['z']+1.1],[.15,1.0,.75],1.6,.5,[-1,0,0])
k=L['kiosk']
li([k['x'],k['h']-.35,k['z']],WARM,3.0,.15)
for a in range(4):
    import math
    A=a*math.pi/2+.78
    li([k['x']+math.cos(A)*1.75,2.25,k['z']+math.sin(A)*1.75],[1.0,.42,.14],1.5,.2)
c=L['cart']; li([c['x'],1.85,c['z']],WARM,1.8,.12); li([c['x'],1.05,c['z']],[1.0,.26,.06],1.0,.3)
for b in L['blades']:
    x=b['side']*(6-b['w']/2-.12)
    for sg in(1,-1): li([x,b['y'],b['z']+sg*.16],b['color'],4.6 if b['style']=='box' else 3.8,1.0,[0,-.12,sg])
for w in L['walls']: li([w['side']*5.8,w['y'],w['z']],w['color'],3.6,.8,[-w['side'],-.15,0])
g=L['gate']; li([0,g['y'],g['z']+.3],g['color'],6.0,1.6,[0,-.2,1])
s=L['screen']; li([0,s['y']-1,s['z']+3],[.35,.55,1.0],34,3.0,[0,-.35,1])
for s in L['strings']:
    a,b,sag,kind=s
    for t in(.2,.5,.8):
        p=[a[i]+(b[i]-a[i])*t for i in range(3)]; p[1]-=sag*4*t*(1-t)
        li(p,[1.0,.62,.30] if kind=='bulb' else [1.0,.30,.16],1.15 if kind=='bulb' else 1.5,.15)
for p in L['props']:
    if p[0]=='vending': li([p[1]-.5,1.3,p[2]],[.7,.92,1.0],2.0,.5,[-1,0,0])
    if p[0]=='vending2': li([p[1]+.5,1.3,p[2]],[1.0,.5,.75],1.8,.5,[1,0,0])
    if p[0]=='drum': li([p[1],1.0,p[2]],[1.0,.36,.08],2.6,.25)
b=L['bigsign']; import math
n=[math.sin(math.pi/2-b['rot']),-.2,math.cos(math.pi/2-b['rot'])]
li([b['x']+n[0]*.35,b['y']+.2,b['z']+n[2]*.35],b['color'],15,1.3,n,'finale')
li([b['x']+n[0]*.35,b['y']-.5,b['z']+n[2]*.35],b['color2'],6,1.2,n,'finale')
li([0,5.4,-3.0],[.15,.75,1.0],16,1.4,None,'finale')
L['lights']=Li
# solids: axis-aligned boxes [x0,y0,z0,x1,y1,z1] used for bumping into things and for shadows in the light grid
B=[]
def box(cx,cz,w,d,h,y0=0,walk=True,**k): B.append({**k,'b':[round(cx-w/2,3),y0,round(cz-d/2,3),round(cx+w/2,3),h,round(cz+d/2,3)],'walk':walk})
for s in L['stalls']:
    f=s['face']; x,z,d,w,h=s['x'],s['z'],s['d'],s['w'],s['h']
    box(x+f*(d/2-.35),z,.7,w,.98)                       # counter
    box(x-f*(d/2-.12),z,.24,w,h)                         # back wall
    box(x,z-w/2+.06,d,.12,h); box(x,z+w/2-.06,d,.12,h)    # sides
    box(x+f*.3,z,d+1.1,w+.5,h+.08,h-.02,False)           # canopy
box(k['x'],k['z'],k['r']*1.8,k['r']*1.8,1.0,nl=1); box(k['x'],k['z'],k['r']*1.1,k['r']*1.1,.9,0,False); box(k['x'],k['z'],k['r']*3.1,k['r']*3.1,k['h']+.5,k['h'],False)
box(c['x'],c['z'],1.75,1.3,.95); box(c['x'],c['z'],1.9,1.3,2.15,2.05,False)
for p in L['props']:
    t,x,z,r,sc=p
    if t=='scooter': box(x,z,.8,1.5,.9)
    elif t.startswith('vending'): box(x,z,.8,1.1,1.95)
    elif t=='crates': box(x,z,1.0*sc,1.0*sc,1.05*sc)
    elif t in('barrel','drum'): box(x,z,.62,.62,.92)
    elif t=='bags': box(x,z,1.0,.9,.6)
    elif t=='bench': box(x,z,.55,1.8,.5)
    elif t=='planter': box(x,z,.8,.8,.7)
    elif t=='cone': box(x,z,.34,.34,.5)
    # lit faces need free space, the vending lights sit in front of their boxes
for z in(-4.4,-3.0,-1.5): box(-2.62,z,.36,.36,.62)        # stools
for sx in(-1,1): box(sx*3.9,L['bridge']['z']+1.4,.9,.9,5.6)
box(0,L['bridge']['z'],16,3.2,L['bridge']['y']+1.0,L['bridge']['y'],False)
for s,z0,z1,h,_,_ in L['buildings']: B.append({'b':[min(s*6,s*9),0,z0,max(s*6,s*9),h,z1],'walk':True})
B.append({'b':[-9,0,17.2,9,9,19],'walk':True})
for b in L['blades']:
    x0=b['side']*6; x1=b['side']*(6-b['w']-.12); B.append({'b':[min(x0,x1),b['y']-b['h']/2,b['z']-.12,max(x0,x1),b['y']+b['h']/2,b['z']+.12],'walk':False})
L['solids']=B
import os; HERE=os.path.dirname(os.path.abspath(__file__)); json.dump(L,open(HERE+'/layout.json','w'),separators=(',',':'))
open(HERE+'/../worlds/market/layout.js','w').write("// The plan both versions of the market are built from: stalls, lamps, signs, what is solid, who is there. Written by blender/mklayout.py.\nexport const L = {\n"+",\n".join("  %s: %s"%(k,json.dumps(v,separators=(',',':'))) for k,v in L.items())+"\n};\n")
print(len(Li),'lights',len(B),'solids')
