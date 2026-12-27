import {useState} from 'react'
import {Icon} from './Art'
import {EclipseGuide} from './EclipseGuide'

export function Eclipse(){
  const [x,move]=useState(-140)
  const [answer,choose]=useState('')
  const phase=Math.abs(x)<=4?'Total eclipse':Math.abs(x)<116?'Partial eclipse':'No eclipse'
  if(new URLSearchParams(location.search).get('guide')==='bilingual'){
    return <EclipseGuide x={x} move={move} phase={phase}/>
  }
  const total=phase==='Total eclipse'
  const correct=answer==='The Moon'
  return <main className="eclipse-lab wrap">
    <div className="label"><Icon id="eclipse"/> Astronomy</div>
    <h1>Can you hide the Sun?</h1>
    <p>Move the Moon across the sky until it covers the Sun completely.</p>
    <div className="sim">
      <svg viewBox="0 0 440 174" role="img" aria-label={phase+' as seen from Earth'}>
        <defs>
          <radialGradient id="sun"><stop stopColor="#fffecc"/><stop offset=".85" stopColor="#ffcf48"/><stop offset="1" stopColor="#ff9d31"/></radialGradient>
          <radialGradient id="halo"><stop stopColor="#ffc142"/><stop offset=".56" stopColor="#ffab39"/><stop offset="1" stopColor="#ff9934" stopOpacity="0"/></radialGradient>
        </defs>
        {Array.from({length:95},(_,i)=><circle key={i} cx={(i*137)%440} cy={(i*i*17)%173} r={i%3===0?1:.6} fill="#cbdeff" opacity=".7"/>)}
        <circle cx="220" cy="87" r="88" fill="url(#halo)"/>
        <circle cx="220" cy="87" r="56" fill="url(#sun)"/>
        <circle cx={220+x} cy="87" r="60" fill="#10121f" stroke="#414355"/>
      </svg>
      <div aria-live="polite">{phase}</div>
      <input type="range" min="-150" max="150" step="2" value={x} aria-label="Moon position" aria-valuetext={phase+', '+(x===0?'centre':Math.abs(x)+' units '+(x<0?'left':'right'))}
        onChange={event=>{move(Number(event.target.value));choose('')}}/>
    </div>
    <small>View from Earth · Simplified model</small>
    {total?<div className="quiz">
      <h2>What comes between Earth and the Sun?</h2>
      <div className="subjects">{['The Moon','A cloud','Another planet'].map(option=>
        <button key={option} aria-pressed={option===answer} onClick={()=>choose(option)}>{option}</button>)}</div>
      {answer&&<p role="status">{correct?'Exactly. The Moon blocks the Sun’s bright face and casts a shadow on Earth. Only observers in the darkest part see a total eclipse.':answer==='A cloud'?'Clouds can hide the Sun on a cloudy day. Which object did you move in space?':'No other planet moved in this model. Which object orbits Earth?'}</p>}
    </div>:<p role="status">{x<0?'Slide right':'Slide left'} to line up the two discs.</p>}
    <div className="actions"><button className="action" onClick={()=>{move(-140);choose('')}}>Reset</button>
      <a className="action solid" href="?page=lessons">All lessons <Icon id="arrow"/></a></div>
  </main>
}
