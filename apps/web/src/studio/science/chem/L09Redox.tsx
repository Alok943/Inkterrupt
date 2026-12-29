import {teach,choice,play,type Frame,type Lesson} from '../LessonPlayer'
import {T,Show,Leads,TINT,during,clamp,type Tone} from '../draw'
import {Dish,Burner,Written,Models,Molecule,Heat,Glare,Ribbon,read,ink} from './kit'

// NCERT Class 10 Science, section 1.2.5, Activity 1.11, equations 1.28 to 1.32, in-text question 3 on page 13, Exercises 1, 16 and 17.
const steps=[
  teach('copper','Activity 1.11','Copper turns black',
    'China dish में भूरा copper powder लो और उसे गर्म करो।',
    'ऊपर काली परत आ जाती है। यह copper(II) oxide, CuO, है: 2Cu + O₂ → 2CuO.',
    'Copper को oxygen मिली। जब किसी चीज़ को oxygen मिले, तो कहते हैं कि वो oxidised हुई।'),
  teach('back','Reduction','Turn it brown again',
    'अब इस गर्म काले CuO के ऊपर से hydrogen gas गुज़ारो। काली परत फिर भूरी हो जाती है: CuO + H₂ → Cu + H₂O.',
    'CuO ने oxygen खो दी। जब कोई चीज़ oxygen खोए, तो कहते हैं कि वो reduced हुई।'),
  teach('both','Redox','They always come together',
    'उसी reaction को फिर देखो। Oxygen CuO से निकली और hydrogen के पास गई।',
    'यानी CuO reduce हुआ और H₂ oxidise हुई। एक oxygen देता है, तो दूसरा लेता है।',
    'इसलिए ऐसी reactions को oxidation-reduction, यानी redox reactions कहते हैं।'),
  play('follow','Redox','Follow the oxygen','Reaction चुनो और देखो oxygen किसके पास से किसके पास जाती है।',
    [{key:'r',label:'Reaction',choices:[[0,'CuO + H₂'],[1,'ZnO + C'],[2,'Mg + O₂']]}],{r:0},
    v=>['CuO loses oxygen: reduced. H₂ gains it: oxidised.','ZnO loses oxygen: reduced. C gains it: oxidised.','Mg gains oxygen: oxidised.'][v.r]),
  teach('hydrogen','Redox','Hydrogen counts too',
    'Zinc oxide और carbon: ZnO + C → Zn + CO. Carbon oxidise होकर CO बना, और ZnO reduce होकर Zn.',
    'अब MnO₂ + 4HCl → MnCl₂ + 2H₂O + Cl₂. यहाँ HCl ने hydrogen खोई और Cl₂ बना। यह भी oxidation है। MnO₂, MnCl₂ में reduce हुआ।',
    'पूरा नियम: oxidation यानी oxygen मिलना या hydrogen खोना। Reduction यानी oxygen खोना या hydrogen मिलना।'),
  choice('na','Check','Sodium burns','NCERT का सवाल: 4Na + O₂ → 2Na₂O.',
    'What is oxidised here?',['Na₂O','Na','Nothing'],1,
    {0:'यह तो product है। देखो oxygen किस reactant से जुड़ी।',2:'Reactants में oxygen gas है। वो किसी से जुड़ी है।'},
    ['किस reactant को oxygen मिली?'],'Sodium को oxygen मिली, इसलिए वो oxidised हुआ। Oxygen reduced हुई।'),
  choice('cuo','Check','Copper oxide and hydrogen','CuO + H₂ → Cu + H₂O.',
    'Which substance is reduced?',['H₂','H₂O','CuO'],2,
    {0:'इसे तो oxygen मिली है।',1:'यह product है। बदलाव reactant में देखते हैं।'},
    ['Oxygen किसके पास से गई?'],'CuO ने oxygen खोई, इसलिए वो reduced हुआ। H₂ oxidised हुई।'),
  choice('mg','Check','Back to magnesium','Activity 1.1 में magnesium ribbon जलाई थी: 2Mg + O₂ → 2MgO.',
    'What happens to magnesium?',['It is oxidised','It is reduced','It stays the same'],0,
    {1:'Reduced तब होता जब वो oxygen खोता।',2:'सफ़ेद powder एक नई चीज़ थी।'},
    ['Magnesium को oxygen मिली या उसने खोई?'],'Magnesium को oxygen मिली, यानी oxidised।'),
  choice('lead','Your turn','Find the wrong statements','NCERT Exercise 1: 2PbO(s) + C(s) → 2Pb(s) + CO₂(g). चार बातें कही गई हैं: (a) lead reduce हो रहा है, (b) carbon dioxide oxidise हो रही है, (c) carbon oxidise हो रहा है, (d) lead oxide reduce हो रहा है।',
    'Which statements are incorrect?',['(a) and (b)','(a) and (c)','(a), (b) and (c)','All four'],0,
    {1:'(c) फिर देखो: carbon को oxygen मिली या नहीं?',2:'Carbon के साथ क्या हुआ, वो सही बताया गया है।',3:'(d) देखो: PbO ने oxygen खोई।'},
    ['बदलाव reactants के लिए लिखते हैं, products के लिए नहीं।'],'PbO reduce हुआ और C oxidise हुआ। Pb और CO₂ products हैं, इसलिए (a) और (b) ग़लत हैं।'),
  choice('x','Your turn','Name the element X','NCERT Exercise 17: एक चमकदार भूरा element X हवा में गर्म करने पर काला हो जाता है।',
    'What are X and the black compound?',['Iron and Fe₂O₃','Silver and AgCl','Copper and CuO'],2,
    {0:'Iron भूरा नहीं, grey होता है।',1:'Silver भूरा नहीं होता, और AgCl सफ़ेद है।'},
    ['Activity 1.11 में कौन-सा powder गर्म किया था?'],'X copper है, और काली चीज़ copper(II) oxide, CuO.'),
  teach('recap','Recap','What to remember',
    'Oxidation: oxygen मिले या hydrogen जाए। Reduction: oxygen जाए या hydrogen मिले।',
    'दोनों साथ-साथ होते हैं, इसलिए नाम redox है। अब देखेंगे कि oxidation रोज़ की चीज़ों के साथ क्या करता है।')
]
/** Who loses the oxygen and who gains it, with the oxygen itself moving across. */
function Moves({from,to,after,p,two=false}:{from:string,to:string,after:[string,string],p:number,two?:boolean}){
  const t=during(p,.2,.7),x=134+132*t,y=116-Math.sin(t*Math.PI)*58
  const side=(cx:number,name:string,then:string,word:string,note:string,tone:Tone)=><g><rect x={cx-74} y="72" width="148" height="88" rx="14" style={{...TINT[tone],strokeWidth:1.8}}/><T x={cx} y={186} c="sx-mid">{t>=1?then:name}</T>
    <Show p={during(p,.7,.95)}><T x={cx} y={214} c={'sx-mid '+(tone==='blue'?'sx-violet':'sx-red')}>{word}</T><T x={cx} y={234} c="sx-small">{note}</T></Show></g>
  return <>{side(100,from,after[0],'reduced','loses oxygen','blue')}{side(300,to,after[1],'oxidised','gains oxygen','red')}
    <T x={70} y={123} c="sx-big sx-flat">{from.replace(/O.*$/,'')}</T><T x={332} y={123} c="sx-big sx-flat">{to}</T><g transform={`translate(${x} ${y})`}>{(two?[-19,19]:[0]).map(d=><g key={d} transform={`translate(0 ${d}) scale(1.7)`}><Molecule f="O" x={0} y={0}/></g>)}</g><T x={200} y={36} c="sx-mid">follow the oxygen</T></>
}
const Rule=({p}:{p:number})=><><Show p={1}><rect x="14" y="44" width="180" height="150" rx="14" style={{...TINT.red,strokeWidth:1.8}}/><T x={104} y={76} c="sx-mid sx-flat">oxidation</T><T x={104} y={118} c="sx-flat">gains oxygen</T><T x={104} y={140} c="sx-small sx-flat">or</T><T x={104} y={164} c="sx-flat">loses hydrogen</T></Show>
  <Show p={during(p,.35,.7)}><rect x="206" y="44" width="180" height="150" rx="14" style={{...TINT.blue,strokeWidth:1.8}}/><T x={296} y={76} c="sx-mid sx-flat">reduction</T><T x={296} y={118} c="sx-flat">loses oxygen</T><T x={296} y={140} c="sx-small sx-flat">or</T><T x={296} y={164} c="sx-flat">gains hydrogen</T></Show><T x={200} y={228} c="sx-mid">together: redox</T></>
const shade=(t:number)=>{const k=(a:number,b:number)=>Math.round(a+(b-a)*clamp(t));return `rgb(${k(190,48)} ${k(112,46)} ${k(62,48)})`}

function scene({id,beat,p,values,solved}:Frame){
  switch(id){
    case 'copper':return <><Dish x={150} y={120} fill={shade(beat===0?0:beat===1?p*1.4:1)}/><Burner x={150} y={192} on={beat<2}/><path d="M96 158H204M104 158L92 236M196 158L208 236" className="sx-line"/>
      {beat===0?<><T x={296} y={110} c="sx-mid">copper powder</T><T x={296} y={132}>brown</T></>:beat===1?<><T x={296} y={74}>oxygen from air</T><Molecule f="O2" x={296} y={98}/><Leads a={[272,100]} b={[210,112]}/><Show p={during(p,.5,.8)}><T x={296} y={150} c="sx-mid">black CuO</T></Show><T x={300} y={222} c="sx-mid">2Cu + O₂ → 2CuO</T></>:<><T x={296} y={104} c="sx-mid">Cu + oxygen</T><Leads a={[296,114]} b={[296,140]} p={p*2}/><Show p={during(p,.3,.6)}><T x={296} y={164} c="sx-mid">CuO</T><T x={296} y={206} c="sx-mid sx-red">oxidised</T></Show></>}</>
    case 'back':return <><path d="M70 96H300" stroke="#5d7799" strokeWidth="46" strokeLinecap="round"/><path d="M70 96H300" stroke="#f3f7fa" strokeWidth="41" strokeLinecap="round"/><path d="M140 112Q160 92 184 96T230 112Z" fill={shade(beat?0:1-p*1.3)} {...ink}/>{[0,1,2].map(i=><Molecule key={i} f="H2" x={74+i*26} y={86+i%2*12} s={.75}/>)}<Leads a={[12,96]} b={[42,96]}/><Burner x={185} y={172}/>
      <T x={78} y={58}>hydrogen in</T><T x={330} y={62}>{p>.5||beat?'water vapour':''}</T><T x={185} y={62}>{beat||p>.6?'copper':'CuO'}</T><T x={300} y={196} c="sx-mid">CuO + H₂ →</T><T x={300} y={218} c="sx-mid">Cu + H₂O</T>{beat===1&&<Show p={p*2}><T x={76} y={200} c="sx-mid sx-violet">CuO reduced</T></Show>}</>
    case 'both':return beat<2?<Moves from="CuO" to="H₂" after={['Cu','H₂O']} p={beat?1:p*.95}/>:<><T x={118} y={96} c="sx-big sx-violet">reduction</T><T x={282} y={96} c="sx-big sx-red">oxidation</T><path d="M118 112Q200 190 282 112" fill="none" stroke="#d79e37" strokeWidth="5" strokeLinecap="round"/><Show p={during(p,.3,.7)}><T x={200} y={204} c="sx-big">redox reaction</T></Show></>
    case 'follow':return values.r===2?<><Models eq={read('2Mg + O2 -> 2MgO')}/><T x={94} y={192} c="sx-mid sx-red">Mg oxidised</T><T x={200} y={226}>magnesium gains the oxygen</T></>:<Moves key={values.r} from={values.r?'ZnO':'CuO'} to={values.r?'C':'H₂'} after={values.r?['Zn','CO']:['Cu','H₂O']} p={1}/>
    case 'hydrogen':return beat===0?<Moves from="ZnO" to="C" after={['Zn','CO']} p={p}/>:beat===1?<><Written eq={read('MnO2 + 4HCl -> MnCl2 + 2H2O + Cl2')} y={44}/><Molecule f="HCl" x={92} y={106} s={1.7}/><T x={92} y={148}>HCl</T><Leads a={[140,106]} b={[236,106]} p={p*2}/><T x={188} y={94} c="sx-small">loses hydrogen</T><Show p={during(p,.35,.65)}><Molecule f="Cl2" x={296} y={106} s={1.7}/><T x={296} y={148}>Cl₂</T><T x={296} y={172} c="sx-mid sx-red">HCl oxidised</T></Show><Show p={during(p,.65,.95)}><T x={92} y={208}>MnO₂ → MnCl₂</T><T x={92} y={232} c="sx-mid sx-violet">MnO₂ reduced</T></Show></>:<Rule p={p}/>
    case 'na':return solved?<><Written eq={read('4Na + O2 -> 2Na2O')} y={56}/><Models eq={read('4Na + O2 -> 2Na2O')} y={128} labelY={194} p={p}/><T x={94} y={232} c="sx-mid sx-red">Na oxidised</T></>:<Models eq={read('4Na + O2 -> 2Na2O')} y={104} labelY={184}/>
    case 'cuo':return solved?<Moves from="CuO" to="H₂" after={['Cu','H₂O']} p={p}/>:<Models eq={read('CuO + H2 -> Cu + H2O')} y={104} labelY={168}/>
    case 'mg':return <><Glare x={210} y={100}/><Ribbon x={196} y={102}/><Written eq={read('2Mg + O2 -> 2MgO')} y={196}/>{solved&&<T x={200} y={232} c="sx-mid sx-red">Mg gains oxygen: oxidised</T>}</>
    case 'lead':return solved?<Moves from="2PbO" to="C" after={['2Pb','CO₂']} two p={p}/>:<><Written eq="2PbO + C → 2Pb + CO₂" y={70}/>{['(a) Pb is reduced','(b) CO₂ is oxidised','(c) C is oxidised','(d) PbO is reduced'].map((t,i)=><T key={t} x={i%2?300:100} y={132+Math.floor(i/2)*44}>{t}</T>)}</>
    case 'x':return <><Dish x={110} y={120} fill={shade(0)} shine/><Leads a={[176,120]} b={[222,120]}/><Heat x={199} y={106}/><Dish x={290} y={120} fill={shade(1)}/><T x={110} y={174} c="sx-mid">{solved?'copper':'X'}</T><T x={290} y={174} c="sx-mid">{solved?'CuO':'?'}</T></>
    case 'recap':return beat===0?<Rule p={p}/>:<Moves from="CuO" to="H₂" after={['Cu','H₂O']} p={p}/>
  }
}
export const lesson:Lesson={id:'chem-9',eyebrow:'Class 10 Science · Chemical reactions 9',title:'Oxidation and reduction',heading:'Follow the oxygen',
  intro:'Heat copper until it turns black, bring it back, and see why oxidation and reduction happen together.',
  outline:['Copper turns black','Reduction','Redox','Hydrogen rule','NCERT questions'],done:'You can explain a redox reaction',steps,scene}
