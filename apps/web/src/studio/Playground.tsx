import {Polynomials} from './curated/Polynomials'
import {Practice,type PracticeControl} from './curated/Practice'
import {DiscoveryLesson} from './curated/DiscoveryLesson'
import {useEffect,useRef,useState,type MutableRefObject} from 'react'
import type {BoardCue,Language} from '../session'
import type {Guide} from './guide'
import {TalkButton,type VoiceProps} from './TalkButton'
import {Icon} from './Art'
import './playground.css'
import './liveFit.css'
import {follow} from './follow'
import {BoardVisual} from './visuals'

export type PlaygroundProps=VoiceProps & {
  pilot?:string,control:MutableRefObject<PracticeControl>,
  askText:(text:string,more?:boolean)=>boolean, grade:string, blocks:BoardCue[], target:string|null, speakingIndex:number|null,
  lang:Language, setLang:(lang:Language)=>void, guide?:Guide,
  point:(id:string|null)=>void, check:(id:string,answer?:string)=>void, pause:()=>void, interrupt:()=>void
}

const LANGS:{id:Language,label:string,title:string}[]=[
  {id:'hinglish',label:'Hinglish',title:'Hinglish voice tutor'},
  {id:'en',label:'English',title:'English voice tutor'},
]

const samples=[
  {title:'Why do we see lightning before we hear thunder?',kind:'compare',
    labels:['Light ≈ 300,000 km/s','Sound in air ≈ 343 m/s'],
    note:'Light reaches you almost instantly. Sound takes about three seconds to travel one kilometre.'},
  {title:'How does a cloud form?',kind:'flow',
    labels:['Moist air rises','Air cools','Water vapour condenses'],
    note:'Tiny water droplets form around particles in the air. Together they make a visible cloud.'},
  {title:'How do I solve 3x + 5 = 20?',kind:'math',
    labels:['3x = 20 − 5','3x = 15','x = 5'],
    note:'Subtract 5 from both sides, then divide both sides by 3.'}
]

export function Playground(props:PlaygroundProps){
  const {blocks,target,speakingIndex,lang,setLang,guide,point,check,active,connected,question,reply,phase,input}=props
  const Lesson=props.pilot==='M10-POL-01'?Polynomials:Practice
  const [narrating,setNarrating]=useState(false)
  // ?lesson=1..3 opens the interactive Polynomials lessons. Without it the 11-topic chapter opens.
  const requested=['1','2','3'].includes(new URLSearchParams(location.search).get('lesson')??'')
  const [missing,setMissing]=useState(false)
  const discovery=props.pilot==='M10-POL-01'&&requested&&!missing
  const [pointing,setPointing]=useState('')
  const [engaged,setEngaged]=useState(false)
  // A lesson reply stays on the board until the learner goes back to the lesson.
  const [dismissed,setDismissed]=useState(false)
  // Only a new question brings it back. The end of the spoken answer must not.
  useEffect(()=>{if(props.question)setDismissed(false)},[props.question])
  useEffect(()=>{if(props.phase==='thinking')setDismissed(false)},[props.phase])
  const page=(lesson:string)=>'?topic=playground&class='+props.grade+(lang==='hinglish'?'':'&lang='+lang)+'&pilot=M10-POL-01&chapter=polynomials'+lesson
  const sheet=useRef<HTMLDivElement>(null)
  // Follow the live reply inside the board: the card being spoken, otherwise the newest words.
  useEffect(()=>{
    if(narrating||document.activeElement?.matches('input,textarea'))return
    const frame=requestAnimationFrame(()=>{
      const area=sheet.current
      if(!area)return
      const card=speakingIndex===null?undefined:area.querySelectorAll('.bv-root')[blocks.findIndex(b=>b.index===speakingIndex)]
      if(card)follow(card)
      else if(props.question||props.reply)area.scrollTop=area.scrollHeight
    })
    return ()=>cancelAnimationFrame(frame)
  },[narrating,dismissed,speakingIndex,blocks.length,props.question,props.reply])
  const [example,choose]=useState(0)
  const [draft,write]=useState('')
  const [answerId,arm]=useState<string|null>(null)
  const quiz=blocks.find(b=>b.kind==='quiz')?.ids[0]
  const answering=!!quiz&&answerId===quiz
  const sample=samples[example]
  const preview=!props.pilot&&!blocks.length&&!question&&!reply&&phase!=='thinking'
  const busy=input==='holding'||input==='forwarded'||input==='submitted'
  const current=blocks.find(b=>b.ids.includes(target??''))
  const answered=!!question||!!reply||blocks.length>0
  const replying=!!props.pilot&&!narrating&&!dismissed&&answered
  // Cards scroll to follow the voice, so the sentence being spoken stays pinned above them.
  const sentence=blocks.length?reply.trim().split(/(?<=[.!?।])\s+/).pop():''
  const langMeta=LANGS.find(l=>l.id===lang)??LANGS[0]
  return <div className={'studio field point-lesson live-page'+(props.pilot?' guided-page lesson-live':'')+(discovery?' discovery-live':'')}>
    <header className="live-bar">
      <a href="./" aria-label="Inkterrupt home"><Icon id="wave" size={28}/>inkterrupt.</a>
      {props.pilot==='M10-POL-01'?<a href="?page=course&class=10&chapter=2">← Chapter 2 topics</a>:
        <a href={'?page=subjects&class='+props.grade}>← Subjects</a>}
    </header>
    <main className="live-layout">
      <section className="live-intro">
        <div className="live-label">Class {props.grade} · {langMeta.title}</div>
        <h1>Think out loud.</h1>
        <p>Hold to ask a question. Tap a step on the board to stop me, then ask “Yeh kaise hua?”</p>
        <div className="live-langs" role="group" aria-label="Tutor language">
          {LANGS.map(opt=><button key={opt.id} type="button" aria-pressed={lang===opt.id}
            disabled={busy||(active&&!connected)} onClick={()=>setLang(opt.id)}>{opt.label}</button>)}
        </div>
        <form className="live-ask" onSubmit={e=>{
          e.preventDefault()
          if(draft.trim()&&props.askText(draft.trim())){write('');arm(null)}
        }}>
          <input aria-label="Ask a question" placeholder="Ask a new question…" value={draft}
            maxLength={400} onChange={e=>write(e.target.value)}/>
          <button disabled={busy||!draft.trim()||!props.ready||(active&&!connected)}>Ask</button>
        </form>
        {connected&&blocks.length>0&&<div className="live-turn">
          {!props.pilot&&<button disabled={busy} onClick={()=>{arm(null);props.askText('',true)}}>Continue</button>}
          {quiz&&!props.enableMic&&<button disabled={busy} aria-pressed={answering}
            onClick={()=>arm(answering?null:quiz)}>{answering?'Cancel spoken answer':'Answer by voice'}</button>}
        </div>}
        <TalkButton {...props} lessonPlaying={narrating} lessonEngaged={engaged}
          pauseLesson={props.pilot?()=>props.control.current.pause?.():undefined} answering={answering} press={()=>{
          const started=props.press(answering?quiz:undefined)
          if(started)arm(null)
          return started
        }} notice={guide?.paused?'Paused. Resume or hold to ask a new question.':props.notice}/>
      </section>
      <section className="live-paper" aria-label="Teaching board">
        <div className="live-tools">
          <span className="live-label">{preview?'Sample board':'Your board'}</span>
          {props.pilot==='M10-POL-01'&&!missing&&<a href={page(discovery?'':'&lesson=1')}>{discovery?'All 11 topics':'3 graph lessons'}</a>}
          {preview?<button onClick={()=>choose((example+1)%samples.length)}>Next example <Icon id="arrow" size={16}/></button>:
          <div>{guide&&<button onClick={props.pause}>{guide.paused?'Resume':'Pause'}</button>}
            {connected&&(phase==='thinking'||phase==='speaking'||guide)&&<button onClick={props.interrupt}>Interrupt</button>}</div>}
        </div>
        {props.pilot&&<div className="live-lesson">
          {discovery?<DiscoveryLesson lang={lang} control={props.control} live={phase==='speaking'||phase==='thinking'||busy}
            replying={replying} interrupt={()=>{if(phase==='speaking'||phase==='thinking')props.interrupt()}} ask={props.askText}
            onPlaying={setNarrating} onEngaged={setEngaged} onResume={()=>setDismissed(true)}
            onPointing={setPointing} onMissing={()=>setMissing(true)}/>:
          <Lesson ask={props.askText} voice={props.teacher.toLowerCase()} onPlaying={setNarrating} voiceReady={connected&&!props.enableMic} code={props.pilot} lang={lang} control={props.control}
            live={phase==='speaking'||phase==='thinking'||busy} interrupt={props.interrupt}/>}
        </div>}
        <div ref={sheet} className="live-sheet" hidden={!!props.pilot&&!replying}>
          {(replying||!!sentence)&&<div className={replying?'sheet-head':'sheet-head sheet-caption-only'}>
            {sentence&&<p className="live-caption">{sentence}</p>}
            {replying&&<button type="button" className="sheet-close" onClick={()=>setDismissed(true)}>Hide reply</button>}
          </div>}
          {preview?<div key={example}>
            <h2>{sample.title}</h2>
            <div className={'live-row '+sample.kind}>{sample.labels.map(label=><span key={label}>{label}</span>)}</div>
            <p>{sample.note}</p>
          </div>:<>
            {question&&<p className="live-question">{question}</p>}
            {!blocks.length&&(!props.pilot||question||reply)&&<p>{reply|| (phase==='thinking'?'Thinking…':'Your explanation will appear here.')}</p>}
            {blocks.map(block=><BoardVisual key={block.ids[0]??block.index} block={block} target={target}
              speaking={speakingIndex===block.index} disabled={!connected||busy} point={point} check={(id,a)=>{arm(null);check(id,a)}} lang={lang}/> )}
          </>}
        </div>
        <div className="live-foot" role="status">{discovery&&pointing&&!current?'Pointing to “'+pointing.replace(/\.$/,'')+'” · '+(active?'Hold to ask about it.':'Start the microphone or type to ask.'):
          props.pilot&&!active?'Lesson ready · Live tutor optional.':preview?'Example only · Ask any school question to start your own board.':
          !active?'Session ended. Start again for a new board.':
          current?.kind==='quiz'&&target&&!target.endsWith(':0')?'Answered “'+current.labels[current.ids.indexOf(target)]+'”':
          current?.kind==='quiz'?'Choose an option, type your answer or hold the talk button.':
          current?'Pointing to “'+current.labels[current.ids.indexOf(target!)]+'” · Hold to ask about it.':
          blocks.some(b=>b.kind==='quiz')?'Tap to send an answer, type it or select Answer by voice.':
          blocks.length?'Tap any item to ask about it.':'Listen or interrupt whenever you like.'}</div>
      </section>
    </main>
    <footer>AI explanations can contain mistakes. Check important steps.</footer>
  </div>
}
