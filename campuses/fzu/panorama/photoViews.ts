import {media} from "./media"
const views:Record<string,string[][]>=media ? {
  w981986715:[["室内篮球场",media+"/gym-interior-360.jpg"]],
  w938330355:[["楼前广场",media+"/view-0546.webp"],["红色入口",media+"/view-0545.webp"],["街对面",media+"/view-0547.webp"]],
  wangshu:[["林荫步道",media+"/view-0941.webp"],["草坪",media+"/view-0942.webp"]]
} : {}

export function photoViews(id:string){
  return views[id==="wangshu-swing"?"wangshu":id]
}
export function photoTitle(id:string){
  if(id==="w981986715") return "风雨操场 · 馆内实景"
  if(id==="w938330355") return "晋江楼 · 楼外实景"
  return "望舒湖 · 湖畔实景"
}
