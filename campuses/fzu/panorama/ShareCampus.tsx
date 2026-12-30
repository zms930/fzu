import React,{useRef,useState} from "react"
import {createPortal} from "react-dom"
import {QRCodeCanvas} from "qrcode.react"
import {Share2,QrCode,Copy,Download,X} from "lucide-react"
import "./share.css"

export function ShareCampus({room,party=false}:{room?:string,party?:boolean}){
 const title=React.useId()
 const label=room?"扫码邀请":"分享校园"
 const dialog=useRef<HTMLDialogElement>(null)
 const code=useRef<HTMLCanvasElement>(null)
 const field=useRef<HTMLInputElement>(null)
 const [message,report]=useState("")
 const url=new URL("./", location.href).href+(room?(party?"#party=":"#room=")+room:"")
 async function copy(){
   try{
     await navigator.clipboard.writeText(url)
     report("网址已复制，可以发给好友了")
   }catch{
     field.current?.focus()
     field.current?.select()
     report("请长按或按 Ctrl+C 复制选中的网址")
   }
 }
 function download(){
   if(!code.current)return
   const link=document.createElement("a")
   link.download=room?(party?"福大私人同游-":"福大好友赛-")+room+".png":"福州大学旗山校区-校园漫游.png"
   link.href=code.current.toDataURL("image/png")
   link.click()
   report("若浏览器未下载，请截屏保存二维码")
 }
 return <>
  <button type="button" className={room?"shareRoom":"shareCampus"} title={label} aria-label={label} onClick={()=>{report("");dialog.current?.showModal()}}>
   {room?<><QrCode size={19}/>扫码邀请</>:<><Share2/><span>分享</span></>}
  </button>
  {createPortal(<dialog ref={dialog} className="shareSheet" aria-labelledby={title} onClick={e=>{
    if(e.target===e.currentTarget){const r=e.currentTarget.getBoundingClientRect()
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.current?.close()}
  }}>
    <button className="shareExit" aria-label="关闭分享" onClick={()=>dialog.current?.close()}><X size={19}/></button>
    <small>FUZHOU UNIVERSITY　 /　 QISHAN</small>
    <h2 id={title}>{party?"私人同游":room?"好友赛 · "+room:"一起逛福大"}</h2>
    <p>{party?"登录后点「加入私人同游」，再点「加入房间」":room?"扫码后点「加入」，发车前有效":"扫码打开旗山校区 3D 全景"}</p>
    <QRCodeCanvas ref={code} value={url} size={600} level="Q" marginSize={4} fgColor="#123937" title={party?"私人同游邀请二维码":room?"好友拉力赛邀请二维码":"福州大学旗山校区首页二维码"}/>
    <input aria-label={party?"同游邀请链接":room?"房间邀请链接":"校园首页网址"} readOnly value={url} onFocus={e=>e.target.select()}/>
    <div className="shareActions">
     <button onClick={copy}><Copy size={16}/>复制网址</button>
     <button onClick={download}><Download size={16}/>保存二维码</button>
    </div>
    <div role="status">{message}</div>
  </dialog>,document.body)}
 </>
}
