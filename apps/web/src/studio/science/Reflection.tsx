import {useEffect,useRef,useState,type FormEvent,type PointerEvent as ReactPointerEvent,type ReactNode} from 'react'
import './reflection.css'

// Class 10 Science, Light: reflection and plane mirrors. Captions only: no audio, no speech, no network.
// One clock drives each caption and its drawing, so Pause and Replay control both.

type Kind='teach'|'predict'|'explore'|'choice'|'number'|'target'
type SceneId='problem'|'predict'|'explore'|'pattern'|'laws'|'why'|'normal'|'example'|'image'|'imageCheck'|'target'|'transfer'|'recap'
type Step={
  id:SceneId,section:string,title:string,kind:Kind,beats:string[],
  prompt?:string,options?:string[],answer?:number,unit?:string,
  wrong?:Record<string,string>,fallback?:string,hints?:string[],right?:string
}

const STEPS:Step[]=[
  {id:'problem',section:'The problem',title:'Torch, mirror and a dark corner',kind:'teach',beats:[
    'Meera को अंधेरे कोने में रखे star पर torch की रोशनी डालनी है, पर सीधा रास्ता बंद है। उसके पास एक flat mirror है।',
    'Ray mirror से टकराकर किस तरफ जाएगी? अगर यह पता हो, तो वो torch सही angle पर पकड़ सकती है।']},
  {id:'predict',section:'Predict',title:'Where will the ray go?',kind:'predict',
    beats:['पहले अनुमान लगाओ। Ray mirror पर टकराने वाली है। A, B और C में से कौन-सा रास्ता लेगी?'],
    prompt:'Which path will the ray take?',options:['A','B','C'],answer:1,
    wrong:{0:'A बहुत खड़ा निकल गया। देखो, आने वाली ray कितनी तिरछी है।',2:'C बहुत लेटा हुआ है। आने वाली ray इतनी लेटी हुई नहीं है।'},
    hints:['आने वाली ray का तिरछापन देखो।','बाईं और दाईं तरफ को एक जैसा सोचो।'],
    right:'हाँ, B. अब नापकर देखते हैं कि यह हर angle पर क्यों होता है।'},
  {id:'explore',section:'Discover',title:'Change the angle and measure',kind:'explore',
    beats:['Ray को drag करो या slider खिसकाओ। तीन अलग angles पर reading note करो। Dashed line mirror पर 90° की है, इसे normal कहते हैं।']},
  {id:'pattern',section:'Discover',title:'Find the pattern',kind:'choice',
    beats:['अपनी readings देखो। i आने वाली ray और normal के बीच का angle है, r लौटती ray और normal के बीच का।'],
    prompt:'What rule do your readings show?',options:['r = i','r = 90° − i','r = 2i'],answer:0,
    wrong:{1:'90° − i तो ray और mirror surface के बीच का angle होता है, normal से नहीं।',2:'r दोगुना नहीं हुआ। Table की एक row के दोनों numbers साथ पढ़ो।'},
    hints:['एक row लो और दोनों numbers की तुलना करो।','क्या किसी भी row में दोनों numbers अलग हैं?'],
    right:'हाँ। हर reading में r, i के बराबर है।'},
  {id:'laws',section:'The idea',title:'The two laws of reflection',kind:'teach',beats:[
    'जिस point पर ray टकराती है, वहाँ mirror पर 90° की line खींचो। यही normal है, और दोनों angles इसी से नापते हैं।',
    'पहला law: angle of incidence i हमेशा angle of reflection r के बराबर होता है।',
    'दूसरा law: incident ray, normal और reflected ray, तीनों एक ही plane में होते हैं। यानी तीनों एक ही flat कागज़ पर बन सकते हैं।']},
  {id:'why',section:'The idea',title:'Why the two sides match',kind:'teach',beats:[
    'एक आसान picture: ray की चाल के दो हिस्से सोचो। एक mirror के साथ-साथ, और एक mirror की तरफ।',
    'टकराने पर साथ वाला हिस्सा वैसा ही रहता है, और mirror की तरफ वाला बस उल्टा हो जाता है। इसलिए दोनों तरफ का तिरछापन बराबर।']},
  {id:'normal',section:'Check',title:'Straight down the normal',kind:'choice',
    beats:['अब एक खास case: torch mirror के बिल्कुल सीधे ऊपर है, और ray normal के साथ-साथ आती है।'],
    prompt:'A ray travels along the normal. What happens?',
    options:['It returns along the same path','It turns to run along the mirror','It reflects at 45°'],answer:0,
    wrong:{1:'वो r = 90° होता, पर यहाँ i कितना है, यह देखो।',2:'45° तब आता जब i भी 45° होता।'},
    hints:['यहाँ ray और normal के बीच कितना angle है?','i = 0° है। First law के हिसाब से r कितना होगा?'],
    right:'सही। i = 0°, इसलिए r = 0°: ray उसी रास्ते से वापस आती है।'},
  {id:'example',section:'Worked example',title:'Given the angle with the surface',kind:'teach',beats:[
    'सवाल: एक ray mirror की surface से 30° का angle बनाती है। i, r, और दोनों rays के बीच का angle निकालो।',
    'ध्यान से: 30° surface से है। Normal surface से 90° पर है, इसलिए i = 90° − 30° = 60°.',
    'First law से r = 60°. दोनों rays के बीच का angle है i + r = 120°.']},
  {id:'image',section:'Plane mirror',title:'Where is the image?',kind:'teach',beats:[
    'Object की नोक से कई rays निकलती हैं। दो को देखो: mirror से टकराकर दोनों law के हिसाब से लौटती हैं और आँख तक पहुँचती हैं।',
    'आँख को लगता है rays सीधी आई हैं। उन्हें पीछे बढ़ाओ, तो वे mirror के पीछे एक point पर मिलती हैं। वहीं image दिखती है।',
    'वहाँ कोई रोशनी असल में नहीं पहुँचती, इसलिए image virtual है। वो सीधी है, उतनी ही बड़ी है, और उतनी ही दूर पीछे है।',
    'Image में बायाँ और दायाँ बदल जाते हैं। इसीलिए ambulance पर शब्द उल्टा लिखा जाता है, ताकि आगे वाली गाड़ी के mirror में सीधा पढ़ा जाए।']},
  {id:'imageCheck',section:'Check',title:'You and your image',kind:'number',
    beats:['Slider से object खिसकाकर देखो कि image कैसे चलती है। फिर इस सवाल का जवाब दो।'],
    prompt:'You stand 2 m from a plane mirror, then walk 0.5 m closer. How far are you from your image now?',answer:3,unit:'m',
    wrong:{'1.5':'1.5 m तो तुमसे mirror तक की दूरी है। Image mirror के पीछे है।','4':'4 m चलने से पहले की दूरी है।','3.5':'Image भी 0.5 m पास आती है, सिर्फ़ तुम नहीं।'},
    fallback:'पहले नई दूरी mirror तक निकालो, फिर image को उतना ही पीछे रखो।',
    hints:['चलने के बाद तुम mirror से कितनी दूर हो?','Image mirror के पीछे उतनी ही दूर है। दोनों दूरियाँ जोड़ो।'],
    right:'सही, 3 m: 1.5 m आगे और 1.5 m पीछे।'},
  {id:'target',section:'Your turn',title:'Aim the torch at the star',kind:'target',
    beats:['अब Meera की problem हल करो। Torch का angle बदलो, ताकि reflected ray star पर लगे।'],
    hints:['Ray star से पहले उतर रही है या आगे निकल रही है? उसके हिसाब से i बदलो।','i बढ़ाने पर लौटती ray दाईं तरफ आगे पहुँचती है। 50° और 60° के बीच try करो।'],
    right:'लग गया! देखो: star की image से torch तक सीधी line उसी point से जाती है जहाँ ray टकराती है।'},
  {id:'transfer',section:'Your turn',title:'A new ray',kind:'number',
    beats:['आख़िरी सवाल, नए numbers के साथ। पहले सोचो कि angle किस line से दिया गया है।'],
    prompt:'A ray makes 25° with a plane mirror’s surface. What is the angle between the incident and reflected rays?',answer:130,unit:'°',
    wrong:{'50':'आपने surface वाला angle दोगुना किया। i normal से नापा जाता है।','65':'65° तो i है। दोनों rays के बीच i और r दोनों आते हैं।','25':'25° surface से है। पहले i निकालो।','90':'Normal से नापकर i निकालो, फिर r जोड़ो।'},
    fallback:'तीन कदम: surface angle से i, फिर r, फिर दोनों का जोड़।',
    hints:['पहले i निकालो: normal mirror से 90° पर है।','r = i होता है। दोनों rays के बीच i + r है।'],
    right:'सही, 130°: i = 65°, r = 65°.'},
  {id:'recap',section:'Recap',title:'What to remember',kind:'teach',beats:[
    'तीन बातें: angle normal से नापो, i = r होता है, और plane mirror की image virtual होती है, उतनी ही दूर पीछे।']}
]

const PROMPTED=STEPS.filter(s=>['choice','number','target'].includes(s.kind))
const duration=(text:string)=>Math.min(11000,Math.max(3500,1800+text.split(/\s+/).length*380))
const clamp=(n:number,low=0,high=1)=>Math.min(high,Math.max(low,n))
const rad=(deg:number)=>deg*Math.PI/180

type Answer={picked?:number,message?:string,solved?:boolean,shown?:boolean,missed?:boolean,hints:number}
const BLANK:Answer={hints:0}

/* ---------- Drawing ---------- */
type Point=[number,number]
const along=(a:Point,b:Point,p:number):Point=>[a[0]+(b[0]-a[0])*p,a[1]+(b[1]-a[1])*p]

/** A straight ray drawn from a towards b as p goes 0 to 1, with an arrowhead once it passes midway. */
function Ray({a,b,p=1,tone='in',dashed=false,arrow=true,dot=false}:{a:Point,b:Point,p?:number,tone?:'in'|'out'|'faint'|'back',dashed?:boolean,arrow?:boolean,dot?:boolean}){
  if(p<=0)return null
  const end=along(a,b,clamp(p)),mid=along(a,b,.56)
  const turn=Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI
  return <g className={'rx-ray rx-'+tone}>
    <line x1={a[0]} y1={a[1]} x2={end[0]} y2={end[1]} strokeDasharray={dashed?'6 5':undefined}/>
    {arrow&&p>.56&&<path d="M-6-5L6 0L-6 5Z" transform={`translate(${mid[0]} ${mid[1]}) rotate(${turn})`}/>}
    {dot&&p<1&&<circle cx={end[0]} cy={end[1]} r="5"/>}
  </g>
}

/** An arc around c. Angles are degrees from straight up, positive to the right. */
function Arc({c,from,to,r=40,label,tone='in',out=17}:{c:Point,from:number,to:number,r?:number,label?:string,tone?:'in'|'out'|'faint',out?:number}){
  const at=(deg:number,radius:number):Point=>[c[0]+radius*Math.sin(rad(deg)),c[1]-radius*Math.cos(rad(deg))]
  const a=at(from,r),b=at(to,r),text=at((from+to)/2,r+out)
  return <g className={'rx-arc rx-'+tone}>
    {Math.abs(to-from)>.5&&<path d={`M${a[0]} ${a[1]}A${r} ${r} 0 0 ${to>from?1:0} ${b[0]} ${b[1]}`}/>}
    {label&&<text x={text[0]} y={text[1]+5} textAnchor="middle">{label}</text>}
  </g>
}

/** Flat mirror lying along y, silvered underneath. */
function FloorMirror({y}:{y:number}){
  return <g className="rx-mirror">
    {Array.from({length:23},(_,i)=><line key={i} x1={24+i*16} y1={y+12} x2={34+i*16} y2={y+2} className="rx-hatch"/>)}
    <line x1="20" y1={y} x2="380" y2={y}/>
    <text x="376" y={y+30} textAnchor="end">plane mirror</text>
  </g>
}

const Normal=({x,y,top=30,p=1}:{x:number,y:number,top?:number,p?:number})=>p<=0?null:<g className="rx-normal">
  <line x1={x} y1={y} x2={x} y2={y-(y-top)*clamp(p)}/>
  <path d={`M${x} ${y-10}h10v10`}/>
  {p>=1&&<text x={x} y={top-7} textAnchor="middle">normal</text>}
</g>

const Torch=({at,to}:{at:Point,to:Point})=>{
  const turn=Math.atan2(to[1]-at[1],to[0]-at[0])*180/Math.PI
  return <g className="rx-torch" transform={`translate(${at[0]} ${at[1]}) rotate(${turn})`}>
    <rect x="-30" y="-7" width="22" height="14" rx="3"/><path d="M-9-7L2-12V12L-9 7Z"/>
  </g>
}

const Star=({at,lit,faint}:{at:Point,lit?:boolean,faint?:boolean})=><path className="rx-star" data-lit={lit||undefined} data-faint={faint||undefined}
  transform={`translate(${at[0]} ${at[1]})`} d="M0-12L3.5-4L12-3.5L5.5 2L7.5 10.5L0 6L-7.5 10.5L-5.5 2L-12-3.5L-3.5-4Z"/>

const HIT:Point=[200,222]
const from=(deg:number,length=178):Point=>[HIT[0]+length*Math.sin(rad(deg)),HIT[1]-length*Math.cos(rad(deg))]

/** Incident ray, normal and reflected ray at one point, all set by the angle of incidence. */
function Law({angle,pIn=1,pOut=1,pNormal=1,arcs=true,names=false}:{angle:number,pIn?:number,pOut?:number,pNormal?:number,arcs?:boolean,names?:boolean}){
  const a=from(-angle),b=from(angle)
  return <>
    <Normal x={HIT[0]} y={HIT[1]} top={30} p={pNormal}/>
    <Ray a={a} b={HIT} p={pIn} dot/>
    <Ray a={HIT} b={b} p={pOut} tone="out" dot/>
    {arcs&&pNormal>=1&&pIn>=1&&<Arc c={HIT} from={-angle} to={0} label={'i = '+angle+'°'} out={angle<25?42:24}/>}
    {arcs&&pOut>=1&&<Arc c={HIT} from={0} to={angle} label={'r = '+angle+'°'} tone="out" out={angle<25?42:24}/>}
    {names&&<>
      <text x={Math.max(62,a[0])} y={a[1]-10} textAnchor="middle" className="rx-in-text">incident ray</text>
      <text x={Math.min(336,b[0])} y={b[1]-10} textAnchor="middle" className="rx-out-text">reflected ray</text>
    </>}
  </>
}

const TORCH:Point=[52,92]
const FLOOR=222
const TARGET_ANGLE=55
const hitX=(deg:number)=>TORCH[0]+(FLOOR-TORCH[1])*Math.tan(rad(deg))
const STAR:Point=[hitX(TARGET_ANGLE)+60*Math.tan(rad(TARGET_ANGLE)),FLOOR-60]

function Target({angle,p,solved}:{angle:number,p:number,solved:boolean}){
  const meet:Point=[hitX(angle),FLOOR],slope=Math.tan(rad(angle))
  const height=Math.min(FLOOR-24,(388-meet[0])/slope)
  const end:Point=[meet[0]+height*slope,FLOOR-height]
  const image:Point=[STAR[0],2*FLOOR-STAR[1]]
  return <>
    <FloorMirror y={FLOOR}/>
    <Torch at={TORCH} to={meet}/>
    <Ray a={TORCH} b={meet} p={p*2}/>
    <Ray a={meet} b={end} p={p*2-1} tone="out"/>
    <Normal x={meet[0]} y={FLOOR} top={92}/>
    <Arc c={meet} from={-angle} to={0} r={32} label={'i = '+angle+'°'} out={28}/>
    <Star at={STAR} lit={solved}/>
    {solved&&<>
      <Ray a={TORCH} b={image} tone="back" dashed arrow={false}/>
      <Star at={image} faint/>
      <text x={image[0]-18} y={image[1]+5} textAnchor="end" className="rx-soft">image of the star</text>
    </>}
  </>
}

/** An ambulance from the front. Its name is painted reversed, so a mirror turns it the right way round. */
const AmbulanceFront=({x,y,s=1,reversed=false}:{x:number,y:number,s?:number,reversed?:boolean})=><g transform={`translate(${x} ${y}) scale(${s})`} stroke="#19283e" strokeWidth="2" strokeLinejoin="round">
  <path d="M-62 56h22v16h-22ZM40 56h22v16h-22Z" fill="#26364f"/><path d="M-70 58V-6L-54-62H54L70-6V58Z" fill="#fff"/>
  <rect x="-30" y="-74" width="26" height="12" rx="4" fill="#a5351c"/><rect x="4" y="-74" width="26" height="12" rx="4" fill="#3f6ea8"/>
  <path d="M-46-54H46L57-12H-57Z" fill="#cfe0ec"/><path d="M-70 34H70" stroke="#a5351c" strokeWidth="6"/>
  <circle cx="-54" cy="46" r="7" fill="#ffd45c"/><circle cx="54" cy="46" r="7" fill="#ffd45c"/><path d="M-34 46H34" />
  <text x="0" y="0" textAnchor="middle" transform={`translate(0 17)${reversed?' scale(-1 1)':''}`} style={{fontSize:19,fontWeight:800,stroke:'none'}}>AMBULANCE</text>
</g>

/** Object, its two rays to an eye, and the virtual image found by extending them back. */
function Image({distance,rays,back,image,word=false}:{distance:number,rays:number,back:number,image:number,word?:boolean}){
  if(word)return <>
    <text x="104" y="34" textAnchor="middle">painted on the ambulance</text>
    <AmbulanceFront x={104} y={134} reversed/>
    <path d="M196 134H222M215 127L223 134L215 141" fill="none" stroke="#8b93a3" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
    <text x="312" y="34" textAnchor="middle">seen in the car’s mirror</text>
    <path d="M306 62V48H318V62" fill="#26364f"/><rect x="232" y="58" width="160" height="152" rx="26" fill="#26364f"/><rect x="239" y="65" width="146" height="138" rx="20" fill="#dce9f2"/>
    <AmbulanceFront x={312} y={136} s={.8}/>
    <text x="200" y="246" textAnchor="middle" className="rx-soft">left and right are swapped</text>
  </>
  const MIRROR=200,tip=104,base=190,x=MIRROR-distance,ix=MIRROR+distance
  const ends=[134,148].map(y=>{
    const dx=-distance,dy=y-tip,length=Math.hypot(dx,dy)
    return {y,end:[MIRROR+dx/length*120,y+dy/length*120] as Point}
  })
  // The eyeball is as tall as the gap between the two rays, so both of them enter it.
  const [first,second]=[ends[0].end,ends[1].end]
  const radius=Math.hypot(first[0]-second[0],first[1]-second[1])/2+3
  const eye:Point=[(first[0]+second[0])/2-radius*.6,(first[1]+second[1])/2+radius*.3]
  return <>
    <g className="rx-mirror">
      {Array.from({length:14},(_,i)=><line key={i} x1={MIRROR+2} y1={50+i*16} x2={MIRROR+12} y2={40+i*16} className="rx-hatch"/>)}
      <line x1={MIRROR} y1="34" x2={MIRROR} y2="262"/>
      <text x={MIRROR} y="24" textAnchor="middle">mirror</text>
    </g>
    <g className="rx-object"><line x1={x} y1={base} x2={x} y2={tip}/><path d={`M${x-9} ${tip+13}L${x} ${tip-2}L${x+9} ${tip+13}Z`}/>
      <text x={x} y={tip-14} textAnchor="middle">object</text></g>
    {ends.map(({y,end})=><g key={y}>
      <Ray a={[x,tip]} b={[MIRROR,y]} p={rays*2}/>
      <Ray a={[MIRROR,y]} b={end} p={rays*2-1} tone="out"/>
      <Ray a={[MIRROR,y]} b={[ix,tip]} p={back} tone="back" dashed arrow={false}/>
    </g>)}
    {rays>=1&&<g className="rx-eye" transform={`translate(${eye[0]} ${eye[1]})`}><circle className="rx-ball" r={radius}/>
      <circle cx={radius*.55} cy={-radius*.25} r={radius*.34}/><text x={-radius-6} y="5" textAnchor="end">eye</text></g>}
    {image>0&&<g className="rx-image" style={{opacity:image}}><line x1={ix} y1={base} x2={ix} y2={tip} strokeDasharray="7 5"/>
      <path d={`M${ix-9} ${tip+13}L${ix} ${tip-2}L${ix+9} ${tip+13}Z`}/>
      <text x={ix} y={tip-14} textAnchor="middle">virtual image</text></g>}
    {image>=1&&<g className="rx-measure">
      <path d={`M${x} 232H${ix}M${x} 226v12M${MIRROR} 226v12M${ix} 226v12`}/>
      <text x={(x+MIRROR)/2} y="252" textAnchor="middle">{distance} cm</text>
      <text x={(ix+MIRROR)/2} y="252" textAnchor="middle">{distance} cm</text>
    </g>}
  </>
}

/* ---------- Lesson ---------- */
const reducedMotion=()=>typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches

export default function Reflection({onBack}:{onBack:()=>void}){
  const [mode,setMode]=useState<'start'|'lesson'|'done'>('start')
  const [index,setIndex]=useState(0)
  const [beat,setBeat]=useState(0)
  const [time,setTime]=useState(0)
  const [paused,setPaused]=useState(false)
  const [answers,setAnswers]=useState<Record<string,Answer>>({})
  const [angle,setAngle]=useState(40)
  const [readings,setReadings]=useState<number[]>([])
  const [aim,setAim]=useState(35)
  const [distance,setDistance]=useState(80)
  const [draft,setDraft]=useState('')
  const [still]=useState(reducedMotion)
  const svg=useRef<SVGSVGElement>(null)

  const step=STEPS[index],text=step.beats[beat],length=duration(text)
  const answer=answers[step.id]??BLANK
  const solved=step.kind==='explore'?readings.length>=3:!!(answer.solved||answer.shown)
  const teaching=step.kind==='teach'
  const running=mode==='lesson'&&!paused
  const played=time>=length

  useEffect(()=>{
    if(!running||played)return
    let frame=0,last=performance.now()
    const tick=(now:number)=>{
      const gone=Math.max(0,now-last)
      last=now
      setTime(t=>t+gone)
      frame=requestAnimationFrame(tick)
    }
    frame=requestAnimationFrame(tick)
    return ()=>cancelAnimationFrame(frame)
  },[running,played,index,beat])

  // Teaching moves on by itself. Anything that asks the learner to act waits.
  useEffect(()=>{
    if(!running||!teaching||!played)return
    forward()
  },[running,teaching,played])

  // A lesson in a hidden tab must not run ahead of the learner.
  useEffect(()=>{
    const hide=()=>{if(document.hidden)setPaused(true)}
    document.addEventListener('visibilitychange',hide)
    return ()=>document.removeEventListener('visibilitychange',hide)
  },[])

  function open(next:number,atBeat=0){
    setIndex(next);setBeat(atBeat);setTime(0);setDraft('')
  }
  function forward(){
    setPaused(false)
    if(teaching&&beat<step.beats.length-1){setBeat(beat+1);setTime(0);return}
    if(index<STEPS.length-1)open(index+1)
    else setMode('done')
  }
  function back(){
    setPaused(false)
    if(beat>0){setBeat(beat-1);setTime(0)}
    else if(index>0)open(index-1)
  }
  function replay(){setBeat(0);setTime(0);setPaused(false)}
  function begin(){
    setAnswers({});setReadings([]);setAngle(40);setAim(35);setDistance(80);setPaused(false)
    open(0);setMode('lesson')
  }

  const update=(change:Partial<Answer>)=>setAnswers(all=>({...all,[step.id]:{...(all[step.id]??BLANK),...change}}))
  function choose(option:number){
    if(solved)return
    if(option===step.answer)update({picked:option,solved:true,message:step.right})
    else update({picked:option,missed:true,message:step.wrong![option]})
    if(step.id==='predict'||(step.id==='normal'&&option===step.answer))setTime(0)
  }
  function submit(event:FormEvent){
    event.preventDefault()
    if(solved)return
    const value=Number.parseFloat(draft.replace(',','.'))
    if(!Number.isFinite(value)){update({message:'एक number लिखो।'});return}
    if(value===step.answer)update({solved:true,message:step.right})
    else update({missed:true,message:step.wrong?.[String(value)]??step.fallback})
  }
  function hint(){
    update({hints:answer.hints+1,message:step.hints![answer.hints]})
  }
  function show(){
    const value=step.kind==='number'?step.answer+(step.unit==='°'?'°':' '+step.unit):step.options?.[step.answer!]
    if(step.kind==='target')setAim(TARGET_ANGLE)
    update({shown:true,picked:step.answer,message:(value?'Answer: '+value+'. ':'')+step.right!.replace(/^(हाँ|सही|लग गया)[^.:।!]*[.:।!]\s*/,'')})
    setTime(0)
  }
  function turnTorch(value:number){
    if(solved)return
    setAim(value)
    if(answer.message)update({message:undefined})
  }
  function checkAim(){
    if(aim===TARGET_ANGLE)update({solved:true,message:step.right})
    else update({missed:true,message:aim<TARGET_ANGLE?
      'Ray star तक पहुँचने से पहले ही ऊपर निकल गई। Torch को normal से थोड़ा और तिरछा करो।':
      'Ray star से आगे निकल गई। Torch को normal के थोड़ा और पास लाओ।'})
  }
  function record(){
    setReadings(all=>all.some(a=>Math.abs(a-angle)<8)?all:[...all,angle])
  }
  function drag(event:ReactPointerEvent<SVGSVGElement>){
    if(step.id!=='explore'||(event.type==='pointermove'&&!(event.buttons&1)))return
    const matrix=svg.current?.getScreenCTM()
    if(!matrix)return
    if(event.type==='pointerdown')event.currentTarget.setPointerCapture(event.pointerId)
    const point=new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse())
    setAngle(Math.round(clamp(Math.atan2(Math.abs(point.x-HIT[0]),HIT[1]-point.y)*180/Math.PI,0,80)))
  }

  // Each drawing finishes early in its caption, leaving time to look at it.
  const p=still?1:clamp(time/(length*.6))

  function scene():ReactNode{
    switch(step.id){
      case 'problem':return <>
        <FloorMirror y={FLOOR}/>
        <rect x="236" y="70" width="14" height="96" className="rx-wall"/>
        <text x="243" y="60" textAnchor="middle" className="rx-soft">wall</text>
        <Torch at={TORCH} to={[190,FLOOR]}/>
        <Star at={[330,120]}/>
        <Ray a={TORCH} b={[190,FLOOR]} p={beat?1:p} dot/>
        {(beat>0||p>=1)&&<text x="190" y={FLOOR-34} textAnchor="middle" className="rx-big">?</text>}
      </>
      case 'predict':{
        const paths=[15,40,70]
        return <>
          <FloorMirror y={FLOOR}/>
          <Ray a={from(-40)} b={HIT} p={solved?1:p*1.4} dot/>
          {paths.map((deg,i)=>{
            const end=from(deg),label=from(deg,193)
            return solved&&i===step.answer?null:<g key={deg}>
              <Ray a={HIT} b={end} tone="faint" dashed arrow={false}/>
              <text x={label[0]} y={label[1]+5} textAnchor="middle" className="rx-choice" data-picked={answer.picked===i||undefined}>{'ABC'[i]}</text>
            </g>
          })}
          {solved&&<><Ray a={HIT} b={from(40)} p={p*1.6} tone="out" dot/>
            <text x={from(40,193)[0]} y={from(40,193)[1]+5} textAnchor="middle" className="rx-choice" data-picked>B</text></>}
        </>
      }
      case 'explore':return <>
        <FloorMirror y={FLOOR}/>
        <Law angle={angle}/>
        <circle cx={from(-angle)[0]} cy={from(-angle)[1]} r="11" className="rx-handle"/>
      </>
      case 'pattern':return <><FloorMirror y={FLOOR}/><Law angle={readings[readings.length-1]??40}/></>
      case 'laws':return <>
        <FloorMirror y={FLOOR}/>
        <Law angle={48} pIn={beat?1:p*2} pNormal={beat?1:p*2-1} pOut={beat?1:0} arcs={beat>0} names={beat>=2}/>
        {beat===0&&p>=1&&<circle cx={HIT[0]} cy={HIT[1]} r="6" className="rx-point"/>}
        {beat===2&&<path d="M26 240L56 20H388L374 240Z" className="rx-plane" style={{opacity:p}}/>}
      </>
      case 'why':{
        const side=42,down=46,middle=(deg:number)=>from(deg,104)
        const a=middle(-42),b=middle(42),show=beat?1:p
        const arrow=(o:Point,dx:number,dy:number,tone:'in'|'out'|'faint',name:string)=><g>
          <Ray a={o} b={[o[0]+dx,o[1]+dy]} tone={tone} p={1} arrow={false}/>
          <path d="M-7-5L3 0L-7 5Z" className={'rx-head rx-'+tone} transform={`translate(${o[0]+dx} ${o[1]+dy}) rotate(${Math.atan2(dy,dx)*180/Math.PI})`}/>
          <text x={o[0]+dx/2+(dy?(o[0]<HIT[0]?-10:10):0)} y={o[1]+dy/2+(dy?5:o[0]<HIT[0]?-8:20)} textAnchor={dy?(o[0]<HIT[0]?'end':'start'):'middle'}>{name}</text>
        </g>
        return <>
          <FloorMirror y={FLOOR}/>
          <Law angle={42} arcs={false} pOut={beat?p*1.6:0}/>
          {show>.45&&<g className="rx-parts">{arrow(a,side,0,'faint','along')}{arrow(a,0,down,'in','down')}</g>}
          {beat>0&&p>.6&&<g className="rx-parts">{arrow(b,side,0,'faint','same')}{arrow(b,0,-down,'out','up')}</g>}
        </>
      }
      case 'normal':{
        const bounced=solved?p*1.6:0
        return <>
          <FloorMirror y={FLOOR}/>
          <Normal x={200} y={FLOOR}/>
          <Torch at={[200,66]} to={HIT}/>
          <Ray a={[188,70]} b={[188,FLOOR]} p={solved?1:p*1.4} dot/>
          <Ray a={[212,FLOOR]} b={[212,70]} p={bounced} tone="out" dot/>
          <text x="170" y="130" textAnchor="end" className="rx-in-text">i = 0°</text>
          {bounced>=1&&<text x="230" y="130" className="rx-out-text">r = 0°</text>}
        </>
      }
      case 'example':return <>
        <FloorMirror y={FLOOR}/>
        <Law angle={60} pIn={beat?1:p*1.5} pNormal={beat===0?0:beat===1?p*1.6:1} pOut={beat<2?0:p*1.6} arcs={beat>0}/>
        <Arc c={HIT} from={-90} to={-60} r={74} label="30°" tone="faint"/>
        {beat===2&&p>=.8&&<Arc c={HIT} from={-60} to={60} r={104} label="120°" tone="faint" out={16}/>}
      </>
      case 'image':return <Image distance={80} word={beat===3}
        rays={beat===0?p:1} back={beat===0?0:beat===1?p:1} image={beat===0?0:beat===1?clamp(p*3-2):1}/>
      case 'imageCheck':return <Image distance={distance} rays={1} back={1} image={1}/>
      case 'target':return <Target angle={aim} p={still?1:clamp(time/1200)} solved={solved}/>
      case 'transfer':return <>
        <FloorMirror y={FLOOR}/>
        <Law angle={65} arcs={false} pNormal={solved?1:0} pOut={p*1.6-.6} pIn={p*1.6}/>
        <Arc c={HIT} from={-90} to={-65} r={78} label="25°" tone="faint"/>
        {solved?<Arc c={HIT} from={-65} to={65} r={60} label="130°" tone="faint" out={18}/>:p>=1&&<Arc c={HIT} from={-65} to={65} r={60} label="?" tone="faint"/>}
      </>
      case 'recap':return <><FloorMirror y={FLOOR}/><Law angle={45} names/></>
    }
  }

  const feedback=answer.message&&<p className="rx-feedback" role="status" data-ok={solved||undefined}>{answer.message}</p>
  const helps=!solved&&(step.hints?.length??0)>0&&<div className="rx-help">
    {answer.hints<step.hints!.length&&<button type="button" onClick={hint}>{answer.hints?'Another hint':'Hint'}</button>}
    {(answer.hints>=step.hints!.length||(answer.missed&&answer.hints>0))&&<button type="button" onClick={show}>Show me</button>}
  </div>

  function panel():ReactNode{
    if(step.kind==='teach')return null
    if(step.kind==='explore')return <div className="rx-task">
      <label className="rx-slider"><span>Angle of incidence</span>
        <input type="range" min="0" max="80" value={angle} onChange={e=>setAngle(Number(e.target.value))} aria-label="Angle of incidence in degrees"/>
        <output>{angle}°</output></label>
      <div className="rx-row">
        <button type="button" className="rx-solid" onClick={record} disabled={readings.length>=3}>Note reading</button>
        <table aria-label="Your readings"><tbody>
          <tr><th scope="row">i</th>{[0,1,2].map(k=><td key={k}>{readings[k]===undefined?'–':readings[k]+'°'}</td>)}</tr>
          <tr><th scope="row">r</th>{[0,1,2].map(k=><td key={k}>{readings[k]===undefined?'–':readings[k]+'°'}</td>)}</tr>
        </tbody></table>
      </div>
      <p className="rx-feedback" role="status" data-ok={solved||undefined}>{solved?'तीन readings हो गईं। अब pattern ढूँढो।':
        readings.some(a=>Math.abs(a-angle)<8)?'Note हो गया। अब angle कम से कम 8° बदलो। '+(3-readings.length)+' बाकी।':(3-readings.length)+' readings बाकी'}</p>
    </div>
    return <div className="rx-task">
      {step.prompt&&<p className="rx-prompt">{step.prompt}</p>}
      {step.id==='pattern'&&readings.length>0&&<p className="rx-readings">{readings.map(a=><span key={a}>i {a}° · r {a}°</span>)}</p>}
      {step.id==='imageCheck'&&<label className="rx-slider"><span>Object distance</span>
        <input type="range" min="50" max="120" step="5" value={distance} onChange={e=>setDistance(Number(e.target.value))} aria-label="Object distance in centimetres"/>
        <output>{distance} cm</output></label>}
      {step.kind==='target'&&<>
        <label className="rx-slider"><span>Torch angle i</span>
          <input type="range" min="20" max="68" value={aim} disabled={solved} onChange={e=>turnTorch(Number(e.target.value))} aria-label="Torch angle of incidence in degrees"/>
          <output>{aim}°</output></label>
        {!solved&&<button type="button" className="rx-solid" onClick={checkAim}>Check aim</button>}
      </>}
      {step.options&&<div className="rx-options">{step.options.map((option,i)=><button type="button" key={option} disabled={solved&&i!==step.answer}
        aria-pressed={answer.picked===i} onClick={()=>choose(i)}>{option}</button>)}</div>}
      {step.kind==='number'&&<form className="rx-number" onSubmit={submit}>
        <input inputMode="decimal" maxLength={8} value={solved?String(step.answer):draft} disabled={solved} onChange={e=>setDraft(e.target.value)} aria-label="Your answer"/>
        <span>{step.unit}</span><button type="submit" className="rx-solid" disabled={solved||!draft.trim()}>Check</button>
      </form>}
      {feedback}
      {helps}
    </div>
  }

  const graded=PROMPTED.map(s=>({s,a:answers[s.id]}))

  return <div className="rx-page">
    <header className="rx-bar">
      <button type="button" className="rx-back" onClick={onBack}>‹ Back</button>
      <strong>Reflection and plane mirrors</strong>
      <span>{mode==='lesson'?(index+1)+' / '+STEPS.length:''}</span>
    </header>

    {mode==='start'&&<main className="rx-cover">
      <p className="rx-eyebrow">Class 10 Science · Light</p>
      <h1>Bounce a ray where you want it</h1>
      <p>Predict, measure and then aim a torch using the law of reflection. After that, find where a plane mirror puts your image.</p>
      <button type="button" className="rx-go" onClick={begin}>Start lesson</button>
      <small>Hinglish captions, no sound. Practice is original, NCERT-style.</small>
    </main>}

    {mode==='done'&&<main className="rx-cover">
      <p className="rx-eyebrow">Lesson complete</p>
      <h1>You can aim with a mirror</h1>
      <ul>{graded.map(({s,a})=><li key={s.id}><span>{s.title}</span>
        <b>{a?.solved&&!a.missed&&!a.hints?'On your own ✓':a?.solved||a?.shown?'With help':'Skipped'}</b></li>)}</ul>
      <div className="rx-row"><button type="button" className="rx-solid" onClick={begin}>Replay lesson</button><button type="button" onClick={onBack}>Back</button></div>
    </main>}

    {mode==='lesson'&&<>
      <main className="rx-main">
        <div className="rx-heading">
          <p><b>{step.section}</b> {step.title}</p>
          <ol aria-hidden="true">{STEPS.map((s,i)=><li key={s.id} data-done={i<index||undefined} data-now={i===index||undefined}/>)}</ol>
        </div>
        <div className="rx-board">
          <svg ref={svg} viewBox={step.id==='target'?'0 0 400 298':'0 0 400 264'} data-scene={step.id} data-drag={step.id==='explore'||undefined} role="img" aria-label={'Diagram: '+step.title}
            onPointerDown={drag} onPointerMove={drag}>{scene()}</svg>
        </div>
        <div className="rx-panel">
          <p className="rx-caption" aria-live="polite">{text}</p>
          {teaching&&<progress value={clamp(time/length)} max="1" aria-label="Reading time"/>}
          {panel()}
        </div>
      </main>
      <footer className="rx-foot">
        <button type="button" onClick={back} disabled={index===0&&beat===0} aria-label="Previous">‹</button>
        <button type="button" onClick={replay}>Replay</button>
        <button type="button" onClick={()=>setPaused(v=>!v)}>{paused?'Resume':'Pause'}</button>
        <button type="button" className="rx-solid" onClick={forward}>{teaching||solved||step.kind==='predict'&&answer.picked!==undefined?'Next ›':'Skip ›'}</button>
      </footer>
    </>}
  </div>
}
