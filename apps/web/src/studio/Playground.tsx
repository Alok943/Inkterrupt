import {Polynomials} from './curated/Polynomials'
import {Practice,type PracticeControl} from './curated/Practice'
import {useEffect,useRef,useState,type MutableRefObject} from 'react'
import type {BoardCue,Language} from '../session'
import type {Guide} from './guide'
import {TalkButton,type VoiceProps} from './TalkButton'
import {Icon} from './Art'
import './playground.css'
import {BoardVisual} from './visuals'

type Props=VoiceProps & {
  pilot?:string,control:MutableRefObject<PracticeControl>,
  askText:(text:string,more?:boolean)=>boolean, grade:string, blocks:BoardCue[], target:string|null, speakingIndex:number|null,
  lang:Language, setLang:(lang:Language)=>void, guide?:Guide,
  point:(id:string|null)=>void, check:(id:string,answer?:string)=>void, pause:()=>void, interrupt:()=>void
}

const LANGS:{id:Language,label:string,title:string}[]=[
  {id:'hinglish',label:'Hinglish',title:'Hinglish voice tutor'},
  {id:'en',label:'English',title:'English voice tutor'},
  {id:'hi',label:'हिन्दी',title:'Hindi voice tutor'},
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

export function Playground(props:Props){
  const {blocks,target,speakingIndex,lang,setLang,guide,point,check,active,connected,question,reply,phase,input}=props
  const Lesson=props.pilot==='M10-POL-01'?Polynomials:Practice
  const [narrating,setNarrating]=useState(false)
  const sheet=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    if(!props.pilot||narrating||speakingIndex===null||document.activeElement?.matches('input,textarea'))return
    const card=sheet.current?.querySelectorAll('.bv-root')[blocks.findIndex(b=>b.index===speakingIndex)]
    card?.scrollIntoView({block:'nearest'})
  },[props.pilot,narrating,speakingIndex,blocks.length])
  const [example,choose]=useState(0)
  const [draft,write]=useState('')
  const [answerId,arm]=useState<string|null>(null)
  const quiz=blocks.find(b=>b.kind==='quiz')?.ids[0]
  const answering=!!quiz&&answerId===quiz
  const sample=samples[example]
  const preview=!props.pilot&&!blocks.length&&!question&&!reply&&phase!=='thinking'
  const busy=input==='holding'||input==='forwarded'||input==='submitted'
  const current=blocks.find(b=>b.ids.includes(target??''))
  const langMeta=LANGS.find(l=>l.id===lang)??LANGS[0]
  return <div className={'studio field point-lesson live-page'+(props.pilot?' guided-page':'')}>
    <header className="live-bar">
      <a href="./" aria-label="Inkterrupt home"><Icon id="wave" size={28}/>inkterrupt.</a>
      <a href={'?page=subjects&class='+props.grade}>← Subjects</a>
    </header>
    <main className="live-layout">
      <section className="live-intro">
        <div className="live-label">Class {props.grade} · {langMeta.title}</div>
        <h1>{props.pilot==='S10-OPT-01'?'Angles of reflection':props.pilot?'Polynomials':'Think out loud.'}</h1>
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
        <TalkButton {...props} lessonPlaying={narrating}
          pauseLesson={props.pilot?()=>props.control.current.pause?.():undefined} answering={answering} press={()=>{
          const started=props.press(answering?quiz:undefined)
          if(started)arm(null)
          return started
        }} notice={guide?.paused?'Paused. Resume or hold to ask a new question.':props.notice}/>
      </section>
      <section className="live-paper" aria-label="Teaching board">
        <div className="live-tools">
          <span className="live-label">{preview?'Sample board':'Your board'}</span>
          {preview?<button onClick={()=>choose((example+1)%samples.length)}>Next example <Icon id="arrow" size={16}/></button>:
          <div>{guide&&<button onClick={props.pause}>{guide.paused?'Resume':'Pause'}</button>}
            {connected&&(phase==='thinking'||phase==='speaking'||guide)&&<button onClick={props.interrupt}>Interrupt</button>}</div>}
        </div>
        {props.pilot&&<Lesson ask={props.askText} voice={props.teacher.toLowerCase()} onPlaying={setNarrating} voiceReady={connected&&!props.enableMic} code={props.pilot} lang={lang} control={props.control}
          live={phase==='speaking'||phase==='thinking'||busy} interrupt={props.interrupt}/>}
        <div ref={sheet} className="live-sheet" hidden={!!props.pilot&&(narrating||(!question&&!reply&&!blocks.length))}>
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
        <div className="live-foot" role="status">{props.pilot&&!active?'Lesson ready · Live tutor optional.':preview?'Example only · Ask any school question to start your own board.':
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
