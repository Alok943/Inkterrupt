import {lazy,Suspense} from 'react'
import {Icon} from '../Art'
import '../course/course.css'

const Lessons=lazy(()=>import('./Lessons'))
// The first story of each current NCERT book, in the book's own order.
export const STORIES={
  '10':{title:'A Letter to God',book:'First Flight, lesson 1',topics:[['The storm','Before you read, Part 1'],['The two letters','Parts 2 and 3'],['Thinking about the story','Questions'],['Words and metaphors','Vocabulary'],['Grammar and writing','Language, writing']]},
  '9':{title:'How I Taught My Grandmother to Read',book:'Kaveri, unit 1',topics:[['Avva and her story','Part I'],['Avva learns to read','Part II'],['Thinking about the story','Reflection'],['Pairs, prefixes and idioms','Vocabulary'],['Grammar, speaking and writing','Language, writing']]}
} as const

export function English(){
  const params=new URLSearchParams(location.search),grade=params.get('class')==='9'?'9':'10',{title,book,topics}=STORIES[grade]
  const contents='?page=english&class='+grade,part=Number(params.get('part'))
  document.title=(topics[part-1]?.[0]??'Class '+grade+' English')+' · Inkterrupt'
  if(topics[part-1])return <Suspense fallback={<p role="status">Opening lesson…</p>}>
    <Lessons grade={grade} n={part} onBack={()=>location.assign(contents)} onOpen={n=>location.assign(contents+'&part='+n)}/></Suspense>
  const other=grade==='9'?'10':'9'
  return <div className="course-contents">
    <header><a href="./"><Icon id="wave" size={24}/>inkterrupt.</a><a href="?page=subjects&class=10">← Subjects</a></header>
    <main>
      <nav aria-label="Where you are">Class {grade} English › {book}</nav>
      <h1>{title}</h1>
      {topics.map(([name,section],i)=><a className="cc-row" key={name} href={contents+'&part='+(i+1)}><b>{i+1}. {name}{grade==='10'&&i===0?' · Audio':''}</b><span style={{whiteSpace:'nowrap'}}>{section}</span></a>)}
      <a className="cc-row" href={'?page=english&class='+other} style={{marginTop:36}}><b>Class {other}: {STORIES[other].title}</b><span>Open →</span></a>
    </main>
  </div>
}
