import {useCallback,useEffect,useRef,useState} from 'react'

// Plays one lesson sentence: the cached narration clip when there is one, otherwise the caption
// alone for a reading time. It never calls a speech provider and never uses a device voice.
export type Spoken={key:number,line:{say:string,audio?:string}}
const GAP=600
export const readingTime=(text:string)=>Math.min(12000,Math.max(3500,1800+text.split(/\s+/).length*380))

export function usePlayback(utter:Spoken|null,running:boolean,muted:boolean,onEnd:()=>void,onBlocked:()=>void){
  const audio=useRef<HTMLAudioElement|null>(null)
  const state=useRef({elapsed:0,tail:0,narrated:false,over:false})
  const callbacks=useRef({onEnd,onBlocked})
  callbacks.current={onEnd,onBlocked}
  const [at,setAt]=useState({key:-1,progress:0,over:false,narrated:false})
  const key=utter?.key??-1

  useEffect(()=>{
    const player=audio.current??=new Audio()
    const clip=muted?undefined:utter?.line.audio
    player.pause()
    state.current={elapsed:0,tail:0,narrated:!!clip,over:false}
    player.onerror=()=>{state.current.narrated=false;setAt(a=>({...a,narrated:false}))}
    if(clip){player.src=clip;player.load()}else player.removeAttribute('src')
    setAt({key,progress:0,over:false,narrated:!!clip})
    return ()=>{player.onerror=null}
  },[key,muted])

  useEffect(()=>{
    const player=audio.current
    if(!utter||!running||!player||state.current.over)return
    let current=true,frame=0,last=performance.now()
    // A paused clip keeps its position, so play() carries on from the same sample.
    if(state.current.narrated&&!player.ended)void player.play().catch(error=>{
      if(current&&error?.name==='NotAllowedError')callbacks.current.onBlocked()
    })
    const tick=(now:number)=>{
      const s=state.current,gone=Math.max(0,now-last)
      last=now
      let progress=0,finished=false
      if(s.narrated){
        finished=player.ended
        progress=finished?1:player.duration?player.currentTime/player.duration:0
      }else{
        const total=readingTime(utter.line.say)
        s.elapsed=Math.min(total,s.elapsed+gone)
        progress=s.elapsed/total
        finished=s.elapsed>=total
      }
      if(finished)s.tail+=gone
      if(s.tail>=GAP){
        s.over=true
        setAt({key,progress:1,over:true,narrated:s.narrated})
        callbacks.current.onEnd()
        return
      }
      setAt({key,progress,over:false,narrated:s.narrated})
      frame=requestAnimationFrame(tick)
    }
    frame=requestAnimationFrame(tick)
    return ()=>{current=false;cancelAnimationFrame(frame);player.pause()}
  },[key,running,muted])

  useEffect(()=>()=>{audio.current?.pause()},[])
  // Stops the sound in the same tick as the learner's action, before React re-renders.
  const silence=useCallback(()=>audio.current?.pause(),[])
  const current=at.key===key
  return {progress:current?at.progress:0,over:current&&at.over,narrated:current&&at.narrated,silence}
}
