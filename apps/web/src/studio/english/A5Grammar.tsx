import {teach,choice,type Frame,type Lesson} from '../science/LessonPlayer'
import {Pairs,Sentence,Sheet,Steps,Envelope,T,Show,Tile,during,clamp,ink} from './story'

// "A Letter to God", Thinking about Language III and IV, with the listening letter and the writing task. Practice sentences are our own.
const steps=[
  teach('extra','Relative clauses','Adding extra information',
    'दो छोटे sentences देखो: Lencho wrote a letter. Lencho was a farmer.',
    'इन्हें जोड़ो: Lencho, who was a farmer, wrote a letter. बीच वाला हिस्सा relative clause है। Who को relative pronoun कहते हैं।'),
  teach('commas','Relative clauses','Why the commas?',
    'बीच वाला हिस्सा हटा दो। Lencho wrote a letter. बात अब भी पूरी है, और हमें पता है किसकी बात हो रही है।',
    'इसलिए यह सिर्फ़ extra information है। ऐसे clause को non-defining कहते हैं। इसके दोनों तरफ़ comma लगता है।',
    'Clause sentence के आख़िर में हो, तो पहले comma और अंत में full stop।'),
  teach('pronouns','Relative clauses','who, whom, whose, which',
    'Who: इंसान जो काम करता है। Which: चीज़ या जगह के लिए।',
    'Whose: “जिसका” दिखाने के लिए। Whom: इंसान जिस पर काम हुआ, जैसे “whom I trusted”, यानी जिस पर मैंने भरोसा किया।'),
  choice('which','Relative clauses','Join the sentences','I visited Jaipur. Jaipur is called the Pink City.',
    'I visited Jaipur, ___ is called the Pink City.',['who','whose','which'],2,
    {0:'Who इंसानों के लिए है।',1:'यहाँ “जिसका” वाली बात नहीं है।'},
    ['Jaipur इंसान है या जगह?'],'Jaipur एक जगह है, इसलिए which।'),
  choice('whose','Relative clauses','Join the sentences','Meena got a prize. Her painting was the best.',
    'Meena, ___ painting was the best, got a prize.',['whose','who','whom'],0,
    {1:'Who के बाद verb आता है। यहाँ painting आया है।',2:'“Her painting” में her क्या दिखाता है?'},
    ['Her की जगह कौन-सा शब्द आएगा?'],'Her painting से बना whose painting।'),
  choice('whom','Relative clauses','Join the sentences','My cousin forgot my birthday. I had invited him.',
    'My cousin, ___ I had invited, forgot my birthday.',['which','whom','whose'],1,
    {0:'Cousin इंसान है।',2:'यहाँ “उसका” नहीं, “उसको” है।'},
    ['दूसरे sentence में him है। Him के लिए कौन-सा?'],'I invited him, इसलिए whom।'),
  choice('comma','Relative clauses','Find the right commas','Clause हटाकर देखो, sentence बचना चाहिए।',
    'Which sentence is correct?',['My father who, is a doctor works, at night.','My father, who is a doctor, works at night.','My father who is a doctor, works at night.'],1,
    {0:'पहला comma who से पहले आना चाहिए।',2:'एक ही comma है। Extra हिस्सा दोनों तरफ़ से बंद होता है।'},
    ['Extra हिस्सा है: who is a doctor। दोनों सिरों पर comma लगाओ।'],'दो commas के बीच वाला हिस्सा हटाओ: My father works at night.'),
  teach('hidden','Relative clauses','When the pronoun hides',
    'कभी-कभी relative pronoun दिखता नहीं। Ravi, the captain, scored a goal.',
    'पूरा रूप है: Ravi, who was the captain, scored a goal. यहाँ who was छिपा हुआ था।'),
  teach('negative','Emphasis','Saying no to say more',
    'No, not और nothing अक्सर किसी चीज़ का न होना बताते हैं। There is no milk.',
    'पर इनसे बात पर ज़ोर भी दिया जाता है। She ate only rice. और ज़ोर से: She ate nothing else but rice.',
    'He was not surprised. और ज़ोर से: He showed not the slightest surprise. कहानी में ऐसे sentences कई जगह हैं।'),
  choice('emphatic','Emphasis','Which one is stronger?','मतलब एक ही है: सारे पत्ते गिर गए।',
    'Which sentence gives the most emphasis?',['The leaves fell.','Most leaves had fallen.','Not a leaf was left on the trees.'],2,
    {0:'यह सीधी जानकारी है, ज़ोर नहीं।',1:'Most यानी ज़्यादातर, सारे नहीं।'},
    ['किसमें negative word से बात और बड़ी लगती है?'],'“Not a leaf” कहने से नुकसान पूरा और बड़ा लगता है।'),
  choice('else','Emphasis','Make it stronger','He came only to help us. इसे ज़ोर देकर कहो।',
    'He came for ___ than to help us.',['no other reason','not a reason','any reason'],0,
    {1:'यह तो कहता है कि reason था ही नहीं।',2:'इससे ज़ोर नहीं बनता। Negative word चाहिए।'},
    ['“और किसी वजह से नहीं” को English में कैसे कहोगे?'],'No other reason than: यानी बस यही एक वजह।'),
  teach('letter','Listening','Listen to a letter',
    'Class में teacher एक चिट्ठी पढ़कर सुनाएँगे, जो Jaya ने अपनी दोस्त Arti को लिखी है। सुनने से पहले सवाल पढ़ लो।',
    'चार चीज़ें पकड़ो: कौन लिख रहा है और किसे, माफ़ी किस बात की, देर क्यों हुई, और दोनों आख़िरी बार कहाँ मिली थीं।'),
  teach('poster','Writing','Design a poster: save water',
    'Lencho ने बारिश का इंतज़ार भी देखा, और तबाही भी। अब पानी बचाने का poster बनाओ, गर्मी के लिए भी और ज़्यादा बारिश के लिए भी।',
    'एक छोटी, बड़ी लिखी headline। एक साफ़ picture। दो या तीन छोटे काम, जो verb से शुरू हों: Fix, Collect, Reuse।'),
  choice('headline','Writing','Pick the headline','Poster चलते-चलते पढ़ा जाता है।',
    'Which headline works best?',['Water is a very useful thing that we should all think about','Catch the rain, save the day','Some facts'],1,
    {0:'यह लंबा है। कोई रुककर नहीं पढ़ेगा।',2:'इससे पता ही नहीं चलता कि करना क्या है।'},
    ['छोटा हो, और एक काम करने को कहे।'],'छोटी, याद रहने वाली, और सीधा काम बताती है।'),
  teach('recap','Recap','What to remember',
    'Non-defining clause extra information है। दोनों तरफ़ comma लगाओ।',
    'Who, whom, whose इंसानों के लिए, which चीज़ों के लिए। और ज़ोर देना हो, तो negative words काम आते हैं। Lesson पूरा हुआ।')
]
/** A sentence whose extra clause lifts out. */
const LiftOut=({start,extra,end,p,commas=true}:{start:string,extra:string,end:string,p:number,commas?:boolean})=><><Tile x={70} y={150} w={116} h={46} tone="blue">{start}</Tile><Tile x={200} y={150-70*p} w={138} h={46} tone="gold" c="">{extra}</Tile><Tile x={330} y={150} w={122} h={46} tone="blue">{end}</Tile>
  {commas&&<><T x={134} y={186} c="sx-big sx-red">,</T><T x={273} y={186} c="sx-big sx-red">,</T></>}</>

function scene({id,beat,p,solved}:Frame){
  switch(id){
    case 'extra':return beat===0?<Sentence y={92} step={50} p={p} lines={[['Lencho wrote a letter.'],['Lencho was a farmer.','sx-red']]}/>:<><LiftOut start="Lencho" extra="who was a farmer" end="wrote…" p={1-during(p,.15,.6)}/><T x={200} y={224} c="sx-mid">relative clause: extra information</T></>
    case 'commas':return beat===0?<><LiftOut start="Lencho" extra="who was a farmer" end="wrote…" p={during(p,.1,.6)} commas={false}/><T x={200} y={224} c="sx-mid">still a full sentence</T></>:beat===1?<><LiftOut start="Lencho" extra="who was a farmer" end="wrote…" p={0}/><T x={200} y={92} c="sx-big sx-green">non-defining</T><T x={200} y={224} c="sx-mid">a comma on each side</T></>:<Sentence y={106} step={40} p={p} lines={[['I met Lencho,'],['who was a farmer.','sx-red']]}/>
    case 'pronouns':return <Pairs p={beat===0?p:1} split={110} rows={([['who','a person who does it','gold'],['which','a thing or a place','blue'],['whose','it belongs to them','green'],['whom','a person it is done to','violet']] as [string,string,'gold'][]).slice(0,beat===0?2:4)}/>
    case 'which':return <Sentence y={100} step={40} lines={[['I visited Jaipur,'],[(solved?'which':'___')+' is called',solved?'sx-green':'sx-red'],['the Pink City.']]}/>
    case 'whose':return <Sentence y={100} step={40} lines={[['Meena,'],[(solved?'whose':'___')+' painting was the best,',solved?'sx-green':'sx-red'],['got a prize.']]}/>
    case 'whom':return <Sentence y={100} step={40} lines={[['My cousin,'],[(solved?'whom':'___')+' I had invited,',solved?'sx-green':'sx-red'],['forgot my birthday.']]}/>
    case 'comma':return <><LiftOut start="My father" extra="who is a doctor" end="works…" p={solved?0:.9} commas={solved}/><T x={200} y={228} c={'sx-mid '+(solved?'sx-green':'sx-red')}>{solved?'both ends closed':'where do the commas go?'}</T></>
    case 'hidden':return <><Sentence y={70} step={40} lines={[['Ravi, the captain,'],['scored a goal.']]}/><Show p={beat?p*2:0}><path d="M40 134H360" stroke="#b9ab8d" strokeWidth="1.6"/><T x={200} y={172} c="sx-mid">Ravi, who was the captain,</T><T x={200} y={212} c="sx-mid">scored a goal.</T></Show>{beat===0&&<T x={200} y={190} c="sx-mid sx-red">what is hidden?</T>}</>
    case 'negative':return beat===0?<><path d="M170 60H230L224 170Q200 180 176 170Z" fill="#eef4fa" {...ink}/><T x={200} y={218} c="sx-mid">There is no milk.</T></>:<><Tile x={200} y={70} w={330} h={50} tone="plain">{beat===1?'She ate only rice.':'He was not surprised.'}</Tile><path d={`M200 100V${100+38*clamp(p*2)}`} stroke="#8b93a3" strokeWidth="3"/><Show p={during(p,.35,.65)}><Tile x={200} y={166} w={372} h={58} tone="red" c="">{beat===1?'She ate nothing else but rice.':'He showed not the slightest surprise.'}</Tile><T x={200} y={228} c="sx-mid sx-red">stronger</T></Show></>
    case 'emphatic':return <><path d="M200 196V110M200 150L156 104M200 134L244 92M200 116L188 62M178 126L150 130M222 114L252 120" stroke="#7a5a3a" strokeWidth="7" strokeLinecap="round" fill="none"/><T x={200} y={234} c={'sx-mid '+(solved?'sx-green':'sx-red')}>{solved?'Not a leaf was left.':'how do you say it strongly?'}</T></>
    case 'else':return <Sentence y={100} step={40} lines={[['He came for'],[solved?'no other reason':'___',solved?'sx-green':'sx-red'],['than to help us.']]}/>
    case 'letter':return beat===0?<><Envelope x={200} y={100} s={2.2} to="Arti"/><T x={200} y={196} c="sx-mid">from Jaya, to Arti</T></>:<Pairs p={p} split={110} rows={[['who','writer and reader','gold'],['sorry','for what?','red'],['late','why?','blue'],['last met','where, and when?','green']]}/>
    case 'poster':return <Sheet x={200} y={132} w={210} h={236}><T x={200} y={46} c={'sx-mid sx-flat'}>{beat?'CATCH THE RAIN':'your headline'}</T><path d="M150 100L200 62L250 100V104H150Z" fill="#b5603c" {...ink}/><path d="M160 104H226V146H160Z" fill="#f6ead0" {...ink}/><path d="M250 102V130H262" fill="none" stroke="#5d7799" strokeWidth="5"/><path d="M248 130H284L280 162H252Z" fill="#8fb9dc" {...ink}/><Show p={beat?p*2:0}>{['Fix leaking taps','Collect rain water','Reuse wash water'].map((t,i)=><T key={t} x={200} y={186+i*22} c="sx-flat">{t}</T>)}</Show></Sheet>
    case 'headline':return <Sheet x={200} y={124} w={200} h={190}><T x={200} y={66} c={'sx-mid sx-flat'}>{solved?'Catch the rain,':'headline ?'}</T>{solved&&<T x={200} y={90} c="sx-mid sx-flat">save the day</T>}<path d="M200 110q34 50 0 68q-34-18 0-68Z" fill="#6fa8dc" {...ink}/></Sheet>
    case 'recap':return beat===0?<><LiftOut start="Lencho" extra="who was a farmer" end="wrote…" p={0}/><T x={200} y={92} c="sx-mid">extra information</T></>:<Steps p={p} items={['who, whom, whose: people','which: things and places','negatives can add force']}/>
  }
}
export const lesson:Lesson={id:'eng10-5',eyebrow:'Class 10 English · A Letter to God 5',title:'Grammar and writing',heading:'Say more in one sentence',
  intro:'Join sentences with who, whom, whose and which, add force with negatives, then plan a poster.',outline:['Relative clauses','Commas','Emphasis','Listening','Poster'],done:'You can write richer sentences',steps,scene}
