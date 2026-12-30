import * as T from "three";
// Gate coordinates: +right is the screen's right while facing the inscription.
export function eastCourse(marks: number[][][], course='east') {
  const theta = Math.PI * 0.6,
    c = Math.cos(theta),
    s = Math.sin(theta);
  const gate = (right: number, out: number, y = 0.54) =>
    new T.Vector3(1546 + c * right + s * out, y, 843 - s * right + c * out);
  const path = (a: number, b: number) =>
    marks.slice(a, b).map(([p]) => new T.Vector3(p[0], 0.54, p[1]));
  const vec=(x:number,z:number)=>new T.Vector3(x,.54,z)
  const library=[
    ...path(711,723),vec(1144,903),vec(1137,916),vec(1133,925),
    ...path(840,845),vec(1159.9,970.8),vec(1161.4,981),...path(847,887),vec(820,1110),...path(33,107).reverse(),
    vec(1238,724),vec(1234,733),...path(705,711)
  ]
  const lake=[
    ...path(201,249),vec(1592,1277),vec(1584,1275),
    ...path(431,445).reverse(),...path(723,766).reverse(),
    ...path(816,821).reverse(),...path(823,840).reverse(),
    vec(831,1134),...path(787,816),...path(780,784),...path(114,175),vec(1188,1890),...path(176,201)
  ]
  const loop = new T.CatmullRomCurve3(
    course==='library'?library:course==='lake'?lake:
    [
      ...path(8, 107),
      ...path(784, 816),
      ...path(780, 784),
      ...path(114, 292),
      ...path(310, 311),
      ...path(306, 310).reverse(),
    ],
    true,
  );
  loop.arcLengthDivisions = 4500;
  const length = loop.getLength();
  if(course!=='east'){
    const position=(d:number)=>loop.getPointAt(((d%length+length)%length)/length)
    const arrival=(u:number)=>position(-38+38*u)
    const heading=(u:number)=>{
      const v=arrival(u+.02).sub(arrival(u-.02))
      return Math.atan2(-v.x,-v.z)
    }
    const origin=arrival(0), a=heading(0)
    const view=(right:number,out:number,y=.54)=>new T.Vector3(right,y,out)
      .applyAxisAngle(new T.Vector3(0,1,0),a).add(new T.Vector3(origin.x,0,origin.z))
    return {position:position,gate:view,arrival,heading,entry:0,length}
  }
  const lead = new T.CatmullRomCurve3([
    ...path(0, 8),
    loop.points[0],
    loop.points[1],
  ]);
  const entry = lead.getLength() - loop.points[0].distanceTo(loop.points[1]);
  function position(d: number) {
    return d < entry
      ? lead.getPointAt(Math.max(0, d) / lead.getLength())
      : loop.getPointAt(((d - entry) % length) / length);
  }
  const approach = new T.CatmullRomCurve3([
    gate(-4, 34),
    gate(8, 34),
    gate(14.5, 33.3),
    gate(18.9, 30.7),
    gate(20.15, 25),
    gate(20.15, 15),
    gate(20.15, 6),
    gate(20.15, -6),
    path(0, 1)[0],
  ]);
  function arrival(u: number) {
    return approach.getPointAt(T.MathUtils.clamp(u, 0, 1));
  }
  function heading(u: number) {
    const dir = arrival(u + 0.012).sub(arrival(u - 0.012));
    return Math.atan2(-dir.x, -dir.z);
  }
  return { position, gate, arrival, heading, entry, length };
}
