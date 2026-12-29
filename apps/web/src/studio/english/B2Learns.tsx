import type {ReactNode} from 'react'
import {teach,choice,number,type Frame,type Lesson} from '../science/LessonPlayer'
import {Scene,Person,Speech,Steps,Book,Slate,T,Show,Tile,during,clamp,ink} from './story'

// "How I Taught My Grandmother to Read", Part II, with Check Your Understanding. Retold in our own words.
const steps=[
  teach('hand','The story','She holds Avva’s hand',
    '62 साल की Avva आधी रात को 12 साल की बच्ची को अपनी ज़िंदगी सुना रही हैं। कोई वजह ज़रूर है।',
    'लेखिका उनसे immensely, यानी बेहद, प्यार करती है। वो झुककर उनका हाथ पकड़ती है और पूछती है कि मैं क्या मदद करूँ।'),
  teach('page','The story','A page she could not read',
    'जिस हफ़्ते लेखिका शादी में थी, Karmaveera हमेशा की तरह आई। Avva ने magazine खोली। Kashi Yatre की picture दिखी, पर शब्द समझ नहीं आए।',
    'उन्होंने कई बार पन्ने पर हाथ फेरा, जैसे उँगलियाँ ही पढ़ लेंगी। पर ऐसा कहाँ होता है।'),
  teach('ashamed','The story','Money could not help',
    'गाँव में किसी और से पढ़वा सकती थीं, पर उन्हें पूछने में शर्म आई। वो embarrassed थीं।',
    'घर में पैसे की कमी नहीं थी। फिर भी वो dependent और helpless महसूस कर रही थीं। जो इंसान अपने आप न पढ़ सके, उसके लिए पैसा किस काम का?'),
  choice('asked','Check','True or false?','“Avva ने गाँव में किसी और से Kashi Yatre पढ़वाई।”',
    'Is this statement true or false?',['True','False'],1,
    {0:'फिर वो लेखिका के लौटने का इंतज़ार क्यों करतीं?'},
    ['किसी से पूछने में उन्हें कैसा लगा?'],'False। उन्हें पूछने में शर्म आई, इसलिए उन्होंने किसी से नहीं पूछा।'),
  teach('decide','The story','A decision and a deadline',
    'Avva का फ़ैसला: कल से Kannada alphabet सीखूँगी, और ख़ूब मेहनत करूँगी।',
    'Deadline भी तय की: Dassara में Saraswati Puja का दिन। उस दिन तक एक novel ख़ुद पढ़ना है। क्योंकि वो independent बनना चाहती हैं।'),
  teach('laugh','The story','No age bar',
    'लेखिका हँस पड़ी। बाल सफ़ेद, हाथों पर झुर्रियाँ, आँखों पर चश्मा, और अब ABC? बचपने में उसने मज़ाक उड़ाया।',
    'Avva बस मुस्कुराईं। उनका जवाब था कि अच्छे काम का पक्का इरादा हो, तो हर रुकावट पार हो जाती है। सीखने की कोई उम्र नहीं होती।'),
  choice('goal','Check','What did she really want?','Avva ने alphabet सीखने की असली वजह ख़ुद बताई।',
    'Why did she want to learn to read?',['To be independent','To become a teacher','To win a prize'],0,
    {1:'Teacher तो आगे चलकर लेखिका बनीं।',2:'किसी इनाम की बात नहीं थी।'},
    ['वो किस पर निर्भर नहीं रहना चाहती थीं?'],'वो दूसरों पर निर्भर नहीं रहना चाहती थीं।'),
  teach('study','The story','A wonderful student',
    'अगले दिन से tuition शुरू। Avva पढ़तीं, दोहरातीं, लिखतीं और ज़ोर से सुनातीं। इतना homework करतीं कि देखकर हैरानी होती।',
    'Avva लेखिका की पहली student थीं। आगे चलकर वही लड़की Computer Science की teacher बनी, और सैकड़ों students को पढ़ाया।'),
  number('age','Check','How old is the student?','कहानी में दो उम्र बताई गई हैं।',
    'How old was the grandmother when she began?',62,'years',{'12':'यह teacher की उम्र है!','50':'यह दोनों उम्र का फ़र्क़ है।'},
    ['लेखिका 12 की थी। Avva उससे 50 साल बड़ी थीं।'],'Student 62 की, और teacher 12 की।'),
  teach('gift','The story','Dassara arrives',
    'लेखिका ने चुपके से Kashi Yatre ख़रीद ली, जो तब तक पूरी किताब बनकर छप चुकी थी।',
    'पूजा के दिन Avva ने उसे stool पर बिठाया, और frock का कपड़ा gift में दिया। फिर उन्होंने झुककर उसके पैर छू लिए!',
    'लेखिका taken aback थी, यानी एकदम चौंक गई। हमारे यहाँ छोटे बड़ों के पैर छूते हैं। यहाँ उल्टा हो गया था।'),
  choice('feet','Check','Why did she do that?','Avva ने कहा कि वो granddaughter के नहीं, किसी और के पैर छू रही हैं।',
    'Why did she touch the girl’s feet?',['She had dropped something','To respect her as a teacher','To say sorry'],1,
    {0:'उन्होंने यह सोच-समझकर किया था।',2:'माफ़ी माँगने की कोई बात नहीं थी।'},
    ['उस समय लेखिका उनकी granddaughter से बढ़कर क्या थी?'],'Teacher का सम्मान उम्र या gender देखकर नहीं किया जाता।'),
  teach('title','The story','She reads the title',
    'लेखिका ने भी Avva के पैर छुए, और अपनी पहली student को अपना gift दिया।',
    'Avva ने packet खोला और तुरंत पढ़ लिया: Kashi Yatre, Triveni, और publisher का नाम भी। Student शानदार ढंग से pass हो गई थी।'),
  choice('order','Check','Put it in order','चारों बातें कहानी के क्रम में सोचो।',
    'What happened last?',['Avva set a deadline','Avva touched the girl’s feet','Avva read the title of the novel'],2,
    {0:'Deadline तो पढ़ाई शुरू होने से पहले तय हुई।',1:'इसके बाद लेखिका ने उन्हें gift दिया।'},
    ['Gift खुलने के बाद क्या हुआ?'],'सबसे अंत में Avva ने title ख़ुद पढ़ा, और यही उनकी जीत थी।'),
  teach('recap','Recap','The whole story',
    'आँसू, फ़ैसला, मेहनत, और फिर वो दिन जब Avva ने ख़ुद पढ़ा।',
    'बारह साल की लड़की teacher बनी, और grandmother student। अगले lesson में सोचेंगे कि यह कहानी क्या कहना चाहती है।')
]
const Room=({label,children,night}:{label?:string,children?:ReactNode,night?:boolean})=><Scene sky={night?'#31456b':'#f3e6c9'} label={label}>{night?<><circle cx="330" cy="54" r="24" fill="#fff3c0"/>{[[60,40],[130,66],[220,36]].map(([x,y])=><circle key={x} cx={x} cy={y} r="2" fill="#fff"/>)}<path d="M6 186H394V224H6Z" fill="#6d5f55" {...ink}/></>:<path d="M6 190H394V224H6Z" fill="#c9a26a"/>}{children}</Scene>

function scene({id,beat,p,solved}:Frame){
  switch(id){
    case 'hand':return <Room night label={beat===0?'a story at midnight':'“How can I help you?”'}><Person who="avva" x={164} y={214} s={1.15} mood="sad" hands={[-20,-40,beat?40:21,beat?-52:-40]}/><Person who="girl" x={250} y={214} s={1.02} mood="worried" hands={[beat?-38:-21,beat?-58:-40,21,-40]}/></Room>
    case 'page':return <><rect x="60" y="34" width="280" height="170" rx="6" fill="#fffdf6" {...ink}/><path d="M200 34V204" {...ink}/><rect x="80" y="54" width="100" height="78" fill="#f7e3c0" {...ink}/><path d="M112 132V100H148V132ZM106 100L130 72L154 100Z" fill="#dba35a" {...ink}/><T x={130} y={156} c="sx-flat">the picture</T>
      <T x={270} y={110} c="sx-big sx-flat">{beat===0?'ಕಾಶಿ ಯಾತ್ರೆ':'? ? ?'}</T>{[128,146,164,182].map(y=><path key={y} d={`M218 ${y}H322`} stroke="#8b93a3" strokeWidth="3" strokeDasharray="12 5"/>)}{beat===1&&<g transform={`translate(${250+46*Math.sin(p*12)} 150)`}><path d="M-12 0Q-14-14-4-14L18-10Q30-6 28 6L20 14H-2Q-10 12-12 0Z" fill="#c98d63" {...ink}/></g>}<T x={200} y={236} c="sx-mid">{beat===0?'she sees the picture, not the words':'rubbing the page did not help'}</T></>
    case 'ashamed':return beat===0?<Room label="too embarrassed to ask"><Person who="avva" x={130} y={214} s={1.15} mood="worried"/><Person who="wife" x={274} y={212} s={1}/><Person who="clerk" x={330} y={212} s={1}/><Speech x={150} y={54} lines={['How can I ask?']} tail={[136,88]} p={during(p,.2,.5)}/></Room>:<><Tile x={104} y={90} w={170} h={56} tone="gold">money: yes</Tile><Tile x={296} y={90} w={176} h={56} tone="red" c="">independence: no</Tile><Show p={p*2}><T x={200} y={172} c="sx-mid">dependent and helpless</T></Show></>
    case 'asked':return <><Person who="avva" x={110} y={184} s={1.2} mood="worried"/><Person who="clerk" x={290} y={184} s={1.1}/><T x={200} y={122} c={'sx-big '+(solved?'sx-red':'')}>{solved?'✕':'?'}</T><T x={200} y={222} c="sx-mid">{solved?'she never asked':'did she ask a villager?'}</T></>
    case 'decide':return beat===0?<Room night label="“I will learn from tomorrow.”"><Person who="avva" x={150} y={214} s={1.2} mood="happy" hands={[-20,-40,30,-90]}/><Person who="girl" x={260} y={214} s={1} mood="surprise"/></Room>:<><Slate x={76} y={104} s={1.5} text="ಅ"/><path d="M142 104H262" stroke="#8b93a3" strokeWidth="4"/><path d={`M142 104H${142+120*clamp(p*1.4)}`} stroke="#146c61" strokeWidth="4"/><g><rect x="268" y="62" width="108" height="88" rx="8" fill="#fffdf6" {...ink}/><path d="M268 84V70Q268 62 276 62H368Q376 62 376 70V84Z" fill="#c8452b" {...ink}/><T x={322} y={112} c="sx-flat">Saraswati</T><T x={322} y={134} c="sx-flat">Puja</T></g><T x={76} y={178}>start</T><T x={322} y={178}>deadline</T><T x={200} y={228} c="sx-mid">goal: read a novel on her own</T></>
    case 'laugh':return <Room night label={beat===0?'the girl laughs at the idea':'no age bar for learning'}><Person who="girl" x={274} y={214} s={1.02} mood={beat===0?'laugh':'surprise'}/><Person who="avva" x={146} y={214} s={1.15} mood="happy"/><Speech x={beat===0?250:160} y={48} lines={beat===0?['At sixty-two?']:['Watch me.']} tail={beat===0?[270,104]:[148,90]} p={p*2}/></Room>
    case 'goal':return <><Person who="avva" x={110} y={196} s={1.3} mood="happy"/><Tile x={280} y={112} w={180} h={60} tone={solved?'green':'gold'}>{solved?'independent':'she wants to be ?'}</Tile></>
    case 'study':return beat===0?<><Slate x={200} y={66} s={1.5} text={['ಅ','ಆ','ಇ','ಈ'][Math.min(3,Math.floor(p*4))]}/><Person who="avva" x={78} y={214} s={1.15} mood="happy" hands={[-20,-40,34,-88]}/><Person who="girl" x={322} y={214} s={1} mood="happy" hands={[-34,-88,20,-40]}/>{['read','repeat','write','recite'].map((t,i)=><Show key={t} p={i?during(p,i*.22,i*.22+.15):1}><T x={164+i%2*76} y={150+Math.floor(i/2)*34} c="sx-mid sx-green">{t}</T></Show>)}</>:<Scene sky="#eef1f7" label="one day, a Computer Science teacher"><rect x="150" y="30" width="180" height="90" rx="4" fill="#2f5b4c" stroke="#b98d57" strokeWidth="5"/><text x="240" y="82" textAnchor="middle" style={{font:'700 18px monospace',fill:'#fff',stroke:'none'}}>1 0 1 1</text><path d="M6 196H394V224H6Z" fill="#c9a26a"/><Person who="girl" x={104} y={214} s={1.25} mood="happy" hands={[-20,-40,34,-96]}/>{[220,270,320,366].map(x=><g key={x}><circle cx={x} cy="176" r="13" fill="#3a2c22"/><path d={`M${x-18} 224Q${x-16} 190 ${x} 190T${x+18} 224Z`} fill="#4f79b5" {...ink}/></g>)}</Scene>
    case 'age':return <><Person who="girl" x={110} y={184} s={1.1} mood="happy"/><Person who="avva" x={284} y={184} s={1.25} mood="happy"/><T x={110} y={216} c="sx-mid">teacher: 12</T><T x={284} y={216} c={'sx-mid '+(solved?'sx-green':'sx-red')}>student: {solved?'62':'?'}</T></>
    case 'gift':return beat===0?<><Book x={200} y={112} s={1.8} title="Kashi Yatre"/><T x={200} y={222} c="sx-mid">a secret gift</T></>:<Room label={beat===1?'Avva bows to her teacher':'taken aback: very surprised'}><path d="M300 190V96H372V190Z" fill="#f7e3c0" {...ink}/><path d="M294 96L336 62L378 96Z" fill="#dba35a" {...ink}/><circle cx="336" cy="138" r="16" fill="#f3c65e" {...ink}/><path className="en-sway" d="M336 176q-8-9 0-20q8 11 0 20Z" fill="#f5a63c"/>
      <rect x="182" y="180" width="52" height="8" rx="2" fill="#7a5a3a" {...ink}/><path d="M190 188V212M226 188V212" {...ink} strokeWidth="4"/><Person who="girl" x={208} y={196} s={.95} mood="surprise" hands={beat===2?[-28,-84,28,-84]:[-21,-40,21,-40]}/><g transform={`rotate(${52*(beat===1?clamp(p*1.6):1)} 116 214)`}><Person who="avva" x={116} y={214} s={1} hands={[-16,-70,22,-78]}/></g></Room>
    case 'feet':return <><Person who="avva" x={110} y={184} s={1.2} mood="happy" hands={[-4,-62,6,-62]}/><Person who="girl" x={284} y={184} s={1.1} mood="surprise"/><T x={284} y={216} c={'sx-mid '+(solved?'sx-green':'sx-red')}>{solved?'my teacher':'granddaughter, or ?'}</T></>
    case 'title':return beat===0?<Room label="a gift for her first student"><Person who="girl" x={140} y={214} s={1.05} mood="happy" hands={[-20,-40,34,-56]}/><Person who="avva" x={262} y={214} s={1.15} mood="happy" hands={[-34,-54,20,-40]}/><g transform={`translate(${182+32*clamp(p*1.5)} 150)`}><rect x="-17" y="-22" width="34" height="44" rx="3" fill="#c8452b" {...ink}/><path d="M0-22V22M-17 0H17" stroke="#f3c65e" strokeWidth="4"/></g></Room>:<><Person who="avva" x={96} y={216} s={1.35} mood="happy" hands={[-22,-44,34,-70]}/><Book x={180} y={150} s={.9} title="Kashi Yatre"/><Speech x={280} y={64} lines={['Kashi Yatre,','by Triveni!']} tail={[128,88]} p={p*2}/><T x={296} y={190} c="sx-mid sx-green">passed!</T></>
    case 'order':return solved?<Steps p={p} items={['sets a deadline','studies hard','touches the girl’s feet','reads the title']}/>:<><Slate x={90} y={110} s={1.3} text="ಅ"/><path d="M150 110H196M186 102L198 110L186 118" fill="none" {...ink}/><Tile x={290} y={110} w={150} h={64} tone="gold" c="sx-big">?</Tile></>
    case 'recap':return beat===0?<Steps p={p} tone="green" items={['tears','a decision','hard work','she reads by herself']}/>:<><Person who="girl" x={120} y={190} s={1.15} mood="happy"/><Person who="avva" x={280} y={190} s={1.25} mood="happy"/><T x={120} y={222} c="sx-mid">the teacher</T><T x={280} y={222} c="sx-mid">the student</T></>
  }
}
export const lesson:Lesson={id:'eng9-2',eyebrow:'Class 9 English · Kaveri Unit 1 · 2',title:'Avva learns to read',heading:'Her teacher was twelve years old',
  intro:'Hear what made Avva cry, watch her set a deadline, and see who touches whose feet.',outline:['The magazine','The decision','No age bar','Dassara','The title'],done:'You know the whole story',steps,scene}
