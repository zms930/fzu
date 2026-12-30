"""Digitised paths on eastup.jpg (850 x 705), rectified with six campus anchors.
Shell corners are inferred from the plan. Single-storey rear service buildings
are not treated as built without a second source.
"""
import math
def ground(u,v):
    return (874.07+.29731*u+.01568*v,716.39+.00144*u+.2623*v)
def local(u,v):
    x,z=ground(u,v)
    c,s=-.45/math.hypot(.45,.893),.893/math.hypot(.45,.893)
    return (c*(x-1091)+s*(z-999),-s*(x-1091)+c*(z-999))
# southeast-facing fronts run from west to east along the radial walk
wings={
'E2':[
 [(190,320),(299,249),(410,203),(429,249),(325,294),(218,365)],
 [(281,434),(373,382),(450,346),(468,387),(393,423),(304,478)],
 [(241,347),(277,324),(330,407),(293,430)],
 [(381,266),(423,248),(460,345),(417,362)],
],
'E3':[
 [(520,167),(632,151),(759,157),(754,204),(633,198),(528,212)],
 [(545,317),(641,304),(752,309),(745,352),(646,347),(551,361)],
 [(535,210),(576,205),(589,312),(548,318)],
 [(694,199),(730,201),(718,308),(677,306)],
]}
links=[('E2',(114,440),(248,332),2),('E2',(403,230),(529,187),1),('E3',(445,366),(552,336),2)]

def trim_spur(t):
    # The old hand-traced service lane crossed East 2; keep the ring road.
    import dial
    from shapely.geometry import Polygon
    cut=Polygon([(989,831),(1003,822),(1015,832.95),(1002,839.15),(992,838)])
    for layer in ['roads','walk']:
        result=[]
        for row in t[layer]:
            shape=Polygon(row[0],row[1:])
            if not shape.intersects(cut):result.append(row)
            else:result.extend(dial.pieces(shape.buffer(0).difference(cut)))
        t[layer]=result
def clear_entries(t):
    trim_spur(t)
    def keep(row):
        for c in t['eastCourts'].values():
            x,z,yaw=c['sign']
            u,v=row[0]-x,row[1]-z
            if abs(u*math.cos(yaw)-v*math.sin(yaw))<9 and -17<u*math.sin(yaw)+v*math.cos(yaw)<0:return False
        return True
    t['trees']=[v for v in t['trees'] if keep(v)]
def install(t,bs):
    from shapely.geometry import Polygon,LineString,Point
    from shapely.ops import unary_union
    import dial
    if t.get('eastCourts'):return clear_entries(t)
    ids={'E2':'f25','E3':'f32'}
    plots=[];t['eastCourts']={}
    for code,path in wings.items():
        polygons=[Polygon([ground(*q) for q in ring]) for ring in path]
        footprint=unary_union(polygons)
        assert footprint.geom_type=='Polygon' and len(footprint.interiors)==1
        b=next(b for b in bs if b['id']==ids[code])
        def ring(p):return [[round(x,3),round(z,3)] for x,z in p.coords]
        court=Polygon(footprint.interiors[0]);cx,cz=court.centroid.coords[0]
        b.update(x=round(cx),z=round(cz),h=25,p=ring(footprint.exterior),area=round(footprint.area),src='总平图与校图围合楼翼估建')
        front=path[1]
        a,c=map(lambda q:ground(*q),front[4:6])
        yaw=math.atan2(a[1]-c[1],c[0]-a[0])
        t['eastCourts'][code]={'ring':ring(court.exterior),'sign':[(a[0]+c[0])/2,(a[1]+c[1])/2,yaw]}
        plots.append(Polygon(footprint.exterior))
    allSites=unary_union(plots)
    paths=[LineString([ground(*a),ground(*b)]) for _,a,b,_ in links]
    exclusion=unary_union([allSites.buffer(3)]+[p.buffer(4) for p in paths])
    t['trees']=[v for v in t['trees'] if not exclusion.intersects(Point(*v[:2]))]
    for layer in ['roads','walk','plaza']:
        out=[]
        for p in t[layer]:
            g=Polygon(p[0],p[1:])
            if not g.intersects(allSites.buffer(1.3)):out.append(p)
            else:out.extend(dial.pieces(g.buffer(0).difference(allSites.buffer(1.3))))
        t[layer]=out
    t['marks']=[m for m in t['marks'] if not allSites.buffer(1.4).intersects(LineString(m))]
    clear_entries(t)
    t['eastPaths']=[list(line.coords) for line in paths]
if __name__=='__main__':
    import json
    from pathlib import Path
    a,b=Path('public/terrain.json'),Path('public/buildings.json')
    t=json.loads(a.read_text(encoding='utf8'));bs=json.loads(b.read_text(encoding='utf8'))
    install(t,bs)
    a.write_text(json.dumps(t,separators=(',',':')),encoding='utf8')
    b.write_text(json.dumps(bs,ensure_ascii=False),encoding='utf8')
