export const cast:{name:string,kind:string,rig:number,tempo:number}[]
export const slots:{title:string,items:{name:string,color?:number,visor?:boolean,audio?:boolean}[]}[]
export function pigment(slot:number,id:number):number
export function validLook(a:unknown):boolean
export function normalizeLook(a:unknown):number[]
