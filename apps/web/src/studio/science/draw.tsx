import type {ReactNode} from 'react'

// Small SVG pieces shared by the science lessons. All drawings use a 400 × 264 board.

export type Point=[number,number]
export const clamp=(n:number,low=0,high=1)=>Math.min(high,Math.max(low,n))
const along=(a:Point,b:Point,p:number):Point=>[a[0]+(b[0]-a[0])*p,a[1]+(b[1]-a[1])*p]
/** Progress of part k of n, when one caption reveals several things in turn. */
export const part=(p:number,k:number,n:number)=>clamp(p*n-k)

export const T=({x,y,children,c='',at='middle'}:{x:number,y:number,children:ReactNode,c?:string,at?:'start'|'middle'|'end'})=>
  <text x={x} y={y} className={c||undefined} textAnchor={at}>{children}</text>

/** A light ray drawn from a towards b as p goes 0 to 1. */
export function Ray({a,b,p=1,tone='in',dashed=false,arrow=true}:{a:Point,b:Point,p?:number,tone?:'in'|'out'|'faint'|'back',dashed?:boolean,arrow?:boolean}){
  if(p<=0)return null
  const end=along(a,b,clamp(p)),mid=along(a,b,.55)
  const turn=Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI
  return <g className={'rx-ray rx-'+tone}>
    <line x1={a[0]} y1={a[1]} x2={end[0]} y2={end[1]} strokeDasharray={dashed?'6 5':undefined}/>
    {arrow&&p>.55&&<path d="M-6-5L6 0L-6 5Z" transform={`translate(${mid[0]} ${mid[1]}) rotate(${turn})`}/>}
  </g>
}

/** A measured distance with end ticks and a label. */
export const Span=({x1,x2,y,label,below=true}:{x1:number,x2:number,y:number,label:string,below?:boolean})=><g className="rx-measure">
  <path d={`M${x1} ${y}H${x2}M${x1} ${y-5}v10M${x2} ${y-5}v10`}/>
  <T x={(x1+x2)/2} y={below?y+17:y-8}>{label}</T>
</g>

/* ---------- Circuits ---------- */

/** A wire. When current flows, dots run along it from the first point to the last. */
export function Wire({d,flow=0,tone='',bare=false}:{d:string,flow?:number,tone?:''|'electron'|'spent',bare?:boolean}){
  return <>
    {!bare&&<path d={d} className="sx-wire"/>}
    {flow>0&&<path d={d} className="sx-flow" data-tone={tone||undefined} style={{animationDuration:clamp(.9/flow,.18,3)+'s'}}/>}
  </>
}
/** A battery drawn across a horizontal wire. The long plate, positive, is on the left. */
export const Cell=({x,y,cells=1,label}:{x:number,y:number,cells?:number,label?:string})=>{
  const width=cells*16-8
  return <g>
    <rect x={x-width/2-3} y={y-18} width={width+6} height="36" fill="var(--card)"/>
    {Array.from({length:cells},(_,i)=>{const left=x-width/2+i*16;return <g key={i}>
      <path className="sx-line" d={`M${left} ${y-17}v34`}/><path className="sx-line" style={{strokeWidth:6}} d={`M${left+8} ${y-8}v16`}/></g>})}
    <T x={x-width/2-12} y={y-9}>+</T><T x={x+width/2+12} y={y-9}>−</T>
    {label&&<T x={x} y={y+34}>{label}</T>}
  </g>
}
export const Resistor=({x,y,label,hot=false}:{x:number,y:number,label?:string,hot?:boolean})=><g>
  <rect x={x-30} y={y-11} width="60" height="22" fill="var(--card)"/>
  <path className="sx-line" style={hot?{stroke:'#e0561d',strokeWidth:3}:undefined} d={`M${x-30} ${y}h6l4-9 8 18 8-18 8 18 8-18 8 18 4-9h6`}/>
  {label&&<T x={x} y={y-16}>{label}</T>}
</g>
export const Bulb=({x,y,glow=0,label}:{x:number,y:number,glow?:number,label?:string})=><g>
  {glow>0&&<circle cx={x} cy={y} r={15+16*clamp(glow)} className="sx-glow"/>}
  <circle cx={x} cy={y} r="15" className="sx-part"/>
  <path className="sx-line" d={`M${x-10} ${y-10}l20 20M${x+10} ${y-10}l-20 20`}/>
  {label&&<T x={x} y={y+32}>{label}</T>}
</g>
/** A plug key: a gap that is either bridged or open. */
export const Key=({x,y,on,label}:{x:number,y:number,on:boolean,label?:string})=><g>
  <rect x={x-18} y={y-12} width="36" height="24" fill="var(--card)"/>
  <circle cx={x-15} cy={y} r="4" className="sx-part"/><circle cx={x+15} cy={y} r="4" className="sx-part"/>
  <path className="sx-line" d={on?`M${x-11} ${y}H${x+11}`:`M${x-12} ${y-3}L${x+8} ${y-20}`}/>
  {label&&<T x={x} y={y+24}>{label}</T>}
</g>
export const Meter=({x,y,letter,reading}:{x:number,y:number,letter:'A'|'V',reading?:string})=><g>
  <circle cx={x} cy={y} r="17" className="sx-part"/>
  <T x={x} y={y+6} c="sx-mid">{letter}</T>
  {reading&&<T x={x} y={y+35} c="sx-green">{reading}</T>}
</g>
export const Node=({x,y}:{x:number,y:number})=><circle cx={x} cy={y} r="4" className="sx-fill-navy"/>

/* ---------- Building a picture up in stages ---------- */

/** Progress through the stretch from a to b of a caption. */
export const during=(p:number,a:number,b:number)=>clamp((p-a)/(b-a))

/** Fades its contents in with a small rise. */
export const Show=({p,children}:{p:number,children:ReactNode})=>p<=0?null:
  <g style={{opacity:clamp(p)}} transform={`translate(0 ${((1-clamp(p))*7).toFixed(1)})`}>{children}</g>

export type Tone='red'|'green'|'gold'|'blue'|'violet'|'plain'
export const TINT:Record<Tone,{fill:string,stroke:string}>={
  red:{fill:'#f6d9cf',stroke:'#a5351c'},green:{fill:'#d2e8e3',stroke:'#146c61'},gold:{fill:'#fbe7b8',stroke:'#c08a26'},
  blue:{fill:'#dce5f3',stroke:'#3f5f8a'},violet:{fill:'#e3ddf3',stroke:'#6d5aa8'},plain:{fill:'#f4f1e8',stroke:'#b9ab8d'}}

/** A rounded tile with one centred label. */
export const Tile=({x,y,w,h=34,tone='plain',c='sx-mid',children}:{x:number,y:number,w:number,h?:number,tone?:Tone,c?:string,children?:ReactNode})=><g>
  <rect x={x-w/2} y={y-h/2} width={w} height={h} rx="8" style={{...TINT[tone],strokeWidth:1.8}}/>
  {children&&<T x={x} y={y+6} c={c+' sx-flat'}>{children}</T>}</g>

export const Arrow=({a,b,p=1}:{a:Point,b:Point,p?:number})=><Ray a={a} b={b} p={p} tone="faint" arrow={false}/>
/** A thin arrow with its head at the end, for "this becomes that". */
export function Leads({a,b,p=1}:{a:Point,b:Point,p?:number}){
  if(p<=0)return null
  const end=along(a,b,clamp(p)),turn=Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI
  return <g className="sx-leads"><path d={`M${a[0]} ${a[1]}L${end[0]} ${end[1]}`}/><path d="M-6-4.5L1 0L-6 4.5" transform={`translate(${end[0]} ${end[1]}) rotate(${turn})`}/></g>
}

/** One bar cut into labelled parts, filled from left to right. Sizes are relative. */
export function Strip({x=50,y,w=300,h=32,parts,p=1}:{x?:number,y:number,w?:number,h?:number,parts:{size:number,label?:string,tone:Tone}[],p?:number}){
  const total=parts.reduce((n,s)=>n+s.size,0)
  let start=0
  return <g>{parts.map((s,i)=>{
    const from=x+start/total*w,full=s.size/total*w,seen=clamp((p*total-start)/s.size)
    start+=s.size
    return seen<=0?null:<g key={i}><rect x={from} y={y} width={full*seen} height={h} style={{...TINT[s.tone],strokeWidth:1.8}}/>
      {s.label&&seen>=1&&<T x={from+full/2} y={y+h/2+6} c="sx-flat">{s.label}</T>}</g>
  })}</g>
}

/** Fractions with one denominator, shown as countable blocks. Opposite signs cancel in pairs. */
export function Blocks({rows,unit,p,result}:{rows:{label:string,n:number}[],unit:string,p:number,result:string}){
  const net=rows.reduce((n,r)=>n+r.n,0),lost=Math.min(rows.filter(r=>r.n>0).reduce((n,r)=>n+r.n,0),-rows.filter(r=>r.n<0).reduce((n,r)=>n+r.n,0))
  const X=146,line=42+rows.length*34,tone=(n:number)=>TINT[n<0?'red':'green']
  const row=(n:number,y:number,shown:number)=>Array.from({length:Math.abs(n)},(_,i)=>shown*Math.abs(n)>i?
    <rect key={i} x={X+i*24} y={y-15} width="20" height="20" rx="4" style={{...tone(n),strokeWidth:1.8}}/>:null)
  return <>
    <rect x={X} y="12" width="14" height="14" rx="3" style={{...TINT.plain,strokeWidth:1.6}}/><T x={X+22} y={24} at="start" c="sx-small">= {unit}</T>
    {rows.map((r,i)=>{const y=60+i*34,shown=during(p,i*.5/rows.length-.01,(i+1)*.5/rows.length)
      return shown>0?<g key={i}><T x={X-14} y={y} at="end" c="sx-mid">{r.label}</T>{row(r.n,y,shown)}
        {p>.55&&Array.from({length:lost},(_,k)=><path key={k} className="sx-strike" d={`M${X+k*24+3} ${y+2}l14-14`}/>)}</g>:null})}
    <Show p={during(p,.62,.75)}><path className="sx-line" d={`M40 ${line}H${X+230}`}/>
      <T x={X-14} y={line+30} at="end" c="sx-mid">total</T>{row(net,line+30,1)}</Show>
    <Show p={during(p,.82,1)}><T x={200} y={line+78} c="sx-big">{result}</T></Show>
  </>
}
