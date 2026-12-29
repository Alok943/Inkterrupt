import {teach,choice,number,type Frame,type Lesson} from '../LessonPlayer'
import {T,Show,Leads,Tile,during,clamp} from '../draw'
import {TakesPlace,Tube,Nail,Written,Balance,Bubbles,Label,read,type Part} from './kit'

// NCERT Class 10 Science, section 1.2.3, Activity 1.9, equations 1.24 to 1.26, with Exercises 2, 3, 7(b), 13 and 14.
const BLUE='#6fa8dc',PALE='#b9d6b4',FE='Fe(s) + CuSO4(aq) -> FeSO4(aq) + Cu(s)',ZN='Zn(s) + CuSO4(aq) -> ZnSO4(aq) + Cu(s)',PB='Pb(s) + CuCl2(aq) -> PbCl2(aq) + Cu(s)'
const steps=[
  teach('setup','Activity 1.9','Iron nails in a blue solution',
    'तीन लोहे की nails को sandpaper से रगड़कर साफ़ करो। दो test tubes, A और B, में copper sulphate का नीला solution लो।',
    'दो nails को धागे से बाँधकर tube B में डालो, करीब 20 मिनट के लिए। Tube A वैसे ही रहने दो, और तीसरी nail अलग रखो। इनसे तुलना करेंगे।'),
  teach('result','Activity 1.9','Twenty minutes later',
    'Tube B की nails पर भूरी परत चढ़ गई है। यह copper है।',
    'और solution का नीला रंग हल्का हो गया है। Tube A में रंग पहले जैसा गहरा है।'),
  teach('why','Displacement','Iron takes copper’s place',
    'Fe + CuSO₄ → FeSO₄ + Cu. Iron ने copper को उसके compound से हटाकर उसकी जगह ले ली।',
    'नीला रंग copper sulphate का था। वो घटता गया और iron sulphate बनता गया, इसलिए रंग हल्का पड़ा। निकला हुआ copper nail पर जम गया।',
    'जब एक element दूसरे element को उसके compound से हटा दे, तो उसे displacement reaction कहते हैं।'),
  teach('others','Displacement','Zinc and lead can do it too',
    'Zinc भी copper को हटाता है: Zn + CuSO₄ → ZnSO₄ + Cu.',
    'और lead भी: Pb + CuCl₂ → PbCl₂ + Cu.',
    'क्यों? क्योंकि zinc, iron और lead, copper से ज़्यादा reactive हैं। ज़्यादा reactive element, कम reactive को हटा देता है। उल्टा नहीं होता।'),
  choice('fade','Check','Why does the blue fade?','NCERT का सवाल: iron nail डालने पर copper sulphate का रंग क्यों बदलता है?',
    'Why does the blue colour fade?',['Water dilutes the solution','The nail soaks up the colour','Copper sulphate is used up'],2,
    {0:'पानी तो किसी ने डाला ही नहीं।',1:'Nail पर जो परत है, वो नीली नहीं है।'},
    ['नीला रंग किस compound का है? वो कहाँ गया?'],'Copper sulphate से iron sulphate बनता जाता है, इसलिए नीला रंग हल्का होता है।'),
  choice('reverse','Check','Try it the other way','अब copper का तार iron sulphate के solution में डालो।',
    'What happens?',['Nothing, copper is less reactive','Copper pushes iron out','The solution turns blue at once'],0,
    {1:'हटाने के लिए ज़्यादा reactive होना चाहिए। Copper और iron में कौन ज़्यादा है?',2:'नीला रंग तब आता जब copper compound में जाता।'},
    ['कौन ज़्यादा reactive है: copper या iron?'],'Copper, iron से कम reactive है, इसलिए उसे नहीं हटा सकता।'),
  choice('thermite','Your turn','Name the reaction','NCERT Exercise 2: Fe₂O₃ + 2Al → Al₂O₃ + 2Fe.',
    'What type of reaction is this?',['Combination','Double displacement','Decomposition','Displacement'],3,
    {0:'दाईं ओर दो चीज़ें हैं, एक नहीं।',1:'यहाँ एक reactant अकेला element है।',2:'बाईं ओर दो reactants हैं।'},
    ['Aluminium बाईं ओर अकेला है। दाईं ओर अकेला कौन है?'],'Aluminium ने iron को उसके oxide से हटा दिया।'),
  choice('hcl','Your turn','Iron filings in acid','NCERT Exercise 3: iron filings में dilute hydrochloric acid डालते हैं।',
    'What is produced?',['Chlorine gas and iron hydroxide','Hydrogen gas and iron chloride','Iron salt and water'],1,
    {0:'Iron किसकी जगह लेगा: hydrogen की या chlorine की?',2:'Reactants में oxygen है ही नहीं, तो पानी कैसे बनेगा?'},
    ['HCl में से iron किसको हटाएगा? Zinc और acid याद करो।'],'Fe + 2HCl → FeCl₂ + H₂. Iron ने hydrogen को हटा दिया।'),
  number('ag','Your turn','Balance zinc and silver nitrate','Zn + AgNO₃ → Zn(NO₃)₂ + Ag को balance करो। NO₃ को एक group मानो।',
    'What number goes in front of AgNO₃?',2,'',
    {'1':'दाईं ओर NO₃ के groups फिर गिनो।','3':'3 तो एक group के अंदर oxygen हैं।'},
    ['Zn(NO₃)₂ में कितने NO₃ हैं?'],'Zn + 2AgNO₃ → Zn(NO₃)₂ + 2Ag.'),
  choice('silver','Your turn','Getting silver back','NCERT Exercise 14: silver nitrate के solution से silver निकालने के लिए copper use करते हैं।',
    'Which equation shows this?',['Ag + Cu(NO₃)₂ → AgNO₃ + Cu','Cu + 2AgNO₃ → Cu(NO₃)₂ + 2Ag','Cu + Ag → CuAg'],1,
    {0:'इसमें तो silver ख़र्च हो रहा है, मिल नहीं रहा।',2:'शुरुआत silver nitrate से होनी चाहिए।'},
    ['Copper बाईं ओर अकेला, और silver दाईं ओर अकेला होना चाहिए।'],'Copper, silver से ज़्यादा reactive है, इसलिए silver को हटा देता है।'),
  teach('recap','Recap','What to remember',
    'Displacement: अकेला element, compound के अंदर वाले element की जगह ले लेता है।',
    'यह तभी होता है जब अकेला वाला ज़्यादा reactive हो। Iron, zinc और lead, तीनों copper को हटा देते हैं।')
]
const iron:Part=['Fe','plain'],copper:Part=['Cu','red'],sulphate:Part=['SO₄','violet']
const Pair=({fill,coat=0,label='B'}:{fill:string,coat?:number,label?:string})=><><path d="M240 24V78M260 24V78" stroke="#8c6a3a" strokeWidth="1.5"/><Tube x={250} y={44} w={48} h={136} level={.72} fill={fill} label={label}/><Nail x={240} y={76} coat={coat}/><Nail x={260} y={76} coat={coat}/></>
const LADDER=['Zn','Fe','Pb','Cu'] as const
const Ladder=({p}:{p:number})=><><T x={200} y={30}>more reactive</T>{LADDER.map((el,i)=><Show key={el} p={i?during(p,i*.18,i*.18+.15):1}><Tile x={200} y={62+i*44} w={210-i*34} h={34} tone={el==='Cu'?'red':'green'}>{el}</Tile></Show>)}<T x={200} y={232}>less reactive</T>
  <Leads a={[340,54]} b={[340,204]}/><Show p={during(p,.75,1)}><Label x={60} y={112} lines={['these push','copper out']} c="sx-green"/></Show></>

function scene({id,beat,p,solved}:Frame){
  switch(id){
    case 'setup':return <><Tube x={150} y={44} w={48} h={136} level={.72} fill={BLUE} label="A"/>{beat===0?<><Tube x={250} y={44} w={48} h={136} level={.72} fill={BLUE} label="B"/>{[0,1,2].map(i=><Nail key={i} x={322+i*24} y={70}/>)}<T x={346} y={182} c="sx-small">clean iron nails</T><T x={70} y={110}>copper</T><T x={70} y={128}>sulphate</T></>:
      <><Tube x={250} y={44} w={48} h={136} level={.72} fill={BLUE} label="B"/><g transform={`translate(0 ${-46*(1-during(p,0,.4))})`}><path d="M240 46V78M260 46V78" stroke="#8c6a3a" strokeWidth="1.5"/><Nail x={240} y={76}/><Nail x={260} y={76}/></g><Nail x={346} y={70}/><T x={346} y={182} c="sx-small">kept aside</T><T x={250} y={226}>20 minutes</T></>}</>
    case 'result':return <><Tube x={110} y={44} w={48} h={136} level={.72} fill={BLUE} label="A"/><Pair fill={beat===0?BLUE:mix(p)} coat={beat===0?p:1}/><Nail x={350} y={70}/><T x={350} y={182} c="sx-small">untouched nail</T>
      <Show p={during(p,.4,.8)}><T x={200} y={232} c="sx-mid">{beat===0?'brown coating: copper':'blue fades in B, not in A'}</T></Show></>
    case 'why':return beat===1?<><Pair fill={PALE} coat={1} label="after"/><Tube x={110} y={44} w={48} h={136} level={.72} fill={BLUE} label="before"/><T x={110} y={226} c="sx-small">copper sulphate</T><T x={250} y={226} c="sx-small">iron sulphate</T><T x={340} y={110} c="sx-red">copper</T><T x={340} y={128} c="sx-red">on the nail</T><Leads a={[312,118]} b={[276,118]}/></>:
      <><TakesPlace free={iron} held={copper} group={sulphate} p={beat===2?1:p}/>{beat===0?<Written eq={read(FE)} y={216} states/>:<><T x={200} y={196} c="sx-big sx-green">displacement reaction</T><T x={200} y={226}>Fe is in, Cu is out</T></>}</>
    case 'others':return beat===2?<Ladder p={p}/>:<><TakesPlace free={beat?['Pb','plain']:['Zn','blue']} held={copper} group={beat?['Cl₂','green']:sulphate} p={p}/><Written eq={read(beat?PB:ZN)} y={216} states/></>
    case 'fade':return <><Tube x={120} y={44} w={48} h={136} level={.72} fill={BLUE} label="before"/><Pair fill={PALE} coat={1} label="after"/>{solved&&<T x={200} y={236} c="sx-mid sx-green">CuSO₄ became FeSO₄</T>}</>
    case 'reverse':return <><Tube x={150} y={40} w={52} h={140} level={.72} fill="#c4dcbf" label="iron sulphate"/><path d="M150 14V150" stroke="#cf7f45" strokeWidth="6" strokeLinecap="round"/><T x={196} y={32} at="start">copper wire</T>{solved?<><Tile x={300} y={96} w={90} tone="green">Fe</Tile><Tile x={300} y={140} w={70} tone="red">Cu</Tile><T x={300} y={70} c="sx-small">more reactive</T><T x={300} y={180} c="sx-mid">no reaction</T></>:<T x={300} y={120} c="sx-big sx-red">?</T>}</>
    case 'thermite':return solved?<><TakesPlace free={['Al','blue']} held={['Fe','plain']} group={['O','red']} p={p}/><T x={200} y={210} c="sx-mid sx-green">aluminium takes iron’s place</T></>:<><Written eq="Fe₂O₃ + 2Al → Al₂O₃ + 2Fe" y={78}/><Tile x={110} y={146} w={130} h={44} tone="gold">Fe₂O₃ + Al</Tile><Leads a={[184,146]} b={[216,146]}/><Tile x={292} y={146} w={130} h={44} tone="gold">Al₂O₃ + Fe</Tile></>
    case 'hcl':return <><Tube x={150} y={44} w={52} h={136} level={.6} fill="#e3eef6" label="dilute HCl"/><Bubbles x={150} y={162} w={36} h={66} n={9}/>{[-12,-2,8,14,-6].map((d,i)=><rect key={i} x={148+d} y={166+i%2*5} width="7" height="4" rx="1" fill="#565e6c"/>)}<T x={264} y={176}>iron filings</T><Leads a={[218,172]} b={[170,170]}/><T x={150} y={34}>{solved?'hydrogen':'which gas?'}</T>{solved&&<Written eq="Fe + 2HCl → FeCl₂ + H₂" y={234} c="sx-green"/>}</>
    case 'ag':return <Balance eq="Zn + 2AgNO3 -> Zn(NO3)2 + 2Ag" solved={solved} p={p}/>
    case 'silver':return solved?<><TakesPlace free={copper} held={['Ag','plain']} group={['NO₃','blue']} p={p}/><T x={200} y={210} c="sx-mid sx-green">silver comes out</T></>:<><Tube x={160} y={40} w={52} h={140} level={.72} fill="#eef3f7" label="silver nitrate"/><path d="M160 14V150" stroke="#cf7f45" strokeWidth="6" strokeLinecap="round"/><T x={206} y={32} at="start">copper wire</T><T x={290} y={120} c="sx-mid">silver = ?</T></>
    case 'recap':return beat===0?<TakesPlace free={['A','gold']} held={['B','red']} group={['C','violet']} p={p}/>:<Ladder p={p}/>
  }
}
/** The blue solution turning pale green as copper sulphate is used up. */
const mix=(p:number)=>{const t=clamp(p*1.4),k=(a:number,b:number)=>Math.round(a+(b-a)*t);return `rgb(${k(111,185)} ${k(168,214)} ${k(220,180)})`}
export const lesson:Lesson={id:'chem-7',eyebrow:'Class 10 Science · Chemical reactions 7',title:'Displacement reactions',heading:'The stronger one takes the place',
  intro:'Leave iron nails in blue copper sulphate and find out where the colour and the copper went.',
  outline:['Iron nails','Displacement','More reactive metals','Balancing','NCERT questions'],done:'You can explain a displacement',steps,scene}
