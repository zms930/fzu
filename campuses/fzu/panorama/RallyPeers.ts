import {deployPack} from "./Jetpack"
import * as T from 'three'
import {hz} from './sprint.mjs'
import type {RallySync} from './RallySync'

type Parts={bike:T.Group,rider:T.Group,shadow:T.Mesh,jets:T.Group,tails:T.Group[],sparks:T.Mesh[],gold:T.Group}
type Align=(o:T.Object3D,d:number,x:number)=>void

export function rallyPeers(parent:T.Group,canvas:HTMLElement,source:Parts,wear:(items:number[],shade:number)=>void){
  function create(name:string,items:number[],shade:number){
    wear(items,shade)
    const root=new T.Group(),pose=new T.Group()
    const copies=new Map<T.Object3D,T.Object3D>(),materials=new Map<T.Material,T.Material>()
    function clone(o:T.Object3D):T.Object3D{
      const c=o.clone(false)
      copies.set(o,c)
      if(c instanceof T.Mesh){
        const original=c.material
        if(!materials.has(original))materials.set(original,original.clone())
        c.material=materials.get(original)
      }
      for(const child of o.children)c.add(clone(child))
      return c
    }
    const bike=clone(source.bike),rider=clone(source.rider),shadow=clone(source.shadow)
    const jets=copies.get(source.jets)!,tails=source.tails.map(t=>copies.get(t)!),sparks=source.sparks.map(t=>copies.get(t)!)
    const gold=copies.get(source.gold)!
    pose.add(bike,rider,shadow)
    root.add(pose)
    parent.add(root)
    const label=document.createElement('span')
    label.className='rallyPeer'
    label.textContent=name
    canvas.parentElement!.appendChild(label)
    const dispose=()=>{
      root.removeFromParent()
      label.remove()
      for(const m of materials.values())m.dispose()
    }
    return {pack:rider.getObjectByName("FZU-pack"),root,pose,bike,rider,shadow,jets,tails,sparks,gold,label,dispose,dx:0,dz:0,at:0}
  }
  const peers=new Map<string,ReturnType<typeof create>>()
  const anchor=new T.Vector3()
  function draw(sync:RallySync,meters:number,x:number,align:Align,cam:T.Camera){
    for(const [name,p] of peers)if(!sync.riders.has(name)){p.dispose();peers.delete(name)}
    const me=[...sync.riders.values()].find(r=>r.profile.self)!
    let rank=0
    for(const [name,r] of sync.riders){
      if(r.profile.self)continue
      const s=r.sim.state(),gap=s.meters-meters
      let p=peers.get(name)
      if(!p){
        p=create(name,r.profile.items,r.profile.jetColor)
        peers.set(name,p)
        wear(me.profile.items,me.profile.jetColor)
      }
      const {root,pose,bike,rider,shadow,jets,tails,sparks,gold,label}=p
      label.hidden=true
      root.visible=gap>=-3.5&&gap<120
      if(!root.visible){p.at=0;continue}
      const near=Math.abs(gap)<3.1&&Math.abs(s.x-x)<1.25
      // Separate exact ties visually, never change the simulation or hit tests.
      const slot=near?rank++:0
      const direction=x>1?-1:x< -1?1:slot%2===0?1:-1
      const now=performance.now()
      const mix=p.at?1-Math.exp(-(now-p.at)/85):1
      p.at=now
      p.dx+=((near?direction*1.53:0)-p.dx)*mix
      p.dz+=((near?-.65-1.8*(Math.abs(x)>1?slot:Math.floor(slot/2)):0)-p.dz)*mix
      align(root,s.meters,s.x+p.dx)
      root.translateZ(p.dz)
      const f=s.flight,level=T.MathUtils.smoothstep(Math.min(8*hz-f,f),0,1.85*hz)
      const jump=Math.sin(s.jump/.88*Math.PI)*1.67
      const sec=s.t/hz
      if(p.pack)deployPack(p.pack,T.MathUtils.smoothstep(Math.min(8*hz-f,f),0,.32*hz),false,sec)
      pose.position.y=level*48
      pose.rotation.x=f?.12*Math.sin((8-f/hz)*Math.PI/4)*(1-level*.7):0
      pose.scale.setScalar(1+.82*T.MathUtils.smoothstep(Math.min(s.giant,6*hz-s.giant),0,22))
      bike.position.set(0,jump,0)
      bike.rotation.set(0,0,(s.x-s.lane*2.8)*.09)
      rider.position.set(0,.91+jump,.23)
      rider.rotation.set(s.slide?-1.18:0,0,bike.rotation.z)
      shadow.visible=!f
      shadow.position.set(0,.025,0)
      gold.visible=s.longest>=3
      jets.visible=f>0
      if(f){
        tails.forEach((flame,i)=>{
          const pulse=Math.sin(sec*39+i*2.5)
          flame.scale.set(1+.07*pulse,1+.07*pulse,(.72+level*.27+.14*pulse)*T.MathUtils.smoothstep(f,0,27))
          flame.rotation.x=.27+.13*(1-level)
        })
        sparks.forEach((o,i)=>{
          const a=(sec*2.45+i*.381)%1
          o.position.set(Math.cos(i*4.4)*.11,Math.sin(i*4.4)*.11,.27+1.53*a)
          o.scale.setScalar((1-a)*.058);o.scale.z*=3.9
        })
      }
      const action=f?'飞翼':s.landing?'着陆保护':s.jump?'跳跃':s.slide?'下滑':'骑行'
      label.dataset.action=action
      anchor.set(0,(s.slide?1.85:2.94)+jump,0)
      pose.localToWorld(anchor).project(cam)
      if(anchor.z<1&&anchor.z> -1&&Math.abs(anchor.x)<1&&Math.abs(anchor.y)<.94){
        label.hidden=false
        label.style.left=(50+anchor.x*50)+'%'
        label.style.top=(50-anchor.y*50)+'%'
      }
    }
  }
  return {draw,dispose(){for(const p of peers.values())p.dispose();peers.clear()}}
}
