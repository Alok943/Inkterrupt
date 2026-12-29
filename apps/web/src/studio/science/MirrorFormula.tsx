import {LessonPlayer,teach,choice,number,play,type Frame,type Lesson} from './LessonPlayer'
import {AXIS,POLE,H,Mirror,Axis,Upright,RayDiagram,imageOf,SCALE,PairMirrors,Reach,Ray,T,Span,clamp,type Kind} from './mirrorScenes'
import {Show,Tile,Leads,Blocks,TINT,during,type Point,type Tone} from './draw'

const fmt=(n:number)=>!Number.isFinite(n)?'∞':(n>0?'+':n<0?'−':'')+Number(Math.abs(n).toFixed(1))

const STEPS=[
  teach('why','Start here','Position without drawing',
    'पिछले lesson में image ray diagram से ढूँढी थी। पर अगर ठीक-ठीक distance चाहिए, तो drawing काफ़ी नहीं।',
    'तीन दूरियाँ हैं, तीनों pole P से नापी जाती हैं: object distance u, image distance v, और focal length f।',
    'एक छोटा formula तीनों को जोड़ता है। पर उससे पहले एक नियम चाहिए कि कौन-सी दूरी plus होगी और कौन-सी minus।'),
  teach('signs','Sign convention','New Cartesian signs',
    'Pole P को origin मानो, और principal axis को x-axis। Object हमेशा बाईं तरफ़ रखते हैं।',
    'P से दाईं तरफ़ नापी दूरी positive, और बाईं तरफ़ negative। इसलिए सामने रखे object का u हमेशा negative है।',
    'Axis से ऊपर की height positive, नीचे की negative। सीधी image की height plus, उल्टी की minus।',
    'इसे graph जैसा सोचो: दायाँ और ऊपर plus, बायाँ और नीचे minus।'),
  choice('f-concave','Sign convention','Sign of f, concave','Concave mirror का focus कहाँ है, यह याद करो।',
    'What is the sign of the focal length of a concave mirror?',['Positive','Negative'],1,
    {0:'Plus दाईं तरफ़, यानी mirror के पीछे होता है। Concave का F सामने है।'},
    ['F सामने है, यानी P के किस तरफ़?'],'F सामने, P के बाईं ओर है, इसलिए concave का f negative है।'),
  choice('f-convex','Sign convention','Sign of f, convex','अब convex mirror का focus सोचो।',
    'What is the sign of the focal length of a convex mirror?',['Positive','Negative'],0,
    {1:'Minus सामने वाली तरफ़ के लिए है। Convex का F पीछे है।'},
    ['Convex का F mirror के किस तरफ़ है?'],'F पीछे, P के दाईं ओर है, इसलिए convex का f positive है।'),
  teach('formula','Formula','The mirror formula',
    'Mirror formula है: 1/v + 1/u = 1/f। यह concave और convex दोनों पर, हर object position के लिए चलता है।',
    'चार कदम: पहले दिए गए numbers sign के साथ लिखो। फिर formula। फिर unknown को अकेला करो।',
    'आख़िर में answer का sign पढ़ो। v negative है तो image सामने और real; v positive है तो पीछे और virtual।'),
  teach('example','Worked example','A concave mirror',
    'एक object concave mirror से 30 cm आगे है, और focal length 20 cm है। Signs: u = −30, f = −20।',
    'Formula घुमाओ: 1/v = 1/f − 1/u = −1/20 + 1/30।',
    'LCM 60 लो: −3/60 + 2/60 = −1/60। इसलिए v = −60 cm।',
    'v negative है, यानी image mirror से 60 cm आगे, object वाली तरफ़। वहाँ screen रखोगे तो image मिलेगी।'),
  teach('magnification','Magnification','How big, and which way up',
    'Magnification m बताता है image, object से कितनी गुना है: m = image height ÷ object height।',
    'दूरियों से भी निकलता है: m = −v/u। Formula के आगे वाला minus मत भूलना।',
    'm का sign बताता है direction: minus मतलब उल्टी और real, plus मतलब सीधी और virtual।',
    'm का size बताता है आकार: 1 से बड़ा मतलब enlarged, 1 से छोटा मतलब diminished।',
    'पिछले example में m = −(−60)/(−30) = −2। यानी image उल्टी है, और दोगुनी बड़ी।'),
  play('explore','Try it','Watch u, v and m together',
    'Mirror चुनो और object खिसकाओ। देखो v और m के signs कब बदलते हैं। f का size 15 cm है।',
    [{key:'kind',label:'Mirror',choices:[[0,'Concave'],[1,'Convex']]},{key:'distance',label:'Object distance',min:6,max:64,unit:'cm'}],{kind:0,distance:30},
    v=>{const {v:image,m}=imageOf(-v.distance,v.kind?'convex':'concave')
      return `u = −${v.distance} · f = ${v.kind?'+':'−'}15 · v = ${fmt(image)} · m = ${fmt(m)}`}),
  number('v1','Together','Find the image distance','अब साथ करेंगे। Concave mirror, f = 10 cm, object 15 cm आगे। पहले signs लगाओ, फिर v निकालो।',
    'Concave mirror: f = −10 cm, u = −15 cm. Find v.',-30,'cm',
    {'30':'Number सही है, पर image सामने बनती है, इसलिए minus।','-6':'आपने 1/u घटाने की जगह जोड़ा। 1/v = 1/f − 1/u।','6':'1/v = 1/f − 1/u लिखो, और signs के साथ रखो।'},
    ['1/v = 1/f − 1/u = −1/10 + 1/15।','LCM 30 लो: −3/30 + 2/30।'],'1/v = −1/30, इसलिए v = −30 cm। Image सामने, real।',true),
  number('m1','Together','Find the magnification','इसी image का magnification निकालो।',
    'u = −15 cm and v = −30 cm. Find m.',-2,'',
    {'2':'Formula में आगे minus है: m = −v/u।','-0.5':'v को u से बाँटो, u को v से नहीं।','0.5':'m = −v/u है। v ऊपर आता है।'},
    ['m = −v/u।','−(−30) ÷ (−15) करो।'],'m = −(−30)/(−15) = −2।',true),
  choice('read-m','Together','Read the answer','m = −2 निकला। इसका मतलब?',
    'What does m = −2 tell you about the image?',['Virtual, erect, twice as big','Real, inverted, twice as big','Real, inverted, half size'],1,
    {0:'Minus sign का मतलब उल्टी image है।',2:'2 का size 1 से बड़ा है, इसलिए बड़ी।'},
    ['पहले sign पढ़ो, फिर size।'],'Minus: real और inverted। 2: दोगुनी बड़ी।'),
  teach('example-convex','Worked example','A convex mirror',
    'Convex mirror, focal length 15 cm, object 30 cm आगे। Signs: f = +15, u = −30।',
    '1/v = 1/f − 1/u = 1/15 + 1/30 = 3/30। इसलिए v = +10 cm।',
    'm = −v/u = −(10)/(−30) = +1/3। Image पीछे, virtual, सीधी, और एक-तिहाई size की।'),
  number('v2','Your turn','A new convex mirror','आपकी बारी। Numbers नए हैं।',
    'Convex mirror: f = +20 cm, u = −20 cm. Find v.',10,'cm',
    {'-10':'Convex की image पीछे बनती है, इसलिए v positive होगा।','0':'1/u घटाने पर plus बनता है: 1/f − 1/u = 1/20 + 1/20।'},
    ['1/v = 1/f − 1/u।','1/20 + 1/20 = 2/20।'],'v = +10 cm: mirror के 10 cm पीछे।',true),
  number('v3','Your turn','Object inside the focus','एक और। इस बार object focus के अंदर है।',
    'Concave mirror: f = −15 cm, u = −10 cm. Find v.',30,'cm',
    {'-30':'1/v = −1/15 + 1/10 positive आता है। Sign फिर देखो।','-6':'1/u को घटाना है, इसलिए वो plus बन जाता है।'},
    ['1/v = −1/15 + 1/10।','LCM 30 लो: −2/30 + 3/30।'],'v = +30 cm: image पीछे, virtual और बड़ी।',true),
  number('h','Your turn','Find the image height','अब height। Magnification पता हो, तो image height सीधे निकलती है।',
    'An object 2 cm tall has m = +3. Find the image height.',6,'cm',
    {'5':'m गुना करता है, जोड़ता नहीं।','-6':'m positive है, इसलिए image सीधी और height positive।','1.5':'m = image height ÷ object height है।'},
    ['image height = m × object height।'],'3 × 2 = 6 cm, और plus होने से सीधी।',true),
  choice('which','Your turn','Name the mirror','बिना देखे mirror पहचानो।',
    'A mirror gives m = +0.5 for a real object. Which mirror is it?',['Concave','Convex','Plane'],1,
    {0:'Concave की virtual image हमेशा बड़ी होती है, 1 से ज़्यादा।',2:'Plane mirror में m हमेशा +1 होता है।'},
    ['सीधी और छोटी image कौन देता है?'],'सीधी और छोटी image सिर्फ़ convex mirror देता है।'),
  teach('recap','Recap','Three lines to remember',
    'Signs: P से दाईं ओर और ऊपर plus, बाईं ओर और नीचे minus।',
    'Mirror formula: 1/v + 1/u = 1/f। Magnification: m = −v/u।',
    'Answer का sign पढ़ो, वही image का nature बताता है। Concave का f minus, convex का f plus।')
]

/* ---------- Drawings ---------- */
const X=(cm:number)=>POLE+cm*SCALE
const FOCUS:Record<Kind,number>={concave:-15,convex:15}

/** The formula with each distance in the colour of its measuring line. */
const Formula=({x,y,p=1}:{x:number,y:number,p?:number})=><g style={{opacity:clamp(p)}}><text x={x} y={y} textAnchor="middle" className="sx-big">
  <tspan style={{fill:TINT.violet.stroke}}>1/v</tspan> + <tspan style={{fill:TINT.red.stroke}}>1/u</tspan> = <tspan style={{fill:TINT.green.stroke}}>1/f</tspan></text></g>

/** u, then v, then f, each measured from the pole on the same ray diagram. */
const Distances=({p}:{p:number})=><>
  <RayDiagram distance={45} kind="concave" labels={false}/>
  <Reach to={X(-45)} y={192} label="u" tone="red" p={during(p,0,.3)}/>
  <Reach to={X(-22.5)} y={216} label="v" tone="violet" p={during(p,.33,.6)}/>
  <Reach to={X(-15)} y={240} label="f" tone="green" p={during(p,.65,.9)}/>
</>

/** The facts of a question on a picture. distance is the drawn one; the labels carry the real numbers. */
function Given({kind,distance,u,f,p=1,image='v = ?'}:{kind:Kind,distance:number,u:string,f:string,p?:number,image?:string}){
  const convex=kind==='convex'
  return <>
    <Mirror kind={kind}/><Axis kind={kind} marks="PF"/>
    <Upright x={X(-distance)} height={H} kind="object" label="object"/>
    <Reach to={X(-distance)} y={convex||distance>15?178:240} label={'u = '+u} tone="red" p={during(p,0,.4)}/>
    <Reach to={X(FOCUS[kind])} y={convex||distance>15?218:216} label={'f = '+f} tone="green" p={during(p,.4,.8)}/>
    <Show p={during(p,.8,1)}><Tile x={66} y={56} w={92} tone="violet">{image}</Tile></Show>
  </>
}

/** 1/u crosses the equals sign and changes sign, then the numbers drop into place. */
function Rearrange({p,f,u}:{p:number,f:string,u:string}){
  const move=during(p,.12,.42),at=(a:number,b:number)=>a+(b-a)*move
  const lift=Math.sin(move*Math.PI)*30
  return <>
    <T x={at(106,96)} y={84} c="sx-big sx-violet">1/v</T>
    <T x={at(238,150)} y={84} c="sx-big">=</T>
    <T x={at(290,206)} y={84} c="sx-big sx-green">1/f</T>
    <T x={at(178,286)} y={84-lift} c="sx-big sx-red">{move<.5?'+ 1/u':'− 1/u'}</T>
    <Leads a={[206,98]} b={[206,146]} p={during(p,.5,.62)}/><Leads a={[286,98]} b={[286,146]} p={during(p,.7,.82)}/>
    <Show p={during(p,.45,.55)}><T x={96} y={176} c="sx-big sx-violet">1/v</T><T x={150} y={176} c="sx-big">=</T></Show>
    <Show p={during(p,.6,.7)}><T x={206} y={176} c="sx-big sx-green">{f}</T></Show>
    <Show p={during(p,.8,.95)}><T x={286} y={176} c="sx-big sx-red">{u}</T></Show>
    <Show p={during(p,.9,1)}><T x={200} y={224} c="sx-small">minus a minus becomes plus</T></Show>
  </>
}

const Bracket=({x,from,to,label,tone}:{x:number,from:number,to:number,label:string,tone:Tone})=><g>
  <path d={`M${x} ${from}V${to}M${x-5} ${from}h10M${x-5} ${to}h10`} style={{fill:'none',stroke:TINT[tone].stroke,strokeWidth:2.2}}/>
  <text x={x-9} y={(from+to)/2+5} textAnchor="end" style={{fill:TINT[tone].stroke}}>{label}</text></g>

const SIZE:Point=[X(-22.5),X(-45)] // the worked example: object, and an image twice its size

/** The worked example's object and image. Beat by beat: heights, matching triangles, then the numbers. */
function Magnify({beat,p}:{beat:number,p:number}){
  const [ox,ix]=SIZE
  return <>
    {beat===1&&<>
      <path d={`M${ox} ${AXIS}V${AXIS-H}L${POLE} ${AXIS}Z`} style={{fill:TINT.red.fill}}/>
      <path d={`M${ix} ${AXIS}V${AXIS+2*H}L${POLE} ${AXIS}Z`} style={{fill:TINT.violet.fill,opacity:during(p,.25,.5)}}/></>}
    <Mirror kind="concave" label={false}/><Axis kind="concave" marks="P"/>
    <Upright x={ox} height={H} kind="object"/><Upright x={ix} height={-2*H} kind="image"/>
    {beat===0&&<><Bracket x={ox-14} from={AXIS} to={AXIS-H} label="h" tone="red"/><Show p={during(p,.35,.6)}><Bracket x={ix-14} from={AXIS} to={AXIS+2*H} label="h′" tone="violet"/></Show>
      <T x={ox} y={AXIS-H-10} c="sx-small">object</T><T x={ix} y={AXIS+2*H+17} c="sx-small sx-violet">image</T>
      <Show p={during(p,.65,.95)}><T x={92} y={48} c="sx-big">m = h′ / h</T></Show></>}
    {beat===1&&<><Ray a={[ox,AXIS-H]} b={[POLE,AXIS]} p={during(p,0,.25)}/><Ray a={[POLE,AXIS]} b={[ix,AXIS+2*H]} p={during(p,.25,.5)} tone="out"/>
      <Reach to={ox} y={216} label="u" tone="red" p={during(p,.4,.55)}/><Reach to={ix} y={238} label="v" tone="violet" p={during(p,.55,.7)}/>
      <Show p={during(p,.75,1)}><T x={92} y={48} c="sx-big">m = −v / u</T></Show></>}
    {beat===4&&<>
      {[0,1].map(k=><Show key={k} p={during(p,.1+k*.2,.3+k*.2)}><rect x={ix-34} y={AXIS+k*H+1} width="22" height={H-2} rx="3" style={{...TINT.violet,strokeWidth:1.6}}/><T x={ix-23} y={AXIS+k*H+22} c="sx-flat">{k+1}</T></Show>)}
      <Reach to={ox} y={216} label="u = −30" tone="red"/><Reach to={ix} y={238} label="v = −60" tone="violet"/>
      <Show p={during(p,.55,.95)}><T x={110} y={48} c="sx-big">m = −2</T><T x={110} y={72} c="sx-small">−(−60) / (−30)</T></Show></>}
  </>
}

/** An arrow beside the object: which way up it is, or how big it is, is what m says. */
const Beside=({x,m,virtual=false}:{x:number,m:number,virtual?:boolean})=><><path className="sx-thin" d={`M${x-52} ${AXIS}h104`}/>
  <Upright x={x-22} height={44} kind="object"/><Upright x={x+22} height={44*m} kind="image" virtual={virtual}/></>

function SignOfM({p}:{p:number}){
  return <>
    <Beside x={106} m={-1}/><T x={106} y={46} c="sx-big sx-red">m &lt; 0</T><T x={106} y={214} c="sx-mid">real, inverted</T>
    <Show p={during(p,.4,.8)}><Beside x={294} m={1} virtual/><T x={294} y={46} c="sx-big sx-green">m &gt; 0</T><T x={294} y={214} c="sx-mid">virtual, erect</T></Show>
  </>
}

/** The image grows while a marker runs along the scale of |m|. */
function SizeOfM({p}:{p:number}){
  const size=.4+1.6*clamp(p),x=(n:number)=>50+n*150
  return <>
    <path className="sx-thin" d="M90 158H310"/>
    <g transform="translate(0 26)"><Upright x={150} height={55} kind="object"/><Upright x={250} height={55*size} kind="image"/></g>
    <T x={150} y={180} c="sx-small">object</T><T x={250} y={180} c="sx-small sx-violet">image</T>
    <path d={`M${x(0)} 212H${x(1)}`} stroke={TINT.gold.stroke} strokeWidth="6"/><path d={`M${x(1)} 212H${x(2)}`} stroke={TINT.green.stroke} strokeWidth="6"/>
    {[0,1,2].map(n=><T key={n} x={x(n)} y={234}>{n}</T>)}<circle cx={x(size)} cy="212" r="8" className="sx-dot"/>
    <T x={x(.5)} y={252} c="sx-small">diminished</T><T x={x(1.5)} y={252} c="sx-small">enlarged</T><T x={26} y={217} >|m|</T>
  </>
}

/** Four steps in reading order, lighting up in turn. */
const FourSteps=({p}:{p:number})=><>{([['1 · signs','u = −   f = ±','red'],['2 · formula','1/v + 1/u = 1/f','gold'],['3 · solve','1/v = 1/f − 1/u','violet'],['4 · read the sign','v < 0 or v > 0 ?','green']] as [string,string,Tone][])
  .map(([name,what,tone],i)=>{const x=104+i%2*192,y=74+Math.floor(i/2)*118
    return <g key={name}>{i>0&&<Leads a={([[0,0],[188,74],[250,116],[188,192]] as Point[])[i]} b={([[0,0],[212,74],[150,150],[212,192]] as Point[])[i]} p={during(p,i*.25-.05,i*.25+.05)}/>}
      <Show p={i?during(p,i*.25,i*.25+.15):1}><rect x={x-84} y={y-40} width="168" height="80" rx="12" style={{...TINT[tone],strokeWidth:1.8}}/>
        <T x={x} y={y-12} c="sx-flat">{name}</T><T x={x} y={y+19} c="sx-mid sx-flat">{what}</T></Show></g>})}</>

/** Where the image is, and so what it is, for each sign of v. */
const ReadSign=({p}:{p:number})=><>
  <rect x="8" y="30" width={POLE-8} height="204" fill={TINT.red.fill} style={{opacity:.45}}/>
  <g style={{opacity:during(p,.45,.7)}}><rect x={POLE} y="30" width={392-POLE} height="204" fill={TINT.green.fill} style={{opacity:.6}}/></g>
  <Mirror kind="concave" label={false}/><Axis kind="concave" marks="P"/>
  <Show p={during(p,0,.3)}><Upright x={150} height={-46} kind="image"/><T x={138} y={56} c="sx-mid sx-red">v &lt; 0</T><T x={138} y={78}>in front, real</T></Show>
  <Show p={during(p,.5,.85)}><Upright x={334} height={46} kind="image" virtual/><T x={334} y={56} c="sx-mid sx-green">v &gt; 0</T><T x={334} y={208}>behind,</T><T x={334} y={225}>virtual</T></Show>
</>

function Signs({beat,p}:{beat:number,p:number}){
  const grid=beat===3?during(p,0,.6):0
  return <>
    {beat>=1&&<><rect x="8" y="30" width={POLE-8} height="204" fill={TINT.red.fill} style={{opacity:.4*(beat===1?during(p,0,.5):1)}}/>
      <rect x={POLE} y="30" width={392-POLE} height="204" fill={TINT.green.fill} style={{opacity:.5*(beat===1?during(p,.5,1):1)}}/></>}
    {grid>0&&<g style={{opacity:grid}}>{Array.from({length:11},(_,i)=><path key={i} stroke="#c6cfdf" strokeWidth="1" d={`M${POLE-240+i*34} 30V234`}/>)}{[-3,-2,-1,1,2,3].map(i=><path key={i} stroke="#c6cfdf" strokeWidth="1" d={`M8 ${AXIS+i*34}H392`}/>)}</g>}
    <Mirror kind="concave" label={false}/><Axis kind="concave" marks="P"/>
    <path className="sx-thin" d={`M${POLE} 28V240`}/>
    <Upright x={110} height={H} kind="object" label="object"/>
    {beat>=1&&<><Ray a={[POLE,224]} b={[60,224]} tone="in" p={beat===1?p*2:1}/><T x={150} y={246} c="sx-red">− distances</T>
      <Ray a={[POLE,224]} b={[385,224]} tone="out" p={beat===1?p*2-1:1}/><T x={338} y={246} c="sx-green">+</T></>}
    {beat>=2&&<><Ray a={[POLE,AXIS]} b={[POLE,42]} tone="out" p={beat===2?p*2:1}/><T x={POLE-10} y={52} at="end" c="sx-green">+ height</T>
      <Ray a={[POLE,AXIS]} b={[POLE,206]} tone="in" p={beat===2?p*2-1:1}/><T x={POLE-10} y={200} at="end" c="sx-red">− height</T></>}
    <T x={16} y={24} at="start" c="sx-small">light comes from the left →</T>
  </>
}

function scene({id,beat,p,values,solved}:Frame){
  const diagram=(distance:number,kind:Kind,show=3)=><RayDiagram distance={distance} kind={kind} show={show}/>
  switch(id){
    case 'why':return beat===0?<>
        <RayDiagram distance={45} kind="concave" show={during(p,0,.7)*3}/>
        <Show p={during(p,.75,1)}><Reach to={X(-22.5)} y={208} label="how many cm?" tone="violet"/></Show></>:
      <><Distances p={beat===1?p:1}/>{beat===2&&<Show p={p*2}><T x={110} y={36} c="sx-mid sx-red">plus or minus?</T></Show>}</>
    case 'signs':return <Signs beat={beat} p={p}/>
    case 'f-concave':return <><Mirror kind="concave"/><Axis kind="concave" marks="PF"/><Reach to={X(-15)} y={222} label={solved?'f is negative':'f: + or − ?'} tone={solved?'red':'gold'} p={solved?p*2:1}/></>
    case 'f-convex':return <><Mirror kind="convex"/><Axis kind="convex" marks="PF"/><Reach to={X(15)} y={222} label={solved?'f is positive':'f: + or − ?'} tone={solved?'green':'gold'} p={solved?p*2:1}/></>
    case 'formula':return beat===0?<><Distances p={during(p,.4,1)}/><Formula x={118} y={40}/></>:beat===1?<FourSteps p={p}/>:<ReadSign p={p}/>
    case 'example':return beat===0?<Given kind="concave" distance={22.5} u="−30 cm" f="−20 cm" p={p}/>:
      beat===1?<Rearrange p={p} f="−1/20" u="+ 1/30"/>:
      beat===2?<Blocks unit="1/60" p={p} rows={[{label:'−1/20',n:-3},{label:'+1/30',n:2}]} result="1/v = −1/60, so v = −60 cm"/>:
      <>{p>.75&&<g style={{opacity:during(p,.75,1)}}><rect x={X(-45)-9} y="62" width="7" height="150" rx="2" fill="#fff" stroke="#8b93a3" strokeWidth="1.8"/><T x={X(-45)-6} y={52} c="sx-small">screen</T>
          <Reach to={X(-45)} y={226} label="60 cm" tone="violet"/></g>}{diagram(22.5,'concave',p*4)}</>
    case 'magnification':return beat===2?<SignOfM p={p}/>:beat===3?<SizeOfM p={p}/>:<Magnify beat={beat} p={p}/>
    case 'explore':return diagram(values.distance,values.kind?'convex':'concave')
    case 'v1':return solved?diagram(22.5,'concave',p*3):<Given kind="concave" distance={22.5} u="−15 cm" f="−10 cm"/>
    case 'm1':return <>{diagram(22.5,'concave')}<Reach to={X(-22.5)} y={226} label="u = −15" tone="red"/><Reach from={X(-22.5)} to={X(-45)} y={226} label="" tone="violet"/>
      <T x={104} y={250} c="sx-violet">v = −30</T><Tile x={66} y={44} w={92} tone={solved?'green':'gold'}>{solved?'m = −2':'m = ?'}</Tile></>
    case 'read-m':return solved?diagram(22.5,'concave',p*3):<>
      <path className="sx-thin" d={`M60 ${AXIS}H340`}/><Upright x={130} height={44} kind="object" label="object"/>
      <rect x="226" y={AXIS-52} width="88" height="104" rx="10" className="sx-box" style={{strokeDasharray:'6 5'}}/><T x={270} y={AXIS+8} c="sx-big sx-violet">?</T><T x={270} y={AXIS+72} c="sx-small sx-violet">image</T>
      <T x={200} y={40} c="sx-big">m = −2</T></>
    case 'example-convex':return beat===0?<Given kind="convex" distance={30} u="−30 cm" f="+15 cm" p={p}/>:
      beat===1?<Blocks unit="1/30" p={p} rows={[{label:'1/15',n:2},{label:'+1/30',n:1}]} result="1/v = 3/30, so v = +10 cm"/>:
      <>{diagram(30,'convex',p*3)}<Show p={during(p,.8,1)}><T x={110} y={40} c="sx-big">m = +1/3</T></Show></>
    case 'v2':return solved?diagram(15,'convex',p*3):<Given kind="convex" distance={15} u="−20 cm" f="+20 cm"/>
    case 'v3':return solved?diagram(10,'concave',p*3):<Given kind="concave" distance={10} u="−10 cm" f="−15 cm"/>
    case 'h':return <>
      <path className="sx-thin" d="M60 218H340"/>
      <g transform="translate(0 86)"><Upright x={140} height={52} kind="object"/></g><T x={126} y={196} at="end">2 cm</T>
      {solved?<><g transform="translate(0 86)"><Upright x={250} height={156} kind="image" virtual/></g>
        {[0,1,2].map(k=><Show key={k} p={during(p,k*.25,k*.25+.25)}><rect x="268" y={218-(k+1)*52+2} width="56" height="48" rx="4" style={{...TINT.violet,strokeWidth:1.6}}/><T x={296} y={218-k*52-21} c="sx-flat">2 cm</T></Show>)}</>:
        <><rect x="218" y="92" width="80" height="126" rx="10" className="sx-box" style={{strokeDasharray:'6 5'}}/><T x={258} y={164} c="sx-big sx-violet">?</T></>}
      <T x={140} y={240} c="sx-small">object</T><T x={258} y={240} c="sx-small sx-violet">image</T><T x={130} y={52} c="sx-big">{solved?'3 × 2 = 6 cm':'m = +3'}</T></>
    case 'which':return solved?diagram(15,'convex',p*3):<><g transform="translate(-54 14)"><Beside x={200} m={.5} virtual/></g>
      <T x={124} y={168} c="sx-small">object</T><T x={170} y={168} c="sx-small sx-violet">image</T>
      <T x={270} y={134} c="sx-big">m = +0.5</T><T x={200} y={222} c="sx-mid sx-red">made by which mirror?</T></>
    case 'recap':return beat===0?<Signs beat={2} p={1}/>:beat===1?<><Distances p={1}/><Formula x={118} y={30} p={p*2}/><Show p={during(p,.5,1)}><T x={118} y={56} c="sx-mid">m = −v / u</T></Show></>:
      <PairMirrors p={p*1.3} focal={['f < 0','f > 0']}/>
  }
}

const LESSON:Lesson={
  id:'mirror-formula',eyebrow:'Class 10 Science · Light',title:'Mirror formula and magnification',heading:'Find the image with numbers',
  intro:'Learn the sign convention from zero, then use one formula to say where the image is and how big it is.',
  outline:['Three distances','Sign convention','Mirror formula','Magnification','Worked examples','Your turn'],
  done:'You can solve a mirror problem',steps:STEPS,scene
}

export default function MirrorFormula({onBack}:{onBack:()=>void}){
  return <LessonPlayer lesson={LESSON} onBack={onBack}/>
}
