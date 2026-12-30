"""Blender 4.5. Local x runs right from the west entrance, z toward the viewer.
Run in models with blender -b -P ../panorama/jinjiang.py. Dimensions in m.
98.3 m per FZU infrastructure office. Remaining measurements photo estimates.
"""
import bpy, math, gzip, pathlib, random
from collections import defaultdict
bpy.ops.wm.read_factory_settings(use_empty=True)
colors=dict(panel="fafaf8",stone="e0dfda",edge="f9faf6",joint="b3b4b4",
    fascia="343a42",frame="182631",window="294052",sky="567481",glass="365567",
    red="be1727",carmine="d31b38",shade="790f21",deck="b59983",tile="bdbbb3",
    rail="68777c",roof="959a99",soil="6b5141",leaf="527846",light="93ad55",canopy="739340",bark="614634",curb="d4c6ac",paver="b7b4ad",inlay="8f8f88")
batches=defaultdict(lambda:([],[]))
def block(x,z,y,w,d,h,m,slope=0):
    verts,faces=batches[m]
    i=len(verts)
    for k in (-1,1):
        for u,v in [(-1,1),(1,1),(1,-1),(-1,-1)]:
            verts.append((x+u*w/2,-z-v*d/2,y+k*h/2+slope*u*w/2))
    for f in [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]:
        faces.append(tuple(i+j for j in f))

def wall(side,offset):
    # Offset measured from centre toward the outward normal
    def put(t,r,y,w,d,h,m):
        if abs(side)==1: block(t,side*(offset+r),y,w,d,h,m)
        else: block((side//2)*(offset+r),t,y,d,w,h,m)
    return put

def ribbon(side,offset,lo,hi,y,h,n):
    B=wall(side,offset)
    B((lo+hi)/2,0,y,hi-lo,.16,h,'glass')
    for i in range(n+1):
        B(lo+(hi-lo)*i/n,.14,y,.115,.29,h,'frame')
    for level in (-.34,.34):
        B((lo+hi)/2,.11,y+level*h,hi-lo,.12,.09,'rail')

def bays(side,offset,lo,hi,y0,y1,levels,n):
    B=wall(side,offset)
    pitch=(hi-lo)/n
    step=(y1-y0)/levels
    for j in range(levels):
        y=y0+(j+.52)*step
        B((lo+hi)/2,.015,y0+j*step+.08,hi-lo,.04,.036,'joint')
        for i in range(n):
            t=lo+pitch*(i+.5)
            # alternating pairs of wide and narrow punched windows
            sign=1 if i%2 else -1
            for dx,w in [(-.114,.326),(.213,.125)]:
                u=t+dx*sign*pitch
                B(u,.052,y,w*pitch+.2,.10,2.42,'frame')
                B(u,.113,y,w*pitch,.035,2.21,'sky' if (i+j*3)%7==0 else 'window')
                B(u,.15,y+.62,w*pitch,.08,.07,'frame')
                B(u,.18,y-1.23,w*pitch+.32,.37,.105,'stone')
                # Two stone returns on each reveal catch the afternoon light.
                for k in (-1,1):
                    B(u+k*(w*pitch/2+.105),.137,y,.11,.275,2.46,'edge')
            B(t-.114*sign*pitch,.16,y,.075,.085,2.3,'frame')
            B(t-pitch/2,.016,y0+(j+.5)*step,.035,.04,step,'joint')

# Tower. The solid archive spine alternates with recessed glazed terraces.
# 1000 08–13s. Set the service core behind the -X glazing.
block(-13.4,0,48,6.2,32,76,'stone')
for bottom,top,levels in [(10,19,2),(23,36.5,3),(41,63.5,5),(70,88,4)]:
    block(0,0,(bottom+top)/2,38,38,top-bottom,'panel')
    for side in [1,-1,2,-2]:
        lo,hi,n=(-10,18.7,6) if side==1 else (-18.75,18.75,8)
        if side==-2 and bottom==10: hi,n=10,6
        if side==-1 and bottom==70: lo,n=0,4
        if side==-1 and bottom==23: lo,n=-9.4,6
        if side==-2 and bottom==70: continue
        if side==-2 and bottom==41: lo,n=-14.05,7
        if side==1 and bottom==41: lo,n=-18.75,8
        if side==2 and bottom<20: continue
        bays(side,19,lo,hi,bottom,top,levels,n)
        B=wall(side,19)
        B(0,.04,bottom+.12,38,.16,.23,'edge')
        B(0,.04,top-.15,38,.16,.26,'edge')
for y0,y1 in [(19,23),(36.5,41),(63.5,70)]:
    h=y1-y0
    block(0,0,y0+h/2,34,34,h,'frame')
    block(0,0,y0+.09,38,38,.18,'rail')
    for side in [1,-1,2,-2]:
        ribbon(side,17,-17,17,y0+h/2,h,27)
        B=wall(side,18.69)
        for i in range(20):B(-18.6+i*1.96,0,y0+.68,.065,.08,1.18,'rail')
        B(0,0,y0+1.25,37.5,.09,.095,'rail')
    if y0==19:
        block(-13.4,0,21,6,34,4,'panel')
        ribbon(-2,17.35,-17,17,21,3.9,28)
    if y0==36.5:
        block(-9.5,18.1,38.75,19,1.8,4.5,'panel')
        ribbon(-1,17.36,-17.2,17.2,38.75,4.5,28)
        block(-18,0,40.2,2,34.4,1.6,'panel')
        ribbon(-2,17.35,-17.2,17.2,37.95,2.9,28)
        bays(1,19,-18.75,0,36.5,41,1,4)
        block(17,12,38.75,4,14,4.5,'panel')
        bays(2,19,5,18.75,36.5,41,1,3)
    if y0==63.5:
        block(1,15.2,65.18,36,7.6,3.36,'panel')
        block(4.75,15.2,68.43,28.5,7.6,3.14,'panel')
        ribbon(1,17.32,-18.8,-9.5,68.43,3.14,8)
        bays(1,19,-18.75,18.75,63.5,66.86,1,8)
        block(-16,-11.6,68.35,6,14.8,3.3,'panel')
        ribbon(-2,17.36,-17.25,-4.2,65.1,3.2,11)
        ribbon(-2,17.36,-4.2,17.2,66.75,6.5,18)
        bays(-2,19,-18.75,-4.2,66.7,70,1,3)
        block(-8.5,-18,65.1,17,2,3.2,'panel')
        bays(-1,19,-18.75,0,63.5,66.7,1,4)
        ribbon(-1,17.36,-13,15,68.35,3.3,22)
        block(17,-11.6,66.75,4,14.8,6.5,'panel')
        bays(2,19,-18.75,-4.2,63.5,70,1,3)
# Paired two-storey strip at the low end of the gallery, visible from north
bays(-2,19,-18.75,18.75,70,79,2,8)
ribbon(-2,19.05,-18.85,18.85,83.35,8.15,32)
bays(-1,19,-9.4,0,70,88,4,2)

# The gallery roof rises to the right when viewed from the forecourt.
slope=.204
block(0,0,92.8,40,40,1.5,'edge',slope)
block(0,0,88.04,37.95,37.95,.08,'roof')
for i in range(36):
    x=-17.5+i
    h=4.01+slope*x
    for s in [-1,1]:
        block(x,s*16.2,88+h/2,1.01,.22,h,'window')
        block(x-.49,s*16.4,88+h/2,.13,.28,h,'frame')
    if abs(x)>8:
        block(x,0,93.59+slope*x,.045,39.8,.08,'joint')
ribbon(2,17.94,-16.3,16.3,91.8,7.6,26)
# 1000, 6/10/14s. Recessed equipment court inside the red parapet.
# Rows are visible; individual unit counts and dimensions are estimates.
def plant(x,z,base,w,d,h):
    block(x,z,base+.09,w+.12,d+.08,.18,'rail')
    block(x,z,base+h/2+.09,w,d,h-.18,'stone')
    block(x,z,base+h+.018,w*.91,d*.88,.036,'fascia')
    for side in [-1,1]:
        block(x+side*(w/2+.012),z,base+h*.62,.024,d*.77,h*.51,'frame')
    for i in range(5):
        block(x+(i-2)*w*.17,z,base+h+.054,.044,d*.87,.036,'rail')
block(0,0,92.45,15.6,22,8.9,'carmine')
block(0,0,96.93,15.25,21.7,.08,'roof')
for sign in [-1,1]:
    block(sign*7.69,0,97.45,.22,22,1.7,'carmine')
    block(0,sign*10.89,97.45,15.2,.22,1.7,'red')
    block(sign*7.69,0,98.26,.22,22,.08,'red')
    block(0,sign*10.89,98.26,15.2,.22,.08,'carmine')
for i in range(12):block(-7.7+i*1.4,0,93.0,.065,22.14,10.0,'red')
block(-7.83,8.45,95.05,.095,1.18,2.28,'shade')
block(-7.9,8.45,95.05,.08,.89,2.04,'window')
block(-7.96,8.45,95.05,.05,.96,.08,'rail')
for x in [-5,-1.7,1.7,5]:
    for j in range(6):plant(x,-8+j*3.2,96.97,1.92,2.51,1.18)
for x in [-3.35,0,3.35]:
    block(x,0,97.24,.17,19,.17,'edge')
# Raised white perimeter visible on the sloping roof.
for side in [-1,1]:
    block(0,side*19.86,93.8,40,.28,.5,'edge',slope)
    block(side*19.86,0,93.8+slope*side*19.86,.28,39.5,.5,'edge')
# Solid triangular cheeks on the high half and scarlet gallery portal
for sign in [-1,1]:
    block(9.45,sign*18.72,91.03,18.9,.56,6.04,'panel',slope)
    block(9.45,sign*18.74,88.7,18.9,.54,1.5,'panel')
block(18.24,0,91.73,.44,13.4,7.45,'red')
block(18.5,2.17,91,.15,5,6,'shade')
block(18.6,2.2,90.42,.12,3.65,4.62,'window')

# Lobby and the red-lined graphite portal seen in jjl1 and jjl2.
block(-1,-1,5,35,34,10,'frame')
ribbon(1,16.2,-18.5,16.6,5,10,36)
ribbon(2,16.6,-18,16,5,10,25)
block(-1,19,9.71,40,4,.6,'edge')
block(-1,20.7,10,40,1.45,1.46,'fascia')
block(-1,20.98,9.08,39.5,1.54,.54,'red')
block(-1,19.08,9.34,39,2.3,.15,'red')
for i in range(12):
    block(-17+i*2.94,18.7,9.22,.39,.24,.09,'edge')
for i in range(20):
    block(-20.5+i*2,21.44,10,.038,.05,1.4,'rail')
block(18,19,5,2,4.7,10,'fascia')
block(16.86,19,4.6,.42,5.55,9.2,'red')
for x in [-4.6,4.6]:block(x,17.1,2.08,.42,2.1,4.16,'edge')
block(0,17.1,4.24,9.6,2.1,.42,'edge')
ribbon(1,17.55,-4.4,4.4,2,4,8)
block(0,17.8,1.4,8.8,.08,.15,'red')
for x in [-3.85,-2.75,-1.65,-.55,.55,1.65,2.75,3.85]:
    block(x,17.78,1.17,.055,.09,.66,'rail')
    block(x,17.77,2.52,.24,.07,.24,'red')
for k in range(3):block(0,18.6+k*.54,.26-k*.08,12,.6,.51-k*.16,'tile')

# L-shaped podium around an open courtyard. West passage under exhibition wing.
block(-35,-8,5,29,88,10,'fascia')
block(-35,3,11,29,96,5,'fascia')
block(-35,-3,16,27,89,5,'panel')
block(-35,0,18.55,26,82,.18,'roof')
# Lawn, paved service strips and staggered equipment banks, 1000 at 10s.
block(-35,0,18.68,24,80,.08,'leaf')
block(-35,-3,18.76,18.6,33,.11,'deck')
block(-35,18.5,18.77,23.9,1.46,.14,'tile')
block(-24,0,18.76,1.5,79.8,.14,'tile')
block(-36,-23,18.76,22,1.32,.14,'tile')
for x in [-47,-23]:
    block(x,0,19,.3,80,.88,'edge')
for x in [-42,-39,-36,-33,-30,-27]:
    block(x,-3,18.94,2.12,30,.26,'rail')
    for j in range(10):
        plant(x,-16.45+j*3,19.07,1.85,2.54,1.27)
for z in [-18.5,12.45]:
    block(-34.5,z,19.32,17,.24,.24,'edge')
for x in [-40.5,-34.5,-28.5]:
    block(x,-3,19.25,.21,31,.22,'edge')
for j in range(5):plant(-27,21.5+j*2.48,18.73,1.78,2.02,1.02)
block(-49.1,-3,14.5,1.4,89,9,'panel')
bays(-2,49.8,-32,23,10,19,2,11)
ribbon(-2,49.82,23.5,41,12.3,3.8,13)
ribbon(-2,49.82,-47,-33,14.5,8,10)
for i in range(7):
    block(-21.3,26+i*3.9,4.5,.38,.38,9,'rail')
for z in [-40,40]:block(-35,z,19,27,.29,.84,'edge')
ribbon(1,51.1,-43,-20.6,10.7,3.9,16)
ribbon(1,41.58,-40,-21.6,15.95,3.6,15)
ribbon(2,-20.37,20,51,10.7,3.8,23)
block(-35,49,8.73,29,6,.25,'red')
block(-35,54,8.49,29,20,.28,'deck')
block(-49,54,4.28,1,20,8.56,'red')
for k in range(26):
    block(-37,63.8-k*.52,.165*(k+1),15,.54,.33*(k+1),'tile')
block(19,-44,8.95,80,18,17.9,'stone')
block(19,-44,18,80,17,.23,'deck')
ribbon(1,-34.9,-20,41,11,11,45)
bays(-1,53,-20,59,0,17.9,4,16)
block(50,-24,5,17,42,10,'fascia')
ribbon(2,58.6,-44,-3,5,9.6,26)
for i in range(6):
    block(50+i*1.55,-2.8,5,.55,.7,10,'rail')
block(50,-14,14.5,18,66,9,'panel')
block(39,10,14.5,40,18,9,'panel')
bays(1,19,19,59,10,19,2,8)
bays(2,59,-46,18.95,10,19,2,13)
ribbon(-2,-41,-35,1,10,16,27)
block(39,10,19.1,40,17,.2,'deck')
block(50,-20,19.1,17,46,.2,'deck')
block(10,-26.8,.47,61,15,.56,'tile')
for side in [-1,1]:
    block(50+side*8.8,-23 if side<0 else -14,19.48,.33,48 if side<0 else 66,1,'edge')
    block(30 if side<0 else 39,10+side*8.8,19.48,22 if side<0 else 40,.33,1,'edge')
# Terrace planting in low stone planters. Locations estimated from 晋江楼_01.
rng=random.Random(71)
def shrub(x,z,y,r,m):
    verts,faces=batches[m]
    base=len(verts)
    for j,(rise,span) in enumerate([(-.6,.48),(-.08,1),(.62,.75),(.98,.23)]):
        for i in range(7):
            a=(i+.31*j)*math.tau/7
            size=span*r*rng.uniform(.85,1.14)
            verts.append((x+size*math.cos(a),-z+size*math.sin(a),y+r*rise))
            if j:
                t=base+(j-1)*7
                n=(i+1)%7
                faces.append((t+i,t+n,t+7+n,t+7+i))
    faces.append(tuple(base+21+i for i in range(7)))
def garden(x,z,y,w,l,tree=False):
    block(x,z,y+.21,w,l,.48,'curb')
    block(x,z,y+.48,w-.21,l-.21,.11,'soil')
    for i in range(round(w*l*.84)):
        u,v=rng.uniform(-.43,.43)*w,rng.uniform(-.43,.43)*l
        shrub(x+u,z+v,y+.8,rng.uniform(.45,.89),rng.choice(['leaf','light','canopy']))
    if tree:
        block(x,z,y+1.52,.17,.17,2.35,'bark')
        for i in range(6):
            shrub(x+.66*math.cos(i*2.4),z+.66*math.sin(i*2.4),y+2.42+.22*i,.91,'canopy' if i%2 else 'leaf')
garden(39,17.2,19.2,36,1.52)
garden(57.2,-10,19.2,1.5,52)
for x,z in [(23,5),(33,13),(43,13),(53,4),(53,-9),(53,-23),(46,-30)]:
    garden(x,z,19.2,5,2.6,True)
for x in (29,15): garden(x,-44,18.12,6,3,True)
for z in [-30,-24,-18,-12,-6]:garden(35,z,.78 if z<-19 else .15,4,4,True)
# Inlaid bands and short granite markers visible in the entrance panorama.
block(-1,37,.045,40,36,.09,'paver')
for i in range(17):
    block(-21+i*2.5,37,.119,.046,36,.042,'inlay')
for i in range(25):
    block(-1,19+i*1.5,.12,40,.042,.043,'inlay')
for x in [-16,-8,0,8,16]:
    for z in [26,34,42,50]:
        block(x,z,.146,.37,2.36,.045,'rail')
for i in range(10):
    x=-18+3.8*i
    if abs(x)<4:continue
    block(x,54,.52,.23,.23,.92,'rail')
    block(x,54,.86,.24,.24,.1,'edge')

for key,(verts,faces) in batches.items():
    m=bpy.data.materials.new(key)
    rgb=[((int(colors[key][i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4)]
    m.diffuse_color=(*rgb,1)
    m.roughness=.22 if key in ['glass','window','sky'] else .75
    mesh=bpy.data.meshes.new('Jinjiang_'+key)
    mesh.from_pydata(verts,[],faces);mesh.update()
    obj=bpy.data.objects.new(mesh.name,mesh)
    bpy.context.collection.objects.link(obj)
    mesh.materials.append(m)
base=pathlib.Path.cwd()
bpy.ops.wm.save_as_mainfile(filepath=str(base/'jinjiang.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(base/'jinjiang.glb'),export_format='GLB',export_yup=True)
(base.parent/'panorama/public/jinjiang.bin').write_bytes(gzip.compress((base/'jinjiang.glb').read_bytes(),mtime=0))
