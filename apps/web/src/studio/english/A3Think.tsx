import {teach,choice,type Frame,type Lesson} from '../science/LessonPlayer'
import {Valley,Person,Speech,Envelope,Note,Pairs,Rain,Steps,Cloud,PostOffice,T,Show,Tile,during} from './story'

// "A Letter to God", Thinking about the Text, questions 1 to 6, and the speaking task.
const steps=[
  teach('proof','Faith','How do we know he believed?',
    'सिर्फ़ यह कहना काफ़ी नहीं कि Lencho को भरोसा था। अच्छे answer में कहानी से सबूत दो।',
    'पहला सबूत: उसने चिट्ठी सीधे God को लिखी। दूसरा: पैसे देखकर वो ज़रा भी हैरान नहीं हुआ। तीसरा: कम पैसे मिलने पर भी उसने God पर शक नहीं किया।'),
  choice('evidence','Faith','Pick the best evidence','सवाल है: Lencho को God पर पूरा भरोसा था, कैसे पता चलता है?',
    'Which detail proves his complete faith?',['He was a hard worker','The money did not surprise him','He lived on a hill'],1,
    {0:'मेहनती होना और भरोसा होना अलग बातें हैं।',2:'घर की जगह से भरोसे का पता नहीं चलता।'},
    ['कौन-सी बात सिर्फ़ वही करेगा जिसे जवाब का पक्का यक़ीन हो?'],'उसे पहले से यक़ीन था कि पैसे आएँगे, इसलिए हैरानी नहीं हुई।'),
  teach('boss','The postmaster','Kind, and clever too',
    'Postmaster ने पैसे इसलिए भेजे क्योंकि Lencho के भरोसे ने उसे छू लिया। वो उसकी मदद भी करना चाहता था।',
    'पर अपना नाम क्यों नहीं लिखा? सोचो, अगर Lencho को पता चलता कि पैसे post office से आए हैं, तो क्या होता?'),
  choice('sign','The postmaster','The one-word signature','चिट्ठी में sign की जगह सिर्फ़ एक शब्द था।',
    'Why did he sign the letter “God”?',['So that Lencho’s faith would not break','To make fun of Lencho','Because he forgot his own name'],0,
    {1:'वो पहले हँसा ज़रूर था, पर फिर गंभीर हो गया और अपने पैसे दिए।',2:'यह सोच-समझकर किया गया था।'},
    ['अपना नाम लिखता, तो Lencho क्या समझता?'],'Lencho को लगना चाहिए था कि जवाब God ने ही दिया है।'),
  choice('find','Faith','Did he try to find out?','Lencho ने किसी से नहीं पूछा कि पैसे किसने भेजे।',
    'Why did he not ask who sent the money?',['He was too shy','He had no time','He was sure it was God'],2,
    {0:'जो आदमी गुस्से में दूसरी चिट्ठी लिख दे, वो शर्मीला नहीं है।',1:'उसके पास दूसरी चिट्ठी लिखने का समय तो था।'},
    ['उसके मन में कोई शक था क्या?'],'उसे कोई शक ही नहीं था, इसलिए पूछने की ज़रूरत नहीं लगी।'),
  teach('irony','Irony','The opposite of what we expect',
    'Irony तब होती है जब नतीजा उम्मीद का उल्टा निकले, और हम वो बात जानते हों जो character नहीं जानता।',
    'यहाँ हम क्या उम्मीद करते हैं? कि मदद करने वालों को धन्यवाद मिलेगा।',
    'होता क्या है? Lencho उन्हीं लोगों को crooks कहता है, जिन्होंने अपनी जेब से उसकी मदद की। यही इस कहानी की irony है।'),
  choice('irony-story','Irony','Say it exactly','Exam में irony को एक वाक्य में लिखना होता है।',
    'What is the irony at the end?',['The hail destroyed the corn','Lencho wrote two letters','He calls his helpers thieves'],2,
    {0:'यह दुखद है, पर irony नहीं।',1:'दो चिट्ठियाँ लिखना उल्टी बात नहीं है।'},
    ['Helpers को क्या मिलना चाहिए था, और मिला क्या?'],'जिन्होंने मदद की, उन्हीं पर चोरी का इल्ज़ाम लगा।'),
  choice('irony-own','Irony','Spot it outside the story','अब कहानी से बाहर का एक example।',
    'Which of these is ironic?',['A swimming coach is afraid of water','A baker sells bread','It rains in July'],0,
    {1:'यह तो वही है जिसकी उम्मीद थी।',2:'July में बारिश होना आम बात है।'},
    ['किसमें बात उम्मीद से ठीक उल्टी है?'],'Coach से उम्मीद होती है कि वो पानी में सबसे निडर हो।'),
  teach('person','Character','What kind of man is he?',
    'कुछ शब्द देखो। Naive यानी भोला, जो दुनिया को कम समझता है। Unquestioning यानी बिना सवाल किए मानने वाला।',
    'Ungrateful यानी एहसान न मानने वाला। Greedy यानी लालची। अब सोचो, कौन-सा शब्द Lencho पर सच में ठीक बैठता है, और क्यों।'),
  choice('word','Character','Choose with a reason','Lencho को पता ही नहीं था कि पैसे post office वालों ने दिए।',
    'Which pair describes Lencho best?',['Greedy and selfish','Naive and unquestioning','Clever and careful'],1,
    {0:'उसने उतना ही माँगा जितना खेत और घर के लिए चाहिए था।',2:'सोच-समझकर चलने वाला पहले पता करता कि पैसे किसने भेजे।'},
    ['उसने God पर शक किया? लोगों के बारे में सच पता किया?'],'उसका भरोसा बिना सवाल का है, और वो भोलेपन में ग़लत लोगों पर इल्ज़ाम लगाता है।'),
  teach('conflict','Conflict','Two kinds of conflict',
    'Conflict यानी टकराव। कहानी में पहला टकराव इंसान और nature के बीच है: ओले किसान की मेहनत मिटा देते हैं।',
    'दूसरा टकराव इंसान और इंसान के बीच है: Lencho को post office वालों पर भरोसा नहीं, जबकि वे उसकी मदद कर रहे थे।'),
  choice('which','Conflict','Which conflict is it?','“Lencho तय करता है कि पैसे डाक से नहीं आने चाहिए।”',
    'Which conflict does this show?',['Between humans','Between humans and nature','No conflict at all'],0,
    {1:'यहाँ मौसम की बात नहीं है।',2:'वो किसी पर शक कर रहा है। किस पर?'},
    ['शक किस पर है: मौसम पर, या लोगों पर?'],'यह लोगों पर अविश्वास है, यानी इंसानों के बीच का conflict।'),
  teach('speak','Speaking','Your own story',
    'अब तुम्हारी बारी। कभी ऐसी मुश्किल आई, जब लगा कि अब कोई चमत्कार ही बचा सकता है? एक मिनट में सुनाओ।',
    'तीन हिस्से रखो: मुश्किल क्या थी, किसने या किस बात ने मदद की, और तुमने क्या सीखा। Past tense में बोलो।'),
  teach('recap','Recap','Ready for the exam',
    'Lencho: गहरा भरोसा, पर भोला। Postmaster: दयालु और समझदार।',
    'Irony: मदद करने वाले ही चोर कहलाए। Conflict: एक nature से, एक इंसानों के बीच।')
]
function scene({id,beat,p,solved}:Frame){
  switch(id){
    case 'proof':return beat===0?<><Person who="lencho" x={86} y={200} s={1.3}/><Tile x={270} y={90} w={210} h={48} tone="gold" c="">what you think</Tile><T x={270} y={134} c="sx-big">+</T><Tile x={270} y={170} w={210} h={48} tone="green" c="">proof from the story</Tile></>:<Steps tone="green" p={p} items={['He wrote straight to God','The money did not surprise him','He never doubted God']}/>
    case 'evidence':return <><Person who="lencho" x={110} y={190} s={1.25} hands={[-26,-50,26,-50]}/><Note x={110} y={126}/><Tile x={280} y={110} w={180} h={56} tone={solved?'green':'gold'} c="">{solved?'no surprise at all':'faith: the proof is ?'}</Tile></>
    case 'boss':return <PostOffice label={beat===0?'moved by such faith':'why hide his own name?'}><Person who="boss" x={200} y={214} s={1.2} mood="happy" hands={[-24,-40,32,-62]}/>{beat===0?<Envelope x={246} y={134} s={.8} to="To God"/>:<Speech x={306} y={78} lines={['What if he','finds out?']} tail={[226,102]} p={p*2}/>}</PostOffice>
    case 'sign':return <><Envelope x={108} y={118} s={1.7}/><Tile x={284} y={112} w={170} h={90} tone="plain" c="sx-big">God</Tile>{solved&&<T x={200} y={214} c="sx-mid sx-green">his faith stays safe</T>}</>
    case 'find':return <PostOffice label={solved?'he had no doubt':'he asked nobody'}><Person who="lencho" x={200} y={214} s={1.2} hands={[-26,-50,26,-50]}/><Note x={200} y={152}/></PostOffice>
    case 'irony':return beat===0?<><Tile x={96} y={110} w={160} h={64} tone="blue">we expect this</Tile><path d="M204 96L196 112H208L198 128" fill="none" stroke="#a5351c" strokeWidth="4" strokeLinejoin="round"/><Show p={during(p,.25,.6)}><Tile x={308} y={110} w={160} h={64} tone="red">the opposite</Tile></Show><T x={200} y={196} c="sx-big">irony</T></>:
      beat===1?<><Person who="boss" x={100} y={190} s={1.15} mood="happy"/><Person who="lencho" x={300} y={190} s={1.15} mood="happy"/><Speech x={256} y={36} lines={['Thank you!']} tail={[290,60]} p={p*2}/><T x={200} y={228} c="sx-mid">what we expect</T></>:
      <><Person who="boss" x={100} y={190} s={1.15} mood="surprise"/><Person who="lencho" x={300} y={190} s={1.15} mood="angry" hands={[-40,-76,20,-40]}/><Speech x={246} y={36} lines={['Crooks!']} tail={[288,60]} p={p*2}/><T x={200} y={228} c="sx-mid sx-red">what really happens</T></>
    case 'irony-story':return <><Person who="boss" x={110} y={186} s={1.15} mood={solved?'surprise':'happy'}/><Person who="lencho" x={290} y={186} s={1.15} mood="angry"/><T x={110} y={220}>gave his own money</T><T x={290} y={220}>{solved?'calls them thieves':'says ?'}</T></>
    case 'irony-own':return <><Tile x={200} y={76} w={250} h={48} tone="blue">{solved?'a coach: fearless':'what we expect'}</Tile><T x={200} y={132} c="sx-big sx-red">≠</T><Tile x={200} y={176} w={250} h={48} tone="red">{solved?'afraid of water':'what we get'}</Tile></>
    case 'person':return <Pairs p={p} split={170} rows={beat===0?[['naive','trusts too easily','gold'],['unquestioning','believes without asking','green']]:[['ungrateful','does not say thanks','red'],['greedy','wants more than he needs','violet']]}/>
    case 'word':return <><Person who="lencho" x={100} y={200} s={1.35}/><Tile x={272} y={92} w={190} h={48} tone={solved?'green':'gold'}>{solved?'naive':'?'}</Tile><Tile x={272} y={154} w={190} h={48} tone={solved?'green':'gold'}>{solved?'unquestioning':'?'}</Tile></>
    case 'conflict':return beat===0?<Valley storm={1} down={p} label="humans and nature"><Cloud x={120} y={36} s={1.2} fill="#8d9bb0"/><Cloud x={300} y={36} s={1.2} fill="#7f8da3"/><Rain hail from={66}/><Person who="lencho" x={200} y={218} mood="worried" hands={[-14,-108,14,-108]}/></Valley>:<PostOffice label="humans and humans"><Person who="lencho" x={110} y={214} s={1.1} mood="angry" hands={[-20,-40,42,-74]}/><Person who="postman" x={240} y={214} mood="surprise"/><Person who="boss" x={312} y={214} mood="surprise"/></PostOffice>
    case 'which':return <><Person who="lencho" x={96} y={186} s={1.2} mood="angry"/><Tile x={270} y={82} w={200} h={48} tone={solved?'plain':'blue'}>nature</Tile><Tile x={270} y={148} w={200} h={48} tone={solved?'green':'gold'}>other people</Tile><T x={200} y={226} c={'sx-mid '+(solved?'sx-green':'sx-red')}>{solved?'he does not trust people':'whom does he doubt?'}</T></>
    case 'speak':return beat===0?<><Person who="boy" x={110} y={210} s={1.3} mood="plain" hands={[-21,-40,30,-70]}/><Speech x={262} y={70} lines={['Once, I was in','great trouble...']} tail={[136,88]} p={Math.max(.01,p*2)}/><T x={262} y={170} c="sx-big">1 minute</T></>:<Steps p={p} items={['What was the trouble?','Who or what helped?','What did you learn?']}/>
    case 'recap':return <Pairs p={p} split={150} rows={beat===0?[['Lencho','deep faith, but naive','gold'],['postmaster','kind and thoughtful','blue']]:[['irony','helpers are called thieves','red'],['conflict 1','humans and nature','green'],['conflict 2','humans and humans','violet']]}/>
  }
}
export const lesson:Lesson={id:'eng10-3',eyebrow:'Class 10 English · A Letter to God 3',title:'Thinking about the story',heading:'Why is the ending so strange?',
  intro:'Find proof in the story, explain the irony, and decide what kind of man Lencho is.',outline:['Faith','The postmaster','Irony','Character','Conflict'],done:'You can explain the story',steps,scene}
