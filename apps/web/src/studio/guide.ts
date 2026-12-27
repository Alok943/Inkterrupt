import type {Focus} from '../lesson/FilterLab'

// Bulbul's continuous stream has no word offsets. Use one subject per reply,
// never switch the diagram on later captions that may arrive ahead of speech.
export function firstSubject(phrase:string):Focus|undefined {
  const match=phrase.match(/(?<sand>\b(?:sand|grains?|ret|reth)\b|रेत|बालू)|(?<salt>\b(?:salt|namak|blue dots?)\b|नमक|नीले बिंदु)|(?<paper>\b(?:filter paper|paper|fibres?|fibers?|kaagaz|kagaz)\b|काग(?:ज़|ज|ज़)|फ़?िल्टर पेपर|रेशे)/iu)
  if(!match?.groups) return
  return match.groups.sand?'sand':match.groups.salt?'salt':'paper'
}

export type Guide = {subject?:Focus, paused:boolean, flowing:boolean, elapsed:()=>number}
