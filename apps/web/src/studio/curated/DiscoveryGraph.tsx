import {useEffect,useId,useRef,useState,type KeyboardEvent} from 'react'

export type Curve={a:number,h:number,k:number}
export type Point={x:number,y:number}
export type Scene={rule:string,work?:string,curve?:Curve,points?:Point[],fold?:number,view:{x:[number,number],y:[number,number]}}

export const height=(c:Curve,x:number)=>c.a*(x-c.h)**2+c.k
export const fmt=(n:number)=>String(+n.toFixed(2)).replace('-','−')
export const pair=(p:Point)=>'('+fmt(p.x)+', '+fmt(p.y)+')'

type Props={
  scene:Scene, curve?:Curve, points:Point[], fold?:number, dot?:Point, moving?:Point,
  focus:string, onPoint:(id:string)=>void
}

// Drawn in real pixels to the space it is given, so labels keep their size on any screen.
export function DiscoveryGraph({scene,curve,points,fold,dot,moving,focus,onPoint}:Props){
  const box=useRef<HTMLDivElement>(null)
  const [{width,H},resize]=useState({width:480,H:260})
  const clip=useId()
  useEffect(()=>{
    const el=box.current
    if(!el)return
    const observer=new ResizeObserver(()=>{if(el.clientWidth&&el.clientHeight)
      resize({width:el.clientWidth,H:Math.min(380,el.clientHeight)})})
    observer.observe(el)
    return ()=>observer.disconnect()
  },[])
  const left=32, right=20, top=18, bottom=22
  const [x0,x1]=scene.view.x,[y0,y1]=scene.view.y
  const X=(x:number)=>left+(x-x0)/(x1-x0)*(width-left-right)
  const Y=(y:number)=>H-bottom-(y-y0)/(y1-y0)*(H-top-bottom)
  const inside=(p:Point)=>p.x>=x0&&p.x<=x1&&p.y>=y0&&p.y<=y1
  const xs=Array.from({length:x1-x0+1},(_,i)=>x0+i)
  // Keep the height labels at least 18 pixels apart.
  const every=2*Math.max(1,Math.ceil((y1-y0)*18/(2*Math.max(1,H-top-bottom))))
  const ys=Array.from({length:y1-y0+1},(_,i)=>y0+i).filter(v=>v%every===0)
  const path=curve&&Array.from({length:241},(_,i)=>{
    const x=x0+(x1-x0)*i/240
    return (i?'L':'M')+X(x).toFixed(1)+' '+Y(Math.max(-60,Math.min(60,height(curve,x)))).toFixed(1)
  }).join(' ')
  const target=(id:string,label:string)=>({
    role:'button',tabIndex:0,'data-target':id,'data-active':focus===id,'aria-label':label,className:'dg-target',
    onClick:()=>onPoint(id),
    onKeyDown:(e:KeyboardEvent)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onPoint(id)}}
  })
  // Each label takes the first free spot around its point, so labels never sit on each other.
  const marks=[...points.filter(inside).map((p,i)=>({p,id:'point'+i,className:'dg-point',text:pair(p)})),
    ...(dot?[{p:dot,id:'dot',className:'dg-dot',text:pair(dot)+(dot.y>y1?' ↑':dot.y<y0?' ↓':'')}]:[]),
    ...(moving?[{p:moving,id:'move',className:'dg-dot',text:pair(moving)}]:[])]
    .map(mark=>({...mark,cx:X(mark.p.x),cy:Y(Math.max(y0,Math.min(y1,mark.p.y)))}))
  type Box=[number,number,number,number]
  const taken:Box[]=marks.map(m=>[m.cx-9,m.cy-9,m.cx+9,m.cy+9])
  const hits=(a:Box,b:Box)=>a[0]<b[2]&&b[0]<a[2]&&a[1]<b[3]&&b[1]<a[3]
  const placed=marks.map(mark=>{
    const {cx,cy,text}=mark
    const wide=text.length*7.4+6, half=wide/2
    const high=mark.p.y<0
    const above:[number,number][]=[[cx,cy-13],[cx-half-6,cy-9],[cx+half+6,cy-9]]
    const below:[number,number][]=[[cx,cy+23],[cx-half-6,cy+19],[cx+half+6,cy+19]]
    const beside:[number,number][]=[[cx-half-12,cy+5],[cx+half+12,cy+5]]
    const spots=[...(high?below:above),...beside,...(high?above:below)]
      .map(([x,y])=>[Math.max(half,Math.min(width-half,x)),y] as [number,number])
    const area=([x,y]:[number,number]):Box=>[x-half,y-13,x+half,y+4]
    const free=spots.find(spot=>{const b=area(spot);return b[1]>=0&&b[3]<=H-bottom+4&&!taken.some(t=>hits(b,t))})??spots[0]
    taken.push(area(free))
    return {...mark,x:free[0],y:free[1]}
  })
  return <div ref={box} className="dg">
    <svg width={width} height={H} viewBox={'0 0 '+width+' '+H} role="group" aria-label={'Graph. '+scene.rule}>
      <clipPath id={clip}><rect x={left} y={top} width={width-left-right} height={H-top-bottom}/></clipPath>
      <g aria-hidden="true">
        {xs.map(v=><g key={'x'+v}><path className="dg-grid" d={'M'+X(v)+' '+top+'V'+(H-bottom)}/>
          <text className="dg-tick" x={X(v)} y={H-7} textAnchor="middle">{fmt(v)}</text></g>)}
        {ys.map(v=><g key={'y'+v}><path className="dg-grid" d={'M'+left+' '+Y(v)+'H'+(width-right)}/>
          <text className="dg-tick" x={left-7} y={Y(v)+4} textAnchor="end">{fmt(v)}</text></g>)}
      </g>
      <g {...target('yAxis','y-axis')}>
        <path className="dg-hit" d={'M'+X(0)+' '+top+'V'+(H-bottom)}/>
        <path className="dg-axis" d={'M'+X(0)+' '+top+'V'+(H-bottom)}/>
        <text className="dg-name" x={X(0)} y={top-6} textAnchor="middle">y</text>
      </g>
      <g {...target('xAxis','x-axis')}>
        <path className="dg-hit" d={'M'+left+' '+Y(0)+'H'+(width-right)}/>
        <path className="dg-axis dg-ground" d={'M'+left+' '+Y(0)+'H'+(width-right)}/>
        <text className="dg-name" x={width-9} y={Y(0)+5} textAnchor="middle">x</text>
      </g>
      {path&&<g {...target('curve','Curve '+scene.rule)} clipPath={'url(#'+clip+')'}>
        <path className="dg-hit" d={path}/><path className="dg-curve" d={path}/>
      </g>}
      {fold!==undefined&&<g {...target('fold','Mirror line x = '+fmt(fold))}>
        <path className="dg-hit" d={'M'+X(fold)+' '+top+'V'+(H-bottom)}/>
        <path className="dg-fold" d={'M'+X(fold)+' '+top+'V'+(H-bottom)}/>
      </g>}
      {dot&&<path className="dg-drop" d={'M'+X(dot.x)+' '+Y(0)+'V'+Y(Math.max(y0,Math.min(y1,dot.y)))}/>}
      {placed.map(mark=><g key={mark.id} {...target(mark.id,mark.text)}>
        <circle cx={mark.cx} cy={mark.cy} r={18} className="dg-hit"/>
        <circle cx={mark.cx} cy={mark.cy} r={focus===mark.id?9:7} className={mark.className}/>
      </g>)}
      {placed.map(mark=><text key={mark.id} x={mark.x} y={mark.y} textAnchor="middle" className="dg-label"
        onClick={()=>onPoint(mark.id)} aria-hidden="true">{mark.text}</text>)}
    </svg>
  </div>
}
