export const version="qishan-rally-10000-v4",pointsVersion="qishan-survival-v4",goal=10000,hz=90;
export const commands=["left","right","up","down"];
// Windows in arc-length metres measured from the road marking spline. Include exit sight lines.
export function clearBend(z){
 const d=z<85.635?z:85.635+(z-85.635)%3180.66109;
 return ![[47,148],[829,942],[1370,1628],[1820,2188],[3210,3270]].some(([a,b])=>d>=a&&d<=b)
}
export function sprint(seed=""){
 const endless=!!seed,rows=[],inputs=[],splits=[];
 let rng=parseInt(seed.substring(0,8),16)||8237;
 function rand(){rng=(Math.imul(1664525,rng)+1013904223)>>>0;return rng/4294967296}
 let t=0,x=0,lane=0,jump=0,slide=0,meters=0,coins=0,miss=0,boost=0,slow=0,magnet=0,giant=0,grabTick=-1,grabSide=1,dead=-1;
 let flight=0,landing=0;
 let streak=0,longest=0,judge=-1,perfect=false,lastGate=-1;
 let next=38,n=0,previous=0,itemIndex=0,lastItem=-Infinity;
 // Keep at least one full effect duration between pickups at peak speed.
 const peak=endless?62:40;
 const intensity=()=>endless?Math.min(1,t/(hz*240)):0;
 const add=(z,k,l)=>rows.push({z,k,l,done:false,hit:-1});
 function grow(){
  while(next<meters+185&&(endless||next<goal-35)){
   if(!clearBend(next)){
     // A quiet bend guides the rider into the next straight.
     for(let i=0;i<3;i++)add(next+4*i,3,0);
     next+=25;continue
   }
   const hard=n>6&&(Math.floor(next/480)%2===1|| (endless && rand()<intensity()*.65));
   const k=n<3?n:((previous+1+Math.floor(rand()*2))%3);
   const l=n===0?-1:Math.floor(rand()*3)-1;
   for(const a of [-1,0,1])if(k!==0||(hard?a!==l:a===(l===0?1:0)))add(next,k,a);
   for(let j=0;j<4;j++)add(next-16+j*3,3,l)
   // The first wings are on the straight after the introductory slide.
   if(n===3){
     add(next-30,7,0)
     lastItem=next-30+peak*9.7
   }else if(n%4===1 && next-21>=lastItem){
     const kind=4+itemIndex++%4;
     if(kind!==7||endless||next<goal-450)add(next-21,kind,l);
     lastItem=next-21+peak*[4.2,8.1,6.1,9.7][kind-4];
   }
   previous=k;n++;const gap=hard?1.65+rand()*.2:2.25+rand()*.4;
   next+=Math.max(40,baseSpeedAt(next)*(gap-.38*intensity()));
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
 const speed=()=>baseSpeedAt(meters)*(flight?1.12:slow?.38:boost?1.35:1);
 function step(){
  if(dead>=0||(!endless&&meters>=goal))return;
  t++;meters+=speed()/hz;if(!endless)meters=Math.min(goal,meters);
  if(!endless&&meters>=(splits.length+1)*1000)splits.push(Math.round(t*1000/hz));
  if(landing)landing--;if(flight&&!--flight)landing=hz*1.5;
  if(slow)slow--;if(boost)boost--;if(giant)giant--;if(magnet)magnet--;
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
     }
     r.done=true;continue
   }
   miss++;streak=0;
   if(endless){dead=r.k;break}
   for(const a of rows)if(a.z===r.z)a.done=true;
   slow=hz*2;boost=0;
  }
 }
 return {step,input,rows,inputs,speed,splits,endless,state:()=>({t,x,lane,jump,slide,meters,coins,miss,boost,slow,magnet,giant,flight,landing,grabTick,grabSide,streak,longest,judge,perfect,dead,score:Math.floor(meters)+coins*5,ms:Math.round(t*1000/hz)})};
}
export function replay(log,seed="",expected){
 if(!Array.isArray(log)||log.length>32000||!Number.isSafeInteger(expected)||expected<1||expected>hz*14400)throw Error("对局长度异常");
 const game=sprint(seed);let cursor=0;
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
