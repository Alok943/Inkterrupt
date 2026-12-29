import {LessonPlayer,teach,choice,number,play,type Frame,type Lesson} from './LessonPlayer'
import {T,Wire,Cell,Bulb,Key,Meter,Resistor,Node,Show,Strip,Blocks,Leads,during,clamp,type Tone} from './draw'
import {BulbPic,FanPic,HeaterPic,TvPic} from './pictures'

const short=(n:number)=>String(Number(n.toFixed(2)))

const STEPS=[
  teach('problem','Start here','Fairy lights and house lights',
    'त्योहार की कुछ झालरों में एक bulb खराब हो, तो पूरी line बुझ जाती है।',
    'पर घर में एक bulb बंद करो, तो पंखा चलता रहता है। फ़र्क़ जोड़ने के तरीके में है: series या parallel।'),
  teach('series','Series','One path, one current',
    'Resistors को एक के बाद एक, सिरे से सिरा जोड़ो। इसे series कहते हैं।',
    'रास्ता सिर्फ़ एक है, इसलिए हर resistor से उतना ही current गुज़रता है। Ammeter कहीं भी लगाओ, reading वही।'),
  teach('series-rule','Series','Voltages add up',
    'Battery का voltage resistors में बँट जाता है: V = V₁ + V₂ + V₃।',
    'हर जगह V = IR लिखो, current I वही है: IR = IR₁ + IR₂ + IR₃।',
    'I काट दो: Rs = R₁ + R₂ + R₃। Series में total resistance, हर एक से बड़ा होता है।'),
  play('series-play','Series','Share the voltage','12 V की battery है। दोनों resistance बदलो, और देखो voltage कैसे बँटता है।',
    [{key:'a',label:'R₁',min:1,max:12,unit:'Ω'},{key:'b',label:'R₂',min:1,max:12,unit:'Ω'}],{a:4,b:8},
    v=>{const i=12/(v.a+v.b);return `I = ${short(i)} A · V₁ = ${short(i*v.a)} V · V₂ = ${short(i*v.b)} V`}),
  teach('series-example','Worked example','A lamp and a resistor in series',
    'एक lamp 20 Ω का, और एक conductor 4 Ω का, 6 V की battery से series में जुड़े हैं।',
    'Total resistance Rs = 20 + 4 = 24 Ω। Current I = 6 / 24 = 0.25 A।',
    'Lamp पर V₁ = 0.25 × 20 = 5 V, conductor पर V₂ = 1 V। जोड़ो: 6 V, battery के बराबर।'),
  number('s','Check','Current in a series circuit','आपकी बारी। पहले total resistance।',
    'Resistors of 2 Ω, 3 Ω and 5 Ω are in series across 5 V. Find the current.',.5,'A',
    {'2':'I = V ÷ Rs है, Rs ÷ V नहीं।','2.5':'तीनों resistors जोड़ो, सिर्फ़ एक मत लो।'},
    ['Rs = 2 + 3 + 5।','I = 5 ÷ 10।'],'Rs = 10 Ω, इसलिए I = 5/10 = 0.5 A।'),
  teach('parallel','Parallel','Many paths, one voltage',
    'अब सारे resistors को उन्हीं दो points के बीच जोड़ो। इसे parallel कहते हैं।',
    'हर branch उन्हीं दो points पर है, इसलिए हर resistor पर पूरा voltage V लगता है।',
    'Current बँट जाता है, और branch के currents जुड़कर total बनाते हैं: I = I₁ + I₂ + I₃।'),
  teach('parallel-rule','Parallel','Add the reciprocals',
    'हर branch में I = V/R। तो V/Rp = V/R₁ + V/R₂ + V/R₃।',
    'V काट दो: 1/Rp = 1/R₁ + 1/R₂ + 1/R₃।',
    'हैरानी की बात: Rp सबसे छोटे resistor से भी छोटा होता है। नया रास्ता खुलता है, तो कुल रुकावट घटती है।'),
  play('branches','Parallel','Switch branches on and off','12 V पर तीन branches हैं। उन्हें चालू-बंद करो और total current देखो।',
    [{key:'a',label:'5 Ω',choices:[[0,'Off'],[1,'On']]},{key:'b',label:'10 Ω',choices:[[0,'Off'],[1,'On']]},{key:'c',label:'30 Ω',choices:[[0,'Off'],[1,'On']]}],
    {a:1,b:0,c:0},
    v=>{const g=v.a/5+v.b/10+v.c/30;return g?`I total = ${short(12*g)} A · Rp = ${short(1/g)} Ω`:'No path: I = 0'}),
  teach('parallel-example','Worked example','Three in parallel',
    '5 Ω, 10 Ω और 30 Ω, 12 V से parallel में। हर एक पर 12 V।',
    'I₁ = 12/5 = 2.4 A, I₂ = 1.2 A, I₃ = 0.4 A। Total I = 4 A।',
    '1/Rp = 1/5 + 1/10 + 1/30 = 10/30, इसलिए Rp = 3 Ω। Check करो: 12/3 = 4 A।'),
  number('p','Check','Two in parallel','एक छोटा वाला आप करो।',
    'Find the equivalent resistance of 6 Ω and 3 Ω in parallel.',2,'Ω',
    {'9':'वो series वाला जोड़ है। Parallel में reciprocals जोड़ते हैं।','0.5':'यह 1/Rp है। उसे उलटो।','4.5':'औसत नहीं लेते। 1/6 + 1/3 करो।'},
    ['1/Rp = 1/6 + 1/3।','1/6 + 2/6 = 3/6।'],'1/Rp = 1/2, इसलिए Rp = 2 Ω।'),
  number('total','Your turn','Total current','अब total current।',
    '6 Ω and 3 Ω in parallel are connected to 6 V. Find the total current.',3,'A',
    {'1':'यह सिर्फ़ 6 Ω वाली branch का current है।','2':'यह सिर्फ़ 3 Ω वाली branch का current है।','0.67':'Parallel में Rp = 2 Ω है, 9 Ω नहीं।'},
    ['हर branch का current निकालकर जोड़ो।','6/6 + 6/3।'],'I = 1 + 2 = 3 A।'),
  teach('mixed','Mixed circuit','Solve it in two steps',
    'मान लो 2 Ω के बाद, 6 Ω और 3 Ω का parallel जोड़ा है। पहले parallel हिस्से को एक resistor बना दो: 2 Ω।',
    'अब दो resistors series में बचे: 2 + 2 = 4 Ω। बड़े circuit को हमेशा ऐसे ही छोटा करो।'),
  number('mixed-q','Your turn','The whole circuit','इसी circuit का current निकालो।',
    'That 2 Ω + (6 Ω ∥ 3 Ω) circuit is connected to 8 V. Find the current from the battery.',2,'A',
    {'0.73':'6 और 3 को series मत जोड़ो, वे parallel में हैं।','4':'बाहर वाला 2 Ω भी जोड़ो।'},
    ['Total resistance 4 Ω है।','I = 8 ÷ 4।'],'R = 4 Ω, इसलिए I = 8/4 = 2 A।'),
  choice('one-out','Check','One bulb fuses','घर के दो bulbs parallel में जुड़े हैं। एक fuse हो जाता है।',
    'What happens to the other bulb?',['It also goes off','It keeps glowing as before','It glows twice as bright'],1,
    {0:'वो series में होता। यहाँ दूसरा रास्ता अलग है।',2:'उस पर voltage वही है, इसलिए current भी वही।'},
    ['दूसरे bulb का अपना रास्ता है। उस पर voltage बदला?'],'उसकी branch पूरी है और voltage वही, इसलिए वैसे ही जलेगा।'),
  teach('homes','In real life','Why houses use parallel',
    'घर में हर appliance को पूरा mains voltage चाहिए, और अपना अलग switch।',
    'Series में एक खराब होते ही सब बंद, और bulb व heater को एक जैसा current मिलता, जो दोनों के लिए ठीक नहीं।',
    'इसलिए घर की wiring parallel होती है।'),
  teach('recap','Recap','Two rules',
    'Series: current वही, voltage बँटता है, Rs = R₁ + R₂ + R₃।',
    'Parallel: voltage वही, current बँटता है, 1/Rp = 1/R₁ + 1/R₂ + 1/R₃।',
    'आख़िरी lesson में देखेंगे कि current से गर्मी और power कैसे निकलती है।')
]

/* ---------- Drawings ---------- */
function Series({labels,volts='',drops,flow=1}:{labels:string[],volts?:string,drops?:string[],flow?:number}){
  const xs=labels.length===2?[140,260]:[100,200,300]
  return <>
    <Wire d="M160 196H44V70H356V196H240" flow={flow}/>
    <Cell x={200} y={196} cells={3} label={volts}/>
    {labels.map((label,i)=><g key={i}><Resistor x={xs[i]} y={70} label={label}/>{drops&&<T x={xs[i]} y={100} c="sx-green">{drops[i]}</T>}</g>)}
  </>
}

/** The battery's voltage as one bar, cut in the ratio of the two resistances. */
const Share=({a,b,total,p=1}:{a:number,b:number,total:string,p?:number})=><><Strip x={96} w={208} y={114} h={24} p={p*1.4} parts={[{size:a,tone:'gold'},{size:b,tone:'green'}]}/>
  <T x={88} y={131} at="end" c="sx-small">{total}</T></>

function Parallel({labels,on=labels.map(()=>true),volts='',currents}:{labels:string[],on?:boolean[],volts?:string,currents?:string[]}){
  const ys=labels.length===2?[62,128]:[42,96,150]
  return <>
    <Wire d={`M160 224H50V${ys[0]}`} flow={on.some(Boolean)?1.4:0}/><Wire d={`M350 ${ys[0]}V224H240`} flow={on.some(Boolean)?1.4:0}/>
    <Cell x={200} y={224} cells={3}/><T x={286} y={246}>{volts}</T>
    {labels.map((label,i)=><g key={i}>
      <Wire d={`M50 ${ys[i]}H350`} flow={on[i]?1-i*.25:0}/><Node x={50} y={ys[i]}/><Node x={350} y={ys[i]}/>
      <Resistor x={210} y={ys[i]} label={label}/><Key x={110} y={ys[i]} on={on[i]}/>
      {currents&&<T x={300} y={ys[i]-10} c="sx-green">{currents[i]}</T>}
    </g>)}
  </>
}

function Mixed({step,current}:{step:number,current?:string}){
  return <>
    <Wire d="M160 210H40V100H170" flow={1}/><Wire d="M330 100H360V210H240" flow={1}/>
    <Cell x={200} y={210} cells={3} label="8 V"/><Resistor x={96} y={100} label="2 Ω"/>
    {step===0?<>
      <Wire d="M170 100V64H330V100" flow={.6}/><Wire d="M170 100V136H330V100" flow={.6}/>
      <Resistor x={250} y={64} label="6 Ω"/><Resistor x={250} y={136} label="3 Ω"/><Node x={170} y={100}/><Node x={330} y={100}/>
    </>:<><Wire d="M170 100H330" flow={1}/><Resistor x={250} y={100} label="2 Ω (= 6 ∥ 3)"/></>}
    {current&&<T x={200} y={176} c="sx-mid sx-green">{current}</T>}
  </>
}

const TONES:Tone[]=['gold','green','violet']

/** A total on top and the parts that make it up underneath, always the same length. */
function Sum({p,total,parts,title,note,sizes=[130,100,70]}:{p:number,total:string,parts:string[],title:string,note:string,sizes?:number[]}){
  return <>
    <T x={200} y={44} c="sx-big">{title}</T>
    <Strip y={70} h={40} parts={[{size:1,label:total,tone:'blue'}]} p={p*3}/>
    <Strip y={134} h={40} parts={parts.map((label,i)=>({size:sizes[i],label,tone:TONES[i]}))} p={during(p,.25,.75)}/>
    <Show p={during(p,.7,.85)}><path className="sx-dash" d="M50 112V132M350 112V132"/></Show>
    {[0,1].map(i=><Show key={i} p={during(p,.35+i*.2,.5+i*.2)}><T x={50+sizes.slice(0,i+1).reduce((a,b)=>a+b)} y={196} c="sx-mid">+</T></Show>)}
    <Show p={during(p,.8,1)}><T x={200} y={228} c="sx-mid sx-green">{note}</T></Show>
  </>
}

const Mains=({x,y}:{x:number,y:number})=><><circle cx={x} cy={y} r="15" className="sx-part"/><T x={x} y={y+6} c="sx-mid">~</T></>
const Cross=({x,y}:{x:number,y:number})=><path className="sx-line" style={{stroke:'#a5351c',strokeWidth:4}} d={`M${x-12} ${y-12}l24 24M${x+12} ${y-12}l-24 24`}/>

/** Appliances in one loop: the first failure stops them all. */
function SeriesHome({p}:{p:number}){
  const dead=p>.55
  return <>
    <Wire d="M44 131V76H360V214H44V161" flow={dead?0:.8}/><Mains x={44} y={146}/><T x={68} y={151} at="start" c="sx-small">220 V</T>
    <BulbPic x={130} y={74} s={1.15} on={!dead}/><FanPic x={222} y={76} s={1.05} on={!dead} speed={.6}/><HeaterPic x={312} y={78} hot={dead?0:.35}/>
    {dead&&<Cross x={130} y={70}/>}
    <T x={210} y={150} c={dead?'sx-mid sx-red':'sx-mid'}>{dead?'one fails: all stop':'same current through all'}</T><T x={200} y={244} c="sx-small">if homes were wired in series</T>
  </>
}
/** Every appliance sits on its own branch between the two mains wires. */
function ParallelHome({off}:{off:boolean}){
  return <>
    <Wire d="M44 125V60H340" flow={1.2}/><Wire d="M340 214H44V155" flow={1.2}/><Mains x={44} y={140}/><T x={52} y={48} at="start">mains 220 V</T>
    {(['bulb','fan','TV'] as const).map((name,i)=>{const x=140+i*100,on=!(off&&i===0)
      return <g key={name}><Wire d={`M${x} 60V214`} flow={on?.8:0}/><Node x={x} y={60}/><Node x={x} y={214}/>
        <rect x={x-7} y="76" width="14" height="22" fill="var(--card)"/><path className="sx-line" d={on?`M${x} 74V100`:`M${x} 100L${x+13} 80`}/><circle cx={x} cy="75" r="2.5" className="sx-solid"/><circle cx={x} cy="100" r="2.5" className="sx-solid"/>
        {i===0?<BulbPic x={x} y={140} s={1.15} on={on}/>:i===1?<FanPic x={x} y={136} s={1.05}/>:<TvPic x={x} y={140}/>}
        <T x={x+(i===2?34:30)} y={184} at="start" c="sx-small">{name}</T></g>})}
    <T x={200} y={244} c="sx-small">{off?'bulb off, the others keep working':'each on its own branch, with its own switch'}</T>
  </>
}

function scene({id,beat,p,values,solved}:Frame){
  switch(id){
    case 'problem':return <>
      <T x={200} y={26}>one chain</T><Wire d="M175 112H30V70H370V112H225" flow={beat||p<.6?1:0}/><Cell x={200} y={112}/>
      {[70,135,200,265,330].map(x=><Bulb key={x} x={x} y={70} glow={beat||p<.6?.6:0}/>)}
      {!beat&&p>=.6&&<path className="sx-line" style={{stroke:'#a5351c',strokeWidth:4}} d="M188 58l24 24M212 58l-24 24"/>}
      {beat===1&&<><T x={200} y={152}>separate paths</T><Wire d="M62 238H40V166H330" flow={1}/><Wire d="M330 238H98" flow={1}/><Cell x={80} y={238}/>
        {[150,240,330].map((x,i)=><g key={x}><Wire d={`M${x} 166V238`} flow={i===1?0:1}/>{i===2?<FanPic x={x} y={201} s={.95}/>:<Bulb x={x} y={202} glow={i===1?0:.7}/>}
          {i===1&&<T x={x+22} y={206} at="start" c="sx-small">off</T>}</g>)}</>}
    </>
    case 'series':return <><Series labels={['R₁','R₂','R₃']}/><T x={200} y={136} c="sx-mid">{beat?'same current I everywhere':'end to end: series'}</T>
      {beat===1&&[[150,70],[250,70],[356,134]].map(([x,y],i)=><Show key={x} p={during(p,i*.28,i*.28+.2)}><Meter x={x} y={y} letter="A"/><T x={i===2?x-24:x} y={i===2?y+30:y+35} at={i===2?'end':'middle'} c="sx-green">I</T></Show>)}</>
    case 'series-rule':return beat===0?<><Series labels={['R₁','R₂','R₃']} volts="V" drops={['V₁','V₂','V₃']}/><T x={200} y={146} c="sx-big">V = V₁ + V₂ + V₃</T></>:
      beat===1?<Sum p={p} total="I × Rs" parts={['I × R₁','I × R₂','I × R₃']} title="V = V₁ + V₂ + V₃" note="the same I in every part"/>:
      <Sum p={p} total="Rs" parts={['R₁','R₂','R₃']} title="Rs = R₁ + R₂ + R₃" note="longer than any one part"/>
    case 'series-play':{const i=12/(values.a+values.b)
      return <><Series labels={[values.a+' Ω',values.b+' Ω']} volts="12 V" drops={[short(i*values.a)+' V',short(i*values.b)+' V']} flow={i}/><Share a={i*values.a} b={i*values.b} total="12 V"/></>}
    case 'series-example':return <><Series labels={['20 Ω lamp','4 Ω']} volts="6 V" flow={.6} drops={beat===2?['5 V','1 V']:undefined}/>
      {beat>=1&&<Show p={beat===1?p*2:1}><T x={200} y={beat===2?160:136} c="sx-mid">Rs = 24 Ω, I = 0.25 A</T></Show>}{beat===2&&<Share a={5} b={1} total="6 V" p={p}/>}</>
    case 's':return <Series labels={['2 Ω','3 Ω','5 Ω']} volts="5 V" drops={solved?['1 V','1.5 V','2.5 V']:undefined} flow={.6}/>
    case 'parallel':return <Parallel labels={['R₁','R₂','R₃']} volts={beat?'V':''} currents={beat===2?['I₁','I₂','I₃']:undefined}/>
    case 'parallel-rule':return beat===2?<><Parallel labels={p>.5?['10 Ω','10 Ω']:['10 Ω']}/><T x={200} y={186} c="sx-big">Rp = {p>.5?'5':'10'} Ω</T></>:
      beat===0?<Sum p={p} total="V / Rp" parts={['V / R₁','V / R₂','V / R₃']} title="I = I₁ + I₂ + I₃" note="the same V on every branch"/>:
      <Sum p={p} total="1 / Rp" parts={['1 / R₁','1 / R₂','1 / R₃']} title="1/Rp = 1/R₁ + 1/R₂ + 1/R₃" note="reciprocals add in parallel"/>
    case 'branches':return <Parallel labels={['5 Ω','10 Ω','30 Ω']} on={[!!values.a,!!values.b,!!values.c]} volts="12 V"
      currents={[values.a?'2.4 A':'0',values.b?'1.2 A':'0',values.c?'0.4 A':'0']}/>
    case 'parallel-example':return beat===2?<Blocks unit="1/30" p={p} rows={[{label:'1/5',n:6},{label:'1/10',n:3},{label:'1/30',n:1}]} result="1/Rp = 10/30, so Rp = 3 Ω"/>:
      <Parallel labels={['5 Ω','10 Ω','30 Ω']} volts="12 V" currents={beat===1?['2.4 A','1.2 A','0.4 A']:undefined}/>
    case 'p':return <><Parallel labels={['6 Ω','3 Ω']}/>{solved&&<T x={200} y={186} c="sx-big sx-green">Rp = 2 Ω</T>}</>
    case 'total':return <><Parallel labels={['6 Ω','3 Ω']} volts="6 V" currents={solved?['1 A','2 A']:undefined}/>{solved&&<T x={200} y={186} c="sx-big sx-green">I = 3 A</T>}</>
    case 'mixed':return <Mixed step={beat===0&&p<.7?0:1} current={beat===1&&p>.4?'2 Ω + 2 Ω = 4 Ω':undefined}/>
    case 'mixed-q':return <Mixed step={solved?1:0} current={solved?'R = 4 Ω, I = 2 A':undefined}/>
    case 'one-out':return <>
      <Wire d="M160 224H50V70" flow={1}/><Wire d="M350 70V224H240" flow={1}/><Cell x={200} y={224} cells={3}/>
      <Wire d="M50 70H350"/><Wire d="M50 150H350" flow={1}/><Node x={50} y={150}/><Node x={350} y={150}/>
      <Bulb x={200} y={70} label="fused"/><path className="sx-line" style={{stroke:'#a5351c',strokeWidth:4}} d="M188 58l24 24M212 58l-24 24"/>
      <Bulb x={200} y={150} glow={solved?.8:0} label={solved?'still glowing':'?'}/>
    </>
    case 'homes':return beat===1?<SeriesHome p={p}/>:<ParallelHome off={beat===2&&p>.4}/>
    case 'recap':return beat===0?<><Series labels={['R₁','R₂','R₃']} volts="V" drops={['V₁','V₂','V₃']}/><T x={200} y={132} c="sx-mid">same I, V divides</T><T x={200} y={160} c="sx-big">Rs = R₁ + R₂ + R₃</T></>:
      beat===1?<><Parallel labels={['R₁','R₂','R₃']} currents={['I₁','I₂','I₃']}/><T x={200} y={188} c="sx-mid">1/Rp = 1/R₁ + 1/R₂ + 1/R₃</T></>:
      <><HeaterPic x={200} y={104} s={2.1} hot={clamp(p*1.5)}/><Leads a={[60,190]} b={[340,190]} p={p*2}/><T x={200} y={222} c="sx-mid">next: heat and power</T></>
  }
}

const LESSON:Lesson={
  id:'combinations',eyebrow:'Class 10 Science · Electricity 3',title:'Series and parallel',heading:'One path, or many?',
  intro:'See why some lights fail together, then work out current, voltage and total resistance for any simple circuit.',
  outline:['Series','Parallel','Worked examples','Mixed circuit','Home wiring'],
  done:'You can simplify a circuit',steps:STEPS,scene
}

export default function Combinations({onBack}:{onBack:()=>void}){
  return <LessonPlayer lesson={LESSON} onBack={onBack}/>
}
