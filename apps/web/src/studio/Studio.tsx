import {useEffect,useRef,useState,type ReactNode} from 'react'
import {Emblem,Friends,Icon,Spark} from './Art'
import {Eclipse} from './Eclipse'
import './studio.css'
import './directions.css'
import './responsive.css'
import './lessonTheme.css'

const styles={
  field:['Field Notes','Illustrated journal'],
  orbit:['Orbit','Space observatory'],
  play:['Playground','Bold and playful']
}
type Theme=keyof typeof styles
const themes=Object.keys(styles) as Theme[]
const params=new URLSearchParams(location.search)
const paths={home:'./',lessons:'?page=lessons',saved:'?page=saved',tutor:'?topic=open'}
type Page=keyof typeof paths | 'activity'
const recorded={
  electricity:'?page=science&class=10&electricity=ohms-law',
  balancing:'?page=science&class=10&chem=3',
  story:'?page=english&class=10&part=1'
}
const activities=[
  {id:'mixtures',subject:'Chemistry',title:'Separating mixtures',type:'Experiment',time:3,art:0},
  {id:'eclipse',subject:'Astronomy',title:'Solar eclipses',type:'Simulation',time:2,art:1},
  {id:'motion',subject:'Physics',title:'Motion graphs',type:'Prediction',time:null,art:2},
  {id:'guided',subject:'Physics',title:'A guided ride',type:'Narrated lesson',time:5,art:3},
  {id:'draw',subject:'Physics',title:'Draw her ride',type:'Graph practice',time:3,art:4},
  {id:'electricity',subject:'Physics',title:'Ohm’s law',type:'Narrated experiment',time:null,art:2},
  {id:'balancing',subject:'Chemistry',title:'Balancing equations',type:'Narrated experiment',time:null,art:0},
  {id:'story',subject:'English',title:'A Letter to God',type:'Narrated story',time:null,art:3},
] as const
type Activity=typeof activities[number]

function read(key:string){
  try{return localStorage.getItem('inkterrupt.'+key)}catch{return null}
}

const landing=!params.has('lesson')&&!params.has('topic')&&(!params.has('page')||params.get('page')==='preview')
function initialTheme():Theme{
  const current=new URLSearchParams(location.search)
  if(landing&&!current.has('theme'))return 'field'
  const value=current.get('theme')??read('theme')
  return themes.find(t=>t===value)??'field'
}

function ThemePicker({theme,change}:{theme:Theme,change:(t:Theme)=>void}){
  const [open,set]=useState(false)
  const box=useRef<HTMLDivElement>(null)
  const trigger=useRef<HTMLButtonElement>(null)
  useEffect(()=>{
    if(!open) return
    function outside(e:PointerEvent){
      if(!box.current?.contains(e.target as Node))set(false)
    }
    document.addEventListener('pointerdown',outside)
    return ()=>document.removeEventListener('pointerdown',outside)
  },[open])
  return <div className="picker" ref={box} onKeyDown={event=>{
    if(event.key==='Escape'){set(false);trigger.current?.focus()}
  }} onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))set(false)}}>
    <button className="pick" ref={trigger} onClick={()=>set(!open)} aria-expanded={open} aria-label={'Themes, current theme '+styles[theme][0]}>
      <Icon id="palette"/>Themes<Icon id="down" size={15}/>
    </button>
    {open&&<div className="choices" role="group" aria-label="Choose a theme">
      {themes.map(t=><button key={t} onClick={()=>{change(t);set(false);trigger.current?.focus()}} aria-pressed={theme===t}>
        <span className={'sample '+t}/><span>{styles[t][0]}<small>{styles[t][1]}</small></span>
        {theme===t&&<Icon id="check"/>}
      </button>)}
    </div>}
  </div>
}

function Hero({theme}:{theme:Theme}){
  const field=theme==='field', space=theme==='orbit'
  return <section className="welcome">
    <div className="wrap cover">
      {field?<img className="engraving" fetchPriority="high" src="/art/field.webp" alt=""/>:space?<div className="astronaut"/>:<Friends/>}
      <div className="intro">
        <div className="kicker">{field?<Spark/>:space?<i/>:<Icon id="mixtures"/>}
          {space?'Science lab  /  01':'Interactive science'}
        </div>
        <h1>{field?'Follow your':space?'Explore the':'What if you'}<br/>
          <em>{field?'curiosity.':space?'unknown.':'tried it?'}
            {!space&&<svg viewBox="0 0 345 20" preserveAspectRatio="none" aria-hidden="true">
              <path d="M3 16Q143 -6 340 12Q192 3 57 15Q207 2 303 16" stroke="currentColor" strokeWidth="3" fill="none" strokeLinecap="round"/>
            </svg>}
          </em>
        </h1>
        <p>Point to the diagram and interrupt your tutor with a question in Hinglish.</p>
        <div className="actions">
          <a className="action solid lesson" href="?page=subjects">Start learning <Icon id="arrow" size={21}/></a>
          <a className="action" href={paths.tutor}><Icon id="wave" size={19}/>Ask a tutor</a>
        </div>
      </div>
    </div>
  </section>
}

function LessonCard({item,saved,toggle}:{item:Activity,saved:boolean,toggle:()=>void}){
  return <article className={'entry art-'+item.art}>
    <a href={item.id in recorded?recorded[item.id as keyof typeof recorded]:'?lesson='+item.id}>
      <div className="spot" aria-hidden="true"><Icon id={item.id} size={54}/></div>
      <div className="label"><Icon id={item.id} size={16}/>{item.subject}</div>
      <h3>{item.title}</h3>
      <div className="duration">{item.time?<><Icon id="clock" size={15}/>{item.time} min</>:<><Icon id="wave" size={15}/> Hinglish</>} <i/> {item.type}</div>
      <span className="launch"><Icon id="diagonal" size={19}/></span>
    </a>
    <button className="save" aria-pressed={saved} aria-label={'Save '+item.title}
      title={saved?'Remove from saved':'Save lesson'} onClick={toggle}><Icon id="saved" size={20}/></button>
  </article>
}

function bookmarks(){
  return new Set((read('saved')??'').split(',').filter(Boolean))
}

function Collection({page,theme}:{page:'home'|'lessons'|'saved',theme:Theme}){
  const [saved,setSaved]=useState(bookmarks)
  useEffect(()=>{
    const refresh=()=>setSaved(bookmarks())
    window.addEventListener('pageshow',refresh)
    window.addEventListener('storage',refresh)
    return ()=>{
      window.removeEventListener('pageshow',refresh)
      window.removeEventListener('storage',refresh)
    }
  },[])
  const [subject,filter]=useState('All')
  const [warning,warn]=useState(false)
  const home=page==='home', shelf=page==='saved'
  const list=home?activities.slice(0,3):activities.filter(item=>shelf?saved.has(item.id):subject==='All'||item.subject===subject)
  function toggle(id:string){
    const next=new Set(saved)
    if(next.has(id))next.delete(id)
    else next.add(id)
    setSaved(next)
    try{localStorage.setItem('inkterrupt.saved',[...next].join(','))}catch{warn(true)}
  }
  return <main>
    {home&&<Hero theme={theme}/>}
    <section className={'wrap collection'+(home?' featured':' library')}>
      {home?<div className="section-title">
        <h2>{theme==='orbit'?'Missions':theme==='play'?'Pick a challenge':'Featured lessons'}</h2>
        <a href={paths.lessons}>All lessons <Icon id="arrow" size={18}/></a>
      </div>:<>
        <h1>{shelf?'Saved lessons':'All lessons'}</h1>
        {shelf?<p>Bookmarks are stored in this browser.</p>:<div className="subjects" role="group" aria-label="Filter by subject">
          {['All',...new Set(activities.map(item=>item.subject))].map(name=><button key={name}
            aria-pressed={name===subject} onClick={()=>filter(name)}>{name}</button>)}
        </div>}
      </>}
      {warning&&<p role="alert">Browser storage is unavailable. Bookmarks will only last on this page.</p>}
      {!list.length&&<div className="empty"><Icon id="saved" size={34}/><h2>Keep a lesson for later</h2>
        <p>Use the bookmark on any lesson to find it here.</p><a className="action solid" href={paths.lessons}>Browse lessons <Icon id="arrow"/></a></div>}
      <div className="entries">{list.map(item=><LessonCard key={item.id} item={item} saved={saved.has(item.id)} toggle={()=>toggle(item.id)}/>)}</div>
    </section>
  </main>
}

export function Studio({children,embedded=false}:{children?:ReactNode,embedded?:boolean}){
  const [theme,update]=useState(initialTheme)
  const page:Page=activities.some(item=>item.id===params.get('lesson'))?'activity':['open','motion'].includes(params.get('topic')??'')?'tutor':
    params.get('page')==='lessons'?'lessons':params.get('page')==='saved'?'saved':'home'
  function change(t:Theme){
    update(t)
    const url=new URL(location.href)
    url.searchParams.set('theme',t)
    history.replaceState(null,'',url)
    try{localStorage.setItem('inkterrupt.theme',t)}catch{/* Theme still works on this page. */}
  }
  useEffect(()=>{
    if(params.has('theme'))change(theme)
    else if(landing){try{localStorage.setItem('inkterrupt.theme','field')}catch{/* Storage may be blocked. */}}
    const refresh=()=>update(initialTheme())
    window.addEventListener('pageshow',refresh)
    return ()=>window.removeEventListener('pageshow',refresh)
  },[])
  const lesson=params.get('lesson')
  const title=activities.find(item=>item.id===lesson)?.title??
    ({home:'Interactive science',lessons:'All lessons',saved:'Saved lessons',tutor:'Voice tutor',activity:'Lesson'})[page]
  useEffect(()=>{if(!embedded)document.title=title+' · Inkterrupt'},[title,embedded])
  const homeURL=theme==='play'||theme==='orbit'?'?theme='+theme:paths.home
  const compact=embedded||page==='activity'||page==='tutor'
  return <div className={'studio '+theme+(compact?' studying':'')+(embedded?' embedded':'')}>
    <header className="mast">
      <div className="wrap bar">
        <a className="wordmark" href={homeURL} aria-label="Inkterrupt home"><Emblem/>Inkterrupt</a>
        <nav aria-label="Main">
          {(['home','lessons','saved','tutor'] as const).map(id=>
            <a key={id} href={id==='home'?homeURL:paths[id]} aria-current={(embedded?'lessons':page)===id?'page':undefined}>
              {id==='tutor'&&<Icon id="wave" size={17}/>}
              {{home:'Home',lessons:'Lessons',saved:'Saved',tutor:'Voice tutor'}[id]}
            </a>)}
        </nav>
        <ThemePicker theme={theme} change={change}/>
      </div>
    </header>
    {embedded?children:page==='tutor'||page==='activity'?lesson==='eclipse'?<Eclipse/>:children:
      <Collection page={page} theme={theme}/>}
  </div>
}
