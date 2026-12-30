import {cast,slots,pigment} from "./catalog.mjs"
import {mergeGeometries} from "three/examples/jsm/utils/BufferGeometryUtils.js"
import * as T from "three"

import {details,normalizeLook as outfit} from "./Companions"
export {avatarNames,normalizeLook as outfit} from "./Companions"
export const tops=slots[1].items.map(c=>"#"+c.color!.toString(16).padStart(6,"0"))

// Build the same attachment slots on every skeleton. Copies share static geometry.
export function attachments(fox:T.Group,fur:T.Material){
  details(fox,fur)
  const shape=new T.SphereGeometry(1,16,12)
  const yarn=new Map<number,T.Material>()
  const extras=new T.Group()
  extras.name="wardrobe"
  fox.add(extras)
  function add(slot:string,c:number|T.Material,x:number,y:number,z:number,w:number,h:number,d:number,tilt=0){
    if(typeof c==="number"&&!yarn.has(c))yarn.set(c,new T.MeshStandardMaterial({color:c}))
    const m=new T.Mesh(shape,typeof c==="number"?yarn.get(c):c)
    m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.z=tilt
    m.userData.slot=slot
    extras.add(m);return m
  }
  // Reuse the original face and outfit materials, including in cloned rigs.
  const parts=fox.children.filter((o):o is T.Mesh=>o instanceof T.Mesh)
  const coat=parts.find(o=>o.position.y===.74)?.material
  const muzzle=parts.find(o=>o.position.y===1.21)
  const nose=parts.find(o=>o.position.z===.56)
  if(muzzle)muzzle.userData.fit="muzzle"
  if(nose)nose.userData.fit="nose"
  function seam(slot:string,c:number,points:number[][],radius:number){
    const m:T.Mesh=add(slot,c,0,0,0,1,1,1)
    m.geometry=new T.TubeGeometry(new T.CatmullRomCurve3(points.map(([x,y,z])=>new T.Vector3(x,y,z))),12,radius,5,false)
  }
  for(const limb of fox.children){
    if(limb.position.y!==.94||!(limb instanceof T.Group)||!coat)continue
    const dir=Math.sign(limb.position.x)
    const upper=limb.children.find(o=>o instanceof T.Mesh&&o.material===fur)
    if(upper)upper.scale.set(.091,.19,.097)
    const sleeve=new T.Mesh(shape,coat)
    sleeve.position.set(dir*.027,-.125,0);sleeve.scale.set(.121,.185,.129)
    limb.add(sleeve)
    const cuff=add("all",0xffefcf,.04*dir,-.246,0,.118,.045,.123)
    limb.add(cuff)
  }
  seam("all",0xffefd6,[[0,.405,.205],[0,.58,.278],[0,.75,.29],[0,.895,.274]],.013)
  add("tech",0x182f4b,0,.895,0,.373,.118,.305)
  add("tech",0x42e2d5,0,.739,.307,.028,.084,.022)
  add("cap0",0x0a6a70,0,1.89,0,.049,.024,.05)
  add("cap1",0xffdfbf,0,1.675,.44,.089,.067,.014)
  add("cap1",0x942c43,0,1.68,.455,.036,.035,.009)
  add("cap3",0x3aa485,.342,1.71,.241,.055,.106,.034,.74)
  add("style1",0xfff4e6,0,.448,-.313,.139,.137,.147)
  add("all",0xffe59e,0,.792,-.421,.105,.073,.022)
  add("all",0x134a53,0,.787,-.444,.058,.039,.01)
  add("all",0xffc349,0,.785,.307,.035,.047,.018)
  add("cool",0x16283f,0,1.415,.46,.119,.042,.032)
  for(const side of [-1,1]){
    const X=side
    add("soft",0xffefcf,X*.114,.865,.255,.155,.05,.059,X*.46)
    add("tech",0x59e6e2,X*.138,.89,.287,.122,.018,.02,X*.22)
    add("cool",0x85fcff,X*.287,1.447,.481,.035,.01,.01,.43)
    add("all",0xffefc0,X*.099,.82,-.412,.042,.046,.02)
    add("soft",0xffbc55,X*.152,.59,.25,.074,.014,.015,-X*.28)
    seam("smile",0x522632,[[0,1.19,.546],[X*.045,1.167,.54],[X*.085,1.184,.535]],.009)
    seam("style1",0x773438,[[0,1.22,.529],[X*.046,1.186,.522],[X*.087,1.21,.514]],.009)
    add("style2",0xffd197,X*.214,1.504,.42,.064,.029,.022,X*.11)
    add("style0",0xffeac7,X*.224,1.507,.414,.069,.026,.019,-X*.19)
    add("audio",0x41ecdf,X*.58,1.48,.113,.038,.057,.063)
    add("cap2",0x152e55,X*.496,1.568,.01,.038,.062,.083)

    add("audio",0x15253d,side*.539,1.39,0,.09,.213,.19)
    add("audio",0x4feadb,side*.606,1.4,0,.043,.137,.121)
    add("cool",0x16283f,side*.204,1.405,.419,.206,.133,.068)
    add("cool",0x76f5f4,side*.216,1.41,.492,.083,.014,.009,.43)
  }
  add("cap0",0x0b9c99,0,1.681,0,.488,.213,.43)
  add("cap0",0x095e63,0,1.63,.379,.385,.034,.211)
  add("cap0",0xffdc74,0,1.739,.413,.067,.064,.014)
  add("cap1",0xb43846,0,1.702,0,.512,.243,.436)
  add("cap1",0xffdbac,0,1.965,0,.109,.11,.108)
  add("cap1",0x8e2c40,0,1.615,0,.521,.063,.443)
  add("cap2",0x57dfda,0,1.579,0,.539,.068,.46)
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3
    add("cap3",0xff829e,.416+.086*Math.cos(a),1.642+.086*Math.sin(a),.26,.063,.065,.043)
  }
  add("cap3",0xffcf56,.416,1.642,.31,.058,.059,.028)
  // Batch fixed pieces per outfit slot without baking the articulated limbs.
  const batches=new Map<string,T.Mesh[]>()
  for(const child of extras.children){
    if(!(child instanceof T.Mesh))continue
    const key=child.userData.slot+child.material.uuid
    const group=batches.get(key)??[]
    group.push(child);batches.set(key,group)
  }
  for(const pieces of batches.values()){
    if(pieces.length<2)continue
    const geometry=mergeGeometries(pieces.map(m=>{
      m.updateMatrix()
      return m.geometry.clone().applyMatrix4(m.matrix)
    }))
    const merged=new T.Mesh(geometry,pieces[0].material)
    merged.userData.slot=pieces[0].userData.slot
    extras.remove(...pieces);extras.add(merged)
  }
  fox.traverse(o=>{
    if(o instanceof T.Mesh&&o.material===fur)o.userData.fabric="fur"
  })
}
export function dress(fox:T.Object3D,vehicle?:T.Object3D){
  const meshes:T.Mesh[]=[]
  const fabrics=new Map<string,T.MeshStandardMaterial>()
  function attach(o:T.Object3D){
    if(!(o instanceof T.Mesh))return
    if(o.userData.slot||o.userData.fit)meshes.push(o)
    const key=o.userData.fabric
    if(!key)return
    if(!fabrics.has(key))fabrics.set(key,o.material.clone())
    o.material=fabrics.get(key)!
  }
  fox.traverse(attach);vehicle?.traverse(attach)
  let previous=""
  return {
    apply(raw?:number[]){
      const items=outfit(raw),signature=items.join()
      if(previous===signature)return
      previous=signature
      const [fur,,pants,cap,id,paint,face,neck]=items
      const style=cast[id].rig,{visor,audio}=slots[6].items[face]
      fabrics.get("fur")?.color.setHex(pigment(0,fur))
      fabrics.get("pants")?.color.setHex(pigment(2,pants))
      fabrics.get("paint")?.color.setHex(pigment(5,paint))
      for(const m of meshes){
        const slot=m.userData.slot
        if(m.userData.fit==="head"){m.visible=style!==3;continue}
        if(m.userData.fit==="muzzle"){
          m.visible=style!==3
          const bunny=style===1
          m.scale.set(bunny?.298:style===2?.36:style===0?.264:.345,bunny||style===0?.155:.207,bunny?.21:.235)
          continue
        }
        if(m.userData.fit==="nose"){
          m.visible=style!==3
          m.scale.setScalar(style===1?.046:style===2?.085:style===3?.078:.052)
          m.scale.y*=.72;m.position.z=style===1?.518:.541
          continue
        }
        m.visible=slot==="all"||(["soft","bow"].includes(slot)&&neck===0)||(slot==="tech"&&neck===1)||(slot==="cool"&&!!visor)||(slot==="audio"&&!!audio)||(!visor&&face!==6&&(style===3?slot==="puppyEyes":["eyes","blush"].includes(slot)))||
          (slot==="smile"&&style!==1&&style!==3)||slot==="style"+style||slot==="cap"+cap||slot==="face"+face||slot==="neck"+neck
      }
    },
    dispose(){for(const m of fabrics.values())m.dispose()}
  }
}
