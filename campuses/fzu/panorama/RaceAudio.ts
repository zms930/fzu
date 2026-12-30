import type { Phase } from './race'

export function audioEnabled(){
  try{return localStorage.getItem('fzu:sound')!=='off'}catch{return true}
}

// One context per race screen. Never block the simulation on an audio promise.
export function raceAudio(){
  let ctx:AudioContext|undefined,master:GainNode
  let enabled=audioEnabled()
  let phase:Phase='ready',total=0,combo=0,bonus='',misses=0,last=-1
  const playing=()=>enabled&&!document.hidden&&phase==='play'
  function mix(){
    if(!ctx||ctx.state==='closed')return
    const now=ctx.currentTime
    master.gain.setTargetAtTime(enabled&&!document.hidden?1:0,now,.008)
  }
  function unlock(){
    if(!enabled)return
    try{
      if(!ctx){
        const ac=ctx=new AudioContext()
        master=ac.createGain();master.connect(ac.destination)
        document.addEventListener('visibilitychange',mix)
      }
      if(ctx.state==='suspended')void ctx.resume().catch(()=>{})
    }catch{ /* Silent play remains available on older mobile browsers. */ }
  }
  // Short pitch sweeps give feedback during a race.
  function fx(from:number,to:number,len:number,gain:number,delay=0,wave:OscillatorType='sine'){
    if(!ctx||!enabled||document.hidden||ctx.state==='closed')return
    const t=ctx.currentTime+delay,tone=ctx.createOscillator(),env=ctx.createGain()
    tone.type=wave;tone.frequency.setValueAtTime(from,t);tone.frequency.exponentialRampToValueAtTime(to,t+len)
    env.gain.setValueAtTime(.0001,t);env.gain.exponentialRampToValueAtTime(gain,t+.009)
    env.gain.exponentialRampToValueAtTime(.0001,t+len)
    tone.connect(env);env.connect(master);tone.start(t);tone.stop(t+len+.01)
  }
  return {
    unlock,
    set(on:boolean){
      enabled=on
      try{localStorage.setItem('fzu:sound',on?'on':'off')}catch{}
      if(on){unlock();fx(470,810,.16,.084)}
      mix()
    },
    input(k:string){
      if(!playing())return
      if(k==='up')fx(250,735,.25,.081)
      if(k==='down')fx(380,91,.19,.085,0,'triangle')
      if(k==='left'||k==='right')fx(163,84,.105,.064)
    },
    sync(p:Phase,c:number,streak:number,power:string,miss:number){
      if(phase!==p){
        const old=phase;phase=p;mix()
        if(p==='caught'||p==='play'&&old!=='pause')fx(185,48,.36,.16,0,'triangle')
        if(p==='finish')fx(352,1160,.56,.125)
      }
      if(playing()){
        if(miss>misses)fx(169,48,.32,.145,0,'triangle')
        else if(power&&power!==bonus&&power!=='准备着陆'&&power!=='着陆保护'){
          fx(196,1190,.54,.1,0,'triangle');fx(425,1480,.36,.06,.075)
        }else if(streak>combo)fx(710,1500,.32,.085)
        else if(c>total&&ctx&&ctx.currentTime-last>.095){
          last=ctx.currentTime;fx(1240,1390,.125,.05);fx(2350,2220,.085,.019)
        }
      }
      total=c;combo=streak;bonus=power;misses=miss
    },
    dispose(){
      document.removeEventListener('visibilitychange',mix)
      if(ctx)void ctx.close().catch(()=>{})
      ctx=undefined
    }
  }
}

