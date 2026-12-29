import {LessonPlayer,teach,choice,number,play,type Frame,type Lesson} from './LessonPlayer'
import type {ReactNode} from 'react'
import {T,Ray,Wire,Cell,Bulb,Key,Meter,Resistor,Node,Show,Leads,during,clamp} from './draw'
import {BulbPic,CellPic,Clock,MeterPic,ResistorPic,SwitchPic} from './pictures'

const STEPS=[
  teach('torch','Start here','Why does a torch need its switch?',
    'Torch का switch दबाते ही bulb जलता है, और छोड़ते ही बुझ जाता है। अंदर आख़िर क्या चल पड़ता है?',
    'Cell, wire, bulb और switch: बस चार चीज़ें। आज समझेंगे कि इनमें क्या बहता है, उसे क्या धकेलता है, और कैसे नापते हैं।'),
  teach('charge','Charge','What moves inside a wire',
    'हर चीज़ atoms से बनी है। Atom में electrons होते हैं, और electron पर negative charge होता है।',
    'Copper जैसी metal में कुछ electrons किसी एक atom से बँधे नहीं रहते। वे wire के अंदर आज़ाद घूमते हैं।',
    'Charge को coulomb, C, में नापते हैं। एक electron का charge बहुत छोटा है: 1 C में लगभग 6 × 10¹⁸ electrons होते हैं।'),
  teach('current','Current','Charge that flows',
    'जब ये charges एक दिशा में बहने लगते हैं, उसे electric current कहते हैं। जैसे नदी में पानी का बहाव।',
    'Current मतलब हर second कितना charge एक जगह से गुज़रा: I = Q ÷ t।',
    'Unit है ampere, A। 1 A मतलब हर second 1 coulomb charge गुज़र रहा है।'),
  play('gate','Current','Count the charge at a gate',
    'Wire में एक gate सोचो। Current और time बदलो, और देखो कितना charge गुज़रा।',
    [{key:'current',label:'Current',min:.5,max:3,step:.5,unit:'A'},{key:'seconds',label:'Time',min:1,max:60,unit:'s'}],{current:1,seconds:10},
    v=>`Q = I × t = ${v.current} A × ${v.seconds} s = ${v.current*v.seconds} C`),
  teach('direction','Current','Which way is “the current”?',
    'Wire में असल में electrons चलते हैं, cell के negative सिरे से positive सिरे की तरफ़।',
    'पर electron की खोज से पहले ही तय हो चुका था कि current positive से negative की तरफ़ मानेंगे।',
    'इसलिए conventional current, electrons के बहाव से उल्टी दिशा में होता है। Diagrams में यही दिशा दिखाते हैं।'),
  number('q','Check','Find the charge','एक number। पहले minutes को seconds में बदलना।',
    'A current of 0.4 A flows for 5 minutes. How much charge passes?',120,'C',
    {'2':'Time seconds में चाहिए: 5 minutes = 300 s।','750':'Q = I × t है, t ÷ I नहीं।'},
    ['5 minutes में कितने seconds?','Q = I × t = 0.4 × 300।'],'Q = 0.4 × 300 = 120 C।'),
  teach('circuit','Circuit','A closed path',
    'Current को चलने के लिए पूरा, बंद रास्ता चाहिए। इसे electric circuit कहते हैं।',
    'Switch खोलो, यानी रास्ता कहीं भी टूटा, तो current हर जगह रुक जाता है।'),
  play('switch','Circuit','Open and close the key','Key खोलो और बंद करो। Bulb और charges पर नज़र रखो।',
    [{key:'on',label:'Key',choices:[[0,'Open'],[1,'Closed']]}],{on:0},
    v=>v.on?'Closed circuit: charges flow and the bulb glows.':'Open circuit: no current anywhere.'),
  choice('break','Check','A broken wire','एक circuit में bulb जल रहा है। Battery के पास वाली wire कट जाती है।',
    'What happens to the current?',['It stops only near the cut','It stops in the whole circuit','It keeps flowing until the cut'],1,
    {0:'रास्ता एक ही है। एक जगह टूटा, तो पूरा टूटा।',2:'Charges आगे जा ही नहीं सकते, इसलिए पीछे वाले भी रुक जाते हैं।'},
    ['Circuit की शर्त याद करो: रास्ता कैसा होना चाहिए?'],'Path अधूरा है, इसलिए circuit में कहीं current नहीं।'),
  teach('push','Potential difference','What pushes the charges',
    'बराबर level वाले pipe में पानी नहीं बहता। एक सिरे पर pressure ज़्यादा हो, तो बहता है।',
    'Wire में इस “electric pressure” के अंतर को potential difference कहते हैं। Cell अपनी chemical energy से इसे बनाए रखता है।',
    'Cell pump जैसा है: वो charges को energy देता है, और charges वो energy bulb में खर्च करते हैं।'),
  teach('volt','Potential difference','Energy per coulomb',
    'Potential difference, V, बताता है कि 1 coulomb charge को एक point से दूसरे तक ले जाने में कितना work होता है।',
    'V = W ÷ Q। Unit है volt: 1 V = 1 joule per coulomb।',
    '6 V की battery का मतलब: उससे गुज़रने वाले हर coulomb को 6 joule energy मिलती है।'),
  number('w','Check','Find the work','अब इसी formula से work निकालो।',
    'How much work moves 3 C across a potential difference of 6 V?',18,'J',
    {'2':'V = W/Q से W = V × Q बनता है, भाग नहीं।','0.5':'भाग नहीं, गुणा करना है।','9':'गुणा करो, जोड़ो नहीं।'},
    ['V = W/Q को W के लिए लिखो।','W = V × Q = 6 × 3।'],'W = V × Q = 6 × 3 = 18 J।'),
  teach('symbols','Circuit diagrams','Draw it with symbols',
    'Circuit की photo बनाना लंबा काम है, इसलिए symbols use करते हैं। Cell में लंबी line positive और मोटी छोटी line negative है। कई cells मिलकर battery।',
    'Key खुली या बंद, bulb, और resistor की टेढ़ी line।',
    'Ammeter का A वाला गोला current नापता है। Voltmeter का V वाला गोला potential difference।'),
  teach('meters','Measuring','Where the meters go',
    'Ammeter को circuit के रास्ते के अंदर, series में लगाते हैं, ताकि पूरा current उससे होकर गुज़रे।',
    'Voltmeter को जिस part का voltage चाहिए, उसके दोनों सिरों के बीच, parallel में लगाते हैं।'),
  choice('ammeter','Check','Connect an ammeter','Bulb का current नापना है।',
    'How should the ammeter be connected?',['In series with the bulb','In parallel across the bulb'],0,
    {1:'Parallel में voltmeter लगता है। Ammeter को पूरा current अपने अंदर से चाहिए।'},
    ['Current नापने के लिए वो current meter से गुज़रना चाहिए।'],'Ammeter series में: जो current bulb में, वही meter में।'),
  number('i','Your turn','Find the current','आपकी बारी।',
    '240 C of charge flows through a wire in 2 minutes. Find the current.',2,'A',
    {'120':'2 minutes को 120 seconds लिखो, फिर Q को t से बाँटो।','480':'I = Q ÷ t है, गुणा नहीं।'},
    ['t = 120 s।','I = 240 ÷ 120।'],'I = Q/t = 240/120 = 2 A।'),
  teach('recap','Recap','Four ideas',
    'Current यानी बहता charge: I = Q/t, unit ampere।',
    'Current के लिए बंद circuit चाहिए, और उसे चलाने के लिए potential difference: V = W/Q, unit volt।',
    'Electrons खत्म नहीं होते। वे घूमकर लौटते रहते हैं; खर्च होती है cell की energy। अगले lesson में resistance।')
]

/* ---------- Drawings ---------- */

/** One cell, one key, one bulb. */
function Torch({on,closed=on,labels=false,children}:{on:boolean,closed?:boolean,labels?:boolean,children?:ReactNode}){
  return <>
    {children??<Wire d="M170 200H70V60H330V200H230" flow={on?1:0}/>}
    <Cell x={200} y={200} label={labels?'cell':undefined}/>
    <Key x={130} y={60} on={closed} label={labels?'key':undefined}/>
    <Bulb x={270} y={60} glow={on?.8:0} label={labels?'bulb':undefined}/>
  </>
}

/** A torch cut open. The metal strip and the switch complete the path from the lamp back to the cells. */
function RealTorch({on}:{on:boolean}){
  return <>
    {on&&<path d="M318 92L398 36V228L318 172Z" fill="#ffd45c" style={{opacity:.45}}/>}
    <path d="M30 88H236L300 62H318V202H300L236 176H30Q20 176 20 166V98Q20 88 30 88Z" fill="#dfe6f0" stroke="#19283e" strokeWidth="2.5" strokeLinejoin="round"/>
    <path d="M250 98L306 74V190L250 166Z" fill="#fff" stroke="#8b93a3" strokeWidth="1.6"/>
    <path d="M318 62V202" stroke="#9eb3d1" strokeWidth="6"/>
    {[88,168].map(x=><g key={x}><rect x={x-38} y="112" width="72" height="42" rx="5" fill="#26364f" stroke="#19283e" strokeWidth="2"/><rect x={x+14} y="112" width="20" height="42" fill="#d79e37"/>
      <rect x={x+34} y="126" width="7" height="14" fill="#cbd4e0" stroke="#19283e" strokeWidth="1.4"/><path d={`M${x-28} 133h10M${x+19} 133h10M${x+24} 128v10`} stroke="#fff" strokeWidth="2"/></g>)}
    <path className="sx-line" d="M50 133l-5-9-5 18-5-18-4 9V98H112M150 98H262V120"/>
    <path className="sx-line" style={{stroke:'#b0702a',strokeWidth:4}} d={on?'M112 98H150':'M112 98L146 106'}/>
    <rect x={on?128:112} y="74" width="24" height="13" rx="4" fill="#a5351c" stroke="#19283e" strokeWidth="1.6"/>
    {on&&<circle cx="278" cy="132" r="24" className="sx-glow"/>}
    <rect x="209" y="122" width="48" height="22" rx="3" fill="#b9c5d6" stroke="#19283e" strokeWidth="1.8"/><circle cx="274" cy="132" r="16" fill={on?'#ffe48f':'#f4f1e6'} stroke="#19283e" strokeWidth="1.8"/>
    <path className="sx-line" d="M258 128l12 0 4-6 4 20 4-10h-3"/>
    {on&&<Wire d="M50 133H209M262 122V98H31V133" flow={1} bare/>}
    <T x={132} y={62} c="sx-small">switch {on?'on':'off'}</T><T x={128} y={210}>cells</T><T x={270} y={226}>bulb</T>
  </>
}

/** One atom, enlarged. Its electrons circle a positive centre. */
const Atom=({p}:{p:number})=><>
  <ellipse cx="200" cy="130" rx="92" ry="92" className="sx-dash"/><circle cx="200" cy="130" r="48" className="sx-dash"/>
  <circle cx="200" cy="130" r="20" className="sx-atom"/><T x={200} y={137} c="sx-big sx-flat">+</T>
  <g className="sx-spin" style={{animationDuration:'9s'}}><circle cx="200" cy="130" r="48" fill="none"/>{[[200,82],[200,178]].map(([x,y])=><circle key={y} cx={x} cy={y} r="7" className="sx-electron"/>)}</g>
  <g className="sx-spin" style={{animationDuration:'16s'}}><circle cx="200" cy="130" r="92" fill="none"/>{[[108,130],[246,50.3],[246,209.7]].map(([x,y])=><circle key={y} cx={x} cy={y} r="7" className="sx-electron"/>)}</g>
  <Show p={during(p,.3,.6)}><circle cx="318" cy="52" r="10" className="sx-electron"/><path d="M313 52h10" stroke="#fff" strokeWidth="2.4"/><T x={334} y={50} at="start">electron</T><T x={334} y={67} at="start" c="sx-small">charge −</T></Show>
</>

const FREE=[[50,128],[88,86],[126,172],[164,130],[202,112],[240,150],[278,90],[316,134],[352,168]]
/** Free electrons wandering among the fixed atoms of a metal. */
const Metal=()=><>
  <rect x="30" y="70" width="340" height="120" rx="14" className="sx-copper" style={{fillOpacity:.35}}/>
  {[0,1,2,3,4,5].map(i=>[0,1].map(j=><g key={i+'-'+j}><circle cx={70+i*52} cy={102+j*56} r="13" className="sx-atom"/><path className="sx-thin" d={`M${66+i*52} ${102+j*56}h8M${70+i*52} ${98+j*56}v8`}/></g>))}
  {FREE.map(([x,y],i)=><circle key={i} cx={x} cy={y} r="6" className={'sx-electron sx-wander'+(i%2?' sx-wander-b':'')} style={{animationDelay:-i*.7+'s'}}/>)}
</>

/** A length of wire seen from the side, with charges moving through a marked section. */
const Tube=({flow,y=110,mark}:{flow:number,y?:number,mark?:string})=><>
  <path d={`M44 ${y-34}H356A12 34 0 0 1 356 ${y+34}H44A12 34 0 0 1 44 ${y-34}Z`} className="sx-copper" style={{fillOpacity:.45}}/>
  <ellipse cx="44" cy={y} rx="12" ry="34" className="sx-copper"/>
  {[-19,0,19].map(d=><Wire key={d} d={`M${44+(d?6:12)} ${y+d}H360`} flow={flow} bare/>)}
  {mark&&<><ellipse cx="200" cy={y} rx="12" ry="34" fill="#fffdf6" stroke="#a5351c" strokeWidth="2.4" strokeDasharray="5 4" style={{fillOpacity:.55}}/><T x={200} y={y-44}>{mark}</T></>}
</>

/** A jar that fills with charge. share is how full it is. */
function Jar({x,y,share,label}:{x:number,y:number,share:number,label:string}){
  const h=74*clamp(share)
  return <><rect x={x-27} y={y+37-h} width="54" height={h} fill="#f3c65e"/>
    {Array.from({length:18},(_,i)=>[x-19+(i%4)*12.5+(Math.floor(i/4)%2)*3,y+30-Math.floor(i/4)*15] as const).filter(([,cy])=>cy>y+40-h).map(([cx,cy],i)=><circle key={i} cx={cx} cy={cy} r="3.6" fill="#a86e05"/>)}
    <path className="sx-glass" d={`M${x-32} ${y-42}h5V${y+38}h54V${y-42}h5`}/><T x={x} y={y+57}>{label}</T></>
}

/** Current, time and charge on one picture: a meter, a stopwatch and a jar. */
const Charge=({current,time,charge,flow,full}:{current:string,time:string,charge:string,flow:number,full:number})=><>
  <Tube flow={flow} y={62}/>
  <g><rect x="42" y="136" width="86" height="58" rx="10" fill="#26364f"/><rect x="50" y="146" width="70" height="38" rx="5" fill="#fffdf6"/><T x={85} y={172} c="sx-mid sx-flat">{current}</T><T x={85} y={215}>ammeter</T></g>
  <Clock x={200} y={168} r={30} turn={1} label={time}/><Jar x={314} y={160} share={full} label={charge}/>
  <T x={144} y={174} c="sx-big">×</T><T x={258} y={174} c="sx-big">=</T>
</>

/** Two tanks joined by a pipe. Water moves only while one level is higher. */
function Tanks({raise}:{raise:number}){
  const left=92-46*raise
  return <>
    <rect x="48" y={left} width="84" height={156-left} className="sx-water"/><rect x="268" y="92" width="84" height="64" className="sx-water"/>
    <rect x="130" y="138" width="140" height="18" className="sx-water"/>
    <path className="sx-glass" d="M48 26V156H352V26M132 26V138H268V26"/>
    <path className="sx-dash" d={`M36 ${left}H144M256 92H364`}/>
    {raise>.9&&<Wire d="M96 60V147H310V104" flow={1} tone="electron" bare/>}
  </>
}

/** Charges carry energy from the cell to the bulb, and come back without it. */
const EnergyLoop=()=><Torch on labels>
  <Wire d="M170 200H70V60H255" flow={1}/><Wire d="M285 60H330V200H230" flow={1} tone="spent"/></Torch>

/** Coulombs of charge, each holding its share of energy. */
const Coulombs=({n,each,y=120,p=1,ask=false}:{n:number,each:number,y?:number,p?:number,ask?:boolean})=><>{Array.from({length:n},(_,i)=>{
  const x=200+(i-(n-1)/2)*104,seen=clamp(p*n-i)
  return <Show key={i} p={seen*3}><circle cx={x} cy={y} r="21" className="sx-gold"/><T x={x} y={y+5} c="sx-flat">1 C</T>
    {ask?<T x={x} y={y-34} c="sx-mid sx-red">? J</T>:Array.from({length:each},(_,k)=>seen*each>k?<path key={k} transform={`translate(${x+(k%3-(Math.min(each,3)-1)/2)*17} ${y-36-Math.floor(k/3)*20})`}
      d="M2-8L-5 1H0L-2 8L5-1H0Z" fill="#e0561d" stroke="#8c3a1c" strokeWidth="1"/>:null)}</Show>})}</>

function scene({id,beat,p,values,solved}:Frame){
  switch(id){
    case 'torch':return beat===0?<RealTorch on={p>.45}/>:<><Torch on labels/><T x={200} y={130} c="sx-mid">four parts</T></>
    case 'charge':return beat===0?<Atom p={p}/>:beat===1?<><Metal/><T x={200} y={46} c="sx-mid">free electrons in copper</T>
        <T x={200} y={222} c="sx-small">large circles: atoms · small dots: electrons</T></>:
      <><Jar x={96} y={112} share={during(p,.1,.9)} label="1 coulomb (1 C)"/>
        <Leads a={[222,72]} b={[134,96]} p={during(p,0,.2)}/><circle cx="238" cy="66" r="9" className="sx-electron"/><path d="M233.5 66h9" stroke="#fff" strokeWidth="2.2"/>
        <T x={256} y={62} at="start">1 electron</T><T x={256} y={80} at="start" c="sx-small">1.6 × 10⁻¹⁹ C</T>
        <Show p={during(p,.6,.9)}><T x={200} y={228} c="sx-big">1 C ≈ 6 × 10¹⁸ electrons</T></Show></>
    case 'current':return <>
      <Tube flow={1} y={96} mark="cross-section"/>
      {beat===0&&<Show p={during(p,.3,.7)}><Leads a={[140,164]} b={[260,164]}/><T x={200} y={190} c="sx-mid">charges moving one way</T></Show>}
      {beat>=1&&<><Clock x={74} y={186} r={26} turn={beat===1?p:1} label={beat===1?'t':'1 s'}/><Jar x={330} y={184} share={beat===1?p:.5} label={beat===1?'Q':'1 C'}/>
        <T x={200} y={186} c="sx-big">I = Q / t</T></>}
      {beat===2&&<Show p={p*2}><T x={200} y={218} c="sx-green">1 A = 1 C per second</T></Show>}
    </>
    case 'gate':{const turns=values.seconds/60,total=values.current*values.seconds
      return <><Tube flow={values.current} y={88} mark="gate"/>
        <Clock x={74} y={186} r={28} turn={turns} label={values.seconds+' s'}/><Jar x={330} y={184} share={total/180} label={total+' C'}/>
        <T x={200} y={184} c="sx-big">{total} C passed</T><T x={200} y={212} c="sx-small">faster dots mean more current</T></>}
    case 'direction':return <>
      {/* The cell's positive plate is on the left, so electrons leave from the right. */}
      {beat===1?<Wire d="M170 200H70V60H330V200H230" flow={1}/>:<Wire d="M230 200H330V60H70V200H170" flow={1} tone="electron"/>}
      <Cell x={200} y={200} label="cell"/><Resistor x={200} y={60} label="resistor"/>
      <g style={{opacity:beat===1?.35:1}}><Ray a={[96,82]} b={[96,178]} tone="back" p={beat?1:p}/>
        <T x={108} y={134} at="start" c="sx-violet">electrons</T></g>
      {beat>=1&&<><Ray a={[304,82]} b={[304,178]} tone="out" p={beat===1?p:1}/><T x={292} y={126} at="end" c="sx-green">conventional</T><T x={292} y={144} at="end" c="sx-green">current</T></>}
      {beat===2&&<T x={200} y={104}>opposite directions</T>}
    </>
    case 'q':return <Charge current="0.4 A" time="5 min" charge={solved?'Q = 120 C':'Q = ?'} flow={.6} full={solved?.7*p:0}/>
    case 'circuit':return <><Torch on={beat===0} labels/><T x={200} y={132} c="sx-mid">{beat===0?'closed path':'broken path'}</T></>
    case 'switch':return <Torch on={!!values.on} labels/>
    case 'break':return <>
      <Torch on={!solved} closed/>
      {solved&&<><rect x="270" y="188" width="26" height="24" fill="var(--card)"/><path className="sx-wire" d="M262 200h8l5-7M304 200h-8l-5 7"/></>}
      <T x={283} y={178} c="sx-red">{solved?'cut':'cut here'}</T>{!solved&&<path d="M276 190l14 20M290 190l-14 20" className="sx-line" style={{stroke:'#a5351c',strokeWidth:3}}/>}
    </>
    case 'push':{
      if(beat===2)return <><EnergyLoop/><T x={200} y={122}>cell gives energy</T><T x={200} y={142}>bulb uses it</T></>
      const raise=beat?1:during(p,.45,.75)
      return <><Tanks raise={raise}/>
        {beat===0?<><T x={200} y={204} c="sx-mid">{raise<.5?'same level: no flow':'higher level pushes water across'}</T></>:<>
          <T x={90} y={40} c="sx-small">high pressure</T><T x={310} y={76} c="sx-small">low pressure</T>
          <Show p={during(p,.15,.45)}><Wire d="M90 214H310" flow={1}/><circle cx="90" cy="214" r="12" className="sx-gold"/><T x={90} y={220} c="sx-mid sx-flat">+</T><circle cx="310" cy="214" r="12" className="sx-part"/><T x={310} y={220} c="sx-mid sx-flat">−</T>
            <path className="sx-dash" d="M90 164V198M310 164V198"/><T x={200} y={200} c="sx-green">potential difference</T><T x={90} y={246} c="sx-small">high potential</T><T x={310} y={246} c="sx-small">low potential</T></Show></>}
      </>}
    case 'volt':{const x=90+220*clamp(p*1.1)
      return beat===0?<>
        <Wire d="M60 130H340"/>{([['A',90],['B',310]] as const).map(([n,at])=><g key={n}><Node x={at} y={130}/><T x={at} y={166} c="sx-mid">{n}</T></g>)}
        <Reachable x={x}/><circle cx={x} cy="130" r="20" className="sx-gold"/><T x={x} y={135} c="sx-flat">1 C</T>
        <T x={200} y={50} c="sx-mid">work done moving 1 C from A to B</T><T x={200} y={210} c="sx-big">V = work for each coulomb</T></>:
      beat===1?<><Coulombs n={1} each={1} y={118} p={p*2}/><Show p={during(p,.2,.5)}><T x={222} y={86} at="start">1 joule</T><T x={232} y={124} at="start">1 coulomb</T></Show>
        <T x={92} y={112} c="sx-big">V = W / Q</T><Show p={during(p,.55,.9)}><T x={200} y={200} c="sx-big sx-green">1 V = 1 J / C</T></Show></>:
      <><Coulombs n={3} each={6} y={116} p={p}/><Wire d="M40 186H360" flow={1}/><Cell x={200} y={186} cells={4} label="6 V battery"/><T x={320} y={222} c="sx-green">6 J per C</T></>}
    case 'w':return <><Coulombs n={3} each={6} y={130} p={solved?p:1} ask={!solved}/><T x={200} y={40} c="sx-mid">V = 6 V</T>
      <T x={200} y={186} c="sx-mid">Q = 3 C</T><T x={200} y={232} c={'sx-big'+(solved?' sx-green':'')}>{solved?'W = 18 J':'W = ?'}</T></>
    case 'symbols':{
      // The real thing on top, the symbol for it underneath.
      const pairs:[string,ReactNode,ReactNode][]=beat===0?[
        ['cell',<CellPic x={0} y={0}/>,<Cell x={0} y={0}/>],['battery',<><CellPic x={-40} y={0} s={.66}/><CellPic x={0} y={0} s={.66}/><CellPic x={40} y={0} s={.66}/></>,<Cell x={0} y={0} cells={3}/>]]:
        beat===1?[['key open',<SwitchPic x={0} y={0} on={false}/>,<Key x={0} y={0} on={false}/>],['key closed',<SwitchPic x={0} y={0} on/>,<Key x={0} y={0} on/>],
          ['bulb',<BulbPic x={0} y={-4} s={1.2}/>,<Bulb x={0} y={0}/>],['resistor',<ResistorPic x={0} y={0}/>,<Resistor x={0} y={0}/>]]:
        [['ammeter: current',<MeterPic x={0} y={0} turn={-25}/>,<Meter x={0} y={0} letter="A"/>],['voltmeter: voltage',<MeterPic x={0} y={0} turn={30}/>,<Meter x={0} y={0} letter="V"/>]]
      const n=pairs.length,wide=n>2?94:180
      return <>{pairs.map(([name,real,symbol],i)=>{const x=200+(i-(n-1)/2)*wide,seen=beat===1?clamp(p*4-i+(i?0:1)):clamp(p*2-i+(i?0:1)),half=n>2?46:58
        return <Show key={name} p={seen}><rect x={x-wide/2+5} y="28" width={wide-10} height="196" rx="12" className="sx-box" style={{fill:'#fffdf6'}}/>
          <g transform={`translate(${x} 72)`}>{real}</g><Leads a={[x,106]} b={[x,130]}/>
          <path className="sx-wire" d={`M${x-half+4} 166H${x+half-4}`}/><g transform={`translate(${x} 166)`}>{symbol}</g><T x={x} y={212} c={n>2?'sx-small':''}>{name}</T></Show>})}
        <T x={16} y={18} at="start" c="sx-small">real part → symbol</T></>}
    case 'meters':
    case 'ammeter':{
      const show=id==='meters'?true:solved
      return <>
        <Wire d="M170 200H70V60H330V200H230" flow={show?1:0}/><Cell x={200} y={200} cells={2} label="battery"/>
        <Bulb x={250} y={60} glow={show?.6:0}/>
        {show?<Meter x={130} y={60} letter="A"/>:<><rect x="108" y="44" width="44" height="32" className="sx-gold"/><T x={130} y={66} c="sx-mid">?</T></>}
        {id==='meters'&&beat===1&&<g style={{opacity:clamp(p*2)}}>
          <path className="sx-wire" d="M215 60V126H233M267 126H285V60"/><Node x={215} y={60}/><Node x={285} y={60}/><Meter x={250} y={126} letter="V"/></g>}
        {id==='meters'&&<T x={200} y={164} c="sx-small">{beat===0?'A in the path: series':'V across the bulb: parallel'}</T>}
      </>
    }
    case 'i':return <Charge current={solved?'I = 2 A':'I = ?'} time="2 min" charge="Q = 240 C" flow={1} full={.9}/>
    case 'recap':return beat===0?<><Tube flow={1} y={80}/><T x={200} y={164} c="sx-big">I = Q / t</T><T x={200} y={196} c="sx-mid sx-green">ampere = coulomb per second</T></>:
      beat===1?<><Torch on/><T x={200} y={122} c="sx-big">V = W / Q</T><T x={200} y={150} c="sx-green">volt = joule per coulomb</T></>:
      <><EnergyLoop/><T x={200} y={122}>charges go round</T><T x={200} y={142}>energy gets used</T></>
  }
}
/** The path already covered between A and B. */
const Reachable=({x}:{x:number})=><path d={`M90 130H${x}`} stroke="#d79e37" strokeWidth="7" strokeLinecap="round"/>

const LESSON:Lesson={
  id:'current',eyebrow:'Class 10 Science · Electricity 1',title:'Current and potential difference',heading:'What flows when you switch on?',
  intro:'Begin with charges inside a wire, build a circuit, and learn what current and voltage really measure.',
  outline:['Charge','Current','Circuits','Potential difference','Symbols and meters','Practice'],
  done:'You can read a circuit',steps:STEPS,scene
}

export default function Current({onBack}:{onBack:()=>void}){
  return <LessonPlayer lesson={LESSON} onBack={onBack}/>
}
