import {teach,choice,type Frame,type Lesson} from '../science/LessonPlayer'
import {Person,Speech,Pairs,Sentence,Sheet,Steps,T,Show,Tile,during,ink} from './story'

// Vocabulary and Structures V (past perfect), Listen and Respond, Speaking Activity, Writing Task and Learning Beyond the Text. Practice sentences are our own.
const steps=[
  teach('two','Past perfect','Two actions in the past',
    'कभी-कभी दो काम past में हुए होते हैं, एक पहले और एक बाद में। English में यह फ़र्क़ verb से दिखता है।',
    'The train had left when I reached the station. पहले train गई, फिर मैं पहुँचा।',
    'पहले वाला काम: had + verb का तीसरा रूप। इसे past perfect कहते हैं। बाद वाला काम: simple past।'),
  teach('spot','Past perfect','Look for the signal words',
    'कहानी में भी यही है: Avva के title पढ़ने पर लेखिका समझ गई कि उसकी student had passed. Pass होना पहले, समझना बाद में।',
    'Signal words देखो: by the time, already, after, before. ये बताते हैं कि कौन-सा काम पहले हुआ।'),
  choice('first','Past perfect','Which came first?','When Mina came home, her brother had cooked dinner.',
    'Which action happened first?',['The brother cooked dinner','Mina came home','Both together'],0,
    {1:'यह simple past में है, यानी बाद वाला काम।',2:'दोनों verbs का रूप अलग है। Had किसके साथ है?'},
    ['Had वाला काम ढूँढो।'],'Had cooked यानी खाना पहले बन चुका था।'),
  choice('bell','Past perfect','Complete the sentence','घंटी पहले बजी, हम बाद में पहुँचे।',
    'By the time we reached school, the bell ___.',['rings','had rung','has rung'],1,
    {0:'यह present है। बात past की है।',2:'Has present perfect बनाता है। यहाँ reached past में है।'},
    ['पहले हुआ काम: had + तीसरा रूप।'],'Bell पहले बजी: had rung।'),
  choice('after','Past perfect','Choose both verbs','पहले दवा ली, फिर अच्छा महसूस हुआ।',
    'After he ___ the medicine, he ___ better.',['took / had felt','takes / felt','had taken / felt'],2,
    {0:'क्रम उल्टा है। पहले कौन-सा काम हुआ?',1:'Takes present है।'},
    ['After के साथ पहले वाला काम आता है।'],'Had taken पहले, felt बाद में।'),
  choice('before','Past perfect','Choose both verbs','पहले अच्छी तरह जाँचा, फिर message आगे भेजा।',
    'Before she ___ the message, she ___ the facts.',['shared / had checked','had shared / checked','shares / checks'],0,
    {1:'Before के बाद बाद वाला काम आता है।',2:'दोनों काम past के हैं।'},
    ['पहले क्या हुआ: share करना, या check करना?'],'Had checked पहले, shared बाद में।'),
  teach('listen','Listening','Digital literacy',
    'Class में teacher digital literacy पर एक छोटा talk सुनाएँगे। Digital literacy यानी technology को ठीक से और ज़िम्मेदारी से use करना।',
    'सुनते समय ये चीज़ें पकड़ो: कौन-से tools, कौन-सा data बचाना है, बुज़ुर्गों को क्या फ़ायदा, और किन ख़तरों को पहचानना है।'),
  choice('safe','Listening','Think ahead','सुनने से पहले अंदाज़ा लगाना अच्छी आदत है।',
    'What should a digitally literate person do with a strange link?',['Open it quickly','Send it to friends','Check it before opening'],2,
    {0:'यही तो scam का तरीका है।',1:'इससे दोस्त भी ख़तरे में पड़ेंगे।'},
    ['Scam से बचने के लिए पहला क़दम?'],'पहले जाँचो, फिर खोलो। यही safe internet use है।'),
  teach('turncoat','Speaking','Turncoat: argue with yourself',
    'Turncoat debate में एक ही speaker दोनों तरफ़ से बोलता है। पहले एक minute topic के for, फिर एक minute against।',
    'For शुरू करो: To begin with, I feel… बदलते समय कहो: On the other hand… और अंत में: So, to put it in a few words…'),
  choice('switch','Speaking','Changing sides','एक minute पूरा हुआ। अब दूसरी तरफ़ से बोलना है।',
    'Which phrase shows that you are changing sides?',['Moreover','On the other hand','To begin with'],1,
    {0:'Moreover उसी तरफ़ एक और बात जोड़ता है।',2:'यह शुरुआत के लिए है।'},
    ['“दूसरी ओर” को English में क्या कहेंगे?'],'On the other hand से पता चलता है कि अब दूसरी तरफ़ की बात है।'),
  teach('letter','Writing','A letter to the editor',
    'Topic: students बड़ों को पढ़ना सिखाने के camps में मदद करें। यह formal letter है, अख़बार के editor के नाम।',
    'ऊपर: अपना नाम, पता और date। फिर Subject, चार-पाँच शब्दों में। फिर Sir या Madam।',
    'Paragraph 1: समस्या क्या है। Paragraph 2: वजह और असर, students और समाज, दोनों को फ़ायदा। Paragraph 3: सुझाव, और छापने की request।',
    'अंत में Yours truly और अपना नाम। भाषा formal, और sentences छोटे।'),
  choice('para','Writing','Where does it go?','“Schools could hold a reading camp every Sunday.”',
    'Which paragraph is this sentence for?',['Paragraph 1: the problem','Paragraph 2: causes and effects','Paragraph 3: suggestions'],2,
    {0:'इसमें समस्या नहीं बताई गई।',1:'यह वजह या असर नहीं है।'},
    ['Could से क्या पता चलता है?'],'यह एक सुझाव है, इसलिए तीसरे paragraph में।'),
  choice('open','Writing','A formal opening','Formal letter की पहली line चुनो।',
    'Which opening suits a letter to the editor?',['Hey, what’s up?','I would like to draw your attention to…','You people never do anything!'],1,
    {0:'यह दोस्त के लिए है।',2:'Formal letter में गुस्सा नहीं, साफ़ बात लिखते हैं।'},
    ['Polite हो, और सीधे मुद्दे पर आए।'],'Formal, polite और साफ़।'),
  teach('beyond','Beyond the text','Grandmother, in many languages',
    'Kannada में grandmother के लिए कहानी में Avva है। Hindi में दादी या नानी। Tamil में पाट्टी, Marathi में आजी, Bangla में ठाकुमा या दीदिमा।',
    'घर के काम: अपने grandparents से पूछो कि उन्हें कौन-सी किताब या magazine पसंद है, और उन्हें पढ़कर सुनाओ।'),
  teach('recap','Recap','Unit story complete',
    'पहले हुआ काम had + तीसरे रूप में, बाद वाला simple past में।',
    'Letter: समस्या, असर, सुझाव। और अगर घर में कोई पढ़ना सीखना चाहे, तो तुम उसके पहले teacher बन सकते हो।')
]
/** Two past actions on a time line. */
const Line=({first,second,p=1,verbs=true}:{first:string,second:string,p?:number,verbs?:boolean})=><><path d="M24 130H366M354 121L368 130L354 139" fill="none" stroke="#8b93a3" strokeWidth="3"/><circle cx="116" cy="130" r="9" fill="#c08a26" {...ink}/><Tile x={116} y={86} w={184} h={44} tone="gold" c="">{first}</Tile><T x={116} y={164} c="sx-mid">first</T>
  <Show p={during(p,.25,.55)}><circle cx="290" cy="130" r="9" fill="#146c61" {...ink}/><Tile x={296} y={86} w={164} h={44} tone="green" c="">{second}</Tile><T x={290} y={164} c="sx-mid">later</T></Show>{verbs&&<Show p={during(p,.6,.9)}><T x={116} y={204} c="sx-mid sx-red">had + verb 3</T><T x={290} y={204} c="sx-mid sx-green">simple past</T></Show>}</>

function scene({id,beat,p,solved}:Frame){
  switch(id){
    case 'two':return beat===0?<Line first="one action" second="another action" p={p} verbs={false}/>:<Line first="the train had left" second="I reached" p={beat===1?p:1} verbs={beat===2}/>
    case 'spot':return beat===0?<Line first="she had passed" second="I knew" p={p}/>:<Pairs p={p} split={160} rows={[['by the time','one is already over','gold'],['already','it is done','blue'],['after','first action follows','green'],['before','later action follows','violet']]}/>
    case 'first':return solved?<Line first="brother cooked" second="Mina came" p={p} verbs={false}/>:<Sentence y={106} step={44} lines={[['When Mina came home,'],['her brother had cooked dinner.']]}/>
    case 'bell':return <><g className={solved?'en-shake':undefined}><path d="M168 118Q172 62 200 56Q228 62 232 118L242 128H158Z" fill="#f3c65e" {...ink}/><circle cx="200" cy="136" r="8" fill="#b98d57" {...ink}/></g><T x={200} y={196} c={'sx-mid '+(solved?'sx-green':'sx-red')}>{solved?'the bell had rung':'the bell ___'}</T></>
    case 'after':return solved?<Line first="he had taken it" second="he felt better" p={p} verbs={false}/>:<Sentence y={106} step={44} lines={[['After he ___ the medicine,'],['he ___ better.']]}/>
    case 'before':return solved?<Line first="she had checked" second="she shared" p={p} verbs={false}/>:<Sentence y={106} step={44} lines={[['Before she ___ the message,'],['she ___ the facts.']]}/>
    case 'listen':return beat===0?<><rect x="150" y="30" width="100" height="180" rx="14" fill="#26364f" {...ink}/><rect x="158" y="46" width="84" height="140" rx="4" fill="#eef5fb"/><path d="M200 72L226 82V108Q222 130 200 140Q178 130 174 108V82Z" fill="#8fc08a" {...ink}/><path d="M188 106L197 116L213 96" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/><T x={200} y={240} c="sx-mid">smart and safe</T></>:<Pairs p={p} split={120} rows={[['use','which tools?','gold'],['protect','which data?','green'],['elderly','how does it help?','blue'],['danger','what to recognise?','red']]}/>
    case 'safe':return <><rect x="70" y="60" width="260" height="84" rx="14" fill="#fff" {...ink}/><T x={200} y={94} c="sx-mid">You won a prize!</T><T x={200} y={122} c="sx-violet">tap this link now</T><T x={200} y={200} c={'sx-mid '+(solved?'sx-green':'sx-red')}>{solved?'check first':'what will you do?'}</T></>
    case 'turncoat':return beat===0?<><Person who="girl" x={200} y={206} s={1.3} mood="happy" hands={[-40,-80,40,-80]}/><Tile x={80} y={96} w={120} h={52} tone="green">for</Tile><Show p={during(p,.3,.6)}><Tile x={320} y={96} w={120} h={52} tone="red">against</Tile></Show><T x={200} y={238} c="sx-mid">1 minute + 1 minute</T></>:<Steps p={p} items={['To begin with…','On the other hand…','So, in a few words…']} tone="gold"/>
    case 'switch':return <><Tile x={92} y={110} w={140} h={60} tone="green">for</Tile><path d="M172 110H226M216 100L228 110L216 120" fill="none" {...ink}/><Tile x={308} y={110} w={140} h={60} tone="red">against</Tile><T x={200} y={192} c={'sx-mid '+(solved?'sx-green':'sx-red')}>{solved?'On the other hand…':'say what here?'}</T></>
    case 'letter':{const rows=[['name, address, date',0],['Subject',1],['Sir / Madam',1],['1. the problem',2],['2. causes and effects',2],['3. suggestions',2],['Yours truly',3]] as const,at=beat
      return <Sheet x={200} y={132} w={270} h={248}>{rows.map(([t,b],i)=>(beat===0?i===0:beat===1?i<3:beat===2?i<6:true)&&<g key={t}><rect x="78" y={18+i*33} width="244" height="27" rx="5" fill={(beat===0?0:beat===1?(i<3?1:9):b)===at?'#fbe7b8':'#f4f1e8'}/><T x={200} y={36+i*33} c="sx-flat">{t}</T></g>)}</Sheet>}
    case 'para':return <Sheet x={200} y={124} w={270} h={200}>{['1. the problem','2. causes and effects','3. suggestions'].map((t,i)=><g key={t}><rect x="80" y={42+i*60} width="240" height="46" rx="6" fill={solved&&i===2?'#d2e8e3':'#f4f1e8'}/><T x={200} y={70+i*60} c="sx-flat">{t}</T></g>)}</Sheet>
    case 'open':return <Sheet x={200} y={120} w={300} h={180}><T x={70} y={66} at="start" c="sx-flat">Sir / Madam,</T><T x={200} y={112} c="sx-flat">{solved?'I would like to draw':'first line = ?'}</T>{solved&&<T x={200} y={134} c="sx-flat">your attention to…</T>}</Sheet>
    case 'beyond':return beat===0?<Pairs p={p} split={120} rows={[['Kannada','Avva','gold'],['Hindi','Dadi, Nani','green'],['Tamil','Paatti','blue'],['Marathi','Aaji','violet'],['Bangla','Thakuma, Didima','red']]}/>:<><Person who="girl" x={130} y={206} s={1.15} mood="happy" hands={[-22,-54,22,-54]}/><Person who="avva" x={280} y={206} s={1.25} mood="happy"/><Speech x={160} y={40} lines={['May I read to you?']} tail={[136,82]} p={p*2+.01}/></>
    case 'recap':return beat===0?<Line first="had + verb 3" second="simple past" p={p} verbs={false}/>:<><Person who="boy" x={130} y={204} s={1.1} mood="happy" hands={[-21,-40,34,-90]}/><Person who="avva" x={280} y={204} s={1.25} mood="happy"/><T x={200} y={238} c="sx-mid">you can be the first teacher</T></>
  }
}
export const lesson:Lesson={id:'eng9-5',eyebrow:'Class 9 English · Kaveri Unit 1 · 5',title:'Grammar, speaking and writing',heading:'What had happened first?',
  intro:'Put two past actions in order, argue both sides of a topic, and plan a letter to the editor.',outline:['Past perfect','Listening','Turncoat','Letter to the editor','Beyond the text'],done:'You have finished the unit story',steps,scene}
