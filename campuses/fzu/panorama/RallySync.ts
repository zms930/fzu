import {sprint,hz} from './sprint.mjs'
import type {Room,Player} from './FriendRoom'
type Engine=ReturnType<typeof sprint>
type Entry={profile:Player,sim:Engine,events:[number,string][],index:number}

// Advance only through ticks confirmed by the server. Input is applied BEFORE
// the following tick, just as in the v4 replay verifier.
export class RallySync {
  riders=new Map<string,Entry>()
  revision=0
  latest=0
  at=0
  until=0
  constructor(public local:Engine){}
  receive(room:Room,now:number){
    if(room.revision<=this.revision)return
    this.revision=room.revision
    this.at=now
    this.until=room.startAt-room.now
    this.latest=Math.max(0,Math.floor(-this.until*hz/1000))
    for(const name of this.riders.keys())
      if(!room.players.some(p=>p.name===name))this.riders.delete(name)
    for(const p of room.players){
      let r=this.riders.get(p.name)
      if(!r){
        r={profile:p,sim:p.self?this.local:sprint("",room.course),events:[],index:0}
        this.riders.set(p.name,r)
      }
      r.profile=p
      if(p.offset>r.events.length)throw Error('缺少比赛动作')
      r.events.push(...p.inputs.slice(r.events.length-p.offset))
    }
  }
  step(now:number){
    const target=Math.max(0,this.latest-Math.max(0,Math.ceil((115-(now-this.at))*hz/1000)))
    for(const r of this.riders.values()){
      const s=r.sim.state()
      const end=Math.min(target,r.profile.tick)
      for(let t=s.t;t<=end;t++){
        while(r.index<r.events.length && r.events[r.index][0]===t)r.sim.input(r.events[r.index++][1])
        if(t<end)r.sim.step()
      }
    }
  }
}
