import fallbackMark from "./mark.svg?inline"
import {badge} from "./media"
const seal=badge||fallbackMark
import * as T from 'three'
import type {Building} from './scene'

// These are explorable, fictional common rooms. A surveyed room can replace
// one building by ID without changing the portal, locomotion or world position.
export function roomType(b:Building) {
  if (b.feature || !b.p?.length || /田径场看台/.test(b.n)) return ''
  if (/图书馆/.test(b.n)) return '阅览室'
  if (/模拟法庭/.test(b.n)) return '模拟法庭'
  if (/教学楼/.test(b.n)) return '教室'
  if (/网球馆/.test(b.n)) return '网球场'
  if (/风雨操场/.test(b.n)) return '篮球馆'
  if (/快递/.test(b.n)) return '取件大厅'
  if (/门诊/.test(b.n)) return '候诊大厅'
  if (/行政/.test(b.n)) return '办事大厅'
  if (/音乐/.test(b.n)) return '排练室'
  if (/建筑与城乡规划|结构馆|土木工程/.test(b.n)) return '模型展厅'
  if (/计算机|微电子|电气/.test(b.n)) return '研习空间'
  if (/餐厅/.test(b.n)) return '校园餐厅'
  if (/公寓|宿舍/.test(b.n)) return '共享客厅'
  if (/文体综合馆/.test(b.n)) return '运动馆'
  if (/科研|实验|电镜|科技园|实践中心/.test(b.n)) return '研习空间'
  return '会客厅'
}

export function interior(b:Building,evening=false,campus:Building[]=[]) {
  const scene=new T.Scene(), type=roomType(b), gym=type==='篮球馆', tennis=type==='网球场', hall=gym||tennis||type==='运动馆'
  const palette=['#427466','#315879','#995843','#267177','#52668e']
  const seed=Array.from(b.id).reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,0)
  const accent=type==='候诊大厅'?'#28817d':type==='模拟法庭'?'#7f3030':palette[seed%palette.length]
  const wood='#c88c56',pale='#efd0a1',brass='#dfa852',dark='#304449',ivory='#faf0dd',mint='#679986'
  const X=gym?27:hall?11:8,Z=hall?19:10,H=hall?12:5.1
  scene.background=new T.Color('#f6e8cb')
  scene.add(new T.HemisphereLight(evening?0xffe3ca:0xfff7ec,evening?0xaeabce:0xdcd6ca,evening?1.2:1.46))
  const sun=new T.DirectionalLight(evening?0xffbc80:0xffebc9,evening?.92:1.52)
  sun.position.set(9,9,3);scene.add(sun)
  const shadows=new T.InstancedMesh(new T.PlaneGeometry(),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:"varying vec2 at;void main(){at=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}",
    fragmentShader:"varying vec2 at;void main(){vec2 d=abs(at-.5)*2.;gl_FragColor=vec4(.16,.07,.025,.34*(1.-smoothstep(.4,1.,length(d))));}"
  }),96)
  scene.add(shadows);shadows.count=0
  const solids:number[][]=[]
  const block=(x:number,z:number,w:number,d:number)=>{
    solids.push([x,z,w/2+.42,d/2+.42])
    shadows.setMatrixAt(shadows.count++,new T.Matrix4().makeRotationX(-Math.PI/2).scale(new T.Vector3(w+1.32,d+1.16,1)).setPosition(x-.12,.045,z-.1))
  }
  const cube=new T.BoxGeometry(),round=new T.SphereGeometry(.5,12,9),tub=new T.CylinderGeometry(.5,.44,1,16)
  const pieces=new Map<T.BufferGeometry,Array<[T.Matrix4,T.Color]>>([[cube,[]],[round,[]],[tub,[]]])
  const shape=(color:string,x:number,y:number,z:number,w:number,h:number,d:number,geo:T.BufferGeometry=cube,yaw=0)=>{
    const mat=new T.Matrix4().makeRotationY(yaw).scale(new T.Vector3(w,h,d)).setPosition(x,y,z)
    pieces.get(geo)!.push([mat,new T.Color(color)])
  }
  const label=(words:string,y:number,z:number,w:number,back=accent,sub='F Z U    /    Q I S H A N',x=0)=>{
    const c=document.createElement('canvas');c.width=1024;c.height=256
    const ctx=c.getContext('2d')!
    ctx.fillStyle=back;ctx.fillRect(0,0,1024,256);ctx.fillStyle='#ffe3a8'
    ctx.textAlign='center';ctx.font='bold 40px sans-serif';ctx.fillText(sub,512,78)
    ctx.fillStyle='white';ctx.font='bold 80px sans-serif';ctx.fillText(words,512,185,934)
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
    const sign=new T.Mesh(new T.PlaneGeometry(w,w/4),new T.MeshBasicMaterial({map}))
    sign.position.set(x,y,z);if(z>0)sign.rotation.y=Math.PI
    scene.add(sign)
  }
  const beam=(color:string,x:number,y:number,z:number,u:number,h:number,v:number,r=.09)=>{
    const start=new T.Vector3(x,y,z),end=new T.Vector3(u,h,v)
    const axis=end.clone().sub(start)
    const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis.clone().normalize())
    pieces.get(cube)!.push([new T.Matrix4().compose(start.lerp(end,.5),q,new T.Vector3(r,axis.length(),r)),new T.Color(color)])
  }
  const lighting=evening?'#ffd48a':'#fff9dc'
  const panel=(words:string,x:number,z:number,width:number,h:number,color:string)=>{
    shape(dark,x,h,z,width+.085,width/4+.085,.08)
    label(words,h,z+.05,width,color,'Q I S H A N   ·   F Z U',x)
  }
  const glow=new T.PointLight(0xffd696,evening?41:14,22,1.45)
  glow.position.set(-1.7,H-.6,-2);scene.add(glow)
  const humanLight=new T.PointLight(0xffeab7,evening?21:9,16,1.4)
  humanLight.position.set(3.6,H-.7,4.3);scene.add(humanLight)
  // Daylit side galleries, high transoms, an oak wainscot and a coffered ceiling.
  shape('#e0c8a4',0,-.12,0,2*X,.22,2*Z)
  if(!hall)for(let i=-X;i<X;i++)for(let j=-Z;j<Z;j+=2)
    shape(hall?['#dbab6d','#e6b87a','#eabb79'][(i+j+60)%3]:['#e5d7bf','#ebdecc','#eee2ce'][(i+j+60)%3],i+.5,-.05,j+1,.986,.1,1.986)
  if(hall&&!tennis){
    // Lacquered maple with staggered boards, grain and clerestory highlights.
    const mat=new T.MeshStandardMaterial({color:'#ddaa69',roughness:.44})
    mat.onBeforeCompile=shader=>{
      shader.uniforms.sunset={value:evening?1:0}
      shader.uniforms.courtSpan={value:new T.Vector2(X*2,Z*2)}
      shader.vertexShader="varying vec2 courtUv;\n"+shader.vertexShader.replace("#include <uv_vertex>", "#include <uv_vertex>\n courtUv=uv;")
      shader.fragmentShader="varying vec2 courtUv; uniform vec2 courtSpan; uniform float sunset;\n"+shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
        vec2 at=(courtUv-.5)*courtSpan;
        float row=floor(at.y*5.);
        float stagger=fract(row*.61803)*1.7;
        vec2 planks=vec2((at.x+stagger)/2.3,at.y*5.);
        float board=fract(dot(floor(planks),vec2(.3816,.7684)));
        vec2 joint=min(fract(planks),1.-fract(planks));
        vec2 edge=1.-smoothstep(vec2(.0),.006+fwidth(planks),joint);
        float grain=sin(at.y*95.+sin(3.*at.x+row)*.62)*.012;
        diffuseColor.rgb*=.92+board*.17+grain-.16*max(edge.x,edge.y);
        vec2 source=vec2(at.x+at.y*.28,at.y);
        float band=abs(fract(source.x/6.)-.5)*2.;
        float litArea=(1.-smoothstep(.68,.93,band))*smoothstep(6.,15.,abs(at.y));
        diffuseColor.rgb+=mix(vec3(.31,.245,.145),vec3(.17,.09,.031),sunset)*litArea;
      `)
    }
    const floor=new T.Mesh(new T.PlaneGeometry(2*X,2*Z),mat)
    floor.rotation.x=-Math.PI/2;scene.add(floor)
  }
  shape(ivory,0,H,0,X*2,.2,Z*2)
  for(const s of [-1,1]){
    shape(ivory,0,H/2,s*Z,X*2,H,.25)
    shape(wood,0,.55,s*(Z-.14),X*2,1.1,.1)
    shape(pale,0,1.14,s*(Z-.19),X*2,.08,.11)
    shape(ivory,s*X,H/2,0,.3,H,Z*2)
    shape(wood,s*(X-.15),.46,0,.2,.92,Z*2)
    for(let j=-Z+2;j<Z-1;j+=4){
      for(const k of [-1.78,0,1.78])shape(dark,s*(X-.34),(H*.888+.94)*.5,j+k,.09,H*.888-.94,.065)
      for(const y of [.94,H*.68,H*.888])shape(dark,s*(X-.34),y,j,.095,.085,3.65)
      shape(pale,s*(X-.31),.88,j,.52,.14,3.74)
      shape('#dbc4a0',s*(X-.33),H/2,j-2,.49,H,.32)
      if(hall)continue
      if(s>0)shape('#ab805b',0,H-.22,j,2*X,.29,.14)
      shape(dark,s*3,H-.43,j+1.6,3.1,.11,.33)
      shape(lighting,s*3,H-.5,j+1.6,3,.05,.3)
    }
    shape('#436770',s*.9,1.43,Z-.22,1.73,2.86,.14)
    shape('#99bfbd',s*.9,1.72,Z-.31,1.57,2.03,.05)
    shape(brass,s*.19,1.33,Z-.39,.055,.53,.11)
    if(!hall)shape(accent,s*(X-1.18),H*.46,-Z+.25,1.1,H*.92,.22)
  }
  label('返回校园',3.24,Z-.29,2.62,'#255946','E X I T')
  if(!gym)label(b.n.includes('晋江楼')?'晋江楼':b.n.split('（')[0],hall?6.9:3.42,-Z+.28,6.2,accent,'F Z U     /     '+type)
  const rug=(x:number,z:number,w:number,d:number,c=accent)=>{
    shape(c,x,.012,z,w,.023,d)
    for(const s of [-1,1])shape(pale,x+s*(w/2-.11),.026,z,.024,.006,d)
  }
  const plant=(x:number,z:number)=>{
    block(x,z,.7,.7);shape('#bdb4a5',x,.04,z,.82,.07,.82)
    shape(ivory,x,.36,z,.69,.64,.69,tub);shape('#684631',x,.7,z,.6,.04,.6,tub)
    shape('#816039',x,1.13,z,.1,1,.1)
    for(let i=0;i<10;i++)shape([mint,'#398063','#88ad65'][i%3],x+Math.cos(i*2)*.3,1.36+.43*Math.sin(i),z+Math.sin(i*2)*.31,.51,.72,.5,round)
  }
  const table=(x:number,z:number,w:number,desktop=false)=>{
    block(x,z,w,1.84)

    shape(pale,x,.83,z,w,.11,.91)
    for(const s of [-1,1]){
      shape(dark,x+s*(w/2-.2),.41,z,.09,.82,.74)
      shape(accent,x+s*.61,.48,z+.78,.57,.14,.55)
      shape(accent,x+s*.61,.79,z+1.04,.55,.51,.07)
      for(const a of [-1,1])shape(dark,x+s*.61+a*.22,.22,z+.78,.054,.44,.42)
      if(type==='校园餐厅'){
        const xx=x+s*.64
        shape('#d1e1d1',xx,.91,z,.71,.043,.4)
        shape(ivory,xx,.947,z,.335,.085,.335,tub)
        shape(s===1?'#eda546':'#8bae52',xx,1.013,z,.29,.085,.29,round)
        shape('#f6e8d6',xx+.255,1.03,z-.05,.14,.24,.14,tub)
        shape('#845622',xx+.255,1.149,z-.05,.112,.011,.112,tub)
      }else if(desktop){
        shape(dark,x+s*.62,1.09,z,.09,.36,.09)
        shape(dark,x+s*.62,1.4,z,.9,.55,.09)
        shape('#325565',x+s*.62,1.4,z+.048,.84,.48,.012)
        for(let i=0;i<5;i++)shape(i%2?mint:pale,x+s*.62-.098,1.56-i*.062,z+.06,.34+Math.sin(i+s)*.13,.019,.014)
        shape('#475660',x+s*.62,.908,z+.29,.66,.04,.21)
      }else{
        if(type==='阅览室'){
          shape('#665342',x+s*.82,.914,z-.22,.33,.044,.25)
          shape(brass,x+s*.82,1.145,z-.22,.04,.48,.04,tub)
          shape('#1d6358',x+s*.82,1.415,z-.22,.65,.28,.31,round)
          shape(lighting,x+s*.82,1.352,z-.22,.53,.03,.26)
        }
        shape(s<0?mint:accent,x+s*.73,.92,z,.41,.072,.32)
        shape(ivory,x+s*.73,.962,z,.37,.025,.3)
      }
    }
  }
  const shelf=(x:number,z:number)=>{
    block(x,z,3,.52)
    shape('#79573f',x,1.33,z,3,2.66,.39)
    for(let i=0;i<6;i++){
      shape(pale,x,i*.51+.08,z+.07,3.04,.075,.56)
      if(i<5)for(let j=0;j<18;j++){
        const h=.29+Math.cos(i*10+j)*.074
        shape([accent,ivory,mint,brass,'#b85839'][((j+2)*(i+1)+i)%5],x-1.36+.16*j,i*.51+.12+h/2,z+.22,.14,h,.22)
      }
    }
  }
  const bench=(x:number,z:number,c=accent)=>{
    block(x,z,2.9,.66)
    for(const u of [-1,1])shape(dark,x+u*1.18,.26,z,.082,.51,.5)
    shape('#67787b',x,.39,z,2.89,.1,.29)
    for(let i=-1;i<=1;i++){
      shape(c,x+i*.96,.5,z,.9,.14,.59)
      shape(c,x+i*.96,.834,z-.255,.9,.67,.107)
    }
  }
  const counter=(x:number,z:number,w:number,c=accent)=>{
    block(x,z,w,1.1)
    shape('#827762',x,.096,z,w-.12,.17,.91)
    shape(c,x,.635,z,w,1.01,.99)
    shape(brass,x,.958,z+.507,w,.024,.022)
    shape(ivory,x,1.17,z,w+.13,.104,1.1)
    for(let i=0;i<w*4;i++)shape(pale,x-w*.5+.1+i*.25,.53,z+.507,.023,.708,.016)
  }
  const pendant=(x:number,z:number,h=2.54)=>{
    shape(dark,x,(H+h)*.5,z,.028,H-h,.028,tub)
    shape(brass,x,h+.2,z,.19,.28,.19,tub)
    shape(lighting,x,h,z,.455,.44,.455,round)
  }
  if(!hall)for(const s of [-1,1]){plant(s*5.7,7.6);plant(s*5.7,-Z+1.64)}
  // The user panorama shows parallel wood courts under a vaulted lattice,
  // red keys, upper gallery, translucent backboards and the centre seal.
  if(hall){
    const steel='#808789',red='#c63542',white='#fff8dc'
    for(let i=-X+1;i<X;i+=4){
      const roofY=(z:number)=>H-.35-2.1*(z/Z)**2
      for(let j=-Z;j<Z;j+=2){
        const end=Math.min(j+2,Z),h=roofY(j),next=roofY(end)
        for(const d of [0,.56])beam(steel,i,h-d,j,i,next-d,end)
        beam('#9da09c',i,h-.56,j,i,next,end,.063)
        if((j+Z)%4===0){
          beam(steel,i,h-.56,j,Math.min(i+4,X),h-.56,j)
          shape(steel,i,h-.87,j,.05,.61,.05)
          shape(lighting,i,h-1.28,j,.68,.23,.68,round)
        }
      }
    }
    if(gym){
      for(const s of [-1,1]){
        const rear=s*(Z-1.16)
        shape('#d7c3a2',0,3.81,rear,2*X,.45,2.23)
        shape('#c2af98',0,4.32,s*(Z-2.23),2*X,.88,.13)
        shape(dark,0,4.96,s*(Z-2.23),2*X,.07,.09)
        for(let k=-X;k<X;k+=1.5)shape(steel,k,4.81,s*(Z-2.23),.04,.34,.045)
        for(let k=-24;k<=24;k+=6){
          shape('#435459',k,5.93,s*(Z-.22),5.69,2.3,.19)
          shape('#ece4ce',k+2.93,4.55,rear,.44,9.1,1.26)
          block(k+2.93,rear,.44,1.26)
          for(let l=-2;l<=2;l++){
            shape(evening?'#748899':'#b3e7f2',k+l*1.08,8.12,s*(Z-.23),1,1.53,.18)
            shape(dark,k+l*1.08,8.12,s*(Z-.36),1.05,.058,.075)
          }
        }
        for(const k of [-20,20]){
          for(let j=0;j<4;j++)shape('#b6b5a2',k,4.36+j*.29,s*(Z-2.82+j*.48),8,.52,.53)
          for(let m=0;m<12;m++)for(let j=0;j<3;j++)shape('#147483',k-3.53+.64*m,4.9+j*.29,s*(Z-2.63+j*.48),.49,.61,.21)
        }
      }
      label('福州大学',5.9,-Z+.37,5.1,'#184751','F U Z H O U    U N I V E R S I T Y')
    }
    if(tennis){
      shape('#4b9b89',0,.007,0,2*X-1,.016,2*Z-1)
      shape('#3676ad',0,.021,0,10.97,.012,23.77)
      for(const s of [-1,1]){
        for(const d of [4.115,5.485])shape(white,s*d,.038,0,.057,.013,23.77)
        shape(white,0,.038,s*11.885,10.97,.013,.069)
        shape(white,0,.038,s*6.4,8.23,.013,.06)
        shape('#113c47',s*6.3,.55,0,.11,1.1,.11)
        beam(white,0,.92,0,s*6.3,1.08,0,.055)
      }
      shape(white,0,.038,0,.055,.013,12.8)
      for(let j=-62;j<=62;j++){
        const h=.92+.16*Math.abs(j/62)
        shape('#123d47',j*.1,h/2,0,.014,h,.014)
      }
      for(let j=1;j<10;j++)shape('#123d47',0,j*.092,0,12.55,.012,.012)
      block(0,0,12.7,.11)
      for(const s of [-1,1])for(let j=0;j<5;j++){
        shape('#bee650',s*6.88+.18*Math.cos(j*6),.092,-5.5+j*.29,.108,.108,.108,round)
      }
    }else{
      for(const x of gym?[-17,0,17]:[0]){
        for(const s of [-1,1]){
          shape(white,x+s*7.5,.018,0,.06,.018,28)
          shape(white,x,.018,s*14,15,.018,.075)
          shape(gym?red:accent,x,.016,s*11.1,4.9,.022,5.8)
          for(const i of [-1,1]){
            shape(white,x+i*6.75,.031,s*13.225,.061,.015,1.55)
            shape(white,x+i*2.45,.033,s*11.1,.06,.016,5.85)
            for(let j=0;j<5;j++)shape(white,x+i*2.56,.03,s*(8.8+j*.96),.22,.016,.06)
          }
          for(let j=0;j<78;j++){
            const a=(j+.5)*Math.PI/78
            shape(white,x+Math.cos(a)*6.75,.031,s*(12.45-Math.sin(a)*6.75),.283,.015,.061,cube,s*(a-Math.PI*.5))
          }
          for(let j=0;j<48;j++){
            const a=j*Math.PI/24
            shape(white,x+Math.sin(a)*1.79,.033,s*8.21+Math.cos(a)*1.79,.24,.014,.047,cube,a)
          }
          // Wall-hung steel frame, clear glass and a tapered cord net.
          for(const i of [-1,1]){
            beam('#175650',x+i*.63,3.72,s*16.9,x+i*.63,3.58,s*12.78,.112)
            beam('#1b5657',x+i*.63,3.72,s*16.9,x+i*.63,3.08,s*12.78,.083)
            shape('#215e59',x+i*.88,3.465,s*12.78,.058,1.08,.067)
            shape(white,x+i*.295,3.31,s*12.68,.044,.46,.046)
          }
          if(!gym){
            shape(dark,x,1.91,s*16.85,.24,3.82,.22);block(x,s*16.85,.25,.27)
          }
          shape('#9ec2bc',x,3.47,s*12.78,1.74,1.03,.062)
          for(const h of [2.94,4])shape('#215e59',x,h,s*12.78,1.82,.052,.076)
          for(const h of [3.08,3.54])shape(white,x,h,s*12.68,.6,.046,.043)
          shape('#d65823',x,3.05,s*12.64,.16,.058,.25)
          for(let j=0;j<24;j++){
            const a=j*Math.PI/12
            shape('#d84f24',x+Math.sin(a)*.228,3.05,s*12.26+Math.cos(a)*.228,.069,.036,.036,cube,a)
            if(j%2===0)beam(white,x+Math.sin(a)*.228,3.04,s*12.26+Math.cos(a)*.228,x+Math.sin(a+.33)*.14,2.65,s*12.26+Math.cos(a+.33)*.14,.015)
          }
        }
        shape(white,x,.022,0,15,.02,.073)
        for(let j=0;j<64;j++)shape(white,x+Math.sin(j*Math.PI/32)*1.85,.024,Math.cos(j*Math.PI/32)*1.85,.19,.015,.06,cube,j*Math.PI/32)
      }
      if(gym){
        const face=new T.TextureLoader().load(seal);face.colorSpace=T.SRGBColorSpace;face.anisotropy=8
        const crest=new T.Mesh(new T.CircleGeometry(1.74,80),new T.MeshBasicMaterial({map:face,transparent:true}))
        crest.rotation.x=-Math.PI/2;crest.position.y=.044;scene.add(crest)
      }
    }
  }else if(type==='取件大厅'){
    // Kiosks and lettered banks. No real parcel identifiers or addresses.
    for(const s of [-1,1]){
      for(const z of [-8.2,-3,2.4]){
        const x=s*4.14
        block(x,z,4.15,.84)
        shape('#283e4b',x,1.28,z,4.15,2.56,.84)
        for(let i=-3;i<=3;i++)for(let j=0;j<5;j++){
          const u=x+.577*i,h=.308+j*.487
          shape((i+j)%5===0?'#e5a241':'#d8ddda',u,h,z+.435,.535,.449,.071)
          shape('#315364',u+.16,h,z+.483,.109,.04,.025)
        }
        panel((s<0?'A':'B')+' 区',x,z,1.92,2.817,'#295363')
      }
    }
    counter(0,-7.41,2.64)
    for(let i=-1;i<=1;i++){
      shape('#bc8354',i*.73,1.42,-7.4,.66,.409,.47)
      shape('#f1d9ad',i*.73,1.637,-7.4,.09,.03,.47)
    }
  }else if(type==='模型展厅'){
    // Architectural studies use campus footprints. Each plinth has its own
    // scale, with a basswood body and thin brass bands at the storeys.
    const exhibits=['西三教学楼','图书馆','晋江楼','教学楼中楼','东一教学楼','行政北楼']
    for(const [i,name] of exhibits.entries()){
      const building=campus.find(item=>item.n.includes(name)&&!item.feature)
      if(!building)continue
      const x=i%2?3.9:-3.9,z=(Math.floor(i/2)-1)*4.6
      const ring=building.p.map(([u,v])=>new T.Vector2(u,-v))
      const box=new T.Box2().setFromPoints(ring)
      const center=box.getCenter(new T.Vector2()),span=box.getSize(new T.Vector2())
      const turn=span.y>span.x
      const scale=Math.min(2.95/Math.max(span.x,span.y),1.72/Math.min(span.x,span.y),1.63/building.h)
      for(const v of ring){
        v.sub(center).multiplyScalar(scale)
        if(turn)v.set(-v.y,v.x)
      }
      block(x,z,3.58,2.26)
      shape('#b28c67',x,.55,z,3.13,1.1,1.85)
      shape('#e8d4af',x,1.098,z,3.58,.134,2.26)
      shape('#5a816f',x,1.174,z,3.49,.026,2.16)
      panel(name,x,z+.95,1.89,.73,accent)
      const h=building.h*scale
      const replica=new T.Mesh(new T.ExtrudeGeometry(new T.Shape(ring),{
        depth:h,bevelEnabled:false
      }),new T.MeshStandardMaterial({color:'#fff2d5',roughness:.81}))
      replica.rotation.x=-Math.PI*.5
      replica.position.set(x,1.19,z);scene.add(replica)
      for(let j=0;j<ring.length;j++){
        const a=ring[j],c=ring[(j+1)%ring.length],length=a.distanceTo(c)
        if(length<.06)continue
        for(let y=3.2*scale;y<h;y+=3.7*scale){
          shape('#b58a61',x+(a.x+c.x)*.5,1.19+y,z-(a.y+c.y)*.5,length,.013,.02,cube,Math.atan2(c.y-a.y,c.x-a.x))
        }
      }
      for(let j=-4;j<=4;j++){
        shape(wood,x+j*.349,1.253,z+.956,.019,.14,.021)
        shape(j%2?mint:'#afc383',x+j*.349,1.343,z+.956,.149,.186,.15,round)
      }
      pendant(x,z,3.62)
    }
  }else if(type==='办事大厅'||type==='候诊大厅'){
    const clinic=type==='候诊大厅',c=clinic?'#2c847e':accent
    for(let i=-1;i<=1;i++){
      const x=i*3.27
      counter(x,-6.8,3.18,c)
      shape(dark,x,1.41,-6.83,.096,.38,.092)
      shape(dark,x,1.65,-6.83,.88,.514,.099)
      shape('#466f7b',x,1.65,-6.766,.82,.45,.04)
      shape(wood,x+.96,1.4,-6.65,.45,.37,.39)
      shape(mint,x+.96,1.703,-6.65,.52,.48,.55,round)
      panel((clinic?['咨询','挂号','取药']:['咨询','接待','服务'])[i+1],x,-6.74,2.431,2.53,c)
      for(const a of [-1,1])shape('#63716d',x+a*.94,3.92,-6.74,.029,2.38,.031)
    }
    for(const a of [-1,1]){
      for(let i=0;i<(clinic?3:2);i++)bench(3.7*a,-1.82+2.94*i,c)
      if(clinic){
        shape(ivory,a*5.85,1.41,3.46,.87,2.73,.8);block(a*5.85,3.46,.87,.8)
        shape('#178e78',a*5.85,2.113,3.875,.57,.17,.04)
        shape('#178e78',a*5.85,2.113,3.875,.17,.57,.04)
      }else{
        counter(4.59*a,5.2,1.6)
        shape('#374d52',4.59*a,1.429,5.2,.71,.427,.079)
        pendant(4.59*a,5.2)
      }
    }
  }else if(type==='排练室'){
    for(let i=-11;i<=11;i++){
      shape(i%2?wood:pale,i*.431,1.42,-9.36,.255,2.63,.31)
    }
    for(const s of [-1,1]){
      for(const z of [-5.2,.86]){
        const x=s*3.8
        block(x,z,3.01,1.83)
        shape('#211f22',x,.9,z,3.03,1.8,.72)
        shape('#191922',x,.85,z+.58,3.04,.19,.73)
        for(let i=-17;i<18;i++){
          shape(ivory,x+i*.083,.964,z+.63,.077,.056,.46)
          if([0,1,3,4,5].includes((i+21)%7))shape(dark,x+i*.083+.04,1.015,z+.58,.049,.069,.277)
        }
        shape('#312837',x,1.827,z,3.09,.074,.79)
        shape(brass,x,1.25,z+.367,.458,.048,.018)
        // Score stand, open blank folio, brass pedals and a low padded stool.
        shape('#3c2b28',x,1.35,z+.415,1.19,.59,.068)
        for(const a of [-1,1]){
          shape(ivory,x+.249*a,1.364,z+.471,.476,.517,.025,cube,.134*a)
          shape('#201d26',x+1.36*a,.43,z+.75,.144,.85,.174)
          for(const v of [-1,1])shape(dark,x+.568*a,.29,z+1.54+.206*v,.079,.57,.08)
        }
        for(let i=-1;i<=1;i++)shape(brass,x+i*.14,.105,z+.514,.076,.056,.315)
        block(x,z+1.54,1.38,.55)
        shape('#482e29',x,.538,z+1.54,1.39,.146,.56)
        shape('#9e5541',x,.647,z+1.54,1.34,.099,.51)
      }
    }
  }else if(type==='模拟法庭'){
    counter(0,-7.6,8,'#76422e')
    for(let i=-1;i<=1;i++)shape('#723329',i*2.16,1.45,-8.56,1.11,1.8,.29)
    for(const x of [-3.8,3.8]){
      counter(x,-3.3,3.5,'#76422e')
      for(let j=0;j<3;j++)bench(x,.544+j*2.18,'#8a5237')
    }
    rug(0,.6,3,14)
  }else if(type==='教室'||type==='研习空间'||type==='阅览室'||type==='校园餐厅'){
    const books=type==='阅览室', dining=type==='校园餐厅'
    for(const s of [-1,1]){
      if(books){shelf(s*2,-8.9);shelf(s*5.55,-4.9);shelf(s*5.55,.42);shelf(s*5.55,5.7)}
      for(let j=0;j<4;j++)table(s*(books?2.33:3.26),-5.2+j*3.18,books?2.41:3.64,type==='研习空间')
    }
    if(!books){
      shape(pale,0,1.55,-Z+.24,7.6,1.94,.17)
      shape(dining?'#935338':'#25544b',0,1.55,-Z+.34,7.42,1.8,.05)
      if(dining){
        for(let i=-1;i<=1;i++){
          panel(['面点','小炒','汤饮'][i+1],i*2.32,-9.47,2.2,1.92,['#823632','#a95227','#315f5b'][i+1])
          pendant(i*3,-6.75,2.88)
        }
      }else for(let i=0;i<5;i++)shape('#eadab1',-2.1,2.21-i*.184,-Z+.38,1.5+Math.sin(i),.022,.02)
      shape(wood,0,.54,-7.86,dining?10:2.46,1.08,.9)
      shape(pale,0,1.13,-7.86,dining?10.15:2.58,.11,1.05)
      block(0,-7.86,dining?10:2.58,1.05)
      if(dining)for(let i=-4;i<=4;i++){shape(ivory,i,1.22,-7.86,.64,.12,.57);shape(i%2?mint:brass,i,1.32,-7.86,.52,.14,.45,round)}
    }
  }else{
    rug(0,0,3.1,15)
    if(type==='共享客厅'){
      if(seed%3===0){
        panel('自习角',0,-9.36,3.17,1.94,accent)
        table(0,-7.8,3,true)
      }else if(seed%3===1){
        counter(0,-8.14,3.08)
        for(const x of [-1,1]){shape('#d0eceb',x,1.8,-8.13,.61,1.19,.61,tub);shape(dark,x,1.3,-8.13,.79,.251,.67)}
      }else bench(0,-7.06,accent)
      for(const x of [-3.18,3.18])for(const z of [-4.38,0,4.38])pendant(x,z)
    }
    for(const s of [-1,1]){
      shelf(s*3.7,-8.9)
      for(let i=-1;i<2;i++){
        const z=i*4.38,x=s*5.1
        block(x,z,1.34,3.1)
        shape(wood,x,.22,z,1.28,.33,3.16)
        shape(accent,x+s*.53,.82,z,.26,1.18,3.1)
        for(let j=-1;j<=1;j++){
          shape(mint,x,.54,z+j,1.15,.36,.97)
          shape(j===0?brass:ivory,x+s*.25,.98,z+j,.38,.61,.67,round)
          if(j===0)shape(accent,s*3.18,.781,z,.164,.202,.164,tub)
        }
        shape(wood,s*3.18,.31,z,.55,.62,.68)
        shape(pale,s*3.18,.65,z,1.06,.09,1.56)
        block(s*3.18,z,1.06,1.56)
      }
    }
  }
  for(const [g,list] of pieces){
    const mesh=new T.InstancedMesh(g,new T.MeshStandardMaterial({roughness:.76}),list.length)
    mesh.castShadow=mesh.receiveShadow=true
    list.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)})
    scene.add(mesh)
  }
  // Reuse two exterior renders for the entire visit. The view directions follow
  // the long facade of this footprint. They illustrate the surroundings, not
  // a surveyed floor or the actual arrangement of windows.
  const views:T.WebGLRenderTarget[]=[]
  return {
    scene,type,hall,
    get needsViews(){return !views.length},
    capture(renderer:T.WebGLRenderer,world:T.Scene){
      if(views.length)return
      const normal=new T.Vector2()
      for(let i=0,j=b.p.length-1;i<b.p.length;j=i++){
        const dx=b.p[i][0]-b.p[j][0],dz=b.p[i][1]-b.p[j][1]
        if(dx*dx+dz*dz>normal.lengthSq())normal.set(dz,-dx)
      }
      normal.normalize()
      const height=H*.888-.94
      const lens=new T.PerspectiveCamera(hall?42:34,2*Z/height,.42,2400)
      const last=renderer.getRenderTarget()
      try{
        for(const s of [-1,1]){
          const nx=s*normal.x,nz=s*normal.y
          const span=b.p.map(([x,z])=>x*nz-z*nx)
          const center=(Math.min(...span)+Math.max(...span))*.5
          const edge=Math.max(...b.p.map(([x,z])=>x*nx+z*nz))+2.1
          const x=edge*nx+center*nz,z=edge*nz-center*nx
          lens.position.set(x,hall?7.8:6.6,z)
          lens.lookAt(x+nx*20,lens.position.y-1.65,z+nz*20)
          const target=new T.WebGLRenderTarget(1024,Math.round(1024/lens.aspect))
          views.push(target)
          renderer.setRenderTarget(target)
          renderer.render(world,lens)
          const pane=new T.Mesh(new T.PlaneGeometry(2*Z,height),
            new T.MeshBasicMaterial({map:target.texture,color:evening?0xe3d7ff:0xe2f6ff}))
          pane.position.set(s*(X-.255),.94+height*.5,0)
          pane.rotation.y=-s*Math.PI*.5
          scene.add(pane)
        }
      }finally{renderer.setRenderTarget(last)}
    },
    free(x:number,z:number){
      return Math.abs(x)<X-.96&&Math.abs(z)<Z-.76&&!solids.some(([a,b,w,d])=>Math.abs(x-a)<w&&Math.abs(z-b)<d)
    },
    exit(x:number,z:number){return z>Z-1.05&&Math.abs(x)<1.58},
    spawn:gym?4.1:hall?6.2:Z-6.35,
    constrain(cam:T.PerspectiveCamera,target:T.Vector3){
      const v=cam.position.clone().sub(target)
      let k=1
      for(const [axis,d] of [['x',X-.63],['z',Z-.48],['y',H-.55]] as const){
        if(Math.abs(v[axis])>.001)k=Math.min(k,(Math.sign(v[axis])*d-target[axis])/v[axis])
      }
      // Stop tall furniture or a basketball support getting between the player and lens.
      for(const [x,z,w,d] of solids){
        if(hall||w>1.89&&d<.9){
          const a=(x-w-target.x)/(v.x||1e-8),b=(x+w-target.x)/(v.x||1e-8)
          const c=(z-d-target.z)/(v.z||1e-8),e=(z+d-target.z)/(v.z||1e-8)
          const near=Math.max(Math.min(a,b),Math.min(c,e))
          if(near>=0&&near<Math.min(Math.max(a,b),Math.max(c,e)))k=Math.min(k,near)
        }
      }
      cam.position.copy(target).addScaledVector(v,Math.max(.035,k))
      const gap=cam.position.distanceTo(target)
      if(gap<3.4||cam.position.y<.59){
        cam.position.y=T.MathUtils.clamp(cam.position.y+(3.4-Math.min(3.4,gap))*.97,.59,H-.31)
        cam.lookAt(target)
      }
    },
    dispose(){
      for(const target of views)target.dispose()
      scene.traverse(o=>{if(o instanceof T.Mesh){
        o.geometry.dispose();if(!o.material.map?.isRenderTargetTexture)o.material.map?.dispose();o.material.dispose()
        if(o instanceof T.InstancedMesh)o.dispose()
      }})
    }
  }
}
