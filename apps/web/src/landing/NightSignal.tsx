import {picks} from '../studio/Showcase'
import {Icon} from '../studio/Art'
import {useEffect, useRef, useState} from 'react'
import {subjectCatalog, cbseCurriculum, type Grade, type Practice} from './subjects'
import './nightSignal.css'

function Wordmark(){
  return <span className="night-wordmark">
    <span className="night-mark" aria-hidden="true"><i/><i/><i/><i/><i/></span>
    <span>inkterrupt<span className="night-dot">.</span></span>
  </span>
}

export function NightHome(){
  return <div className="night-signal">
    <header className="night-wrap night-header"><Wordmark/></header>
    <main className="night-wrap night-landing">
      <section className="night-copy" aria-labelledby="night-headline">
        <p className="night-kicker">Classes 10 &amp; 11 · Hinglish voice tutor</p>
        <h1 id="night-headline">A tutor you can <span>interrupt.</span></h1>
        <p className="night-intro">Ask out loud. Stop the explanation the moment you get stuck. Point to the diagram and ask “Yeh kya hai?”</p>
        <a className="night-start" href="?page=subjects">Start learning <span aria-hidden="true">→</span></a>
      </section>
      <picture className="night-art">
        <source media="(max-width: 680px)" srcSet="/art/night-subjects-compact.png" width="1254" height="1254"/>
        <img src="/art/night-subjects-wide.png" fetchPriority="high" width="2172" height="724"
          alt="Geometry tools, an open book, a glass sphere, a globe, coins, a microchip and a paintbrush joined by a red light trail."/>
      </picture>
    </main>
  </div>
}

const lessons = [
  ['eclipse', 'Solar eclipses', 'Move the Moon to cover the Sun.', 'gold'],
  ['mixtures', 'Separating mixtures', 'Predict what passes through the filter.', 'mint'],
  ['draw', 'Motion graphs', 'Draw the ride, including the stop.', 'lavender'],
] as const

function LearningChoices({grade}:{grade:Grade}){
  return <div className="night-choices">
    <section className="night-voice">
      <p className="night-kicker"><Icon id="wave"/> Hinglish voice tutor</p>
      <h2>“Why does the Moon look as big as the Sun?”</h2>
      <p>Ask your own question. Want a simpler explanation? Hold the talk button to interrupt and ask for an example.</p>
      <a className="night-start" href={`?topic=playground&class=${grade}`}>Talk to the tutor <Icon id="arrow"/></a>
    </section>
    <section className="night-labs">
      <div><h2>Interactive lessons</h2><a href="?page=lessons">View all <Icon id="arrow" size={16}/></a></div>
      {grade==='10'&&picks.map(([subject,,summary,query],i)=>
        <a key={subject} href={'?page='+query} data-tone={['sky','mint','gold'][i]}>
          <span className="night-subject-mark" aria-hidden="true">{['Ω','H₂','Aa'][i]}</span>
          <span className="night-subject-copy"><strong>{['Ohm’s law','Balancing equations','A Letter to God'][i]}</strong><span>{summary}</span></span>
          <Icon id="arrow"/>
        </a>)}
      {lessons.map(([id,title,description,tone]) =>
        <a key={id} href={'?lesson='+id} data-tone={tone}>
          <span className="night-subject-mark"><Icon id={id} size={24}/></span>
          <span className="night-subject-copy"><strong>{title}</strong><span>{description}</span></span>
          <Icon id="arrow"/>
        </a>)}
      {grade==='10'&&<a href="?page=english&class=10" data-tone="gold">
        <span className="night-subject-mark" aria-hidden="true">Aa</span>
        <span className="night-subject-copy"><strong>English stories</strong><span>First story of Class 10 and Class 9.</span></span>
        <Icon id="arrow"/>
      </a>}
    </section>
  </div>
}

const grades = ['10', '11'] as const
const tones = ['sky', 'lavender', 'mint', 'peach', 'rose', 'gold'] as const

export function SubjectBrowser({grade: initialGrade}: {grade: Grade}){
  const [grade, setGrade] = useState(initialGrade)
  const [pilots, setPilots] = useState<string[]>([])
  useEffect(() => {
    if (grade !== '10') return
    const controller = new AbortController()
    fetch('/api/class10/available', {signal: controller.signal})
      .then(r => r.ok ? r.json() : [])
      .then(ids => { if (Array.isArray(ids)) setPilots(ids) })
      .catch(() => {}) // Keep the built-in subject practice available offline.
    return () => controller.abort()
  }, [grade])
  const [filter, setFilter] = useState(0)
  const [practice, setPractice] = useState<Practice | null>(null)
  const categories = subjectCatalog[grade]
  const category = categories[filter]

  function changeGrade(next: Grade){
    if (next === grade) return
    setGrade(next)
    setFilter(0)
    const url = new URL(location.href)
    url.searchParams.set('class', next)
    history.replaceState(null, '', url)
  }

  return <div className="night-signal">
    <header className="night-wrap night-header">
      <a className="night-home-link" href="./" aria-label="Inkterrupt home"><Wordmark/></a>
      <nav className="night-catalog-nav" aria-label="Learning">
        <a href="#practice">Practice</a>
        <a href="?page=saved"><Icon id="saved" size={16}/> Saved</a>
      </nav>
    </header>
    <main className="night-wrap night-catalog">
      <h1>What would you like to learn?</h1>
      <LearningChoices grade={grade}/>
      <div className="night-catalog-heading" id="practice">
        <div><h2>Practice by subject</h2>
          <p>Pick a topic, try a question and see how the answer works.</p>
        </div>
        <div className="night-grade" role="group" aria-label="Class">
          {grades.map(value => <button key={value} type="button" aria-pressed={value === grade}
            onClick={() => changeGrade(value)}>Class {value}</button>)}
        </div>
      </div>
      <div className="night-filters" role="group" aria-label="Subject areas">
        {categories.map((group, index) => <button key={group.label} type="button"
          aria-pressed={index === filter} onClick={() => setFilter(index)}>{group.label}</button>)}
      </div>
      <div className="night-subject-grid">
        {category.cards.map((subject, index) => {
          const tone = tones[index % tones.length]
          const content = <>
            <span className="night-subject-mark" aria-hidden="true">{subject.mark}</span>
            <span className="night-subject-copy"><strong>{subject.name}</strong><span>{subject.topic}</span></span>
            <span className="night-subject-arrow" aria-hidden="true">→</span>
          </>
          const pilot=grade==='10'?(subject.name==='Science'?'S10-OPT-01':subject.name==='Mathematics'?'M10-POL-01':null):null
          if (pilot && (pilot==='S10-OPT-01' || pilots.includes(pilot))) return <a key={subject.name} className="night-subject-card" data-tone={tone}
            href={pilot==='M10-POL-01'?'?page=course&class=10':'?page=science&class=10'}>
            <span className="night-subject-mark" aria-hidden="true">{subject.mark}</span>
            <span className="night-subject-copy"><strong>{subject.name}</strong><span>{subject.name==='Science'?'Electricity · Chemistry · Light':'Chapter 2 · Polynomials'}</span></span>
            <span className="night-subject-arrow" aria-hidden="true">→</span>
          </a>
          return <button key={subject.name} className="night-subject-card" data-tone={tone} type="button"
                onClick={() => setPractice(subject)}>{content}</button>
        })}
      </div>
      {category.listed && <section className="night-subject-reference" aria-labelledby="reference-title">
        <h2 id="reference-title">{category.listTitle}</h2>
        <p>These are CBSE subject listings. Practice questions are available in the cards above.</p>
        <ul>{category.listed.map(item => <li key={item}>{item}</li>)}</ul>
        <a href={category.source ?? cbseCurriculum}>{category.source ? 'CBSE skill subject list' : 'CBSE curriculum'} ↗</a>
      </section>}
    </main>
    {practice && <PracticeDialog activity={practice} grade={grade} onClose={() => setPractice(null)}/>}
  </div>
}

function PracticeDialog({activity, grade, onClose}: {activity: Practice, grade: Grade, onClose: () => void}){
  const dialog = useRef<HTMLDialogElement>(null)
  const [selected, select] = useState<number>()
  const [step, setStep] = useState(0)
  const questions = [activity, ...(activity.more ?? [])]
  const current = questions[step]
  const lang = activity.name === 'Hindi' ? 'hi' : 'en'
  const correct = selected === current.correct
  useEffect(() => { dialog.current?.showModal() }, [])

  return <dialog ref={dialog} className="night-practice" onClose={onClose} aria-labelledby="night-practice-title">
    <form method="dialog" className="night-practice-close"><button aria-label="Close activity">×</button></form>
    <p className="night-kicker">Class {grade} · {activity.name}{questions.length > 1 && ` · ${step+1}/${questions.length}`}</p>
    <h2 tabIndex={-1} id="night-practice-title" lang={lang}>{activity.topic}</h2>
    <p aria-live="polite" className="night-question" lang={lang}>{current.question}</p>
    <div className="night-answers" role="group" aria-label="Answer choices" lang={lang}>
      {current.answers.map((answer, index) => <button key={answer} type="button" aria-pressed={index === selected}
        onClick={() => select(index)}>{answer}</button>)}
    </div>
    <output className="night-feedback" data-correct={correct} lang={lang} aria-live="polite">
      {selected !== undefined && (correct ? current.explanation : lang === 'hi' ? 'एक बार फिर कोशिश करें।' : 'Try another answer.')}
    </output>
    {correct && <button className="night-start" type="button" onClick={() => {
      if (step+1 === questions.length) dialog.current?.close()
      else {
        select(undefined)
        setStep(step+1)
        dialog.current?.querySelector('h2')?.focus()
      }
    }}>{step+1 === questions.length ? 'Back to practice' : 'Next question'} <Icon id="arrow"/></button>}
  </dialog>
}
