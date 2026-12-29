import {useEffect,useState} from 'react'
import {Icon} from '../Art'
import './course.css'

// Contents, chapter, topic. Only things that open today are links.
type Contents={topics:{n:number,title:string,kind:'lesson'|'board'}[],graphs:string[],science:boolean}
const CHAPTERS=['Real Numbers','Polynomials','Pair of Linear Equations in Two Variables','Quadratic Equations',
  'Arithmetic Progressions','Triangles','Coordinate Geometry','Introduction to Trigonometry','Some Applications of Trigonometry',
  'Circles','Areas Related to Circles','Surface Areas and Volumes','Statistics','Probability']
const PITCH:Record<number,string>={1:'Read any polynomial, even one written to trick you.',
  2:'Put a number in, and know when it is a zero.',3:'See the zero where a straight line meets the x-axis.',
  4:'Read the zeros of a parabola, and ignore its other points.',5:'Why a parabola can have two, one or no zeros.',
  6:'Count zeros on a cubic curve, and know the most there can be.',7:'Split the middle term and read the zeros.',
  8:'Get the sum and product of zeros without finding them.',9:'Build a quadratic from the zeros you want.',
  10:'The three relations for a cubic. Extra practice.',11:'Mix every idea of the chapter.'}
const play='?topic=playground&class=10'
const chapterPage=play+'&pilot=M10-POL-01&chapter=polynomials'
function finished():number[]{
  try{return JSON.parse(localStorage.getItem('inkterrupt.course.done')||'[]')}catch{return []}
}

export function CourseContents(){
  const open=new URLSearchParams(location.search).get('chapter')==='2'
  const [data,setData]=useState<Contents>()
  const [failed,fail]=useState(false)
  const [attempt,retry]=useState(0)
  useEffect(()=>{
    const abort=new AbortController()
    fail(false)
    fetch('/api/class10/course',{signal:abort.signal}).then(async r=>{
      if(!r.ok)throw Error()
      setData(await r.json())
    }).catch(()=>{if(!abort.signal.aborted)fail(true)})
    return ()=>abort.abort()
  },[attempt])
  const lessons=data?.topics.filter(t=>t.kind==='lesson')??[]
  const boards=data?.topics.filter(t=>t.kind==='board')??[]
  const done=finished()
  // One obvious next step: the first lesson not yet finished.
  const next=lessons.find(t=>!done.includes(t.n))??lessons[0]
  return <div className="course-contents">
    <header>
      <a href="./" aria-label="Inkterrupt home"><Icon id="wave" size={24}/>inkterrupt.</a>
      <a href="?page=subjects&class=10">← Subjects</a>
    </header>
    <main>
      <nav aria-label="Where you are">
        {open?<><a href="?page=course&class=10">Class 10 Maths</a> › <span>Chapter 2</span></>:<span>Class 10 · Contents</span>}
      </nav>
      <h1>{open?'Polynomials':'Class 10 Maths'}</h1>
      {!data&&<p role="status">{failed?<>Contents unavailable. <button type="button" onClick={()=>retry(n=>n+1)}>Retry</button></>:'Loading…'}</p>}

      {data&&!open&&<>
        <a className="cc-card" href="?page=course&class=10&chapter=2">
          <small>Chapter 2</small><b>Polynomials</b>
          <span>{lessons.length} full lessons{boards.length?' · '+boards.length+' board walkthroughs':''}</span><i>Open chapter →</i>
        </a>
        <details className="cc-later"><summary>Other chapters · not ready yet</summary>
          <ol>{CHAPTERS.map((name,i)=>i===1?null:<li key={name} value={i+1}>{name}</li>)}</ol>
        </details>
        {data.science&&<a className="cc-row" href="?page=science&class=10"><b>Science</b><span>Light and optics →</span></a>}
      </>}

      {data&&open&&<>
        {next&&<a className="cc-card" data-first href={play+'&course='+next.n}>
          <small>Topic {next.n} of {data.topics.length}</small>
          <b>{next.title}</b><span>{PITCH[next.n]}</span><i>{done.length?'Continue here →':'Start here →'}</i>
        </a>}
        <ol className="cc-list" aria-label="All lessons">{lessons.map(t=><li key={t.n}><a href={play+'&course='+t.n}>
          <b>{t.n}</b><span>{t.title}</span>{done.includes(t.n)&&<small>Done ✓</small>}</a></li>)}</ol>
        <details className="cc-later"><summary>Older board walkthroughs</summary>
          <p>Shorter than a lesson: a teaching board with a quick check.</p>
          <ol>{data.topics.slice(2).map(t=><li key={t.n} value={t.n}><a href={chapterPage+'&t='+t.n}>{t.title}</a></li>)}</ol>
        </details>
        {data.graphs.length>0&&<details className="cc-later"><summary>Graph lessons · {data.graphs.length}</summary>
          <ol>{data.graphs.map((title,i)=><li key={title}><a href={chapterPage+'&lesson='+(i+1)}>{title}</a></li>)}</ol>
        </details>}
      </>}
    </main>
  </div>
}
