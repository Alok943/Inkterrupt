import {useEffect,useRef,useState} from 'react'
import {Icon} from './Art'
import './eclipseGuide.css'

const cues = [
  [0, 'Slide the Moon in front of the Sun.', 'चंद्र सूर्याच्या समोर आण.'],
  [2.36, 'See that bright crescent?', 'ती प्रकाशाची कोर दिसतेय?'],
  [4.12, 'That’s a partial solar eclipse.', 'हे खंडग्रास सूर्यग्रहण आहे.'],
  [6.48, 'Move the Moon a little further.', 'चंद्र थोडा पुढे सरकव.'],
  [8.22, 'Look! The Sun is completely hidden.', 'बघ, आता सूर्य पूर्ण झाकला गेला!'],
  [10.9, 'This is a total solar eclipse.', 'यालाच खग्रास सूर्यग्रहण म्हणतात.'],
] as const

function Sky({x}:{x:number}){
  const distance=Math.abs(x)
  const glow=Math.max(0,1-distance/48)
  return <svg className="e-sky" viewBox="0 0 470 286" role="img" aria-label="The Moon crossing the Sun as viewed from Earth">
    <defs>
      <radialGradient id="sunlight">
        <stop stopColor="#fffde4"/><stop offset=".77" stopColor="#ffdb79"/>
        <stop offset=".96" stopColor="#ffad41"/><stop offset="1" stopColor="#fff4bc"/>
      </radialGradient>
      <radialGradient id="sun-glow">
        <stop offset=".34" stopColor="#ffca63"/><stop offset=".41" stopColor="#ff962a" stopOpacity=".55"/>
        <stop offset=".6" stopColor="#ff6d22" stopOpacity=".14"/><stop offset="1" stopColor="#fe6b19" stopOpacity="0"/>
      </radialGradient>
      <radialGradient id="outer-corona">
        <stop offset=".34" stopColor="white"/><stop offset=".45" stopColor="#f6e8c9" stopOpacity=".46"/>
        <stop offset=".75" stopColor="#a3c5ff" stopOpacity=".09"/><stop offset="1" stopColor="#90b8f6" stopOpacity="0"/>
      </radialGradient>
      <radialGradient id="dark-moon" cx=".3" cy=".28" r=".78">
        <stop stopColor="#17243b"/><stop offset=".8" stopColor="#090f1d"/><stop offset="1" stopColor="#040811"/>
      </radialGradient>
      <filter id="granules"><feTurbulence type="fractalNoise" baseFrequency=".32" numOctaves="3" seed="3"/></filter>
      <clipPath id="sun-disc"><circle r="67"/></clipPath>
      <linearGradient id="ray"><stop stopColor="#fffbe8"/><stop offset="1" stopColor="#fff" stopOpacity="0"/></linearGradient>
    </defs>
    {Array.from({length:172},(_,i)=><circle key={i} cx={(i*137.61)%470} cy={((i+3)*(i+7)*1.07)%286} r={i%17===0?1:.48} fill="#d3e8ff" opacity={.25+i%7*.09}/>)}
    <g transform="translate(235 143)">
      <circle r="180" fill="url(#sun-glow)" opacity={1-.82*glow}/>
      <circle r="185" fill="url(#outer-corona)" opacity={glow}/>
      <g opacity={glow}>
        {Array.from({length:180},(_,i)=><path key={i} fill="url(#ray)" opacity={.05+(i%5)*.024}
          transform={'rotate('+i*2+')'} d={'M65 -3 Q92 -2 '+(94+((i*41)%39)+20*Math.cos(i/6))+' 0 Q95 1 65 3Z'}/>)}
      </g>
      <circle r="67" fill="url(#sunlight)"/>
      <g clipPath="url(#sun-disc)"><rect x="-67" y="-67" width="134" height="134" filter="url(#granules)" opacity=".19" style={{mixBlendMode:'multiply'}}/></g>
      <circle cx={x} r="71" fill="url(#dark-moon)" stroke="#8999ae" strokeWidth=".65"/>
      <circle cx={x} r="71" fill="#02050c" stroke="#fffbec" strokeWidth="1.8" opacity={glow}/>
    </g>
  </svg>
}

type Props={x:number,move:(x:number)=>void,phase:string}
export function EclipseGuide({x,move,phase}:Props){
  const ref=useRef<HTMLAudioElement>(null)
  const [playing,play]=useState(false)
  const [time,seek]=useState(0)
  const [error,fail]=useState(false)
  const [finished,end]=useState(false)
  const [wait,hold]=useState<'partial'|'total'|null>(null)
  const position=useRef(x)
  position.current=x
  const cue=cues.reduce((last,row)=>row[0]<=time?row:last,cues[0] as typeof cues[number])
  const mr=time>=6.48
  useEffect(()=>{
    const audio=ref.current!
    const hide=()=>{if(document.hidden)audio.pause()}
    document.addEventListener('visibilitychange',hide)
    let frame=0
    function sync(){
      const t=audio.currentTime, distance=Math.abs(position.current)
      const step=t>=2.30&&t<6.48&&(distance>76||distance<=4)?'partial':
        t>=8.20&&distance>4?'total':null
      if(step){
        audio.pause()
        hold(step)
        return
      }
      seek(t)
      frame=requestAnimationFrame(sync)
    }
    if(playing)sync()
    return ()=>{cancelAnimationFrame(frame);document.removeEventListener('visibilitychange',hide)}
  },[playing])
  useEffect(()=>{
    if(!wait)return
    const d=Math.abs(x)
    if(wait==='partial'?d>4&&d<=76:d<=4){
      hold(null)
      void ref.current?.play().catch(()=>fail(true))
    }
  },[x,wait])
  function toggle(){
    const audio=ref.current!
    if(wait){hold(null);return}
    if(!audio.paused){audio.pause();return}
    if(finished){audio.currentTime=0;move(-140);end(false)}
    fail(false)
    void audio.play().catch(()=>fail(true))
  }
  return <main className="e-guide">
    <div className="wrap e-spread">
      <section className="e-copy">
        <div className="e-section"><Icon id="eclipse" size={20}/> Astronomy</div>
        <h1>Solar eclipses</h1>
        <div className="e-tutor">
          <span className="e-voice"><Icon id="wave" size={22}/> Sarvam Bulbul</span>
          <span lang={mr?'mr':'en'}>{mr?'मराठी':'English'}</span>
        </div>
        <div className="e-lines" aria-live="polite">
          <p lang={mr?'mr':'en'}>{mr?cue[2]:cue[1]}</p>
          <p lang={mr?'en':'mr'}>{mr?cue[1]:cue[2]}</p>
        </div>
        <audio preload="auto" ref={ref} src="/narration/eclipse/en-mr.wav"
          onPlaying={()=>play(true)} onPause={()=>play(false)} onError={()=>fail(true)}
          onEnded={()=>{play(false);end(true);seek(13.68)}}/>
        <div className="e-controls">
          <button type="button" onClick={toggle} aria-label={playing||wait?'Pause lesson':finished?'Replay lesson':'Play lesson'}>
            {playing||wait?<svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor"><path d="M3 2h4v14H3zM11 2h4v14h-4z"/></svg>
              :<Icon id={finished?'clock':'guided'} size={23}/>}
          </button>
          <div className="e-time"><div style={{width:Math.min(100,time*100/13.68)+'%'}}/></div>
          <span>{error?'Audio unavailable':finished?'Replay':'0:'+String(Math.floor(time)).padStart(2,'0')}</span>
        </div>
      </section>
      <section className="e-view">
        <div className="e-phase" aria-live="polite">{phase}</div>
        <Sky x={x}/>
        <div className="e-slider">
          <input type="range" min="-150" max="150" step="2" value={x} aria-label="Moon position"
            aria-valuetext={phase+' '+(x===0?'centred':Math.abs(x)+' units '+(x<0?'left':'right'))}
            onChange={event=>move(Number(event.currentTarget.value))}/>
          <div>{wait==='partial'?'Cover part of the Sun':wait==='total'?'Move to the centre':'Slide the Moon'} <span aria-hidden="true">⟷</span></div>
        </div>
      </section>
    </div>
  </main>
}
