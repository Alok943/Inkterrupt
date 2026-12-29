import {teach,choice,number,type Frame,type Lesson} from '../LessonPlayer'
import {T,Show,Leads,Tile,during,clamp} from '../draw'
import {Rearrange,Models,Written,Beaker,Bubbles,Fumes,Thermometer,Hand,Heat,Burner,Cards,Molecule,Balance,Powder,Label,Glare,Ribbon,read,ink} from './kit'

// NCERT Class 10 Science, section 1.2.1, Activity 1.4, equations 1.13 to 1.18, and in-text question 1 on page 10.
const LIME='CaO(s) + H2O(l) -> Ca(OH)2(aq)',WASH='Ca(OH)2(aq) + CO2(g) -> CaCO3(s) + H2O(l)',COAL='C(s) + O2(g) -> CO2(g)',WATER='2H2(g) + O2(g) -> 2H2O(l)',GAS='CH4(g) + 2O2(g) -> CO2(g) + 2H2O(g)'
const steps=[
  teach('bonds','Types of reactions','What really happens to atoms',
    'Reaction में एक element के atoms दूसरे element के atoms नहीं बन जाते। न वे गायब होते हैं, न कहीं से आते हैं।',
    'असल में atoms के बीच के bonds टूटते हैं और नए bonds बनते हैं। Bonds कैसे बदले, इसी से reactions के प्रकार बनते हैं।'),
  teach('lime','Activity 1.4','Quick lime and water',
    'एक beaker में थोड़ा calcium oxide लो, जिसे quick lime या चूना कहते हैं। इसमें धीरे-धीरे पानी डालो।',
    'Beaker को बाहर से छुओ: वो काफ़ी गर्म हो जाता है। Reaction ज़ोर से होती है, इसलिए teacher के साथ ही करना।',
    'बना है slaked lime, यानी calcium hydroxide: CaO + H₂O → Ca(OH)₂ + Heat।',
    'दो चीज़ें मिलीं और एक ही product बना। ऐसी reaction को combination reaction कहते हैं।'),
  teach('wash','Did you know','Why whitewash turns shiny',
    'दीवार की सफ़ेदी में slaked lime का solution लगाते हैं। वो हवा की carbon dioxide से धीरे-धीरे react करता है।',
    'दो-तीन दिन में दीवार पर calcium carbonate, CaCO₃, की पतली चमकदार परत बन जाती है। संगमरमर का formula भी CaCO₃ ही है।'),
  teach('more','Combination','Two more examples',
    'कोयला जलना: C + O₂ → CO₂. Carbon और oxygen मिलकर एक product बनाते हैं।',
    'पानी बनना: 2H₂ + O₂ → 2H₂O. यहाँ भी product एक ही है।',
    'Reactants elements हों या compounds, दो या ज़्यादा चीज़ें मिलकर एक product बनाएँ, तो वो combination reaction है।'),
  choice('x','Check','The whitewash question','NCERT का सवाल: substance X का solution सफ़ेदी के लिए use होता है। X पानी से react करके slaked lime बनाता है।',
    'What is X?',['Calcium carbonate, CaCO₃','Calcium oxide, CaO','Calcium chloride, CaCl₂'],1,
    {0:'यह तो दीवार पर अंत में बनने वाली परत है।',2:'सफ़ेदी में chlorine का कोई काम नहीं।'},
    ['Activity 1.4 में पानी किसमें डाला था?'],'X calcium oxide, यानी quick lime है: CaO + H₂O → Ca(OH)₂.'),
  choice('spot','Check','Spot the combination','Products गिनो।',
    'Which one is a combination reaction?',['CaCO₃ → CaO + CO₂','Zn + H₂SO₄ → ZnSO₄ + H₂','2Mg + O₂ → 2MgO'],2,
    {0:'यहाँ एक चीज़ से दो बन रही हैं।',1:'यहाँ दाईं ओर दो अलग चीज़ें हैं।'},
    ['किसमें दाईं ओर सिर्फ़ एक चीज़ है?'],'Magnesium और oxygen मिलकर सिर्फ़ MgO बनाते हैं।'),
  teach('exo','Exothermic','Reactions that give out heat',
    'Quick lime वाला beaker गर्म हुआ था। जिस reaction में products के साथ heat भी निकले, उसे exothermic reaction कहते हैं।',
    'Natural gas का जलना: CH₄ + 2O₂ → CO₂ + 2H₂O. इसी heat से चूल्हे पर खाना पकता है।',
    'सब्ज़ी के छिलकों का compost बनना भी exothermic है। इसलिए खाद का ढेर अंदर से गर्म रहता है।'),
  teach('respire','Exothermic','The slow fire inside you',
    'चावल, आलू और रोटी में carbohydrates होते हैं। Digestion में ये टूटकर glucose बनते हैं।',
    'Cells में glucose oxygen से जुड़ता है: C₆H₁₂O₆ + 6O₂ → 6CO₂ + 6H₂O + energy। इसे respiration कहते हैं।'),
  choice('why-exo','Check','Is respiration exothermic?','NCERT Exercise 10 का सवाल।',
    'Why is respiration called an exothermic reaction?',['It uses up oxygen','It makes carbon dioxide','It releases energy'],2,
    {0:'Oxygen लगती है, पर exothermic का मतलब कुछ और है।',1:'CO₂ बनती है, पर नाम इस वजह से नहीं है।'},
    ['Exothermic शब्द किस चीज़ के बाहर निकलने के लिए है?'],'Glucose और oxygen की reaction में energy निकलती है, जो शरीर को चलाती है।'),
  choice('mg','Check','Magnesium again','Magnesium चमकदार flame और गर्मी के साथ जलकर सिर्फ़ magnesium oxide बनाता है।',
    'What type of reaction is it?',['Combination and exothermic','Combination, but it takes in heat','Not a combination reaction'],0,
    {1:'जलते magnesium के पास heat आती है या जाती है?',2:'Products गिनो: कितने हैं?'},
    ['दो सवाल पूछो: products कितने, और heat किस तरफ़?'],'एक ही product बना, और heat निकली।'),
  number('ch4','Your turn','Balance the kitchen flame','CH₄ + O₂ → CO₂ + 2H₂O को balance करो।',
    'What number goes in front of O₂?',2,'',
    {'4':'4 atoms चाहिए, पर हर O₂ में दो atoms हैं।','3':'दाईं ओर oxygen फिर गिनो: CO₂ में कितने, 2H₂O में कितने?','1':'तब बाईं ओर सिर्फ़ 2 oxygen atoms होंगे।'},
    ['दाईं ओर कुल oxygen atoms गिनो।'],'दाईं ओर 2 + 2 = 4 oxygen atoms हैं, यानी 2O₂.'),
  teach('recap','Recap','What to remember',
    'Combination: दो या ज़्यादा चीज़ें मिलकर एक product।',
    'Exothermic: heat बाहर निकलती है। जैसे चूना और पानी, gas का जलना, और respiration।')
]
/** Two tiles slide together and become one. */
const Join=({a,b,c,p}:{a:string,b:string,c:string,p:number})=>{const e=during(p,.15,.55)
  return <><T x={200} y={48} c="sx-mid">two reactants, one product</T>{e<1?<><Tile x={96+60*e} y={120} w={92} h={52} tone="gold" c="sx-big">{a}</Tile><Tile x={304-60*e} y={120} w={92} h={52} tone="blue" c="sx-big">{b}</Tile></>:<Tile x={200} y={120} w={170} h={60} tone="green" c="sx-big">{c}</Tile>}
    <Show p={during(p,.6,.9)}><T x={200} y={204} c="sx-big sx-green">combination reaction</T></Show></>}
const LimeBeaker=({p,hot}:{p:number,hot:boolean})=><Beaker x={170} y={84} w={110} h={96} level={.2+.35*p} fill="#e6edf0"><Powder x={170} y={180} fill="#fff" w={46}/>{hot&&<Bubbles x={170} y={172} w={86} h={38} n={11}/>}</Beaker>

function scene({id,beat,p,solved}:Frame){
  switch(id){
    case 'bonds':return beat===0?<><Rearrange eq={read(WATER)} p={0}/><T x={200} y={250} c="sx-small">H stays H, O stays O</T></>:<Rearrange eq={read(WATER)} p={p}/>
    case 'lime':return beat===3?<Join a="CaO" b="H₂O" c="Ca(OH)₂" p={p}/>:<>
      <LimeBeaker p={beat?1:p} hot={beat>0}/>{beat===0&&<><path d={`M96 34L128 62L120 70L88 44Z`} fill="#cfe3f2" {...ink}/><path d={`M126 66Q150 74 152 ${90+60*p}`} fill="none" stroke="#7fa0c8" strokeWidth="5" strokeLinecap="round"/><T x={74} y={78}>water</T><T x={170} y={210}>calcium oxide, quick lime</T></>}
      {beat===1&&<><Hand x={228} y={142}/><Heat x={170} y={72} p={p*2}/><Fumes x={170} y={78} tone="#a9c6e4"/><Thermometer x={336} y={56} t={.2+.75*clamp(p*1.3)} h={70}/><T x={264} y={186} c="sx-red">hot</T></>}
      {beat===2&&<><Show p={p*2}><Written eq="CaO + H₂O → Ca(OH)₂ + Heat" y={46}/></Show><T x={170} y={210}>calcium hydroxide, slaked lime</T><Heat x={260} y={150}/></>}</>
    case 'wash':return <><rect x="70" y="40" width="190" height="136" rx="4" fill={beat?'#fdfdfb':'#e9e3d2'} {...ink}/>{[0,1,2].map(r=><path key={r} d={`M70 ${74+r*34}H260`} stroke="#d8ceb7" strokeWidth="1.5" style={{opacity:beat?.25:1}}/>)}
      {beat===0?<><rect x="70" y="40" width={190*p} height="136" fill="#f8f7f0" style={{opacity:.9}}/><g transform={`translate(${70+190*p} 108)`}><rect x="-9" y="-26" width="18" height="52" rx="4" fill="#c9a26a" {...ink}/><path d="M9 0h30" {...ink}/></g><T x={165} y={200}>slaked lime on the wall</T><Molecule f="CO2" x={342} y={154}/><T x={342} y={182} c="sx-small">from the air</T><Leads a={[312,154]} b={[270,154]}/></>:
      <><path d="M96 164L200 60M128 168L236 62" stroke="#e8eef6" strokeWidth="8" style={{opacity:p}}/><T x={320} y={90}>2 to 3 days</T><Written eq={read(WASH)} y={214} states/><T x={200} y={240} c="sx-green">shiny layer: CaCO₃</T></>}</>
    case 'more':return beat<2?<><Models eq={read((beat?WATER:COAL).replace(/\((s|l|g)\)/g,''))} p={p}/><Written eq={read(beat?WATER:COAL)} y={212} states/></>:<Rearrange eq={read('C + O2 -> CO2')} p={p}/>
    case 'x':return <><Beaker x={130} y={76} w={90} h={80} level={.5}/><Powder x={130} y={156} w={34}/><T x={130} y={182}>X + water</T><Leads a={[190,120]} b={[232,120]}/><rect x="250" y="68" width="100" height="90" rx="4" fill="#f8f7f0" {...ink}/><T x={300} y={182}>whitewash</T>{solved&&<T x={200} y={228} c="sx-mid sx-green">X = CaO, quick lime</T>}</>
    case 'spot':return !solved?<>{['CaCO₃ → CaO + CO₂','Zn + H₂SO₄ → ZnSO₄ + H₂','2Mg + O₂ → 2MgO'].map((t,i)=><Tile key={t} x={200} y={62+i*66} w={300} h={48} tone={(['blue','violet','gold'] as const)[i]}>{t}</Tile>)}</>:<Cards items={[{name:'1 → 2',note:'calcium carbonate',tone:'blue',art:<text/>},{name:'2 → 2',note:'zinc and acid',tone:'violet',art:<text/>},{name:'2 → 1',note:'magnesium',tone:'green',art:<text/>}].map((c,i)=>({...c,tone:c.tone as 'blue',art:<>{(i===0?[0]:[-14,14]).map(d=><circle key={d} cx={d} cy="-24" r="10" fill="#fbe7b8" {...ink}/>)}<path d="M0-8V6M-5 1L0 7L5 1" className="sx-line"/>{(i===2?[0]:[-14,14]).map(d=><circle key={d} cx={d} cy="20" r="10" fill="#d2e8e3" {...ink}/>)}</>}))} y={120} h={150}/>
    case 'exo':return beat===0?<><LimeBeaker p={1} hot/><Heat x={170} y={74}/><Leads a={[236,130]} b={[300,130]} p={p*2}/><T x={306} y={135} at="start" c="sx-mid sx-red">heat out</T><T x={200} y={222} c="sx-mid">exothermic</T></>:
      beat===1?<><path d="M110 150H290M130 150V178M270 150V178" className="sx-line" style={{strokeWidth:5}}/>{[150,175,200,225,250].map(x=><path key={x} className="cx-flicker" d={`M${x-8} 148C${x-12} 134 ${x-1} 130 ${x} 116C${x+3} 130 ${x+12} 134 ${x+8} 148Z`} fill="#5b8fd0"/>)}<path d="M132 70H268V96Q266 112 248 112H152Q134 112 132 96Z" fill="#cbd4e0" {...ink}/><Fumes x={200} y={64} tone="#a9c6e4"/><T x={330} y={138}>natural gas</T><Written eq={read(GAS)} y={222} states/></>:
      <><path d="M70 170Q120 74 200 78T330 170Z" fill="#8a6a45" {...ink}/>{[[130,130],[170,104],[214,120],[256,136],[190,150],[150,156],[284,158]].map(([x,y],i)=><path key={i} d={`M${x-10} ${y}q10-12 20 0q-10 10-20 0Z`} fill={i%2?'#8fc08a':'#d79e37'} {...ink}/>)}<Heat x={200} y={70}/><Thermometer x={350} y={70} t={.3+.5*p} h={80}/><T x={200} y={200} c="sx-mid">compost heap: warm inside</T></>
    case 'respire':return beat===0?<Cards p={p} items={[{name:'food',note:'carbohydrates',tone:'gold',art:<><ellipse cy="-4" rx="32" ry="16" fill="#fff" {...ink}/><path d="M-20-6q20-20 40 0Z" fill="#f4ecc4" {...ink}/></>},{name:'digestion',note:'broken down',tone:'red',art:<path d="M4-30C20-26 24 6 0 10C-20 12-20-4-6-6C4-8 0-22 4-30Z" fill="#e4a0a0" {...ink}/>},{name:'glucose',note:'C₆H₁₂O₆',tone:'green',art:<path d="M-18-6L-9-22H9L18-6L9 10H-9Z" fill="#fff" {...ink}/>}]}/>:
      <><path d="M60 128C60 70 130 50 200 54S344 80 342 132S270 206 196 204S60 186 60 128Z" fill="#fbe9dc" {...ink}/><circle cx="256" cy="156" r="20" fill="#d6a7c4" {...ink}/><T x={132} y={98}>glucose</T><T x={132} y={126}>+ oxygen</T><Leads a={[172,108]} b={[216,108]} p={p*2}/><Show p={during(p,.35,.7)}><T x={274} y={92}>CO₂ + water</T><T x={274} y={118} c="sx-mid sx-red">+ energy</T></Show><T x={200} y={30}>inside a cell</T><Written eq="C₆H₁₂O₆ + 6O₂ → 6CO₂ + 6H₂O + energy" y={236}/></>
    case 'why-exo':return <><path d="M60 128C60 70 130 50 200 54S344 80 342 132S270 206 196 204S60 186 60 128Z" fill="#fbe9dc" {...ink}/><T x={200} y={112} c="sx-mid">glucose + oxygen</T><T x={200} y={142} c="sx-mid">→ CO₂ + water</T>{solved&&<Show p={p*2}><T x={200} y={174} c="sx-mid sx-red">+ energy</T></Show>}<T x={200} y={236}>respiration in a cell</T></>
    case 'mg':return <><Glare x={150} y={104}/><Ribbon x={136} y={106}/><Heat x={236} y={110}/><Written eq={read('2Mg + O2 -> 2MgO')} y={208}/>{solved&&<Label x={316} y={96} lines={['1 product','heat out']} c="sx-green"/>}</>
    case 'ch4':return solved?<Balance eq="CH4 + 2O2 -> CO2 + 2H2O" solved p={p}/>:<><Models eq={read('CH4 + O2 -> CO2 + 2H2O')} y={96} labelY={170}/><Burner x={200} y={206}/></>
    case 'recap':return beat===0?<Rearrange eq={read('C + O2 -> CO2')} p={p}/>:<><LimeBeaker p={1} hot/><Heat x={170} y={74}/><Label x={246} y={104} at="start" lines={['lime and water','burning gas','respiration']}/><T x={200} y={222} c="sx-mid sx-red">exothermic: heat comes out</T></>
  }
}
export const lesson:Lesson={id:'chem-5',eyebrow:'Class 10 Science · Chemical reactions 5',title:'Combination reactions',heading:'Many things become one',
  intro:'Add water to quick lime and feel the heat, then see which everyday reactions give out energy.',
  outline:['Bonds break and form','Quick lime','Combination','Exothermic','Respiration'],done:'You can spot a combination reaction',steps,scene}
