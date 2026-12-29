import {Ray,T,Span,clamp,part,TINT,type Point,type Tone} from './draw'
import {Tooth} from './pictures'

// Ray diagrams for spherical mirrors, New Cartesian signs: left of the pole is negative.

export const AXIS=132
export const POLE=268
export const SCALE=3.5 // board units per centimetre
export const F=15      // focal length used in the diagrams, cm
export const H=34      // object height, board units

export type Kind='concave'|'convex'

/** Where the image of an object u cm in front of the mirror forms. u is negative. */
export function imageOf(u:number,kind:Kind,f=F){
  const focal=kind==='concave'?-f:f
  const inverse=1/focal-1/u
  if(Math.abs(inverse)<1e-9)return {v:Infinity,m:Infinity}
  const v=1/inverse
  return {v,m:-v/u}
}

/** The mirror is a shallow arc. This is how far it sits from the pole's vertical at height y. */
const sag=(y:number,kind:Kind)=>(kind==='concave'?-1:1)*12*((y-AXIS)/80)**2
export const onMirror=(y:number,kind:Kind):Point=>[POLE+sag(y,kind),y]

export function Mirror({kind,label=true}:{kind:Kind,label?:boolean}){
  const rows=Array.from({length:161},(_,i)=>AXIS-80+i)
  return <g>
    {Array.from({length:13},(_,i)=>{const y=AXIS-72+i*12,x=POLE+sag(y,kind);return <path key={i} className="sx-hatch" d={`M${x+4} ${y+1}l8-8`}/>})}
    <path className="sx-mirror" d={'M'+rows.map(y=>(POLE+sag(y,kind)).toFixed(1)+' '+y).join('L')}/>
    {label&&<T x={POLE+14} y={34} c="sx-small">{kind} mirror</T>}
  </g>
}

export function Axis({kind,marks='PFC',axisLabel=false}:{kind:Kind,marks?:string,axisLabel?:boolean}){
  const side=kind==='concave'?-1:1
  const points=[['P',POLE],['F',POLE+side*F*SCALE],['C',POLE+side*2*F*SCALE]] as const
  return <g>
    <path className="sx-thin" d={`M8 ${AXIS}H392`}/>
    {points.filter(([name])=>marks.includes(name)).map(([name,x])=><g key={name}>
      <circle cx={x} cy={AXIS} r="4" className="sx-dot"/><T x={x+(name==='P'?-9:0)} y={AXIS+19}>{name}</T></g>)}
    {axisLabel&&<T x={10} y={AXIS-8} at="start" c="sx-small">principal axis</T>}
  </g>
}

export function Upright({x,height,kind,label,virtual=false}:{x:number,height:number,kind:'object'|'image',label?:string,virtual?:boolean}){
  const tip=AXIS-height,up=height>0?1:-1,head=Math.min(10,Math.abs(height)/2)
  return <g className={'sx-'+kind} data-virtual={virtual||undefined}>
    <line x1={x} y1={AXIS} x2={x} y2={tip}/>
    <path d={`M${x-6} ${tip+up*head}L${x} ${tip}L${x+6} ${tip+up*head}Z`}/>
    {/* An inverted image label clears the letters written under the axis. */}
    {label&&<T x={x} y={up>0?tip-9:Math.max(tip+13,AXIS+35)} c={kind==='image'?'sx-violet sx-small':'sx-small'}>{label}</T>}
  </g>
}

/** Continue from a through b until the line leaves the board. */
function reach(a:Point,b:Point):Point{
  const dx=b[0]-a[0],dy=b[1]-a[1]
  const stops=[dx<0?(8-a[0])/dx:dx>0?(392-a[0])/dx:Infinity,dy<0?(8-a[1])/dy:dy>0?(256-a[1])/dy:Infinity]
  const t=Math.min(...stops.filter(s=>s>0))
  return [a[0]+dx*t,a[1]+dy*t]
}

/** Object, two rays and the image for any object distance. show runs 0 to 3: rays in, rays out, image. */
export function RayDiagram({distance,kind,show=3,names=true,labels=true,tooth=false}:{distance:number,kind:Kind,show?:number,names?:boolean,labels?:boolean,tooth?:boolean}){
  const u=-distance,{v,m}=imageOf(u,kind)
  const tip:Point=[POLE+u*SCALE,AXIS-H]
  const hits:Point[]=[onMirror(AXIS-H,kind),[POLE,AXIS]]
  const infinite=!Number.isFinite(v)
  const virtual=!infinite&&v>0
  const image:Point=[POLE+v*SCALE,AXIS-m*H]
  const fits=!infinite&&image[0]>4&&image[0]<396&&Math.abs(m*H)<=118
  const focus:Point=[POLE+(kind==='concave'?-1:1)*F*SCALE,AXIS]
  return <>
    <Mirror kind={kind} label={false}/>
    <Axis kind={kind} marks={names?'PFC':'P'}/>
    {tooth?<><Tooth x={tip[0]} base={AXIS} height={H}/><T x={tip[0]} y={tip[1]-9} c="sx-small">tooth</T></>:
      <Upright x={tip[0]} height={H} kind="object" label={labels?'object':undefined}/>}
    {hits.map((hit,i)=>{
      // Two rays leave the tip: one parallel to the axis, one to the pole.
      const out:Point=infinite?[hit[0]*2-tip[0],hit[1]*2-tip[1]]:virtual?[2*hit[0]-image[0],2*hit[1]-image[1]]:image
      const far=infinite&&i===0?reach(hit,focus):reach(hit,out)
      return <g key={i}>
        <Ray a={tip} b={hit} p={clamp(show)}/>
        <Ray a={hit} b={far} p={clamp(show-1)} tone="out"/>
        {virtual&&show>2&&<Ray a={hit} b={image} p={clamp(show-2)} tone="back" dashed arrow={false}/>}
      </g>
    })}
    {show>2&&fits&&<g style={{opacity:clamp(show-2)}}>{tooth?<><Tooth x={image[0]} base={AXIS} height={m*H} virtual={virtual}/><T x={image[0]} y={image[1]-9} c="sx-violet sx-small">image</T></>:<Upright x={image[0]} height={m*H} kind="image" virtual={virtual} label={labels?'image':undefined}/>}</g>}
    {show>2&&!fits&&<T x={200} y={252} c="sx-violet">{infinite?'reflected rays are parallel: image at infinity':'image is outside this drawing'}</T>}
  </>
}

/** A measured distance along the axis in its own colour, drawn from the pole outwards. */
export function Reach({from=POLE,to,y,label,tone,p=1}:{from?:number,to:number,y:number,label:string,tone:Tone,p?:number}){
  if(p<=0)return null
  const end=from+(to-from)*clamp(p),colour=TINT[tone].stroke
  return <g><path d={`M${from} ${y}H${end}M${from} ${y-5}v10M${end} ${y-5}v10`} style={{fill:'none',stroke:colour,strokeWidth:2.4}}/>
    {p>=1&&<text x={(from+to)/2} y={y+15} textAnchor="middle" style={{fill:colour}}>{label}</text>}</g>
}

/** Concave and convex side by side on one axis, with C and F on the correct sides. */
export function PairMirrors({p=1,labels=['concave','convex'],focal}:{p?:number,labels?:string[],focal?:[string,string]}){
  const arc=(x:number,side:number)=>`M${x+side*9} 62Q${x-side*9} 122 ${x+side*9} 182`
  return <>{([[150,-1],[250,1]] as const).map(([pole,side],i)=>{
    const shown=i?clamp(p*2-1):1,f=pole+side*48,c=pole+side*96
    return shown<=0?null:<g key={side} style={{opacity:shown}}>
      <path className="sx-thin" d={i?'M214 122H392':'M8 122H186'}/>
      {/* The silvered back is on the right of both mirrors, because light comes from the left. */}
      {[74,90,106,122,138,154,170].map(y=>{const x=pole+side*(((y-122)/60)**2*9);return <path key={y} className="sx-hatch" d={`M${x+4} ${y+1}l8-8`}/>})}
      <path className="sx-mirror" d={arc(pole,side)}/>
      {([['P',pole],['F',f],['C',c]] as const).map(([n,x])=><g key={n}><circle cx={x} cy="122" r="4" className="sx-dot"/><T x={n==='P'?x-10*(i?1:1):x} y={141}>{n}</T></g>)}
      <T x={(pole+c)/2} y={40} c="sx-mid">{labels[i]}</T>
      {focal&&<Reach from={pole} to={f} y={204} label={focal[i]} tone={i?'green':'red'} p={shown}/>}
    </g>})}</>
}

/** What a student should say about the image, in the textbook's words. */
export function describe(distance:number,kind:Kind){
  const {v,m}=imageOf(-distance,kind)
  if(!Number.isFinite(v))return 'Image at infinity, very large'
  const nature=v<0?'real, inverted':'virtual, erect'
  const size=Math.abs(Math.abs(m)-1)<.02?'same size':Math.abs(m)>1?'enlarged':'diminished'
  const where=kind==='convex'?'between P and F, behind':v>0?'behind the mirror':
    Math.abs(-v-2*F)<.5?'at C':-v>2*F?'beyond C':'between F and C'
  return `${nature}, ${size} · ${where}`
}

export {Ray,T,Span,clamp,part}
