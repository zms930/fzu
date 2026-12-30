// Route IDs, collision windows and the replay protocol are shared by browser and server.
export const courses=[
 {id:"east",name:"东门快跑",level:"入门",caption:"校名石 · 林荫大道",length:3180.66108784,seed:8237},
 {id:"lake",name:"福友阁湖畔",level:"进阶",caption:"荷塘 · 跨湖长桥",length:2513.27350123,seed:31007},
 {id:"library",name:"书香环线",level:"挑战",caption:"图书馆 · 教学楼群",length:1450.91461249,seed:13721}
].map(c=>({...c,rally:"qishan-rally-10000-v5-"+c.id,points:"qishan-survival-v5-"+c.id}))
export const version=courses[0].rally,pointsVersion=courses[0].points,goal=10000,hz=90;
export const commands=["left","right","up","down"]
export function clearBend(z,course="east"){
 const d=z%(courses.find(c=>c.id===course)?.length??courses[0].length)
 // Arc lengths use the existing marked roads. Leave a longer sight line after each sharp bend.
 if(course==="lake")return ![[445,568],[690,779],[1250,1395],[2210,2338]].some(([a,b])=>d>=a&&d<=b)
 if(course==="library")return ![[108,245],[305,365],[385,435],[475,550],[582,711],[1325,1452]].some(([a,b])=>d>=a&&d<=b)
 const e=z<85.635?z:85.635+(z-85.635)%courses[0].length
 return ![[47,151],[829,942],[1370,1628],[1820,2188],[3210,3270]].some(([a,b])=>e>=a&&e<=b)
}
export function sprint(seed="",course="east"){
 const route=courses.find(c=>c.id===course)
 if(!route)throw Error("未知赛道")
 const endless=!!seed,rows=[],inputs=[],splits=[];
 let rng=parseInt(seed.substring(0,8),16)||route.seed;
 function rand(){rng=(Math.imul(1664525,rng)+1013904223)>>>0;return rng/4294967296}
 let t=0,x=0,lane=0,jump=0,slide=0,meters=0,coins=0,miss=0,boost=0,slow=0,magnet=0,giant=0,grabTick=-1,grabSide=1,dead=-1;
 let flight=0,landing=0;
 let boostClear=-1,burst=0,cross=0,bonus=0,streak=0,longest=0,judge=-1,perfect=false,lastGate=-1;
 let next=course==="east"?38:58,n=0,previous=0,itemIndex=0,lastItem=-Infinity;
 // Keep at least one full effect duration between pickups at peak speed.
 const peak=endless?62:40;
 const intensity=()=>endless?Math.min(1,t/(hz*240)):0;
 const add=(z,k,l)=>rows.push({z,k,l,done:false,hit:-1});
 function grow(){
  while(next<meters+185&&(endless||next<goal-35)){
   if(!clearBend(next,course)){
     // A quiet bend guides the rider into the next straight.
     for(let i=0;i<3;i++)add(next+4*i,3,0);
     next+=25;continue
   }
   // Progress from single reads to short, predictable runs of linked decisions.
   const pressure=Math.min(1,Math.max(0,(next-350)/(endless?2800:5500))+(course==="library"?.32:course==="lake"?.16:0))
   const wave=n%9
   // The academic loop has many corners. Its long straight alternates
   // left/right exits with jumps and ducks. Corners stay quiet.
   const d=next%route.length
   const slalom=course==="library"&&d>711&&d<1325
   const hard=slalom||(n>4&&wave<4+Math.floor(pressure*4))
   const k=n<3?n:slalom?[0,1,0,2][cross%4]:((previous+1+Math.floor(rand()*2))%3);
   const l=n===0?-1:slalom?(cross%4<2?-1:1):Math.floor(rand()*3)-1;
   if(slalom)cross++;
   for(const a of [-1,0,1])if(k!==0||(hard?a!==l:a===(l===0?1:0)))add(next,k,a);
   for(let j=0;j<4;j++)add(next-16+j*3,3,l)
   // The first wings are on the straight after the introductory slide.
   if(n===3&&course!=="library"){
     add(next-30,7,0)
     lastItem=next-30+peak*10.6
   }else if(n>3 && n%5===1 && next-21>=lastItem){
     const kind=4+itemIndex++%4;
     if(kind!==7||endless||next<goal-450)add(next-21,kind,l);
     lastItem=next-21+peak*[4.2,8.1,6.1,10.6][kind-4];
     if(kind===4)boostClear=lastItem
   }
   previous=k;n++
   const gap=slalom?1.26-.23*pressure:n<=4?2.25+rand()*.4:
     hard?1.63-.57*pressure+(course==="east"?.13:0)+rand()*.13:1.98-.24*pressure+rand()*.28
   // A boost can shorten the next decision window. Keep both lanes reachable.
   const boosted=next<boostClear
   next+=Math.max(40,baseSpeedAt(next)*(boosted?Math.max(1.42,gap):gap))
  }
 }
 function baseSpeedAt(d){
   const base=Math.min(endless?48:40,20+d*.034)
   return base+(endless?14*intensity():0)
 }
 grow()
 function input(k){
  if(!commands.includes(k)||dead>=0||(!endless&&meters>=goal))return;
  if(inputs.length&&inputs.at(-1)[0]===t&&inputs.at(-1)[1]===k)return;
  inputs.push([t,k]);
  if(k==="left"||k==="right")lane=Math.min(1,Math.max(-1,lane+(k==="left"?-1:1)));
  if(!flight&&k==="up"&&!jump){jump=.88;slide=0}
  if(!flight&&k==="down"){slide=.82;jump=0}
 }
 const speed=()=>baseSpeedAt(meters)*(flight?1.12:slow?.38:boost?1.35:burst?1.055:1);
 function step(){
  if(dead>=0||(!endless&&meters>=goal))return;
  t++;meters+=speed()/hz;if(!endless)meters=Math.min(goal,meters);
  if(!endless&&meters>=(splits.length+1)*1000)splits.push(Math.round(t*1000/hz));
  if(landing)landing--;if(flight&&!--flight)landing=hz*1.5;
  if(burst)burst--;if(slow)slow--;if(boost)boost--;if(giant)giant--;if(magnet)magnet--;
  x+=Math.sign(lane*2.8-x)*Math.min(15/hz,Math.abs(lane*2.8-x));
  jump=Math.max(0,jump-1/hz);slide=Math.max(0,slide-1/hz);
  if(rows.length&&rows[0].z<meters-20)while(rows.length&&rows[0].z<meters-20)rows.shift()
  grow()
  for(const r of rows){
   if(r.done||Math.abs(r.z-meters)>.85)continue;
   if((flight||landing)&&r.k<3){r.done=true;continue}
   if(flight&&r.k>3){r.done=true;continue}
   if(!(magnet&&r.k===3)&&Math.abs(x-r.l*2.8)>(r.k===0?1.12:1.41))continue
   if(r.k>=3){
    if(r.k===7){flight=hz*8;landing=boost=slow=giant=magnet=jump=slide=0}
    if(r.k===3)coins++;
    if(r.k===4){boost=hz*3;slow=0}
    if(r.k===5){magnet=hz*8;giant=0}
    if(r.k===6){giant=hz*6;magnet=0;slow=0}
    r.done=true;continue
   }
   if(giant){
    if(r.k===0){grabTick=t;grabSide=x>0?-1:1}
    r.done=true;r.hit=t;continue
   }
   if((r.k===1&&Math.sin(jump/.88*Math.PI)>.35)||(r.k===2&&slide>0)){
     if(lastGate!==r.z){
       lastGate=r.z
       const age=r.k===1?.88-jump:.82-slide
       perfect=age>=.24&&age<=.56
       judge=t;streak=perfect?streak+1:0;longest=Math.max(longest,streak)
       if(perfect&&endless)bonus+=25*Math.min(5,streak)
       if(perfect&&!endless&&!boost&&!slow)burst=63
     }
     r.done=true;continue
   }
   miss++;streak=0;
   if(endless){dead=r.k;break}
   for(const a of rows)if(a.z===r.z)a.done=true;
   slow=hz*2;boost=burst=0;
  }
 }
 return {step,input,rows,inputs,speed,splits,endless,state:()=>({t,x,lane,jump,slide,meters,coins,miss,boost,burst,slow,magnet,giant,flight,landing,grabTick,grabSide,streak,longest,judge,perfect,dead,bonus,score:Math.floor(meters)+coins*5+bonus,ms:Math.round(t*1000/hz)})};
}
export function replay(log,seed="",expected,course="east"){
 if(!Array.isArray(log)||log.length>32000||!Number.isSafeInteger(expected)||expected<1||expected>hz*14400)throw Error("对局长度异常");
 const game=sprint(seed,course);let cursor=0;
 for(const pair of log){
  if(!Array.isArray(pair)||pair.length!==2)throw Error("记录错误");
  const [t,key]=pair;
  if(!Number.isInteger(t)||t<cursor||t>=expected||!commands.includes(key))throw Error("操作无效");
  while(cursor<t){game.step();cursor++;if(game.state().t!==cursor)throw Error("对局已结束")}
  game.input(key)
 }
 while(cursor<expected){game.step();cursor++;if(game.state().t!==cursor)throw Error("终点不符")}
 const state=game.state()
 if(seed?state.dead<0:state.meters!==goal)throw Error("对局未结束")
 return state
}
