import {teach,choice,type Frame,type Lesson} from '../science/LessonPlayer'
import {Person,Pairs,Cloud,Coin,Scene,T,Show,Tile,Steps,during,ink} from './story'

// "A Letter to God", Thinking about Language I, II and V: storms, the word hope, and metaphors, with the glossed words of the story.
const steps=[
  teach('gloss','Story words','Words from the story',
    'पहले वो शब्द जो कहानी में मुश्किल थे। Crest यानी चोटी। Draped यानी कपड़े की तरह ढका हुआ। Locusts यानी टिड्डियाँ।',
    'Conscience यानी सही-ग़लत की अंदर की आवाज़। Amiable यानी मिलनसार। Contentment यानी संतोष।'),
  choice('amiable','Story words','Use the word','ऐसा शब्द चुनो जो sentence में ठीक बैठे।',
    'Our new teacher is so ___ that everyone talks to her freely.',['draped','amiable','solitary'],1,
    {0:'Draped किसी चीज़ के ढके होने के लिए है।',2:'Solitary यानी अकेला। ऐसे इंसान से सब बात करते हैं क्या?'},
    ['जिससे सब आराम से बात कर सकें, वो कैसा होगा?'],'Amiable यानी friendly और pleasant।'),
  teach('storm-a','Storms','One storm, many names',
    'Storm के नाम उसकी ताक़त और जगह से बदलते हैं। Gale: बहुत तेज़ हवा। Whirlwind: गोल घूमती तेज़ हवा, जो नुकसान करती है।',
    'Tornado: बहुत भयंकर storm, जिसका बादल funnel, यानी कीप, जैसा दिखता है।'),
  teach('storm-b','Storms','Same family, different seas',
    'Cyclone, hurricane और typhoon, तीनों गर्म समुद्र से उठने वाले बड़े घूमते storms हैं। नाम जगह से तय होता है।',
    'Hurricane ज़्यादातर western Atlantic Ocean में। Typhoon western Pacific में। और हमारे Bay of Bengal में इसे cyclone कहते हैं।'),
  choice('funnel','Storms','Name the storm','Picture ध्यान से देखो।',
    'Which storm has a funnel-shaped cloud?',['Gale','Hurricane','Tornado'],2,
    {0:'Gale सिर्फ़ तेज़ हवा है।',1:'Hurricane समुद्र से उठने वाला बहुत बड़ा storm है।'},
    ['Funnel यानी कीप: ऊपर चौड़ा, नीचे पतला।'],'Tornado का बादल कीप जैसा ज़मीन तक आता है।'),
  choice('atlantic','Storms','Name the storm','अब जगह से पहचानो।',
    'A violent storm in the western Atlantic Ocean is called a…',['hurricane','typhoon','whirlwind'],0,
    {1:'Typhoon दूसरे महासागर में आता है।',2:'Whirlwind छोटी घूमती हवा है।'},
    ['America के पूर्वी तट की ख़बरें याद करो।'],'Atlantic में इसका नाम hurricane है।'),
  teach('hope','The word hope','One word, two jobs',
    'Hope verb भी है और noun भी। “I hope it stops soon.” यहाँ hope एक काम है, यानी verb।',
    '“There is still hope.” यहाँ hope एक चीज़ का नाम है, यानी noun। मतलब: कुछ अच्छा होने की संभावना।'),
  choice('noun','The word hope','Verb or noun?','ध्यान दो कि hope से पहले क्या आया है।',
    'In which sentence is “hope” a noun?',['We hope to win','I hope you are well','The news gave us new hope'],2,
    {0:'यहाँ we कुछ कर रहे हैं: hope करना।',1:'यहाँ I के बाद hope एक action है।'},
    ['Noun से पहले adjective आ सकता है, जैसे “new”।'],'“New hope” में hope एक चीज़ है, इसलिए noun।'),
  teach('phrases','The word hope','Hope in everyday phrases',
    '“I hope so” यानी मैं चाहता हूँ कि ऐसा हो। “I hope you don’t mind” politely बात शुरू करने के लिए।',
    '“In the hope of” यानी इस उम्मीद में कि ऐसा हो सकता है। “Give up hope” यानी उम्मीद छोड़ देना।',
    '“Hope against hope” यानी तब भी उम्मीद रखना, जब होने के chance बहुत कम हों।'),
  choice('against','The word hope','Pick the phrase','Match की आख़िरी ball बची है, और 12 runs चाहिए।',
    'The fans were ___ that the team would still win.',['giving up hope','hoping against hope','in the hope of'],1,
    {0:'Giving up यानी छोड़ देना। पर fans अब भी चाह रहे हैं।',2:'इसके बाद noun या -ing आता है, “that” नहीं।'},
    ['Chance बहुत कम है, फिर भी वे चाहते हैं।'],'जीत लगभग नामुमकिन है, फिर भी उम्मीद है: hoping against hope।'),
  teach('metaphor','Metaphors','One thing seen as another',
    'Metaphor में एक चीज़ को सीधे दूसरी चीज़ कह देते हैं। जैसे “the heart of the city”, यानी शहर का बीच वाला ज़रूरी हिस्सा।',
    'कहानी में बादल huge mountains हैं, क्योंकि दोनों विशाल हैं। बारिश की बूँदें new coins हैं, क्योंकि दोनों क़ीमती हैं।',
    'ओले frozen pearls हैं: सफ़ेद, गोल और चमकीले। Locusts plague हैं: दोनों तेज़ी से फैलकर तबाही लाते हैं। और Lencho एक ox है।'),
  choice('ox','Metaphors','What is being compared?','Lencho को an ox of a man कहा गया है।',
    'What do Lencho and an ox share?',['Both eat grass','Both have horns','Strength and hard work'],2,
    {0:'Metaphor में वही गुण चुनो जो इंसान में भी हो।',1:'Lencho के सींग नहीं हैं!'},
    ['खेत में बैल क्या करता है?'],'बैल की तरह वो भी बहुत मज़बूत और मेहनती है।'),
  choice('pearls','Metaphors','Why pearls?','लड़के ओले उठाने दौड़े थे।',
    'Why are the hailstones compared to pearls?',['They are white, round and shiny','They are found in the sea','They cost a lot of money'],0,
    {1:'ओले आसमान से गिरे थे।',2:'ओले बिकते नहीं। देखने में क्या एक जैसा है?'},
    ['दोनों का रंग और आकार सोचो।'],'रंग, आकार और चमक, तीनों मिलते हैं।'),
  teach('recap','Recap','What to remember',
    'Storm का नाम उसके रूप और जगह से। Hope verb भी, noun भी।',
    'Metaphor समझाना हो, तो दो बातें लिखो: किसकी तुलना किससे, और कौन-सा गुण एक जैसा है।')
]
const Funnel=({x,y,s=1}:{x:number,y:number,s?:number})=><g transform={`translate(${x} ${y}) scale(${s})`}><Cloud x={0} y={-62} s={1.2} fill="#8d9bb0"/><g className="en-sway"><path d="M-40-46H40Q30-30 14-12Q18 4 4 28Q2 40 6 52Q-6 44-6 28Q-20 8-18-10Q-32-28-40-46Z" fill="#a9b4c4" {...ink}/><path d="M-30-34Q0-24 32-34M-18-10Q0-2 14-12M-10 14Q0 20 9 14" fill="none" {...ink} strokeWidth="1.4"/></g></g>
const Swirl=({x,y,s=1,tone='#6f93bd'}:{x:number,y:number,s?:number,tone?:string})=><g transform={`translate(${x} ${y}) scale(${s})`}><g className="en-turn"><circle r="34" fill="#dce5f3"/><path d="M0-6C16-10 24 6 14 18C2 32-24 24-28 4C-32-20-10-36 10-34M0 6C-14 8-20-6-12-16C0-28 24-20 28 0C30 18 18 32 0 34" fill="none" stroke={tone} strokeWidth="6" strokeLinecap="round"/><circle r="5" fill="#fff" {...ink} strokeWidth="1.3"/></g></g>
const Wind=({x,y,s=1}:{x:number,y:number,s?:number})=><g transform={`translate(${x} ${y}) scale(${s})`} fill="none" stroke="#5b7fa8" strokeWidth="5" strokeLinecap="round"><path d="M-44-14H18Q34-16 30-28Q22-38 14-28M-44 2H34M-44 18H12Q28 20 24 32Q16 42 8 32"/></g>

function scene({id,beat,p,solved}:Frame){
  switch(id){
    case 'gloss':return <Pairs p={p} split={140} rows={beat===0?[['crest','the top of a hill','green'],['draped','covered, as with cloth','blue'],['locusts','insects that eat crops','gold'],['peso','money in Latin America','plain']]:[['conscience','inner sense of right','violet'],['amiable','friendly and pleasant','gold'],['contentment','quiet satisfaction','green'],['solitary','alone','plain']]}/>
    case 'amiable':return <><Person who="wife" x={200} y={196} s={1.25} mood="happy" hands={[-34,-66,34,-66]}/><Person who="boy" x={104} y={196} s={.85} mood="happy"/><Person who="boy" x={296} y={196} s={.85} mood="laugh"/><T x={200} y={232} c={'sx-mid '+(solved?'sx-green':'sx-red')}>{solved?'amiable':'what is she like?'}</T></>
    case 'storm-a':return beat===0?<><Wind x={104} y={110} s={1.2}/><T x={104} y={194} c="sx-mid">gale</T><T x={104} y={216} c="sx-small">extremely strong wind</T><Show p={during(p,.35,.6)}><g transform="translate(296 116)"><path className="en-sway" d="M-34-40Q0-54 34-40Q8-30-22-22Q10-22 22-14Q0-6-14 0Q8 2 12 10Q2 18-4 34" fill="none" stroke="#b98d57" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/></g><T x={296} y={194} c="sx-mid">whirlwind</T><T x={296} y={216} c="sx-small">spins very fast</T></Show></>:<><Funnel x={200} y={122} s={1.25}/><T x={200} y={222} c="sx-mid">tornado</T><T x={200} y={244} c="sx-small">a funnel-shaped cloud</T></>
    case 'storm-b':return beat===0?<><Swirl x={200} y={112} s={2}/><T x={200} y={218} c="sx-mid">a huge storm turning over warm sea</T></>:<>{([['hurricane','western Atlantic'],['typhoon','western Pacific'],['cyclone','Bay of Bengal']] as const).map(([n,where],i)=><Show key={n} p={i?during(p,i*.28,i*.28+.2):1}><Swirl x={70+i*130} y={104} s={1.2}/><T x={70+i*130} y={178} c="sx-mid">{n}</T><T x={70+i*130} y={200} c="sx-small">{where}</T></Show>)}</>
    case 'funnel':return <><Funnel x={200} y={120} s={1.3}/><T x={200} y={234} c={'sx-mid '+(solved?'sx-green':'sx-red')}>{solved?'tornado':'?'}</T></>
    case 'atlantic':return <><Swirl x={200} y={112} s={1.9}/><T x={200} y={218} c={'sx-mid '+(solved?'sx-green':'sx-red')}>{solved?'hurricane':'western Atlantic: ?'}</T></>
    case 'hope':return <><Tile x={200} y={48} w={140} h={50} tone="gold" c="sx-big">hope</Tile><path d="M166 76L118 104M234 76L282 104" {...ink}/><Tile x={104} y={126} w={176} h={40} tone="blue">verb: to wish</Tile><T x={104} y={176}>I hope it stops soon.</T><Show p={beat?p*2:0}><Tile x={296} y={126} w={176} h={40} tone="green">noun: a chance</Tile><T x={296} y={176}>There is still hope.</T></Show></>
    case 'noun':return <><Tile x={104} y={92} w={176} h={50} tone="blue">verb: an action</Tile><Tile x={296} y={92} w={176} h={50} tone="green">noun: a thing</Tile><T x={200} y={178} c="sx-mid">{solved?'new hope = noun':'which one can take “new”?'}</T></>
    case 'phrases':return <Pairs p={p} split={168} rows={beat===0?[['I hope so','I want it to happen','gold'],['I hope you don’t mind','a polite start','blue']]:beat===1?[['in the hope of','because it may happen','green'],['give up hope','stop believing','red']]:[['hope against hope','hope with little chance','violet']]}/>
    case 'against':return <><circle cx="200" cy="96" r="30" fill="#c8452b" {...ink}/><path d="M188 69Q176 96 188 123M212 69Q224 96 212 123" fill="none" stroke="#fff" strokeWidth="2" strokeDasharray="4 3"/><T x={200} y={164} c="sx-mid">1 ball, 12 runs</T><T x={200} y={206} c={'sx-mid '+(solved?'sx-green':'sx-red')}>{solved?'hoping against hope':'can they still win?'}</T></>
    case 'metaphor':return beat===0?<><circle cx="200" cy="116" r="86" fill="#eef1f7" stroke="#8fa3c2" strokeWidth="2"/>{Array.from({length:14},(_,i)=>{const a=i*Math.PI/7;return <rect key={i} x={(200+66*Math.cos(a)-9).toFixed(1)} y={(116+66*Math.sin(a)-11).toFixed(1)} width="18" height="22" fill="#cbd4e0" {...ink} strokeWidth="1.2"/>})}<path d="M200 98c-10-20-42-8-30 14l30 32 30-32c12-22-20-34-30-14Z" fill="#c8452b" {...ink}/><T x={200} y={236} c="sx-mid">the heart of the city</T></>:
      beat===1?<Scene label="clouds are mountains, drops are coins"><Cloud x={110} y={62} s={1.4}/><path d="M40 180L110 96L180 180Z" fill="#a3adba" {...ink}/><path d="M92 118L110 96L128 118L116 112L108 120Z" fill="#fff"/><path d="M270 60q16 24 0 34q-16-10 0-34Z" fill="#6fa8dc" {...ink}/><Coin x={270} y={150} r={22} n="10"/><T x={320} y={84}>drop</T><T x={326} y={156}>coin</T></Scene>:
      <Pairs p={p} split={128} rows={[['hailstones','pearls: white, round','blue'],['locusts','a plague: spread fast, destroy','red'],['Lencho','an ox: strong, hard-working','gold']]}/>
    case 'ox':return <><Person who="lencho" x={106} y={190} s={1.25} hands={[-34,-66,34,-66]}/><T x={200} y={130} c="sx-big">=</T><g transform="translate(294 130)"><path d="M-44-16Q0-34 44-14V18H34V48H24V22H-22V48H-32V18Q-46 10-44-16Z" fill="#b98d57" {...ink}/><path d="M-40-24Q-66-34-66-10Q-64 8-48 8Q-36 4-36-14Z" fill="#c9a26a" {...ink}/><path d="M-60-26Q-74-34-70-48M-46-28Q-40-38-46-50" fill="none" stroke="#19283e" strokeWidth="8" strokeLinecap="round"/><path d="M-60-26Q-74-34-70-48M-46-28Q-40-38-46-50" fill="none" stroke="#fff6e0" strokeWidth="4.5" strokeLinecap="round"/><circle cx="-56" cy="-12" r="2.2" fill="#19283e"/></g><T x={200} y={228} c={'sx-mid '+(solved?'sx-green':'sx-red')}>{solved?'strong and hard-working':'what is the same?'}</T></>
    case 'pearls':return <>{[0,1,2].map(i=><circle key={i} cx={74+i*32} cy={104+i%2*18} r="15" fill="#eef5fb" stroke="#7f93ad" strokeWidth="2"/>)}<T x={106} y={166} c="sx-mid">hailstones</T><T x={200} y={118} c="sx-big">=</T><path d="M236 90Q296 150 356 90" fill="none" stroke="#8b93a3" strokeWidth="1.5"/>{[0,1,2,3,4,5,6].map(i=>{const t=i/6;return <g key={i}><circle cx={236+120*t} cy={90+120*t*(1-t)} r="10" fill="#fffaf0" {...ink} strokeWidth="1.3"/><circle cx={233+120*t} cy={87+120*t*(1-t)} r="2.4" fill="#f3c65e"/></g>})}<T x={296} y={166} c="sx-mid">pearls</T><T x={200} y={222} c={'sx-mid '+(solved?'sx-green':'sx-red')}>{solved?'white, round and shiny':'what is the same?'}</T></>
    case 'recap':return beat===0?<Pairs p={p} split={130} rows={[['tornado','funnel cloud','blue'],['hurricane','Atlantic','violet'],['cyclone','Bay of Bengal','green'],['hope','verb and noun','gold']]}/>:<Steps p={p} items={['What is compared with what?','Which quality do they share?']} tone="gold"/>
  }
}
export const lesson:Lesson={id:'eng10-4',eyebrow:'Class 10 English · A Letter to God 4',title:'Words and metaphors',heading:'Why are raindrops coins?',
  intro:'Learn the hard words of the story, sort out six storms, use “hope” correctly and explain metaphors.',outline:['Story words','Storms','Hope','Metaphors'],done:'You can use the words of the story',steps,scene}
