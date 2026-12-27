import {useCallback,useEffect,useRef,useState,type MutableRefObject} from 'react'
import {LessonScene,type LessonSceneKind} from './scenes'
import type {Language} from '../../session'
import './practice.css'

type Local=Record<Language,string>
type Params=Record<string,number>
type Lesson={
  session:string,id:string,scene:{kind:LessonSceneKind,params:Params},
  steps:{id:string,target:string,speech:Local}[],
  check:{prompt:Local,unit:string,choices:{id:string,value:number[]}[]}
}
type Transfer={params:Params,prompt:Local}
export type LessonRef={session:string,step:number,target:string,teaching:boolean}
export type PracticeControl={done?:(ref:LessonRef,checkin:boolean)=>void,ref?:LessonRef,pause?:()=>void,dictate?:(spoken:string)=>void}
type Props={onPlaying:(value:boolean)=>void,voiceReady:boolean,code:string,lang:Language,control:MutableRefObject<PracticeControl>,live:boolean,interrupt:()=>void}

async function post(path:string,body:object){
  const r=await fetch('/api/class10/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
  const data=await r.json()
  if(!r.ok)throw Error(typeof data.detail==='string'?data.detail:'Could not check that answer.')
  return data
}

export function Practice({onPlaying,voiceReady,code,lang,control,live,interrupt}:Props){
  const [lesson,load]=useState<Lesson>()
  const [error,fail]=useState('')
  const [step,move]=useState(0)
  const [focus,point]=useState('')
  const [playing,play]=useState(false)
  const [progress,setProgress]=useState(1)
  const [complete,finish]=useState(false)
  const [transfer,change]=useState<Transfer>()
  const [done,solve]=useState('')
  const [answer,write]=useState('')
  const [hint,help]=useState<Local>()
  const [busy,wait]=useState(false)
  const [silent,read]=useState(false)
  const [dictating,arm]=useState(false)
  const [heard,transcript]=useState('')
  const audio=useRef<HTMLAudioElement>(null)
  const controls=useRef<HTMLDivElement>(null)
  const [attempt,restart]=useState(0)
  const [independent,firstTry]=useState(false)
  const current=lesson?.steps[step]
  const target=focus||current?.target||''
  const [follow,setFollow]=useState<'ask'|'resume'|null>(null)
  const resumePending=useRef(false)
  const resume=()=>{resumePending.current=false;setFollow(null);point('');play(true)}
  const pause=useCallback(()=>{resumePending.current=!!audio.current&&!audio.current.paused;audio.current?.pause();play(false);setFollow(null)},[])
  useEffect(()=>{
    let active=true
    post(code+'/start',{}).then(data=>{if(active)load(data)}).catch(()=>{if(active)fail('Lesson unavailable. Please retry.')})
    return ()=>{active=false}
  },[code,attempt])
  useEffect(()=>{
    control.current={pause,done:(ref,checkin)=>{
      if(ref.session!==lesson?.session||ref.step!==step||complete||transfer)return
      if(checkin)setFollow('ask')
      else if(resumePending.current&&lang==='en'&&!silent)setFollow('resume')
      resumePending.current=false
    },dictate:dictating?(spoken:string)=>{
      arm(false)
      transcript(spoken)
      const numeric=spoken.replace(/−/g,'-').replace(/(?:minus|negative|माइनस)\s*/gi,'-')
        .replace(/(\d+)\s*(?:degrees?|डिग्री|°)/gi,'$1').replace(/\s+(?:and|और)\s+/gi,', ').replace(/[.।]$/,'')
      if(/^[+,\d.\s-]+$/.test(numeric))write(numeric)
    }:undefined,ref:lesson?{session:lesson.session,step,target,teaching:!complete&&!transfer}:undefined}
    return ()=>{control.current={}}
  },[lesson,step,target,pause,control,dictating,complete,transfer,lang,silent])
  useEffect(()=>{onPlaying(playing)},[playing,onPlaying])
  useEffect(()=>{
    if(!follow&&!playing)return
    const frame=requestAnimationFrame(()=>{
      if(!document.activeElement?.matches('input,textarea'))
        controls.current?.scrollIntoView({block:'nearest'})
    })
    return ()=>cancelAnimationFrame(frame)
  },[follow,playing])
  useEffect(()=>{if(live&&playing)pause()},[live])
  useEffect(()=>{
    if(follow!=='resume'||live||lang!=='en'||silent)return
    const timer=setTimeout(()=>{
      if(!document.hidden&&!document.activeElement?.matches('input,textarea'))resume()
      else setFollow(null)
    },2500)
    return ()=>clearTimeout(timer)
  },[follow,live,lang,silent])
  useEffect(()=>{if(!voiceReady)arm(false)},[voiceReady])
  // Keep the player mounted across language changes so a paused sentence retains its offset.
  useEffect(()=>{
    audio.current?.pause()
    play(false)
    resumePending.current=false
    setFollow(value=>value==='resume'?null:value)
    const el=audio.current
    setProgress(lang==='en'&&el?.duration&&el.currentTime ? el.currentTime/el.duration : 1)
  },[lang,pause])
  useEffect(()=>{
    const el=audio.current
    if(!playing||!el)return
    let frame=0
    function tick(){
      if(el&&el.duration)setProgress(el.currentTime/el.duration)
      frame=requestAnimationFrame(tick)
    }
    tick()
    let active=true
    el.play().catch(()=>{if(active){play(false);read(true);setProgress(1)}})
    return ()=>{active=false;cancelAnimationFrame(frame);el.pause()}
  },[playing,step])
  function reset(){
    read(false);arm(false);transcript('');pause();finish(false);move(0);point('');setProgress(1);solve('');change(undefined)
    fail('');write('');help(undefined);load(undefined);restart(n=>n+1)
  }
  if(!lesson||!current)return <div role="status">{error||'Loading lesson…'}{error&&<button onClick={reset}>Retry</button>}</div>
  const id=lesson.session
  const mirror=lesson.scene.kind==='mirror'
  const last=step===lesson.steps.length-1
  const readable=lang!=='en'||silent
  const ready=complete||!!transfer
  function next(auto=false){
    setFollow(null);point('');setProgress(1)
    if(last){finish(true);play(false);return}
    move(i=>i+1)
    if(!auto)pause()
  }
  async function grade(choice?:string){
    if(busy||done)return
    arm(false);transcript('')
    fail('')
    const parts=answer.trim().replace(/−/g,'-').replace(/°$/,'').split(/[,\s]+/)
    if(!choice&&(!parts.every(s=>/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(s))||parts.length>2)){
      fail(mirror?'Enter an angle in degrees.':'Enter numbers separated by commas.');return
    }
    wait(true)
    try{
      const result=await post('grade',{session:id,stage:transfer?'transfer':'check',...(choice?{choice}:{values:parts.map(Number)})})
      if(!result.correct){help(result.hint);return}
      help(undefined);write('');point('')
      if(result.transfer)change(result.transfer)
      else {solve(result.reason);firstTry(result.independent)}
    }catch(e){fail(e instanceof Error?e.message:'Unable to submit.')}
    finally{wait(false)}
  }
  return <div className="guided10">
    <div className="g-head"><b>{transfer?'New example':ready?'Quick check':'Step '+(step+1)+' / '+lesson.steps.length}</b>
      <button disabled={busy} onClick={reset}>Restart lesson</button></div>
    <LessonScene kind={lesson.scene.kind} params={transfer?.params??lesson.scene.params}
      target={focus||(ready?null:current.target)} progress={focus||ready?1:progress} reveal={!!done}
      onPoint={t=>{pause();if(live)interrupt();point(t)}}/>
    {focus&&<small>Selected · {focus} · Ask the tutor about this part.</small>}
    {!ready?<><p>{current.speech[lang]}</p>
      <audio key={step} ref={audio} preload="metadata" src={'/class10/'+code+'/'+step+'.wav'}
        onEnded={()=>next(true)} onError={()=>{read(true);play(false)}}/>
      {follow&&<div className="lesson-checkin" role="status">
        {follow==='resume'?<>Resuming this step shortly… <button onClick={pause}>Stay paused</button></>:<>
          <p>{{en:'Does that make sense, or should we go over it again?',hi:'समझ आया या फिर से समझाऊँ?',hinglish:'Clear हुआ या एक बार फिर समझाऊँ?'}[lang]}</p>
          <button onClick={()=>{pause();document.querySelector<HTMLInputElement>('.live-ask input')?.focus()}}>
            {{en:'Ask a follow-up',hi:'सवाल पूछें',hinglish:'एक और सवाल'}[lang]}</button>
        </>}
      </div>}
      <div className="g-buttons" ref={controls}>
        {!readable&&<button className="g-primary" onClick={()=>{
          if(playing)pause()
          else {if(live)interrupt();resume()}
        }}>{playing?'Pause lesson':audio.current?.currentTime?'Resume lesson':'Play lesson'}</button>}
        {step>0&&<button onClick={()=>{pause();point('');move(i=>i-1);setProgress(1)}}>Back</button>}
        <button onClick={()=>{pause();next()}}>{last?'Try the question':'Next step'}</button>
      </div>
      <small>{silent?'Read at your pace · Audio unavailable':readable?'Read at your pace · English audio available':'Offline English narration · Tap the diagram to pause'}</small></>:
    <><p>{(transfer??lesson.check).prompt[lang]}</p>
      {!done&&<>
        {!transfer&&<div className="g-buttons">{lesson.check.choices.map(c=><button key={c.id} disabled={busy} onClick={()=>grade(c.id)}>
          {c.value.join(', ')}{mirror?'°':''}</button>)}</div>}
        <form onSubmit={e=>{e.preventDefault();grade()}}>
          <input aria-label="Lesson answer" maxLength={60} placeholder={mirror?'Angle in degrees':'Zeros, separated by commas'} value={answer} onChange={e=>write(e.target.value)}/>
          <button className="g-primary" disabled={busy||!answer.trim()}>Check</button>
        </form></>}
      {voiceReady&&!done&&<button aria-pressed={dictating} onClick={()=>{arm(!dictating);transcript('')}}>
        {dictating?'Cancel dictation':'Speak my answer'}</button>}
      {dictating&&<small> Hold the microphone, release and check your answer before sending.</small>}
      {heard&&<p>Heard “{heard}”. Confirm the numbers above.</p>}
      <div role="status">{hint&&<p>{hint[lang]}</p>}{done&&<><b>{independent?'Correct on your first try':'Correct'}</b><p>{done}</p><a href="?page=subjects&class=10">Back to subjects →</a></>}</div>
    </>}
    {error&&<p role="alert">{error}</p>}
  </div>
}
