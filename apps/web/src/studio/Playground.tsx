import {useState} from 'react'
import type {BoardCue,Language} from '../session'
import type {Guide} from './guide'
import {TalkButton,type VoiceProps} from './TalkButton'
import {Icon} from './Art'
import './playground.css'
import {BoardVisual} from './visuals'

type Props=VoiceProps & {
  grade:string, blocks:BoardCue[], target:string|null, speakingIndex:number|null,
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
  const [example,choose]=useState(0)
  const sample=samples[example]
  const preview=!blocks.length&&!question&&!reply&&phase!=='thinking'
  const busy=input==='holding'||input==='forwarded'||input==='submitted'
  const current=blocks.find(b=>b.ids.includes(target??''))
  const langMeta=LANGS.find(l=>l.id===lang)??LANGS[0]
  return <div className="studio field point-lesson live-page">
    <header className="live-bar">
      <a href="./" aria-label="Inkterrupt home"><Icon id="wave" size={28}/>inkterrupt.</a>
      <a href={'?page=subjects&class='+props.grade}>← Subjects</a>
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
        <TalkButton {...props} notice={guide?.paused?'Paused. Resume or hold to ask a new question.':props.notice}/>
      </section>
      <section className="live-paper" aria-label="Teaching board">
        <div className="live-tools">
          <span className="live-label">{preview?'Sample board':'Your board'}</span>
          {preview?<button onClick={()=>choose((example+1)%samples.length)}>Next example <Icon id="arrow" size={16}/></button>:
          <div>{guide&&<button onClick={props.pause}>{guide.paused?'Resume':'Pause'}</button>}
            {connected&&(phase==='thinking'||phase==='speaking'||guide)&&<button onClick={props.interrupt}>Interrupt</button>}</div>}
        </div>
        <div className="live-sheet">
          {preview?<div key={example}>
            <h2>{sample.title}</h2>
            <div className={'live-row '+sample.kind}>{sample.labels.map(label=><span key={label}>{label}</span>)}</div>
            <p>{sample.note}</p>
          </div>:<>
            {question&&<p className="live-question">{question}</p>}
            {!blocks.length&&<p>{reply|| (phase==='thinking'?'Thinking…':'Your explanation will appear here.')}</p>}
            {blocks.map(block=><BoardVisual key={block.ids[0]??block.index} block={block} target={target}
              speaking={speakingIndex===block.index} disabled={!connected||busy} point={point} check={check} lang={lang}/> )}
          </>}
        </div>
        <div className="live-foot" role="status">{preview?'Example only · Ask any school question to start your own board.':
          !active?'Session ended. Start again for a new board.':
          current?.kind==='quiz'&&target&&!target.endsWith(':0')?'Answered “'+current.labels[current.ids.indexOf(target)]+'”':
          current?.kind==='quiz'?'Choose an option, type your answer or hold the talk button.':
          current?'Pointing to “'+current.labels[current.ids.indexOf(target!)]+'” · Hold to ask about it.':
          blocks.some(b=>b.kind==='quiz')?'Choose an answer to send it, type your own or hold to speak.':
          blocks.length?'Tap any item to ask about it.':'Listen or interrupt whenever you like.'}</div>
      </section>
    </main>
    <footer>AI explanations can contain mistakes. Check important steps.</footer>
  </div>
}
