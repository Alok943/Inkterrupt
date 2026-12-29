import {teach,choice,number,type Frame,type Lesson} from '../LessonPlayer'
import {T,Show,Leads,during} from '../draw'
import {Sun} from '../pictures'
import {Boxes,Tally,Written,Tube,Beaker,Molecule,Atom,Heat,Burner,Label,Fumes,read,ink} from './kit'

// NCERT Class 10 Science, section 1.1.2, Step VII, equations 1.10 to 1.12, and in-text question 3.
const FE='3Fe(s) + 4H2O(g) -> Fe3O4(s) + 4H2(g)',BA='BaCl2(aq) + Na2SO4(aq) -> BaSO4(s) + 2NaCl(aq)'
const steps=[
  teach('missing','Physical states','What the equation does not say',
    'Balanced equation बताती है कि क्या और कितना। पर वो यह नहीं बताती कि चीज़ solid है, liquid है या gas।',
    'इसलिए formula के बाद bracket में state लिखते हैं: solid के लिए (s), liquid के लिए (l), gas के लिए (g)।',
    'चौथा symbol है (aq), यानी aqueous। यह तब लिखते हैं जब चीज़ पानी में घुली हो।'),
  teach('steam','Physical states','Iron and steam, with states',
    'पिछले lesson की equation अब पूरी होती है: 3Fe(s) + 4H₂O(g) → Fe₃O₄(s) + 4H₂(g).',
    'ध्यान दो, H₂O के साथ (l) नहीं, (g) लिखा है। क्योंकि यहाँ पानी भाप के रूप में है। States तभी लिखते हैं जब उनकी ज़रूरत हो।'),
  choice('salt','Check','Pick the symbol','नमक पानी में पूरी तरह घुल गया है।',
    'How do you write salt dissolved in water?',['NaCl(s)','NaCl(l)','NaCl(aq)'],2,
    {0:'(s) सूखे नमक के लिए है।',1:'(l) पिघले हुए नमक के लिए होगा, घुले हुए के लिए नहीं।'},
    ['पानी में घुली चीज़ के लिए अलग symbol है।'],'(aq) यानी aqueous, पानी में घुला हुआ।'),
  teach('conditions','Conditions','Written on the arrow',
    'कुछ reactions को ख़ास हालात चाहिए: temperature, pressure या catalyst। इन्हें arrow के ऊपर या नीचे लिखते हैं।',
    'जैसे methanol बनाना: CO और H₂ gas को 340 atm pressure पर मिलाते हैं। 340 atm यानी हवा के सामान्य दबाव का 340 गुना।',
    'पौधे में photosynthesis: CO₂ और पानी से glucose बनता है। Arrow के ऊपर sunlight, और नीचे chlorophyll लिखते हैं।'),
  choice('arrow','Check','Read the arrow','एक equation के arrow के ऊपर “Heat” लिखा है।',
    'What does “Heat” above the arrow tell you?',['Heat is one of the solids formed','The reaction needs heating','The product is a gas'],1,
    {0:'Heat कोई चीज़ नहीं है जो formula से लिखी जाए।',2:'Gas के लिए तो (g) होता है।'},
    ['Arrow के ऊपर reaction के हालात लिखते हैं।'],'Arrow पर लिखी बात reaction की condition है: इसे गर्म करना पड़ता है।'),
  teach('build','Worked example','From a sentence to a full equation',
    'NCERT का सवाल: barium chloride और sodium sulphate के solutions मिलाने पर barium sulphate, जो घुलता नहीं, और sodium chloride का solution बनता है।',
    'पहले formulae: BaCl₂ + Na₂SO₄ → BaSO₄ + NaCl. गिनो: Na और Cl दाईं ओर कम हैं, इसलिए 2NaCl.',
    'अब states। घुली चीज़ें (aq) हैं, और जो नहीं घुला, वो (s)। Equation पूरी हो गई।'),
  choice('neutral','Your turn','Now do one yourself','Sodium hydroxide का solution, hydrochloric acid के solution से react करके sodium chloride का solution और पानी बनाता है।',
    'Which equation is complete and correct?',['NaOH(aq) + HCl(aq) → NaCl(aq) + H₂O(l)','NaOH(s) + HCl(g) → NaCl(s) + H₂O(g)','NaOH(aq) + HCl(aq) → NaCl(s) + H₂(g)'],0,
    {1:'सवाल में solutions कहा गया है।',2:'दाईं ओर पानी बनता है, hydrogen gas नहीं।'},
    ['पहले products मिलाओ, फिर हर चीज़ की state।'],'दोनों solutions (aq), नमक घुला हुआ (aq), और पानी (l)।'),
  number('leaf','Your turn','Count in a big equation','Photosynthesis में 6CO₂ और 12H₂O लगते हैं।',
    'How many hydrogen atoms are on the left side?',24,'',
    {'12':'12 molecules हैं। हर molecule में hydrogen कितने हैं?','14':'जोड़ना नहीं है।','18':'CO₂ में hydrogen नहीं होता।'},
    ['Hydrogen सिर्फ़ पानी में है।','12 molecules, हर एक में 2।'],'12 × 2 = 24। दाईं ओर भी 12 + 12 = 24।'),
  teach('recap','Recap','What to remember',
    'States: (s), (l), (g) और (aq)। ज़रूरत हो तभी लिखो।',
    'Temperature, pressure और catalyst arrow के ऊपर या नीचे। अब reactions के प्रकार देखेंगे।')
]

/** Particles packed, loose, far apart, or spread through water. */
const Jar=({x,kind,name}:{x:number,kind:'s'|'l'|'g'|'aq',name:string})=>{
  const dots=kind==='s'?[[-15,30],[-5,30],[5,30],[15,30],[-15,20],[-5,20],[5,20],[15,20],[-15,10],[-5,10],[5,10],[15,10]]:kind==='l'?[[-22,30],[-9,29],[5,31],[19,30],[-16,19],[-2,18],[12,20],[24,17]]:kind==='g'?[[-20,-26],[12,-20],[-4,0],[22,8],[-18,20],[10,30]]:[[-20,26],[-2,30],[18,24],[-10,8],[10,6],[24,2]]
  return <g><rect x={x-34} y="54" width="68" height="84" rx="6" fill="#fff" stroke="#5d7799" strokeWidth="2.2"/>{(kind==='l'||kind==='aq')&&<rect x={x-33} y={kind==='l'?100:88} width="66" height={kind==='l'?37:49} rx="4" fill="#cfe3f2"/>}
    {dots.map(([a,b],i)=><circle key={i} cx={x+a} cy={98+b} r="5" fill={kind==='aq'?'#b9a5e0':'#d79e37'} stroke="#19283e" strokeWidth="1.2" className={kind==='s'?undefined:'cx-drift'} style={kind==='s'?undefined:{animationDelay:-i*.8+'s',animationDuration:kind==='g'?'2.5s':'7s'}}/>)}
    <T x={x} y={166} c="sx-big">({kind})</T><T x={x} y={190} c="sx-small">{name}</T></g>}

/** An equation whose arrow carries its conditions. */
const OnArrow=({left,right,over,under,y=110,p=1}:{left:string[],right:string[],over?:string,under?:string,y?:number,p?:number})=><>
  {left.map((t,i)=><T key={t} x={76} y={y+6+(i-(left.length-1)/2)*30} c="sx-mid">{i?'+ ':''}{t}</T>)}<path d={`M136 ${y}H262M254 ${y-6}L264 ${y}L254 ${y+6}`} className="sx-line"/>
  {right.map((t,i)=><T key={t} x={330} y={y+6+(i-(right.length-1)/2)*30} c="sx-mid">{i?'+ ':''}{t}</T>)}
  {over&&<Show p={during(p,.2,.5)}><T x={199} y={y-12} c="sx-red">{over}</T></Show>}{under&&<Show p={during(p,.45,.75)}><T x={199} y={y+23} c="sx-green">{under}</T></Show>}</>

function scene({id,beat,p,solved}:Frame){
  switch(id){
    case 'missing':return beat===0?<><Boxes eq={read(FE)} y={84}/><T x={200} y={164} c="sx-mid sx-red">solid? liquid? gas?</T></>:
      <>{([['s','solid'],['l','liquid'],['g','gas'],['aq','in water']] as const).map(([k,name],i)=><Show key={k} p={i===3?(beat===2?p*2:0):beat===2||i===0?1:during(p,i*.3-.1,i*.3+.15)}><Jar x={62+i*92} kind={k} name={name}/></Show>)}</>
    case 'steam':return <><Written eq={read(FE)} y={42} states/><g><Beaker x={64} y={118} w={64} h={58} level={.6}/><Burner x={64} y={212}/><Fumes x={64} y={118} tone="#a9c6e4" w={26}/></g><path d="M100 104H330" stroke="#5d7799" strokeWidth="30" strokeLinecap="round"/><path d="M100 104H330" stroke="#eef4fa" strokeWidth="25" strokeLinecap="round"/>
      {[0,1,2,3].map(i=><rect key={i} x={186+i*17} y={100+i%2*5} width="13" height="9" rx="2" fill="#d99a62" {...ink}/>)}<path d="M112 98H168" stroke="#7fa0c8" strokeWidth="3" strokeDasharray="1 9" strokeLinecap="round"/><Heat x={218} y={154}/><T x={214} y={178}>red-hot iron</T><T x={64} y={256} c="sx-small">water boils</T>
      <T x={134} y={80} c="sx-small">steam, (g)</T><Leads a={[346,104]} b={[380,104]}/><T x={352} y={80} c="sx-small">hydrogen</T>{beat===1&&<Show p={p*2}><T x={250} y={232} c="sx-mid sx-red">steam, so (g) not (l)</T></Show>}</>
    case 'salt':return <><Beaker x={200} y={66} w={120} h={100} level={.7}>{[[-40,60],[-14,80],[14,50],[38,74],[-28,38],[30,40]].map(([a,b],i)=><g key={i} className="cx-drift" style={{animationDelay:-i+'s',animationDuration:'8s'}}><Atom el={i%2?'Na':'Cl'} x={200+a} y={76+b} s={.72} letter={false}/></g>)}</Beaker>
      <T x={200} y={200} c="sx-mid">salt dissolved in water</T>{solved&&<T x={200} y={234} c="sx-big sx-green">NaCl(aq)</T>}</>
    case 'conditions':return beat===0?<OnArrow left={['reactants']} right={['products']} over="temperature, pressure" under="catalyst" p={p}/>:beat===1?<><OnArrow left={['CO(g)','2H₂(g)']} right={['CH₃OH(l)']} over="340 atm" p={p}/><T x={330} y={150} c="sx-small">methanol</T><Show p={during(p,.5,.9)}><T x={200} y={214} c="sx-mid">very high pressure</T></Show></>:
      <><Sun x={42} y={40} s={1.1}/><OnArrow left={['6CO₂','12H₂O']} right={['C₆H₁₂O₆','6O₂','6H₂O']} over="sunlight" under="chlorophyll" p={p} y={120}/><path d="M170 214C176 184 226 180 246 206C226 232 182 236 170 214ZM170 214L246 206" fill="#8fc08a" {...ink}/><T x={330} y={186} c="sx-small">C₆H₁₂O₆ is glucose</T></>
    case 'arrow':return <><OnArrow left={['reactant']} right={['products']} over="Heat"/><Burner x={199} y={180}/>{solved&&<T x={290} y={206} c="sx-green">heating needed</T>}</>
    case 'build':return beat===0?<><Tube x={74} y={50} label="BaCl₂"/><Tube x={164} y={50} label="Na₂SO₄"/><T x={119} y={118} c="sx-mid">+</T><Leads a={[200,112]} b={[236,112]} p={p*2}/><Show p={during(p,.35,.7)}><Tube x={284} y={50} w={42} solid={.25} solidFill="#fff" fill="#d5e6f3"/><Label x={314} y={150} at="start" lines={['BaSO₄','settles']}/><T x={314} y={102} at="start">NaCl</T></Show></>:
      beat===1?<><Boxes eq={read(p>.5?'BaCl2 + Na2SO4 -> BaSO4 + 2NaCl':'BaCl2 + Na2SO4 -> BaSO4 + NaCl')} y={80} lit={['NaCl']}/><Tally eq={read(p>.5?'BaCl2 + Na2SO4 -> BaSO4 + 2NaCl':'BaCl2 + Na2SO4 -> BaSO4 + NaCl')} y={182}/></>:
      <><Written eq={read(BA)} y={76} states/><Show p={during(p,.2,.5)}><T x={110} y={122} c="sx-green">(aq): dissolved</T></Show><Show p={during(p,.45,.75)}><T x={290} y={122} c="sx-red">(s): does not dissolve</T></Show><Tube x={200} y={132} h={104} w={42} solid={.3} fill="#d5e6f3"/></>
    case 'neutral':return <><Tube x={120} y={46} label="NaOH solution"/><Tube x={280} y={46} label="HCl solution"/><T x={200} y={112} c="sx-mid">+</T>{solved&&<Show p={p*2}><Written eq={read('NaOH(aq) + HCl(aq) -> NaCl(aq) + H2O(l)')} y={228} states c="sx-green"/></Show>}</>
    case 'leaf':return <><T x={200} y={42} c="sx-mid">6CO₂ + 12H₂O</T>{Array.from({length:12},(_,i)=><Molecule key={i} f="H2O" x={65+i%6*54} y={92+Math.floor(i/6)*52} s={1.2}/>)}<T x={200} y={210} c={'sx-big'+(solved?' sx-green':'')}>{solved?'12 × 2 = 24 H atoms':'12 water molecules'}</T></>
    case 'recap':return beat===0?<>{([['s','solid'],['l','liquid'],['g','gas'],['aq','in water']] as const).map(([k,name],i)=><Jar key={k} x={62+i*92} kind={k} name={name}/>)}</>:<OnArrow left={['reactants']} right={['products']} over="temperature, pressure" under="catalyst" p={p}/>
  }
}
export const lesson:Lesson={id:'chem-4',eyebrow:'Class 10 Science · Chemical reactions 4',title:'States and conditions',heading:'Tell the whole story of a reaction',
  intro:'Add physical states, write conditions on the arrow, and turn a full sentence into a full equation.',
  outline:['(s) (l) (g) (aq)','Steam','Pressure and light','Full equations'],done:'You can write a complete equation',steps,scene}
