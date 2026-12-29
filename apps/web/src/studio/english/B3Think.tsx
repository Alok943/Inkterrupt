import {teach,choice,type Frame,type Lesson} from '../science/LessonPlayer'
import {Person,Speech,Pairs,Steps,Book,Slate,T,Show,Tile,during} from './story'

// "How I Taught My Grandmother to Read", Critical Reflection: both extracts and questions 1 to 7.
const steps=[
  teach('how','Reading closely','How to answer from an extract',
    'Extract यानी कहानी का एक छोटा हिस्सा। पहले पूछो: कौन, कहाँ, कब। फिर देखो: कैसा महसूस हो रहा है।',
    'जवाब हमेशा extract के शब्दों से निकालो। हर बात के लिए एक clue ढूँढो।'),
  choice('strong','Extract 1','What does it tell us?','लेखिका ने Avva को मुश्किल से मुश्किल समय में भी रोते नहीं देखा था।',
    'This tells us that the grandmother was…',['strong-willed','careless','always sad'],0,
    {1:'न रोने का मतलब लापरवाह होना नहीं है।',2:'उल्टा है। वो अक्सर मुस्कुराती रहती थीं।'},
    ['मुश्किल में भी जो न टूटे, वो कैसा इंसान है?'],'Strong-willed यानी मज़बूत इरादे वाली। इसीलिए उनके आँसू इतने चौंकाने वाले थे।'),
  choice('silent','Extract 1','Why no answer?','पूछने पर Avva ने सिर्फ़ सिर हिलाया, कुछ बोलीं नहीं।',
    'Why did she not reply?',['She was too tired','She did not hear','She was too emotional'],2,
    {0:'थकान का कोई clue नहीं है। आँखों में क्या था?',1:'उन्होंने सिर हिलाया, यानी सुना था।'},
    ['Clue: आँखों में आँसू।'],'मन इतना भरा था कि शब्द नहीं निकले।'),
  teach('mood','Extract 1','Finding the tender mood',
    'Tender यानी कोमल, प्यार भरा माहौल। Clues: पूरे चाँद की रात, पास आकर बैठना, और माथे पर प्यार भरा हाथ।',
    'गाँव और परंपरा के clues: घर की खुली छत पर सोना, और Kannada का शब्द Avva।'),
  choice('self','Extract 2','“I want to be independent”','Avva की यह बात उनके बारे में बहुत कुछ कहती है।',
    'What does this wish show?',['She wants to look clever','She wants to depend on herself','Others are forcing her'],1,
    {0:'किसी को दिखाने की बात नहीं है।',2:'यह फ़ैसला पूरी तरह उनका अपना था।'},
    ['Independent का उल्टा शब्द सोचो: dependent।'],'वो self-sufficient होना चाहती थीं, यानी अपना काम ख़ुद कर सकें।'),
  choice('assume','Extract 2','A quick judgement','लेखिका ने सफ़ेद बाल, झुर्रियाँ और चश्मा गिनाए।',
    'What was the girl assuming?',['That old people cannot learn','That Avva was unwell','That Kannada is a hard language'],0,
    {1:'बीमारी की कोई बात नहीं थी।',2:'उसने भाषा के बारे में कुछ नहीं कहा।'},
    ['उसने सिर्फ़ उम्र की निशानियाँ गिनाईं। उनसे क्या मान लिया?'],'Assumption यानी बिना जाँचे मान लेना। Avva ने उसे ग़लत साबित किया।'),
  teach('kashi','Thinking','Why Kashi Yatre matters',
    'Kashi Yatre सिर्फ़ एक novel नहीं है। Avva को protagonist में अपनी ज़िंदगी दिखती थी।',
    'उसे न पढ़ पाने के दुख ने उन्हें सीखने की ताक़त दी। और अंत में वही किताब gift बनी, जिसे उन्होंने ख़ुद पढ़ा। शुरुआत भी वही, मंज़िल भी वही।'),
  teach('qualities','Thinking','What kind of person is Avva?',
    'हर quality के साथ एक सबूत जोड़ो। Determined: deadline तय की। Hard-working: ख़ूब homework किया।',
    'Humble यानी विनम्र: अपनी granddaughter को teacher मानकर पैर छुए। Loving: सब बच्चों की पढ़ाई का ध्यान रखा।'),
  choice('humble','Thinking','Match quality and proof','सबूत: 62 की उम्र में बारह साल की लड़की के पैर छूना।',
    'Which quality does this prove best?',['Pride','Humility','Fear'],1,
    {0:'घमंडी इंसान ऐसा कभी नहीं करता।',2:'डर नहीं, यह सम्मान था।'},
    ['अपने से छोटे से सीखकर उसे सम्मान देना क्या कहलाता है?'],'Humility यानी विनम्रता।'),
  teach('feet','Thinking','The lesson of the touch',
    'पैर छूने वाला पल क्या सिखाता है? Teacher का सम्मान उम्र, gender और रिश्ते से ऊपर है।',
    'और यह भी कि सीखने वाला बड़ा भी हो सकता है, और सिखाने वाला छोटा भी।'),
  choice('theme','Thinking','The big idea','Theme यानी पूरी कहानी का मुख्य विचार।',
    'Which sentence states the theme best?',['Magazines should come on time','Grandmothers tell good stories','With determination, it is never too late to learn'],2,
    {0:'यह कहानी का छोटा सा हिस्सा है।',1:'बात सही हो सकती है, पर कहानी इसके बारे में नहीं है।'},
    ['Avva ने अपने काम से क्या साबित किया?'],'पक्का इरादा हो, तो उम्र रुकावट नहीं बनती।'),
  teach('answer','Writing an answer','Build a full answer',
    'सवाल: Avva को किसी और से पूछने में शर्म क्यों आई? पहले point लिखो: she did not want others to know that she could not read.',
    'फिर कहानी से proof: she waited a whole week for the girl. अंत में मतलब: she had pride, and she hated being dependent.'),
  choice('edu','Thinking','Education and freedom','Avva के घर में पैसे की कमी नहीं थी।',
    'What does the story say about education?',['It gives freedom that money cannot','It is only for the young','It is needed only for jobs'],0,
    {1:'Avva ने 62 की उम्र में सीखा।',2:'Avva को नौकरी नहीं चाहिए थी।'},
    ['पैसे होते हुए भी Avva helpless क्यों थीं?'],'पढ़ पाने से जो आज़ादी मिली, वो पैसे से नहीं मिल सकती थी।'),
  teach('recap','Recap','Ready to write',
    'Point, proof, meaning: हर answer में ये तीन हिस्से रखो।',
    'Theme याद रखो: सीखने की कोई उम्र नहीं, और सिखाने वाले का सम्मान हमेशा।')
]
function scene({id,beat,p,solved}:Frame){
  switch(id){
    case 'how':return beat===0?<Pairs p={p} split={120} rows={[['who?','the people in it','gold'],['where?','the place','green'],['when?','the time','blue'],['feeling?','the mood','violet']]}/>:<><Tile x={100} y={120} w={150} h={60} tone="gold">an answer</Tile><path d="M182 120H222M212 111L224 120L212 129" fill="none" stroke="#19283e" strokeWidth="2"/><Show p={p*2+.01}><Tile x={306} y={120} w={150} h={60} tone="green">a clue</Tile></Show></>
    case 'strong':return <><Person who="avva" x={120} y={200} s={1.4}/><Tile x={284} y={116} w={180} h={56} tone={solved?'green':'gold'}>{solved?'strong-willed':'she never cried'}</Tile></>
    case 'silent':return <><Person who="avva" x={270} y={200} s={1.3} mood="sad"/><Person who="girl" x={130} y={200} s={1.1} mood="worried"/><Speech x={150} y={38} lines={['Are you all right?']} tail={[136,74]}/><T x={200} y={234} c={'sx-mid '+(solved?'sx-green':'sx-red')}>{solved?'too emotional to speak':'only a nod'}</T></>
    case 'mood':return <Pairs p={p} split={150} rows={beat===0?[['full moon','a calm, quiet night','blue'],['sat next to me','closeness','gold'],['hand on forehead','love and care','red']]:[['open terrace','a village home','green'],['“Avva”','a Kannada word','gold']]}/>
    case 'self':return <><Person who="avva" x={106} y={200} s={1.35} mood="happy"/><Tile x={280} y={92} w={190} h={48} tone="red">dependent</Tile><path d="M280 122V148M271 138L280 150L289 138" fill="none" stroke="#19283e" strokeWidth="2.4"/><Tile x={280} y={176} w={190} h={48} tone={solved?'green':'gold'}>{solved?'self-sufficient':'?'}</Tile></>
    case 'assume':return <><Person who="girl" x={90} y={196} s={1.1} mood="laugh"/><Person who="avva" x={300} y={196} s={1.3} mood="happy"/><T x={196} y={90}>grey hair</T><T x={196} y={116}>wrinkles</T><T x={196} y={142}>glasses</T><T x={200} y={232} c={'sx-mid '+(solved?'sx-green':'sx-red')}>{solved?'“the old cannot learn”: wrong!':'so what did she assume?'}</T></>
    case 'kashi':return beat===0?<><Book x={110} y={114} s={1.5} title="Kashi Yatre"/><T x={200} y={120} c="sx-big">=</T><Person who="avva" x={292} y={180} s={1.25} mood="happy"/><T x={200} y={222} c="sx-mid">a mirror of her own life</T></>:<Steps p={p} tone="gold" items={['she cannot read it','so she decides to learn','it becomes her gift','she reads the title herself']}/>
    case 'qualities':return <Pairs p={p} split={142} rows={beat===0?[['determined','she set a deadline','red'],['hard-working','she did a lot of homework','gold']]:[['humble','she bowed to a child','violet'],['loving','she made the family study','green']]}/>
    case 'humble':return <><Tile x={104} y={110} w={170} h={64} tone="gold" c="">touched the girl’s feet</Tile><path d="M196 110H222M212 101L224 110L212 119" fill="none" stroke="#19283e" strokeWidth="2"/><Tile x={308} y={110} w={150} h={64} tone={solved?'green':'plain'}>{solved?'humility':'?'}</Tile></>
    case 'feet':return beat===0?<><T x={200} y={50} c="sx-mid">respect for a teacher is above</T>{['age','gender','family ties'].map((t,i)=><Show key={t} p={i?during(p,i*.25,i*.25+.2):1}><Tile x={72+i*128} y={126} w={118} h={60} tone={(['gold','blue','violet'] as const)[i]}>{t}</Tile></Show>)}</>:<><Person who="girl" x={124} y={190} s={1.1} mood="happy"/><Person who="avva" x={276} y={190} s={1.25} mood="happy"/><T x={124} y={224} c="sx-mid">young teacher</T><T x={276} y={224} c="sx-mid">older student</T></>
    case 'theme':return <><Slate x={200} y={96} s={2} text="ಅ"/><T x={200} y={190} c={'sx-mid '+(solved?'sx-green':'sx-red')}>{solved?'it is never too late to learn':'the big idea?'}</T></>
    case 'answer':return <>{([['1. point','She was ashamed of it','gold'],['2. proof','She waited a whole week','green'],['3. meaning','She hated being dependent','blue']] as const).map(([a,b,tone],i)=><Show key={a} p={i===0||(beat===1&&i===1)?1:beat===1?during(p,.4,.7):0}><Tile x={74} y={64+i*66} w={128} h={48} tone={tone}>{a}</Tile><T x={150} y={70+i*66} at="start">{b}</T></Show>)}</>
    case 'edu':return <><Tile x={104} y={110} w={160} h={64} tone="gold">money</Tile><T x={200} y={118} c="sx-big">{solved?'<':'?'}</T><Tile x={296} y={110} w={160} h={64} tone="green">reading</Tile><T x={200} y={204} c={'sx-mid '+(solved?'sx-green':'sx-red')}>{solved?'reading set her free':'which one made her free?'}</T></>
    case 'recap':return beat===0?<Steps p={p} items={['point','proof','meaning']} tone="gold"/>:<><Person who="avva" x={110} y={204} s={1.35} mood="happy"/><Tile x={280} y={92} w={200} h={48} tone="green" c="">no age bar for learning</Tile><Tile x={280} y={156} w={200} h={48} tone="violet" c="">respect every teacher</Tile></>
  }
}
export const lesson:Lesson={id:'eng9-3',eyebrow:'Class 9 English · Kaveri Unit 1 · 3',title:'Thinking about the story',heading:'What does Avva teach us?',
  intro:'Read closely for clues, match qualities with proof, and build a full answer.',outline:['Extracts','Mood','Qualities','Theme','Writing an answer'],done:'You can explain the story',steps,scene}
