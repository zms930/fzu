export const version="qishan-rally-4000-v2",pointsVersion="qishan-survival-v2",goal=4000,hz=90;
export const commands=["left","right","up","down"];
// Windows in arc-length metres measured from the road marking spline. Include exit sight lines.
export function clearBend(z){
 const d=z<85.635?z:85.635+(z-85.635)%3180.66109;
 return ![[47,148],[829,942],[1370,1628],[1820,2188],[3210,3270]].some(([a,b])=>d>=a&&d<=b)
}
export function sprint(seed=""){
 const endless=!!seed,rows=[],inputs=[];
 let rng=parseInt(seed.substring(0,8),16)||8237;
 function rand(){rng=(Math.imul(1664525,rng)+1013904223)>>>0;return rng/4294967296}
 let t=0,x=0,lane=0,jump=0,slide=0,meters=0,coins=0,miss=0,boost=0,slow=0,magnet=0,giant=0,dead=-1;
 let next=38,n=0,previous=0;
 const add=(z,k,l)=>rows.push({z,k,l,done:false,hit:-1});
 function grow(){
  while(next<meters+128&&(endless||next<goal-35)){
   if(!clearBend(next)){
     // A quiet bend guides the rider into the next straight.
     for(let i=0;i<3;i++)add(next+4*i,3,0);
     next+=25;continue
   }
   const hard=n>6&&Math.floor(next/320)%2===1;
   const k=n<3?n:((previous+1+Math.floor(rand()*2))%3);
   const l=n===0?-1:Math.floor(rand()*3)-1;
   for(const a of [-1,0,1])if(k!==0||(hard?a!==l:a===(l===0?1:0)))add(next,k,a);
   for(let j=0;j<4;j++)add(next-16+j*3,3,l)
   if(n%4===1)add(next-21,4+Math.floor(n/4)%3,l);
   previous=k;n++;next+=hard?35+rand()*6:49+rand()*11;
  }
 }
 grow()
 function input(k){
  if(!commands.includes(k)||dead>=0||(!endless&&meters>=goal))return;
  if(inputs.length&&inputs.at(-1)[0]===t&&inputs.at(-1)[1]===k)return;
  inputs.push([t,k]);
  if(k==="left"||k==="right")lane=Math.min(1,Math.max(-1,lane+(k==="left"?-1:1)));
  if(k==="up"&&!jump){jump=.88;slide=0}
  if(k==="down"){slide=.82;jump=0}
 }
 const speed=()=>Math.min(endless?24:20,10+meters*.017)*(slow?.38:boost?1.35:1);
 function step(){
  if(dead>=0||(!endless&&meters>=goal))return;
  t++;meters+=speed()/hz;if(!endless)meters=Math.min(goal,meters);
  if(slow)slow--;if(boost)boost--;if(giant)giant--;if(magnet)magnet--;
  x+=Math.sign(lane*2.8-x)*Math.min(15/hz,Math.abs(lane*2.8-x));
  jump=Math.max(0,jump-1/hz);slide=Math.max(0,slide-1/hz);
  if(rows.length&&rows[0].z<meters-20)while(rows.length&&rows[0].z<meters-20)rows.shift()
  grow()
  for(const r of rows){
   if(r.done||Math.abs(r.z-meters)>.85)continue;
   if(!(magnet&&r.k===3)&&Math.abs(x-r.l*2.8)>(r.k===0?1.12:1.41))continue
   if(r.k>=3){
    if(r.k===3)coins++;
    if(r.k===4){boost=hz*3;slow=0}
    if(r.k===5)magnet=hz*8;
    if(r.k===6){giant=hz*6;slow=0}
    r.done=true;continue
   }
   if(giant){r.done=true;r.hit=t;continue}
   if((r.k===1&&Math.sin(jump/.88*Math.PI)>.35)||(r.k===2&&slide>0)){r.done=true;continue}
   miss++;
   if(endless){dead=r.k;break}
   for(const a of rows)if(a.z===r.z)a.done=true;
   slow=hz*2;boost=0;
  }
 }
 return {step,input,rows,inputs,speed,endless,state:()=>({t,x,lane,jump,slide,meters,coins,miss,boost,slow,magnet,giant,dead,score:Math.floor(meters)+coins*5,ms:Math.round(t*1000/hz)})};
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
