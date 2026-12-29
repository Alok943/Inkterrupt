import {teach,choice,number,type Frame,type Lesson} from '../LessonPlayer'
import {T,Show,Tile,Leads,during,clamp,type Tone} from '../draw'
import {Balance,Beaker,Thermometer,Boxes,Tally,Written,Cards,read} from './kit'

// NCERT Class 10 Science, Chapter 1 summary and exercises not already used in lessons 1 to 10, with the group activity.
const steps=[
  teach('map','Chapter map','Five kinds of reaction',
    'पूरा chapter एक नज़र में। Combination: कई चीज़ों से एक। Decomposition: एक से कई।',
    'Displacement: एक element दूसरे की जगह लेता है। Double displacement: दो compounds ions बदलते हैं।',
    'Redox: एक oxygen खोता है, दूसरा पाता है। एक ही reaction दो प्रकार की भी हो सकती है।'),
  number('nh3','Exercise 5(a)','Make ammonia','Hydrogen gas, nitrogen से मिलकर ammonia बनाती है: N₂ + H₂ → NH₃.',
    'What number goes in front of H₂?',3,'',
    {'2':'2 तो NH₃ के आगे आता है। अब hydrogen गिनो।','6':'6 atoms चाहिए, पर हर H₂ में दो atoms हैं।','1':'दाईं ओर hydrogen ज़्यादा है।'},
    ['पहले nitrogen: NH₃ के आगे क्या लगेगा?','अब 2NH₃ में hydrogen atoms गिनो।'],'N₂ + 3H₂ → 2NH₃.'),
  number('k','Exercise 5(d)','Potassium in water','K + H₂O → KOH + H₂ को balance करो।',
    'What number goes in front of H₂O?',2,'',
    {'1':'तब hydrogen बाईं ओर 2 है, और दाईं ओर 3।','4':'Balanced हो सकता है, पर सबसे छोटे numbers चाहिए।'},
    ['Sodium और पानी वाली equation याद करो।'],'2K + 2H₂O → 2KOH + H₂.'),
  number('naoh','Exercise 6(b)','Alkali and acid','NaOH + H₂SO₄ → Na₂SO₄ + H₂O को balance करो।',
    'What number goes in front of NaOH?',2,'',
    {'1':'दाईं ओर sodium फिर गिनो।','4':'4 तो SO₄ के oxygen हैं।'},
    ['Na₂SO₄ में sodium कितने हैं?'],'2NaOH + H₂SO₄ → Na₂SO₄ + 2H₂O.'),
  choice('already','Exercise 7(a)','Already balanced?','हर option में atoms गिनो।',
    'Which equation is already balanced?',['BaCl₂ + H₂SO₄ → BaSO₄ + HCl','Ca(OH)₂ + CO₂ → CaCO₃ + H₂O','Al + CuCl₂ → AlCl₃ + Cu'],1,
    {0:'Chlorine गिनो: बाईं ओर 2, दाईं ओर?',2:'Chlorine 2 और 3 है।'},
    ['एक-एक करके Cl, H और O गिनो।'],'Ca 1, O 4, H 2, C 1: दोनों तरफ़ बराबर।'),
  number('hcl','Exercise 6(d)','Finish the barium one','BaCl₂ + H₂SO₄ → BaSO₄ + HCl.',
    'What number goes in front of HCl?',2,'',
    {'1':'बाईं ओर chlorine फिर गिनो।','4':'4 तो SO₄ के oxygen हैं।'},
    ['BaCl₂ में chlorine कितने हैं?'],'BaCl₂ + H₂SO₄ → BaSO₄ + 2HCl.'),
  number('al','Exercise 7(c)','Aluminium and copper chloride','2Al + CuCl₂ → 2AlCl₃ + Cu. Aluminium बराबर है, अब chlorine गिनो।',
    'What number goes in front of CuCl₂?',3,'',
    {'6':'6 chlorine atoms चाहिए, पर हर CuCl₂ में दो हैं।','2':'2 से 4 chlorine मिलेंगे। दाईं ओर कितने हैं?'},
    ['2AlCl₃ में chlorine atoms गिनो।','उसे 2 से बाँटो।'],'2Al + 3CuCl₂ → 2AlCl₃ + 3Cu.'),
  choice('t-a','Exercise 8(a)','Name the type','2KBr + BaI₂ → 2KI + BaBr₂.',
    'What type of reaction is this?',['Double displacement','Displacement','Combination','Decomposition'],0,
    {1:'क्या कोई element अकेला है?',2:'दाईं ओर दो चीज़ें हैं।',3:'बाईं ओर दो चीज़ें हैं।'},
    ['Potassium का जोड़ीदार पहले कौन था, अब कौन है?'],'K और Ba ने Br और I की अदला-बदली की।'),
  choice('t-b','Exercise 8(b)','Name the type','ZnCO₃ → ZnO + CO₂.',
    'What type of reaction is this?',['Combination','Double displacement','Displacement','Decomposition'],3,
    {0:'यहाँ चीज़ें जुड़ रही हैं या टूट रही हैं?',1:'Reactants गिनो।',2:'बाईं ओर कोई अकेला element नहीं है।'},
    ['बाईं ओर कितनी चीज़ें हैं, और दाईं ओर कितनी?'],'एक reactant टूटकर दो products बने।'),
  choice('t-c','Exercise 8(c)','Name the type','H₂ + Cl₂ → 2HCl.',
    'What type of reaction is this?',['Decomposition','Combination','Displacement','Double displacement'],1,
    {0:'यहाँ टूटकर कई नहीं बन रहे।',2:'दाईं ओर कोई element अकेला नहीं बचा।',3:'Reactants compounds नहीं, elements हैं।'},
    ['दाईं ओर कितने अलग products हैं?'],'दो elements मिलकर एक product बने। यह redox भी है।'),
  choice('t-d','Exercise 8(d)','Name the type','Mg + 2HCl → MgCl₂ + H₂.',
    'What type of reaction is this?',['Combination','Decomposition','Displacement','Double displacement'],2,
    {0:'दाईं ओर दो चीज़ें हैं।',1:'बाईं ओर दो reactants हैं।',3:'Magnesium compound नहीं, अकेला element है।'},
    ['HCl में से कौन बाहर निकला?'],'Magnesium ने hydrogen को हटा दिया।'),
  choice('opposite','Exercise 11','Opposites','CaO + CO₂ → CaCO₃ और CaCO₃ → CaO + CO₂ को साथ रखकर देखो।',
    'Why is decomposition called the opposite of combination?',['It is always faster','It breaks one substance into many, instead of joining many into one','It never needs energy'],1,
    {0:'Speed की बात नहीं है।',2:'Decomposition को तो energy देनी पड़ती है।'},
    ['दोनों arrows की दिशा और चीज़ों की गिनती देखो।'],'Combination जोड़ती है, decomposition तोड़ती है।'),
  teach('group','Group activity','Four beakers, one thermometer',
    'चार beakers लो। A, B और C में पानी, D में copper sulphate का solution। पहले सबका temperature नापो।',
    'A में potassium sulphate, B में ammonium nitrate, C में anhydrous copper sulphate, और D में बारीक iron filings डालकर चलाओ।',
    'फिर temperature नापो। A और B ठंडे हुए, यानी energy अंदर गई। C और D गर्म हुए, यानी heat बाहर आई।'),
  choice('beaker','Check','Read the thermometer','Ammonium nitrate पानी में डालने पर beaker B ठंडा हो गया।',
    'What does that show?',['Heat was given out','Heat was taken in','Nothing happened'],1,
    {0:'Heat बाहर आती, तो thermometer ऊपर जाता।',2:'Temperature तो बदला है।'},
    ['पानी की heat कहाँ गई?'],'Heat अंदर ली गई, इसलिए पानी ठंडा हुआ। यह endothermic है।'),
  teach('end','Chapter complete','Say it back',
    'Equation लिखो, balance करो, states लगाओ। फिर पूछो: जुड़ा, टूटा, जगह ली, या अदला-बदली हुई?',
    'और हर बार देखो: heat निकली या ली गई, और oxygen किसे मिली। Chapter 1 पूरा हुआ।')
]
/** One line per type, in shapes: what joins, splits or swaps. */
const TYPES:[string,string,Tone][]=[['combination','A + B → AB','gold'],['decomposition','AB → A + B','green'],['displacement','A + BC → AC + B','blue'],['double displacement','AB + CD → AD + CB','violet'],['redox','oxygen moves across','red']]
const Map=({shown,p,hide}:{shown:number,p:number,hide?:boolean})=><>{TYPES.map(([name,shape,tone],i)=>{const fresh=i>=shown-(shown===5?1:2)
  return <Show key={name} p={i<shown?fresh&&i>0?during(p,(i%2)*.35,(i%2)*.35+.25):1:0}><Tile x={104} y={38+i*47} w={180} h={36} tone={tone} c="">{name}</Tile><T x={202} y={44+i*47} at="start">{hide?'':shape}</T></Show>})}</>
/** A type question: the bare equation first, then its pattern. */
const Kind=({eq,solved,row}:{eq:string,solved:boolean,row:number})=>{const [name,shape,tone]=TYPES[row];return <><Boxes eq={read(eq)} y={84}/>{solved?<><Tile x={200} y={164} w={220} h={40} tone={tone}>{name}</Tile><T x={200} y={214} c="sx-mid">{shape}</T></>:<T x={200} y={176} c="sx-mid sx-red">which type?</T>}</>}
const BEAKERS=[['A','K₂SO₄',.44,.36],['B','NH₄NO₃',.44,.12],['C','CuSO₄, dry',.44,.72],['D','iron',.44,.86]] as const
const Four=({beat,p}:{beat:number,p:number})=><>{BEAKERS.map(([n,salt,start,end],i)=>{const x=56+i*96,t=beat===2?start+(end-start)*clamp(p*1.5):start
  return <g key={n}><Beaker x={x} y={104} w={74} h={62} level={.68} fill={i===3?'#6fa8dc':i===2&&beat>1?'#9cc4ea':'#cfe3f2'} label={n}/><Thermometer x={x+18} y={36} t={t} h={104}/>
    {beat===1&&<Show p={during(p,i*.2,i*.2+.2)}><path d={`M${x-22} ${62+14*clamp(p*4-i)}h22l-6 10h-10Z`} fill={i===3?'#565e6c':'#fff'} stroke="#19283e" strokeWidth="1.5"/></Show>}
    <T x={x} y={208} c="sx-small">{beat===0?i===3?'CuSO₄(aq)':'water':salt}</T>{beat===2&&<Show p={during(p,.6,.9)}><T x={x} y={234} c={i<2?'sx-violet':'sx-red'}>{i<2?'colder':'warmer'}</T></Show>}</g>})}</>

function scene({id,beat,p,solved}:Frame){
  const pick=(eq:string)=><Balance eq={eq} solved={solved} p={p}/>
  switch(id){
    case 'map':return <Map shown={[2,4,5][beat]} p={p}/>
    case 'nh3':return pick('N2 + 3H2 -> 2NH3')
    case 'k':return pick('2K + 2H2O -> 2KOH + H2')
    case 'naoh':return pick('2NaOH + H2SO4 -> Na2SO4 + 2H2O')
    case 'already':return solved?<><Boxes eq={read('Ca(OH)2 + CO2 -> CaCO3 + H2O')} y={86}/><Tally eq={read('Ca(OH)2 + CO2 -> CaCO3 + H2O')} y={186} p={p*1.5}/></>:<>{['BaCl₂ + H₂SO₄ → BaSO₄ + HCl','Ca(OH)₂ + CO₂ → CaCO₃ + H₂O','Al + CuCl₂ → AlCl₃ + Cu'].map((t,i)=><Tile key={t} x={200} y={62+i*66} w={330} h={48} tone={(['gold','blue','violet'] as const)[i]} c="">{t}</Tile>)}</>
    case 'hcl':return pick('BaCl2 + H2SO4 -> BaSO4 + 2HCl')
    case 'al':return solved?pick('2Al + 3CuCl2 -> 2AlCl3 + 3Cu'):<><Boxes eq={read('2Al + CuCl2 -> 2AlCl3 + Cu')} y={86} lit={['CuCl2']}/><Tally eq={read('2Al + CuCl2 -> 2AlCl3 + Cu')} y={186}/></>
    case 't-a':return <Kind eq="2KBr + BaI2 -> 2KI + BaBr2" solved={solved} row={3}/>
    case 't-b':return <Kind eq="ZnCO3 -> ZnO + CO2" solved={solved} row={1}/>
    case 't-c':return <Kind eq="H2 + Cl2 -> 2HCl" solved={solved} row={0}/>
    case 't-d':return <Kind eq="Mg + 2HCl -> MgCl2 + H2" solved={solved} row={2}/>
    case 'opposite':return <><Written eq="CaO + CO₂ → CaCO₃" y={66}/><T x={200} y={92} c={solved?'sx-green':'sx-small'}>{solved?'joins':'first'}</T><Written eq="CaCO₃ → CaO + CO₂" y={158}/><T x={200} y={184} c={solved?'sx-red':'sx-small'}>{solved?'breaks':'second'}</T></>
    case 'group':return <Four beat={beat} p={p}/>
    case 'beaker':return <><Beaker x={200} y={100} w={110} h={84} level={.68} label="B: water + NH₄NO₃"/><Thermometer x={222} y={36} t={.12} h={122}/>{solved&&<><Leads a={[104,150]} b={[134,150]}/><Leads a={[296,150]} b={[266,150]}/><T x={200} y={238} c="sx-mid sx-green">heat goes in</T></>}</>
    case 'end':return beat===0?<Map shown={5} p={1}/>:<Cards p={p} items={[{name:'heat out',note:'exothermic',tone:'red',art:<Leads a={[-22,-8]} b={[22,-8]}/>},{name:'heat in',note:'endothermic',tone:'blue',art:<Leads a={[22,-8]} b={[-22,-8]}/>},{name:'oxygen',note:'redox',tone:'violet',art:<circle cy="-8" r="16" fill="#e4695a" stroke="#19283e" strokeWidth="1.8"/>}]}/>
  }
}
export const lesson:Lesson={id:'chem-11',eyebrow:'Class 10 Science · Chemical reactions 11',title:'Chapter practice',heading:'Balance it, then name it',
  intro:'Work through the NCERT exercises: balance equations, name each type, and read four thermometers.',
  outline:['Chapter map','Balancing','Types of reaction','Heat in or out'],done:'Chapter 1 is complete',steps,scene}
