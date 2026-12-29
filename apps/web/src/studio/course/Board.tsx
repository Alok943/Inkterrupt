import {useId} from 'react'

// The lesson's one visual. Every item can be tapped to ask the tutor about it.
export type Item={id:string,type:string,at?:number,text?:string,note?:string,title?:string,ok?:boolean,
  x2?:number,x?:number,one?:number,crossed?:number,chips?:string[],lit?:number[],rows?:string[][],
  input?:string,rule?:string,output?:string,values?:(number|null)[],
  poly?:number[],xRange?:[number,number],yRange?:[number,number],marks?:[number,number][],label?:string}

function Tiles({item}:{item:Item}){
  const {x2=0,x=0,one=0,crossed=0}=item
  return <span className="bd-tiles">
    {x2>0&&<span className="bd-group">{Array.from({length:x2},(_,i)=>
      <i key={i} className="bd-square" data-crossed={i>=x2-crossed||undefined}>x²</i>)}</span>}
    {x>0&&<span className="bd-group">{Array.from({length:x},(_,i)=><i key={i} className="bd-strip">x</i>)}</span>}
    {one>0&&<span className="bd-group bd-units">{Array.from({length:one},(_,i)=><i key={i} className="bd-unit">1</i>)}</span>}
  </span>
}

function Heights({item}:{item:Item}){
  return <span className="bd-heights">{(item.values??[]).map((h,t)=>
    <span key={t} data-lit={item.lit?.includes(t)||undefined}>
      <span className="bd-air">{h!==null&&<i style={{bottom:h*22+'%'}}/>}</span>
      <b>{h===null?'?':h+' m'}</b><small>t = {t}</small>
    </span>)}</span>
}

const signed=(n:number)=>String(n).replace('-','−')

function Graph({item}:{item:Item}){
  const {poly=[],xRange=[-5,5],yRange=[-6,6],marks=[],label=''}=item
  const [left,right]=xRange,[low,high]=yRange
  const X=(x:number)=>26+(x-left)/(right-left)*282
  const Y=(y:number)=>12+(high-y)/(high-low)*188
  const clip='graph'+useId().replace(/:/g,'')
  const step=[1,2,4,5,10,20].find(s=>(high-low)/s<=7)??25
  const columns=Array.from({length:Math.floor(right)-Math.ceil(left)+1},(_,i)=>Math.ceil(left)+i)
  const rows=Array.from({length:Math.floor(high/step)-Math.ceil(low/step)+1},(_,i)=>(Math.ceil(low/step)+i)*step)
  const curve=Array.from({length:181},(_,i)=>{
    const x=left+(right-left)*i/180
    return X(x).toFixed(1)+','+Y(poly.reduce((total,c)=>total*x+c,0)).toFixed(1)
  }).join(' ')
  // The axes stay inside the frame even when zero is outside the range shown.
  const axisY=Y(Math.min(high,Math.max(low,0))),axisX=X(Math.min(right,Math.max(left,0)))
  return <>
    <span className="bd-math bd-small">{label}</span>
    <svg viewBox="0 0 320 220" role="img" aria-label={'Graph of '+label}>
      <clipPath id={clip}><rect x="26" y="12" width="282" height="188"/></clipPath>
      {columns.map(x=><path key={'x'+x} className="bd-grid" d={'M'+X(x)+' 12V200'}/>)}
      {rows.map(y=><path key={'y'+y} className="bd-grid" d={'M26 '+Y(y)+'H308'}/>)}
      <path className="bd-axis" d={'M26 '+axisY+'H308M'+axisX+' 12V200'}/>
      {/* A marked zero names its own number, so the tick under it is left out. */}
      {columns.filter(x=>x!==0&&!marks.some(([a,b])=>a===x&&b===0)).map(x=><text key={x} x={X(x)} y={axisY+13} textAnchor="middle">{signed(x)}</text>)}
      {rows.filter(y=>y!==0).map(y=><text key={y} x={axisX-5} y={Y(y)+4} textAnchor="end">{signed(y)}</text>)}
      <text x="314" y={axisY+4} className="bd-name">x</text><text x={axisX+6} y="10" className="bd-name">y</text>
      <polyline className="bd-curve" points={curve} clipPath={'url(#'+clip+')'}/>
      {marks.map(([x,y])=><g key={x+','+y}>
        <circle cx={X(x)} cy={Y(y)} r="5"/>
        <text className="bd-point" x={x===0?X(x)+9:Math.min(290,Math.max(44,X(x)))} y={Y(y)+(y>0||Y(y)>186?-9:17)}
          textAnchor={x===0?'start':'middle'}>
          ({signed(x)}, {signed(y)})</text>
      </g>)}
    </svg>
  </>
}

function Content({item}:{item:Item}){
  switch(item.type){
    case 'math':return <><span className="bd-math">{item.text}</span>{item.note&&<small>{item.note}</small>}</>
    case 'tiles':return <Tiles item={item}/>
    case 'chips':return <span className="bd-chips">{item.chips!.map((chip,i)=>
      <b key={i} data-lit={item.lit?.includes(i)||undefined}>{chip}</b>)}</span>
    case 'terms':return <span className="bd-terms">
      <small>Term</small><small>Coefficient</small><small>Power</small>
      {item.rows!.flatMap((row,i)=>row.map((cell,j)=><span key={i+'-'+j}>{cell}</span>))}
    </span>
    case 'rule':return <><b className="bd-title">{item.title}</b><span>{item.text}</span></>
    case 'check':return <span className="bd-check" data-ok={item.ok}>{item.ok?'✓':'✗'} {item.text}</span>
    case 'machine':return <span className="bd-machine">
      <span><small>input</small><b>{item.input}</b></span><i aria-hidden="true">→</i>
      <span className="bd-formula">{item.rule}</span><i aria-hidden="true">→</i>
      <span><small>output</small><b>{item.output}</b></span>
    </span>
    case 'heights':return <Heights item={item}/>
    case 'graph':return <Graph item={item}/>
    default:return null
  }
}

export function Board({items,selected,onSelect}:{items:(Item&{isNew?:boolean})[],selected:string,onSelect?:(id:string)=>void}){
  return <div className="bd">{items.map(item=>
    <button type="button" key={item.id} className="bd-item" data-kind={item.type} data-target={item.id}
      data-new={item.isNew||undefined} aria-pressed={onSelect?selected===item.id:undefined}
      disabled={!onSelect} onClick={()=>onSelect?.(item.id)}>
      <Content item={item}/>
    </button>)}</div>
}
