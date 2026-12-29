// Keeps what is being taught in view by moving the board's own scroll area, never the whole page.
export function follow(el:Element|null|undefined,align:'start'|'nearest'='nearest'){
  if(!el)return
  let box=el.parentElement
  while(box&&box!==document.body){
    if(box.scrollHeight>box.clientHeight+1&&/auto|scroll/.test(getComputedStyle(box).overflowY))break
    box=box.parentElement
  }
  if(!box||box===document.body){
    // Very short screens scroll as a page. There is no inner area to move.
    if(document.documentElement.scrollHeight>innerHeight+1&&getComputedStyle(document.body).overflowY!=='hidden')
      el.scrollIntoView({block:align})
    return
  }
  const a=el.getBoundingClientRect(),b=box.getBoundingClientRect()
  if(align==='start')box.scrollTop+=a.top-b.top
  else if(a.bottom>b.bottom)box.scrollTop+=Math.min(a.bottom-b.bottom,a.top-b.top)
  else if(a.top<b.top)box.scrollTop+=a.top-b.top
}
