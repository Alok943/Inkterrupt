import {lazy, Suspense} from 'react'
import {Icon} from '../Art'
import '../course/course.css'
import {TOPICS} from './chem/topics'

const OhmsLaw = lazy(() => import('./OhmsLaw'))
const Reflection = lazy(() => import('./Reflection'))
const Refraction = lazy(() => import('./Refraction'))
const Chemistry = lazy(() => import('./chem/Chemistry'))
const contents = '?page=science&class=10'

export function Science() {
  if(new URLSearchParams(location.search).get('electricity')==='ohms-law'){
    document.title='Ohm’s law · Inkterrupt'
    return <Suspense fallback={<p role="status">Opening lesson…</p>}>
      <OhmsLaw onBack={()=>location.assign(contents)}/>
    </Suspense>
  }
  const topic = new URLSearchParams(location.search).get('light')
  const Lesson = topic === 'reflection' ? Reflection : topic === 'refraction' ? Refraction : null
  document.title = (Lesson ? topic === 'reflection' ? 'Reflection' : 'Refraction' : 'Class 10 Science') + ' · Inkterrupt'
  const chapter = Number(new URLSearchParams(location.search).get('chem'))
  if (TOPICS[chapter-1]) {
    document.title = TOPICS[chapter-1][0] + ' · Inkterrupt'
    return <Suspense fallback={<p role="status">Opening lesson…</p>}>
      <Chemistry n={chapter} onBack={() => location.assign(contents)} onOpen={n => location.assign(contents+'&chem='+n)}/>
    </Suspense>
  }
  if (Lesson) return <Suspense fallback={<p role="status">Opening lesson…</p>}>
    <Lesson onBack={() => location.assign(contents)}/>
  </Suspense>
  return <div className="course-contents">
    <header>
      <a href="./"><Icon id="wave" size={24}/>inkterrupt.</a>
      <a href="?page=subjects&class=10">← Subjects</a>
    </header>
    <main>
      <nav aria-label="Where you are">Class 10 Science</nav>
      <h1>Electricity</h1>
      <a className="cc-card" href={contents+'&electricity=ohms-law'}>
        <small>Interactive lab · Hinglish audio</small><b>Ohm’s law and resistance</b>
        <span>Change the voltage, plot the readings and test your prediction.</span><i>Open lab →</i>
      </a>
      <h1>Light</h1>
      <a className="cc-card" href={contents+'&light=reflection'}>
        <small>01 · Reflection</small><b>Where will the ray bounce?</b>
        <span>Turn a light beam and predict its path across a plane mirror.</span><i>Explore reflection →</i>
      </a>
      <a className="cc-card" href={contents+'&light=refraction'}>
        <small>02 · Refraction</small><b>Why does the beam shift?</b>
        <span>Trace light through glass and measure how far it moves sideways.</span><i>Explore refraction →</i>
      </a>
      <h1 style={{marginTop:36}}>Chemical reactions and equations</h1>
      {TOPICS.map(([title, section], i) => <a className="cc-row" key={title} href={contents+'&chem='+(i+1)}><b>{i+1}. {title}{i===2?' · Audio':''}</b><span style={{whiteSpace:'nowrap'}}>{section}</span></a>)}
      <h1 style={{marginTop:36}}>Practise with the tutor</h1>
      <a className="cc-row" href="?topic=playground&class=10&pilot=S10-OPT-01"><b>Live tutor</b><span>Practise mirror angles →</span></a>
    </main>
  </div>
}
