import {teach,choice,number,type Frame,type Lesson} from '../LessonPlayer'
import {T,Show,Leads,Tile,during} from '../draw'
import {TakesPlace,Exchange,Tube,Written,Balance,Label,read,type Part} from './kit'

// NCERT Class 10 Science, section 1.2.4, Activity 1.10, equation 1.27, the recall of Activity 1.2, in-text question 2 on page 13, Exercises 13 and 15.
const BA='Na2SO4(aq) + BaCl2(aq) -> BaSO4(s) + 2NaCl(aq)',PB='Pb(NO3)2(aq) + 2KI(aq) -> PbI2(s) + 2KNO3(aq)'
const steps=[
  teach('mix','Activity 1.10','Mix two clear solutions',
    'एक test tube में sodium sulphate का solution लो, दूसरी में barium chloride का। दोनों साफ़ हैं।',
    'दोनों को मिलाओ। तुरंत एक सफ़ेद चीज़ बनती है जो पानी में नहीं घुलती।'),
  teach('precipitate','Precipitation','The solid that settles',
    'पानी में न घुलने वाला ऐसा solid precipitate कहलाता है। यहाँ precipitate है barium sulphate, BaSO₄.',
    'जिस reaction में precipitate बने, उसे precipitation reaction कहते हैं।'),
  teach('swap','Double displacement','Partners change places',
    'यह कैसे हुआ? Solution में compounds ions में बँटे होते हैं। Ba²⁺ और SO₄²⁻ ions मिले, और BaSO₄ बनकर नीचे बैठ गए।',
    'बचे Na⁺ और Cl⁻, यानी sodium chloride, जो solution में घुला रहता है। दोनों compounds ने अपने ions बदल लिए।',
    'Na₂SO₄ + BaCl₂ → BaSO₄ + 2NaCl. जिस reaction में reactants के बीच ions की अदला-बदली हो, वो double displacement reaction है।'),
  teach('yellow','Activity 1.2 again','The yellow solid, explained',
    'पहले lesson का पीला solid याद है? Lead nitrate और potassium iodide मिलाने पर बना था। वो precipitate है lead iodide, PbI₂.',
    'Pb(NO₃)₂ + 2KI → PbI₂ + 2KNO₃. यहाँ भी ions बदले, यानी यह भी double displacement है।'),
  teach('compare','Compare','One swap or two?',
    'Displacement में एक अकेला element किसी compound में जगह लेता है। जैसे Fe + CuSO₄.',
    'Double displacement में दोनों reactants compounds होते हैं, और दोनों अपने हिस्से बदलते हैं।'),
  choice('tell','Check','Which kind is it?','NaCl + AgNO₃ → AgCl + NaNO₃. दोनों reactants देखो।',
    'What type of reaction is this?',['Displacement','Double displacement','Decomposition'],1,
    {0:'क्या बाईं ओर कोई अकेला element है?',2:'बाईं ओर एक नहीं, दो reactants हैं।'},
    ['Na के साथ पहले कौन था, और बाद में कौन है?'],'Na और Ag ने अपने जोड़ीदार बदल लिए।'),
  choice('solid','Check','Find the precipitate','NaCl(aq) + AgNO₃(aq) → AgCl(s) + NaNO₃(aq). States ध्यान से पढ़ो।',
    'Which one is the precipitate?',['AgCl','NaNO₃','NaCl'],0,
    {1:'इसके साथ (aq) लिखा है, यानी घुला हुआ है।',2:'यह तो reactant है।'},
    ['Precipitate घुलता नहीं। उसकी state क्या लिखी होगी?'],'AgCl के साथ (s) है। वो सफ़ेद solid बनकर बैठ जाता है।'),
  number('kcl','Your turn','Balance a swap','NCERT Exercise 7(d): BaCl₂ + K₂SO₄ → BaSO₄ + KCl.',
    'What number goes in front of KCl?',2,'',
    {'1':'बाईं ओर potassium और chlorine कितने हैं?','4':'यह ज़रूरत से ज़्यादा है। बाईं ओर K फिर गिनो।'},
    ['K₂SO₄ में potassium के कितने atoms हैं?'],'बाईं ओर K 2 और Cl 2 हैं, इसलिए 2KCl.'),
  choice('example','Your turn','Pick another example','NCERT का सवाल: Activity 1.10 के अलावा एक double displacement reaction बताओ।',
    'Which one is a double displacement reaction?',['Zn + CuSO₄ → ZnSO₄ + Cu','2AgBr → 2Ag + Br₂','NaOH + HCl → NaCl + H₂O'],2,
    {0:'यहाँ zinc अकेला element है।',1:'यहाँ एक चीज़ टूट रही है।'},
    ['ऐसी equation ढूँढो जिसमें चारों चीज़ें compounds हों।'],'NaOH और HCl ने हिस्से बदले: Na को Cl मिला, और H को OH.'),
  teach('recap','Recap','What to remember',
    'Double displacement: दो compounds अपने ions की अदला-बदली करते हैं।',
    'Precipitate यानी न घुलने वाला solid। जैसे सफ़ेद BaSO₄ और पीला PbI₂.')
]
const na:Part=['Na','gold'],so4:Part=['SO₄','violet'],ba:Part=['Ba','blue'],cl:Part=['Cl','green']

function scene({id,beat,p,solved}:Frame){
  switch(id){
    case 'mix':return beat===0?<><Tube x={130} y={48} w={44} label="sodium sulphate"/><Tube x={270} y={48} w={44} label="barium chloride"/><T x={200} y={118} c="sx-mid">+</T><T x={200} y={30} c="sx-mid">both look clear</T></>:<>
      <g transform={`rotate(${66*during(p,0,.2)} 116 44)`} style={{opacity:1-during(p,.6,.8)}}><Tube x={110} y={30} w={34} h={84} level={.7*(1-during(p,.15,.6))}/></g><Tube x={220} y={64} w={52} h={138} level={.45+.25*during(p,.2,.6)} fill={p>.35?'#e9f0f5':'#cfe3f2'} solid={.4*during(p,.35,.9)} solidFill="#fff"/><Show p={during(p,.55,.85)}><Label x={264} y={166} at="start" lines={['white solid,','does not dissolve']}/></Show></>
    case 'precipitate':return <><Tube x={150} y={40} w={56} h={160} level={.75} fill="#dfeaf2" solid={.15+.2*(beat?1:p)}/><Leads a={[246,176]} b={[184,176]}/><T x={252} y={172} at="start" c="sx-mid sx-red">precipitate</T><T x={252} y={192} at="start">BaSO₄(s)</T>{beat===1&&<Show p={p*2}><T x={252} y={92} at="start" c="sx-mid">precipitation</T><T x={252} y={112} at="start" c="sx-mid">reaction</T></Show>}</>
    case 'swap':return beat<2?<><Exchange a={['Na⁺','gold']} b={['SO₄²⁻','violet']} c={['Ba²⁺','blue']} d={['Cl⁻','green']} p={beat?1:p}/>{(beat===1||p>.85)&&<><T x={297} y={150} c="sx-mid">BaSO₄</T><T x={297} y={172} c="sx-small">settles as a solid</T></>}{beat===1&&<Show p={p*2}><T x={103} y={150} c="sx-mid">NaCl</T><T x={103} y={172} c="sx-small">stays dissolved</T></Show>}<T x={200} y={226} c="sx-small">one of each ion is drawn</T></>:
      <><Exchange a={na} b={so4} c={ba} d={cl} p={p}/><Written eq={read(BA)} y={186} states/><Show p={during(p,.6,.9)}><T x={200} y={230} c="sx-mid sx-green">double displacement</T></Show></>
    case 'yellow':return beat===0?<><Tube x={150} y={40} w={56} h={160} level={.75} fill="#f6e9a4" solid={.15+.25*p} solidFill="#f0c419"/><Leads a={[246,170]} b={[184,170]}/><T x={252} y={166} at="start" c="sx-mid">PbI₂</T><T x={252} y={186} at="start">lead iodide</T></>:<><Exchange a={['Pb','blue']} b={['NO₃','violet']} c={['K','plain']} d={['I','gold']} p={p}/><Written eq={read(PB)} y={200} states/></>
    case 'compare':return <><T x={200} y={20}>displacement: one moves in</T><g transform="translate(0 -20)"><TakesPlace free={['Fe','plain']} held={['Cu','red']} group={so4} p={beat?1:p} lift={27}/></g>{beat===1&&<><T x={200} y={156}>double displacement: both change</T><g transform="translate(0 106)"><Exchange a={na} b={so4} c={ba} d={cl} p={p} lift={22}/></g></>}</>
    case 'tell':return <><Exchange a={na} b={cl} c={['Ag','plain']} d={['NO₃','blue']} p={solved?p:0}/><Written eq={read('NaCl + AgNO3 -> AgCl + NaNO3')} y={206}/></>
    case 'solid':return <><Tube x={200} y={40} w={56} h={146} level={.75} fill="#e3ecf3" solid={.3}/>{solved?<><Leads a={[300,164]} b={[234,164]}/><T x={306} y={169} at="start" c="sx-mid sx-green">AgCl</T></>:<T x={300} y={168} c="sx-mid sx-red">?</T>}<Written eq={read('NaCl(aq) + AgNO3(aq) -> AgCl(s) + NaNO3(aq)')} y={226} states/></>
    case 'kcl':return <Balance eq="BaCl2 + K2SO4 -> BaSO4 + 2KCl" solved={solved} p={p}/>
    case 'example':return solved?<><Exchange a={na} b={['OH','violet']} c={['H','plain']} d={cl} p={p}/><Written eq="NaOH + HCl → NaCl + H₂O" y={206} c="sx-green"/></>:<>{['compound + compound','compound + compound'].map((t,i)=><Tile key={i} x={200} y={74+i*92} w={250} h={46} tone={i?'green':'gold'}>{t}</Tile>)}<Leads a={[200,104]} b={[200,136]}/><T x={200} y={224} c="sx-mid sx-red">which one fits?</T></>
    case 'recap':return beat===0?<><Exchange a={['A','gold']} b={['B','violet']} c={['C','blue']} d={['D','green']} p={p}/><T x={200} y={206} c="sx-mid">AB + CD → AD + CB</T></>:<><Tube x={130} y={44} w={48} h={136} level={.75} fill="#dfeaf2" solid={.35} label="BaSO₄"/><Tube x={270} y={44} w={48} h={136} level={.75} fill="#f6e9a4" solid={.35} solidFill="#f0c419" label="PbI₂"/><T x={200} y={232}>precipitates</T></>
  }
}
export const lesson:Lesson={id:'chem-8',eyebrow:'Class 10 Science · Chemical reactions 8',title:'Double displacement reactions',heading:'Two compounds swap partners',
  intro:'Mix two clear solutions, watch a solid appear, and follow the ions as they change partners.',
  outline:['White solid','Precipitate','Swapping ions','Lead iodide','Compare'],done:'You can explain a double displacement',steps,scene}
