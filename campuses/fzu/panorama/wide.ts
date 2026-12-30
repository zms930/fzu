export function turned(){
  return document.body.classList.contains("sideways")
}
export function finger(e:{clientX:number,clientY:number}){
  return turned() ? {x:e.clientY,y:window.innerWidth-e.clientX} : {x:e.clientX,y:e.clientY}
}
export function bounds(el:HTMLElement){
  const r=el.getBoundingClientRect()
  return turned()?new DOMRect(r.top,window.innerWidth-r.right,r.height,r.width):r
}
