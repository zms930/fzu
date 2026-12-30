import * as T from "three"
import {mergeGeometries} from "three/examples/jsm/utils/BufferGeometryUtils.js"

import {cast} from "./catalog.mjs"
export {normalizeLook} from "./catalog.mjs"
export const avatarNames=cast.map(c=>c.name)

// Local origin at the face centre. Paint is baked separately from dyeable fur.
export function details(parent:T.Object3D,fur:T.Material,race=false){
  const root=new T.Group()
  if(race)root.scale.set(.88,.88,-.91)
  else root.position.y=1.35
  parent.add(root)
  const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.68})
  const batches=new Map<string,T.BufferGeometry[]>()
  function push(id:string,c:number|null,g:T.BufferGeometry){
    const key=id+(c===null?":fur":"")
    if(c!==null){
      const rgb=new T.Color(c)
      const attr=new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count*3),3)
      for(let i=0;i<attr.count;i++)attr.setXYZ(i,rgb.r,rgb.g,rgb.b)
      g.setAttribute("color",attr)
    }
    if(!batches.has(key))batches.set(key,[])
    batches.get(key)!.push(g)
  }
  function oval(id:string,c:number|null,x:number,y:number,z:number,w:number,h:number,d:number,angle=0,taper=0){
    const g=new T.SphereGeometry(1,20,14)
    if(taper){
      const p=g.attributes.position
      for(let i=0;i<p.count;i++){
        const k=1-taper*p.getY(i)
        p.setXYZ(i,p.getX(i)*k,p.getY(i),p.getZ(i)*k)
      }
      g.computeVertexNormals()
    }
    push(id,c,g.scale(w,h,d).rotateZ(angle).translate(x,y,z))
  }
  function line(id:string,c:number|null,r:number,...points:number[][]){
    const path=new T.CatmullRomCurve3(points.map(([x,y,z])=>new T.Vector3(x,y,z)))
    push(id,c,new T.TubeGeometry(path,16,r,8,false))
    for(const [x,y,z] of [points[0],points[points.length-1]])oval(id,c,x,y,z,r,r,r)
  }
  const gold=0xffc358,rose=0xe73860
  function gem(k:string,x:number,y:number,z:number,r:number,c:number){
    for(const a of [0,Math.PI/2])oval(k,c,x,y,z,r*.31,r,.013,a)
    oval(k,0xfffbdc,x,y,z+.013,r*.23,r*.23,.01)
  }
  // Silhouettes, enamel and embroidery share the same local frame on both rigs.
  const loop=(k:string,c:number,r:number,t:number,y:number,z:number,tilt=0)=>{
    push(k,c,new T.TorusGeometry(r,t,7,44).rotateX(Math.PI/2).rotateZ(tilt).translate(0,y,z))
  }
  function daisy(k:string,x:number,y:number,z:number,r:number,c:number){
    for(let i=0;i<5;i++){
      const a=i*Math.PI*.4
      oval(k,c,x+r*.58*Math.sin(a),y+r*.58*Math.cos(a),z,r*.36,r*.51,r*.28,-a)
    }
    oval(k,gold,x,y,z+r*.24,r*.41,r*.41,r*.3)
  }
  loop("cap8",0xffdf79,.34,.018,.776,0,.14)
  loop("cap8",0xfff6cc,.295,.008,.747,0,.14)
  gem("cap8",.182,.798,.313,.082,0xffe49e)
  gem("cap8",-.24,.725,.235,.047,0xffe49e)
  line("cap9",0x328749,.022,[0,.414,.085],[0,.582,.093],[.034,.697,.068])
  oval("cap9",0x85d438,-.096,.639,.09,.147,.073,.053,-.46)
  oval("cap9",0xc0ed4e,.104,.68,.068,.128,.07,.05,.57)
  line("cap9",0xeaff96,.009,[0,.59,.13],[-.062,.615,.152],[-.156,.664,.138])
  loop("cap10",0x398970,.374,.029,.345,0)
  for(let i=-3;i<=3;i++){
    const a=i*.474
    daisy("cap10",.407*Math.sin(a),.344+.043*Math.abs(i),.407*Math.cos(a),i===0?.102:.084,i%2?0xff6997:0xfff2df)
  }
  oval("face6",0x12223d,0,.034,.419,.476,.143,.108)
  oval("face6",0x13799a,0,.036,.45,.457,.115,.092)
  line("face6",0x8cffff,.014,[-.395,.072,.492],[0,.123,.527],[.395,.072,.492])
  for(const d of [-1,1]){
    oval("face6",0x192a48,d*.466,.036,.179,.07,.087,.226)
    oval("face6",0x53faed,d*.504,.038,.272,.028,.058,.108)
    oval("face7",0xff4b76,.337+d*.023,-.069,.409,.031,.052,.013,-d*.59)
    oval("neck5",0x1e407e,d*.147,-.533,.269,.219,.066,.06,d*.58)
    oval("neck5",0xfff5d4,d*.141,-.553,.324,.194,.014,.018,d*.58)
    oval("neck5",0xe94952,d*.045,-.702,.302,.042,.119,.024,d*.32)
    oval("neck6",0x3c337f,d*.252,-.59,-.055,.245,.251,.334,d*.51)
    oval("neck6",0x6451a2,d*.213,-.516,.208,.249,.111,.109,d*.29)
    line("neck6",gold,.012,[0,-.604,.343],[d*.233,-.545,.316],[d*.409,-.462,.241])
    gem("neck6",d*.298,-.527,.334,.042,0xffedaa)
    for(let j=0;j<5;j++){
      const a=j*.294
      oval("neck7",0xfff4db,d*.328*Math.sin(a),-.592+.12*Math.sin(a),.333*Math.cos(a),.047,.045,.043)
    }
  }
  oval("face6",0x92fbff,-.21,.036,.539,.021,.082,.009,-.6)
  oval("face6",0xd0ffff,-.154,.057,.543,.009,.058,.009,-.6)
  oval("neck5",0xfa5654,0,-.638,.343,.065,.055,.037)
  oval("neck6",gold,0,-.604,.355,.089,.089,.028)
  oval("neck6",0x52f2de,0,-.604,.377,.063,.067,.027)
  gem("neck6",0,-.595,.405,.041,0xfffde2)
  daisy("neck7",0,-.61,.395,.102,0xfff8f2)
  // Each ornament is batched independently so changing one slot keeps the others intact.
  for(const sign of [-1,1]){
    const x=sign*.21
    const rim=new T.TorusGeometry(.139,.012,7,36)
    push("face4",0xb97833,rim.translate(x,.012,.504))
    line("face4",gold,.011,[sign*.35,.021,.503],[sign*.448,.028,.315],[sign*.532,.035,.095])
    oval("face4",0xffedc1,x-.061,.129,.516,.037,.008,.008,.47)
    oval("cap6",0xad103c,.341+sign*.105,.361,.312,.129,.124,.067,sign*.47)
    oval("cap6",rose,.341+sign*.111,.386,.34,.121,.112,.065,sign*.47)
    oval("cap6",0xff839b,.341+sign*.096,.388,.393,.069,.024,.012,sign*.42)
    oval("neck3",0xcb2143,sign*.142,-.51,.244,.193,.073,.078,sign*.17)
    line("neck4",0x1f7778,.035,[0,-.57,.32],[sign*.229,-.497,.245],[sign*.308,-.46,0])
  }
  line("face4",gold,.014,[-.07,.025,.506],[0,.051,.514],[.07,.025,.506])
  gem("face5",.323,-.082,.431,.062,0xffbb29)
  gem("face5",.402,-.031,.375,.036,0xfffce5)
  gem("face5",-.325,-.079,.429,.032,0xffd440)
  oval("cap6",0xffc069,.341,.36,.405,.051,.062,.036)
  oval("cap7",0x514180,0,.354,0,.493,.095,.438,-.103)
  oval("cap7",0x9671dc,.044,.438,0,.526,.155,.451,-.12)
  oval("cap7",0x6542a9,.027,.602,0,.059,.041,.056)
  gem("cap7",-.171,.462,.431,.077,gold)
  for(let j=0;j<8;j++){
    const a=j*Math.PI/4,b=a+Math.PI/8,d=a+Math.PI/4
    const pt=(t:number,y:number)=>[.194*Math.sin(t),y,.17*Math.cos(t)+.022]
    line("cap5",gold,.03,pt(a,.484),pt(b,.55),pt(d,.484))
    oval("cap5",gold,.194*Math.sin(b),.564,.17*Math.cos(b)+.022,.032,.039,.032)
  }
  oval("cap5",gold,0,.467,.022,.225,.053,.196)
  gem("cap5",0,.535,.226,.072,0xff427a)
  oval("neck3",rose,0,-.472,0,.371,.088,.316)
  oval("neck3",rose,-.19,-.631,.282,.072,.178,.038,-.26)
  oval("neck3",0xffd1b7,-.216,-.727,.314,.068,.019,.013,-.26)
  oval("neck4",gold,0,-.609,.348,.088,.086,.068)
  oval("neck4",0x754130,0,-.633,.41,.065,.009,.009)
  oval("neck4",0xfff6c0,-.027,-.579,.41,.018,.015,.01)
  const cat="style0",dog="style3",cream=0xffefd4
  for(const s of [-1,1]){
    oval("ear1"+s,null,s*.249,.63,0,.148,.424,.126,-s*.19)
    oval("ear1"+s,0xff94ac,s*.26,.66,.061,.092,.296,.084,-s*.19)
    oval("ear2"+s,null,s*.446,.322,0,.214,.22,.15)
    oval("ear2"+s,0xffbe91,s*.461,.33,.068,.142,.147,.11)
    // Glossy eyes with a warm lower iris and two reflected lights.
    const eye="eye"+s
    oval(eye,0x572f34,s*.217,.069,.439,.071,.046,.041,-s*.12)
    oval(eye,0x301f30,s*.214,.024,.433,.075,.094,.052)
    oval(eye,0xb76044,s*.214,-.012,.47,.048,.037,.015)
    oval(eye,0x271c2b,s*.214,.036,.465,.052,.058,.026)
    oval(eye,0xfffdf4,s*.214-.019,.065,.489,.022,.024,.009)
    oval(eye,0xffc287,s*.214,-.034,.484,.027,.009,.005)
    oval(eye,0xffeac9,s*.214+.024,.001,.486,.011,.01,.006)
    for(let j=0;j<2;j++)oval("blush",0xffd5b9,s*(.305+j*.032),-.07,.413-j*.015,.006,.016,.005,-.32)
    const ear="ear0"+s,foldedEar="ear3"+s
    oval(ear,null,s*.356,.39,0,.186,.322,.144,-s*.29,.64)
    oval(ear,0xffb29d,s*.369,.432,.062,.115,.215,.099,-s*.29,.62)
    for(const t of [-1,1])line(cat,0x754138,.009,[s*.293,-.136+t*.017,.416],[s*.415,-.15+t*.039,.374],[s*.543,-.171+t*.071,.315])
    oval(cat,cream,s*.078,-.143,.48,.106,.073,.057)
    // A separate pair of glossy eyes for Malt. The iris is baked into the
    // surface so that the lid can close without a stack of protruding disks.
    const pupil="puppyEye"+s
    const lens=new T.SphereGeometry(1,28,22),lv=lens.attributes.position
    push(pupil,0,lens)
    const espresso=new T.Color(0x301c29),caramel=new T.Color(0xde8250),coffee=new T.Color()
    for(let j=0;j<lv.count;j++){
      const x=lv.getX(j),y=lv.getY(j),z=lv.getZ(j)
      const light=T.MathUtils.smoothstep(-y,.17,.86)*T.MathUtils.smoothstep(z,.11,.51)
      coffee.copy(espresso).lerp(caramel,light)
      lens.attributes.color.setXYZ(j,coffee.r,coffee.g,coffee.b)
    }
    lens.scale(.116,.115,.055).rotateY(s*.28).translate(s*.218,.001,.441)
    oval(pupil,0x251827,s*.213,.014,.466,.079,.078,.032)
    oval(pupil,0xfffdfa,s*.213-.031,.048,.499,.031,.031,.009)
    oval(pupil,0xfff5d4,s*.213+.037,.013,.498,.013,.013,.006)
    // Short, wide-set ears with a forward fold. Taper the tips and keep
    // the bases tucked behind the cheek even at maximum ear flick.
    for(const lining of [false,true]){
      const fold=new T.SphereGeometry(1,24,18),p=fold.attributes.position
      push(foldedEar,0,fold)
      const tint=new T.Color(),base=new T.Color(lining?0xff8e7a:0xab4822),tip=new T.Color(lining?0xffdcbc:0xe99346)
      for(let j=0;j<p.count;j++){
        const x=p.getX(j),y=p.getY(j),z=p.getZ(j)
        const edge=Math.max(0,y)**2
        const width=1-.36*y
        p.setXYZ(j,x*width*.164+s*(y*.055+.005*edge),y*.197-.015*edge,z*.124*width+.077*edge)
        tint.copy(base).lerp(tip,.52-.27*y+.15*z)
        fold.attributes.color.setXYZ(j,tint.r,tint.g,tint.b)
      }
      if(lining)fold.scale(.65,.63,.62).translate(s*.014,.009,.069)
      fold.computeVertexNormals()
      fold.translate(s*.437,.349,.032)
    }
    // Round brow spots, soft cheeks and a small smile. Keep the blush
    // on the outer arc of the muzzle, clear of the animated lower eyelids.
    oval(dog,0xffe4b9,s*.214,.158,.417,.047,.031,.021,-s*.08)
    const cheek=new T.SphereGeometry(1,20,12)
    push(dog,0xffa18a,cheek.scale(.083,.043,.015).rotateY(s*.56).translate(s*.374,-.096,.379))
    for(let j=0;j<2;j++)oval(dog,0xffdfba,s*(.358+.024*j),-.096,.404-.016*j,.005,.012,.004,-.38)
    oval(dog,0xfff4df,s*.063,-.162,.446,.114,.082,.084,-s*.09)
    line("puppySmile",0x502530,.010,[0,-.151,.533],[s*.036,-.177,.533],[s*.08,-.169,.526],[s*.103,-.15,.519])
    oval("style2",0xffce95,s*.113,-.148,.512,.052,.022,.022,-s*.25)
    if(race)oval("style0",0xffe7c1,s*.198,.166,.414,.055,.021,.013,-s*.22)
    oval("style1",0xffc6b7,s*.216,.163,.422,.057,.018,.011,s*.11)
    if(race)oval("style2",0xffdbaa,s*.208,.159,.422,.064,.024,.016,s*.14)
    oval("blush",0xffafa0,s*.319,-.073,.381,.084,.039,.021)
    oval("blush",0xff9a92,s*.319,-.068,.384,.076,.032,.025)
    oval("bow",0xf86578,s*.069,-.503,.293,.086,.061,.038,s*.35)
  }
  oval("bow",0xffd468,0,-.504,.338,.045,.045,.029)
  // A broad, softly tapered puppy head. Keep the brow and hat seats
  // in the standard positions. Only the cheeks flare below the eyes.
  const skull=new T.SphereGeometry(1,44,30),v=skull.attributes.position
  for(let i=0;i<v.count;i++){
    const x=v.getX(i),y=v.getY(i),z=v.getZ(i)
    const fullness=.036*Math.exp(-((y+.39)**2)/.29)
    v.setXYZ(i,(.565+fullness)*x,.487*y,.47*z)
  }
  skull.computeVertexNormals()
  push(dog,null,skull)
  // Two tiny swept tufts between the ears, low enough to fit under a cap.
  oval(dog,null,-.027,.471,.019,.049,.103,.047,.97,.25)
  oval(dog,null,.043,.46,.019,.041,.092,.038,.43,.29)
  // Open smile and a tiny tongue, hidden as one batch during the loss pose.
  oval("puppySmile",0x602135,0,-.185,.511,.069,.054,.019,0,-.29)
  oval("puppySmile",0xff9296,0,-.219,.524,.047,.024,.01)
  // Broad cream cheeks and a short bridge, leaving the forehead clear.
  // Bend a single patch around the jaw to avoid a hard seam at the chin.
  const bib=new T.SphereGeometry(1,44,22),vertices=bib.attributes.position
  for(let i=0;i<vertices.count;i++){
    const x=vertices.getX(i),y=vertices.getY(i),z=vertices.getZ(i)
    const lift=.052*x*x-.053*Math.exp(-((x*x-.22)**2)/.038)*Math.max(0,y)
    vertices.setXYZ(i,x*.48,-.218+.175*y+lift,.321+.164*z-.051*x*x)
  }
  bib.computeVertexNormals()
  push(dog,0xfff2da,bib)
  oval(dog,0xfff3de,0,-.113,.454,.122,.101,.053,0,.31)
  oval(dog,0x402331,0,-.123,.53,.064,.046,.039,0,-.36)
  oval(dog,0xb57566,-.015,-.103,.564,.022,.01,.007)
  oval(dog,0xffe8d2,-.02,-.101,.569,.011,.005,.004)
  // Small asymmetric gold star stud.
  for(let i=0;i<5;i++){
    const a=i*2*Math.PI/5
    oval("ear0-1",0xffcb40,-.446+.03*Math.sin(a),.511+.03*Math.cos(a),.166,.019,.041,.015,-a)
  }
  if(!race){
    line("tail0",null,.068,[0,-.89,-.22],[.22,-.91,-.46],[.452,-.79,-.488],[.525,-.595,-.464])
    line("tail0",cream,.071,[.525,-.595,-.464],[.51,-.51,-.441],[.445,-.48,-.427])
    line("tail3",null,.098,[0,-.87,-.205],[.106,-.813,-.441],[.259,-.677,-.482],[.202,-.552,-.47])
    line("tail3",cream,.086,[.202,-.552,-.47],[.112,-.543,-.46],[.058,-.602,-.44])
    oval("style2",null,0,-.91,-.326,.136,.12,.139)
  }
  for(const [key,pieces] of batches){
    const mesh=new T.Mesh(mergeGeometries(pieces)!,key.endsWith(":fur")?fur:paint)
    mesh.userData.slot=key.split(":")[0]
    if(mesh.material===fur)mesh.userData.fabric="fur"
    // Match complete rig keys so the smile can never inherit an eye pivot.
    const motion=/^(ear([0-3])|eye|puppyEye)(-?1)$/.exec(mesh.userData.slot)
    if(motion){
      const ear=motion[2]!==undefined,id=Number(motion[2]),side=Number(motion[3])
      const pup=motion[1]==="puppyEye"
      const x=side*(ear?[.31,.2,.38,.423][id]:.214),y=ear?[.235,.29,.236,.248][id]:pup?0:.024
      mesh.geometry.translate(-x,-y,0)
      mesh.position.set(x,y,0)
      mesh.userData.slot=ear?"style"+id:pup?"puppyEyes":"eyes"
      mesh.userData.motion=ear?"ear":"eye"
      mesh.userData.side=side
    }
    if(key.startsWith("puppySmile")){
      mesh.userData.slot="style3"
      mesh.userData.puppySmile=true
    }
    if(key.startsWith("tail")){
      mesh.userData.slot="style"+key[4]
      mesh.geometry.translate(0,.89,.22)
      mesh.position.set(0,-.89,-.22)
      mesh.userData.wags=true
    }
    root.add(mesh)
    pieces.forEach(g=>g.dispose())
  }
  return (id:number,visor:boolean,bow:boolean,cap:number,face:number,neck:number)=>{
    // The racing rider faces -Z. Turn the whole puppy face by 180 degrees
    // so its asymmetric ear, bow, highlights and cheek stickers stay on the
    // same side as in the walking rig. Preserve the other legacy faces.
    if(race)root.scale.x=id===3?-.88:.88
    for(const mesh of root.children)mesh.visible=["cap"+cap,"face"+face,"neck"+neck,"style"+id].includes(mesh.userData.slot)||(bow&&mesh.userData.slot==="bow")||(!visor&&face!==6&&(id===3?mesh.userData.slot==="puppyEyes":["eyes","blush"].includes(mesh.userData.slot)))
  }
}

// Bind once per clone. All displacements are absolute so a paused rig never drifts.
export function expression(root:T.Object3D){
  const parts:T.Object3D[]=[]
  root.traverse(o=>{if(o.userData.motion)parts.push(o)})
  return (t:number,index:number)=>{
    const profile=cast[index]??cast[0],id=profile.rig
    const u=t*profile.tempo
    const period=2.8+id*.31,cycle=(t+.34)%period
    const puppy=id===3
    // One soft double blink every other cycle, just after the ears perk up.
    const double=puppy&&(t+.34)%(2*period)>=period
    const blink=Math.max(0,1-Math.abs(cycle-.14)/.103,double?1-Math.abs(cycle-.41)/.091:0)
    const perk=puppy?Math.exp(-(((cycle-period+.42)/.19)**2)):0
    for(const m of parts){
      if(!m.visible)continue
      if(m.userData.motion==="eye"){
        m.scale.y=1-.91*blink
        continue
      }
      const s=m.userData.side
      const flick=Math.pow(Math.max(0,Math.cos(u*1.4+s*.55)),12)
      m.rotation.z=s*[-.18*flick,.12*Math.sin(u+s*.4),.064*Math.sin(u),.04*Math.sin(u+s*.55)+.062*flick+(.13+.04*s)*perk][id]
      m.rotation.x=[.05*flick,.11*Math.sin(u*.68),.035*Math.sin(u),.064*Math.cos(u)][id]
    }
    return Math.sin(u)
  }
}
