import {LessonPlayer,type Lesson} from '../science/LessonPlayer'
import {lesson as a1} from './A1Storm'
import {lesson as a2} from './A2Letter'
import {lesson as a3} from './A3Think'
import {lesson as a4} from './A4Words'
import {lesson as a5} from './A5Grammar'
import {lesson as b1} from './B1Avva'
import {lesson as b2} from './B2Learns'
import {lesson as b3} from './B3Think'
import {lesson as b4} from './B4Words'
import {lesson as b5} from './B5Grammar'

export const LESSONS:Record<'9'|'10',Lesson[]>={'10':[a1,a2,a3,a4,a5],'9':[b1,b2,b3,b4,b5]}
/** One part of a story chapter. n counts from 1. */
export default function Lessons({grade,n,onBack,onOpen}:{grade:'9'|'10',n:number,onBack:()=>void,onOpen:(n:number)=>void}){
  const all=LESSONS[grade],following=all[n]
  return <LessonPlayer key={n} lesson={all[n-1]} onBack={onBack} next={following&&{title:following.title,open:()=>onOpen(n+1)}}/>
}
