export const actions={wave:"👋 嗨，同学",heart:"♥ 比心",cheer:"✦ 加油呀",join:"一起走吧"}
export type Action=keyof typeof actions
export function poseArm(action:Action|undefined,i:number,t:number){
  if(!action)return 0
  const sign=i?1:-1
  if(action==="wave")return i?2.32+.47*Math.sin(t*.014):0
  if(action==="join")return i?1.45+.42*Math.sin(t*.011):0
  if(action==="heart")return sign*(2.9+.13*Math.sin(t*.008))
  return sign*(2.07+.53*Math.sin(t*.014))
}
