import {runs} from "./netRows"
const W=2304, size=W*2500
const grid=new Uint8Array(size)
for(let i=0;i<runs.length;i+=2)grid.fill(1,runs[i],runs[i+1])
export function nearest(x:number,z:number){
 let best=-1,d=Infinity
 for(let i=0;i<runs.length;i+=2){
   const row=Math.floor(runs[i]/W),dy=row-z
   if(dy*dy>=d)continue
   const k=Math.min(runs[i+1]-1,Math.max(runs[i],row*W+128+Math.round(x)))
   const cost=dy*dy+(k%W-128-x)**2
   if(cost<d){best=k;d=cost}
 }
 return {node:best,gap:Math.sqrt(d)}
}
const dirs=[1,-1,W,-W,W+1,W-1,1-W,-W-1]
let next:Int8Array|undefined,goal=-1
export function navigate(x:number,z:number,u:number,v:number){
 const start=nearest(x,z),end=nearest(u,v)
 if(start.gap>15||end.gap>150)return []
 if(!next||goal!==end.node){
   goal=end.node;next=new Int8Array(size)
   const queue=new Int32Array(size);let n=1
   queue[0]=goal;next[goal]=-1
   for(let i=0;i<n;i++){
     const a=queue[i]
     for(let j=0;j<8;j++){
       const b=a+dirs[j]
       if(!grid[b]||next[b])continue
       if(j>=4&&(!grid[a+(j%2?-1:1)]||!grid[a+(j<6?W:-W)]))continue
       next[b]=j+1;queue[n++]=b
     }
   }
 }
 let k=start.node
 if(!next[k])return []
 const path:number[][]=[]
 for(;;){
   path.push([k%W-128,Math.floor(k/W)])
   if(k===goal)return path
   k-=dirs[next[k]-1]
 }
}
