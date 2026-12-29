import {LessonPlayer,teach,choice,number,play,type Frame,type Lesson} from './LessonPlayer'
import type {ReactNode} from 'react'
import {T,Wire,Cell,Bulb,Meter,Resistor,Show,Tile,Leads,TINT,during,clamp} from './draw'
import {BulbPic,Clock,FridgePic,HeaterPic,IronPic,KettlePic,Month,MotorPic,ToasterPic,TvPic} from './pictures'

const APPLIANCES=[['bulb',100],['tv',150],['iron',1000]] as const
const load=(v:Record<string,number>)=>APPLIANCES.reduce((sum,[key,watts])=>sum+(v[key]?watts:0),0)

const STEPS=[
  teach('problem','Start here','Hot element, cool cord',
    'Heater चलाओ: अंदर की coil लाल हो जाती है, पर उसकी cord बस हल्की गर्म होती है।',
    'दोनों में वही current है। तो गर्मी एक जगह इतनी ज़्यादा क्यों? और बिजली का bill किस चीज़ का आता है?'),
  teach('where','Heating effect','Where the energy goes',
    'Battery charges को energy देती है। Resistor के अंदर बहते electrons atoms से टकराते हैं।',
    'हर टक्कर में energy atoms को मिलती है, वे तेज़ हिलते हैं, और resistor गर्म होता है। इसे heating effect कहते हैं।'),
  teach('joule','Heating effect','Joule’s law',
    'Charge Q को V volt से गुज़ारने का work है V Q। और Q = I t, तो energy = V I t।',
    'Resistor में यह सारी energy heat बनती है। V = IR रखो: H = I² R t।',
    'यही Joule’s law of heating है। H joule में, I ampere में, R ohm में, t second में।'),
  play('heat','Heating effect','Turn up the heat','Current, resistance और time बदलो। देखो सबसे ज़्यादा असर किसका है।',
    [{key:'i',label:'Current',min:1,max:5,unit:'A'},{key:'r',label:'Resistance',min:5,max:40,step:5,unit:'Ω'},{key:'t',label:'Time',min:10,max:60,step:10,unit:'s'}],
    {i:1,r:10,t:30},v=>`H = I²Rt = ${v.i}² × ${v.r} × ${v.t} = ${v.i*v.i*v.r*v.t} J`),
  choice('square','Check','Double the current','Resistance और time वही रखो, current दोगुना करो।',
    'How does the heat produced change?',['It doubles','It becomes 4 times','It halves'],1,
    {0:'H में I का square आता है।',2:'Current बढ़ने से heat बढ़ती है।'},['H = I²Rt में I की जगह 2I लिखो।'],'(2I)² = 4I², इसलिए heat चार गुना।'),
  number('h','Check','Find the heat','एक number निकालो।',
    'A current of 2 A flows through 10 Ω for 30 s. Find the heat produced.',1200,'J',
    {'600':'I का square लेना है: 2² = 4।','40':'यह I²R है। time से भी गुणा करो।'},
    ['H = I²Rt।','4 × 10 × 30।'],'H = 4 × 10 × 30 = 1200 J।'),
  teach('uses','Applications','Heat that we want',
    'Iron, toaster, kettle और heater में nichrome जैसे alloy की coil होती है। उसका resistance ज़्यादा है, इसलिए गर्मी वहीं बनती है, मोटी copper cord में नहीं।',
    'Bulb का filament tungsten का होता है, क्योंकि वो बहुत ऊँचे temperature पर भी पिघलता नहीं।',
    'Bulb के अंदर nitrogen और argon gas भरते हैं, ताकि filament ज़्यादा दिन चले।'),
  teach('fuse','Safety','The fuse',
    'Fuse एक पतला wire है जो ज़रूरत से ज़्यादा current आने पर गर्म होकर पिघल जाता है, और circuit तोड़ देता है।',
    'इसे appliance के साथ series में लगाते हैं, ताकि वही current fuse से गुज़रे।'),
  play('overload','Safety','Overload a 5 A fuse','220 V के socket पर appliances चालू करो। 5 A से ज़्यादा हुआ तो क्या होगा?',
    ([['bulb','bulb 100 W'],['tv','tv 150 W'],['iron','iron 1000 W'],['extra','heater 1500 W']] as const)
      .map(([key,label])=>({key,label,choices:[[0,'Off'],[1,'On']] as [number,string][]})),
    {bulb:1,tv:0,iron:0,extra:0},
    v=>{const amps=(load(v)+(v.extra?1500:0))/220;return `Current = ${amps.toFixed(2)} A · ${amps>5?'fuse melts, circuit opens':'fuse is safe'}`}),
  choice('fuse-where','Check','Placing the fuse','Fuse अपना काम कर सके, इसके लिए वो कहाँ लगेगा?',
    'How is a fuse connected to an appliance?',['In series','In parallel'],0,
    {1:'Parallel में वो टूटे भी तो appliance का current चलता रहेगा।'},['Fuse पिघले तो पूरा रास्ता टूटना चाहिए।'],'Series में, ताकि fuse पिघलते ही current रुक जाए।'),
  teach('power','Power','How fast energy is used',
    'Power बताती है energy कितनी तेज़ी से खर्च हो रही है: P = energy ÷ time।',
    'Circuit में P = V I। Ohm’s law रखकर यही P = I² R और P = V² / R भी बन जाती है।',
    'Unit है watt: 1 W = 1 V × 1 A। 1000 W को 1 kilowatt कहते हैं।'),
  number('pow','Check','Power of a motor','Formula चुनो और निकालो।',
    'A motor takes 5 A from a 220 V line. Find its power.',1100,'W',
    {'44':'P = V × I है, भाग नहीं।','225':'गुणा करना है, जोड़ना नहीं।'},['P = V I।'],'P = 220 × 5 = 1100 W।'),
  teach('unit','Energy and bills','What is one “unit”?',
    'Bill energy का आता है: energy = power × time।',
    'बड़ी unit है kilowatt hour, kWh। 1 kW का appliance 1 घंटा चले, तो 1 unit।',
    '1 kWh = 1000 W × 3600 s = 36,00,000 J, यानी 3.6 × 10⁶ J।'),
  teach('bill','Worked example','A fridge for a month',
    '400 W का fridge रोज़ 8 घंटे चलता है। 30 दिन का खर्च, ₹3 per unit पर?',
    'एक दिन: 400 × 8 = 3200 Wh = 3.2 kWh। तीस दिन: 96 kWh।',
    'खर्च = 96 × 3 = ₹288।'),
  number('kwh','Your turn','Count the units','आपकी बारी।',
    'A 100 W bulb glows for 10 hours. How many units (kWh) does it use?',1,'kWh',
    {'1000':'यह Wh है। kWh के लिए 1000 से बाँटो।','10':'100 W = 0.1 kW।'},['Power को kW में लिखो।','0.1 × 10।'],'0.1 kW × 10 h = 1 kWh।'),
  number('cost','Your turn','A heater’s bill','अब पूरा हिसाब।',
    'A 1500 W heater runs 2 h a day for 30 days at ₹6 per unit. What is the cost?',540,'₹',
    {'90':'यह units हैं। अब rate से गुणा करो।','18':'यह एक दिन का खर्च है। 30 दिन का निकालो।','540000':'Watt को kilowatt में बदलना भूल गए।'},
    ['एक दिन में 1.5 × 2 = 3 units।','30 दिन के units × 6।'],'90 units × ₹6 = ₹540।'),
  choice('rating','Your turn','Choose a fuse','1 kW की iron, 220 V पर चलती है।',
    'Which fuse rating is suitable?',['1 A','3 A','5 A'],2,
    {0:'1 A तुरंत पिघल जाएगा।',1:'Current लगभग 4.5 A है, 3 A कम पड़ेगा।'},['I = P/V निकालो।','1000 ÷ 220।'],'I ≈ 4.5 A, इसलिए 5 A का fuse।'),
  teach('recap','Recap','The chapter in three lines',
    'Heat: H = I²Rt। Power: P = VI = I²R = V²/R।',
    'Energy = power × time, और bill की 1 unit = 1 kWh = 3.6 × 10⁶ J।',
    'और याद रखो: electrons खर्च नहीं होते, हम energy के पैसे देते हैं। Electricity chapter पूरा हुआ।')
]

/* ---------- Drawings ---------- */
function Heater({heat,flow=1}:{heat:number,flow?:number}){
  return <>
    <Wire d="M160 210H60V80H170M230 80H340V210H240" flow={flow}/><Cell x={200} y={210} cells={3}/>
    <circle cx="200" cy="80" r={26+30*clamp(heat)} className="sx-hot" style={{opacity:.1+.55*clamp(heat)}}/>
    <Resistor x={200} y={80} hot={heat>.05}/>
  </>
}

/** A heater on its cord, plugged into the wall. The same current runs in both. */
const OnCord=({hot,why}:{hot:number,why:boolean})=><>
  <rect x="24" y="92" width="50" height="62" rx="8" className="sx-box"/><circle cx="41" cy="116" r="4" className="sx-solid"/><circle cx="57" cy="116" r="4" className="sx-solid"/><circle cx="49" cy="136" r="5" className="sx-solid"/>
  <rect x="70" y="112" width="24" height="24" rx="5" fill="#26364f"/>
  <path d="M94 124C130 124 124 196 160 196S196 158 224 158" fill="none" stroke="#26364f" strokeWidth="13" strokeLinecap="round"/>
  <Wire d="M94 121C133 121 127 193 160 193S196 155 224 155" flow={1} bare/><Wire d="M224 161C196 161 196 199 160 199S124 127 94 127" flow={1} bare/>
  <HeaterPic x={290} y={122} s={2.15} hot={hot}/>
  <T x={290} y={44} c="sx-red">element: very hot</T><T x={150} y={228} c="sx-small">cord: barely warm</T>
  {why&&<T x={150} y={76} c="sx-big sx-red">why?</T>}
</>

/** Current, resistance and time, each shown where it belongs in the circuit. */
const HeatBench=({i,r,t,result,heat,flow=1,turn=1}:{i:string,r:string,t:string,result?:string,heat:number,flow?:number,turn?:number})=><>
  <Heater heat={heat} flow={flow}/><T x={200} y={38} c="sx-mid">{r}</T><T x={72} y={150} at="start" c="sx-mid">{i}</T>
  <Clock x={302} y={134} r={20} turn={turn} label={t}/>{result&&<T x={200} y={160} c="sx-big">{result}</T>}</>

/** One term of a formula is swapped for its equal, giving the next formula. */
function Swap({p,left,terms,at,becomes,result}:{p:number,left:string,terms:string[],at:number,becomes:string,result:string}){
  const x=(i:number)=>200+(i-(terms.length-1)/2)*76
  return <>
    <T x={x(0)-46} y={68} at="end" c="sx-big">{left} =</T>
    {terms.map((t,i)=><g key={i}><Tile x={x(i)} y={62} w={50} tone={i===at&&p>.25?'gold':'plain'} c="sx-big">{t}</Tile>{i>0&&<T x={x(i)-38} y={68} c="sx-mid">×</T>}</g>)}
    <Leads a={[x(at),84]} b={[x(at),112]} p={during(p,.25,.4)}/>
    <Show p={during(p,.35,.55)}><Tile x={x(at)} y={134} w={84} tone="gold" c="sx-big">{becomes}</Tile></Show>
    <Leads a={[x(at),156]} b={[200,186]} p={during(p,.6,.7)}/>
    <Show p={during(p,.7,.95)}><T x={200} y={216} c="sx-big sx-red">{result}</T></Show>
  </>
}

/** A row of small labelled tiles: what each letter is, and its unit. */
const Units=({p,rows}:{p:number,rows:[string,string,string][]})=><>{rows.map(([sign,name,unit],i)=>{const x=200+(i-(rows.length-1)/2)*92
  return <Show key={sign} p={during(p,.1+i*.2,.28+i*.2)}><rect x={x-40} y="96" width="80" height="110" rx="12" style={{...TINT[(['red','blue','gold','violet'] as const)[i]],strokeWidth:1.8}}/>
    <T x={x} y={130} c="sx-big sx-flat">{sign}</T><T x={x} y={158} c="sx-small sx-flat">{name}</T><T x={x} y={186} c="sx-flat">{unit}</T></Show>})}</>

/** A glass cartridge fuse, with its thin wire whole or melted through. */
const Fuse=({x=113,y=70,blown,label='fuse'}:{x?:number,y?:number,blown:boolean,label?:string})=><g>
  <rect x={x-36} y={y-13} width="72" height="26" rx="5" fill="#eef6fa" stroke="#19283e" strokeWidth="1.8"/>
  {[x-37,x+23].map(at=><rect key={at} x={at} y={y-15} width="14" height="30" rx="3" fill="#b9c5d6" stroke="#19283e" strokeWidth="1.8"/>)}
  {blown?<><path d={`M${x-22} ${y}h10q5 0 5 6M${x+22} ${y}h-10q-5 0-5 6`} fill="none" stroke="#a5351c" strokeWidth="2.4" strokeLinecap="round"/><path d={`M${x-3} ${y-9}l3 5 3-5M${x} ${y+9}v-4`} stroke="#e0921a" strokeWidth="2"/></>:
    <path d={`M${x-22} ${y}q6-5 11 0t11 0 11 0 11 0`} fill="none" stroke="#a5642f" strokeWidth="2"/>}
  <T x={x} y={y-23}>{label}</T></g>

function FuseCircuit({p,mode}:{p:number,mode:'blow'|'series'|'ask'}){
  const heat=mode==='blow'?during(p,.25,.7):0,blown=mode==='blow'&&p>.72
  return <>
    <Wire d="M160 206H50V70H340V206H240" flow={blown?0:1+heat*3}/><Cell x={200} y={206} cells={3}/>
    <KettlePic x={272} y={76} s={1.15} hot={blown?0:.8}/><T x={272} y={124} c="sx-small">appliance</T>
    {mode==='ask'?<>
      <rect x="78" y="55" width="70" height="30" rx="6" className="sx-gold" style={{strokeDasharray:'5 4'}}/><T x={113} y={76} c="sx-mid sx-flat">?</T>
      <path className="sx-dash" d="M206 70V156H340"/><rect x="238" y="141" width="70" height="30" rx="6" className="sx-gold" style={{strokeDasharray:'5 4'}}/><T x={273} y={162} c="sx-mid sx-flat">?</T><T x={120} y={150}>fuse: which place?</T></>:<>
      {heat>0&&!blown&&<circle cx="113" cy="70" r={18+16*heat} className="sx-hot" style={{opacity:.5*heat}}/>}<Fuse blown={blown}/></>}
    {mode==='blow'&&<T x={184} y={152} c={heat>0?'sx-mid sx-red':'sx-mid'}>{blown?'wire melts, circuit opens':heat>0?'too much current…':'normal current'}</T>}
    {mode==='series'&&<Show p={p*2}><T x={184} y={152} c="sx-mid sx-green">series: the same current in both</T></Show>}
  </>
}

/** Energy as an area: power upwards, time across. */
function EnergyBox({power,time,area,p=1,w=180,h=110,tone='gold'}:{power:string,time:string,area:string,p?:number,w?:number,h?:number,tone?:'gold'|'green'|'red'}){
  const x=130,y=196
  return <>
    <rect x={x} y={y-h} width={w*during(p,.15,.7)} height={h} style={{...TINT[tone],strokeWidth:1.8}}/>
    <path className="sx-line" d={`M${x} ${y-142}V${y}H${x+w+56}`}/><T x={x-12} y={y-h/2+5} at="end">{power}</T><T x={x+w/2} y={y+20}>{time}</T>
    <T x={x-12} y={y-134} at="end" c="sx-small">power</T><T x={x+w+56} y={y+18} at="end" c="sx-small">time</T>
    <Show p={during(p,.7,.95)}><T x={x+w/2} y={h<50?y-h-14:y-h/2+7} c="sx-mid">{area}</T></Show></>
}

/** A paper bill with its lines appearing in order. */
const Bill=({x,y,lines,total,p=1}:{x:number,y:number,lines:string[],total:string,p?:number})=><g>
  <path d={`M${x-74} ${y-84}H${x+74}V${y+84}l-12.3-9-12.3 9-12.4-9-12.3 9-12.3-9-12.4 9-12.3-9-12.3 9-12.4-9-12.3 9-12.3-9-12.4 9Z`} fill="#fff" stroke="#8b93a3" strokeWidth="1.8" strokeLinejoin="round"/>
  <T x={x} y={y-58} c="sx-flat">electricity bill</T><path className="sx-thin" d={`M${x-60} ${y-46}h120`}/>
  {lines.map((l,i)=><Show key={l} p={during(p,i*.25,i*.25+.2)}><T x={x} y={y-20+i*26} c="sx-flat">{l}</T></Show>)}
  <Show p={during(p,.65,.9)}><path className="sx-thin" d={`M${x-60} ${y+36}h120`}/><T x={x} y={y+63} c="sx-big sx-red sx-flat">{total}</T></Show></g>

/** The same ten seconds for a bulb and an iron. */
const Race=({p}:{p:number})=><>
  <Clock x={352} y={52} r={22} turn={p}/>
  {([['100 W',.1,'gold'],['1000 W',1,'red']] as const).map(([name,rate,tone],i)=><g key={name}>
    {i?<IronPic x={58} y={176} hot={1}/>:<BulbPic x={58} y={86} s={1.1} on/>}<T x={58} y={i?216:128}>{name}</T>
    <rect x="106" y={i?160:72} width="250" height="30" rx="6" fill="#efe9d9"/><rect x="106" y={i?160:72} width={Math.max(3,250*rate*clamp(p))} height="30" rx="6" style={{...TINT[tone],strokeWidth:1.8}}/></g>)}
  <T x={106} y={40} at="start" c="sx-mid">energy used so far</T><T x={200} y={246} c="sx-mid">P = energy / time</T></>

/** P = VI, and the two forms that Ohm's law turns it into. */
const PowerForms=({p}:{p:number})=><>
  <Tile x={200} y={52} w={128} h={46} tone="gold" c="sx-big">P = V I</Tile>
  {([[104,'V = I R','P = I² R','red',.25],[296,'I = V / R','P = V² / R','green',.6]] as const).map(([x,why,form,tone,at])=><g key={x}>
    <Leads a={[x<200?172:228,78]} b={[x,160]} p={during(p,at,at+.12)}/><Show p={during(p,at,at+.15)}><T x={x<200?x-10:x+10} y={122} at={x<200?'end':'start'}>{why}</T></Show>
    <Show p={during(p,at+.12,at+.3)}><Tile x={x} y={186} w={140} h={46} tone={tone} c="sx-big">{form}</Tile></Show></g>)}
  <T x={200} y={244} c="sx-small">use Ohm’s law to swap V or I</T></>

/** An appliance on the mains, with a meter in the path. */
const MainsLoop=({amps,children,result,flow=1}:{amps:string,children:ReactNode,result:string,flow?:number})=><>
  <Wire d="M60 125V66H340V204H60V155" flow={flow}/><circle cx="60" cy="140" r="15" className="sx-part"/><T x={60} y={146} c="sx-mid">~</T><T x={84} y={145} at="start">220 V</T>
  <Meter x={130} y={66} letter="A"/><T x={130} y={38}>{amps}</T>{children}<T x={212} y={178} c="sx-big">{result}</T></>

function scene({id,beat,p,values,solved}:Frame){
  switch(id){
    case 'problem':return <OnCord hot={beat?1:p} why={beat===1}/>
    case 'where':return <>
      <rect x="40" y="70" width="320" height="120" rx="14" className="sx-box"/>
      {[0,1,2,3,4].map(i=>[0,1].map(j=><circle key={i+'-'+j} cx={86+i*58} cy={104+j*52} r="14" className={beat?'sx-hot sx-jiggle':'sx-atom sx-jiggle'}
        style={{animationDelay:-(i+j)*.11+'s',animationDuration:beat?'.22s':'.7s',opacity:beat?.4+.6*p:1}}/>))}
      <Wire d="M46 130H354" flow={1} tone="electron" bare/><T x={200} y={46} c="sx-mid">{beat?'atoms shake faster: heat':'electrons collide with atoms'}</T>
    </>
    case 'joule':return beat===0?<Swap p={p} left="energy" terms={['V','Q']} at={1} becomes="I × t" result="energy = V I t"/>:
      beat===1?<Swap p={p} left="H" terms={['V','I','t']} at={0} becomes="I × R" result="H = I² R t"/>:
      <><T x={200} y={56} c="sx-big sx-red">H = I² R t</T><Units p={p} rows={[['H','heat','joule'],['I','current','ampere'],['R','resistance','ohm'],['t','time','second']]}/></>
    case 'heat':{const joules=values.i*values.i*values.r*values.t
      return <HeatBench i={values.i+' A'} r={values.r+' Ω'} t={values.t+' s'} turn={values.t/60} result={joules+' J'} heat={joules/12000} flow={values.i*.4}/>}
    case 'square':{const side=46
      return <>{[0,1].map(k=><g key={k}><Resistor x={k?290:110} y={56} hot/><Wire d={k?'M210 56H260M320 56H370':'M30 56H80M140 56H190'} flow={k?1.6:.8}/><T x={k?290:110} y={92} c="sx-mid">{k?'current 2 I':'current I'}</T></g>)}
        <rect x={110-side/2} y={206-side} width={side} height={side} style={{...TINT.gold,strokeWidth:1.8}}/><T x={110} y={232}>1 part heat</T>
        {solved?<>{[0,1,2,3].map(n=><Show key={n} p={during(p,n*.2,n*.2+.2)}><rect x={290-side+n%2*side} y={206-side-Math.floor(n/2)*side} width={side} height={side} style={{...TINT.red,strokeWidth:1.8}}/></Show>)}<T x={290} y={232} c="sx-red">4 parts heat</T></>:
          <><rect x="244" y="114" width="92" height="92" rx="8" className="sx-box" style={{strokeDasharray:'6 5'}}/><T x={290} y={168} c="sx-big sx-red">?</T><T x={290} y={232}>how much heat?</T></>}</>}
    case 'h':return <HeatBench i="2 A" r="10 Ω" t="30 s" turn={.5} result={solved?'H = 1200 J':'H = ?'} heat={solved?p:.3}/>
    case 'uses':return beat===0?<>
      {([['iron',IronPic],['toaster',ToasterPic],['kettle',KettlePic]] as const).map(([name,Picture],i)=>{const x=76+i*124,seen=i?during(p,i*.22,i*.22+.2):1
        return <Show key={name} p={seen}><Picture x={x} y={108} s={1.45} hot={during(p,.1+i*.2,.5+i*.2)}/><T x={x} y={164}>{name}</T></Show>})}
      <T x={200} y={44} c="sx-mid sx-red">nichrome coil: large R, gets hot</T>
      <Show p={during(p,.6,.9)}><Rod/><T x={200} y={234} c="sx-small">thick copper cord: small R, stays cool</T></Show></>:<>
      <path d="M164 160A66 66 0 1 1 236 160V190H164Z" fill="#f4f1e6" stroke="#19283e" strokeWidth="2.4"/>
      {beat===2&&[[158,76],[176,56],[204,50],[232,64],[246,92],[238,122],[160,124],[150,100],[176,148],[222,146],[200,72]].map(([x,y],i)=><circle key={x+'-'+y} cx={x} cy={y} r="5" className="sx-wander" style={{fill:i%2?'#6d5aa8':'#3f5f8a',opacity:.75*clamp(p*2),animationDelay:-i*.6+'s'}}/>)}
      <circle cx="200" cy="106" r={18+20*(beat===1?p:1)} className="sx-glow"/><path className="sx-line" d="M184 190v-70M216 190v-70"/>
      <path d="M184 120l4-18 6 14 6-14 6 14 6-14 4 18" fill="none" stroke="#e0561d" strokeWidth="3.2" strokeLinejoin="round"/>
      <path d="M166 190h68v32h-10l-8 10h-32l-8-10h-10Z" fill="#b9c5d6" stroke="#19283e" strokeWidth="2.2"/><path className="sx-line" d="M166 201h68M166 212h68"/>
      <Leads a={[284,102]} b={[224,108]}/><T x={290} y={98} at="start">tungsten</T><T x={290} y={116} at="start">filament</T>
      {beat===1&&<Show p={during(p,.4,.8)}><T x={16} y={98} at="start">white hot,</T><T x={16} y={116} at="start">not melted</T></Show>}
      {beat===2&&<Show p={p*2}><T x={16} y={98} at="start">nitrogen</T><T x={16} y={116} at="start">and argon</T></Show>}
    </>
    case 'fuse':return <FuseCircuit p={p} mode={beat===0?'blow':'series'}/>
    case 'fuse-where':return <FuseCircuit p={p} mode={solved?'series':'ask'}/>
    case 'overload':{
      const watts=load(values)+(values.extra?1500:0),amps=watts/220,blown=amps>5
      const live=(on:number)=>!!on&&!blown
      // Live wire on top, through the fuse; every appliance returns to the source along the bottom.
      return <>
        <Wire d="M34 138V70H364" flow={blown?0:amps/2}/><Wire d="M364 210H34V166" flow={blown?0:amps/2}/>
        <circle cx="34" cy="152" r="14" className="sx-part"/><T x={34} y={158} c="sx-mid">~</T><T x={54} y={157} at="start" c="sx-small">220 V</T>
        <Fuse x={96} blown={blown}/>
        {([['bulb',values.bulb],['tv',values.tv],['iron',values.iron],['heater',values.extra]] as const).map(([name,on],i)=>{const x=164+i*66,lit=live(on)
          return <g key={name} style={{opacity:on?1:.5}}><Wire d={`M${x} 70V210`} flow={lit?1:0}/><circle cx={x} cy="70" r="3.5" className="sx-fill-navy"/><circle cx={x} cy="210" r="3.5" className="sx-fill-navy"/>
            {i===0?<BulbPic x={x} y={134} on={lit}/>:i===1?<TvPic x={x} y={134} s={.95} on={lit}/>:i===2?<IronPic x={x} y={136} s={.85} hot={lit?1:0}/>:<HeaterPic x={x} y={134} s={.9} hot={lit?1:0}/>}
            <T x={x} y={186} c="sx-small">{name}</T></g>})}
        <T x={200} y={244} c={'sx-big '+(blown?'sx-red':'sx-green')}>{amps.toFixed(2)} A of 5 A</T>
      </>
    }
    case 'power':return beat===0?<Race p={p}/>:beat===1?<PowerForms p={p}/>:<>
      <Wire d="M178 176H70V66H330V176H222" flow={.8}/><Cell x={200} y={176} label="1 V"/><Meter x={130} y={66} letter="A" reading="1 A"/><Bulb x={260} y={66} glow={.5}/><T x={260} y={102} c="sx-green">1 W</T>
      <T x={200} y={140} c="sx-mid">1 W = 1 V × 1 A</T><Show p={during(p,.45,.8)}><T x={200} y={244} c="sx-big">1000 W = 1 kW</T></Show></>
    case 'pow':return <MainsLoop amps="5 A" result={solved?'P = 1100 W':'P = ?'}><MotorPic x={262} y={66} s={1.15}/><T x={262} y={118}>motor</T></MainsLoop>
    case 'unit':return beat===0?<><EnergyBox power="power" time="time" area="energy" p={p}/><T x={220} y={36} c="sx-mid">energy = power × time</T></>:
      beat===1?<><EnergyBox power="1 kW" time="1 hour" area="1 kWh" p={p} tone="green"/><Show p={during(p,.8,1)}><T x={220} y={36} c="sx-mid sx-green">1 unit = 1 kWh</T></Show></>:
      <><EnergyBox power="1000 W" time="3600 s" area="36,00,000 J" p={p} tone="green"/><Show p={during(p,.8,1)}><T x={220} y={36} c="sx-mid sx-green">1 kWh = 3.6 × 10⁶ J</T></Show></>
    case 'bill':return beat===2?<><Bill x={280} y={128} p={p} lines={['96 units','× ₹3 per unit']} total="₹288"/><FridgePic x={104} y={124} s={1.7}/><T x={104} y={236}>one month</T></>:
      <><FridgePic x={66} y={112} s={1.35}/><T x={66} y={204}>400 W</T>
        <Clock x={172} y={104} r={32} turn={beat?1:p} label="8 h a day"/>
        <Month x={264} y={70} size={17} p={beat?during(p,.4,.85):0}/><T x={315} y={180}>30 days</T>
        {beat===0?<T x={200} y={240} c="sx-mid">₹3 per unit</T>:<><T x={172} y={204} c="sx-mid sx-green">3.2 kWh</T><Show p={during(p,.75,1)}><T x={315} y={204} c="sx-mid sx-green">96 kWh</T></Show></>}</>
    case 'kwh':return <><EnergyBox power="0.1 kW" time="10 hours" area={solved?'1 kWh':'? kWh'} w={200} h={24} tone={solved?'green':'gold'}/><BulbPic x={60} y={112} s={1.4} on/><T x={230} y={36} c="sx-mid">100 W bulb for 10 hours</T></>
    case 'cost':return <><HeaterPic x={62} y={62} s={1.25} hot={1}/><T x={62} y={118}>1500 W</T><Clock x={62} y={174} r={24} turn={2/12} label="2 h a day"/>
      <Month x={132} y={96} size={13}/><T x={168} y={196}>30 days</T><Bill x={312} y={126} lines={solved?['90 units','× ₹6 per unit']:['units: ?','₹6 per unit']} total={solved?'₹540':'₹ ?'}/></>
    case 'rating':return <MainsLoop amps={solved?'4.54 A':'I = ?'} flow={solved?1:0} result={solved?'5 A fuse is safe':'fuse: ? A'}><Fuse x={206} y={66} blown={false}/><IronPic x={294} y={66} s={1.1} hot={solved?1:0}/><T x={294} y={112}>1000 W</T></MainsLoop>
    case 'recap':return beat===0?<><Heater heat={p}/><T x={200} y={146} c="sx-mid">H = I² R t</T><T x={200} y={174} c="sx-mid">P = V I</T></>:
      beat===1?<><EnergyBox power="1 kW" time="1 hour" area="1 unit" p={p} tone="green"/><T x={220} y={36} c="sx-mid">1 kWh = 3.6 × 10⁶ J</T></>:
      <><Wire d="M178 196H70V70H245" flow={1}/><Wire d="M275 70H330V196H222" flow={1} tone="spent"/><Cell x={200} y={196} cells={2}/><Bulb x={260} y={70} glow={.8}/>
        <T x={200} y={122}>charges go round and return</T><T x={200} y={146} c="sx-green">energy is what we pay for</T></>
  }
}
/** The cord: thick copper, with room for the current. */
const Rod=()=><><path d="M110 190H290A4 10 0 0 1 290 210H110A4 10 0 0 1 110 190Z" className="sx-copper"/><Wire d="M118 200H290" flow={1} bare/></>

const LESSON:Lesson={
  id:'heat-power',eyebrow:'Class 10 Science · Electricity 4',title:'Heating effect and power',heading:'Where does the electricity go?',
  intro:'Find why coils glow, how a fuse protects you, and how to work out an electricity bill.',
  outline:['Heating effect','Joule’s law','Fuse','Power','Units and bills'],
  done:'You can work out a bill',steps:STEPS,scene
}

export default function HeatPower({onBack}:{onBack:()=>void}){
  return <LessonPlayer lesson={LESSON} onBack={onBack}/>
}
