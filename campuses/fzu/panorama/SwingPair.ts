import * as T from 'three'

// Bind two existing avatars to the physical bench. Caller owns presence and movement.
export function swingPair(seat:T.Object3D) {
  const slots = new Map<-1|1,{fox:T.Object3D,release:()=>void,step:(angle:number,speed:number)=>void}>()
  function sit(side:-1|1,fox:T.Object3D) {
    if (slots.has(side) || [...slots.values()].some(s=>s.fox===fox)) return false
    const joints = fox.children.filter(o=>o instanceof T.Group)
    const arms = joints.filter(o=>Math.abs(o.position.y-.94)<.001)
    const legs = joints.filter(o=>Math.abs(o.position.y-.5)<.001)
    if (arms.length!==2 || legs.length!==2) return false
    const parent=fox.parent, index=parent?.children.indexOf(fox)??-1
    const saved=[fox,...joints].map(o=>({o,p:o.position.clone(),q:o.quaternion.clone(),s:o.scale.clone()}))
    seat.add(fox)
    fox.scale.setScalar(.77)
    fox.position.set(side*.46,.55+.13*.5**6+.0345-.27*.77,.035)
    fox.rotation.set(0,0,0)
    function step(angle:number,speed:number){
      legs.forEach((leg,i)=>{
        leg.position.y=.54
        leg.rotation.set(-1.55+.12*angle+.06*speed+.025*(i?side:-side),0,0)
      })
      arms.forEach(arm=>{
        const sign=Math.sign(arm.position.x)
        arm.rotation.set(-.63-.12*angle,0,sign===side?.04:side*.4)
      })
    }
    function release(){
      fox.removeFromParent()
      if(parent){
        parent.add(fox)
        parent.children.splice(index,0,parent.children.pop()!)
      }
      saved.forEach(({o,p,q,s})=>{o.position.copy(p);o.quaternion.copy(q);o.scale.copy(s)})
      slots.delete(side)
    }
    slots.set(side,{fox,release,step})
    step(0,0)
    return true
  }
  return {sit,leave:(side:-1|1)=>slots.get(side)?.release(),
    step:(angle:number,speed:number)=>slots.forEach(s=>s.step(angle,speed)),
    clear:()=>slots.forEach(s=>s.release())}
}
