import {DISTANCE_TIME_POINTS} from '../classroom/motionFixture'

// One simulation clock drives both the road and the graph.
export const [origin,stop,depart,finish]=DISTANCE_TIME_POINTS
export const predictions=['Rises','Stays flat','Falls'] as const
export type Prediction=typeof predictions[number]
export type Ride={seconds:number, running:boolean, prediction:Prediction|null}
export const initial:Ride={seconds:0,running:false,prediction:null}
export function distance(seconds:number){
  const t=Math.max(0,Math.min(seconds,finish.t))
  for(let i=1;i<DISTANCE_TIME_POINTS.length;i++){
    const a=DISTANCE_TIME_POINTS[i-1], b=DISTANCE_TIME_POINTS[i]
    if(t<=b.t) return a.d+(t-a.t)*(b.d-a.d)/(b.t-a.t)
  }
  return finish.d
}

export type Action={type:'sync',seconds:number} | {type:'play'|'pause'|'reset'|'step'} | {type:'tick',elapsed:number} | {type:'predict',choice:Prediction}
export function advance(ride:Ride,action:Action):Ride{
  const limit=ride.prediction?depart.t:stop.t
  switch(action.type){
    case 'sync': return {...ride,seconds:Math.min(limit,Math.max(ride.seconds,action.seconds))}
    case 'reset': return initial
    case 'pause': return {...ride,running:false}
    case 'predict':
      if(ride.seconds!==stop.t || ride.prediction) return ride
      return {...ride,prediction:action.choice}
    case 'play': return {...ride,running:ride.seconds<limit}
    case 'step':
    case 'tick':{
      if(action.type==='tick'&&!ride.running) return ride
      const t=Math.min(limit,ride.seconds+(action.type==='tick'?action.elapsed:5))
      return {...ride,seconds:t,running:action.type==='tick'&&t<limit}
    }
  }
}

export const challenge={start:90,end:120,seconds:10}
export const correctSpeed=(challenge.end-challenge.start)/challenge.seconds
