// Append only. Saved indices are shared with the server and multiplayer clients.
export const cast=[
 {name:"星铃",kind:"小猫",rig:0,tempo:2.9},
 {name:"月兔",kind:"小兔",rig:1,tempo:3.6},
 {name:"松露",kind:"小熊",rig:2,tempo:2.1},
 {name:"麦芽",kind:"小狗",rig:3,tempo:4.3}
]
const dye=(title,names,colors)=>({title,items:names.map((name,i)=>({name,color:colors[i]}))})
const gear=(title,names)=>({title,items:names.map(name=>({name}))})
export const slots=[
 dye("毛色",["蜜橘","雪白","赤茶","灰蓝","奶杏","烟灰"],[0xff852a,0xeee7df,0xbd4e2a,0x718cab,0xffcb92,0x746c78]),
 dye("上衣",["金桂","薄荷","莓红","靛蓝","丁香","深墨","桃粉"],[0xffae19,0x3dbba3,0xe04565,0x4766b0,0xb18adb,0x233248,0xff929e]),
 dye("长裤",["深海","卡其","墨绿","浅蓝","奶白"],[0x193449,0xb59365,0x27574b,0x7299c5,0xffeed1]),
 gear("头饰",["鸭舌帽","针织帽","发带","小花","不戴","星冠","樱桃结","云朵贝雷","星轨光环","青柠芽","莓莓花环"]),
 {title:"角色",items:cast},
 dye("座驾",["松青","樱粉","柠黄","星夜","珊瑚"],[0x10889c,0xf48697,0xeab932,0x38406c,0xf66254]),
 {title:"面饰",items:[{name:"不戴"},{name:"夜航套组",visor:true,audio:true},{name:"墨镜",visor:true},{name:"耳机",audio:true},{name:"金丝镜"},{name:"流星贴"},{name:"冰川风镜"},{name:"桃心贴"}]},
 gear("衣领",["丝绒结","极光领","简约","莓果围巾","月光铃","海风水手","星夜披肩","雏菊项链"])
]
export const pigment=(slot,id)=>slots[slot].items[id].color
export function validLook(a){
 return Array.isArray(a)&&([4,6,7,slots.length].includes(a.length))&&
 a.every((x,i)=>Number.isInteger(x)&&x>=0&&x<slots[i].items.length&&(a.length!==7||i!==6||x<2))
}
export function normalizeLook(raw){
 const a=Array.isArray(raw)?raw:[]
 const gear=a.length===6&&a[4]===3?1:a[6]
 return slots.map(({items},i)=>{
   const x=i===6?gear:i===7&&a.length<8?Number(gear===1):a[i]
   return Number.isInteger(x)&&x>=0&&x<items.length?x:0
 })
}
