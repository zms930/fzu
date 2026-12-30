type Effects = {meters:number, slow:number, boost:number, giant:number, flight?:number, landing?:number, lane:number}
type Pickup = {z:number,k:number,l:number,done:boolean}

// Seconds to the front edge of the obstacle. No simulation or replay state changes.
export function cue(state:Effects, z:number, speed:number, hz:number, rows:Pickup[]) {
  const {meters,slow,boost,giant,lane} = state
  const left = (z-meters-.85)/speed
  if(state.flight)return Infinity
  if(state.landing&&left*hz<state.landing-2)return Infinity
  const duration = (slow || boost)/hz
  const factor = slow ? .38 : boost ? 1.35 : 1
  let eta = duration && left > duration ? duration + (left-duration)*factor : left
  // A boost strip can lie between the cue and the hurdle. Account for it
  // while committed to its lane, then use the actual effect after pickup.
  for (const r of rows) {
    if (r.k!==4 || r.done || r.l!==lane || r.z<=meters || r.z>=z) continue
    const approach = Math.max(0,(r.z-meters-.85)/speed)
    if (duration && approach>duration) continue
    eta = approach + (z-r.z)*factor/(speed*1.35)
    break
  }
  // The engine decrements protection before testing collision. Allow two ticks of slack.
  return giant && eta*hz < giant-2 ? Infinity : eta
}

// Only choose among open lanes. Prefer awards on ties. Never steer the rider.
export function suggestedLane(from:number,free:number[],z:number,rows:Pickup[]){
  const line=rows.find(r=>r.k===3&&Math.abs(r.z-(z-16))<.001)?.l
  const cost=(n:number)=>Math.abs(from-n)*2+(n===line?0:1)
  return free.reduce((a,b)=>cost(a)<=cost(b)?a:b)
}

export function mistake(obstacle:number,tick:number,log:[number,string][],changing:boolean){
  if(obstacle===0)return changing?"换道稍晚，车尾还没避开保安":"遇到保安，提前左右换道"
  const action=[...log].reverse().find(([t,key])=>tick-t<111&&(key==="up"||key==="down"))
  if(obstacle===1){
    if(action?.[1]==="down")return "红栏要上滑，蓝杆才下滑"
    if(action)return tick-action[0]<10?"起跳稍晚，提前一点上滑":"起跳稍早，落地时碰到了红栏"
    return "红栏前上滑，跳过横栏"
  }
  if(action?.[1]==="up")return "蓝杆要下滑，红栏才上滑"
  return action?"下滑太早，经过蓝杆时已起身":"蓝杆前下滑，低头穿过"
}
