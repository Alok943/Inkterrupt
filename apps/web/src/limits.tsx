import {useState} from 'react'
import './limits.css'

// Absent on a local server, which has no limits.
export type Access={tier?:'public'|'vip'|'byok',remainingTurns?:number|null,maxTurns?:number|null,publicPoolOpen?:boolean}
export type Limit='turns'|'pool'|'mode'

const STORE='inkterrupt.sarvamKey'

export function ownKey(){
  try{return sessionStorage.getItem(STORE)||''}catch{return ''}
}
function saveKey(value:string){
  if(!/^[\x21-\x7e]{1,128}$/.test(value)) return false
  try{sessionStorage.setItem(STORE,value);return true}catch{return false}
}
export function forgetKey(){
  try{sessionStorage.removeItem(STORE)}catch{/* Storage is blocked, so nothing was saved. */}
}

async function unlock(token:string){
  try{
    const res=await fetch('/api/unlock',{method:'POST',keepalive:true,
      headers:{'content-type':'application/json'},body:JSON.stringify({token})})
    return res.ok
  }catch{return false}
}

// Runs once at load. The token leaves the address bar before anything is drawn or shared on screen.
// #judge= also works and, unlike ?judge=, never reaches a server access log.
export const judgeLink:Promise<boolean|null>=(()=>{
  const url=new URL(location.href)
  const hash=new URLSearchParams(url.hash.slice(1))
  const token=url.searchParams.get('judge')??hash.get('judge')
  if(token===null) return Promise.resolve(null)
  url.searchParams.delete('judge')
  if(hash.has('judge')) url.hash=''
  history.replaceState(history.state,'',url)
  return unlock(token)
})()

export function limitOf(access:Access,handsFree=false):Limit|null{
  if(access.tier!=='public') return null
  if(access.publicPoolOpen===false) return 'pool'
  if(access.remainingTurns===0) return 'turns'
  return handsFree?'mode':null
}

export function TurnsLeft({access}:{access:Access}){
  const n=access.remainingTurns
  if(access.tier==='byok') return <span className="turns-left">Using your Sarvam key <button type="button" onClick={()=>{forgetKey();location.reload()}}>Remove</button></span>
  if(access.tier!=='public'||typeof n!=='number') return null
  return <span className="turns-left" role="status">{n===0?'Last free voice question':`${n} free voice question${n===1?'':'s'} left`}</span>
}

const copy:Record<Limit,[string,string]>={
  turns:['That was your last free voice question for now.','More open up over the next 6 hours. You can keep learning without the microphone.'],
  pool:['Today’s free voice questions are used up.','They reset at midnight IST. You can keep learning without the microphone.'],
  mode:['Ask out loud in the voice playground.','Live voice on this public demo uses hold to talk.']
}

export function LimitCard({limit,retry}:{limit:Limit,retry:()=>void}){
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  const [title,note]=copy[limit]
  return <section className="limit-card" aria-label="Voice limit" data-limit={limit}>
    <h2>{title}</h2>
    <p>{note}</p>
    <nav aria-label="Interactive labs">
      {limit==='mode'&&<a href="?topic=playground">Voice playground</a>}
      <a href="?lesson=draw">Draw her ride</a>
      <a href="?lesson=eclipse">Solar eclipses</a>
      <a href="?lesson=mixtures">Separating mixtures</a>
    </nav>
    <details name="voice-access">
      <summary>Have a hackathon judge code?</summary>
      <form onSubmit={async e=>{
        e.preventDefault()
        const form=e.currentTarget
        const token=String(new FormData(form).get('code')).trim()
        if(!token||busy) return
        setBusy(true);setError('')
        const ok=await unlock(token)
        setBusy(false)
        if(ok){form.reset();retry()}else setError('That code was not accepted. Check it and try again.')
      }}>
        <label>Judge code<input name="code" autoComplete="off" spellCheck={false} maxLength={200} required/></label>
        <button disabled={busy}>{busy?'Checking…':'Unlock voice'}</button>
      </form>
    </details>
    <details name="voice-access">
      <summary>Use your own Sarvam API key</summary>
      <form onSubmit={e=>{
        e.preventDefault()
        const form=e.currentTarget
        if(saveKey(String(new FormData(form).get('key')).trim())){form.reset();setError('');retry()}
        else setError('That key could not be used. Paste it again without spaces.')
      }}>
        <label>API key<input name="key" type="password" autoComplete="off" maxLength={128} required/></label>
        <button>Use this key</button>
        <small>Kept in this tab only. Our server uses it while you are connected and never saves it. Sarvam bills your account.</small>
      </form>
    </details>
    {error&&<p role="alert" className="limit-error">{error}</p>}
  </section>
}
