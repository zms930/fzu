"""Blender 4.5 LTS. x across plaza, d toward central teaching hall, h vertical (m)."""
import bpy, math, os, sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import east_plan as east
from math import sin,cos,pi
from collections import defaultdict
bpy.ops.wm.read_factory_settings(use_empty=True)
palette=dict(stone='bda594',rim='f1dec6',joint='927a68',sand='b29a89',metal='425058',bronze='736154',glass='325261',glass2='557482',top='849798',deck='b6afa5',black='202e32',steel='ced4cd',light='f9eed2',skyglass='93b4b0',trim='9a9a8c',concrete='b6aca0',white='faf5e8')
batches=defaultdict(lambda:[[],[]])
group='Library'
def prism(poly,b,t,mat):
 v,f=batches[(group,mat)];k=len(v);n=len(poly)
 if sum(x*z1-z*x1 for (x,z),(x1,z1) in zip(poly,poly[1:]+poly[:1]))>0:poly=poly[::-1]
 for h in [b,t]:v.extend([(x,-z,h) for x,z in poly])
 f.extend([tuple(range(k+n-1,k-1,-1)),tuple(range(k+n,k+2*n))])
 for j in range(n):
  a=k+j;c=k+(j+1)%n;f.append((a,c,c+n,a+n))
def box(x,d,h,w,l,H,m,a=0):
 prism([(x+u*cos(a)-v*sin(a),d+v*cos(a)+u*sin(a)) for u,v in [(-w/2,-l/2),(w/2,-l/2),(w/2,l/2),(-w/2,l/2)]],h-H/2,h+H/2,m)
def edge(p,q,h,w,H,m):
 x,d=p;u,v=q;box((u+x)/2,(d+v)/2,h,math.hypot(u-x,v-d),w,H,m,math.atan2(v-d,u-x))
def belt(poly,h,w,H,m):
 for p,q in zip(poly,poly[1:]+poly[:1]):edge(p,q,h,w,H,m)
def facade(x,d,a,n,levels=5,pitch=8.1,base=0):
 def B(u,v,h,w,l,H,m):box(x+cos(a)*u-sin(a)*v,d+sin(a)*u+cos(a)*v,h+base,w,l,H,m,a)
 L=n*pitch;H=levels*4.35
 B(0,-.5,H/2,L+1,1.1,H,'black')
 for i in range(n):
  u=-L/2+(i+.5)*pitch
  for j in range(levels):
   y=j*4.35
   B(u,.05,y+2.42,pitch-.45,.24,2.64,'glass2' if (j+i)%5==1 else 'glass')
   B(u,.22,y+.59,pitch-.32,.63,1.18,'sand')
   B(u,.59,y+1.15,pitch-.36,.41,.15,'rim')
   B(u,.27,y+3.04,pitch-.36,.14,.1,'steel')
   for k in range(1,6):B(u+pitch*(k/6-.5),.25,y+2.4,.086,.13,2.59,'steel')
  B(u,.21,H+.34,pitch,.64,1.3,'stone')
 for i in range(n+1):
  u=i*pitch-L/2
  B(u,.53,H/2,.85,1.53,H+1.2,'stone')
  B(u,1.31,H/2,.88,.11,H+1.1,'rim')
  if group not in ('Hall','E1') and not group.startswith('W'):B(u,.2,H+2.1,.79,1,3.2,'stone')
 if group in ('Hall','E1') or group.startswith('W'):
  B(0,.28,H+1.05,L+1.2,1.26,.22,'rim')
  return
 B(0,.3,H+3.66,L+1.9,3.1,.59,'metal')
 B(0,.3,H+4,L+2,3.23,.12,'steel')
 for i in range(n*5+1): B(i*pitch/5-L/2,.89,H+1.44,.065,.07,1.05,'metal')
 for h in [H+1.6,H+1.95]:B(0,.89,h,L,.09,.085,'metal')
# Reading wings around the slotted court. Frame local +d points to Fuwan Square.
# 0426 / 0931 / 0939: keep a clear diagonal opening to the sundial.
for side in [-1,1]:
 p=[(side*u,v) for u,v in [(49,-38),(49,38),(31,20),(31,-20)]]
 prism(p,0,22.5,'stone');prism(p,22.5,22.65,'deck')
 belt(p,22.95,.38,.74,'rim')
 for j in range(1,6):belt(p,j*4.35,.16,.19,'joint')
 facade(49*side,0,-side*pi/2,9)
 for z in [-1,1]:
  # Stair towers are triangular in plan. Clock overhang rests on the NW return.
  tip=48 if (side,z)==(-1,1) else 38
  wedge=[(side*49,z*tip),(side*49,z*(tip-12)),(side*37,z*(tip-12))]
  if tip==48:prism(wedge,0,22.62,'stone')
  belt(wedge,24.1,.62,3.9,'stone');belt(wedge,26.1,.74,.18,'rim')
  prism(wedge,22.67,22.75,'metal')
  for j in range(5):
   box(side*49.26,z*(tip-2.1),2.4+4.35*j,.21,.92,2.94,'metal')
 for j in range(-5,6):
  box(side*39.9,j*4,22.71,16,.09,.07,'joint')
 for u in [34,40,46]:box(side*u,0,22.71,.08,38+2*(u-31),.08,'joint')
 for i in range(9):
  box(side*45.6,(i-4)*8,25.7,5.6,7.7,.18,'glass')
  box(side*45.6,(i-4)*8,24.2,.35,.35,3.2,'metal')
  for k in range(-3,4):box(side*45.6,(i-4)*8+k,25.82,5.6,.07,.06,'steel')
 for i in range(10):box(side*45.6,-36+i*8,25.88,6,.22,.14,'rim')
 box(side*42.75,0,25.89,.26,72,.18,'rim')
p=[(-38,-49),(38,-49),(18,-29),(-18,-29)]
prism(p,0,22.5,'stone');prism(p,22.5,22.65,'deck');belt(p,22.9,.5,.65,'rim')
facade(0,-49,pi,9)
for j in range(1,6):belt(p,j*4.35,.16,.18,'joint')
for s in [-1,1]:
 wedge=[(s*38,-49),(s*27,-49),(s*27,-38)]
 belt(wedge,24,.55,4.3,'stone');prism(wedge,22.7,22.8,'metal')
# Rear wing perimeter screens and slab joints visible from above
for i in range(-3,4):
 box(i*6,-38.7,22.705,.085,18,.08,'joint')
for d in [-34,-40,-46]:box(0,d,22.705,2*(-d-11),.08,.08,'joint')
for i in range(-4,5):
 box(i*8,-45.5,25.7,7.8,5.6,.2,'metal')
 for k in range(-3,4):box(i*8+k,-45.5,25.83,.08,5.6,.09,'trim')
 box(i*8,-42.7,25.86,8,.25,.21,'rim')
 for k in [-1,1]:box(i*8+k*3.93,-45.5,25.86,.18,6,.21,'rim')
 box(i*8,-43,24.2,.35,.35,3.2,'metal')
# Central reading hall. Grid roof with a clipped rear corner.
roof=[(-22,-22),(17,-22),(22,-17),(22,22),(-22,22)]
prism(roof,0,20.25,'glass');prism(roof,20.25,23,'steel');prism(roof,23,23.4,'skyglass')
belt(roof,23.49,.42,.47,'white')
for i in range(-10,11):
 d=max(0,abs(2*i)-17)
 box(2*i,d/2 if i>0 else 0,23.48,.085,44-(d if i>0 else 0),.13,'rim')
 box(-d/2 if i<0 else 0,2*i,23.48,44-(d if i<0 else 0),.085,.13,'rim')
for s in [-1,1]:
 box(s*26,0,9.5,9,40,19,'glass')
 box(s*26,0,19.1,9.4,40,.28,'metal')
 for i in range(14):box(s*26,-19.5+i*3,19.3,9,.16,.19,'steel')
 for d in [-13,14]:
  box(29*s,d,23.68,3.3,5.5,2,'trim')
  for k in range(6):box(29*s,d-2.2+k*.86,24.72,3,.45,.11,'metal')
box(0,-25.5,10,41,8,20,'glass')
# Recessed glazed reading hall, front garden over the auditorium and side stair.
group='Atrium'
box(0,23.1,10,44,1,20,'glass')
for i in range(-12,13):box(i*1.8,23.7,10,.135,.21,20,'steel')
for i in range(12):box(0,23.7,i*1.75,44,.24,.12,'steel')
# The 0476/0477 front has six openings and seven masonry piers.
podium=[(-38,49),(38,49),(12,23),(-12,23)]
prism(podium,0,10.32,'stone')
prism(podium,10.32,10.48,'deck')
belt(podium,10.78,.38,.68,'rim')
for s in [-1,1]:
 for j in range(1,4):box(s*30.5,49.13,j*2.61,13.8,.28,.12,'joint')
 box(s*35,49.22,5.4,.58,.42,10.8,'rim')
for k in range(-3,4):
 box(k*7.7,49.85,5.45,.93,1.87,10.9,'stone')
 box(k*7.7,50.79,5.5,.69,.10,10.6,'rim')
 box(k*7.7,49.84,.36,1.13,2,.72,'joint')
for k in range(-3,3):
 x=(k+.5)*7.7
 box(x,49.1,4.14,6.89,.21,8.12,'glass')
 for j in range(-3,4):box(x+j*.94,49.27,4.19,.074,.12,8.08,'steel')
 for y in [3.54,4.4,6.78,8.16]:box(x,49.32,y,6.82,.17,.115,'steel')
 box(x,49.63,4.11,6.86,1.19,.66,'stone')
 box(x,50.22,4.47,6.91,.29,.09,'rim')
 box(x,49.26,9.25,6.84,.55,2.1,'stone')
 box(x,49.44,10.56,7.68,2.15,.28,'metal')
 for j in range(-4,5):box(x+j*.8,49.45,10.77,.067,2.12,.16,'steel')
box(0,50.61,10.77,47.24,.38,.32,'rim')
# Opaque low skirt behind the curtain wall, opening to the square at grade.
box(0,50.07,.17,49,2.44,.1,'concrete')
# 0435/0436 staircase between the reading wings, facing the sundial.
# u measures across the stair, v measures away from the centre.
def landing(u,v,h,w,l,H,m):
 box((u-v)/math.sqrt(2),(-u-v)/math.sqrt(2),h,w,l,H,m,-pi/4)
landing(0,36.7,2.31,15.48,9.8,4.62,'stone')
for k in range(23):
 top=4.62-(k+1)*4.5/24
 v=41.82+k*.44
 landing(0,v,top/2,14.2,.44,top,'concrete')
 landing(0,v+.206,top-.018,14.2,.036,.036,'rim')
 for j in [-1,0,1]:
  landing(j*3.5,v,top+.003,.022,.422,.006,'trim')
 if k%2==0:
  for j in [-1,1]:
   landing(j*6.65,v,top+.484,.071,.071,.968,'steel')
   landing(j*6.65,v,top+.042,.16,.16,.084,'metal')
 for j in [-1,1]:
  landing(j*7.35,v,(top+.72)/2,.49,.44,top+.72,'stone')
  landing(j*7.35,v,top+.75,.53,.44,.08,'rim')
landing(0,37.2,9.3,16,4.8,1.56,'metal')
landing(0,37.2,10.12,16,4.84,.14,'rim')
for k in range(-4,5):
 landing(k*1.62,34.66,6.6,1.53,.18,3.91,'glass')
 landing(k*1.62+.77,34.82,6.58,.087,.16,3.96,'steel')
# Tower above the corner stair. Three planes follow the wedge below.
group='Clock'
tower=[(-49,35),(-36,35),(-49,48)]
prism(tower,22.76,23.02,'metal')
for idx,(a,b) in enumerate(zip(tower,tower[1:]+tower[:1])):
 length=math.dist(a,b);ang=math.atan2(b[1]-a[1],b[0]-a[0])
 def panel(u,v,lo,hi,material='stone',offset=0,depth=.48):
  t=(u+v)/2;dx=cos(ang);dz=sin(ang)
  box(a[0]+t*dx+offset*dz,a[1]+t*dz-offset*dx,(lo+hi)/2,v-u,depth,hi-lo,material,ang)
 # The long facade has two staggered vertical strips in the ground photo.
 bays=[(length*.44,length*.56)] if idx!=1 else [(1.25,3.62),(12.1,14.47)]
 cursor=0
 for left,right in bays:
  panel(cursor,left,23,43)
  panel(left,right,23,43,'glass',-.81,.11)
  for side in [left,right]:panel(side-.065,side+.065,23,43,'sand',-.36,.91)
  panel(left,right,33.65,43)
  for y in [23.35,26.8,30.1,33.6]:
   panel(left,right,y-.32,y+.15,'stone',-.29,1.06)
   panel(left,right,y+.15,y+.23,'rim',-.29,1.12)
  if idx==1 and left>10:
   panel(left+.96,left+1.05,23,33.6,'steel',-.69,.11)
   for y in [25,28.6,31.9]:panel(left,right,y,y+.08,'steel',-.69,.12)
  cursor=right
 panel(cursor,length,23,43)
 panel(0,length,42.85,43.04,'metal',0,.59)
 panel(0,length,43.04,43.15,'rim',0,.65)
 panel(0,length,42.18,42.33,'metal',-.33,.14)
prism([(-48.6,35.4),(-36.96,35.4),(-48.6,47.04)],41.78,41.92,'metal')
box(-48.86,47.83,39.85,.15,.15,20.3,'steel')
for h in (31,35,39,42.6):box(-48.86,47.83,h,.59,.57,.16,'metal')
# Radial teaching wings, with a separate end bay and recessed glazed bands
for name,x,d,a,L in [('W1',50,221,-.25,76),('W2',101,204,-.47,82),('W3',139,172,-.71,79),('E1',-65,235,.28,55)]:
 group=name
 def wing(u,v,h,w,l,H,m):
  box(x+u*cos(a)-v*sin(a),d+v*cos(a)+u*sin(a),h,w,l,H,m,a)
 wing(0,0,11,17,L,22,'stone')
 for s in [-1,1]:
  facade(x+s*8.52*cos(a),d+s*8.52*sin(a),a-s*pi/2,8,5,(L-4)/8)
  # One end-wall system shared by the source model and the web trim.
  wing(0,s*(L/2+.14),11.42,16.94,.25,22.84,'stone')
  for k in range(-2,3):
   for j in range(5):
    wing(k*2.95,s*(L/2+.36),2.57+j*4.35,1.92,.15,2.61,'metal')
    wing(k*2.95,s*(L/2+.46),2.57+j*4.35,1.7,.08,2.36,'glass2' if (j+k)%3==0 else 'glass')
  wing(s*8.22,0,22.7,.45,L,1.45,'rim')
 wing(0,0,22.15,16.5,L,.26,'deck')
 # Opaque teaching roofs with inset drains and cross joints
 for k in range(1,int(L/5)):
  wing(0,-L/2+k*5,22.31,15,.09,.06,'trim')
 for s in [-1,1]:
  wing(s*6.55,0,22.32,.35,L-.7,.09,'joint')
  wing(0,s*(L/2-.16),22.65,16.6,.32,1.05,'stone')
  wing(0,s*(L/2-.16),23.22,17,.5,.13,'rim')
  for j in range(5):
   wing(0,s*(L/2+.36),1.15+j*4.35,14,.84,.17,'rim')
 for i in range(5):wing(0,-L/2,4.35*i,17.2,.46,.35,'rim')
group='Hall'
for s in [-1,1]:
 box(16*s,240,11,14,61,22,'stone')
 facade(s*16,209,pi,2,5,6.6)
 facade(23.15*s,240,-s*pi/2,7)
box(0,241,10,22,55,20,'glass')
for i in range(-5,6):
 box(i*1.64,213.39,10,.13,.34,20,'steel')
for i in range(12):box(0,213.37,1.8*i,18,.32,.14,'metal')
# Middle hall: glazed returns, stepped plinth and trussed overhang.
def brace(x1,h1,x2,h2,d):
 v,f=batches[(group,'steel')];k=len(v)
 for x,h in [(x1,h1),(x2,h2)]:
  for u,w in [(-1,-1),(1,-1),(1,1),(-1,1)]:v.append((x+.105*u,-d+.105*w,h))
 for i in range(4):
  j=(i+1)%4;f.append((k+i,k+j,k+4+j,k+4+i))
for d in (203,207,211):
 box(0,d,21.6,25,.28,.24,'steel')
 for j in range(12):
  u=-12+2*j
  brace(u,21.6,u+1,23.65,d);brace(u+2,21.6,u+1,23.65,d)
for s in [-1,1]:
 for i in range(3):
  box(s*16,208.2,18+i*1.85,13.9,1.6,.32,'rim')
 for j in range(5):
  box(s*6.5,213,2.1+j*4.35,4.2,.55,.2,'steel')
 box(s*8,207,10.8,.54,.54,21.6,'steel')
for j in range(8):box(0,201+j*.48,.1+j*.09,43,.5,.2+j*.18,'concrete')
box(0,209,.73,43,9,.36,'concrete')
# Axial flag platform, dimensions estimated from 中楼木棉花_01
group='Flag'
box(0,164,.63,10,5,1.26,'white')
for i in range(7):box(0,159.32+i*.34,.09*(i+1),4,.36,.18*(i+1),'concrete')
for s in [-1,1]:
 for i in range(4):box(s*(2.12+i*.94),161.64,1.89,.24,.25,1.36,'white')
 box(s*3.53,161.64,2.22,3.1,.24,.22,'white')
 box(s*4.91,164,1.79,.22,4.8,1.07,'white')
box(0,164,14,.19,.19,26,'steel')
group='Hall'
box(0,235,24,26,65,.87,'steel')
for i in range(-12,13):box(i,235,24.5,.12,65,.24,'white')
for i in [-1,1]:box(i*8,210,12,.7,.7,24,'rim')
import json
with open(os.path.join(os.path.dirname(__file__),'galleries.json')) as f:
 galleries=json.load(f)
for idx,(x,z,u,v,piers) in enumerate(galleries):
 p,q=(x,z),(u,v)
 ang=math.atan2(v-z,u-x)
 n=round(math.dist(p,q)/2.05)
 if idx<2:
  edge(p,q,10,4,3.45,'glass');edge(p,q,11.87,4.7,.36,'rim');edge(p,q,8.28,4.7,.34,'stone')
  for j in range(n+1):
   box(x+(u-x)*j/n,z+(v-z)*j/n,10,.17,4.32,3.7,'steel',ang)
 else:
  for level in [8.28,12.63,16.98]:
   edge(p,q,level,4.7,.37,'rim')
  for j in range(0,n+1,2):
   for r in [-1.96,1.96]:
    box(x+(u-x)*j/n-r*sin(ang),z+(v-z)*j/n+r*cos(ang),12.63,.35,.4,8.7,'white',ang)
 for t in piers:
  X,Z=x+t*(u-x),z+t*(v-z)
  box(X,Z,7.9,.85,4.52,.52,'stone',ang)
  for r in [-1.58,1.58]:
   box(X-r*sin(ang),Z+r*cos(ang),3.9,.58,.58,7.8,'stone',ang)
   box(X-r*sin(ang),Z+r*cos(ang),.36,.94,.94,.72,'joint',ang)
# East 2 and East 3 surround open courtyards in the planning drawing.
def eastwall(a,b,normal,front=False):
 x,z=a;u,v=b
 length=math.hypot(u-x,v-z);ang=math.atan2(v-z,u-x)
 def part(t,d,y,w,l,h,m):
  box(x+t*cos(ang)-normal*d*sin(ang),z+t*sin(ang)+normal*d*cos(ang),y,w,l,h,m,ang)
 n=max(1,round(length/4.25));step=length/n
 for j in range(5):
  y=j*4.35
  part(length/2,.09,y+.38,length,.25,.15,'joint')
  part(length/2,.19,y+1.12,length,.45,.135,'rim')
  for k in range(n):
   m=(k+.5)*step
   part(m,.065,y+2.48,step*.68,.15,2.52,'glass2' if (j*3+k)%7==1 else 'glass')
   for a in (-.17,0,.17):part(m+a*step,.18,y+2.48,.071,.12,2.53,'steel')
   part(m,.19,y+3.08,step*.68,.11,.085,'steel')
   part(m,.34,y+1.19,step*.74,.67,.14,'rim')
   if front:
    part(m,.21,y+3.83,step*.79,.52,.11,'metal')
    for o in (-.38,.38):part(m+o*step,.22,y+2.52,.19,.48,2.78,'stone')
 for i in range(1,n):
  part(i*step,.065,11.13,.054,.15,22.18,'joint')
 part(length/2,.16,21.87,length,.44,.21,'rim')
for group,wings in east.wings.items():
 for idx,path in enumerate(wings):
  pts=[east.local(*q) for q in path]
  # consistently clockwise in the plan image (= positive area in x,d)
  prism(pts,.04,21.8,'stone');prism(pts,21.8,22.12,'deck')
  belt(pts,22.49,.37,.81,'stone');belt(pts,22.96,.56,.15,'rim')
  for j,(a,b) in enumerate(zip(pts,pts[1:]+pts[:1])):
   if idx<2 or j in (1,3):eastwall(a,b,-1,idx==1 and j>=len(pts)//2)
  if idx==1:
   # short dark ribbed canopies over the bays on the plaza side
   for j in (0,2):
    a,b=pts[j],pts[-1-j];x,z=(a[0]+b[0])/2,(a[1]+b[1])/2
    ang=math.atan2(b[1]-a[1],b[0]-a[0])
    t=1 if j==0 else -1
    x+=t*4.7*sin(ang);z-=t*4.7*cos(ang)
    # Paired high lights on the plaza elevation. Shorter caps toward East 3.
    span=8.25 if group=="E2" else 7.6
    def cap(u,v,y,w,l,h,m):
     box(x+u*cos(ang)-v*sin(ang),z+u*sin(ang)+v*cos(ang),y,w,l,h,m,ang)
    cap(0,0,22.62,9.55,span,.99,'stone')
    cap(0,0,23.93,9.27,span-.24,1.65,'glass')
    for side in [-1,1]:
     for k in range(-4,5):cap(k*1.11,side*(span/2-.06),23.9,.105,.15,1.75,'steel')
     for k in range(-3,4):cap(side*4.67,k*1.09,23.9,.15,.085,1.73,'steel')
     cap(side*4.71,0,23.98,.13,span,.09,'rim')
     cap(0,side*span/2,23.98,9.56,.16,.09,'rim')
    cap(0,0,24.85,10.3,span+.5,.29,'rim')
    for k in range(-8,9):cap(k*.56,0,25.08,.52,span+.49,.17,'metal')
  if idx in (1,2,3):
   for j in range(2 if idx==1 else 1):
    a,b=pts[j],pts[j+1];c,d=pts[-1-j],pts[-2-j]
    if idx>1:a,b,c,d=pts[0],pts[3],pts[1],pts[2]
    for k in range(1,10):
     t=k/10
     edge(tuple(u+t*(v-u) for u,v in zip(a,b)),tuple(u+t*(v-u) for u,v in zip(c,d)),22.15,.065,.06,'trim')
  if idx==0:
   for j in range(2):
    a,b=pts[j],pts[j+1]
    for k in range(1,12):
     x=a[0]+(b[0]-a[0])*k/12;z=a[1]+(b[1]-a[1])*k/12
     u,v=pts[-1-j],pts[-2-j]
     edge((x,z),(u[0]+(v[0]-u[0])*k/12,u[1]+(v[1]-u[1])*k/12),22.16,.055,.079,'trim')
  if idx==1:
   # Recessed ribbon bays and projecting brise soleil planes on the arc.
   for j in [3,4]:
    a,b=pts[j],pts[j+1]
    u,v=a;ang=math.atan2(b[1]-v,b[0]-u);L=math.dist(a,b)
    def front(t,d,y,w,l,h,m):
     box(u+t*cos(ang)+d*sin(ang),v+t*sin(ang)-d*cos(ang),y,w,l,h,m,ang)
    for k in range(1,5):
     if j==3:
      front(L/2,1.01,k*4.35+2.6,L*.7,.19,2.45,'glass')
      front(L/2,1.09,k*4.35+1.17,L*.74,.94,.31,'rim')
      for q in range(9):front(L*(.15+q*.0875),1.16,k*4.35+2.5,.09,.13,2.43,'metal')
      for q in range(4):front(L/2,1.29,k*4.35+.12+q*.2,L*.73,.33,.072,'steel')
    for q in (.075,.925):front(L*q,.51,10.9,.53,1.19,21.73,'stone')
    if j==4:
     front(L/2,.92,2.02,10.5,.6,3.96,'metal')
     for k in range(-4,5):
      front(L/2+k*1.08,1.29,2.08,1.02,.1,3.4,'glass')
      front(L/2+k*1.08,1.35,3.1,1.08,.07,.06,'steel')
      front(L/2+k*1.08+.34,1.39,1.77,.046,.11,.62,'steel')
     front(L/2,2.3,4.12,13.2,4.7,.35,'metal')
     for k in range(-6,7):front(L/2+k,2.35,4.32,.08,4.7,.11,'steel')
     for sign in (-1,1):front(L/2+5.55*sign,3.87,2.09,.32,.32,4.18,'stone')
     for k in range(4):front(L/2,2.8+k*.53,.18+(3-k)*.12,12.2,.56,.36+(3-k)*.24,'concrete')
     front(L/2,1.35,.52,12.2,2.59,.96,'concrete')
for link_id,(group,a,b,count) in enumerate(east.links):
 a=east.local(*a);b=east.local(*b);length=math.dist(a,b);ang=math.atan2(b[1]-a[1],b[0]-a[0])
 for k in range(count):
  y=9.9+k*4.35
  edge(a,b,y-1.77,5.12,.29,'stone')
  edge(a,b,y+1.8,5.1,.25,'rim')
  if k:edge(a,b,y-2.17,4.87,.75,'sand')
  if link_id!=2:edge(a,b,y,4.6,3.5,'glass')
  def along(t,r,h,w,d,H,m):
   box(a[0]+t*(b[0]-a[0])-r*sin(ang),a[1]+t*(b[1]-a[1])+r*cos(ang),h,w,d,H,m,ang)
  for side in [-1,1]:
   for j in range(17):
    if link_id!=2 or j%4==0:along(j/16,side*2.31,y,.15 if link_id!=2 else .31,.24,3.58,'steel')
   for h in (-1.43,-.74,.97):along(.5,side*2.37,y+h,length,.14,.1,'steel')
   if link_id==2:
    for j in range(1,65):along(j/65,side*2.36,y-1.16,.044,.05,.87,'steel')
    along(.5,side*2.33,y-1.44,length,.26,.5,'rim')
 if link_id==2:
  edge(a,b,16.24,6.23,.39,'steel')
  for r in range(-5,6):along(.5,r*.53,16.47,length,.065,.11,'white')
 for t in (.26,.79):
  along(t,0,7.79,.92,4.54,.45,'rim')
  for side in [-1,1]:along(t,side*1.82,3.85,.63,.65,7.7,'stone')
mats={}
for key,hx in palette.items():
 m=bpy.data.materials.new(key)
 rgb=[((int(hx[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4)]
 m.diffuse_color=(*rgb,1);m.roughness=.21 if 'glass' in key else .68;m.metallic=.36 if 'glass' in key or key in ['metal','steel'] else 0
 mats[key]=m
for (g,m),(v,f) in batches.items():
 mesh=bpy.data.meshes.new(g+'_'+m);mesh.from_pydata(v,[],f);mesh.update()
 obj=bpy.data.objects.new(mesh.name,mesh);bpy.context.collection.objects.link(obj);mesh.materials.append(mats[m])
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('core.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=os.path.abspath('core.glb'),export_format='GLB',export_yup=True)
