import type {BoardCue} from './types'

// Only the session's played-PCM cursor advances ink. A new cue finishes the
// previous stroke. An interruption leaves the last painted frame intact.
export class InkClock {
  private active?: {ink:NonNullable<BoardCue['ink']>,start:number,duration:number}
  get busy(){return !!this.active}

  start(cue:BoardCue,played:number){
    this.advance(played,true)
    if(!['sketch','step','math','note','plot'].includes(cue.kind))return
    const duration=cue.kind==='plot'?4200:Math.min(2100,550+(cue.symbols?.length??0)*320+cue.labels.join('').length*20)
    const ink={progress:0}
    cue.ink=ink
    this.active={ink,start:played,duration}
  }

  advance(played:number,done=false){
    if(!this.active)return
    const {ink,start,duration}=this.active
    ink.progress=done?1:Math.max(0,Math.min(1,(played-start)/duration))
    ink.paint?.()
    if(ink.progress===1)this.freeze()
  }

  freeze(){this.active=undefined}
}
