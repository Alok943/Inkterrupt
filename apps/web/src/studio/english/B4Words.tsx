import {teach,choice,type Frame,type Lesson} from '../science/LessonPlayer'
import {Person,Pairs,Steps,Book,T,Show,Tile,during,ink} from './story'

// Vocabulary and Structures in Context I to IV: glossed words, binomials, prefixes and idioms. Practice sentences are our own.
const steps=[
  teach('gloss','Story words','Four words from the story',
    'Ardent यानी बहुत गहरी, सच्ची चाह वाला। Savour यानी किसी चीज़ का पूरा मज़ा लेना।',
    'Immensely यानी बेहद। Taken aback यानी अचानक चौंक जाना।'),
  choice('aback','Story words','Use the phrase','अचानक कुछ ऐसा हो, जिसकी उम्मीद न हो।',
    'I was ___ when the quiet boy began to sing on stage.',['taken aback','ardent','savouring'],0,
    {1:'Ardent यानी गहरी चाह वाला, जैसे ardent fan।',2:'Savouring यानी मज़ा लेना। यहाँ was के बाद चौंकने वाली बात चाहिए।'},
    ['किसी चुप लड़के से गाने की उम्मीद थी क्या?'],'Taken aback यानी हैरान रह जाना।'),
  teach('pairs','Binomials','Words that travel in pairs',
    'Hide and seek: दो शब्द, बीच में and, और हमेशा इसी क्रम में। कोई seek and hide नहीं कहता। इसे binomial कहते हैं।',
    'Odds and ends, right or wrong भी binomials हैं। इनका क्रम याद रखना होता है।'),
  teach('bino-a','Binomials','Learn four',
    'Sink or swim: बिना मदद के, या तो सफल या असफल। On and off: कभी-कभी, रुक-रुककर।',
    'Mix and match: अलग चीज़ें मिलाकर नए मेल बनाना। All or nothing: या तो पूरा, या बिल्कुल नहीं।'),
  teach('bino-b','Binomials','Learn four more',
    'Part and parcel: किसी चीज़ का ज़रूरी हिस्सा। Pick and choose: सिर्फ़ अपनी पसंद का चुनना।',
    'Sooner or later: कभी न कभी, ज़रूर। Leaps and bounds: बहुत तेज़ी से बढ़ना।'),
  choice('leaps','Binomials','Pick the pair','Avva ने कुछ ही महीनों में पढ़ना सीख लिया।',
    'Her reading improved by ___.',['on and off','leaps and bounds','odds and ends'],1,
    {0:'On and off यानी रुक-रुककर।',2:'Odds and ends यानी छोटी-मोटी चीज़ें।'},
    ['तेज़ तरक़्क़ी के लिए, जैसे छलाँग लगाना।'],'By leaps and bounds यानी बहुत तेज़ी से।'),
  choice('part','Binomials','Pick the pair','हर काम के साथ कुछ चीज़ें आती ही हैं।',
    'Making mistakes is ___ of learning.',['all or nothing','sink or swim','part and parcel'],2,
    {0:'यह “पूरा या कुछ नहीं” के लिए है।',1:'यह बिना मदद के कोशिश के लिए है।'},
    ['ग़लतियाँ सीखने का ज़रूरी हिस्सा हैं।'],'Part and parcel यानी ज़रूरी हिस्सा।'),
  teach('prefix','Prefixes','A small start, a new meaning',
    'Prefix शब्द के आगे जुड़ता है और मतलब बदल देता है। Happy से unhappy, dependent से independent।',
    'Un, in, im और dis ज़्यादातर उल्टा मतलब बनाते हैं। Mis यानी ग़लत ढंग से। Extra यानी सामान्य से बढ़कर।'),
  teach('build','Prefixes','Build the words',
    'un: unpopular, unimportant, uninteresting. in: incorrect. im: impossible, जो अक्सर p, b, m से पहले आता है।',
    'dis: disbelief, disrespect, discontinue. mis: misunderstand. extra: extraordinary.'),
  choice('possible','Prefixes','Choose the prefix','शब्द की शुरुआत p से है।',
    'Which is the correct opposite of “possible”?',['unpossible','inpossible','impossible'],2,
    {0:'Un यहाँ नहीं लगता। p से पहले क्या आता है?',1:'बोलकर देखो। n और p साथ बोलना कठिन है।'},
    ['p, b, m से पहले in बदलकर क्या बन जाता है?'],'p से पहले im: impossible।'),
  choice('under','Prefixes','Not the opposite','“समझना” से “ग़लत समझना” बनाओ।',
    'Which word means “to understand wrongly”?',['disunderstand','misunderstand','ununderstand'],1,
    {0:'ऐसा कोई शब्द नहीं है।',2:'ऐसा कोई शब्द नहीं है।'},
    ['“ग़लत ढंग से” वाला prefix कौन-सा था?'],'Mis यानी ग़लत ढंग से, जैसे mistake और misspell।'),
  teach('idiom','Idioms','Pass with flying colours',
    'Idiom का मतलब उसके शब्दों से अलग होता है। Pass with flying colours यानी शानदार ढंग से सफल होना। रंगों से इसका कोई लेना-देना नहीं।',
    'Hit the books: मन लगाकर पढ़ना। Burn the midnight oil: देर रात तक पढ़ना या काम करना।',
    'Learn by heart: ज़बानी याद करना। Learn the ropes: काम करने का तरीका सीखना।',
    'Rack your brain: दिमाग़ पर बहुत ज़ोर डालना। Draw a blank: कुछ भी याद न आना।'),
  choice('blank','Idioms','Which idiom fits?','Exam में नाम ज़बान पर था, पर याद ही नहीं आया।',
    'I tried to remember his name, but I ___.',['drew a blank','hit the books','learnt the ropes'],0,
    {1:'यह पढ़ाई शुरू करने के लिए है।',2:'यह काम सीखने के लिए है।'},
    ['दिमाग़ में बिल्कुल ख़ाली जगह।'],'Draw a blank यानी याद न आना।'),
  choice('heart','Idioms','Which idiom fits?','Avva पूरा episode बिना देखे दोहरा देती थीं।',
    'She knew every line ___.',['with flying colours','by heart','at midnight'],1,
    {0:'यह शानदार सफलता के लिए है।',2:'यह idiom नहीं है।'},
    ['ज़बानी याद होना।'],'Know by heart यानी ज़बानी याद होना।'),
  teach('recap','Recap','What to remember',
    'Binomial का क्रम नहीं बदलता। Prefix आगे लगकर मतलब बदलता है।',
    'Idiom का मतलब शब्द-शब्द मत निकालो। रोज़ एक idiom अपने sentence में लिखो।')
]
type Row=[string,string,('gold'|'blue'|'green'|'violet'|'red'|'plain')?]
const Prefix=({a,b,p,tone='green'}:{a:string,b:string,p:number,tone?:'green'|'red'|'gold'})=>{const t=during(p,.1,.5);return <><Tile x={130-24*(1-t)} y={96} w={86} h={56} tone={tone} c="sx-big">{a}</Tile><Tile x={246+10*(1-t)} y={96} w={142} h={56} tone="blue" c="sx-big">{b}</Tile><Show p={during(p,.5,.8)}><T x={200} y={184} c="sx-big">{a+b}</T></Show></>}

function scene({id,beat,p,solved}:Frame){
  const climb=solved?Math.min(4,Math.floor(p*5.01)):0
  switch(id){
    case 'gloss':return <Pairs p={p} split={140} rows={beat===0?[['ardent','keen, full of feeling','red'],['savour','enjoy to the fullest','gold']]:[['immensely','extremely','blue'],['taken aback','very surprised','violet']]}/>
    case 'aback':return <><Person who="wife" x={110} y={200} s={1.3} mood="surprise" hands={[-24,-84,24,-84]}/><Person who="boy" x={280} y={200} s={1.05} mood="laugh" hands={[-24,-96,24,-96]}/><path d="M326 70v26M326 70l16-5v24" fill="none" {...ink}/><circle cx="321" cy="97" r="5"/><circle cx="337" cy="90" r="5"/><T x={200} y={234} c={'sx-mid '+(solved?'sx-green':'sx-red')}>{solved?'taken aback':'how does she feel?'}</T></>
    case 'pairs':return beat===0?<><Tile x={90} y={96} w={130} h={60} tone="gold" c="sx-big">hide</Tile><T x={200} y={103} c="sx-mid">and</T><Tile x={310} y={96} w={130} h={60} tone="green" c="sx-big">seek</Tile><Show p={during(p,.4,.7)}><T x={200} y={182} c="sx-mid sx-red">never “seek and hide”</T></Show></>:<Pairs p={p} split={150} rows={[['odds and ends','small, different things','gold'],['right or wrong','good or bad','blue']]}/>
    case 'bino-a':case 'bino-b':{const rows:Row[]=id==='bino-a'?[['sink or swim','win or lose, no help','blue'],['on and off','sometimes','gold'],['mix and match','combine in new ways','green'],['all or nothing','fully, or not at all','red']]:[['part and parcel','a necessary part','violet'],['pick and choose','take only the best','gold'],['sooner or later','at some time','blue'],['leaps and bounds','very quickly','green']];return <Pairs split={158} p={p} rows={beat?rows:rows.slice(0,2)}/>}
    case 'leaps':return <><path d="M40 196H100V160H160V124H220V88H280V52H360" fill="none" stroke="#8b93a3" strokeWidth="4"/><Person who="avva" x={70+60*climb} y={194-36*climb} s={.44} mood="happy"/><T x={200} y={234} c={'sx-mid '+(solved?'sx-green':'sx-red')}>{solved?'by leaps and bounds':'very fast progress = ?'}</T></>
    case 'part':return <><Tile x={200} y={110} w={300} h={90} tone="blue"/><T x={134} y={116} c="sx-mid sx-flat">learning</T><Tile x={280} y={132} w={104} h={36} tone={solved?'green':'gold'} c="">mistakes</Tile><T x={200} y={206} c={'sx-mid '+(solved?'sx-green':'sx-red')}>{solved?'part and parcel':'a necessary part = ?'}</T></>
    case 'prefix':return beat===0?<Prefix a="un" b="happy" p={p}/>:<Pairs p={p} split={150} rows={[['un, in, im, dis','the opposite','red'],['mis','wrongly','gold'],['extra','more than usual','green']]}/>
    case 'build':return <Pairs p={p} split={90} rows={beat===0?[['un','popular, important','red'],['in','correct','gold'],['im','possible','blue']]:[['dis','belief, respect, continue','red'],['mis','understand','gold'],['extra','ordinary','green']]}/>
    case 'possible':return <Prefix a={solved?'im':'?'} b="possible" p={solved?p:.2} tone="gold"/>
    case 'under':return <Prefix a={solved?'mis':'?'} b="understand" p={solved?p:.2} tone="gold"/>
    case 'idiom':return beat===0?<><g className="en-sway"><path d="M96 190V44" stroke="#7a5a3a" strokeWidth="6" strokeLinecap="round"/><path d="M98 48Q150 30 196 52T290 48V116Q246 136 196 116T98 116Z" fill="#f3c65e" {...ink}/><path d="M98 72Q150 54 196 76T290 72V94Q246 114 196 96T98 94Z" fill="#c8452b"/></g><T x={210} y={186} c="sx-mid">passed very well</T></>:beat===1?<><Book x={90} y={104} s={1.1} title="Study"/><T x={90} y={186} c="sx-mid">hit the books</T><Show p={during(p,.35,.65)}><path d="M272 128H328L320 148H280Z" fill="#b98d57" {...ink}/><path d="M286 128Q276 96 300 84Q324 96 314 128Z" fill="#eef5fb" {...ink}/><path className="en-sway" d="M300 124q-10-11 0-26q10 15 0 26Z" fill="#f5a63c"/><circle cx="352" cy="58" r="16" fill="#f3c65e" {...ink}/><T x={300} y={186}>burn the midnight oil</T></Show></>:
      <Pairs p={p} split={158} rows={beat===2?[['learn by heart','memorise','red'],['learn the ropes','learn how to do a job','green']]:[['rack your brain','think very hard','gold'],['draw a blank','remember nothing','plain']]}/>
    case 'blank':return <><Person who="boy" x={120} y={206} s={1.35} mood="worried" hands={[-21,-40,18,-104]}/><rect x="222" y="62" width="120" height="84" rx="12" fill="#fffdf6" {...ink}/><circle cx="206" cy="120" r="6" fill="#fffdf6" {...ink}/><circle cx="190" cy="126" r="4" fill="#fffdf6" {...ink}/><T x={282} y={184} c={'sx-mid '+(solved?'sx-green':'sx-red')}>{solved?'drew a blank':'nothing comes'}</T></>
    case 'heart':return <><Person who="avva" x={120} y={206} s={1.35} mood="happy" hands={[-32,-76,4,-62]}/><path d="M282 92c-14-28-56-10-40 18l40 42 40-42c16-28-26-46-40-18Z" fill="#c8452b" {...ink}/><T x={282} y={196} c={'sx-mid '+(solved?'sx-green':'sx-red')}>{solved?'by heart':'every line, no book'}</T></>
    case 'recap':return beat===0?<Pairs p={p} split={130} rows={[['binomial','a fixed pair of words','gold'],['prefix','added at the front','green'],['idiom','not word for word','violet']]}/>:<Steps p={p} items={['learn one idiom','write your own sentence','use it tomorrow']}/>
  }
}
export const lesson:Lesson={id:'eng9-4',eyebrow:'Class 9 English · Kaveri Unit 1 · 4',title:'Pairs, prefixes and idioms',heading:'Why nobody says “seek and hide”',
  intro:'Learn word pairs that never change order, build new words with prefixes, and use idioms about learning.',outline:['Story words','Binomials','Prefixes','Idioms'],done:'You have a bigger word kit',steps,scene}
