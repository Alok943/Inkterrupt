import {teach,choice,number,type Frame,type Lesson} from '../science/LessonPlayer'
import {Scene,Valley,Person,Speech,Envelope,Note,Sheet,Steps,Mailbox,PostOffice,T,Show,Tile,during,clamp,ink} from './story'

// "A Letter to God", second and third parts of the story, with their comprehension checks. Retold in our own words.
const steps=[
  teach('hope','The story','One hope in the dark',
    'घाटी के उस अकेले, यानी solitary, घर में सब दुखी हैं। पर सबके मन में एक ही उम्मीद है: God की मदद।',
    'Lencho पूरी रात यही सोचता है। उसे सिखाया गया है कि God सब देखते हैं, इंसान की conscience के अंदर तक। Conscience यानी सही-ग़लत की अंदर की आवाज़।'),
  teach('write','The story','He writes to God',
    'Lencho खेत में बैल की तरह मेहनत करता है, पर उसे लिखना भी आता है। Sunday की सुबह होते ही वो चिट्ठी लिखने बैठता है।',
    'वो लिखता है कि मदद नहीं मिली, तो परिवार भूखा रहेगा। उसे 100 pesos चाहिए, ताकि फिर से बो सके और अगली फ़सल तक घर चले।',
    'लिफ़ाफ़े पर पता लिखता है: To God। शहर जाकर stamp लगाता है और चिट्ठी डाल देता है।'),
  choice('faith','Check','Who does he trust?','चिट्ठी का पता ही सब बता देता है।',
    'Who or what did Lencho have faith in?',['The postmaster','His neighbours','God'],2,
    {0:'वो postmaster को अभी जानता भी नहीं।',1:'घाटी में उसका घर अकेला है। पड़ोसी हैं ही नहीं।'},
    ['लिफ़ाफ़े पर किसका नाम था?'],'उसे God पर पूरा भरोसा था, इसलिए उसने सीधे उन्हें चिट्ठी लिखी।'),
  teach('laugh','The story','At the post office',
    'एक postman यह पता पढ़कर ज़ोर से हँसता है। ऐसा address उसने पहले कभी नहीं देखा। वो चिट्ठी अपने boss को दिखाता है।',
    'Postmaster मोटा और amiable है, यानी मिलनसार। वो भी हँस पड़ता है। पर तुरंत गंभीर हो जाता है: कितना गहरा भरोसा है इस आदमी में!'),
  teach('collect','The story','More than ink and paper',
    'Postmaster तय करता है कि इस भरोसे को टूटने नहीं देगा। वो जवाब लिखेगा। पर चिट्ठी खोलने पर पता चलता है कि यहाँ पैसे चाहिए।',
    'वो पीछे नहीं हटता। अपनी salary का हिस्सा देता है, और employees और दोस्तों से भी charity के लिए माँगता है।',
    'पूरे 100 pesos नहीं हो पाते, आधे से थोड़े ज़्यादा ही होते हैं। वो पैसे लिफ़ाफ़े में रखता है, और sign की जगह एक शब्द लिखता है: God।'),
  choice('why','Check','Why send the money?','Postmaster Lencho को जानता भी नहीं था।',
    'Why did the postmaster send the money?',['Lencho had lent him money','To keep Lencho’s faith alive','It was the rule of the post office'],1,
    {0:'दोनों पहले कभी नहीं मिले थे।',2:'ऐसा कोई नियम नहीं था। उसने अपनी salary से दिया।'},
    ['चिट्ठी पढ़कर उसे Lencho की कौन-सी बात सबसे अच्छी लगी?'],'वो चाहता था कि Lencho का God पर भरोसा बना रहे।'),
  teach('come','The story','The answer arrives',
    'अगले Sunday Lencho थोड़ा जल्दी आता है और पूछता है कि उसकी कोई चिट्ठी है क्या। Postman ख़ुद उसे लिफ़ाफ़ा देता है।',
    'Postmaster अपने office से देख रहा है। उसे contentment महसूस होता है, यानी अच्छा काम करने का संतोष।'),
  teach('count','The story','Not surprised, but angry',
    'पैसे देखकर Lencho को ज़रा भी हैरानी नहीं होती। उसे तो पक्का यक़ीन था। फिर वो पैसे गिनता है, और गुस्सा हो जाता है।',
    'उसके हिसाब से God गिनती में ग़लती नहीं कर सकते, और मना भी नहीं करते। तो बाकी पैसे कहाँ गए?'),
  number('short','Check','How much was missing?','Lencho ने 100 pesos माँगे थे। लिफ़ाफ़े में 70 निकले।',
    'How many pesos were missing?',30,'pesos',{'70':'70 तो मिल गए थे। कम कितने पड़े?','170':'जोड़ना नहीं है। फ़र्क़ निकालो।'},
    ['जितने माँगे, उनमें से जितने मिले घटाओ।'],'100 − 70 = 30 pesos।'),
  teach('second','The story','The second letter',
    'Lencho तुरंत खिड़की पर जाकर paper और ink माँगता है। माथे पर बल डालकर लिखता है, और stamp को मुक्के से चिपकाता है।',
    'चिट्ठी डिब्बे में गिरते ही postmaster उसे खोलता है। लिखा है कि 100 में से सिर्फ़ 70 पहुँचे, बाकी भी भेज दो।',
    'और एक बात: पैसे डाक से मत भेजना, क्योंकि post office वाले crooks हैं, यानी बेईमान!'),
  choice('blame','Check','Who does he blame?','Lencho को यक़ीन है कि God ने पूरे पैसे भेजे थे।',
    'Who does Lencho think took the rest?',['His own sons','God','The post office employees'],2,
    {0:'बेटे वहाँ थे ही नहीं।',1:'उसका मानना है कि God ग़लती नहीं कर सकते।'},
    ['उसने पैसे किस रास्ते से न भेजने को कहा?'],'वो post office वालों को बेईमान समझता है।'),
  choice('order','Check','Put it in order','चारों बातें कहानी के क्रम में रखो।',
    'What happened just after the postmaster read the first letter?',['He collected money','Lencho grew angry','Lencho wrote again'],0,
    {1:'गुस्सा तो पैसे गिनने के बाद आया।',2:'दूसरी चिट्ठी सबसे आख़िर में लिखी गई।'},
    ['लिफ़ाफ़े में पैसे आए कहाँ से?'],'पहले उसने पैसे जुटाए, फिर लिफ़ाफ़ा भेजा।'),
  teach('recap','Recap','The whole story',
    'पहली चिट्ठी, postmaster की मदद, 70 pesos, और फिर एक गुस्से वाली चिट्ठी।',
    'जिन लोगों ने मदद की, Lencho उन्हीं को चोर समझ बैठा। अगले lesson में सोचेंगे कि यह अंत इतना ख़ास क्यों है।')
]
const Letter=({lines,p=1}:{lines:string[],p?:number})=><Sheet x={262} y={116} w={236} h={196}>{lines.map((l,i)=><Show key={l} p={i?during(p,i*.7/lines.length,i*.7/lines.length+.2):1}><T x={156} y={50+i*30} at="start" c="sx-flat">{l}</T></Show>)}</Sheet>

function scene({id,beat,p,solved}:Frame){
  switch(id){
    case 'hope':return <Valley storm={1} down={1} label={beat===0?'one single hope: help from God':'he thinks all night'}><circle cx="330" cy="50" r="18" fill="#fff3c0"/>{beat===1&&<><Person who="lencho" x={230} y={218} mood="worried" hands={[-4,-60,4,-60]}/><Speech x={236} y={56} lines={['Someone will help.']} tail={[232,94]} p={during(p,.3,.6)}/></>}</Valley>
    case 'write':return beat===0?<Scene sky="#f7e3c0" label="Sunday, at daybreak"><circle cx="338" cy="66" r="24" fill="#f5a63c"/><path d="M6 176H394V224H6Z" fill="#b98d57" {...ink}/><Person who="lencho" x={120} y={214} s={1.15} hands={[-22,-44,42,-44]}/><g transform="translate(192 168) scale(1 .5)"><Sheet x={0} y={0} w={86} h={56} p={p} lines={3}/></g><rect x="6" y="184" width="388" height="40" fill="#b98d57"/></Scene>:
      beat===1?<><Person who="lencho" x={64} y={226} s={1.25} mood="worried"/><Letter p={p} lines={['Dear God,','We will go hungry.','I need 100 pesos,','to sow my field again','and to live till the','next crop.']}/></>:
      <Scene sky="#f3e6c9" label="stamped and posted"><Mailbox x={300} y={214} s={1.25}/><Person who="lencho" x={112} y={214} s={1.1} mood="plain" hands={[-21,-40,34,-66]}/><Envelope x={160+140*during(p,.3,.8)} y={138-3*during(p,.3,.8)} s={during(p,.75,.85)>=1?0:1} to="To God"/></Scene>
    case 'faith':return <><Envelope x={200} y={100} s={2.5} to={solved?'To God':'To ...'}/><T x={200} y={204} c={'sx-mid '+(solved?'sx-green':'sx-red')}>{solved?'complete faith in God':'whose name was on it?'}</T></>
    case 'laugh':return <PostOffice label={beat===0?'never such an address before':'from laughing to serious'}><Person who="postman" x={136} y={214} s={1.1} mood={beat===0?'laugh':'happy'} hands={[-20,-40,30,-64]}/><Person who="boss" x={268} y={214} s={1.15} mood={beat===0?'plain':p<.45?'laugh':'surprise'}/><Envelope x={186} y={142} s={.85} to="To God"/>{beat===1&&<Speech x={208} y={74} lines={['What faith!']} tail={[252,98]} p={during(p,.5,.75)}/>}</PostOffice>
    case 'collect':return beat<2?<PostOffice label={beat===0?'he must answer this letter':'an act of charity'} front={beat===1?<>{[0,1,2,3].map(i=><Show key={i} p={during(p,i*.2,i*.2+.18)}><Note x={176+i*16} y={176-i*5} s={1.1}/></Show>)}</>:undefined}><Person who="boss" x={200} y={214} s={1.1} mood={beat===0?'surprise':'happy'} hands={beat===0?[-26,-44,26,-44]:[-26,-40,26,-40]}/>{beat===0?<Envelope x={200} y={164} s={.72} open/>:<><Person who="postman" x={96} y={214} mood="happy" hands={[-20,-40,30,-56]}/><Person who="clerk" x={312} y={214} mood="happy" hands={[-30,-56,20,-40]}/></>}</PostOffice>:
      <><Envelope x={110} y={130} s={2.1} open/><g transform={`translate(0 ${-34*(1-clamp(p*2))})`}><Note x={96} y={102}/><Note x={124} y={94}/></g><rect x="38" y="124" width="144" height="52" fill="#fffaf0"/><path d="M39 84V176H181V84L110 136Z" fill="#fffaf0" {...ink}/><Sheet x={290} y={120} w={150} h={130}><Show p={during(p,.35,.7)}><T x={290} y={128} c="sx-big sx-flat">God</T></Show></Sheet><T x={110} y={214}>a little more than half</T><T x={290} y={214}>a one-word signature</T></>
    case 'why':return <PostOffice label={solved?'to protect his faith':'why help a stranger?'}><Person who="boss" x={200} y={214} s={1.15} mood="happy" hands={[-26,-44,30,-60]}/><Envelope x={244} y={140} s={.8}/></PostOffice>
    case 'come':return <PostOffice label={beat===0?'the following Sunday':'contentment: a quiet, happy feeling'}><Person who="boss" x={330} y={206} s={.95} mood="happy"/><Person who="postman" x={196} y={214} s={1.05} mood="happy" hands={[-32,-60,20,-40]}/><Person who="lencho" x={86} y={214} s={1.05} hands={[-20,-40,32,-60]}/><Envelope x={beat===0?158-18*p:140} y={146} s={.7}/>{beat===1&&<Show p={p*2}><path d="M330 70c-8-12-24-2-16 10l16 14 16-14c8-12-8-22-16-10Z" fill="#c8452b" {...ink}/></Show>}</PostOffice>
    case 'count':return <PostOffice label={beat===0?'not the slightest surprise':'where is the rest?'}><Person who="lencho" x={200} y={214} s={1.25} mood={beat===0&&p<.55?'plain':'angry'} hands={[-26,-50,26,-50]}/>{[0,1,2].map(i=><Note key={i} x={176+i*22} y={146-i%2*5}/>)}{beat===1&&<Speech x={306} y={84} lines={['God cannot','make a mistake!']} tail={[224,100]} p={p*2}/>}</PostOffice>
    case 'short':return <>{Array.from({length:10},(_,i)=>{const got=i<7;return <g key={i} style={{opacity:got?1:.35}}><Note x={72+i%5*64} y={78+Math.floor(i/5)*56} s={1.25}/></g>})}<T x={200} y={36} c="sx-mid">each note is 10 pesos</T><T x={200} y={192} c="sx-mid">{solved?'asked 100, got 70':'faded notes never came'}</T>{solved&&<T x={200} y={226} c="sx-big sx-red">30 missing</T>}</>
    case 'second':return beat===0?<PostOffice label="an angry second letter"><Person who="lencho" x={150} y={214} s={1.2} mood="angry" hands={[-22,-44,34,-44]}/><g className="en-shake"><Envelope x={196} y={164} s={.8} to="To God"/></g></PostOffice>:<><Person who={beat===1?'boss':'lencho'} x={64} y={226} s={1.2} mood={beat===1?'surprise':'angry'}/><Letter p={p} lines={beat===1?['God,','I asked for 100.','Only 70 came.','Send me the rest.','I need it.']:['Do not send it','by post.','Those workers','are crooks!','Lencho']}/></>
    case 'blame':return <><Person who="lencho" x={96} y={196} s={1.3} mood="angry" hands={[-22,-44,40,-76]}/>{solved?<><Person who="postman" x={250} y={196} mood="surprise"/><Person who="boss" x={320} y={196} mood="surprise"/><T x={286} y={226} c="sx-mid">the people who helped</T></>:<T x={280} y={130} c="sx-big sx-red">who?</T>}</>
    case 'order':return solved?<Steps items={['the first letter','the postmaster collects money','70 pesos arrive','the angry second letter']} p={p}/>:<><Envelope x={90} y={110} s={1.4} to="To God"/><path d="M150 110H196M186 102L198 110L186 118" fill="none" {...ink}/><Tile x={290} y={110} w={150} h={64} tone="gold" c="sx-big">?</Tile></>
    case 'recap':return beat===0?<Steps items={['Lencho asks God for 100 pesos','The postmaster collects 70','Lencho counts, and grows angry','He writes again']} p={p}/>:<PostOffice label="helpers, or crooks?"><Person who="boss" x={150} y={214} s={1.1} mood="surprise"/><Person who="postman" x={250} y={214} s={1.05} mood="surprise"/></PostOffice>
  }
}
export const lesson:Lesson={id:'eng10-2',eyebrow:'Class 10 English · A Letter to God 2',title:'The two letters',heading:'He wrote to God, and someone answered',
  intro:'Follow Lencho’s letter to the post office, and find out what the postmaster did with it.',outline:['A single hope','The first letter','The postmaster','70 pesos','The second letter'],done:'You know the whole story',steps,scene}
