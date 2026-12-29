import type {ReactNode} from 'react'
import {LessonPlayer,teach,choice,number,play,type Frame,type Lesson} from './LessonPlayer'
import {T,Wire,Cell,Bulb,Meter,Resistor,Node,Show,Tile,Leads,TINT,during,clamp,type Point} from './draw'
import {FanPic} from './pictures'

const OHMS=4 // the wire used in the experiment

const STEPS=[
  teach('problem','Start here','Same battery, different current',
    'एक ही battery से torch bulb जोड़ो, फिर उसी जगह एक लंबा पतला wire। Ammeter की reading अलग आती है।',
    'क्यों? किस चीज़ से तय होता है कि कितना current बहेगा? इसका जवाब है Ohm का law और resistance।'),
  teach('experiment','Ohm’s law','Set up the experiment',
    'Nichrome का एक wire लो। उसके साथ series में ammeter, और उसके दोनों सिरों पर voltmeter लगाओ।',
    'पहले 1 cell लगाओ, फिर 2, 3 और 4। हर बार V और I लिख लो।'),
  play('readings','Ohm’s law','Add cells, read the meters',
    'Cells की गिनती बदलो। हर बार V ÷ I निकालकर देखो कि क्या बदलता है, और क्या नहीं।',
    [{key:'cells',label:'Cells (1.5 V each)',min:1,max:4}],{cells:1},
    v=>`V = ${v.cells*1.5} V · I = ${(v.cells*1.5/OHMS).toFixed(2)} A · V/I = ${OHMS}`),
  teach('graph','Ohm’s law','A straight line through zero',
    'इन readings को graph पर रखो: I एक तरफ़, V दूसरी तरफ़। सारे points एक सीधी line पर आते हैं।',
    'Line origin से गुज़रती है। यानी V दोगुना करो, तो I भी दोगुना।',
    'यही Ohm’s law है: temperature न बदले, तो V, I के directly proportional है। लिखते हैं V = IR।'),
  teach('resistance','Resistance','What R means',
    'V ÷ I हर बार एक ही number देता है। उस number को wire का resistance, R, कहते हैं।',
    'अंदर क्या होता है? बहते electrons atoms से टकराते रहते हैं। यही रुकावट resistance है।',
    'Unit है ohm, Ω। 1 V लगाने पर 1 A बहे, तो resistance 1 Ω।'),
  choice('name','Check','Name the ratio','एक quick check।',
    'In V = IR, what does R stand for?',['Resistance','Current','Charge'],0,
    {1:'Current I है।',2:'Charge Q होता है।'},['V को I से बाँटने पर क्या मिलता है?'],'R resistance है: R = V/I।'),
  number('r','Together','Find the resistance','अब साथ करेंगे।',
    'A bulb draws 0.5 A from a 12 V battery. Find its resistance.',24,'Ω',
    {'6':'R = V ÷ I है, V × I नहीं।','0.04':'V को I से बाँटो, उल्टा नहीं।'},
    ['R = V/I।','12 ÷ 0.5 करो।'],'R = 12 / 0.5 = 24 Ω।'),
  number('i','Together','Find the current','अब उसी law को घुमाओ।',
    'A 6 Ω resistor is connected to 3 V. What current flows?',.5,'A',
    {'2':'I = V ÷ R है। V ऊपर आता है।','18':'गुणा नहीं, भाग करना है।'},
    ['I = V/R।','3 ÷ 6 करो।'],'I = 3/6 = 0.5 A।'),
  choice('double','Check','Double the resistance','Battery वही रखो, resistance दोगुना करो।',
    'What happens to the current?',['It doubles','It becomes half','It stays the same'],1,
    {0:'Resistance रुकावट है। ज़्यादा रुकावट, कम current।',2:'I = V/R में R बदला है, इसलिए I भी बदलेगा।'},
    ['I = V/R में R को 2R लिखो।'],'I = V/R, इसलिए R दोगुना होने पर I आधा।'),
  teach('rheostat','Resistance','Control current without new cells',
    'कभी current घटाना-बढ़ाना होता है, पर battery नहीं बदलनी। तब resistance बदलते हैं।',
    'इस part को rheostat, या variable resistance, कहते हैं। Fan का speed control इसी idea से समझ सकते हो।'),
  teach('factors','What R depends on','Length, thickness, material',
    'पहला: लंबा wire, ज़्यादा टक्करें। Length दोगुनी, तो resistance दोगुना।',
    'दूसरा: मोटा wire, ज़्यादा चौड़ा रास्ता। Cross-section area दोगुना, तो resistance आधा।',
    'तीसरा: material। एक जैसे size का copper wire, tungsten wire से कम resistance देता है।',
    'एक साथ: R = ρ l / A। यहाँ ρ, rho, material की resistivity है, unit ohm metre।'),
  play('wire','What R depends on','Change the wire','Length, thickness और material बदलो। Resistance और current को देखो।',
    [{key:'length',label:'Length',min:1,max:4,unit:'× L'},{key:'area',label:'Area',min:1,max:4,unit:'× A'},
     {key:'material',label:'Material',choices:[[1.62,'Copper'],[2.63,'Aluminium'],[5.2,'Tungsten']]}],{length:1,area:1,material:1.62},
    v=>`R = ${(v.material*v.length/v.area).toFixed(2)} units (ρ × l / A) · more R, less current`),
  teach('materials','What R depends on','Conductors, alloys, insulators',
    'Metals की resistivity बहुत कम होती है, इसलिए wires copper और aluminium के बनते हैं।',
    'Rubber और glass की resistivity बहुत ज़्यादा है, इसलिए वे insulators हैं।',
    'Nichrome जैसे alloys की resistivity अपनी metals से ज़्यादा है, और वे गर्म होकर आसानी से जलते नहीं। इसलिए heater में लगते हैं।'),
  number('len','Your turn','Stretch the length','आपकी बारी। Material और area वही हैं।',
    'A wire has resistance 8 Ω. Another has twice its length. Find its resistance.',16,'Ω',
    {'4':'लंबाई बढ़ने से resistance बढ़ता है, घटता नहीं।','10':'R, length के अनुपात में है: 2 से गुणा।'},
    ['R ∝ l।'],'Length दोगुनी, तो R = 2 × 8 = 16 Ω।'),
  number('both','Your turn','Two changes at once','इस बार दो बदलाव।',
    'A 8 Ω wire is replaced by one of half the length and double the area. Find its resistance.',2,'Ω',
    {'8':'दोनों बदलाव resistance घटाते हैं, वे एक-दूसरे को cancel नहीं करते।','4':'आपने सिर्फ़ एक बदलाव लगाया। दूसरा भी आधा करता है।','32':'छोटा और मोटा wire, कम resistance देगा।'},
    ['Length आधी करने से R आधा।','Area दोगुना करने से फिर आधा।'],'8 का आधा 4, फिर आधा 2 Ω।'),
  number('from-graph','Your turn','Read a graph','Graph का एक point पढ़ो।',
    'On a V–I line, the point is I = 2 A, V = 5 V. Find R.',2.5,'Ω',
    {'10':'R = V ÷ I, गुणा नहीं।','0.4':'V को I से बाँटो।'},['R = V/I।'],'R = 5/2 = 2.5 Ω।'),
  teach('recap','Recap','Three lines',
    'V = IR, जब temperature न बदले। V–I graph origin से गुज़रती सीधी line है।',
    'R = ρl/A: लंबा wire ज़्यादा resistance, मोटा wire कम।',
    'ρ material की पहचान है। अगले lesson में कई resistors को जोड़ेंगे।')
]

/* ---------- Drawings ---------- */

/** A source, an ammeter in the path and a voltmeter across one part. */
function Bench({cells=2,source,amps,volts,label,flow,bulb=false,asks}:{cells?:number,source?:string,amps:string,volts:string,label:string,flow:number,bulb?:boolean,asks?:string}){
  return <>
    <Wire d="M160 200H56V70H344V200H240" flow={flow}/>
    <Cell x={200} y={200} cells={cells} label={source}/>
    {bulb?<Bulb x={230} y={70} glow={.6}/>:<Resistor x={230} y={70}/>}
    <T x={230} y={42} c={asks?'sx-mid sx-red':''}>{asks??label}</T>
    <Meter x={110} y={70} letter="A" reading={amps}/>
    <path className="sx-wire" d="M186 70V134H213M247 134H274V70"/><Node x={186} y={70}/><Node x={274} y={70}/>
    <Meter x={230} y={134} letter="V" reading={volts}/>
  </>
}
const Experiment=({cells}:{cells:number})=>{const volts=cells*1.5
  return <Bench cells={cells} source={cells+(cells>1?' cells':' cell')} label="nichrome wire" flow={cells*.45} amps={(volts/OHMS).toFixed(2)+' A'} volts={volts+' V'}/>}

function Graph({p,point}:{p:number,point?:[number,number]}){
  const at=(i:number,v:number):Point=>[70+i*140,220-v*28]
  return <>
    {[2,4,6].map(v=><path key={v} d={`M70 ${at(0,v)[1]}H370`} stroke="#e6dcc4" strokeWidth="1"/>)}{[.5,1,1.5,2].map(i=><path key={i} d={`M${at(i,0)[0]} 24V220`} stroke="#e6dcc4" strokeWidth="1"/>)}
    <path className="sx-line" d="M70 24V220H370"/>
    <T x={376} y={224} at="start" c="sx-small">I</T><T x={70} y={16}>V (volt)</T><T x={210} y={258}>I (ampere)</T>
    {[.5,1,1.5,2].map(i=><T key={i} x={at(i,0)[0]} y={238} c="sx-small">{i}</T>)}
    {[2,4,6].map(v=><T key={v} x={56} y={at(0,v)[1]+4} c="sx-small">{v}</T>)}
    {point?<>
      <path className="sx-dash" d={`M70 ${at(...point)[1]}H${at(...point)[0]}V220`}/>
      <path className="sx-line" style={{stroke:'#146c61'}} d={`M70 220L${at(...point).join(' ')}`}/>
      <circle cx={at(...point)[0]} cy={at(...point)[1]} r="6" className="sx-dot"/>
    </>:<>
      {p>.8&&<path className="sx-line" style={{stroke:'#146c61',strokeWidth:3}} d={`M70 220L${at(1.7*during(p,.8,1),6.8*during(p,.8,1)).join(' ')}`}/>}
      {[1,2,3,4].map((n,k)=>{const [x,y]=at(n*1.5/OHMS,n*1.5),seen=during(p,k*.2,k*.2+.18)
        return seen>0?<g key={n}>{seen<1&&<path className="sx-dash" d={`M${x} 220V${220+(y-220)*seen}M70 ${y}H${70+(x-70)*seen}`}/>}{seen>.6&&<circle cx={x} cy={y} r="6" className="sx-dot"/>}</g>:null})}
    </>}
  </>
}

/** One small complete circuit: a cell below, the part being tested above. */
function Loop({x,flow,children,reading}:{x:number,flow:number,children:ReactNode,reading?:string}){
  return <>
    <Wire d={`M${x-22} 160H${x-80}V66H${x+80}V160H${x+22}`} flow={flow}/><Cell x={x} y={160} cells={2}/>
    {children}
    {reading&&<><Meter x={x-80} y={113} letter="A"/><T x={x} y={206} c="sx-mid sx-green">{reading}</T></>}
  </>
}

/** Electrons passing fixed atoms. */
const Collisions=()=><>
  <rect x="30" y="70" width="340" height="120" rx="14" className="sx-box"/>
  {[0,1,2,3,4].map(i=>[0,1].map(j=><circle key={i+'-'+j} cx={80+i*60+j*24} cy={104+j*52} r="15" className="sx-atom sx-jiggle"/>))}
  <Wire d="M36 130L80 130L100 110L150 150L190 118L230 146L280 112L320 140L364 130" flow={.6} tone="electron" bare/>
</>

const METAL:Record<string,string>={copper:'#dd9560',aluminium:'#c9d0da',tungsten:'#8f97a5',nichrome:'#b8a58c',wire:'#dd9560'}
/** A piece of wire with its end face showing. Charges cross it at the pace its resistance allows. */
function Rod({x,y,length,area=1,metal='wire',flow=0}:{x:number,y:number,length:number,area?:number,metal?:string,flow?:number}){
  const r=9*Math.sqrt(area),e=Math.max(3,r*.36)
  return <g><path d={`M${x} ${y-r}H${x+length}A${e} ${r} 0 0 1 ${x+length} ${y+r}H${x}A${e} ${r} 0 0 1 ${x} ${y-r}Z`} fill={METAL[metal]} fillOpacity=".55" stroke="#6d5a45" strokeWidth="1.6"/>
    <ellipse cx={x} cy={y} rx={e} ry={r} fill={METAL[metal]} stroke="#6d5a45" strokeWidth="1.6"/>
    {flow>0&&<Wire d={`M${x+e+3} ${y}H${x+length}`} flow={flow} bare/>}</g>
}
/** Resistance as a bar, so that two wires can be compared at a glance. */
const Gauge=({x=70,y,share,label,w=220,tone='gold'}:{x?:number,y:number,share:number,label:string,w?:number,tone?:'gold'|'red'|'green'})=><g>
  <T x={x-10} y={y+12} at="end" c="sx-small">R</T><rect x={x} y={y} width={w} height="15" rx="7" fill="#efe9d9"/>
  <rect x={x} y={y} width={Math.max(6,w*clamp(share))} height="15" rx="7" style={{...TINT[tone],strokeWidth:1.6}}/><T x={x+w+10} y={y+13} at="start">{label}</T></g>

/** Two wires, each with its resistance bar. The second changes as the caption runs. */
function Compare({beat,p}:{beat:number,p:number}){
  const grow=1+during(p,.25,.75)
  return <>
    <T x={200} y={32} c="sx-mid">{['longer wire, more resistance','thicker wire, less resistance','same size, different material'][beat]}</T>
    <Rod x={76} y={72} length={beat===0?110:200} metal={beat===2?'copper':'wire'} flow={1}/><Gauge x={76} y={94} share={beat===1?.8:beat===2?.24:.4} label={beat===2?'copper':'R'}/>
    <g>{beat===2?<><Rod x={76} y={172} length={200} metal="tungsten" flow={.32}/><Gauge x={76} y={200} share={.24+.53*during(p,.2,.7)} label="tungsten" tone="red"/></>:
      <><Rod x={76} y={172} length={beat===0?110*grow:200} area={beat===1?grow:1} flow={beat===0?1/grow:grow}/>
        <Gauge x={76} y={200} share={beat===0?.4*grow:.8/grow} label={grow<1.99?'':beat===0?'2 R':'R / 2'} tone={beat===0?'red':'green'}/></>}</g>
    {beat<2&&<T x={76} y={240} at="start" c="sx-small">{beat===0?'length l → 2l':'area A → 2A'}</T>}
  </>
}

/** Before and after for the two wire questions. */
const Swap=({length,area,solved,answer,p}:{length:number,area:number,solved:boolean,answer:number,p:number})=><>
  <Rod x={80} y={62} length={length>1?120:200} flow={1}/><Gauge x={80} y={86} share={length>1?.45:.8} w={210} label="8 Ω"/>
  <Leads a={[180,116]} b={[180,138]}/>
  <Rod x={80} y={170} length={length>1?240:100} area={area} flow={solved?8/answer:0}/>
  {solved?<Gauge x={80} y={202} share={(length>1?.45:.8)*(1+(answer/8-1)*clamp(p*2))} w={210} label={answer+' Ω'} tone={answer>8?'red':'green'}/>:<T x={190} y={222} c="sx-big sx-red">R = ?</T>}
  <T x={392} y={36} at="end" c="sx-small">first wire</T><T x={392} y={156} at="end" c="sx-small">{length>1?'2 × length':'half length, 2 × area'}</T>
</>

/** A sliding contact picks how much of the coil the current must cross. */
function Rheostat({p,fan}:{p:number,fan:boolean}){
  const slide=during(p,.1,.9),x=334-94*slide,flow=.35+1.1*slide
  return <>
    <Wire d={`M170 214H40V110H236V96`} flow={flow}/><Wire d={`M236 96H${x}V60H362V214H230`} flow={flow}/>
    <Cell x={200} y={214} cells={2}/>
    {fan?<><rect x="82" y="90" width="50" height="40" fill="var(--card)"/><FanPic x={107} y={108} s={1.25} speed={flow}/></>:<Bulb x={107} y={110} glow={.1+.9*slide}/>}
    <rect x="236" y="84" width="100" height="24" rx="4" fill="#f0e4cc" stroke="#6d5a45" strokeWidth="1.6"/>
    {Array.from({length:13},(_,i)=><path key={i} d={`M${241+i*7.5} 84l4 24`} stroke={241+i*7.5<x?'#e0561d':'#b9ab8d'} strokeWidth="2.6"/>)}
    <path d={`M${x-7} 60h14l-7 24Z`} fill="#26364f"/>
    <T x={286} y={130} c="sx-small">coil in use: {slide<.4?'long':slide>.7?'short':'less'}</T><T x={x-14} y={52} at="end" c="sx-small">slider</T>
    <T x={200} y={176} c="sx-green">{slide<.4?'more resistance, less current':slide>.7?'less resistance, more current':'sliding…'}</T>
  </>
}

/** Four readings in a table. The last column never changes. */
const Ratio=({p}:{p:number})=><>
  {(['V','I','V / I'] as const).map((h,i)=><T key={h} x={[90,200,310][i]} y={40} c="sx-mid">{h}</T>)}<path className="sx-line" d="M44 52H356"/>
  {[1,2,3,4].map((n,i)=><Show key={n} p={i?during(p,i*.2-.05,i*.2+.12):1}>
    <T x={90} y={82+i*36}>{n*1.5} V</T><T x={200} y={82+i*36}>{(n*1.5/OHMS).toFixed(3)} A</T><Tile x={310} y={77+i*36} w={74} h={28} tone="gold">4</Tile></Show>)}
  <Show p={during(p,.8,1)}><T x={200} y={234} c="sx-big">R = V / I = 4 Ω</T></Show>
</>

/** How strongly three families of material resist. Bars are not to scale. */
const Families=({beat,p}:{beat:number,p:number})=><>{([
  ['metals','copper, aluminium','about 10⁻⁸ Ω m',26,'green',0],['alloys','nichrome','about 10⁻⁶ Ω m',56,'gold',2],['insulators','rubber, glass','10¹⁰ Ω m and more',128,'red',1]] as const).map(([name,what,rho,h,tone,when],i)=>{
  const x=72+i*128,seen=beat===when?p*2:beat>when?1:0
  return <Show key={name} p={seen}><g style={{opacity:beat===when?1:.55}}>
    <rect x={x-34} y={192-h*clamp(seen)} width="68" height={h*clamp(seen)} rx="6" style={{...TINT[tone],strokeWidth:1.8}}/>
    {i===0?<g transform={`translate(${x-28} ${128})`}><Rod x={0} y={16} length={52} metal="copper"/></g>:i===1?<path d={`M${x-28} 116l6-14 7 14 7-14 7 14 7-14 7 14 7-14 7 14`} fill="none" stroke="#e0561d" strokeWidth="3" strokeLinejoin="round"/>:null}
    <T x={x} y={211} c="sx-mid">{name}</T><T x={x} y={228} c="sx-small">{what}</T><T x={x} y={244} c="sx-small sx-gold-text">{rho}</T></g></Show>})}
  <path className="sx-line" d="M20 193H380"/><T x={16} y={24} at="start">resistivity ρ</T><T x={16} y={41} at="start" c="sx-small">bars are not to scale</T></>

function scene({id,beat,p,values,solved}:Frame){
  switch(id){
    case 'problem':return <>
      <Loop x={106} flow={1.2} reading="0.5 A"><Bulb x={106} y={66} glow={.8}/><T x={106} y={32}>torch bulb</T></Loop>
      <g style={{opacity:beat||p>.5?1:0}}><Loop x={294} flow={.3} reading="0.1 A"><rect x="256" y="56" width="76" height="20" fill="var(--card)"/>
        <path d="M256 66c4-16 12-16 12 0s8 16 8 0 8-16 8 0 8 16 8 0 8-16 8 0 8 16 8 0 8-16 8 0 12 16 16 0" fill="none" stroke="#8b7a66" strokeWidth="2.2"/><T x={294} y={32}>thin long wire</T></Loop></g>
      {beat===1&&<T x={200} y={246} c="sx-big sx-red">same battery. why?</T>}
    </>
    case 'experiment':return <Experiment cells={beat===0?1:1+Math.min(3,Math.floor(p*4))}/>
    case 'readings':return <Experiment cells={values.cells}/>
    case 'graph':return <>
      <Graph p={beat===0?p:1}/>
      {beat===1&&<><path className="sx-dash" d="M175 220V136H70M280 220V52H70"/><T x={300} y={140} c="sx-green">double I, double V</T></>}
      {beat===2&&<T x={270} y={160} c="sx-big">V = I R</T>}
    </>
    case 'resistance':return beat===0?<Ratio p={p}/>:beat===1?<><Collisions/><T x={200} y={46} c="sx-mid">electrons bump into atoms</T></>:
      <><Bench cells={1} flow={.7} label="1 Ω" amps="1 A" volts="1 V"/><Show p={during(p,.4,.8)}><T x={124} y={152} c="sx-green">1 Ω = 1 V / 1 A</T></Show></>
    case 'name':return <><Bench flow={.7} label="" asks={solved?'R: resistance':'R: ?'} amps="I" volts="V"/><T x={112} y={164} c="sx-big">V = I R</T></>
    case 'r':return <Bench cells={3} source="12 V" flow={.7} bulb label="bulb" asks={solved?'R = 24 Ω':'bulb: R = ?'} amps="0.5 A" volts="12 V"/>
    case 'i':return <Bench source="3 V" flow={solved?.7:0} label="6 Ω" amps={solved?'0.5 A':'I = ?'} volts="3 V"/>
    case 'double':return <>
      <Loop x={106} flow={1.2}><Resistor x={106} y={66} label="R"/></Loop><T x={106} y={206} c="sx-mid">current I</T>
      <Loop x={294} flow={solved?.6:0}><Resistor x={294} y={66} label="2R"/></Loop><T x={294} y={206} c="sx-mid">{solved?'current I / 2':'current ?'}</T>
      <T x={200} y={244}>same battery</T>
    </>
    case 'rheostat':return <Rheostat p={p} fan={beat===1}/>
    case 'factors':return beat<3?<Compare beat={beat} p={p}/>:<>
      <Rod x={90} y={84} length={220} area={5} metal="wire" flow={.6}/>
      <Show p={during(p,.05,.25)}><path className="sx-line" style={{stroke:TINT.red.stroke}} d="M90 126H310M90 121v10M310 121v10"/><T x={200} y={147} c="sx-red">length l</T></Show>
      <Show p={during(p,.25,.45)}><Leads a={[62,44]} b={[84,70]}/><T x={58} y={36} c="sx-green">area A</T></Show>
      <Show p={during(p,.45,.65)}><Leads a={[300,42]} b={[270,68]}/><T x={318} y={36} c="sx-violet">material ρ</T></Show>
      <Show p={during(p,.65,.95)}><T x={200} y={196} c="sx-big">R = ρ l / A</T><T x={200} y={226} c="sx-small">ρ: resistivity, in Ω m</T></Show>
    </>
    case 'wire':{const metal=values.material<2?'copper':values.material<3?'aluminium':'tungsten',r=values.material*values.length/values.area
      return <><T x={200} y={36} c="sx-mid">{metal}</T><Rod x={200-37*values.length} y={104} length={74*values.length} area={values.area*2} metal={metal} flow={Math.min(3,2.2/r)}/>
        <T x={200} y={160} c="sx-small">{values.length} × length, {values.area} × area</T><Gauge x={60} y={190} w={260} share={r/20.8} label={r.toFixed(1)} tone={r>8?'red':r>3?'gold':'green'}/>
        <T x={190} y={234} c="sx-small">resistance</T></>}
    case 'materials':return <Families beat={beat} p={p}/>
    case 'len':return <Swap length={2} area={1} solved={solved} answer={16} p={p}/>
    case 'both':return <Swap length={.5} area={2} solved={solved} answer={2} p={p}/>
    case 'from-graph':return <><Graph p={1} point={[2,5]}/>{solved&&<T x={180} y={70} c="sx-mid sx-green">R = 2.5 Ω</T>}</>
    case 'recap':return beat===0?<><Graph p={clamp(p*2)}/><T x={270} y={160} c="sx-big">V = I R</T></>:
      beat===1?<><T x={200} y={36} c="sx-big">R = ρ l / A</T><Rod x={70} y={92} length={250} flow={.4}/><T x={195} y={126} c="sx-red">longer: more R</T>
        <Show p={p*2}><Rod x={130} y={176} length={130} area={5} flow={2}/><T x={195} y={222} c="sx-green">thicker: less R</T></Show></>:
      <>{(['copper','aluminium','tungsten'] as const).map((m,i)=><Show key={m} p={i?during(p,i*.25,i*.25+.2):1}><Rod x={56} y={78+i*52} length={130} metal={m} flow={[1,.62,.31][i]}/><T x={210} y={83+i*52} at="start" c="sx-mid">{m}</T>
        <T x={384} y={83+i*52} at="end" c="sx-small">{['1.62','2.63','5.20'][i]} × 10⁻⁸</T></Show>)}<T x={200} y={34} c="sx-mid">each material has its own ρ (Ω m)</T></>
  }
}

const LESSON:Lesson={
  id:'ohms-law',eyebrow:'Class 10 Science · Electricity 2',title:'Ohm’s law and resistance',heading:'What decides how much current flows?',
  intro:'Run the experiment, see the straight-line graph, and find out what gives a wire its resistance.',
  outline:['The experiment','V = IR','Resistance','Length, area, material','Practice'],
  done:'You can predict a current',steps:STEPS,scene
}

export default function OhmsLaw({onBack}:{onBack:()=>void}){
  return <LessonPlayer lesson={LESSON} onBack={onBack}/>
}
