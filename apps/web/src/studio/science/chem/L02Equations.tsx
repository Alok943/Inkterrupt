import {teach,choice,number,type Frame,type Lesson} from '../LessonPlayer'
import {T,Show,Leads,Tile,TINT,during} from '../draw'
import {Models,Molecule,Tally,Written,Cards,Ribbon,Glare,Boxes,Label,read} from './kit'

// NCERT Class 10 Science, sections 1.1 and 1.1.1: word equations, formulae, skeletal equations.
const MG='Mg + O2 -> MgO'
const steps=[
  teach('long','Word equation','From a long sentence to one line',
    'एक reaction को पूरे वाक्य में लिखना लंबा पड़ता है: “जब magnesium ribbon oxygen में जलती है, तो magnesium oxide बनता है।”',
    'इसी बात को छोटा करो: Magnesium + Oxygen → Magnesium oxide। इसे word-equation कहते हैं।'),
  teach('sides','Word equation','Reactants, arrow, products',
    'जिन चीज़ों में बदलाव होता है, वे reactants हैं। इन्हें arrow के बाईं ओर, LHS पर, लिखते हैं।',
    'जो नई चीज़ बनती है, वो product है। इसे दाईं ओर, RHS पर, लिखते हैं।',
    'एक से ज़्यादा चीज़ें हों, तो बीच में plus लगाते हैं। Arrow की नोक product की तरफ़ होती है, यानी reaction की दिशा बताती है।'),
  choice('products','Check','Find the products','Zinc और sulphuric acid की reaction याद करो।',
    'Zinc + Sulphuric acid → Zinc sulphate + Hydrogen. What are the products?',['Zinc and sulphuric acid','Hydrogen only','Zinc sulphate and hydrogen'],2,
    {0:'ये तो arrow के बाईं ओर हैं।',1:'दाईं ओर एक से ज़्यादा नाम लिखे हैं।'},
    ['Arrow की नोक किस तरफ़ है? उस तरफ़ की हर चीज़ गिनो।'],'Arrow के दाईं ओर की दोनों चीज़ें products हैं।'),
  teach('formulae','Chemical equation','Names become formulae',
    'नामों की जगह chemical formulae लिखो, तो equation और छोटी, और ज़्यादा काम की हो जाती है।',
    'Magnesium है Mg. हवा की oxygen दो-दो atoms के जोड़ों में रहती है, इसलिए O₂. Magnesium oxide है MgO.',
    'तो equation बनी: Mg + O₂ → MgO. इसे chemical equation कहते हैं।'),
  teach('small','Chemical equation','Reading the small numbers',
    'Formula में नीचे लिखा छोटा number बताता है कि उस element के कितने atoms जुड़े हैं। H₂O में hydrogen के 2 और oxygen का 1 atom है।',
    'Bracket के बाहर का number अंदर की हर चीज़ पर लगता है। Ca(OH)₂ में oxygen भी 2 हैं और hydrogen भी 2।'),
  number('bracket','Check','Count inside a bracket','अब एक बड़ा formula। Bracket वाला नियम लगाओ।',
    'How many oxygen atoms are in one unit of Ca(NO₃)₂?',6,'',
    {'3':'यह bracket के अंदर एक group का है। बाहर वाला number भी लगाओ।','5':'दोनों numbers को जोड़ना नहीं है।','2':'2 तो groups की गिनती है।'},
    ['एक NO₃ में कितने oxygen हैं?','ऐसे कितने groups हैं? गुणा करो।'],'हर NO₃ में 3 oxygen हैं और ऐसे 2 groups हैं: 3 × 2 = 6।'),
  teach('skeletal','Skeletal equation','Count both sides',
    'अब Mg + O₂ → MgO में atoms गिनो। Magnesium दोनों तरफ़ 1 है। Oxygen बाईं ओर 2 है, दाईं ओर सिर्फ़ 1।',
    'दोनों तरफ़ atoms बराबर नहीं हैं, यानी mass भी बराबर नहीं। ऐसी equation unbalanced है। इसे skeletal chemical equation कहते हैं।'),
  choice('translate','Your turn','Translate a sentence','“Hydrogen, oxygen में जलकर पानी बनाता है।” इसे formulae में लिखना है। दोनों gases दो-दो atoms के जोड़ों में रहती हैं।',
    'Which is the correct skeletal equation?',['H + O → H₂O','H₂ + O₂ → H₂O','H₂O → H₂ + O₂'],1,
    {0:'Hydrogen और oxygen gases के formulae फिर देखो।',2:'यहाँ arrow उल्टी reaction बता रहा है।'},
    ['पहले तय करो: reactants कौन हैं, और उनकी gas का formula क्या है?'],'Reactants H₂ और O₂ बाईं ओर, product H₂O दाईं ओर।'),
  choice('is-it','Your turn','Balanced or skeletal?','H₂ + O₂ → H₂O में oxygen के atoms गिनो।',
    'What kind of equation is H₂ + O₂ → H₂O?',['Balanced','Skeletal, not balanced','A word-equation'],1,
    {0:'Hydrogen बराबर है, पर दूसरे element को भी गिनो।',2:'Word-equation में नाम होते हैं, formulae नहीं।'},
    ['Oxygen बाईं ओर कितनी है, और दाईं ओर कितनी?'],'Oxygen बाईं ओर 2 और दाईं ओर 1 है, इसलिए यह skeletal है।'),
  teach('recap','Recap','What to remember',
    'Reactants बाईं ओर, products दाईं ओर, और arrow reaction की दिशा में।',
    'Formulae वाली equation में atoms गिनो। दोनों तरफ़ बराबर न हों, तो वो skeletal है। अगले lesson में इसे balance करेंगे।')
]

/** The two sides of a word equation as labelled tiles. */
const Words=({left,right,p=1,sides=0,y=112}:{left:string[],right:string[],p?:number,sides?:number,y?:number})=>{const tall=left.length>1||right.length>1
  const col=(names:string[],x:number,tone:'gold'|'green',seen:number)=><Show p={seen}>{names.map((n,i)=>{const yy=y+(i-(names.length-1)/2)*62;return <g key={i}><Tile x={x} y={yy} w={138} h={36} tone={tone} c="">{n}</Tile>{i>0&&<T x={x} y={yy-25} c="sx-mid">+</T>}</g>})}</Show>
  return <>{col(left,90,'gold',1)}<Leads a={[172,y]} b={[228,y]} p={during(p,.15,.35)}/>{col(right,310,'green',during(p,.3,.55))}
    {sides>0&&<><T x={90} y={y-(tall?72:40)} c="sx-mid">reactants</T><T x={90} y={y+(tall?82:52)} c="sx-small">left-hand side, LHS</T></>}{sides>1&&<><T x={310} y={y-(tall?72:40)} c="sx-mid sx-green">products</T><T x={310} y={y+(tall?82:52)} c="sx-small">right-hand side, RHS</T></>}</>}

function scene({id,beat,p,solved}:Frame){
  switch(id){
    case 'long':return beat===0?<><Glare x={214} y={92} p={1}/><Ribbon x={200} y={94}/><T x={200} y={186}>When a magnesium ribbon burns in oxygen,</T><T x={200} y={208}>it changes into magnesium oxide.</T></>:<Words left={['Magnesium','Oxygen']} right={['Magnesium oxide']} p={p}/>
    case 'sides':return <><Words left={['Magnesium','Oxygen']} right={['Magnesium oxide']} sides={beat+1}/>{beat===2&&<Show p={p*2}><T x={200} y={92} c="sx-red">direction</T><circle cx="90" cy="112" r="15" fill="none" stroke={TINT.red.stroke} strokeWidth="2.5"/><T x={170} y={240} c="sx-small">plus joins the reactants</T></Show>}</>
    case 'products':return <Words left={['Zinc','Sulphuric acid']} right={['Zinc sulphate','Hydrogen']} sides={solved?2:0}/>
    case 'formulae':return beat<2?<Cards items={[{name:'Mg',note:'magnesium',tone:'blue',art:<Molecule f="Mg" x={0} y={-8} s={1.5}/>},{name:'O₂',note:'oxygen gas',tone:'red',art:<Molecule f="O2" x={0} y={-8} s={1.5}/>},{name:'MgO',note:'magnesium oxide',tone:'green',art:<Molecule f="MgO" x={0} y={-8} s={1.5}/>}]} p={beat?p:1}/>:
      <><Models eq={read(MG)} p={p}/><Written eq={read(MG)} y={212}/></>
    case 'small':return beat===0?<><Molecule f="H2O" x={118} y={112} s={3}/><T x={284} y={104} c="sx-big">H₂O</T><Show p={during(p,.3,.6)}><Label x={284} y={136} lines={['2 hydrogen atoms','1 oxygen atom']}/></Show></>:<>
      <T x={200} y={66} c="sx-big">Ca(OH)₂</T>{[0,1].map(k=><Show key={k} p={during(p,.15+k*.3,.35+k*.3)}><Leads a={[200,78]} b={[k?290:200,104]}/><Tile x={k?290:200} y={126} w={76} h={40} tone="violet">O H</Tile></Show>)}<Tile x={110} y={126} w={64} h={40} tone="gold">Ca</Tile>
      <Show p={during(p,.7,1)}><T x={200} y={196} c="sx-mid">1 Ca, 2 O, 2 H</T></Show></>
    case 'bracket':return <><T x={200} y={56} c="sx-big">Ca(NO₃)₂</T><Tile x={90} y={120} w={64} h={44} tone="gold">Ca</Tile>{[0,1].map(k=><Tile key={k} x={190+k*104} y={120} w={90} h={44} tone="violet">N O O O</Tile>)}
      {solved&&<Show p={p*2}><T x={190} y={166} c="sx-red">3</T><T x={294} y={166} c="sx-red">3</T><T x={242} y={204} c="sx-mid sx-green">3 × 2 = 6 oxygen atoms</T></Show>}</>
    case 'skeletal':return <><Models eq={read(MG)} y={74} labelY={128}/><Tally eq={read(MG)} y={176} p={beat?1:p}/>{beat===1&&<Show p={p*2}><T x={200} y={238} c="sx-mid sx-red">skeletal: oxygen does not match</T></Show>}</>
    case 'translate':return <><Molecule f="H2" x={80} y={96} s={1.8}/><T x={80} y={144}>hydrogen</T><T x={140} y={102} c="sx-mid">+</T><Molecule f="O2" x={200} y={96} s={1.8}/><T x={200} y={144}>oxygen</T><Leads a={[250,96]} b={[282,96]}/><Molecule f="H2O" x={330} y={96} s={1.8}/><T x={330} y={144}>water</T>
      {solved&&<Show p={p*2}><Written eq="H₂ + O₂ → H₂O" y={204} c="sx-green"/></Show>}</>
    case 'is-it':return <><Boxes eq={read('H2 + O2 -> H2O')} y={80}/>{solved?<Tally eq={read('H2 + O2 -> H2O')} y={172} p={p*1.5}/>:<T x={200} y={170} c="sx-mid sx-red">count H, then count O</T>}</>
    case 'recap':return beat===0?<Words left={['reactant','reactant']} right={['product']} p={p*2} sides={2}/>:<><Boxes eq={read(MG)} y={80}/><Tally eq={read(MG)} y={172} p={p}/></>
  }
}
export const lesson:Lesson={id:'chem-2',eyebrow:'Class 10 Science · Chemical reactions 2',title:'Writing a chemical equation',heading:'Say a whole reaction in one line',
  intro:'Turn a sentence into a word-equation, then into formulae, and count the atoms on each side.',
  outline:['Word-equation','Reactants and products','Formulae','Counting atoms','Skeletal equation'],done:'You can write a chemical equation',steps,scene}
