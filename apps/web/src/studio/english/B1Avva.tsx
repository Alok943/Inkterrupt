import type {ReactNode} from 'react'
import {teach,choice,type Frame,type Lesson} from '../science/LessonPlayer'
import {Scene,Person,Speech,Pairs,Steps,Bus,Book,Temple,House,Slate,T,Show,Tile,during,clamp,ink} from './story'

// NCERT Class 9, Kaveri, Unit 1, "How I Taught My Grandmother to Read" by Sudha Murty: reflect and respond, and Part I. Retold in our own words.
const steps=[
  teach('why','Before you read','Why learn to read?',
    'सोचो, अगर तुम पढ़ न पाते, तो आज कौन-से काम अटक जाते? Bus का board, दवा का नाम, दोस्त का message।',
    'पढ़ना सिर्फ़ school के लिए नहीं है। इससे इंसान independent बनता है, यानी अपने काम के लिए दूसरों पर निर्भर नहीं रहता।'),
  teach('words','Before you read','Words you will need',
    'Protagonist यानी कहानी का मुख्य पात्र। Episode यानी कहानी का एक हिस्सा। Debate यानी बहस या चर्चा।',
    'Eagerly यानी बेसब्री से। Concentration यानी पूरा ध्यान। Convincing यानी जिस पर यक़ीन हो जाए।'),
  choice('episode','Before you read','Use the word','TV serial रोज़ थोड़ा-थोड़ा आता है।',
    'I missed yesterday’s ___ of the serial.',['protagonist','debate','episode'],2,
    {0:'Protagonist तो मुख्य पात्र है।',1:'Debate यानी चर्चा।'},
    ['कहानी का एक दिन का हिस्सा क्या कहलाता है?'],'Serial का एक हिस्सा episode होता है।'),
  teach('village','The story','A village in north Karnataka',
    'यह कहानी Sudha Murty की है। वो क़रीब बारह साल की थीं, और north Karnataka के एक गाँव में अपने grandparents के साथ रहती थीं।',
    'आने-जाने के साधन कम थे। सुबह का अख़बार दोपहर में पहुँचता, और weekly magazine एक दिन देर से। सब bus का बेसब्री से इंतज़ार करते थे।'),
  choice('late','Check','Cause and effect','Cause यानी वजह, effect यानी नतीजा।',
    'Why did the newspaper reach the village late?',['Nobody wanted to read it','The transport system was poor','It was printed in the afternoon'],1,
    {0:'सब तो बेसब्री से उसका इंतज़ार करते थे।',2:'वो सुबह का ही अख़बार था।'},
    ['अख़बार गाँव तक किस चीज़ से आता था?'],'Cause: कम साधन। Effect: अख़बार दोपहर में आता।'),
  teach('triveni','The story','A writer everyone loved',
    'Triveni Kannada की बहुत लोकप्रिय लेखिका थीं। उनकी भाषा आसान थी, और बात मन में उतर जाती थी।',
    'वो आम लोगों के मन की उलझनों पर लिखती थीं। उनका देहांत कम उम्र में हो गया, पर लोग आज भी उनके novels पसंद करते हैं।'),
  teach('kashi','The story within the story','Kashi Yatre',
    'उनका novel Kashi Yatre हर हफ़्ते Karmaveera magazine में आता था। उसमें एक बूढ़ी औरत की ardent, यानी गहरी, इच्छा है: एक बार Kashi जाना।',
    'उसी कहानी में एक अनाथ लड़की है, जिसकी शादी के लिए पैसे नहीं हैं। बूढ़ी औरत अपनी सारी बचत उसे दे देती है, और Kashi नहीं जाती।'),
  choice('gave','Check','What mattered more?','बूढ़ी औरत का सपना Kashi जाना था।',
    'Why did the old lady give away her savings?',['The girl’s happiness mattered more to her','She was afraid of the journey','She did not believe in Kashi'],0,
    {1:'डर की कोई बात नहीं बताई गई।',2:'वो Kashi को बहुत मानती थी। इसीलिए यह त्याग बड़ा है।'},
    ['पैसे किसके काम आए?'],'उसने अपने सपने से ऊपर लड़की की ख़ुशी को रखा।'),
  teach('read','The story','Every Wednesday',
    'Grandmother का नाम Krishtakka था। वो कभी school नहीं गईं, इसलिए पढ़ नहीं सकती थीं। हर Wednesday लेखिका उन्हें नया episode पढ़कर सुनाती।',
    'वो सारे काम भूलकर पूरे ध्यान से सुनतीं, और बाद में पूरा हिस्सा ज़बानी दोहरा देतीं।',
    'फिर मंदिर के आँगन में सहेलियों से उस पर चर्चा करतीं, जबकि बच्चे वहीं hide and seek खेलते।'),
  choice('same','Check','Why this novel?','Krishtakka भी कभी Kashi नहीं गई थीं।',
    'Why did she care so much about this story?',['She knew the writer','She saw herself in the old lady','It was the only story in the magazine'],1,
    {0:'ऐसा कहीं नहीं बताया गया।',2:'ऐसा नहीं कहा गया। वजह उसके दिल से जुड़ी है।'},
    ['Novel की protagonist और Krishtakka में क्या एक जैसा है?'],'She identified with the protagonist: उसे उसमें अपनी झलक दिखती थी।'),
  teach('wedding','The story','A week away',
    'एक बार लेखिका cousins के साथ पास के गाँव में शादी में गई। बड़े लोग व्यस्त थे, इसलिए बच्चे आज़ादी savour कर रहे थे, यानी पूरा मज़ा ले रहे थे।',
    'गई थी दो-एक दिन के लिए, पर एक हफ़्ता रुक गई।'),
  teach('tears','The story','Avva in tears',
    'लौटकर देखा, तो Avva की आँखों में आँसू थे। Avva यानी माँ, north Karnataka की Kannada में। लेखिका उन्हें यही बुलाती थी।',
    'उसने Avva को मुश्किल से मुश्किल समय में भी रोते नहीं देखा था। पूछा, पर Avva ने बस सिर हिला दिया।'),
  teach('terrace','The story','Under a full moon',
    'गर्मी की रात, खुली छत, और पूरा चाँद। Avva पास आकर बैठीं और अपनी कहानी सुनाने लगीं।',
    'बचपन में माँ नहीं रहीं। पिता ने दूसरी शादी कर ली। तब लड़कियों की पढ़ाई ज़रूरी नहीं समझी जाती थी, इसलिए वो school नहीं गईं।',
    'जल्दी शादी हुई, फिर बच्चे, फिर grandchildren। उन्हें न पढ़ पाने का अफ़सोस था, इसलिए उन्होंने सब बच्चों को अच्छा पढ़ाया।'),
  choice('school','Check','Find the cause','Effect: Krishtakka कभी school नहीं गईं।',
    'What was the main cause?',['She did not like books','The school was closed','Girls’ education was not valued then'],2,
    {0:'उन्हें तो कहानियों से बहुत प्यार था।',1:'School बंद होने की बात नहीं है।'},
    ['उस समय लोग लड़कियों की पढ़ाई के बारे में क्या सोचते थे?'],'लोग लड़कियों की पढ़ाई को ज़रूरी नहीं मानते थे, और उनका साथ देने वाला भी कोई नहीं था।'),
  teach('recap','Recap','Part I in four steps',
    'हर हफ़्ते एक episode, और सुनने वाली Avva। फिर एक हफ़्ता कोई पढ़ने वाला नहीं था।',
    'Avva क्यों रोईं? पूरा जवाब Part II में है। अपना अंदाज़ा लगाओ: लेखिका उनकी मदद कैसे कर सकती है?')
]
const Village=({label,children,night}:{label?:string,children?:ReactNode,night?:boolean})=><Scene sky={night?'#31456b':'#dcebf5'} label={label}><path d="M6 150Q110 118 210 142T394 134V224H6Z" fill={night?'#4d6a5c':'#a9c79a'}/>{!night&&<><House x={70} y={160} s={.9}/><House x={134} y={150} s={.65}/><g><path d="M340 160V104" stroke="#7a5a3a" strokeWidth="7"/><circle cx="340" cy="88" r="28" fill="#7fb06c" {...ink}/></g></>}<path d="M6 186H394V224H6Z" fill={night?'#6d5f55':'#d9c193'}/>{children}</Scene>
const Magazine=({x,y,s=1}:{x:number,y:number,s?:number})=><g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s})`}><path d="M0-16Q-16-24-32-16V16Q-16 8 0 16Q16 8 32 16V-16Q16-24 0-16ZM0-16V16" fill="#fffdf6" {...ink}/><rect x="-26" y="-12" width="18" height="12" fill="#e9b6a4"/><path d="M8-10h16M8-4h16M8 2h12M-26 6h16" stroke="#8b93a3" strokeWidth="2"/></g>

function scene({id,beat,p,solved}:Frame){
  switch(id){
    case 'why':return beat===0?<>{([['bus board','12A'],['medicine','Rx'],['message','Hi!']] as const).map(([n,t],i)=><Show key={n} p={i?during(p,i*.25,i*.25+.2):1}><rect x={24+i*126} y="66" width="100" height="80" rx="10" fill={['#fbe7b8','#d2e8e3','#dce5f3'][i]} {...ink}/><T x={74+i*126} y={114} c="sx-big sx-flat">{t}</T><T x={74+i*126} y={176} c="sx-mid">{n}</T></Show>)}</>:<><Person who="girl" x={110} y={206} s={1.2} mood="happy" hands={[-24,-52,24,-52]}/><Magazine x={110} y={140} s={.9}/><path d="M170 130H216M206 122L218 130L206 138" fill="none" {...ink}/><Tile x={304} y={130} w={160} h={56} tone="green">independent</Tile></>
    case 'words':return <Pairs p={p} split={146} rows={beat===0?[['protagonist','main character','gold'],['episode','one part of a story','blue'],['debate','a discussion','green'],['community','people of one area','plain']]:[['eagerly','with great interest','gold'],['concentration','full attention','blue'],['convincing','easy to believe','green'],['guided','showed the way','plain']]}/>
    case 'episode':return <><rect x="126" y="44" width="148" height="100" rx="8" fill="#26364f" {...ink}/><rect x="136" y="54" width="128" height="80" rx="4" fill="#dcebf5"/><T x={200} y={101} c="sx-mid sx-flat">{solved?'Episode 12':'part 12'}</T><path d="M176 144L166 162M224 144L234 162" {...ink}/><T x={200} y={204} c={'sx-mid '+(solved?'sx-green':'sx-red')}>{solved?'one part of a story':'one part = ?'}</T></>
    case 'village':return <Village label={beat===0?'a girl of twelve, in her village':'the bus brings the paper, late'}>{beat===0?<><Person who="girl" x={210} y={212} mood="happy"/><Person who="avva" x={262} y={212} mood="happy"/></>:<><Bus x={-40+240*clamp(p*1.4)} y={214}/><Person who="girl" x={318} y={212} mood="happy" hands={[-24,-96,24,-40]}/><Person who="avva" x={364} y={212} s={.95}/></>}</Village>
    case 'late':return <><g transform="translate(0 -40)"><Bus x={106} y={170} s={1.05}/></g><path d="M196 104H226M216 96L228 104L216 112" fill="none" {...ink}/><rect x="246" y="72" width="116" height="66" rx="3" fill="#fffdf6" {...ink}/><T x={304} y={94} c="sx-flat">NEWS</T><path d="M256 104H352M256 114H352M256 124H320" stroke="#8b93a3" strokeWidth="2.5"/><T x={106} y={176} c="sx-mid">cause: {solved?'poor transport':'?'}</T><T x={304} y={176} c="sx-mid">effect: late</T></>
    case 'triveni':return <><Book x={90} y={118} s={1.4} title="Triveni" fill="#6d5aa8"/>{(beat===0?['a much-loved Kannada writer','easy style','convincing stories']:['ordinary people','the troubles of the mind','still read today']).map((t,i)=><Show key={t} p={i?during(p,i*.28,i*.28+.2):1}><Tile x={270} y={66+i*54} w={232} h={42} tone={(['gold','blue','green'] as const)[i]} c="">{t}</Tile></Show>)}</>
    case 'kashi':return beat===0?<Scene sky="#f7e3c0" label="her ardent wish: to see Kashi"><Temple x={300} y={176} s={1.35}/><path d="M6 176H394V224H6Z" fill="#8fb9dc"/><path d="M30 192q14-7 28 0t28 0M250 204q14-7 28 0t28 0" fill="none" stroke="#fff" strokeWidth="2.5"/><path d="M6 206Q90 184 180 214V224H6Z" fill="#c9b27a" {...ink}/><Person who="avva" x={100} y={206} mood="happy" hands={[-4,-62,6,-62]}/></Scene>:<Scene sky="#f7e3c0" label="her savings go to the orphan girl"><Temple x={336} y={150} s={.7}/><path d="M6 186H394V224H6Z" fill="#d9c193"/><Person who="avva" x={132} y={212} s={1.1} mood="happy" hands={[-20,-40,36,-58]}/><Person who="girl" x={248} y={212} s={1.1} mood="surprise" hands={[-34,-56,20,-40]}/><g transform={`translate(${170+38*clamp(p*1.5)} 146)`}><path d="M-13-8Q-22 14 0 14T13-8Q0-2-13-8ZM-9-9L-13-19H13L9-9" fill="#c8452b" {...ink}/></g></Scene>
    case 'gave':return <><Tile x={104} y={86} w={170} h={56} tone="gold" c="">her trip to Kashi</Tile><Tile x={296} y={86} w={170} h={56} tone="green" c="">the girl’s happiness</Tile><T x={200} y={160} c="sx-big">{solved?'<':'?'}</T><T x={200} y={206} c={'sx-mid '+(solved?'sx-green':'sx-red')}>{solved?'happiness mattered more':'which mattered more?'}</T></>
    case 'read':return beat===2?<Village label="a debate in the temple courtyard"><Temple x={222} y={188} s={1.1}/><Person who="avva" x={140} y={214} s={.95} mood="happy" hands={[-20,-40,30,-72]}/><Person who="wife" x={296} y={214} s={.95} mood="surprise"/><Person who="girl" x={362} y={208} s={.6} mood="laugh"/></Village>:<Scene sky="#f3e6c9" label={beat===0?'Avva listens, the girl reads':'every line by heart'}><path d="M6 190H394V224H6Z" fill="#c9a26a"/><Person who="avva" x={260} y={212} s={1.15} mood="happy" hands={beat===1?[-34,-78,34,-78]:[-6,-52,6,-52]}/><Person who="girl" x={136} y={212} s={1} mood={beat===0?'plain':'surprise'} hands={[-22,-54,22,-54]}/><Magazine x={136} y={156} s={.8}/>{beat===0&&<Speech x={150} y={54} lines={['This week…']} tail={[142,98]} p={p*2}/>}</Scene>
    case 'same':return <><Person who="avva" x={96} y={176} s={1.2}/><T x={96} y={206} c="sx-mid">Krishtakka</T><Book x={300} y={116} s={1.4} title="Kashi Yatre"/><T x={300} y={206} c="sx-mid">the old lady</T><T x={200} y={122} c={'sx-big '+(solved?'sx-green':'sx-red')}>{solved?'=':'?'}</T>{solved&&<T x={200} y={242} c="sx-mid sx-green">both never saw Kashi</T>}</>
    case 'wedding':return <Village label={beat===0?'savouring the freedom':'two days became a week'}>{beat===0?<><path d="M150 60Q200 84 250 60" fill="none" stroke="#c8452b" strokeWidth="3"/>{[160,180,200,220,240].map((x,i)=><circle key={x} cx={x} cy={65+[0,6,8,6,0][i]} r="6" fill={i%2?'#c8452b':'#f0a52e'} {...ink} strokeWidth="1.2"/>)}<Person who="girl" x={170} y={212} mood="laugh" hands={[-28,-96,28,-96]}/><Person who="boy" x={228} y={212} s={.9} mood="laugh" hands={[-28,-98,28,-98]}/><Person who="boy" x={284} y={212} s={.75} mood="happy"/></>:<>{[1,2,3,4,5,6,7].map((d,i)=><Show key={d} p={i<2?1:during(p,(i-2)*.13,(i-2)*.13+.12)}><Tile x={56+i*48} y={62} w={42} h={42} tone={i<2?'green':'gold'}>{d}</Tile></Show>)}<Person who="girl" x={200} y={212} mood="happy"/></>}</Village>
    case 'tears':return <Scene sky="#f3e6c9" label={beat===0?'Avva means mother':'she only nods'}><path d="M6 190H394V224H6Z" fill="#c9a26a"/><rect x="34" y="40" width="70" height="60" fill="#dcebf5" {...ink}/><path d="M69 40V100M34 70H104" {...ink}/><Person who="avva" x={254} y={212} s={1.2} mood="sad"/><Person who="girl" x={146} y={212} s={1.05} mood="worried" hands={[-21,-40,34,-66]}/>{beat===1&&<Speech x={130} y={56} lines={['What is wrong?']} tail={[148,92]} p={p*2}/>}</Scene>
    case 'terrace':return beat===0?<Village night label="a summer night on the terrace"><circle cx="320" cy="58" r="26" fill="#fff3c0"/>{[[60,40],[120,70],[190,36],[250,84],[90,100]].map(([x,y])=><circle key={x} cx={x} cy={y} r="2" fill="#fff"/>)}<rect x="6" y="180" width="388" height="8" fill="#b98d57" {...ink}/><Person who="avva" x={180} y={218} s={1.05} hands={[-20,-40,38,-84]}/><Person who="girl" x={240} y={218} s={.9} mood="worried"/></Village>:<Steps p={p} tone={beat===1?'violet':'gold'} items={beat===1?['She lost her mother early','Her father married again','Girls were not sent to school']:['She married very young','Children, then grandchildren','She made sure they all studied']}/>
    case 'school':return <><Slate x={108} y={106} s={1.6} text={solved?'ಅ':'?'}/><Person who="avva" x={286} y={184} s={1.2} mood="sad"/><T x={200} y={222} c={'sx-mid '+(solved?'sx-green':'sx-red')}>{solved?'girls’ education was not valued':'why was she never taught?'}</T></>
    case 'recap':return beat===0?<Steps p={p} items={['A new episode every week','The girl reads, Avva listens','The girl is away for a week','Avva is found in tears']}/>:<><Person who="avva" x={120} y={200} s={1.3} mood="sad"/><Magazine x={280} y={112} s={1.7}/><T x={280} y={186} c="sx-big sx-red">?</T></>
  }
}
export const lesson:Lesson={id:'eng9-1',eyebrow:'Class 9 English · Kaveri Unit 1 · 1',title:'Avva and her story',heading:'She loved a story she could not read',
  intro:'Visit a village where the paper comes late, meet Avva, and find out why she is crying.',outline:['Before you read','The village','Kashi Yatre','The wedding','Avva’s childhood'],done:'You know Part I of the story',steps,scene}
