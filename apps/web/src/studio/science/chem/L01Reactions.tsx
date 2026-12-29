import {teach,choice,type Frame,type Lesson} from '../LessonPlayer'
import {T,Show,Leads,during,clamp} from '../draw'
import {Cards,Flask,Tube,Bubbles,Ribbon,Glare,Powder,Thermometer,Burner,Fumes,Label,ink} from './kit'

// NCERT Class 10 Science, Chapter 1: opening section and Activities 1.1 to 1.3.
const steps=[
  teach('daily','Start here','Six changes you have seen',
    'गर्मी में बाहर रखा दूध खट्टा हो जाता है। नमी में पड़े लोहे के तवे पर भूरी परत चढ़ जाती है। अंगूर ferment हो जाते हैं।',
    'खाना पकता है, फिर हमारे शरीर में पचता है। हम respire भी करते हैं, यानी शरीर खाने से energy निकालता है।',
    'इन सबमें शुरू वाली चीज़ का nature और identity बदल गई। ऐसे chemical change में एक chemical reaction हुई होती है।'),
  choice('which','Check','Physical or chemical?','Physical change में चीज़ वही रहती है, बस रूप बदलता है। Chemical change में नई चीज़ बनती है।',
    'Which of these is a chemical change?',['Ice melting','Paper burning','Glass breaking'],1,
    {0:'बर्फ़ पिघलकर भी पानी ही है। सिर्फ़ state बदली।',2:'टुकड़े भी काँच ही हैं। नई चीज़ नहीं बनी।'},
    ['किसमें अंत में एक नई चीज़ मिलती है?'],'जलने पर paper से राख और gases बनती हैं। ये नई चीज़ें हैं।'),
  teach('magnesium','Activity 1.1','Burning magnesium ribbon',
    'पहले magnesium ribbon को sandpaper से रगड़कर साफ़ करते हैं। Magnesium हवा से react करके अपने ऊपर एक परत बना लेता है, और वो परत जलने में रुकावट डालती है।',
    'Ribbon को tongs से पकड़कर जलाओ। यह बहुत चमकदार सफ़ेद flame से जलती है। यह सिर्फ़ teacher के साथ करना, और flame को सीधे मत देखना।',
    'अंत में सफ़ेद powder बचता है। यह magnesium oxide है। Magnesium ने हवा की oxygen से react किया।'),
  choice('clean','Check','Why rub the ribbon first?','NCERT का सवाल: जलाने से पहले magnesium ribbon को साफ़ क्यों करते हैं?',
    'Why is the ribbon cleaned with sandpaper?',['To make it thinner','To warm it up','To remove the layer on its surface'],2,
    {0:'पतला करना मक़सद नहीं है। सोचो, हवा में रखी ribbon के ऊपर क्या जम जाता है।',1:'गर्मी तो flame से मिलेगी।'},
    ['हवा में रखा magnesium ऊपर से कैसा हो जाता है?'],'ऊपर जमी परत हटने पर साफ़ magnesium सीधे oxygen से मिलता है और आसानी से जलता है।'),
  teach('lead','Activity 1.2','Two clear solutions, one yellow solid',
    'एक test tube में lead nitrate का solution लो। यह पानी जैसा साफ़ दिखता है। इसमें potassium iodide का solution डालो, वो भी साफ़ है।',
    'मिलाते ही चमकीला पीला solid बन जाता है। रंग बदला, और एक नई चीज़ बनी। Lead के compounds ज़हरीले हैं, इन्हें छूना नहीं।'),
  teach('zinc','Activity 1.3','Zinc in dilute acid',
    'Flask में zinc के दाने लो, और dilute hydrochloric या sulphuric acid डालो। दानों के चारों ओर bubbles बनने लगते हैं। यह hydrogen gas है।',
    'Flask को बाहर से छुओ: वो गर्म हो गया है। यानी reaction में gas भी निकली, और temperature भी बदला। Acid को हमेशा सावधानी से पकड़ना।'),
  teach('signs','How we know','Four signs of a reaction',
    'तीनों activities से चार निशानियाँ मिलती हैं। पहली, state में बदलाव। दूसरी, colour में बदलाव।',
    'तीसरी, gas का निकलना। चौथी, temperature में बदलाव। इनमें से कोई भी दिखे, तो समझो reaction हुई हो सकती है।'),
  choice('sign-lead','Check','Read the sign','Lead nitrate और potassium iodide वाली activity याद करो।',
    'Which sign did you see there?',['A gas came out','The colour changed','The tube glowed'],1,
    {0:'वहाँ bubbles नहीं बने थे। वो zinc वाली activity थी।',2:'Test tube में रोशनी नहीं हुई। रोशनी magnesium से निकली थी।'},
    ['दोनों solutions साफ़ थे। मिलने के बाद क्या दिखा?'],'साफ़ solutions से पीला solid बना, यानी colour बदला।'),
  choice('sign-zinc','Check','Two signs at once','अब zinc और acid वाला flask सोचो।',
    'Which two signs did the flask show?',['Gas and temperature change','Colour change and light','Only a change of colour'],0,
    {1:'Flask में चमक या नया रंग मुख्य बात नहीं थी। छूने पर क्या लगा था?',2:'दो निशानियाँ थीं: एक आँख से दिखी, एक हाथ से महसूस हुई।'},
    ['दानों के पास क्या उठ रहा था, और flask छूने पर कैसा लगा?'],'Hydrogen के bubbles निकले और flask गर्म हुआ।'),
  teach('recap','Recap','What to remember',
    'Chemical reaction में चीज़ का nature और identity बदलती है, और नई चीज़ बनती है।',
    'निशानियाँ चार हैं: state, colour, gas और temperature। अगले lesson में reaction को छोटे रूप में लिखना सीखेंगे।')
]

const Milk=()=><g><path d="M-14-24H14L11 22H-11Z" fill="#eef4fa" {...ink}/><path d="M-12.5-8H12.500L11 22H-11Z" fill="#fff" {...ink}/><circle cx="-4" cy="4" r="3" fill="#e6dcc4"/><circle cx="4" cy="12" r="3.5" fill="#e6dcc4"/></g>
const Tawa=()=><g><path d="M14 4L36-12" stroke="#565e6c" strokeWidth="6" strokeLinecap="round"/><ellipse cx="-4" cy="4" rx="24" ry="14" fill="#565e6c" {...ink}/><path d="M-20 4q6-8 14-3t10-2 6 6-10 5-20-6Z" fill="#a5562b"/></g>
const Grapes=()=><g>{[[-10,-8],[0,-8],[10,-8],[-5,2],[5,2],[0,12]].map(([x,y])=><circle key={x+'-'+y} cx={x} cy={y} r="6.5" fill="#8a6bb5" {...ink}/>)}<path d="M0-15q2-9 10-10" fill="none" stroke="#5c8a4a" strokeWidth="3"/></g>
const Pot=()=><g><path d="M-22-8H22V8Q22 18 12 18H-12Q-22 18-22 8Z" fill="#cbd4e0" {...ink}/><path d="M-26-8H26M-22 0h-7M22 0h7" {...ink}/><path d="M-8-16q-4-5 0-10M8-16q-4-5 0-10" fill="none" stroke="#8b93a3" strokeWidth="2.5"/></g>
const Body=({part}:{part:'stomach'|'lungs'})=><g><circle cy="-22" r="8" fill="#f2c79c" {...ink}/><path d="M-20 24V0Q-20-12-8-12H8Q20-12 20 0V24Z" fill="#dce5f3" {...ink}/>
  {part==='stomach'?<path d="M2-4C10-2 12 12 0 14C-10 15-10 8-3 7C2 6 0 0 2-4Z" fill="#e4695a" {...ink}/>:<path d="M-3-6C-14-4-14 12-11 13Q-4 14-3 8ZM3-6C14-4 14 12 11 13Q4 14 3 8Z" fill="#e4a0a0" {...ink}/>}</g>
const SIX=[['milk turns sour',Milk],['iron rusts',Tawa],['grapes ferment',Grapes],['food cooks',Pot],['food digests',()=><Body part="stomach"/>],['we respire',()=><Body part="lungs"/>]] as const

/** The four signs, each with the picture it was seen in. */
const Signs=({shown,p}:{shown:number,p:number})=><>{([['change in state','solution to solid'],['change in colour','clear to yellow'],['a gas comes out','bubbles in acid'],['temperature changes','flask turns warm']] as const).map(([name,note],i)=>{
  const x=104+i%2*192,y=68+Math.floor(i/2)*126,seen=i<shown-2?1:i<shown?during(p,(i%2)*.4,(i%2)*.4+.3):0
  return <Show key={name} p={i===0?1:seen}><rect x={x-92} y={y-54} width="184" height="112" rx="12" className="sx-box" style={{fill:'#fffdf6'}}/>
    <g transform={`translate(${x-54} ${y-36}) scale(.62)`}>{i===0?<Tube x={0} y={0} fill="#f4ecc4" solid={.3} solidFill="#f0c419"/>:i===1?<><Tube x={-24} y={0}/><Tube x={24} y={0} fill="#f0d050"/></>:i===2?<><Tube x={0} y={0}/><Bubbles x={0} y={104} w={22} h={52}/></>:<Thermometer x={0} y={6} t={.35+.6*clamp(p*1.4)}/>}</g>
    <Label x={x+30} y={y-2} lines={name.split(/ (?=\S+$)/)}/><T x={x} y={y+50} c="sx-small">{note}</T></Show>})}</>

function scene({id,beat,p,solved}:Frame){
  switch(id){
    case 'daily':return beat<2?<>{SIX.map(([name,Art],i)=>{const x=72+i%3*128,y=70+Math.floor(i/3)*118,on=i<3?(beat?1:i===0?1:during(p,i*.3,i*.3+.25)):beat?during(p,(i-3)*.3,(i-3)*.3+.25):0
      return <Show key={name} p={on}><g transform={`translate(${x} ${y}) scale(1.25)`}><Art/></g><T x={x} y={y+52} c="sx-small">{name}</T></Show>})}</>:<>
      <g transform="translate(96 104) scale(2)"><Milk/></g><T x={96} y={180}>milk</T><Leads a={[150,104]} b={[250,104]} p={p*2}/><T x={200} y={90} c="sx-green">reaction</T>
      <Show p={during(p,.4,.8)}><path d="M260 92H348Q344 136 304 138Q264 136 260 92Z" fill="#fff" {...ink}/><path d="M262 94q14-14 28-4t26-4 30 8Z" fill="#fbf6e6" {...ink}/><T x={304} y={180}>curd: a new substance</T></Show></>
    case 'which':return <Cards items={[
      {name:'ice melting',note:solved?'still water':undefined,tone:'blue',art:<><rect x="-20" y="-24" width="28" height="26" rx="4" fill="#dcedf8" {...ink}/><path d="M-30 16q30-16 60 0Z" fill="#a9c6e4"/></>},
      {name:'paper burning',note:solved?'ash and gases: new':undefined,tone:solved?'green':'gold',art:<><path d="M-18-22H12L18 18H-20Z" fill="#fff" {...ink}/><path className="cx-flicker" d="M6 18C-6 8 8-4 10-20C22-8 28 6 18 18Z" fill="#f5a63c" {...ink}/></>},
      {name:'glass breaking',note:solved?'still glass':undefined,tone:'violet',art:<path d="M-22-20L-4-22L-8 2L-24 6ZM2-20L20-16L16 4L-2 2ZM-14 10L4 8L10 22L-12 20Z" fill="#dcedf8" {...ink}/>}]}/>
    case 'magnesium':return beat===0?<><Ribbon x={210} y={120}/><g transform={`translate(${200+Math.sin(p*14)*16} 104)`}><rect x="-6" y="-8" width="52" height="16" rx="3" fill="#c9a26a" {...ink}/><path d="M-4 9h48" stroke="#8c6a3a" strokeWidth="2" strokeDasharray="2 3"/></g>
        <T x={222} y={80}>sandpaper</T><T x={108} y={148} c="sx-small">tongs</T><Show p={during(p,.5,.9)}><T x={200} y={204} c="sx-mid sx-green">clean, shiny magnesium</T></Show></>:
      beat===1?<><Burner x={236} y={190}/><Glare x={228} y={118} p={during(p,.25,.5)}/><Ribbon x={210} y={120}/><T x={320} y={96} c="sx-mid">white glare</T><T x={90} y={240} c="sx-red">do not look straight at it</T></>:
      <><Ribbon x={190} y={72} burnt={.8}/><path d="M130 196H290Q276 224 210 225Q144 224 130 196Z" fill="#e3eef6" {...ink}/><Show p={p*2}><Powder x={210} y={197} w={42}/></Show><T x={306} y={196} at="start" c="sx-small">watch glass</T>
        <Show p={during(p,.4,.8)}><T x={210} y={158} c="sx-mid">white powder: magnesium oxide</T></Show></>
    case 'clean':return <><g>{[0,1].map(k=><g key={k}><rect x={k?232:44} y="106" width="124" height="22" rx="4" fill="#b7c1cd" {...ink}/>{(k===0)&&<path d="M44 107q14-10 30-3q16-9 32-1q14-8 30 0q16-7 32 4Z" fill="#8f8671" {...ink}/>}</g>)}</g>
      <T x={106} y={156}>before rubbing</T><T x={294} y={156}>after rubbing</T><Leads a={[180,117]} b={[222,117]}/>{solved?<Show p={p*2}><T x={106} y={84} c="sx-red">dull layer</T><T x={294} y={84} c="sx-green">fresh metal</T></Show>:<T x={106} y={84} c="sx-mid sx-red">?</T>}</>
    case 'lead':return beat===0?<><Tube x={120} y={60} label="lead nitrate"/><Tube x={280} y={60} label="potassium iodide"/><T x={200} y={126} c="sx-mid">+</T><T x={200} y={36} c="sx-mid">both look clear</T></>:<>
      <Tube x={200} y={62} w={44} level={.7} fill={p>.15?'#f6e9a4':'#cfe3f2'} solid={.42*during(p,.2,.7)} solidFill="#f0c419"/><g style={{opacity:1-during(p,0,.25)}}><path d="M200 20V84" stroke="#a9c6e4" strokeWidth="6" strokeLinecap="round"/></g>
      <Show p={during(p,.4,.7)}><T x={240} y={164} at="start" c="sx-mid">yellow solid</T></Show><T x={200} y={222} c="sx-small">lead compounds are poisonous</T></>
    case 'zinc':return <><Flask x={160} y={52} fill="#dcebf4"><Bubbles x={160} y={148} w={62} h={42} n={10}/>{[-26,-10,6,20,-18,12].map((d,i)=><circle key={i} cx={160+d} cy={i>3?142:150} r="6.5" fill="#8f9fb0" {...ink}/>)}</Flask>
      <Fumes x={160} y={44} tone="#c3d6e6" w={16}/><T x={160} y={182}>zinc + dilute acid</T><T x={226} y={76} at="start">hydrogen gas</T><Leads a={[222,72]} b={[182,56]}/>
      {beat===1&&<><Thermometer x={290} y={96} t={.2+.7*clamp(p*1.4)} h={92}/><Show p={during(p,.4,.8)}><T x={314} y={148} at="start" c="sx-red">warmer</T></Show></>}</>
    case 'signs':return <Signs shown={beat?4:2} p={p}/>
    case 'sign-lead':return <><Tube x={150} y={52} w={40} label="before"/><Tube x={260} y={52} w={40} fill="#f6e9a4" solid={.35} solidFill="#f0c419" label="after"/><Leads a={[184,116]} b={[226,116]}/>{solved&&<T x={200} y={226} c="sx-mid sx-green">colour changed</T>}</>
    case 'sign-zinc':return <><Flask x={150} y={52} fill="#dcebf4"><Bubbles x={150} y={148} w={62} h={42} n={10}/>{[-22,-6,10,24].map(d=><circle key={d} cx={150+d} cy="150" r="6.5" fill="#8f9fb0" {...ink}/>)}</Flask><Thermometer x={270} y={56} t={solved?.4+.5*p:.75}/>
      {solved&&<><T x={150} y={190} c="sx-green">gas</T><T x={270} y={190} c="sx-green">temperature</T></>}</>
    case 'recap':return beat===0?<><T x={200} y={48} c="sx-mid">a reaction makes a new substance</T><Tube x={130} y={76} w={40}/><Leads a={[170,136]} b={[230,136]} p={p*2}/><Show p={during(p,.3,.7)}><Tube x={270} y={76} w={40} fill="#f6e9a4" solid={.35} solidFill="#f0c419"/></Show></>:<Signs shown={4} p={1}/>
  }
}
export const lesson:Lesson={id:'chem-1',eyebrow:'Class 10 Science · Chemical reactions 1',title:'What is a chemical reaction?',heading:'How do you know something new was made?',
  intro:'Start from sour milk and rusty iron, watch three experiments, and learn the four signs of a reaction.',
  outline:['Daily changes','Magnesium','Lead nitrate','Zinc and acid','Four signs'],done:'You can spot a chemical reaction',steps,scene}
