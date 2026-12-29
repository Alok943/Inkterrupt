import {Icon} from './Art'
import './course/course.css'

export const picks=[
 ['Physics','What controls the current?','Change the cells, read the meters and discover Ohm’s law.','science&class=10&electricity=ohms-law'],
 ['Chemistry','Can you balance the atoms?','Adjust the numbers in an equation without changing the molecules.','science&class=10&chem=3'],
 ['English','When rain turns to hail','Follow Lencho through the storm in A Letter to God.','english&class=10&part=1']
]
export function Showcase(){
  document.title='Inkterrupt · Featured lessons'
  return <div className="course-contents">
    <header><a href="./"><Icon id="wave" size={24}/>inkterrupt.</a><a href="?page=subjects&class=10">All subjects →</a></header>
    <main>
      <nav>Class 10 · Hinglish audio</nav>
      <h1>Featured lessons</h1>
      {picks.map(([subject,title,summary,query])=><a key={subject} className="cc-card" href={'?page='+query}>
        <small>{subject}</small><b>{title}</b><span>{summary}</span><i>Open lesson →</i>
      </a>)}
      <a className="cc-row" href="?topic=playground&class=10"><b>Live tutor</b><span>Ask a question →</span></a>
    </main>
  </div>
}
