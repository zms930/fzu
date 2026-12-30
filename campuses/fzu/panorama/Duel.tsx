import {courses} from "./sprint.mjs"
import React,{useState} from "react"
export function parseSplits(raw:string){
 if(!/^([0-9]{5,7}\.){9}[0-9]{5,7}$/.test(raw))return []
 const times=raw.split(".").map(Number)
 return times.every((t,i)=>t-(times[i-1]||0)>=18000 && t-(times[i-1]||0)<180000)?times:[]
}
export function invitedCourse(){
 return courses.find(c=>location.hash.startsWith("#"+c.id+"10="))??courses[0]
}
export function invitation(){
 const prefix="#"+invitedCourse().id+"10="
 return location.hash.startsWith(prefix)?parseSplits(location.hash.slice(prefix.length)):[]
}
export function gap(ms:number){
 return ms===0?"同时到达":(ms<0?"领先 ":"落后 ")+(Math.abs(ms)/1000).toFixed(3)+" 秒"
}
export function Invite({times,course}:{times:number[],course:string}){
 const [label,set]=useState("复制约战链接")
 const [manual,show]=useState(false)
 if(!parseSplits(times.join(".")).length)return null
 const link=location.origin+location.pathname+"#"+course+"10="+times.join(".")
 return <div className="inviteRow"><button type="button" onClick={async()=>{
   try{await navigator.clipboard.writeText(link);set("已复制 · 发给同学吧")}
   catch{show(true);set("长按下方链接复制")}
 }}>{label}</button>
 {manual&&<input aria-label="约战链接" readOnly value={link} onFocus={e=>e.target.select()}/>}
 </div>
}