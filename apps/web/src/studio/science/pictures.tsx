import type {ReactNode} from 'react'
import {T,clamp} from './draw'

// Small illustrations of real things. Each is centred on x, y. s scales the picture, never its outline.
type At={x:number,y:number,s?:number}
const Pic=({x,y,s=1,children}:At&{children:ReactNode})=><g className="sx-pic" transform={`translate(${x} ${y}) scale(${s})`}>{children}</g>

/* ---------- Light ---------- */
const Face=({flip,s}:{flip?:boolean,s:number})=><g className="sx-pic" transform={`${flip?'rotate(180) ':''}scale(${s})`}>
  {/* Collar, plaits and ribbons make it plain at a glance which way up the face is. */}
  <path d="M-27 46C-26 34-14 31-7 29H7C14 31 26 34 27 46Z" fill="#3f6ea8"/><path d="M-7 24V31L0 38L7 31V24Z" fill="#f2c79c"/>
  <path d="M-18-8C-27 0-26 14-22 25h6C-15 12-14 2-14-8ZM18-8C27 0 26 14 22 25H16C15 12 14 2 14-8Z" fill="#33291f"/>
  <path d="M-24 22h9v6h-9ZM15 22h9v6h-9Z" fill="#c8452b"/>
  <path d="M-16-6C-16-26 16-26 16-6C16 12 8 24 0 24S-16 12-16-6Z" fill="#f2c79c"/>
  <path d="M-17-3C-23-36 23-36 17-3C14-13 8-17 0-22C-8-17-14-13-17-3Z" fill="#33291f"/>
  <circle cx="-6" cy="0" r="2.4" className="sx-solid"/><circle cx="6" cy="0" r="2.4" className="sx-solid"/><path d="M-6 11q6 6 12 0" fill="none"/>
</g>

/** A steel spoon seen from the front. The bowl shows the learner's own face. */
export function Spoon({x,back=false}:{x:number,back?:boolean}){
  const id=back?'sx-steel-out':'sx-steel-in'
  return <g transform={`translate(${x} 104)`}>
    <defs><radialGradient id={id} cx={back?'.36':'.6'} cy={back?'.28':'.7'} r=".8">
      <stop offset="0" stopColor={back?'#ffffff':'#f4f7fb'}/><stop offset=".55" stopColor={back?'#c9d3e1':'#cdd7e5'}/><stop offset="1" stopColor={back?'#7f90aa':'#94a4bc'}/>
    </radialGradient></defs>
    <path d="M-7 60C-5 84-6 108-9 136Q0 146 9 136C6 108 5 84 7 60Z" fill="#b9c5d6" stroke="#5d6f8b" strokeWidth="1.6"/>
    <path d="M0 74V130" stroke="#e8eef6" strokeWidth="2.5" strokeLinecap="round"/>
    <path d="M0-68C36-68 50-32 48-4C46 30 22 64 0 66C-22 64-46 30-48-4C-50-32-36-68 0-68Z" fill={`url(#${id})`} stroke="#5d6f8b" strokeWidth="1.8"/>
    {!back&&<path d="M0-61C31-61 43-30 41-4C39 26 19 56 0 58C-19 56-39 26-41-4C-43-30-31-61 0-61Z" fill="none" stroke="#7587a3" strokeWidth="1.2"/>}
    <g transform="translate(0 -4)"><Face flip={!back} s={back?.66:1.05}/></g>
    <path d={back?'M-36-24Q-32-50-10-59':'M35 18Q28 40 12 50'} fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".85"/>
  </g>
}

export const Sun=({x,y,s=1}:At)=><Pic x={x} y={y} s={s}>
  <path d="M0-31V-24M22-22L17-17M31 0H24M22 22L17 17M0 31V24M-22 22L-17 17M-31 0H-24M-22-22L-17-17" stroke="#d79e37"/>
  <circle r="17" fill="#ffd45c" stroke="#a86e05"/></Pic>

/** The learner's sketch of a tooth, one unit tall. Its crown is the end the rays leave from. */
export function Tooth({x,base,height,virtual=false,faint=false}:{x:number,base:number,height:number,virtual?:boolean,faint?:boolean}){
  return <g className="sx-pic" transform={`translate(${x} ${base}) scale(${Math.abs(height)} ${height})`} style={faint?{opacity:.55}:undefined}>
    <path vectorEffect="non-scaling-stroke" d="M0-1C.2-1 .38-.98 .38-.72C.38-.5 .27-.42 .25-.2C.24-.08 .2 0 .15 0C.08 0 .08-.3 0-.3S-.08 0-.15 0C-.2 0-.24-.08-.25-.2C-.27-.42-.38-.5-.38-.72C-.38-.98-.2-1 0-1Z"
      fill={virtual?'#ece8f7':'#fff'} stroke={virtual?'#6d5aa8':'#19283e'} strokeDasharray={virtual?'5 3':undefined}/></g>
}

/** A scooter mirror on its stalk, with the road behind showing small and upright. */
export function RearMirror({x,y}:At){
  return <g transform={`translate(${x} ${y})`}>
    <defs><clipPath id="sx-mirror-face"><rect x="-92" y="-54" width="184" height="108" rx="46"/></clipPath></defs>
    <path d="M40 56C60 92 96 96 104 128" fill="none" stroke="#19283e" strokeWidth="9" strokeLinecap="round"/>
    <rect x="-102" y="-64" width="204" height="128" rx="56" fill="#26364f" stroke="#19283e" strokeWidth="2"/>
    <g clipPath="url(#sx-mirror-face)">
      <rect x="-92" y="-54" width="184" height="60" fill="#dce9f2"/><rect x="-92" y="-6" width="184" height="62" fill="#c8d3b4"/>
      <path d="M-8-6L-74 56H74L8-6Z" fill="#8d939e"/><path d="M0 0V8M0 16V28M0 38V54" stroke="#fff" strokeWidth="2.5"/>
      <path d="M-92-6Q-64-22-40-6M92-6Q62-26 34-6" fill="#a7bb93"/>
    </g>
    <g className="sx-pic" transform="translate(25 14) scale(.62)">
      <path d="M-24 14V-2L-15-20H15L24-2V14Z" fill="#a5351c"/><path d="M-16-3L-11-15H11L16-3Z" fill="#e6eef6"/>
      <circle cx="-16" cy="5" r="4" fill="#ffd45c"/><circle cx="16" cy="5" r="4" fill="#ffd45c"/><path d="M-20 14v6h8v-6M12 14v6h8v-6" fill="#19283e"/></g>
    <g className="sx-pic" transform="translate(-23 6) scale(.44)">
      <rect x="-24" y="-40" width="48" height="58" rx="5" fill="#d79e37"/><rect x="-18" y="-32" width="36" height="22" fill="#e6eef6"/>
      <circle cx="-15" cy="4" r="4" fill="#fff"/><circle cx="15" cy="4" r="4" fill="#fff"/><path d="M-20 18v7h9v-7M11 18v7h9v-7" fill="#19283e"/></g>
    <path d="M-76-14Q-66-42-38-46" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".8"/>
  </g>
}
/** A car from above, facing right. */
export const CarTop=({x,y,s=1,tone='#a5351c'}:At&{tone?:string})=><Pic x={x} y={y} s={s}>
  <rect x="-22" y="-11" width="44" height="22" rx="7" fill={tone}/><path d="M6-8q6 8 0 16l-5-2v-12ZM-10-7l-4 3v8l4 3Z" fill="#e6eef6"/></Pic>

/* ---------- Things that use electricity ---------- */
export const BulbPic=({x,y,s=1,on=false}:At&{on?:boolean})=><Pic x={x} y={y} s={s}>
  {on&&<circle cy="-5" r="27" className="sx-glow" stroke="none"/>}
  <path d="M-7 13C-7 6-15 3-15-7A15 15 0 0 1 15-7C15 3 7 6 7 13Z" fill={on?'#ffe48f':'#f4f1e6'}/>
  <path d="M-4 12V0l4-5 4 5V12" fill="none"/><path d="M-7 13H7V21H-7ZM-7 17H7M-3 21h6v3h-6Z" fill="#b9c5d6"/></Pic>

export const FanPic=({x,y,s=1,on=true,speed=1}:At&{on?:boolean,speed?:number})=><Pic x={x} y={y} s={s}>
  <path d="M-3 18h6v12h-6ZM-13 30H13V34H-13Z" fill="#3f5f8a"/><circle r="21" fill="#eef4fa"/>
  <g className={on?'sx-spin':undefined} style={on?{animationDuration:clamp(1.1/speed,.35,6)+'s'}:undefined}>
    <circle r="19" fill="none" stroke="none"/>
    {[0,120,240].map(a=><path key={a} transform={`rotate(${a})`} d="M0 0C-9-5-9-17 1-18C9-16 7-6 0 0Z" fill="#7fa0c8"/>)}</g>
  <circle r="3.5" fill="#d79e37"/></Pic>

export const TvPic=({x,y,s=1,on=true}:At&{on?:boolean})=><Pic x={x} y={y} s={s}>
  <path d="M-10 22H10M0 15V22" /><rect x="-26" y="-18" width="52" height="33" rx="4" fill="#26364f"/>
  <rect x="-22" y="-14" width="44" height="25" rx="2" fill={on?'#bcd9ea':'#4d586a'}/>
  {on&&<path d="M-22 11L-8-3L2 6L10 0L22 11Z" fill="#87a874" stroke="none"/>}</Pic>

const Coil=({hot,d}:{hot:number,d:string})=><path d={d} fill="none" style={{stroke:hot>.05?'#e0561d':'#8b7a66',strokeWidth:3,opacity:.45+.55*clamp(hot)}}/>

export const IronPic=({x,y,s=1,hot=0}:At&{hot?:number})=><Pic x={x} y={y} s={s}>
  <path d="M-30 14C-29-4-18-10 8-10C20-10 27 2 31 14Z" fill="#7fa0c8"/><path d="M-32 14H33V20H-32Z" fill="#cbd4e0"/>
  <path d="M-20-9C-22-24-16-26-6-26H6C14-26 14-20 10-10" fill="none" style={{strokeWidth:6}}/>
  <Coil hot={hot} d="M-23 8l4-7 5 7 5-7 5 7 5-7 5 7 5-7 5 7 4-5"/></Pic>

export const KettlePic=({x,y,s=1,hot=0}:At&{hot?:number})=><Pic x={x} y={y} s={s}>
  <path d="M-16-14C-34-18-36 10-19 10" fill="none" style={{strokeWidth:5}}/><path d="M15-10L29-18L24-4L18 2Z" fill="#b9c5d6"/>
  <path d="M-15-18H15L20 20H-20Z" fill="#dfe6ef"/><path d="M-15-18Q0-29 15-18Z" fill="#b9c5d6"/><circle cy="-26" r="3" fill="#19283e"/>
  <Coil hot={hot} d="M-15 13l4-6 5 6 5-6 5 6 5-6 5 6"/></Pic>

export const ToasterPic=({x,y,s=1,hot=0}:At&{hot?:number})=><Pic x={x} y={y} s={s}>
  <path d="M-15-8V-22Q0-30 15-22V-8Z" fill="#e2b877"/><rect x="-28" y="-9" width="56" height="30" rx="8" fill="#d9c7a0"/><path d="M28 0h6v6" fill="none"/>
  <Coil hot={hot} d="M-19 10l4-8 5 8 5-8 5 8 5-8 5 8 5-8 4 6"/></Pic>

/** A room heater: guard, two bars and a stand. */
export const HeaterPic=({x,y,s=1,hot=0}:At&{hot?:number})=><Pic x={x} y={y} s={s}>
  {hot>.05&&<rect x="-34" y="-25" width="68" height="46" rx="14" fill="#ef7a3a" stroke="none" style={{opacity:.35*clamp(hot)}}/>}
  <path d="M-20 18L-24 27M20 18L24 27"/><rect x="-30" y="-20" width="60" height="39" rx="6" fill={hot>.05?'#fbe7d6':'#eceff4'}/>
  <Coil hot={hot} d="M-24-8l4-5 5 9 5-9 5 9 5-9 5 9 5-9 5 9 5-9 4 5"/><Coil hot={hot} d="M-24 9l4-5 5 9 5-9 5 9 5-9 5 9 5-9 5 9 5-9 4 5"/></Pic>

export const FridgePic=({x,y,s=1}:At)=><Pic x={x} y={y} s={s}>
  <rect x="-24" y="-46" width="48" height="90" rx="6" fill="#dbe6f0"/><path d="M-24-14H24M-16-34V-22M-16-4V14" /><path d="M-18 44v5h7v-5M11 44v5h7v-5" fill="#19283e"/></Pic>

export const MotorPic=({x,y,s=1}:At)=><Pic x={x} y={y} s={s}>
  <path d="M-20 18H20V25H-20Z" fill="#3f5f8a"/><rect x="-26" y="-18" width="52" height="37" rx="8" fill="#9db4d0"/>
  <path d="M-14-18V19M-4-18V19M6-18V19M16-18V19" stroke="#5d7799"/><path d="M26-4H40V4H26Z" fill="#cbd4e0"/></Pic>

/* ---------- Circuit parts as they look on a bench ---------- */
export const CellPic=({x,y,s=1}:At)=><Pic x={x} y={y} s={s}>
  <rect x="-33" y="-5" width="6" height="10" rx="1.5" fill="#cbd4e0"/><rect x="-28" y="-13" width="56" height="26" rx="4" fill="#26364f"/><path d="M-28-9q0-4 4-4H-10V13H-24q-4 0-4-4Z" fill="#d79e37"/>
  <path d="M-19-4v8M-23 0h8M10 0h9" /><path d="M10 0h9" stroke="#fff"/></Pic>

export const SwitchPic=({x,y,s=1,on}:At&{on:boolean})=><Pic x={x} y={y} s={s}>
  <rect x="-28" y="6" width="56" height="10" rx="3" fill="#c9a26a"/><path d="M-19 6v-6M19 6v-6" />
  <path d={on?'M-19 0H22':'M-19 0L16-20'} style={{stroke:'#b0702a',strokeWidth:5}}/><circle cx="-19" r="3.5" fill="#d79e37"/>{!on&&<circle cx="19" r="3" fill="#d79e37"/>}</Pic>

export const ResistorPic=({x,y,s=1}:At)=><Pic x={x} y={y} s={s}>
  <path d="M-34 0H34"/><path d="M-20-8Q-16-10-12-7H12Q16-10 20-8V8Q16 10 12 7H-12Q-16 10-20 8Z" fill="#ead2a4"/>
  <path d="M-8-7V7" stroke="#8c3a1c"/><path d="M0-7V7" stroke="#53428a"/><path d="M8-7V7" stroke="#d79e37"/></Pic>

export const MeterPic=({x,y,s=1,turn=0}:At&{turn?:number})=><Pic x={x} y={y} s={s}>
  <rect x="-28" y="-24" width="56" height="48" rx="6" fill="#26364f"/><path d="M-22 8V-6Q-18-19 0-19T22-6V8Z" fill="#fffdf6"/>
  <path d="M-15-4Q0-18 15-4" fill="none"/><path d="M0 7V-10" transform={`rotate(${turn} 0 7)`} style={{stroke:'#a5351c'}}/><circle cx="-12" cy="16" r="3" fill="#a5351c"/><circle cx="12" cy="16" r="3" fill="#d8ceb7"/></Pic>

/** A stopwatch. turn is the share of one full round that has passed. */
export function Clock({x,y,r=24,turn=0,label}:{x:number,y:number,r?:number,turn?:number,label?:string}){
  const a=clamp(turn)*Math.PI*2,end=[x+r*.78*Math.sin(a),y-r*.78*Math.cos(a)]
  return <g><g className="sx-pic">
    <rect x={x-4} y={y-r-7} width="8" height="7" fill="#b9c5d6"/><circle cx={x} cy={y} r={r} fill="#fff"/>
    {turn>0&&(turn>=1?<circle cx={x} cy={y} r={r*.78} fill="#fbe3ae" stroke="none"/>:
      <path d={`M${x} ${y}V${y-r*.78}A${r*.78} ${r*.78} 0 ${turn>.5?1:0} 1 ${end[0]} ${end[1]}Z`} fill="#fbe3ae" stroke="none"/>)}
    {[0,90,180,270].map(t=><path key={t} d={`M${x} ${y-r+2}v4`} transform={`rotate(${t} ${x} ${y})`}/>)}
    <path d={`M${x} ${y}L${end[0]} ${end[1]}`} style={{stroke:'#a5351c',strokeWidth:2.5}}/></g>
    {label&&<T x={x} y={y+r+17}>{label}</T>}</g>
}

/** Thirty small day squares, filled one after another. */
export function Month({x,y,p=1,size=15}:{x:number,y:number,p?:number,size?:number}){
  return <g className="sx-pic"><rect x={x-5} y={y-15} width={size*6+8} height={size*5+18} rx="5" fill="#fff"/><path d={`M${x-5} ${y-5}h${size*6+8}`} style={{stroke:'#a5351c',strokeWidth:4}}/>
    {Array.from({length:30},(_,i)=><rect key={i} x={x+(i%6)*size} y={y+Math.floor(i/6)*size} width={size-3} height={size-3} rx="2"
      fill={i<p*30?'#f3c65e':'#efe9d9'} stroke="none"/>)}</g>
}
