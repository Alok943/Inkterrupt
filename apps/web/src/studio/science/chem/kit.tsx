import type {ReactNode} from 'react'
import {T,Show,TINT,Leads,during,clamp,type Tone} from '../draw'
import {read,total,balanced,formula,term,line,type Equation,type Term} from './equation'
import './chem.css'

// Drawing pieces for the chemistry lessons. Molecules are ball models, not to scale. The board is 400 × 264.

/* ---------- Atoms and molecules ---------- */
const LOOK:Record<string,[string,number]>={H:['#ffffff',7],O:['#e4695a',10],C:['#565e6c',10],N:['#6f93d6',10],S:['#f0d050',11],Cl:['#8fcf8b',11],Br:['#b5653a',11],
  Mg:['#c3cbd6',12],Fe:['#d99a62',12],Ca:['#e6dcc4',13],Cu:['#cf7f45',12],Na:['#b9a5e0',12],Ag:['#dfe4ea',12],Zn:['#9fb4c7',12],Pb:['#8b93a3',13],K:['#c9a5d8',13],Al:['#ccd6df',12]}
type Placed=[string,number,number]
const MODEL:Record<string,Placed[]>={
  H2:[['H',-6,0],['H',6,0]],O2:[['O',-9,0],['O',9,0]],N2:[['N',-9,0],['N',9,0]],Cl2:[['Cl',-10,0],['Cl',10,0]],
  H2O2:[['H',-20,-10],['H',20,10],['O',-9,0],['O',9,0]],
  H2O:[['H',-10,8],['H',10,8],['O',0,-1]],CO2:[['O',-17,0],['O',17,0],['C',0,0]],CO:[['C',-9,0],['O',9,0]],
  CH4:[['H',-10,-10],['H',10,-10],['H',-10,10],['H',10,10],['C',0,0]],NH3:[['H',-12,6],['H',12,6],['H',0,-13],['N',0,0]],
  HCl:[['H',-11,0],['Cl',5,0]],MgO:[['Mg',-9,0],['O',11,0]],CuO:[['Cu',-9,0],['O',11,0]],CaO:[['Ca',-10,0],['O',11,0]],ZnO:[['Zn',-9,0],['O',11,0]],
  Na2O:[['Na',-19,0],['Na',19,0],['O',0,0]],H2S:[['H',-11,8],['H',11,8],['S',0,-1]],SO2:[['O',-14,7],['O',14,7],['S',0,-3]],
  Fe3O4:[['Fe',-22,0],['Fe',0,0],['Fe',22,0],['O',-11,-16],['O',11,-16],['O',-11,16],['O',11,16]],
  CaCO3:[['Ca',-23,0],['O',-3,11],['O',21,11],['O',9,-15],['C',9,2]],NaCl:[['Na',-10,0],['Cl',11,0]],AgCl:[['Ag',-10,0],['Cl',11,0]]}
const model=(f:string):Placed[]=>MODEL[f]??(LOOK[f]?[[f,0,0]]:[])
export const modelled=(eq:Equation)=>[...eq.left,...eq.right].every(t=>model(t.f).length>0)

const size=(f:string)=>{const m=model(f),r=(el:string)=>LOOK[el][1]
  const xs=m.flatMap(([el,x])=>[x-r(el),x+r(el)]),ys=m.flatMap(([el,,y])=>[y-r(el),y+r(el)])
  return {w:Math.max(...xs)-Math.min(...xs),h:Math.max(...ys)-Math.min(...ys),dx:(Math.max(...xs)+Math.min(...xs))/2,dy:(Math.max(...ys)+Math.min(...ys))/2}}

export const Atom=({el,x,y,s=1,letter=true}:{el:string,x:number,y:number,s?:number,letter?:boolean})=>{const [fill,r]=LOOK[el]
  return <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}><circle r={r*s} fill={fill} stroke="#19283e" strokeWidth="1.3"/>{letter&&r*s>=8.5&&<text className="cx-atom" y="3.4" textAnchor="middle" data-dark={el==='C'||undefined}>{el}</text>}</g>}

export const Molecule=({f,x,y,s=1}:{f:string,x:number,y:number,s?:number})=>{const {dx,dy}=size(f)
  return <>{model(f).map(([el,ax,ay],i)=><Atom key={i} el={el} x={x+(ax-dx)*s} y={y+(ay-dy)*s} s={s}/>)}</>}

/** Where every atom of one side goes when its molecules are set out in a row of small stacks. */
function setOut(side:Term[],cx:number,cy:number,maxW:number,maxH:number){
  const groups=side.map(t=>{const {w,h,dx,dy}=size(t.f)
    const rows=Math.max(1,Math.min(t.n,Math.floor((maxH+6)/(h+6)))),cols=Math.ceil(t.n/rows)
    return {t,w,h,dx,dy,rows,cols,wide:cols*(w+6)-6}})
  const gap=24,wide=groups.reduce((n,g)=>n+Math.max(g.wide,26),0)+gap*(groups.length-1),s=Math.min(1.25,maxW/wide)
  let x=cx-wide*s/2
  const placed:{el:string,x:number,y:number}[]=[],labels:{t:Term,x:number}[]=[],pluses:number[]=[]
  groups.forEach((g,i)=>{const w=Math.max(g.wide,26)
    if(i)pluses.push(x-gap*s/2)
    for(let k=0;k<g.t.n;k++){
      const col=Math.floor(k/g.rows),row=k%g.rows,inCol=Math.min(g.rows,g.t.n-col*g.rows)
      const mx=x+(w-g.wide)/2*s+(col*(g.w+6)+g.w/2)*s,my=cy+(row-(inCol-1)/2)*(g.h+6)*s
      for(const [el,ax,ay] of model(g.t.f))placed.push({el,x:mx+(ax-g.dx)*s,y:my+(ay-g.dy)*s})
    }
    labels.push({t:g.t,x:x+w*s/2});x+=(w+gap)*s})
  return {placed,labels,pluses,s}
}

/** Both sides of an equation as molecules, with each formula written underneath. */
export function Models({eq,y=84,p=1,labelY=152,over}:{eq:Equation,y?:number,p?:number,labelY?:number,over?:string}){
  const sides=[setOut(eq.left,94,y,172,104),setOut(eq.right,306,y,172,104)]
  return <>{sides.map((side,i)=><Show key={i} p={i?during(p,.35,.65):1}>
    {side.placed.map((a,k)=><Atom key={k} el={a.el} x={a.x} y={a.y} s={side.s}/>)}
    {side.pluses.map(x=><T key={x} x={x} y={y+6} c="sx-mid">+</T>)}
    {side.labels.map(({t,x})=><T key={t.f} x={x} y={labelY}>{term(t)}</T>)}</Show>)}
    <Leads a={[186,y]} b={[214,y]} p={during(p,.2,.4)}/>{over&&<T x={200} y={y-12} c="sx-small">{over}</T>}</>
}

/** The atoms of the reactants let go of each other and join up again as the products. */
export function Rearrange({eq,p,y=118}:{eq:Equation,p:number,y?:number}){
  const from=setOut(eq.left,200,y,340,130),to=setOut(eq.right,200,y,340,130),t=during(p,.25,.8),ease=t*t*(3-2*t)
  const pool=[...to.placed]
  return <>
    {from.placed.map((a,i)=>{const k=pool.findIndex(b=>b.el===a.el),b=k<0?a:pool.splice(k,1)[0]
      return <Atom key={i} el={a.el} x={a.x+(b.x-a.x)*ease} y={a.y+(b.y-a.y)*ease-Math.sin(ease*Math.PI)*(i%2?16:-16)} s={from.s+(to.s-from.s)*ease}/>})}
    <T x={200} y={30} c="sx-mid">{t<=0?'reactants':t<1?'bonds break, new bonds form':'products'}</T>
    <T x={200} y={222} c="sx-big">{t<1?eq.left.map(x=>term(x)).join(' + '):eq.right.map(x=>term(x)).join(' + ')}</T></>
}

/** Every element's atoms counted on both sides. Green when the two counts agree. */
export function Tally({eq,y=206,p=1}:{eq:Equation,y?:number,p?:number}){
  const a=total(eq.left),b=total(eq.right),els=Object.keys(a),w=Math.min(86,380/els.length)
  return <>{els.map((el,i)=>{const same=a[el]===b[el],x=200+(i-(els.length-1)/2)*w,tint=TINT[same?'green':'red']
    return <Show key={el} p={during(p,i/els.length*.7,i/els.length*.7+.3)}>
      <rect x={x-w/2+3} y={y-17} width={w-6} height="42" rx="8" style={{...tint,strokeWidth:1.6}}/>
      <T x={x} y={y-2} c="sx-flat">{el}</T><T x={x} y={y+17} c="sx-flat">{a[el]} {same?'=':'≠'} {b[el]??0}</T></Show>})}</>
}

/** An equation as text, sized so that it always fits the board. */
export function Written({eq,x=200,y,states=false,c=''}:{eq:Equation|string,x?:number,y:number,states?:boolean,c?:string}){
  const text=typeof eq==='string'?eq:line(eq,states),n=text.length
  return <T x={x} y={y} c={(n<=22?'sx-big':n<=32?'sx-mid':n<=45?'':'sx-small')+' '+c}>{text}</T>
}

/** The equation with a box round each formula. Only the number in front may change. */
export function Boxes({eq,y=70,lit=[],gap=64,blank=false}:{eq:Equation,y?:number,lit?:string[],gap?:number,blank?:boolean}){
  const width=(t:Term)=>formula(t.f).length*8.6+16
  const row=(side:Term[],cx:number,yy:number)=>{
    const wide=side.reduce((n,t)=>n+width(t)+24,0)+(side.length-1)*16
    let x=cx-wide/2
    return side.map((t,i)=>{const w=width(t),at=x+24;x+=w+40
      return <g key={t.f}>{i>0&&<T x={at-(blank||t.n>1?31:20)} y={yy+6} c="sx-mid">+</T>}<T x={at-5} y={yy+7} at="end" c="sx-mid sx-red">{blank?'?':t.n>1?t.n:''}</T>
        <rect x={at} y={yy-16} width={w} height="32" rx="6" style={{...TINT[lit.includes(t.f)?'gold':'blue'],strokeWidth:1.8}}/><T x={at+w/2} y={yy+5} c="sx-flat">{formula(t.f)}</T></g>})}
  const wide=[...eq.left,...eq.right].reduce((n,t)=>n+width(t)+40,0)
  // Long equations take two lines, reactants above products.
  if(wide>372)return <>{row(eq.left,200,y-gap/2)}<Leads a={[200,y-gap/2+19]} b={[200,y+gap/2-19]}/>{row(eq.right,200,y+gap/2)}</>
  const lw=eq.left.reduce((n,t)=>n+width(t)+40,0),mid=200+(lw-(wide-lw))/2
  return <>{row(eq.left,mid-lw/2-4,y)}<Leads a={[mid-2,y]} b={[mid+16,y]}/>{row(eq.right,mid+(wide-lw)/2+12,y)}</>
}

/** A balancing question: bare formulas first, then the balanced equation with its count. */
export function Balance({eq,solved,p,note}:{eq:string,solved:boolean,p:number,note?:string}){
  const full=read(eq),bare={left:full.left.map(t=>({...t,n:1})),right:full.right.map(t=>({...t,n:1}))},now=solved?full:bare
  return <><Boxes eq={now} y={86}/><Tally eq={now} y={186} p={solved?p*1.5:1}/>
    <T x={200} y={244} c={solved?'sx-mid sx-green':'sx-mid sx-red'}>{solved?'balanced: '+line(full):note??'not balanced yet'}</T></>
}
export const isBalanced=balanced

/* ---------- Partners that change places ---------- */
export type Part=[string,Tone]
const Block=({x,y,part:[name,tone],w=58}:{x:number,y:number,part:Part,w?:number})=><g><rect x={x-w/2} y={y-19} width={w} height="38" rx="9" style={{...TINT[tone],strokeWidth:2}}/><T x={x} y={y+6} c="sx-mid sx-flat">{name}</T></g>

/** A free element takes the place of the one inside a compound. */
export function TakesPlace({free,held,group,p,y=100,lift=46}:{free:Part,held:Part,group:Part,p:number,y?:number,lift?:number}){
  const t=during(p,.2,.75),e=t*t*(3-2*t),up=Math.sin(e*Math.PI)*lift
  return <><T x={90} y={y+44} c="sx-small">free element</T><T x={280} y={y+44} c="sx-small">compound</T>
    <Block x={90+160*e} y={y-up} part={free}/><Block x={250-160*e} y={y+up*.55} part={held}/><Block x={310} y={y} part={group}/>
  </>
}
/** Two compounds exchange partners. */
export function Exchange({a,b,c,d,p,y=100,lift=44}:{a:Part,b:Part,c:Part,d:Part,p:number,y?:number,lift?:number}){
  const t=during(p,.2,.75),e=t*t*(3-2*t),up=Math.sin(e*Math.PI)*lift
  return <><Block x={74} y={y} part={a}/><Block x={268} y={y} part={c}/><Block x={132+194*e} y={y-up} part={b}/><Block x={326-194*e} y={y+up} part={d}/><T x={200} y={y+6} c="sx-mid">+</T></>
}

/* ---------- Apparatus ---------- */
const ink={stroke:'#19283e',strokeWidth:1.8,strokeLinejoin:'round',strokeLinecap:'round'} as const
const glass={fill:'none',stroke:'#5d7799',strokeWidth:2.4,strokeLinejoin:'round',strokeLinecap:'round'} as const

export function Bubbles({x,y,w,h,n=8,fill='#fff'}:{x:number,y:number,w:number,h:number,n?:number,fill?:string}){
  return <>{Array.from({length:n},(_,i)=><circle key={i} cx={x-w/2+(i*.618%1)*w} cy={y} r={2.2+i%3} fill={fill} stroke="#5d7799" strokeWidth="1" className="cx-rise"
    style={{['--rise' as string]:-h+'px',animationDelay:-i*.31+'s'}}/>)}</>
}
export function Fumes({x,y,tone='#8b93a3',p=1,w=26}:{x:number,y:number,tone?:string,p?:number,w?:number}){
  return p<=0?null:<g style={{opacity:clamp(p)*.6}}>{[0,1,2,3,4,5].map(i=><circle key={i} cx={x+(i%3-1)*w/2} cy={y} r={7+i%3*2} fill={tone} className="cx-fume" style={{animationDelay:-i*.5+'s'}}/>)}</g>
}
/** A test tube. solid is what has settled at the bottom. */
export function Tube({x,y,h=120,w=34,level=.55,fill='#cfe3f2',solid=0,solidFill='#fff',label}:{x:number,y:number,h?:number,w?:number,level?:number,fill?:string,solid?:number,solidFill?:string,label?:string}){
  const r=w/2,b=y+h,body=(share:number,colour:string)=>{const top=Math.min(b-r,b-h*share);return <path d={`M${x-r} ${top}V${b-r}A${r} ${r} 0 0 0 ${x+r} ${b-r}V${top}Z`} fill={colour}/>}
  const top=Math.min(b-r,b-h*solid)
  return <g>{level>0&&body(level,fill)}{solid>0&&<>{body(solid,solidFill)}<path d={`M${x-r} ${top}q${r/2}-5 ${r} 0t${r} 0`} fill={solidFill} stroke="#8b93a3" strokeWidth="1.4"/>
    {b-h*solid<b-r&&Array.from({length:9},(_,i)=><circle key={i} cx={x-r+5+(i*.618%1)*(w-10)} cy={top+6+(i+.5)/9*(b-r-top)} r="1.4" fill="#19283e" fillOpacity=".28"/>)}</>}
    <path d={`M${x-r-4} ${y}H${x-r}V${b-r}A${r} ${r} 0 0 0 ${x+r} ${b-r}V${y}H${x+r+4}`} {...glass}/>{label&&<T x={x} y={b+19}>{label}</T>}</g>
}
export function Beaker({x,y,w=90,h=76,level=.6,fill='#cfe3f2',label,children}:{x:number,y:number,w?:number,h?:number,level?:number,fill?:string,label?:string,children?:ReactNode}){
  return <g>{level>0&&<rect x={x-w/2} y={y+h*(1-level)} width={w} height={h*level} fill={fill}/>}{children}<path d={`M${x-w/2-6} ${y-4}L${x-w/2} ${y+3}V${y+h}H${x+w/2}V${y}`} {...glass}/>{label&&<T x={x} y={y+h+19}>{label}</T>}</g>
}
export function Flask({x,y,fill='#e3eef6',children}:{x:number,y:number,fill?:string,children?:ReactNode}){
  return <g><path d={`M${x-34} ${y+66}L${x-48} ${y+96}Q${x-52} ${y+106} ${x-42} ${y+106}H${x+42}Q${x+52} ${y+106} ${x+48} ${y+96}L${x+34} ${y+66}Z`} fill={fill}/>{children}
    <path d={`M${x-17} ${y}H${x-12}V${y+26}L${x-48} ${y+96}Q${x-52} ${y+106} ${x-42} ${y+106}H${x+42}Q${x+52} ${y+106} ${x+48} ${y+96}L${x+12} ${y+26}V${y}H${x+17}`} {...glass}/></g>
}
/** A burner with its flame. y is the tip of the barrel. */
export const Burner=({x,y,on=true}:{x:number,y:number,on?:boolean})=><g>
  {on&&<g className="cx-flicker"><path d={`M${x-10} ${y}C${x-17} ${y-15} ${x-3} ${y-22} ${x} ${y-36}C${x+4} ${y-22} ${x+17} ${y-15} ${x+10} ${y}Z`} fill="#f5a63c"/><path d={`M${x-5} ${y}C${x-8} ${y-8} ${x-1} ${y-12} ${x} ${y-20}C${x+2} ${y-12} ${x+8} ${y-8} ${x+5} ${y}Z`} fill="#5b8fd0"/></g>}
  <path d={`M${x-6} ${y}H${x+6}V${y+22}H${x-6}ZM${x-20} ${y+30}Q${x-18} ${y+22} ${x-6} ${y+22}H${x+6}Q${x+18} ${y+22} ${x+20} ${y+30}Z`} fill="#8b93a3" {...ink}/></g>
/** A white china dish with some powder in it. */
export const Dish=({x,y,fill,shine=false}:{x:number,y:number,fill:string,shine?:boolean})=><g>
  <path d={`M${x-34} ${y}Q${x-14} ${y-17} ${x} ${y-15}T${x+34} ${y}Z`} fill={fill} {...ink}/>{shine&&<path d={`M${x-12} ${y-7}l6-4M${x+4} ${y-6}l7-3`} stroke="#fff" strokeWidth="2"/>}
  <path d={`M${x-50} ${y}H${x+50}Q${x+40} ${y+26} ${x} ${y+27}Q${x-40} ${y+26} ${x-50} ${y}Z`} fill="#fff" {...ink}/></g>
/** t runs from 0, cold, to 1, hot. */
export const Thermometer=({x,y,t,h=96}:{x:number,y:number,t:number,h?:number})=><g>
  <rect x={x-6} y={y} width="12" height={h} rx="6" fill="#fff" {...ink}/><circle cx={x} cy={y+h+4} r="11" fill={t<.4?'#5b8fd0':'#c8452b'} {...ink}/>
  <rect x={x-2.5} y={y+h-(h-12)*clamp(t)} width="5" height={(h-12)*clamp(t)+4} fill={t<.4?'#5b8fd0':'#c8452b'}/>{[.25,.5,.75].map(k=><path key={k} d={`M${x+6} ${y+h*k}h5`} {...ink}/>)}</g>
export const Nail=({x,y,h=84,coat=0,tone='#a5562b'}:{x:number,y:number,h?:number,coat?:number,tone?:string})=>{const d=`M${x-9} ${y}H${x+9}V${y+6}H${x+4}V${y+h-12}L${x} ${y+h}L${x-4} ${y+h-12}V${y+6}H${x-9}Z`
  return <g><path d={d} fill="#aeb8c6" {...ink}/>{coat>0&&<path d={d} fill={tone} {...ink} style={{opacity:clamp(coat)}}/>}</g>}
/** Magnesium ribbon held in tongs. */
export const Ribbon=({x,y,burnt=0}:{x:number,y:number,burnt?:number})=><g>
  <path d={`M${x-96} ${y-26}L${x-8} ${y-2}M${x-96} ${y-10}L${x-8} ${y+4}`} fill="none" stroke="#565e6c" strokeWidth="5" strokeLinecap="round"/>
  <path d={`M${x-12} ${y}q12-7 24 0t${24*(1-burnt)+8} 0`} fill="none" stroke="#9aa5b5" strokeWidth="6" strokeLinecap="round"/></g>
export const Glare=({x,y,p=1}:{x:number,y:number,p?:number})=>p<=0?null:<g transform={`translate(${x} ${y})`} style={{opacity:clamp(p)}}>
  <circle r="40" fill="#fff3c0"/><circle r="22" fill="#fff" stroke="#f3c65e" strokeWidth="2"/>
  <g className="cx-flicker">{Array.from({length:12},(_,i)=><path key={i} d="M0-28V-46" transform={`rotate(${i*30})`} stroke="#e0a52e" strokeWidth="3" strokeLinecap="round"/>)}</g></g>
export const Powder=({x,y,fill='#fff',w=30}:{x:number,y:number,fill?:string,w?:number})=><path d={`M${x-w} ${y}Q${x-w*.4} ${y-w*.55} ${x} ${y-w*.5}T${x+w} ${y}Z`} fill={fill} {...ink}/>
export const Heat=({x,y,p=1}:{x:number,y:number,p?:number})=>p<=0?null:<g className="cx-flicker" style={{opacity:clamp(p)}}>{[-16,0,16].map(d=><path key={d} d={`M${x+d} ${y}q-6-7 0-14t0-14`} fill="none" stroke="#e0561d" strokeWidth="3" strokeLinecap="round"/>)}</g>
/** A hand from the right, fingertips at x. */
export const Hand=({x,y}:{x:number,y:number})=><g fill="#f2c79c" {...ink}><rect x={x+40} y={y-10} width="34" height="22" fill="#7fa0c8"/><rect x={x+16} y={y-15} width="30" height="31" rx="9"/>
  {[0,1,2,3].map(i=><rect key={i} x={x+(i===3?5:i===0?3:0)} y={y-13+i*7} width="25" height="7" rx="3.5"/>)}<path d={`M${x+22} ${y-13}Q${x+16} ${y-25} ${x+8} ${y-25}Q${x+4} ${y-20} ${x+12} ${y-16}L${x+20} ${y-9}`}/></g>
export const Label=({x,y,lines,at='middle',c=''}:{x:number,y:number,lines:string[],at?:'start'|'middle'|'end',c?:string})=><>{lines.map((l,i)=><T key={l} x={x} y={y+i*17} at={at} c={c}>{l}</T>)}</>

/** A choice laid out as cards, for questions about words rather than apparatus. */
export const Cards=({items,p=1,y=132,h=120}:{items:{name:string,note?:string,tone:Tone,art:ReactNode}[],p?:number,y?:number,h?:number})=>{const w=384/items.length
  return <>{items.map((it,i)=>{const x=200+(i-(items.length-1)/2)*w
    return <Show key={it.name} p={i?during(p,i*.8/items.length,i*.8/items.length+.2):1}><rect x={x-w/2+4} y={y-h/2} width={w-8} height={h} rx="12" style={{...TINT[it.tone],strokeWidth:1.6,fillOpacity:.6}}/>
      <g transform={`translate(${x} ${y-12})`}>{it.art}</g><T x={x} y={y+h/2-(it.note?28:14)} c="sx-flat">{it.name}</T>{it.note&&<T x={x} y={y+h/2-11} c="sx-small sx-flat">{it.note}</T>}</Show>})}</>}

export {ink,read,line,formula,term}
