import type {Object3D} from 'three'

// Same local axes and lane extents as outdoor.ts. Exclude decks and lakes.
export function poolTest(fields:any[]) {
  const pools = fields.filter(([,type])=>type==='swimming_pool').map(([poly])=>{
    const [a,b,c,d]=poly[0][0]
    const [long,short]=[b,d].map(v=>[v[0]-a[0],v[1]-a[1]])
      .sort((u,v)=>Math.hypot(...v)-Math.hypot(...u))
    const len=Math.hypot(...long)
    return {x:(a[0]+c[0])/2,z:(a[1]+c[1])/2,s:long[0]/len,c:long[1]/len,
      width:len>35?25:Math.hypot(...short),length:len>35?50:len}
  })
  return (x:number,z:number,margin=0)=>pools.some(p=>{
    const dx=x-p.x,dz=z-p.z
    return Math.abs(dx*p.c-dz*p.s)<p.width/2+margin &&
      Math.abs(dx*p.s+dz*p.c)<p.length/2+margin
  })
}

export function stroke(actor:Object3D,legs:Object3D[],arms:Object3D[],t:number,moving:boolean) {
  const cycle=t*(moving?.0068:.0032)
  actor.rotation.order='YXZ'
  actor.rotation.x=moving?.84:.34
  actor.position.y=(moving?-.54:-.69)+.038*Math.sin(cycle*2)
  for(let i=0;i<2;i++){
    const side=i?1:-1
    legs[i].rotation.x=side*.34*Math.sin(2*cycle)+.25
    arms[i].rotation.x=-1.45-.98*Math.cos(cycle)
    arms[i].rotation.z=side*(.48+.45*Math.sin(cycle))
  }
}

import {Group,Mesh,MeshBasicMaterial,RingGeometry} from 'three'
export function poolRipples() {
  const group=new Group()
  group.name='pool-ripples'
  const arc=new RingGeometry(.955,1,48,1,.14,Math.PI-.28)
  const foam=new MeshBasicMaterial({color:0xe2ffff,transparent:true,opacity:.73,depthWrite:false})
  for(let i=0;i<6;i++){
    const wave=new Mesh(arc,foam)
    wave.rotation.x=-Math.PI/2
    group.add(wave)
  }
  group.visible=false
  return group
}
export function wake(group:Object3D,yaw:number,t:number,moving:boolean){
  if(!group.visible)group.userData.entered=t
  group.visible=true
  group.rotation.y=yaw
  group.position.y=.018
  group.children.forEach((wave,i)=>{
    const age=Math.min(1,(t-group.userData.entered)/850)
    const u=(t*.00072+Math.floor(i/2)/3)%1
    const radius=.44+.55*u+(1-age)*age*2.6
    wave.scale.set(radius,radius*.88,1)
    wave.rotation.z=(i%2)*Math.PI+u*.4
    wave.position.z=(moving?.28:.14)-u*(moving?1.13:.32)
  })
}
