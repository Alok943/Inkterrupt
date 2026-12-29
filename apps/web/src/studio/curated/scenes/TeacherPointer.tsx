import {useLayoutEffect,useRef} from 'react'
import type {Point2D} from './types'

type TeacherPointerProps = {targetId:string, point:Point2D, progress:number}

// Keep the target coordinates exact. Place the visible tip outside the printed label.
export function TeacherPointer({targetId,point,progress}:TeacherPointerProps){
  const ref=useRef<SVGGElement>(null)
  useLayoutEffect(()=>{
    const el=ref.current
    const svg=el?.ownerSVGElement
    if(!el||!svg)return
    const matrix=svg.getScreenCTM()
    if(!matrix)return
    const labels=Array.from(svg.querySelectorAll('text'),t=>t.getBoundingClientRect())
    const {width,height}=svg.viewBox.baseVal
    const pad=9
    for(const offset of [12,19,26,34,42]){
      for(const [dx,dy,angle] of [[0,1,0],[0,-1,180],[1,0,-90],[-1,0,90]]){
        const x=point.x+dx*offset, y=point.y+dy*offset
        if(x<pad||x>width-pad||y<pad||y>height-pad)continue
        const pos=new DOMPoint(x,y).matrixTransform(matrix)
        const r=pad*matrix.a
        if(labels.some(b=>b.width&&b.left<pos.x+r&&b.right>pos.x-r&&b.top<pos.y+r&&b.bottom>pos.y-r))continue
        el.setAttribute('transform', 'translate('+x+' '+y+') rotate('+angle+')')
        el.style.visibility='visible'
        return
      }
    }
    el.style.visibility='hidden'
  })
  return <g ref={ref} className="cs-pointer" data-pointer-target={targetId}
    data-pointer-x={point.x.toFixed(1)} data-pointer-y={point.y.toFixed(1)}
    data-progress-fraction={progress} aria-hidden="true">
    <path d="M0 -7 L7 5 Q7 7 5 7 L-5 7 Q-7 7 -7 5 Z" fill="#ce451c" stroke="white" strokeWidth="1.6" strokeLinejoin="round"/>
  </g>
}
