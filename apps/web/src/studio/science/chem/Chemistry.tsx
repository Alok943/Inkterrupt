import {LessonPlayer,type Lesson} from '../LessonPlayer'
import {lesson as l1} from './L01Reactions'
import {lesson as l2} from './L02Equations'
import {lesson as l3} from './L03Balancing'
import {lesson as l4} from './L04States'
import {lesson as l5} from './L05Combination'
import {lesson as l6} from './L06Decomposition'
import {lesson as l7} from './L07Displacement'
import {lesson as l8} from './L08DoubleDisplacement'
import {lesson as l9} from './L09Redox'
import {lesson as l10} from './L10Corrosion'
import {lesson as l11} from './L11Practice'

export const lessons:Lesson[]=[l1,l2,l3,l4,l5,l6,l7,l8,l9,l10,l11]

/** One topic of the chapter. n counts from 1. */
export default function Chemistry({n,onBack,onOpen}:{n:number,onBack:()=>void,onOpen:(n:number)=>void}){
  const following=lessons[n]
  return <div className="cx"><LessonPlayer key={n} lesson={lessons[n-1]} onBack={onBack} next={following&&{title:following.title,open:()=>onOpen(n+1)}}/></div>
}
