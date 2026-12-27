import {useLayoutEffect,useRef,type ReactNode} from 'react'
import type {BoardCue} from './types'
import {inkPaths} from './inkPaths'
import './ink.css'

// The playback scheduler owns progress. Mounting a frame late or opening a
// completed turn must never restart an animation from wall-clock time.
export function Ink({block,children}:{block:BoardCue,children:ReactNode}){
  const ref=useRef<HTMLDivElement>(null)
  const clock=block.ink
  useLayoutEffect(()=>{
    if(!clock)return
    const root=ref.current
    const path=root?.querySelector<SVGPathElement>('.bv-plot-curve')
    const pen=root?.querySelector<SVGGElement>('.bv-plot-pen')
    const marks=root?.querySelectorAll<HTMLElement>('.bv-plot-mark,.bv-plot-pill')
    // The plot renderer emits one M or L for every finite sample. Reveal from
    // left to right, preserving breaks between branches at poles.
    const points=path?.getAttribute('d')?.match(/[ML] [^ML]+/g)?.map(s=>s.trim().split(' ').slice(1).map(Number))
    const paint=()=>{
      root?.style.setProperty('--ink',String(clock.progress))
      if(!path||!points?.length||!pen)return
      const t=Math.max(0,Math.min(1,(clock.progress-.08)/.74))
      const [x,y]=points[Math.floor(t*(points.length-1))]
      const box=path.ownerSVGElement!.viewBox.baseVal
      path.style.clipPath=t===1?'none':'inset(0 '+Math.max(0,box.width-x)+'px 0 0) view-box'
      pen.setAttribute('transform','translate('+x+' '+y+')')
      pen.setAttribute('visibility',t>0&&t<1&&y>0&&y<box.height?'visible':'hidden')
      marks?.forEach((node,i)=>{
        const n=marks.length/2
        node.style.visibility=clock.progress>=.82+.17*((i%n)/n)?'visible':'hidden'
      })
    }
    paint()
    clock.paint=paint
    return ()=>{clock.paint=undefined}
  },[clock])
  return <div ref={ref} className="board-ink">{children}</div>
}

export function Sketch({symbols}:{symbols:string[]}){
  const width=symbols.length*94-30
  return <svg className="ink-art" viewBox={`0 0 ${width} 64`} style={{width:width*1.12}}
      fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {symbols.map((symbol,i)=><g key={i} transform={`translate(${94*i} 0)`}>
      {i>0&&<path d="M-26 33Q-16 30 -5 32L-12 25M-5 32L-12 39" stroke="#b04328"
        pathLength="1" style={{strokeDashoffset:`clamp(0, ${i*4} - var(--ink,1) * ${symbols.length*4}, 1)`}}/>}
      <path d={inkPaths[symbol]} pathLength="1"
        style={{strokeDashoffset:`clamp(0, ${i+1} - var(--ink,1) * ${symbols.length}, 1)`}}/>
    </g>)}
  </svg>
}


// One continuous pen path per character for short arithmetic and linear equations.
// Keep the original typesetter for powers, units and complex expressions.
const glyph:Record<string,string>={
  '0':'M10 3C0 0 -2 25 7 24C16 24 19 1 10 3',
  '1':'M3 9L10 3 7 24M2 24H13',
  '2':'M2 9C3 0 18 0 13 10Q11 15 1 24L14 23',
  '3':'M2 5Q19 -2 9 12C20 13 12 29 1 22',
  '4':'M12 24L13 3 1 17H16',
  '5':'M15 3L5 4 3 13C18 5 17 30 1 22',
  '6':'M13 3C2 6 -4 25 7 24C17 24 17 8 3 15',
  '7':'M2 4L15 3Q7 13 5 24',
  '8':'M10 13C-5 4 16 -2 14 7C13 14 -1 13 2 21C5 29 22 20 10 13',
  '9':'M13 10C13 -1 1 2 2 11Q4 19 13 11Q11 21 4 24',
  x:'M3 10Q8 10 13 24M14 10L1 24', y:'M3 10Q3 28 13 15L15 10Q11 37 1 28',
  '+':'M1 14H15M8 7V21','-':'M2 14H14','=':'M1 11H15M1 18H15',
  '/':'M1 26L16 2','×':'M2 9L14 21M14 9L2 21','.':'M7 23l1 1',
  '(':'M13 2Q-4 15 10 27',')':'M5 2Q20 15 3 27'
}
export function EquationInk({label}:{label:string}){
  const chars=Array.from(label.replace(/−/g,'-').replace(/\s/g,''))
  if(!chars.length || chars.length>18 || chars.some(c=>!glyph[c]))return null
  const w=20*chars.length+4
  return <svg className="ink-equation" viewBox={`0 0 ${w} 34`} width={w} aria-hidden="true"
    stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none">
    {chars.map((c,i)=><path key={i} d={glyph[c]} transform={`translate(${i*20+3} 1)`}
       pathLength="1" strokeDasharray="1" style={{strokeDashoffset:`clamp(0, ${i+1} - var(--ink,1) * ${chars.length}, 1)`}}/>)}
  </svg>
}
