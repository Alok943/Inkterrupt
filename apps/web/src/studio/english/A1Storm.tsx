import {teach,choice,type Frame,type Lesson} from '../science/LessonPlayer'
import {Scene,Valley,Person,Rain,Cloud,Coin,Speech,Envelope,Note,Steps,PostOffice,T,Show,Tile,during,clamp,ink} from './story'

// NCERT Class 10, First Flight, lesson 1, "A Letter to God" by G. L. Fuentes: before you read, activity, and the first part of the story.
// The story is retold in our own words.
const steps=[
  teach('meet','Before you read','A letter with a strange address',
    'यह कहानी G. L. Fuentes ने लिखी है। Lencho एक किसान है। उसकी पूरी फ़सल बर्बाद हो जाती है।',
    'वो मदद के लिए सीधे God को चिट्ठी लिखता है, और 100 pesos माँगता है। Peso कई Latin American देशों की currency है।',
    'सोचो: क्या चिट्ठी पहुँचेगी? क्या पैसे आएँगे? अपना अंदाज़ा याद रखो, आगे मिलाएँगे।'),
  teach('order','Before you read','Sending money by post',
    'कहानी में पैसे डाक से आते हैं। Post office से पैसे भेजने का एक तरीका रहा है money order।',
    'भेजने वाला, यानी sender, form भरता है और counter पर पैसे देता है। Postman पैसे receiver तक पहुँचाता है।',
    'Receiver sign करता है। Sign किया हुआ हिस्सा acknowledgement कहलाता है, यानी “पैसे मिल गए” का सबूत। वो sender को लौटता है।'),
  choice('ack','Check','Who gets the proof?','Receiver ने acknowledgement पर sign कर दिया।',
    'Who does the acknowledgement go back to?',['The postman keeps it','The sender','The receiver'],1,
    {0:'Postman सिर्फ़ पहुँचाता है। सबूत किसे चाहिए?',2:'Receiver को तो पैसे मिल चुके हैं।'},
    ['किसे जानना है कि पैसे सही जगह पहुँचे?'],'Sender को पता चल जाता है कि पैसे पहुँच गए।'),
  teach('house','The story','One house on a hill',
    'पूरी घाटी में सिर्फ़ एक घर है, एक छोटी पहाड़ी की crest पर। Crest यानी सबसे ऊपर का हिस्सा।',
    'वहाँ से नदी दिखती है, और पकी मक्का का खेत, जिसमें फूल खिले हैं। अच्छी फ़सल की उम्मीद है।'),
  teach('wait','The story','Only rain is missing',
    'खेत को बस एक चीज़ चाहिए: बारिश। Lencho अपने खेतों को अच्छी तरह जानता है। वो सुबह से north-east का आसमान देख रहा है।',
    'उसकी पत्नी खाना बना रही है। बड़े लड़के खेत में हैं, छोटे घर के पास खेल रहे हैं। Lencho कहता है कि अब पानी आएगा।'),
  choice('hope','Check','What does he want?','Lencho सुबह से आसमान देख रहा था।',
    'What did Lencho hope for?',['A letter from town','A visit from a friend','Rain for his field'],2,
    {0:'चिट्ठी की बात अभी शुरू नहीं हुई है।',1:'घाटी में उसका घर अकेला है। वो रास्ता नहीं, आसमान देख रहा था।'},
    ['पकी फ़सल को किस एक चीज़ की कमी थी?'],'खेत को एक अच्छी बारिश चाहिए थी।'),
  teach('rain','The story','New coins from the sky',
    'खाने के समय ही बड़ी-बड़ी बूँदें गिरने लगती हैं। बादल पहाड़ों जैसे बड़े हैं। Lencho बाहर जाता है, सिर्फ़ बारिश को महसूस करने के लिए।',
    'लौटकर वो कहता है कि ये बूँदें नहीं, नए सिक्के हैं। बड़ी बूँदें दस cent के, और छोटी पाँच cent के।'),
  choice('coins','Check','Why coins?','Lencho को बारिश में पैसे क्यों दिखे?',
    'Why did he call the raindrops new coins?',['Rain meant a good crop, and so money','Someone was throwing coins','The drops were made of metal'],0,
    {1:'आसमान से सच में सिक्के नहीं गिर रहे थे। यह एक तुलना है।',2:'बूँदें तो पानी की ही थीं।'},
    ['किसान के लिए बारिश से क्या होता है, और फ़सल बेचकर क्या मिलता है?'],'अच्छी बारिश, अच्छी फ़सल, और उससे पैसे।'),
  teach('hail','The story','The rain turns to ice',
    'खेत बारिश के पर्दे से ढका है। अचानक तेज़ हवा चलती है, और बारिश के साथ बड़े ओले, यानी hailstones, गिरने लगते हैं।',
    'लड़के दौड़कर ओले उठाते हैं, जैसे मोती हों। पर Lencho परेशान है। वो चाहता है कि यह जल्दी रुक जाए।',
    'ओले पूरे एक घंटे तक गिरते हैं। खेत ऐसा सफ़ेद हो जाता है, जैसे उस पर नमक बिछा हो।'),
  teach('after','The story','Nothing is left',
    'पेड़ों पर एक पत्ता नहीं बचा। मक्का पूरी तरह ख़त्म, और फूल भी गए। Lencho का मन दुख से भर गया।',
    'वो बेटों से कहता है कि locusts भी इससे ज़्यादा छोड़ जाते। Locusts यानी टिड्डियाँ, जो झुंड में आकर फ़सल खा जाती हैं।',
    'उस रात सबको एक ही डर है: सारी मेहनत बेकार गई, और इस साल खाने को कुछ नहीं होगा।'),
  choice('left','Check','Hail or locusts?','Lencho ने ओलों की तुलना locusts से की।',
    'What did he mean?',['Locusts had also come','The hail did even more damage than locusts','Locusts help the crop'],1,
    {0:'Locusts आए नहीं थे। वो सिर्फ़ तुलना कर रहा था।',2:'Locusts तो फ़सल खा जाते हैं।'},
    ['उसने कहा कि locusts भी कुछ छोड़ जाते। ओलों ने कितना छोड़ा?'],'ओलों ने कुछ भी नहीं छोड़ा, इसलिए नुकसान और बड़ा था।'),
  choice('change','Check','Put it in order','पूरे दिन को एक बार याद करो।',
    'Which order is right?',['Hail, then rain, then a ripe field','Rain, then a ripe field, then hail','A ripe field, then rain, then hail'],2,
    {0:'ओले सबसे पहले नहीं आए।',1:'फ़सल बारिश से पहले ही पक चुकी थी।'},
    ['दिन की शुरुआत में खेत कैसा था?'],'पकी फ़सल, फिर ख़ुशी वाली बारिश, फिर बर्बाद करने वाले ओले।'),
  teach('recap','Recap','The story so far',
    'Lencho ने बारिश की उम्मीद की। बारिश आई, पर ओलों में बदल गई, और पूरी फ़सल चली गई।',
    'अब घर में सिर्फ़ एक उम्मीद बची है। अगले lesson में वो चिट्ठी लिखी जाएगी।')
]

function scene({id,beat,p,solved}:Frame){
  switch(id){
    case 'meet':return beat===0?<Valley down={1} storm={0} label="Lencho, a farmer"><Person who="lencho" x={210} y={216} mood="sad"/></Valley>:beat===1?<Scene sky="#f3e6c9" label="He asks for 100 pesos"><Person who="lencho" x={96} y={210} s={1.25} mood="worried" hands={[-22,-44,30,-56]}/><Envelope x={250} y={112} s={1.9} to="To God"/></Scene>:
      <><Envelope x={200} y={82} s={1.6} to="To God"/><Show p={p*2}><Tile x={104} y={176} w={176} h={44} tone="gold" c="">Will it arrive?</Tile></Show><Show p={during(p,.3,.6)}><Tile x={296} y={176} w={176} h={44} tone="blue" c="">Will money come?</Tile></Show></>
    case 'order':return <><PostOffice label={['money order: money by post','the postman takes it to the receiver','the acknowledgement goes back'][beat]} front={beat===0?<Note x={200} y={170} s={1.3}/>:undefined}>
        <Person who="clerk" x={318} y={214} mood="happy"/><Person who="lencho" x={70} y={214} hands={[-20,-40,24,-52]}/>{beat===1&&<g transform={`translate(${-60+140*clamp(p*1.4)} 0)`}><Person who="postman" x={170} y={214} mood="happy" hands={[-20,-40,26,-58]}/><Note x={200} y={154}/></g>}
        {beat===2&&<g transform={`translate(${250-150*clamp(p*1.4)} 146)`}><rect x="-26" y="-17" width="52" height="34" rx="3" fill="#fffdf6" {...ink}/><path d="M-18-6H18M-18 7q6-8 10 0t9-1" fill="none" stroke="#4f6b94" strokeWidth="2.4" strokeLinecap="round"/></g>}</PostOffice></>
    case 'ack':return <>{(['sender','postman','receiver'] as const).map((n,i)=><g key={n}><Person who={i===1?'postman':i===0?'lencho':'wife'} x={70+i*130} y={176}/><T x={70+i*130} y={204} c="sx-mid">{n}</T></g>)}
      {solved?<><path d="M330 56Q200 6 76 56M88 46L74 57L92 62" fill="none" stroke="#146c61" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/><T x={200} y={242} c="sx-mid sx-green">proof goes back to the sender</T></>:<T x={200} y={242} c="sx-mid sx-red">signed: who needs it?</T>}</>
    case 'house':return <Valley label={beat===0?'a house on the crest of a hill':'ripe corn with flowers'}>{beat===0?<Show p={p*2}><path d="M176 44L136 76M150 76L134 78L140 62" fill="none" {...ink}/><T x={214} y={40} c="sx-mid">crest: the top</T></Show>:<><T x={316} y={140}>river</T></>}</Valley>
    case 'wait':return beat===0?<Valley label="watching the north-east sky"><Person who="lencho" x={196} y={216} hands={[-21,-40,20,-96]}/><g transform={`translate(${30-30*p} 0)`}><Cloud x={330} y={50} s={.9} fill="#dfe5ec"/></g></Valley>:
      <Valley label="everyone is waiting"><Person who="wife" x={126} y={160} s={.6} mood="happy"/><Person who="boy" x={48} y={166} s={.42} mood="happy" hands={[-20,-100,20,-100]}/><Person who="boy" x={262} y={214} s={.72}/><Person who="lencho" x={196} y={218}/><Cloud x={330} y={48} s={1} fill="#cfd7e2"/><Speech x={236} y={62} lines={['Water is coming!']} tail={[204,100]} p={during(p,.35,.6)}/></Valley>
    case 'hope':return <Valley label={solved?'he hoped for rain':'what is he looking for?'}><Person who="lencho" x={196} y={216} hands={[-21,-40,20,-96]}/>{solved?<><Cloud x={320} y={48} fill="#cfd7e2"/><Rain p={p*2} from={80}/></>:<T x={320} y={56} c="sx-big sx-red">?</T>}</Valley>
    case 'rain':return <Valley storm={0} label={beat===0?'big drops begin to fall':'drops like new coins'}><Cloud x={70} y={34} s={1} fill="#dfe5ec"/><Cloud x={200} y={30} s={1.1} fill="#cfd7e2"/><Cloud x={334} y={36} s={1.1} fill="#dfe5ec"/>{beat===0?<Rain p={p*2} from={66}/>:<>{[[60,10],[98,5],[300,10],[340,5],[262,5],[136,10]].map(([x,n],i)=><Show key={x} p={during(p,i*.1,i*.1+.2)}><Coin x={x} y={82+i%3*30} r={n===10?13:9} n={String(n)}/></Show>)}</>}<Person who="lencho" x={196} y={218} mood="happy" hands={[-32,-86,32,-86]}/></Valley>
    case 'coins':return <><Show p={1}><path d="M80 66q26 40 0 54q-26-14 0-54Z" fill="#6fa8dc" {...ink}/></Show><T x={80} y={150} c="sx-mid">rain</T>{solved?<><path d="M120 96H150M142 90L152 96L142 102M250 96H280M272 90L282 96L272 102" fill="none" {...ink}/><g><path d="M200 124V66" stroke="#5c8a4a" strokeWidth="5"/><ellipse cx="206" cy="88" rx="9" ry="19" fill="#f0c04a" {...ink}/><path d="M200 112q-24-8-28-28 20 6 28 18Z" fill="#7fb06c" {...ink}/></g><T x={200} y={150} c="sx-mid">good crop</T></>:<T x={200} y={104} c="sx-big sx-red">?</T>}<Coin x={320} y={96} r={26} n="10"/><T x={320} y={150} c="sx-mid">money</T></>
    case 'hail':return <Valley storm={1} white={beat===2?.85*clamp(p*1.3):0} down={beat===2?p:0} label={['a strong wind, then hailstones','children pick up the hailstones','white, as if covered with salt'][beat]}><Cloud x={90} y={34} s={1.2} fill="#8d9bb0"/><Cloud x={220} y={30} s={1.3} fill="#7f8da3"/><Cloud x={350} y={36} s={1.2} fill="#8d9bb0"/><Rain p={beat===0?1-p*.6:0} from={66}/><Rain p={beat===0?p*2:1} hail from={66}/>
      {beat===1&&<><Person who="boy" x={250} y={218} s={.72} mood="happy" hands={[-24,-20,24,-20]}/><Person who="boy" x={310} y={214} s={.62} mood="laugh" hands={[-24,-96,24,-20]}/><Person who="lencho" x={156} y={218} mood="worried"/></>}</Valley>
    case 'after':return beat===1?<><T x={200} y={40} c="sx-mid">after a swarm of locusts</T><T x={200} y={156} c="sx-mid">after the hail</T>{[0,1,2,3,4].map(i=><g key={i} transform={`translate(${72+i*64} 106)`}><path d="M0 0V-40" stroke="#5c8a4a" strokeWidth="4"/>{i===3&&<path d="M0-14q18-6 22-20-18 4-22 14Z" fill="#7fb06c" {...ink} strokeWidth="1.2"/>}<g transform="translate(10 -44)"><path d="M-10 0q10-9 22 0q-10 6-22 0Z" fill="#a3b559" {...ink} strokeWidth="1.2"/><path d="M4-3l6-8M0 3l-4 7" {...ink} strokeWidth="1.3"/></g></g>)}<T x={200} y={128}>a little is left</T>
        <Show p={during(p,.35,.7)}><path d="M40 212H360" {...ink}/>{[70,120,180,240,300].map(x=><circle key={x} cx={x} cy="206" r="5" fill="#fff" {...ink} strokeWidth="1.2"/>)}<T x={200} y={240} c="sx-mid sx-red">nothing is left</T></Show></>:
      <Valley down={1} storm={beat===2?1:0} white={beat===2?.2:.4} label={beat===2?'a night of sorrow':'the corn is destroyed'}>{beat===2?<><circle cx="330" cy="50" r="18" fill="#fff3c0"/><Person who="wife" x={150} y={218} mood="sad"/><Person who="lencho" x={206} y={218} mood="sad"/><Person who="boy" x={254} y={218} s={.72} mood="worried"/></>:<Person who="lencho" x={206} y={218} mood="sad"/>}</Valley>
    case 'left':return <Valley down={1} white={.4} label={solved?'worse than locusts':'what did he mean?'}><Person who="lencho" x={250} y={218} mood="sad"/><Person who="boy" x={320} y={218} s={.72} mood="worried"/></Valley>
    case 'change':return solved?<Steps items={['ripe field','happy rain','hail destroys it all']} p={p}/>:<>{[['rain','blue'],['hail','violet'],['ripe field','gold']].map(([t,tone],i)=><Tile key={t} x={76+i*124} y={120} w={112} h={56} tone={tone as 'blue'}>{t}</Tile>)}<T x={200} y={194} c="sx-mid sx-red">what came first?</T></>
    case 'recap':return beat===0?<Steps items={['He hoped for rain','Rain came, like new coins','Hail came with a strong wind','The corn was gone']} p={p}/>:<Valley down={1} storm={1} label="one hope is left"><circle cx="330" cy="50" r="18" fill="#fff3c0"/><Person who="lencho" x={206} y={218} mood="worried" hands={[-4,-60,4,-60]}/></Valley>
  }
}
export const lesson:Lesson={id:'eng10-1',eyebrow:'Class 10 English · A Letter to God 1',title:'The storm',heading:'A farmer, a field and a storm',
  intro:'Meet Lencho, watch the rain he hoped for, and see how one hour changes everything.',outline:['Before you read','Money order','The valley','New coins','The hail'],done:'You know how the trouble began',steps,scene}
