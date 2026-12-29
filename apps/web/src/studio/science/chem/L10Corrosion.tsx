import {teach,choice,type Frame,type Lesson} from '../LessonPlayer'
import {T,Show,Leads,during,clamp} from '../draw'
import {Nail,Molecule,Cards,Fumes,ink} from './kit'

// NCERT Class 10 Science, section 1.3, Exercises 18, 19 and 20.
const steps=[
  teach('rust','Corrosion','Why iron turns brown',
    'नई लोहे की चीज़ें चमकती हैं। कुछ समय बाहर रहने पर उन पर लाल-भूरा powder जम जाता है। इसे rusting कहते हैं।',
    'हवा की oxygen और नमी मिलकर iron पर असर करती हैं। यह भी oxidation ही है, बस बहुत धीमी।'),
  teach('metals','Corrosion','Silver and copper too',
    'चाँदी पर धीरे-धीरे काली परत आ जाती है, और ताँबे पर हरी।',
    'जब किसी metal पर आसपास की चीज़ें, जैसे नमी या acids, असर करके उसे ख़राब करें, तो इसे corrosion कहते हैं।'),
  teach('damage','Corrosion','A costly problem',
    'Corrosion से गाड़ियों की body, पुल, लोहे की railings और जहाज़ ख़राब होते हैं।',
    'सबसे बड़ी समस्या लोहे की है। ख़राब लोहा बदलने में हर साल बहुत सारा पैसा लगता है।'),
  choice('coat','Check','Match the colour','अलग-अलग metals पर अलग रंग की परत बनती है।',
    'Which metal gets a green coating?',['Copper','Silver','Iron'],0,
    {1:'Silver पर परत का रंग गहरा होता है, हरा नहीं।',2:'Iron की परत लाल-भूरी होती है।'},
    ['पुराने ताँबे के बर्तन या मूर्तियाँ याद करो।'],'Copper पर हरी, silver पर काली, और iron पर लाल-भूरी परत बनती है।'),
  choice('paint','Check','Why paint iron?','NCERT Exercise 18: लोहे की चीज़ों पर paint क्यों करते हैं?',
    'How does paint protect iron?',['It makes iron heavier','It changes iron into steel','It keeps air and moisture away'],2,
    {0:'वज़न से rusting नहीं रुकती।',1:'Paint सिर्फ़ ऊपर रहता है, metal को नहीं बदलता।'},
    ['Rusting को किन दो चीज़ों की ज़रूरत है?'],'Paint की परत oxygen और नमी को लोहे तक पहुँचने नहीं देती।'),
  teach('rancid','Rancidity','When oily food goes bad',
    'पुराने चिप्स या नमकीन कभी सूँघे हैं? गंध और स्वाद दोनों अजीब हो जाते हैं।',
    'खाने के fats और oils oxygen से oxidise हो जाते हैं। इससे गंध और स्वाद बदलना rancidity कहलाता है।'),
  teach('prevent','Rancidity','Keep the oxygen away',
    'पहला तरीका: antioxidants मिलाना। ये oxidation को रोकते हैं।',
    'दूसरा: खाने को air-tight डिब्बे में रखना। हवा कम मिलेगी, तो oxidation धीमी होगी।',
    'तीसरा: चिप्स के packet में nitrogen gas भरना। Nitrogen, oxygen को बाहर रखती है।'),
  choice('nitrogen','Check','Gas in the chips packet','NCERT Exercise 19: तेल वाली चीज़ों के packet में nitrogen क्यों भरते हैं?',
    'Why is nitrogen used?',['It adds flavour','It stops the oil from being oxidised','It cooks the chips'],1,
    {0:'Nitrogen का कोई स्वाद नहीं होता।',2:'चिप्स पहले से पके होते हैं।'},
    ['Rancidity किस gas की वजह से होती है? Nitrogen भरने से वो कहाँ जाएगी?'],'Nitrogen oxygen की जगह ले लेती है, इसलिए तेल oxidise नहीं होता।'),
  choice('sort','Your turn','Corrosion or rancidity?','दोनों oxidation से होते हैं, पर अलग चीज़ों में।',
    'Which of these is rancidity?',['Old butter smells bad','A gate turns brown','A silver ring turns black'],0,
    {1:'Gate लोहे का है। यह metal की बात है।',2:'अँगूठी भी metal है।'},
    ['Rancidity metals में नहीं, किसमें होती है?'],'Butter में fat होता है, जो oxidise हुआ। बाकी दोनों corrosion हैं।'),
  teach('recap','Recap','What to remember',
    'Corrosion: metals पर हवा, नमी या acids का असर। बचाव: paint जैसी परत।',
    'Rancidity: fats और oils का oxidation। बचाव: antioxidants, air-tight डिब्बा, या nitrogen।')
]
const Railing=({coat}:{coat:number})=><g>{[0,1,2,3,4,5].map(i=><path key={i} d={`M${-70+i*28} 40V-40`} stroke="#8f9aab" strokeWidth="8" strokeLinecap="round"/>)}<path d="M-84-24H84M-84 22H84" stroke="#8f9aab" strokeWidth="8" strokeLinecap="round"/>
  <g style={{opacity:clamp(coat)}}>{[0,1,2,3,4,5].map(i=><path key={i} d={`M${-70+i*28} 40V-40`} stroke="#a5562b" strokeWidth="8" strokeLinecap="round" strokeDasharray="22 7 34 5"/>)}<path d="M-84-24H84M-84 22H84" stroke="#a5562b" strokeWidth="8" strokeLinecap="round" strokeDasharray="30 9 50 6"/></g></g>
const Ring=()=><g><circle cy="6" r="20" fill="none" stroke="#19283e" strokeWidth="11"/><circle cy="6" r="20" fill="none" stroke="#dfe4ea" strokeWidth="7"/><path d="M-8 24A20 20 0 0 0 19 12M-20 4A20 20 0 0 1-12-10" fill="none" stroke="#3c3f45" strokeWidth="7"/></g>
const Pot=()=><g><path d="M-12-26H12L9-14Q26-4 22 12Q18 26 0 26T-22 12Q-26-4-9-14Z" fill="#cf7f45" {...ink}/><path d="M-20 0Q-10-10-2 0T16-4Q24 8 16 16Q4 8-4 16T-18 14Z" fill="#6fae8f"/></g>
const Packet=({s=1,gas=false}:{s?:number,gas?:boolean})=><g transform={`scale(${s})`}><path d="M-34-50L-30-44H30L34-50V52L30 46H-30L-34 52Z" fill="#d79e37" {...ink}/><path d="M-30-44H30M-30 46H30" {...ink}/><rect x="-24" y="-30" width="48" height="24" rx="4" fill="#fffdf6" {...ink}/>{gas?<g transform="translate(0 20)"><Molecule f="N2" x={-10} y={-6} s={.62}/><Molecule f="N2" x={11} y={10} s={.62}/></g>:<path d="M-18 14q10-12 20 0t18 2q-6 16-20 14t-18-16Z" fill="#f4dd8a" {...ink}/>}</g>
const Box=()=><g><rect x="-28" y="-14" width="56" height="38" rx="5" fill="#dcedf8" {...ink}/><rect x="-32" y="-24" width="64" height="11" rx="4" fill="#3f6ea8" {...ink}/><path d="M-16 12q8-10 16 0t16 0" fill="none" stroke="#d79e37" strokeWidth="5" strokeLinecap="round"/></g>
const Butter=()=><g><path d="M-26 2L-16-14H28L20 2Z" fill="#fbe9a8" {...ink}/><path d="M-26 2H20V18H-26ZM20 2L28-14V4L20 18Z" fill="#f3d66b" {...ink}/></g>

function scene({id,beat,p,solved}:Frame){
  switch(id){
    case 'rust':return beat===0?<><g transform="translate(120 110)"><Railing coat={0}/></g><Leads a={[212,110]} b={[222,110]} p={1}/><g transform="translate(312 110) scale(.92)"><Railing coat={p*1.4}/></g><T x={120} y={186}>new: shiny</T><T x={312} y={186}>later: rusted</T></>:
      <><g><rect x="60" y="150" width="280" height="44" rx="4" fill="#aeb8c6" {...ink}/><path d="M60 151q16-12 34-5q20-10 42-2q24-10 46-1q20-9 42 0q24-10 48-1q18-6 28 4q22-6 40 5Z" fill="#a5562b" {...ink} style={{opacity:p}}/></g><T x={200} y={178} c="sx-flat">iron</T>{[90,180,300].map((x,i)=><g key={x} transform={`translate(0 ${26*clamp(p*1.5)})`}><Molecule f="O2" x={x} y={74+i%2*16}/></g>)}{[136,240,336].map((x,i)=><path key={x} d={`M${x} ${66+i*6+26*clamp(p*1.5)}q9 13 0 18q-9-5 0-18Z`} fill="#7fb0dc" {...ink}/>)}
        <T x={110} y={48}>oxygen</T><T x={270} y={48}>moisture</T><T x={200} y={228} c="sx-mid">slow oxidation</T></>
    case 'metals':return <><Cards p={beat?1:p} y={108} h={132} items={[{name:'iron',note:'red-brown',tone:'red',art:<Nail x={0} y={-36} h={62} coat={1}/>},{name:'silver',note:'black',tone:'plain',art:<Ring/>},{name:'copper',note:'green',tone:'green',art:<Pot/>}]}/>{beat===1&&<Show p={p*2}><T x={200} y={216} c="sx-big">corrosion</T><T x={200} y={242}>moisture, air and acids attack the metal</T></Show>}</>
    case 'damage':return beat===0?<Cards p={p} items={[
        {name:'car body',tone:'blue',art:<g transform="scale(1.05)"><path d="M-34 10V-2L-22-6L-14-20H12L22-6L34-2V10Z" fill="#7fa0c8" {...ink}/><circle cx="-18" cy="11" r="7" fill="#26364f"/><circle cx="18" cy="11" r="7" fill="#26364f"/><path d="M-30 4q8-8 16 0t10 4h-26Z" fill="#a5562b"/></g>},
        {name:'bridge',tone:'gold',art:<><path d="M-40 6H40M-34 6L-18-20H18L34 6M-18-20L-8 6L4-20L16 6L18-20" fill="none" stroke="#8a5a3c" strokeWidth="4" strokeLinejoin="round"/><path d="M-32 8V22M32 8V22" {...ink}/></>},
        {name:'ship',tone:'violet',art:<><path d="M-36 0H36L26 20H-26Z" fill="#a5562b" {...ink}/><path d="M-16 0V-14H12V0M-6-14V-26H4V-14" fill="#fff" {...ink}/></>}]}/>:
      <><g transform="translate(130 104)"><Railing coat={1}/></g><Leads a={[226,104]} b={[250,104]}/>{[0,1,2,3,4].map(i=><Show key={i} p={i?during(p,i*.15,i*.15+.15):1}><ellipse cx="316" cy={146-i*13} rx="34" ry="11" fill="#f3c65e" {...ink}/></Show>)}<T x={316} y={186}>repair cost</T><T x={130} y={186}>damaged iron</T><T x={200} y={230} c="sx-mid">a big loss every year</T></>
    case 'coat':return <Cards items={[{name:solved?'green: copper':'green',tone:'green',art:<path d="M-28-20H28V16H-28Z" fill="#6fae8f" {...ink}/>},{name:solved?'black: silver':'black',tone:'plain',art:<path d="M-28-20H28V16H-28Z" fill="#3c3f45" {...ink}/>},{name:solved?'brown: iron':'red-brown',tone:'red',art:<path d="M-28-20H28V16H-28Z" fill="#a5562b" {...ink}/>}]}/>
    case 'paint':return <><rect x="70" y="136" width="260" height="50" rx="3" fill="#aeb8c6" {...ink}/><T x={200} y={167} c="sx-flat">iron</T>{solved?<><rect x="70" y="120" width={260*clamp(p*2)} height="16" fill="#3f8f6d" {...ink}/><T x={200} y={220} c="sx-mid sx-green">paint blocks both</T></>:<path d="M70 137q22-12 50-4q24-11 52-1q26-9 54 0q26-10 52 0q26-8 52 5Z" fill="#a5562b" {...ink}/>}
      <Molecule f="O2" x={120} y={62}/><path d="M280 50q10 15 0 21q-10-6 0-21Z" fill="#7fb0dc" {...ink}/><T x={120} y={40}>oxygen</T><T x={280} y={40}>moisture</T><Leads a={[120,80]} b={[120,108]}/><Leads a={[280,80]} b={[280,108]}/></>
    case 'rancid':return beat===0?<><g transform="translate(150 122)"><Packet s={1.35}/></g><Fumes x={150} y={52} tone="#8fa05a" w={34}/><T x={286} y={104} c="sx-mid">bad smell</T><T x={286} y={130} c="sx-mid">odd taste</T></>:
      <><path d="M130 90C176 90 188 116 188 134S172 178 130 178 72 156 72 134 84 90 130 90Z" fill="#f3d66b" {...ink}/><T x={130} y={138} c="sx-mid sx-flat">fat or oil</T>{[0,1,2].map(i=>{const t=clamp(p*1.6-i*.2);return <Molecule key={i} f="O2" x={300-90*t} y={96+i*38}/>})}<T x={306} y={60}>oxygen</T><T x={200} y={222} c="sx-big">oxidised: rancid</T></>
    case 'prevent':return <Cards p={1} items={[['antioxidants','slow oxidation',<g key="a"><path d="M-14-20H14V-12H-14ZM-18-12H18V22H-18Z" fill="#fff" {...ink}/><rect x="-18" y="-2" width="36" height="14" fill="#8fc08a" {...ink}/></g>],['air-tight box','less air',<Box key="b"/>],['nitrogen','oxygen kept out',<Packet key="c" s={.56} gas/>]].map(([name,note,art],i)=>({name:name as string,note:note as string,art:i<=beat?art:<T x={0} y={4} c="sx-mid">{i+1}</T>,tone:i===beat?'green' as const:'plain' as const}))}/>
    case 'nitrogen':return <><g transform="translate(150 120)"><Packet s={1.6} gas/></g><T x={150} y={226} c="sx-small">N₂ inside the packet</T><Molecule f="O2" x={318} y={96} s={1.2}/><T x={318} y={132}>oxygen</T>{solved?<T x={318} y={166} c="sx-mid sx-green">kept out</T>:<T x={318} y={168} c="sx-mid sx-red">?</T>}</>
    case 'sort':return <Cards items={[{name:'old butter',note:solved?'rancidity':undefined,tone:solved?'green':'gold',art:<Butter/>},{name:'brown gate',note:solved?'corrosion':undefined,tone:'red',art:<g transform="scale(.4)"><Railing coat={1}/></g>},{name:'black ring',note:solved?'corrosion':undefined,tone:'plain',art:<Ring/>}]}/>
    case 'recap':return beat===0?<Cards p={p} items={[{name:'iron',note:'red-brown',tone:'red',art:<Nail x={0} y={-36} h={62} coat={1}/>},{name:'silver',note:'black',tone:'plain',art:<Ring/>},{name:'copper',note:'green',tone:'green',art:<Pot/>}]}/>:<Cards p={p} items={[{name:'fat + oxygen',note:'turns rancid',tone:'gold',art:<Butter/>},{name:'air-tight',note:'less air',tone:'blue',art:<Box/>},{name:'nitrogen',note:'no oxygen',tone:'green',art:<Packet s={.56} gas/>}]}/>
  }
}
export const lesson:Lesson={id:'chem-10',eyebrow:'Class 10 Science · Chemical reactions 10',title:'Corrosion and rancidity',heading:'What oxygen does to everyday things',
  intro:'See why iron rusts and chips go stale, and how to slow both down.',
  outline:['Rusting','Silver and copper','Paint','Rancidity','Nitrogen'],done:'You can explain rust and rancid food',steps,scene}
