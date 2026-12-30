import * as T from "three"
import {RoundedBoxGeometry} from "three/examples/jsm/geometries/RoundedBoxGeometry.js"
import {mergeGeometries} from "three/examples/jsm/utils/BufferGeometryUtils.js"

export const jets=["湖蓝","樱粉","橘金","夜紫","薄荷"]
const shells=[0x009ce2,0xff5487,0xff8a21,0x7844c9,0x00bf91].map(color=>
  new T.MeshStandardMaterial({color,metalness:.18,roughness:.31}))
const ivory=0xfff7dc,gold=0xffb438,ink=0x16354a
// Merge the rigid parts, keeping only enamel and the moving fins separate.
export function jetpack(){
  const group=new T.Group()
  group.name="FZU-pack"
  group.visible=false
  const satin=new T.MeshStandardMaterial({vertexColors:true,roughness:.39,metalness:.12})
  const glow=new T.MeshBasicMaterial({color:0x96ffff})
  function batch(parent:T.Group){
    const decorated:T.BufferGeometry[]=[],paint:T.BufferGeometry[]=[]
    function add(raw:T.BufferGeometry,color:number|null,x:number,y:number,z:number){
      const g=raw.index?raw.toNonIndexed():raw
      g.deleteAttribute("uv")
      g.translate(x,y,z)
      if(color===null)paint.push(g)
      else{
        const c=new T.Color(color),colors=new Float32Array(g.attributes.position.count*3)
        for(let i=0;i<colors.length;i+=3)c.toArray(colors,i)
        g.setAttribute("color",new T.BufferAttribute(colors,3))
        decorated.push(g)
      }
    }
    function finish(){
      if(decorated.length)parent.add(new T.Mesh(mergeGeometries(decorated),satin))
      if(paint.length){
        const enamel=new T.Mesh(mergeGeometries(paint),shells[0])
        enamel.name="enamel"
        parent.add(enamel)
      }
    }
    return {add,finish}
  }
  const body=batch(group)
  const box=(w:number,h:number,d:number,r:number)=>new RoundedBoxGeometry(w,h,d,2,r)
  const ring=(r:number,w:number)=>new T.TorusGeometry(r,w,7,28)
  const nozzle=(a:number,b:number,h:number)=>new T.CylinderGeometry(a,b,h,16)
  body.add(box(.55,.59,.27,.11),ink,0,.84,-.334)
  body.add(box(.546,.56,.28,.115),ivory,0,.86,-.382)
  body.add(box(.478,.50,.26,.11),null,0,.87,-.423)
  body.add(box(.23,.095,.085,.036),gold,0,1.135,-.39)
  body.add(box(.123,.041,.094,.016),ink,0,1.14,-.39)
  body.add(ring(.128,.023),gold,0,.945,-.553)
  body.add(new T.SphereGeometry(1,24,12).scale(.124,.124,.047),ink,0,.945,-.554)
  const star=new T.Shape()
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5,r=i%2?.051:.103
    const x=r*Math.sin(a),y=r*Math.cos(a)
    if(i)star.lineTo(x,y);else star.moveTo(x,y)
  }
  star.closePath()
  body.add(new T.ExtrudeGeometry(star,{depth:.017,bevelSize:.005,bevelThickness:.006,bevelSegments:2}),gold,0,.945,-.612)
  const canvas=document.createElement("canvas")
  canvas.width=256;canvas.height=96
  const ctx=canvas.getContext("2d")!
  ctx.fillStyle="#fff";ctx.font="italic 900 88px Arial";ctx.textAlign="center";ctx.fillText("FZU",124,82)
  const map=new T.CanvasTexture(canvas)
  map.anisotropy=4
  const logo=new T.Mesh(new T.PlaneGeometry(.29,.109),new T.MeshBasicMaterial({map,transparent:true}))
  logo.position.set(0,.716,-.56);logo.rotation.y=Math.PI;group.add(logo)
  for(const side of [-1,1]){
    const x=side*.313
    body.add(new T.CapsuleGeometry(.104,.24,4,16),ivory,x,.862,-.387)
    body.add(nozzle(.111,.108,.185),null,x,.855,-.387)
    body.add(nozzle(.111,.112,.034),gold,x,.954,-.387)
    body.add(nozzle(.097,.126,.117),ink,x,.648,-.387)
    body.add(nozzle(.123,.13,.04),gold,x,.602,-.387)
    const lip=new T.Mesh(nozzle(.102,.081,.048),glow)
    lip.position.set(x,.57,-.387);group.add(lip)
    const wing=new T.Group()
    wing.name="aero-fin";wing.position.set(side*.372,.893,-.397)
    group.add(wing)
    const fin=batch(wing)
    // Swept, overlapping feathers with a contrasting leading edge.
    for(let i=0;i<3;i++){
      const w=.59-i*.117,h=.355-i*.152
      const shape=new T.Shape()
      shape.moveTo(0,-.065)
      shape.bezierCurveTo(side*.16,-.078,side*(w-.08),h-.235,side*w,h)
      shape.quadraticCurveTo(side*(w+.017),h+.042,side*(w-.039),h+.023)
      shape.bezierCurveTo(side*(w-.26),h-.045,side*.1,.15-i*.04,0,.11)
      shape.closePath()
      const blade=new T.ExtrudeGeometry(shape,{depth:.046,bevelSize:.012,bevelThickness:.013,bevelSegments:2,curveSegments:8})
      fin.add(blade,i===1?null:ivory,0,-i*.086,-.068+i*.059)
    }
    fin.add(new T.SphereGeometry(.073,14,8),gold,0,0,-.067)
    fin.finish()
    for(const core of [false,true]){
      const geo=new T.LatheGeometry([new T.Vector2(.002,0),new T.Vector2(.057,.28),new T.Vector2(.081,.43),new T.Vector2(.062,.53)],14)
      geo.translate(0,-.53,0)
      const fire=new T.Mesh(geo,new T.MeshBasicMaterial({color:core?0xfafff4:0x25dcff,side:T.DoubleSide,transparent:true,opacity:core?.94:.54,depthWrite:false}))
      fire.name="plume";fire.userData.core=core
      fire.position.set(x,.563,-.387);group.add(fire)
    }
  }
  body.finish()
  return group
}
export function deployPack(pack:T.Object3D,open:number,thrust:boolean,time:number){
  for(const part of pack.children){
    if(part.name==="aero-fin"){
      const sign=Math.sign(part.position.x)
      part.scale.setScalar(.47+.53*open)
      part.rotation.z=sign*(-.98*(1-open)+.045*Math.sin(time*4)*open)
    }else if(part.name==="plume"){
      part.visible=thrust
      const k=part.userData.core?.64:1
      part.scale.set(k,k*(1+.09*Math.sin(time*32+part.position.x*5)),k)
      part.rotation.x=.28
    }
  }
}
export function showJet(actor:T.Object3D,index:number,lit:boolean,preview=false){
  const pack=actor.getObjectByName("FZU-pack")
  if(!pack)return
  pack.visible=lit||preview
  if(!pack.visible)return
  const color=shells[index]?index:0
  if(pack.userData.shade!==color){
    pack.traverse(o=>{if(o.name==="enamel"&&o instanceof T.Mesh)o.material=shells[color]})
    pack.userData.shade=color
  }
  deployPack(pack,lit?1:0,lit&&!preview,performance.now()/1000)
}
