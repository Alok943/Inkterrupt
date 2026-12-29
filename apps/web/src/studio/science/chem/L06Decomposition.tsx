import {teach,choice,number,type Frame,type Lesson} from '../LessonPlayer'
import {T,Show,Leads,Tile,Wire,Cell,during,clamp} from '../draw'
import {Sun} from '../pictures'
import {Written,Tube,Burner,Fumes,Dish,Thermometer,Cards,Hand,Rearrange,Models,Balance,Bubbles,Powder,read,ink} from './kit'

// NCERT Class 10 Science, section 1.2.2, Activities 1.5 to 1.8, equations 1.19 to 1.23, and in-text question 2 on page 10.
const FES='2FeSO4(s) -> Fe2O3(s) + SO2(g) + SO3(g)',LIME='CaCO3(s) -> CaO(s) + CO2(g)',LEAD='2Pb(NO3)2(s) -> 2PbO(s) + 4NO2(g) + O2(g)',AG='2AgCl(s) -> 2Ag(s) + Cl2(g)',BR='2AgBr(s) -> 2Ag(s) + Br2(g)'
const steps=[
  teach('ferrous','Activity 1.5','Heating green crystals',
    'सूखी boiling tube में ferrous sulphate के हरे crystals लो। इनके अंदर पानी भी बँधा होता है: FeSO₄·7H₂O.',
    'गर्म करने पर पहले पानी निकलता है और रंग बदलता है। फिर crystals टूटते हैं, और जले हुए sulphur जैसी तेज़ गंध आती है। Gas को हाथ से हवा करके ही सूँघना, सीधे नहीं।',
    'अंत में लाल-भूरा ferric oxide, Fe₂O₃, बचता है। साथ में दो gases निकलती हैं: SO₂ और SO₃.'),
  teach('define','Decomposition','One becomes many',
    'यहाँ एक ही reactant टूटकर कई simpler products बनाता है। इसे decomposition reaction कहते हैं।',
    'यह combination का उल्टा है। Combination में कई चीज़ों से एक बनती है, decomposition में एक से कई।'),
  teach('limestone','Thermal decomposition','From limestone to cement',
    'Limestone, यानी calcium carbonate, को गर्म करो: CaCO₃ → CaO + CO₂. Quick lime बचता है और carbon dioxide निकल जाती है।',
    'Quick lime cement बनाने में काम आता है। जो decomposition गर्म करने से हो, उसे thermal decomposition कहते हैं।'),
  teach('nitrate','Activity 1.6','Brown fumes',
    'Boiling tube में lead nitrate का सफ़ेद powder लो। Tube को tongs से पकड़कर गर्म करो।',
    'भूरा धुआँ निकलता है। यह nitrogen dioxide, NO₂, है। Tube में पीला lead oxide बचता है, और oxygen भी निकलती है। यह gas ज़हरीली है।'),
  choice('brown','Check','Name the brown gas','Lead nitrate गर्म करने पर तीन products बने थे।',
    'Which product makes the brown fumes?',['Oxygen, O₂','Lead oxide, PbO','Nitrogen dioxide, NO₂'],2,
    {0:'Oxygen का कोई रंग नहीं होता।',1:'यह तो solid है, tube में ही रहता है।'},
    ['Products में gases कौन-सी हैं, और उनमें रंग वाली कौन?'],'NO₂ भूरे रंग की gas है।'),
  teach('water','Activity 1.7','Breaking water with electricity',
    'Mug में पानी लो, और कुछ बूँदें dilute sulphuric acid डालो, ताकि current आसानी से बहे। दो carbon electrodes को 6 V की battery से जोड़ो।',
    'दोनों electrodes पर bubbles बनते हैं। पानी टूट रहा है: 2H₂O → 2H₂ + O₂. इसे electrolysis कहते हैं।',
    'एक tube में gas दूसरी से दोगुनी है। जलती candle पास लाने पर hydrogen “pop” की आवाज़ से जलती है, और oxygen में candle और तेज़ जलती है। यह जाँच सिर्फ़ teacher करें।'),
  choice('double','Check','Why is one tube fuller?','NCERT का सवाल: एक tube में gas दोगुनी क्यों है, और वो कौन-सी है?',
    'Which gas is double, and why?',['Oxygen, because it is heavier','Hydrogen, because water has 2 H for each O','Both are always equal'],1,
    {0:'भारी होने से मात्रा नहीं बढ़ती। पानी का formula देखो।',2:'दोनों tubes को फिर देखो, एक ज़्यादा भरी है।'},
    ['2H₂O → 2H₂ + O₂ में दोनों gases के आगे के numbers देखो।'],'पानी में hydrogen के atoms दोगुने हैं, इसलिए H₂ भी O₂ से दोगुनी बनती है।'),
  teach('silver','Activity 1.8','Broken by sunlight',
    'China dish में सफ़ेद silver chloride लो, और उसे थोड़ी देर धूप में रखो।',
    'वो grey हो जाता है। रोशनी ने उसे silver metal और chlorine gas में तोड़ दिया: 2AgCl → 2Ag + Cl₂.',
    'Silver bromide भी ऐसे ही टूटता है: 2AgBr → 2Ag + Br₂. पुरानी black and white photography इसी से होती थी।'),
  teach('endo','Endothermic','Reactions that take in energy',
    'तोड़ने के लिए energy देनी पड़ी: कभी heat, कभी electricity, कभी light।',
    'जिन reactions में energy अंदर ली जाती है, उन्हें endothermic reactions कहते हैं।',
    'एक और उदाहरण: barium hydroxide में ammonium chloride मिलाकर काँच की rod से चलाओ। Test tube नीचे से ठंडी लगती है।'),
  choice('cold','Check','The tube felt cold','Barium hydroxide और ammonium chloride वाली test tube हथेली पर ठंडी लगी।',
    'What does that tell you?',['It is exothermic','No reaction took place','It is endothermic'],2,
    {0:'Exothermic में tube गर्म लगती।',1:'Temperature बदलना reaction की एक निशानी है।'},
    ['हथेली से heat किस तरफ़ गई?'],'Reaction ने हथेली से heat ली, इसलिए ठंडी लगी। यह endothermic है।'),
  choice('match','Your turn','Match the energy','NCERT Exercise 12 जैसा सवाल।',
    'Which decomposition uses light?',['2AgCl → 2Ag + Cl₂','CaCO₃ → CaO + CO₂','2H₂O → 2H₂ + O₂'],0,
    {1:'Limestone को किससे तोड़ा था?',2:'पानी को battery से तोड़ा था।'},
    ['कौन-सी activity धूप में हुई थी?'],'Silver chloride धूप में टूटता है। Limestone heat से, और पानी electricity से।'),
  number('pb','Your turn','Balance the brown fumes','2Pb(NO₃)₂ → 2PbO + NO₂ + O₂ में NO₂ का number ढूँढो। Nitrogen गिनो।',
    'What number goes in front of NO₂?',4,'',
    {'2':'यह एक ही Pb(NO₃)₂ का हिसाब है। बाईं ओर दो हैं।','6':'6 तो oxygen की गिनती जैसा है। सिर्फ़ nitrogen गिनो।','1':'बाईं ओर nitrogen के कई atoms हैं।'},
    ['एक Pb(NO₃)₂ में nitrogen 2 हैं।','बाईं ओर ऐसे 2 units हैं।'],'2 × 2 = 4 nitrogen atoms, इसलिए 4NO₂.'),
  teach('recap','Recap','What to remember',
    'Decomposition: एक reactant से कई products। Combination का उल्टा।',
    'Energy तीन तरह से: heat, electricity या light। Energy अंदर जाए, तो reaction endothermic है।')
]

/** A boiling tube held at a slant over a flame. */
const Heated=({fill,fumes,tone='#d9dde4',p=1,on=true,grain=true}:{fill:string,fumes?:boolean,tone?:string,p?:number,on?:boolean,grain?:boolean})=><>
  {fumes&&<Fumes x={272} y={64} tone={tone} p={p} w={24}/>}
  <g transform="translate(150 168) rotate(52)"><path d="M-17-140H-13V-16A13 13 0 0 0 13-16V-140H17" fill="#eef4fa" stroke="#5d7799" strokeWidth="2.4" strokeLinejoin="round"/>{fumes&&<path d="M-11-134V-40H11V-134Z" fill={tone} style={{opacity:.55*clamp(p)}}/>}
    <path d="M-12-40V-16A12 12 0 0 0 12-16V-32Z" fill={fill} {...ink}/>{grain&&[[-5,-28],[4,-20],[-3,-13],[6,-28]].map(([x,y],i)=><path key={i} d={`M${x-3} ${y}l3-4 4 3-3 4Z`} fill="#fff" fillOpacity=".35"/>)}</g>
  <Burner x={160} y={212} on={on}/><path d="M214 92L300 128" stroke="#565e6c" strokeWidth="6" strokeLinecap="round"/></>

/** The battery's positive side is on the left, so oxygen collects there and hydrogen on the right. */
function Electrolysis({p,run}:{p:number,run:boolean}){
  const gas=run?p:0
  return <><Wire d="M194 236H150V190" flow={run?1:0}/><Wire d="M250 190V236H206" flow={run?1:0}/><Cell x={200} y={236}/>
    <path d="M96 76H304L292 178H108Z" fill="#fff"/><path d="M99 100H301L292 178H108Z" fill="#cfe3f2"/>
    {[[150,.31],[250,.62]].map(([x,k],i)=><g key={x}><path d={`M${x-15} 170V56A15 15 0 0 1 ${x+15} 56V170`} fill="#cfe3f2" stroke="#5d7799" strokeWidth="2.2"/>
      <path d={`M${x-14} ${50+gas*k*120}V56A14 14 0 0 1 ${x+14} 56V${50+gas*k*120}Z`} fill="#fffdf6" style={{opacity:gas>.08?1:0}}/>{run&&<Bubbles x={x} y={146} w={18} h={86-gas*k*60} n={i?8:4}/>}<rect x={x-4} y="142" width="8" height="48" rx="2" fill="#4a5262" {...ink}/></g>)}
    <path d="M96 76L108 178H292L304 76" fill="none" stroke="#5d7799" strokeWidth="2.6" strokeLinejoin="round"/></>
}
const ENERGY=[['heat','CaCO₃','red'],['electricity','H₂O','blue'],['light','AgCl','gold']] as const
const Energy=({p}:{p:number})=><Cards p={p} y={112} h={140} items={ENERGY.map(([name,f,tone],i)=>({name,note:'breaks '+f,tone,art:i===0?<g transform="translate(0 0) scale(.8)"><Burner x={0} y={0}/></g>:i===1?<path d="M4-34L-14 2H-1L-6 30L16-8H2Z" fill="#f3c65e" {...ink}/>:<Sun x={0} y={-6}/>}))}/>

function scene({id,beat,p,solved}:Frame){
  switch(id){
    case 'ferrous':return beat===2?<><Heated fill="#a5472f" fumes/><T x={62} y={160} c="sx-red">Fe₂O₃</T><T x={62} y={178} c="sx-small">red-brown</T><T x={334} y={62}>SO₂ and SO₃</T><Written eq={read(FES)} y={257} states/></>:
      <><Heated fill={beat===0?'#7fb77e':p<.5?'#e5e6dc':'#b5735a'} fumes={beat===1} p={p*1.5} on={beat===1}/>{beat===0?<><T x={74} y={140} c="sx-green">green</T><T x={74} y={158} c="sx-green">crystals</T></>:<T x={68} y={150}>{p<.5?'water leaves':'colour changes'}</T>}{beat===1&&<Show p={during(p,.5,.8)}><T x={336} y={52}>sharp smell</T></Show>}</>
    case 'define':return <><Show p={beat?1:1}><Tile x={100} y={76} w={120} h={46} tone="gold">1 reactant</Tile><Leads a={[168,76]} b={[212,76]} p={beat?1:p*2}/>{[0,1,2].map(i=><Show key={i} p={beat?1:during(p,.3+i*.15,.5+i*.15)}><Tile x={262+i*46} y={76} w={40} h={36} tone="green">{i+1}</Tile></Show>)}<T x={200} y={126} c="sx-mid">decomposition</T></Show>
      {beat===1&&<Show p={p*2}>{[0,1,2].map(i=><Tile key={i} x={46+i*46} y={182} w={40} h={36} tone="gold">{i+1}</Tile>)}<Leads a={[172,182]} b={[216,182]}/><Tile x={290} y={182} w={120} h={46} tone="green">1 product</Tile><T x={200} y={232} c="sx-mid">combination: the opposite</T></Show>}</>
    case 'limestone':return beat===0?<><Models eq={read('CaCO3 -> CaO + CO2')} p={p} over="heat"/><Written eq={read(LIME)} y={206} states/></>:<Cards p={p} items={[{name:'limestone',note:'CaCO₃',tone:'plain',art:<path d="M-30 14L-22-14L2-24L26-12L30 12Z" fill="#d8d3c5" {...ink}/>},{name:'quick lime',note:'CaO, after heating',tone:'red',art:<Powder x={0} y={12} w={30}/>},{name:'cement',note:'for building',tone:'blue',art:<path d="M-22-26H22V16H-22ZM-22-14H22" fill="#cbd4e0" {...ink}/>}]}/>
    case 'nitrate':return <><Heated fill={beat&&p>.4?'#ecd674':'#fbfbf8'} fumes={beat===1} tone="#a5562b" p={p*1.5} on={beat===1||p>.6}/>{beat===0?<><T x={66} y={140}>white</T><T x={66} y={158}>lead nitrate</T><T x={322} y={148}>tongs</T></>:<><T x={336} y={52} c="sx-mid sx-red">NO₂</T><T x={62} y={158}>yellow PbO</T><Written eq={read(LEAD)} y={257} states/></>}</>
    case 'brown':return <><Heated fill="#ecd674" fumes tone="#a5562b"/><T x={338} y={56} c="sx-mid sx-red">{solved?'NO₂':'?'}</T></>
    case 'water':return <><Electrolysis p={beat===0?0:beat===1?p:1} run={beat>0}/>{beat===0&&<><T x={352} y={142} c="sx-small">electrodes</T><Leads a={[322,146]} b={[262,156]}/><T x={150} y={32} c="sx-small">tubes full of water</T><T x={262} y={250} at="start">6 V battery</T></>}{beat===1&&<Written eq="2H₂O → 2H₂ + O₂" y={26}/>}
      {beat===2&&<><T x={150} y={30} c="sx-mid">oxygen</T><T x={250} y={30} c="sx-mid">hydrogen</T><T x={346} y={92} c="sx-red">pop!</T><T x={52} y={92}>burns</T><T x={52} y={110}>brighter</T></>}</>
    case 'double':return <><Electrolysis p={1} run/><T x={150} y={30} c="sx-mid">{solved?'O₂':'?'}</T><T x={250} y={30} c="sx-mid">{solved?'H₂':'?'}</T></>
    case 'silver':return beat<2?<><Sun x={330} y={52} s={1.3}/>{beat===1&&[0,1,2].map(i=><Leads key={i} a={[300-i*8,66+i*14]} b={[236-i*8,116+i*10]}/>)}<Dish x={180} y={156} fill={beat===0?'#fff':p<.35?'#e4e4e2':p<.65?'#bdc0c4':'#8d929a'} shine={beat===1&&p>.65}/><T x={180} y={208} c="sx-mid">{beat===0?'white silver chloride':p<.65?'in sunlight':'grey silver metal'}</T>{beat===1&&<Written eq={read(AG)} y={238} states/>}</>:
      <><rect x="86" y="46" width="228" height="106" rx="4" fill="#26364f"/>{Array.from({length:12},(_,i)=><g key={i}><rect x={92+i*18.6} y="50" width="10" height="7" rx="2" fill="#fffdf6"/><rect x={92+i*18.6} y="141" width="10" height="7" rx="2" fill="#fffdf6"/></g>)}<rect x="124" y="62" width="152" height="74" fill="#d9dbdd"/><g style={{opacity:p}}><path d="M124 136L166 88L196 120L226 80L276 136Z" fill="#5d6169"/><circle cx="250" cy="80" r="9" fill="#fff"/></g><T x={200} y={184} c="sx-mid">black and white film</T><Written eq={read(BR)} y={222} states/></>
    case 'endo':return beat===0?<Energy p={p}/>:beat===1?<><Tile x={200} y={110} w={150} h={60} tone="blue" c="sx-mid">reaction</Tile>{[[60,60],[60,160],[340,60],[340,160]].map(([x,y],i)=><Leads key={i} a={[x,y]} b={[x<200?118:282,y<100?92:128]} p={p*2-i*.15}/>)}<T x={60} y={44} c="sx-red">heat</T><T x={340} y={44}>light</T><T x={60} y={184}>electricity</T><T x={200} y={226} c="sx-mid">endothermic: energy goes in</T></>:
      <><Tube x={170} y={40} fill="#e9eef3" level={.4}/><path d="M196 18L172 140" stroke="#9eb3d1" strokeWidth="5" strokeLinecap="round"/><Hand x={189} y={138}/><Thermometer x={310} y={50} t={.65-.5*clamp(p*1.3)}/><T x={310} y={190}>gets colder</T><T x={164} y={226} c="sx-small">barium hydroxide + ammonium chloride</T></>
    case 'cold':return <><Tube x={170} y={40} fill="#e9eef3" level={.4}/><Hand x={189} y={138}/><Thermometer x={310} y={50} t={.15}/>{solved&&<><Leads a={[246,104]} b={[192,104]}/><T x={164} y={226} c="sx-mid sx-green">heat goes in</T></>}</>
    case 'match':return solved?<Energy p={1}/>:<><Tile x={200} y={58} w={240} h={40} tone="gold">2AgCl → 2Ag + Cl₂</Tile><Tile x={200} y={118} w={240} h={40} tone="red">CaCO₃ → CaO + CO₂</Tile><Tile x={200} y={178} w={240} h={40} tone="blue">2H₂O → 2H₂ + O₂</Tile></>
    case 'pb':return solved?<Balance eq="2Pb(NO3)2 -> 2PbO + 4NO2 + O2" solved p={p}/>:<Heated fill="#ecd674" fumes tone="#a5562b"/>
    case 'recap':return beat===0?<Rearrange eq={read('CaCO3 -> CaO + CO2')} p={p}/>:<Energy p={p}/>
  }
}
export const lesson:Lesson={id:'chem-6',eyebrow:'Class 10 Science · Chemical reactions 6',title:'Decomposition reactions',heading:'One thing breaks into many',
  intro:'Break compounds with heat, electricity and sunlight, and learn which reactions take energy in.',
  outline:['Ferrous sulphate','Limestone','Lead nitrate','Electrolysis','Silver chloride','Endothermic'],done:'You can explain a decomposition',steps,scene}
