import {teach,choice,number,play,type Frame,type Lesson} from '../LessonPlayer'
import {T,Show,Leads,Tile,during} from '../draw'
import {Rearrange,Tally,Written,Boxes,Balance,Models,Molecule,Cards,isBalanced,read,line} from './kit'
import {withCoefficients} from './equation'

// NCERT Class 10 Science, section 1.1.2, Steps I to VI, with in-text questions and Exercises 4 to 6.
const FE='3Fe + 4H2O -> Fe3O4 + 4H2',ZN='Zn + H2SO4 -> ZnSO4 + H2',MG='2Mg + O2 -> 2MgO',NH='N2 + 3H2 -> 2NH3'
const same=(text:string,v:Record<string,number>)=>{
  const eq=read(text),n=eq.left.length+eq.right.length,now=withCoefficients(eq,Array.from({length:n},(_,i)=>v['abcd'[i]])),best=[...eq.left,...eq.right].map(t=>t.n)
  return {now,ok:isBalanced(now),smallest:best.every((k,i)=>k===v['abcd'[i]])}
}
const report=(text:string)=>(v:Record<string,number>)=>{const {now,ok,smallest}=same(text,v)
  return line(now)+' · '+(ok?smallest?'balanced':'balanced, now use the smallest whole numbers':'not balanced yet')}
const steps=[
  teach('mass','Why balance','Nothing is lost',
    'Class 9 का एक नियम याद करो: law of conservation of mass। Chemical reaction में mass न बनता है, न मिटता है।',
    'वजह सीधी है। Atoms वही रहते हैं, बस उनके जोड़ीदार बदलते हैं। इसलिए हर element के atoms reaction से पहले और बाद में बराबर होते हैं।',
    'इसलिए equation में भी दोनों तरफ़ हर element के atoms बराबर होने चाहिए। ऐसी equation को balanced कहते हैं।'),
  teach('zinc','Check first','Some are balanced already',
    'Zinc और sulphuric acid: Zn + H₂SO₄ → ZnSO₄ + H₂. एक-एक element गिनो।',
    'Zn 1 और 1, H 2 और 2, S 1 और 1, O 4 और 4। सब बराबर हैं, यानी यह equation पहले से balanced है।'),
  teach('front','The rule','Change the number in front, never the formula',
    'Balance करते समय formula के अंदर कुछ नहीं बदलते। 4H₂O का मतलब है पानी के 4 molecules। आगे वाले 4 को coefficient कहते हैं।',
    'छोटा number बदलोगे, तो चीज़ ही बदल जाएगी। जैसे H₂O₂ पानी नहीं, hydrogen peroxide है।'),
  number('four','Check','Count with a coefficient','आगे वाला number पूरे formula पर लगता है।',
    'How many hydrogen atoms are in 4H₂O?',8,'',
    {'4':'4 तो molecules हैं। हर molecule में hydrogen कितने हैं?','6':'4 और 2 को जोड़ना नहीं है।','2':'यह एक ही molecule का है।'},
    ['एक H₂O में कितने hydrogen हैं?','ऐसे 4 molecules हैं।'],'4 × 2 = 8 hydrogen atoms।'),
  teach('iron-a','Worked example','Iron and steam: Steps I to III',
    'गर्म लोहे पर भाप गुज़ारो: Fe + H₂O → Fe₃O₄ + H₂. Step I: हर formula के चारों ओर box बनाओ। Box के अंदर कुछ नहीं बदलना।',
    'Step II: हर element के atoms की list बनाओ। Fe 1 और 3, H 2 और 2, O 1 और 4।',
    'Step III: सबसे ज़्यादा atoms वाले compound से शुरू करो, यानी Fe₃O₄. उसमें oxygen सबसे ज़्यादा है: 4। बाईं ओर 1 है, इसलिए H₂O के आगे 4 लगाओ।'),
  teach('iron-b','Worked example','Iron and steam: Steps IV to VI',
    'Step IV: अब hydrogen देखो। 4H₂O में 8 hydrogen हैं, दाईं ओर H₂ में 2। इसलिए H₂ के आगे भी 4 लगाओ।',
    'Step V: बचा iron। दाईं ओर Fe₃O₄ में 3 हैं, इसलिए Fe के आगे 3 लगाओ।',
    'Step VI: आख़िर में सब फिर गिनो। Fe 3 और 3, H 8 और 8, O 4 और 4। Equation balanced है।',
    'इस तरीके को hit-and-trial method कहते हैं। कोशिश करते जाओ, और अंत में सबसे छोटे whole numbers रखो।'),
  play('try-mg','You balance','Balance the magnesium equation','अब पिछले lesson की skeletal equation पूरी करो। Numbers बदलो और atoms की गिनती देखो।',
    [{key:'a',label:'Mg',min:1,max:4},{key:'b',label:'O₂',min:1,max:4},{key:'c',label:'MgO',min:1,max:4}],{a:1,b:1,c:1},report(MG)),
  play('try-nh','You balance','Hydrogen and nitrogen make ammonia','Hydrogen, nitrogen से जुड़कर ammonia, NH₃, बनाती है। सबसे छोटे numbers ढूँढो।',
    [{key:'a',label:'N₂',min:1,max:4},{key:'b',label:'H₂',min:1,max:6},{key:'c',label:'NH₃',min:1,max:4}],{a:1,b:1,c:1},report(NH)),
  number('hcl','Your turn','Hydrogen and chlorine','NCERT का सवाल: hydrogen और chlorine मिलकर hydrogen chloride बनाते हैं।',
    'H₂ + Cl₂ → HCl. What number goes in front of HCl?',2,'',
    {'1':'तब दाईं ओर H और Cl एक-एक ही रहेंगे।','4':'यह तो ज़रूरत से दोगुना हो गया।'},
    ['बाईं ओर H कितने हैं, और Cl कितने?'],'बाईं ओर H 2 और Cl 2 हैं, इसलिए 2HCl.'),
  number('na','Your turn','Sodium and water','Na + H₂O → NaOH + H₂ को balance करो। दाईं ओर hydrogen दो जगह है, उसे ध्यान से गिनो।',
    'What number goes in front of Na?',2,'',
    {'1':'तब hydrogen बाईं ओर 2 और दाईं ओर 3 हो जाता है।','4':'Balanced हो सकता है, पर numbers और छोटे हो सकते हैं।','3':'दाईं ओर का hydrogen फिर गिनो, NaOH वाला भी।'},
    ['NaOH के आगे 2 रखकर देखो, फिर oxygen गिनो।','NaOH के आगे जो number है, sodium भी उतना ही चाहिए।'],'2Na + 2H₂O → 2NaOH + H₂. हर element बराबर है।'),
  number('hno','Your turn','Acid and slaked lime','HNO₃ + Ca(OH)₂ → Ca(NO₃)₂ + H₂O को balance करो। NO₃ को एक ही group मानो।',
    'What number goes in front of HNO₃?',2,'',
    {'1':'दाईं ओर NO₃ के कितने groups हैं?','3':'3 तो group के अंदर oxygen की गिनती है।'},
    ['Ca(NO₃)₂ में NO₃ groups गिनो।'],'दाईं ओर 2 NO₃ हैं, इसलिए 2HNO₃. फिर पानी भी 2: 2H₂O.'),
  number('h2s','Your turn','Burning hydrogen sulphide','H₂S हवा में जलकर पानी और SO₂ बनाती है: 2H₂S + O₂ → 2SO₂ + 2H₂O. बस oxygen बाकी है।',
    'What number goes in front of O₂?',3,'',
    {'6':'6 atoms चाहिए, पर हर O₂ में दो atoms हैं।','2':'दाईं ओर oxygen दो जगह है। पानी वाला भी गिनो।','4':'4 से 8 atoms बनेंगे। दाईं ओर फिर गिनो।'},
    ['दाईं ओर oxygen: 2SO₂ में कितने, और 2H₂O में कितने?','कुल atoms को 2 से बाँटो, क्योंकि gas O₂ है।'],'दाईं ओर 4 + 2 = 6 oxygen atoms हैं, यानी 3O₂.'),
  number('bacl','Your turn','A harder one','BaCl₂ + Al₂(SO₄)₃ → BaSO₄ + AlCl₃. SO₄ को एक group मानकर चलो।',
    'What number goes in front of BaCl₂?',3,'',
    {'2':'पहले SO₄ groups मिलाओ: बाईं ओर कितने हैं?','1':'बाईं ओर SO₄ के तीन groups हैं। Ba भी उसी हिसाब से चाहिए।','6':'6 तो chlorine atoms की गिनती है।'},
    ['Al₂(SO₄)₃ में SO₄ groups गिनो। उतने ही BaSO₄ बनेंगे।','हर BaSO₄ में एक Ba है।'],'3BaCl₂ + Al₂(SO₄)₃ → 3BaSO₄ + 2AlCl₃.'),
  choice('why','Check','Why must it balance?','NCERT Exercise 4 का सवाल।',
    'Why should a chemical equation be balanced?',['To make it look neat','Because mass is conserved','To make the reaction faster'],1,
    {0:'सिर्फ़ सुंदर दिखने की बात नहीं है।',2:'कागज़ पर numbers लिखने से reaction की speed नहीं बदलती।'},
    ['Atoms का reaction में क्या होता है?'],'Reaction में atoms न बनते हैं, न मिटते हैं, इसलिए दोनों तरफ़ mass बराबर रहता है।'),
  teach('recap','Recap','Six steps in one breath',
    'Box बनाओ, atoms की list बनाओ, सबसे बड़े compound से शुरू करो।',
    'एक-एक element बराबर करो, सिर्फ़ आगे के numbers बदलो, और अंत में सब फिर गिनो।')
]

const FE1=(a:number,b:number,c:number,d:number)=>withCoefficients(read(FE),[a,b,c,d])
/** A two-pan balance. */
const Pans=({p}:{p:number})=>{const tilt=6*(1-during(p,.1,.6))
  return <><path d="M200 74V206M150 208H250" className="sx-line" style={{strokeWidth:5}}/><g transform={`rotate(${-tilt} 200 74)`}><path d="M84 74H316" className="sx-line" style={{strokeWidth:5}}/>
    {[84,316].map(x=><path key={x} d={`M${x} 74L${x-40} 146H${x+40}Z`} fill="none" stroke="#8b93a3" strokeWidth="1.6"/>)}{[84,316].map(x=><path key={x} d={`M${x-46} 146H${x+46}Q${x+36} 162 ${x} 162T${x-46} 146Z`} fill="#d79e37" stroke="#19283e" strokeWidth="1.8"/>)}
    <Molecule f="H2" x={66} y={136} s={.8}/><Molecule f="H2" x={102} y={136} s={.8}/><Molecule f="O2" x={84} y={118} s={.8}/><Molecule f="H2O" x={302} y={134} s={.8}/><Molecule f="H2O" x={332} y={134} s={.8}/></g><circle cx="200" cy="74" r="6" className="sx-dot"/>
    <T x={84} y={196}>before</T><T x={316} y={196}>after</T><Show p={during(p,.6,.9)}><T x={200} y={242} c="sx-mid sx-green">same atoms, same mass</T></Show></>}

function scene({id,beat,p,values,solved}:Frame){
  switch(id){
    case 'mass':return beat===0?<Pans p={p}/>:beat===1?<Rearrange eq={read('2H2 + O2 -> 2H2O')} p={p}/>:<><Boxes eq={read('2H2 + O2 -> 2H2O')} y={80}/><Tally eq={read('2H2 + O2 -> 2H2O')} y={172} p={p}/></>
    case 'zinc':return <><Boxes eq={read(ZN)} y={80}/><Tally eq={read(ZN)} y={172} p={beat?p:0}/>{beat===0&&<T x={200} y={222} c="sx-mid">are both sides equal?</T>}{beat===1&&<T x={200} y={234} c="sx-mid sx-green">balanced already</T>}</>
    case 'front':return beat===0?<>{[0,1,2,3].map(i=><Show key={i} p={i?during(p,i*.2,i*.2+.15):1}><Molecule f="H2O" x={80+i*80} y={86} s={1.7}/></Show>)}<T x={200} y={168} c="sx-big">4 H₂O</T><Show p={during(p,.6,.9)}><Leads a={[128,196]} b={[172,176]}/><T x={96} y={214} c="sx-red">coefficient</T></Show></>:
      <Cards items={[{name:'4H₂O',note:'4 water molecules',tone:'green',art:<>{[[-18,-22],[18,-22],[-18,8],[18,8]].map(([x,y])=><Molecule key={x+','+y} f="H2O" x={x} y={y}/>)}</>},{name:'H₂O₂',note:'hydrogen peroxide',tone:'blue',art:<Molecule f="H2O2" x={0} y={-6} s={1.4}/>}]} p={p}/>
    case 'four':return <>{[0,1,2,3].map(i=><g key={i}><Molecule f="H2O" x={80+i*80} y={96} s={1.8}/>{solved&&<Show p={during(p,i*.2,i*.2+.2)}><T x={80+i*80} y={146} c="sx-mid sx-red">2 H</T></Show>}</g>)}<T x={200} y={204} c="sx-big">{solved?'4 × 2 = 8 H atoms':'4 H₂O'}</T></>
    case 'iron-a':return <><Boxes eq={beat===2&&p>.6?FE1(1,4,1,1):FE1(1,1,1,1)} y={80} lit={beat===2?['Fe3O4',...(p>.6?['H2O']:[])]:[]}/>{beat>0&&<Tally eq={beat===2&&p>.6?FE1(1,4,1,1):FE1(1,1,1,1)} y={172} p={beat===1?p:1}/>}
      <T x={200} y={236} c="sx-mid">{['draw a box round each formula','list the atoms',p>.6?'4 oxygen on each side':'start with Fe₃O₄, and its oxygen'][beat]}</T></>
    case 'iron-b':{const now=[p>.5?FE1(1,4,1,4):FE1(1,4,1,1),p>.5?FE1(3,4,1,4):FE1(1,4,1,4),FE1(3,4,1,4),FE1(3,4,1,4)][beat]
      return beat===3?<><Models eq={read(FE)} p={1}/><Written eq={read(FE)} y={206} c="sx-green"/><T x={200} y={236} c="sx-small">hit and trial, smallest whole numbers</T></>:
        <><Boxes eq={now} y={80} lit={[['H2'],['Fe'],[]][beat]}/><Tally eq={now} y={172} p={beat===2?p:1}/><T x={200} y={236} c={beat===2?'sx-mid sx-green':'sx-mid'}>{['balance hydrogen','balance iron','count again: balanced'][beat]}</T></>}
    case 'try-mg':case 'try-nh':{const {now,ok}=same(id==='try-mg'?MG:NH,values);return <><Models eq={now} y={84} labelY={158}/><Tally eq={now} y={194}/><T x={200} y={246} c={ok?'sx-mid sx-green':'sx-mid sx-red'}>{ok?'balanced':'not equal yet'}</T></>}
    case 'hcl':return <Balance eq="H2 + Cl2 -> 2HCl" solved={solved} p={p}/>
    case 'na':return <Balance eq="2Na + 2H2O -> 2NaOH + H2" solved={solved} p={p}/>
    case 'hno':return <Balance eq="2HNO3 + Ca(OH)2 -> Ca(NO3)2 + 2H2O" solved={solved} p={p}/>
    case 'h2s':return solved?<Balance eq="2H2S + 3O2 -> 2SO2 + 2H2O" solved p={p}/>:<><Boxes eq={read('2H2S + O2 -> 2SO2 + 2H2O')} y={86} lit={['O2']}/><Tally eq={read('2H2S + O2 -> 2SO2 + 2H2O')} y={186}/><T x={200} y={244} c="sx-mid sx-red">only oxygen is left</T></>
    case 'bacl':return <Balance eq="3BaCl2 + Al2(SO4)3 -> 3BaSO4 + 2AlCl3" solved={solved} p={p}/>
    case 'why':return solved?<Pans p={p}/>:<><Boxes eq={read(MG)} y={88}/><T x={200} y={176} c="sx-mid">why these numbers?</T></>
    case 'recap':return beat===0?<>{['box each formula','list the atoms','start with the biggest'].map((s,i)=><Show key={s} p={i?during(p,i*.3-.1,i*.3+.15):1}><Tile x={200} y={62+i*62} w={250} h={42} tone={(['blue','gold','violet'] as const)[i]}>{i+1+'. '+s}</Tile></Show>)}</>:
      <><Boxes eq={read(FE)} y={80}/><Tally eq={read(FE)} y={172} p={p}/><T x={200} y={236} c="sx-mid sx-green">balanced</T></>
  }
}
export const lesson:Lesson={id:'chem-3',eyebrow:'Class 10 Science · Chemical reactions 3',title:'Balancing equations',heading:'Make both sides match',
  intro:'See why atoms are never lost, balance iron and steam step by step, then balance equations yourself.',
  outline:['Conservation of mass','Coefficients','Six steps','Balance it yourself','NCERT questions'],done:'You can balance an equation',steps,scene}
