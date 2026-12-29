import type {ReactNode} from 'react'
import {T,Show,Tile,TINT,during,clamp,type Tone} from '../science/draw'
import './story.css'

// People, places and word pictures for the English lessons. The board is 400 × 264.
export const ink={stroke:'#19283e',strokeWidth:1.8,strokeLinejoin:'round',strokeLinecap:'round'} as const

/* ---------- People ---------- */
export type Mood='plain'|'happy'|'sad'|'laugh'|'angry'|'surprise'|'worried'
export type Who='lencho'|'wife'|'boy'|'postman'|'boss'|'avva'|'girl'|'clerk'
const LOOK:Record<Who,{skin:string,hair:string,top:string,low:string,long?:boolean}>={
  lencho:{skin:'#c98f62',hair:'#2b2320',top:'#f6f0df',low:'#4f6b94'},wife:{skin:'#c98f62',hair:'#2b2320',top:'#a5472f',low:'#a5472f',long:true},
  boy:{skin:'#c98f62',hair:'#2b2320',top:'#8fc08a',low:'#6b5b45'},postman:{skin:'#d9a273',hair:'#3a2c22',top:'#4f79b5',low:'#2f466e'},
  boss:{skin:'#dba67c',hair:'#6b5a4c',top:'#fffdf6',low:'#4a5262'},clerk:{skin:'#c98f62',hair:'#2b2320',top:'#d79e37',low:'#4a5262'},
  avva:{skin:'#c98d63',hair:'#c9ccd2',top:'#8a3d5c',low:'#8a3d5c',long:true},girl:{skin:'#c98d63',hair:'#231d1c',top:'#3f8f86',low:'#3f8f86',long:true}}

function Face({mood}:{mood:Mood}){
  const brow=mood==='angry'?'M-9-99L-3-96M9-99L3-96':mood==='worried'||mood==='sad'?'M-9-96L-3-99M9-96L3-99':''
  return <><circle cx="-4.5" cy="-93" r="1.6" fill="#19283e"/><circle cx="4.5" cy="-93" r="1.6" fill="#19283e"/>{brow&&<path d={brow} {...ink} strokeWidth="1.5"/>}
    {mood==='laugh'?<path d="M-6-88H6Q5-80 0-80T-6-88Z" fill="#7d2a1c" {...ink} strokeWidth="1.2"/>:mood==='surprise'?<circle cy="-85" r="2.6" fill="#7d2a1c"/>:
      <path d={mood==='happy'?'M-5-88q5 5 10 0':mood==='sad'||mood==='worried'?'M-5-84q5-5 10 0':mood==='angry'?'M-5-85H5':'M-4-86H4'} fill="none" {...ink} strokeWidth="1.6"/>}
    {mood==='sad'&&<path d="M6-91q4 6 0 8q-4-2 0-8Z" fill="#6fa8dc"/>}</>
}
/** A standing figure. x, y is between the feet. hands are left x, y then right x, y. */
export function Person({who,x,y,s=1,mood='plain',hands=[-21,-40,21,-40],flip=false}:{who:Who,x:number,y:number,s?:number,mood?:Mood,hands?:number[],flip?:boolean}){
  const {skin,hair,top,low,long}=LOOK[who],wide=who==='boss'
  const arm=(sx:number,hx:number,hy:number)=>{const d=`M${sx}-70Q${(sx+hx)/2+(sx<0?-5:5)} ${(hy-70)/2} ${hx} ${hy}`
    return <><path d={d} fill="none" stroke="#19283e" strokeWidth="11" strokeLinecap="round"/><path d={d} fill="none" stroke={top} strokeWidth="7.5" strokeLinecap="round"/><circle cx={hx} cy={hy} r="4.4" fill={skin} {...ink} strokeWidth="1.4"/></>}
  return <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${flip?-s:s} ${s})`}>
    {who==='girl'&&<path d="M-11-88Q-20-76-15-60M11-88Q20-76 15-60" fill="none" stroke={hair} strokeWidth="6" strokeLinecap="round"/>}
    {(who==='wife'||who==='avva')&&<circle cx="11" cy="-100" r="7" fill={hair} {...ink} strokeWidth="1.4"/>}
    {long?<path d="M-12-77H12L22-2Q0 3-22-2Z" fill={low} {...ink}/>:<><path d="M-12-42H12L11 0H2L0-30L-2 0H-11Z" fill={low} {...ink}/>
      <path d={wide?'M-14-77H14Q30-58 23-36H-23Q-30-58-14-77Z':'M-13-77H13L15-38H-15Z'} fill={top} {...ink}/></>}
    {who==='avva'&&<><path d="M12-77L-19-22L-21-8L-14-24Z" fill="#d79e37" {...ink} strokeWidth="1.2"/><path d="M-21-7Q0-2 21-7" fill="none" stroke="#d79e37" strokeWidth="3"/></>}
    {who==='girl'&&<path d="M-21-8Q0-3 21-8M-16-42Q0-38 16-42" fill="none" stroke="#f3c65e" strokeWidth="3"/>}
    {who==='wife'&&<path d="M-10-50H10L14-6H-14Z" fill="#f6f0df" {...ink} strokeWidth="1.2"/>}
    {wide&&<path d="M0-76L-4-70L0-48L4-70Z" fill="#a5351c"/>}
    {arm(-12,hands[0],hands[1])}{arm(12,hands[2],hands[3])}
    <circle cy="-91" r="13" fill={skin} {...ink}/>
    {who==='boss'?<path d="M-13-92Q-15-100-9-101M13-92Q15-100 9-101" stroke={hair} strokeWidth="4" strokeLinecap="round" fill="none"/>:
      <path d="M-13.5-90A13.5 13.5 0 0 1 13.5-90Q9-99 0-99T-13.5-90Z" fill={hair}/>}
    <Face mood={mood}/>
    {(who==='lencho'||who==='boss')&&<path d="M-6-88Q0-92 6-88" fill="none" stroke={hair} strokeWidth="2.6" strokeLinecap="round"/>}
    {who==='avva'&&<><g fill="none" stroke="#19283e" strokeWidth="1.2"><circle cx="-5" cy="-93" r="4.2"/><circle cx="5" cy="-93" r="4.2"/></g><circle cy="-99" r="1.6" fill="#a5351c"/></>}
    {who==='lencho'&&<path d="M-26-100Q0-93 26-100Q18-105 11-105Q9-119 0-119T-11-105Q-18-105-26-100Z" fill="#e6c987" {...ink}/>}
    {who==='postman'&&<path d="M-14-97Q0-93 14-97L18-95Q12-110 0-110T-14-97Z" fill="#2f466e" {...ink}/>}
  </g>
}

/* ---------- Places ---------- */
/** The framed picture that most story steps use, with its caption underneath. */
export const Scene=({sky='#dcebf5',label,c='sx-mid',children}:{sky?:string,label?:string,c?:string,children:ReactNode})=><>
  <clipPath id="en-frame"><rect x="6" y="6" width="388" height="218" rx="14"/></clipPath>
  <g clipPath="url(#en-frame)"><rect x="6" y="6" width="388" height="218" fill={sky}/>{children}</g>
  <rect x="6" y="6" width="388" height="218" rx="14" fill="none" stroke="#b9ab8d" strokeWidth="1.6"/>{label&&<T x={200} y={249} c={c}>{label}</T>}</>

export const House=({x,y,s=1}:{x:number,y:number,s?:number})=><g transform={`translate(${x} ${y}) scale(${s})`}><rect x="-24" y="-28" width="48" height="28" fill="#f6ead0" {...ink}/><path d="M-31-27L0-50L31-27Z" fill="#b5603c" {...ink}/><rect x="-6" y="-17" width="12" height="17" fill="#7a5a3a" {...ink}/><rect x="11" y="-20" width="8" height="8" fill="#a9c6e4" {...ink} strokeWidth="1.2"/></g>
export const Cloud=({x,y,s=1,fill='#fff'}:{x:number,y:number,s?:number,fill?:string})=><path transform={`translate(${x} ${y}) scale(${s})`} d="M-44 14Q-58 12-54-1Q-50-12-36-9Q-32-28-12-25Q2-36 17-22Q34-26 37-9Q54-10 53 4Q52 14 40 14Z" fill={fill} {...ink}/>
/** One maize plant. State runs from ripe to beaten down. */
export const Corn=({x,y,s=1,down=false}:{x:number,y:number,s?:number,down?:boolean})=><g transform={`translate(${x} ${y}) scale(${s})`}>{down?<path d="M0 0L-3-12L-16-9M-3-12L6-7" fill="none" stroke="#8a7a4c" strokeWidth="3" strokeLinecap="round"/>:
  <g className="en-sway"><path d="M0 0V-42" stroke="#5c8a4a" strokeWidth="3.5"/><path d="M0-10Q-14-16-17-28Q-5-24 0-14ZM0-16Q14-22 17-34Q5-30 0-20Z" fill="#7fb06c" {...ink} strokeWidth="1"/><ellipse cx="4" cy="-30" rx="4" ry="9" fill="#f0c04a" {...ink} strokeWidth="1"/><circle cy="-44" r="3.5" fill="#e98a6a"/></g>}</g>
const COLS=[24,62,100,138,176,214,252,290,328,366]
export function Field({down=0,y=212}:{down?:number,y?:number}){
  return <>{COLS.map((x,i)=><Corn key={x} x={x} y={y-(i%2)*16} s={.92} down={i/COLS.length<down}/>)}</>
}
export const Rain=({p=1,hail=false,from=60,to=210}:{p?:number,hail?:boolean,from?:number,to?:number})=>p<=0?null:<g style={{opacity:clamp(p)}}>{Array.from({length:44},(_,i)=>{const x=14+(i*37)%376,y=from+(i*53)%(to-from)
  return hail?<circle key={i} className="en-hail" style={{animationDelay:-i*.09+'s'}} cx={x} cy={y} r={2.6+i%3} fill="#fff" stroke="#7f93ad" strokeWidth="1.2"/>:<path key={i} className="en-rain" style={{animationDelay:-i*.09+'s'}} d={`M${x} ${y}l-3 13`} stroke="#5b8fc7" strokeWidth="2.4" strokeLinecap="round"/>})}</g>
/** The valley with one house on the crest of a low hill. */
export function Valley({storm=0,down=0,white=0,house=true,children,label}:{storm?:number,down?:number,white?:number,house?:boolean,children?:ReactNode,label?:string}){
  return <Scene sky={storm>.5?'#b8c4d3':'#dcebf5'} label={label}>
    <path d="M6 120Q60 70 130 104T270 92T394 110V224H6Z" fill="#a9c79a"/><path d="M394 128Q330 132 300 150T230 172L262 172Q300 160 322 150T394 142Z" fill="#8fb9dc"/>
    <path d="M6 150Q90 92 190 146T394 168V224H6Z" fill="#8fb57f" {...ink} strokeWidth="1.4"/>{house&&<House x={100} y={127}/>}
    <path d="M6 178Q200 158 394 182V224H6Z" fill="#c9b27a"/><path d="M6 178Q200 158 394 182V224H6Z" fill="#fff" style={{opacity:white}}/><Field down={down}/>{children}</Scene>
}
/** Inside the post office: wall, sign and counter. */
export const PostOffice=({label,children,front}:{label?:string,children?:ReactNode,front?:ReactNode})=><Scene sky="#f3e6c9" label={label}>
  <rect x="112" y="18" width="176" height="28" rx="5" fill="#a5351c" {...ink}/><text x="200" y="38" textAnchor="middle" style={{font:'700 15px system-ui',fill:'#fff',stroke:'none'}}>POST OFFICE</text>
  {[24,52,80].map(x=>[60,82].map(y=><rect key={x+'-'+y} x={x} y={y} width="24" height="18" fill="#fffaf0" stroke="#b9ab8d" strokeWidth="1.4"/>))}{children}
  <rect x="6" y="176" width="388" height="48" fill="#b98d57" {...ink}/><path d="M6 188H394" stroke="#19283e" strokeWidth="1.2"/>{front}</Scene>
export const Mailbox=({x,y,s=1}:{x:number,y:number,s?:number})=><g transform={`translate(${x} ${y}) scale(${s})`}><path d="M-22 0V-70Q-22-88 0-88T22-70V0Z" fill="#c8452b" {...ink}/><rect x="-14" y="-66" width="28" height="6" rx="2" fill="#19283e"/><rect x="-13" y="-50" width="26" height="16" rx="2" fill="#fffaf0" {...ink} strokeWidth="1.2"/><path d="M-22-8H22" {...ink}/></g>

/* ---------- Things ---------- */
export const Envelope=({x,y,s=1,to,open=false,turn=0}:{x:number,y:number,s?:number,to?:string,open?:boolean,turn?:number})=><g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn}) scale(${s})`}>
  <rect x="-34" y="-22" width="68" height="44" rx="3" fill="#fffaf0" {...ink}/>{open?<path d="M-34-20L0-46L34-20" fill="#f3e6c9" {...ink}/>:to?<><rect x="20" y="-18" width="10" height="12" fill="#c8452b" {...ink} strokeWidth="1"/>
    <text y="8" textAnchor="middle" style={{font:'700 14px Georgia,serif',fill:'#19283e',stroke:'none'}}>{to}</text></>:<path d="M-34-20L0 6L34-20" fill="none" {...ink}/>}</g>
export const Note=({x,y,s=1}:{x:number,y:number,s?:number})=><g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s})`}><rect x="-19" y="-10" width="38" height="20" rx="3" fill="#bfe0c2" {...ink} strokeWidth="1.4"/><circle r="6" fill="#e6f4e6" stroke="#146c61" strokeWidth="1.4"/></g>
export const Coin=({x,y,r=9,n}:{x:number,y:number,r?:number,n?:string})=><g><circle cx={x} cy={y} r={r} fill="#f3c65e" {...ink} strokeWidth="1.5"/>{n&&<text x={x} y={y+4} textAnchor="middle" style={{font:'700 11px system-ui',fill:'#19283e',stroke:'none'}}>{n}</text>}</g>
/** A sheet of paper with ruled lines that fill in as it is written. */
export const Sheet=({x,y,w=120,h=140,p=1,lines=6,children}:{x:number,y:number,w?:number,h?:number,p?:number,lines?:number,children?:ReactNode})=><g><rect x={x-w/2} y={y-h/2} width={w} height={h} rx="4" fill="#fffdf6" {...ink}/>
  {!children&&Array.from({length:lines},(_,i)=>{const full=w-28,k=clamp(p*lines-i);return k>0&&<path key={i} d={`M${x-w/2+14} ${y-h/2+22+i*(h-36)/lines}h${(full*(i===lines-1?.5:1)*k).toFixed(1)}`} stroke="#4f6b94" strokeWidth="3" strokeLinecap="round"/>})}{children}</g>
export const Book=({x,y,s=1,title,fill='#a5472f'}:{x:number,y:number,s?:number,title?:string,fill?:string})=><g transform={`translate(${x} ${y}) scale(${s})`}><rect x="-30" y="-40" width="60" height="80" rx="4" fill={fill} {...ink}/><path d="M-22-40V40" stroke="#19283e" strokeWidth="1.4"/><rect x="-15" y="-27" width="38" height="26" rx="2" fill="#fffaf0"/>
  {title&&title.split(' ').map((w,i)=><text key={w} x="4" y={-16+i*11} textAnchor="middle" style={{font:'700 9.5px system-ui',fill:'#19283e',stroke:'none'}}>{w}</text>)}</g>
export const Bus=({x,y,s=1}:{x:number,y:number,s?:number})=><g transform={`translate(${x.toFixed(1)} ${y}) scale(${s})`}><path d="M-62-10V-58Q-62-66-54-66H52Q62-66 64-54L68-28V-10Z" fill="#c8452b" {...ink}/>{[-52,-28,-4,20].map(a=><rect key={a} x={a} y="-56" width="19" height="17" rx="2" fill="#dcebf5" {...ink} strokeWidth="1.3"/>)}<path d="M46-56H56L61-38H46Z" fill="#dcebf5" {...ink} strokeWidth="1.3"/><path d="M-62-30H67" stroke="#f3c65e" strokeWidth="4"/><rect x="-44" y="-75" width="34" height="9" fill="#e6c987" {...ink} strokeWidth="1.2"/><circle cx="-36" cy="-8" r="10" fill="#3c3f45" {...ink}/><circle cx="40" cy="-8" r="10" fill="#3c3f45" {...ink}/></g>
export const Temple=({x,y,s=1}:{x:number,y:number,s?:number})=><g transform={`translate(${x} ${y}) scale(${s})`}><path d="M-34 0V-40H34V0Z" fill="#f3e0b4" {...ink}/><path d="M-28-40L-18-62H18L28-40ZM-18-62L-10-82H10L18-62ZM-10-82Q0-104 10-82Z" fill="#dba35a" {...ink}/><path d="M0-96V-108L12-104L0-100" fill="#c8452b" {...ink} strokeWidth="1.3"/><path d="M-9 0V-22Q0-32 9-22V0Z" fill="#7a5a3a" {...ink}/></g>
export const Slate=({x,y,text,s=1}:{x:number,y:number,text:string,s?:number})=><g transform={`translate(${x} ${y}) scale(${s})`}><rect x="-34" y="-24" width="68" height="48" rx="4" fill="#2f3b4c" stroke="#b98d57" strokeWidth="5"/><text y="9" textAnchor="middle" style={{font:'700 24px "Nirmala UI","Noto Sans Kannada",system-ui',fill:'#fff',stroke:'none'}}>{text}</text></g>

/** A speech bubble. tail is where it points. */
export function Speech({x,y,lines,tail,p=1,tone='#fff'}:{x:number,y:number,lines:string[],tail:[number,number],p?:number,tone?:string}){
  const w=Math.max(...lines.map(l=>l.length))*7.9+22,h=lines.length*18+14,side=tail[1]>y?1:-1
  // A tail that points sideways leaves from the end of the bubble instead of its edge.
  const over=Math.abs(tail[1]-y)<h/2+14,end=x+(tail[0]<x?-1:1)*(w/2-4)
  return <Show p={p}><path d={over?`M${end} ${y-8}L${tail[0]} ${tail[1]}L${end} ${y+8}Z`:`M${x-9} ${y+side*(h/2-3)}L${tail[0]} ${tail[1]}L${x+9} ${y+side*(h/2-3)}Z`} fill={tone} {...ink}/><rect x={x-w/2} y={y-h/2} width={w} height={h} rx="12" fill={tone} {...ink}/>
    <path d={over?`M${end+(tail[0]<x?-2.5:2.5)} ${y-6}V${y+6}`:`M${x-8} ${y+side*(h/2-1.5)}H${x+8}`} stroke={tone} strokeWidth="4"/>{lines.map((l,i)=><T key={l} x={x} y={y-h/2+22+i*18} c="sx-flat">{l}</T>)}</Show>
}

/* ---------- Words ---------- */
/** Words beside their meanings, appearing one row at a time. hide keeps the meanings back. */
export function Pairs({rows,p=1,hide=false,split=138,y=132}:{rows:[string,string,Tone?][],p?:number,hide?:boolean,split?:number,y?:number}){
  const h=Math.min(50,236/rows.length),top=y-(rows.length-1)*h/2
  return <>{rows.map(([word,meaning,tone='gold'],i)=>{const yy=top+i*h;return <Show key={word} p={i?during(p,i*.8/rows.length,i*.8/rows.length+.2):1}>
    <rect x="8" y={yy-h/2+3} width={split-8} height={h-6} rx="9" style={{...TINT[tone],strokeWidth:1.7}}/><T x={(split+8)/2} y={yy+5} c="sx-flat">{word}</T>
    <T x={split+12} y={yy+5} at="start">{hide?'?':meaning}</T></Show>})}</>
}
/** One sentence on several lines. Each part is text, with an optional colour. */
export function Sentence({y,lines,p=1,step=30}:{y:number,lines:[string,string?][],p?:number,step?:number}){
  return <>{lines.map(([text,c=''],i)=><Show key={text+i} p={i?during(p,i*.7/lines.length,i*.7/lines.length+.2):1}><T x={200} y={y+i*step} c={'sx-mid '+c}>{text}</T></Show>)}</>
}
/** Things in order, joined by arrows. */
export function Steps({items,p=1,tone='blue'}:{items:string[],p?:number,tone?:Tone}){
  const h=Math.min(56,244/items.length),top=132-(items.length-1)*h/2
  return <>{items.map((t,i)=><Show key={t} p={i?during(p,i*.8/items.length,i*.8/items.length+.18):1}>{i>0&&<path d={`M200 ${top+i*h-h+17}V${top+i*h-18}`} stroke="#8b93a3" strokeWidth="2.5"/>}<Tile x={200} y={top+i*h} w={330} h={Math.min(36,h-10)} tone={tone} c="">{t}</Tile></Show>)}</>
}
export {T,Show,Tile,during,clamp}
