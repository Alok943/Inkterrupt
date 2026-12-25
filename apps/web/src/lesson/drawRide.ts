export const metres = [0,20,40,60,80] as const
export type Metres = typeof metres[number]
export type Plot = readonly [Metres|null, Metres|null]
export type Submission = readonly [Metres, Metres]
export const story = 'She cycles 40 metres at a steady speed in 20 seconds. Then she waits for 20 seconds.'
export const feedback = {
  correct: 'She covered 40 m, then added 0 m while waiting. Her speed changed from 2 m/s to 0 m/s. The total stayed at 40 m.',
  previous: 'Your first point shows 60 m, the distance in the earlier ride. How far did this cyclist travel in the first 20 seconds?',
  first: 'Read the first point again. After 20 seconds she has covered 40 metres. Which height represents that distance?',
  reset: 'Your graph goes back to 0 m. Her speed drops to zero, but what happens to the distance she has already travelled?',
  decrease: 'Your line slopes down. Total distance counts every metre already travelled. Can waiting take any of those metres away?',
  growing: 'Your line keeps rising while she waits. The clock adds 20 seconds. How many metres do the stationary wheels add?'
}
export function classify([a,b]:Submission):keyof typeof feedback {
  if(a!==40) return a===60?'previous':'first'
  if(b===0) return 'reset'
  if(b<a) return 'decrease'
  if(b>a) return 'growing'
  return 'correct'
}
export type Drawing = {points:Plot, first:Submission|null, checked:boolean, attempts:number}
export const blank:Drawing = {points:[null,null],first:null,checked:false,attempts:0}
type Action = {type:'point', index:0|1, value:Metres} | {type:'check'|'clear'|'restart'}
export function draw(state:Drawing, action:Action):Drawing {
  const [a,b]=state.points
  switch(action.type){
    case 'restart': return blank
    case 'clear': return {...state,points:[null,null],checked:false}
    case 'point': {
      const {index,value}=action
      if(state.points[index]===value) return state
      return {...state,points:index===0?[value,b]:[a,value],checked:false}
    }
    case 'check':
      if(a===null||b===null||state.checked) return state
      return {...state,first:state.first??[a,b],checked:true,attempts:state.attempts+1}
  }
}
export function result({points:[a,b],checked}:Drawing){
  return checked && a!==null && b!==null ? classify([a,b]) : null
}
