import {LessonPlayer,teach,choice,number,play,type Frame,type Lesson} from './LessonPlayer'
import {AXIS,POLE,SCALE,F,H,Mirror,Axis,Upright,RayDiagram,PairMirrors,onMirror,describe,Ray,T,Span,clamp} from './mirrorScenes'
import {Show,during,type Point} from './draw'
import {Spoon,Sun,Tooth,RearMirror,CarTop} from './pictures'

const FX=POLE-F*SCALE,CX=POLE-2*F*SCALE

const STEPS=[
  teach('spoon','Start here','A spoon that flips your face',
    'किसी चमकदार steel के चम्मच में अपना चेहरा देखो। अंदर वाली तरफ़ चेहरा अक्सर उल्टा दिखता है।',
    'चम्मच पलटो। बाहर वाली उभरी तरफ़ चेहरा सीधा दिखता है, पर छोटा। Flat mirror ऐसा कभी नहीं करता।',
    'ऐसा क्यों? आज curved mirrors को शुरू से समझेंगे: उनके हिस्से, उनकी rays और उनकी images।'),
  teach('sphere','Meet the mirrors','A piece of a sphere',
    'एक खोखली काँच की गेंद सोचो। उसका एक छोटा टुकड़ा काट लो, और एक तरफ़ चाँदी जैसी परत चढ़ा दो। यह spherical mirror है।',
    'अगर चमकने वाली सतह अंदर की ओर धँसी है, गेंद के centre की तरफ़, तो यह concave mirror है।',
    'अगर चमकने वाली सतह बाहर की ओर उभरी है, तो यह convex mirror है। Diagram में लकीरें पीछे वाली, न चमकने वाली तरफ़ बनाते हैं।'),
  teach('words','Meet the mirrors','Five names to know',
    'Mirror की सतह का बीच वाला point pole है, उसे P कहते हैं।',
    'जिस गेंद का यह टुकड़ा है, उसका centre है centre of curvature, C। Concave mirror में C सामने होता है।',
    'P और C से गुज़रती सीधी line principal axis है। P से C तक की दूरी radius of curvature, R, है।',
    'Mirror के एक किनारे से दूसरे किनारे तक की चौड़ाई aperture है। इस chapter में aperture, R के मुकाबले छोटा रहता है।'),
  choice('where-c','Check','Where is the centre?','अब convex mirror सोचो। उसकी गेंद किस तरफ़ है, यह याद करो।',
    'Where is the centre of curvature of a convex mirror?',['In front of it','Behind it','On its surface'],1,
    {0:'सामने C concave mirror का होता है। Convex उल्टी तरफ़ मुड़ा है।',2:'Surface पर P होता है, C नहीं।'},
    ['Convex की सतह बाहर उभरी है। गेंद का बाकी हिस्सा कहाँ होगा?'],'Convex mirror की गेंद mirror के पीछे है, इसलिए C भी पीछे है।'),
  teach('focus','Focus','Where parallel rays go',
    'बहुत दूर की चीज़, जैसे सूरज, से आती rays लगभग parallel होती हैं। उन्हें principal axis के parallel एक concave mirror पर डालो।',
    'Reflect होकर वे axis के एक point पर मिलती हैं। इसे principal focus, F, कहते हैं। P से F की दूरी focal length, f, है।',
    'इसीलिए concave mirror धूप को एक तेज़ spot पर जमा करके कागज़ जला सकता है। सूरज को कभी सीधे या mirror में मत देखना।',
    'Convex mirror पर parallel rays फैलती हैं। पीछे बढ़ाने पर वे mirror के पीछे वाले F से आती लगती हैं।',
    'छोटे aperture वाले mirror में F, P और C के ठीक बीच होता है। यानी R = 2f।'),
  number('rf','Check','Radius and focal length','एक quick number। R और f का रिश्ता अभी देखा।',
    'A spherical mirror has radius of curvature 20 cm. What is its focal length?',10,'cm',
    {40:'आपने 2 से गुणा किया। F, P और C के बीच में है, इसलिए f छोटा होता है।',20:'20 cm तो R है। F आधे रास्ते पर है।'},
    ['R = 2f है। f के लिए R को किससे बाँटोगे?'],'f = R/2 = 20/2 = 10 cm।'),
  play('tiny','Why it works','Every point is a tiny flat mirror',
    'Curved mirror के हर point पर वही law चलता है: i = r। वहाँ normal, C से उस point तक की line है। Ray की ऊँचाई बदलकर देखो।',
    [{key:'height',label:'Ray height',min:8,max:74}],{height:30},
    v=>v.height<=36?'Near the axis, the reflected ray passes through F.':'Far from the axis, it misses F a little. So we keep the aperture small.'),
  teach('rules','Ray rules','Four rays that are easy to draw',
    'Image ढूँढने के लिए हज़ारों rays नहीं चाहिए। कुछ rays का रास्ता पहले से पता है। पहली: axis के parallel आने वाली ray, F से होकर लौटती है।',
    'दूसरी: F से होकर आने वाली ray, axis के parallel लौटती है। पहली rule का उल्टा रास्ता।',
    'तीसरी: C से होकर आने वाली ray mirror पर सीधी पड़ती है, normal के साथ। इसलिए उसी रास्ते वापस लौटती है।',
    'चौथी: pole P पर पड़ने वाली ray, axis से जितने angle पर आती है, उतने ही angle पर दूसरी तरफ़ लौटती है।',
    'Image का एक point वहाँ बनता है जहाँ कोई भी दो reflected rays मिलती हैं।'),
  choice('through-c','Check','A ray through C','एक ray सीधे centre of curvature से होकर mirror पर पड़ती है।',
    'What does this ray do after reflecting?',['Goes back along the same path','Passes through F','Leaves parallel to the axis'],0,
    {1:'F से वो ray लौटती है जो parallel आई हो।',2:'Parallel वो ray लौटती है जो F से होकर आई हो।'},
    ['C से आती line mirror पर किस angle से पड़ती है?'],'वो normal के साथ आती है, i = 0°, इसलिए उसी रास्ते लौटती है।'),
  teach('build','Images','Build one image, step by step',
    'Object को एक तीर मानो, जो axis पर खड़ा है। अभी वो C से भी दूर है। हमें उसकी नोक की image ढूँढनी है।',
    'नोक से दो rays भेजो: एक axis के parallel, और एक सीधे pole P पर।',
    'Parallel ray F से होकर लौटती है। Pole वाली ray उतने ही angle से नीचे लौटती है।',
    'जहाँ दोनों मिलती हैं, वहीं नोक की image है। यह उल्टी और छोटी है, और rays सचमुच वहाँ मिलती हैं, इसलिए real है।'),
  play('explore','Images','Move the object yourself',
    'अब object को खुद खिसकाओ। देखो image कहाँ जाती है, कब उल्टी होती है, कब बड़ी। f यहाँ 15 cm है।',
    [{key:'distance',label:'Object distance',min:6,max:64,unit:'cm'}],{distance:45},v=>describe(v.distance,'concave')),
  teach('cases','Six positions','The whole table, one picture at a time',
    'Object बहुत दूर, infinity पर: image F पर बनती है। बहुत छोटी, point जैसी, real और inverted।',
    'Object C से दूर: image F और C के बीच। छोटी, real और inverted।',
    'Object ठीक C पर: image भी C पर। उतनी ही बड़ी, real और inverted।',
    'Object C और F के बीच: image C से दूर। बड़ी, real और inverted।',
    'Object ठीक F पर: reflected rays parallel हो जाती हैं। Image infinity पर, बहुत बड़ी।',
    'Object F और P के बीच: rays सामने नहीं मिलतीं। पीछे बढ़ाओ तो mirror के पीछे image: बड़ी, virtual और erect।'),
  choice('dentist','Check','The dentist’s mirror','Dentist को दाँत सीधा और बड़ा दिखना चाहिए।',
    'Where must the tooth be, in front of a concave mirror?',['Beyond C','Between F and C','Between P and F'],2,
    {0:'वहाँ image छोटी और उल्टी होती है।',1:'वहाँ image बड़ी तो है, पर उल्टी।'},
    ['सीधी image कौन-से case में मिली थी?'],'सिर्फ़ P और F के बीच image erect और enlarged होती है।'),
  choice('at-c','Check','Object at C','Object ठीक centre of curvature पर रखा है।',
    'What is the image like?',['Same size, inverted, at C','Enlarged, erect, behind','Point-sized, at F'],0,
    {1:'वो तब होता है जब object P और F के बीच हो।',2:'Point जैसी image बहुत दूर के object की होती है।'},
    ['C पर object और image एक ही जगह बनते हैं।'],'C पर image भी C पर, उतनी ही बड़ी और उल्टी।'),
  teach('convex','Convex mirror','Rays that only seem to meet',
    'अब convex mirror। Object से वही दो rays भेजो: एक axis के parallel, एक pole पर।',
    'Parallel ray ऐसे लौटती है मानो पीछे वाले F से आ रही हो। दोनों reflected rays सामने कभी नहीं मिलतीं।',
    'उन्हें पीछे बढ़ाओ: mirror के पीछे, P और F के बीच मिलती हैं। Image हमेशा virtual, erect और छोटी।'),
  play('convex-explore','Convex mirror','Move it away',
    'Object को दूर ले जाओ। Image छोटी होती जाती है और F की तरफ़ खिसकती है, पर F को पार नहीं करती।',
    [{key:'distance',label:'Object distance',min:8,max:64,unit:'cm'}],{distance:20},v=>describe(v.distance,'convex')),
  choice('rearview','Check','Why on a scooter?','Scooter और car के side mirrors convex होते हैं।',
    'Why is a convex mirror used to see the traffic behind?',['It makes vehicles look bigger','Erect image and a wider view','It forms a real image'],1,
    {0:'Convex image हमेशा छोटी होती है।',2:'Convex mirror की image virtual होती है।'},
    ['Image की दो बातें याद करो, और mirror के बाहर उभरे होने का असर।'],'Image हमेशा सीधी रहती है, और बाहर मुड़ा mirror ज़्यादा area दिखाता है।'),
  teach('uses','In real life','Where we use them',
    'Torch और headlight में bulb, concave mirror के F पर रखते हैं। F से निकली rays लौटकर parallel beam बन जाती हैं।',
    'Solar furnace में बड़ा concave mirror धूप को F पर जमा करके बहुत गर्मी बनाता है।',
    'Shaving और dentist के mirror में concave mirror, पास रखी चीज़ को बड़ा और सीधा दिखाता है।'),
  choice('headlight','Check','Design a headlight','Headlight को दूर तक सीधी, parallel beam फेंकनी है।',
    'Where should the bulb be placed?',['At the pole P','At the focus F','At the centre C'],1,
    {0:'P पर रखी चीज़ की rays parallel नहीं लौटतीं।',2:'C से निकली ray वापस C पर ही लौटती है।'},
    ['दूसरी ray rule याद करो।'],'F से होकर जाने वाली ray axis के parallel लौटती है।'),
  teach('recap','Recap','What to carry with you',
    'Concave mirror अंदर धँसा, convex बाहर उभरा। P, C, F, और R = 2f।',
    'Concave mirror की image object की जगह पर निर्भर है: F से दूर हो तो real और inverted, F के अंदर हो तो virtual और erect।',
    'Convex mirror की image हमेशा virtual, erect और छोटी। अगले lesson में इन्हीं को numbers से निकालेंगे।')
]

/* ---------- Drawings ---------- */
const CENTRE:Point=[CX,AXIS]

/** A hollow glass ball. One piece is cut out, slides away and is silvered. */
function CutSphere({p}:{p:number}){
  const slide=64*during(p,.35,.7),silver=during(p,.72,1),cut=during(p,.05,.35)
  const arc='M208 60A96 96 0 0 1 208 196'
  return <>
    <defs><radialGradient id="sx-ball" cx=".35" cy=".3" r=".8"><stop offset="0" stopColor="#ffffff"/><stop offset="1" stopColor="#cfdcec"/></radialGradient></defs>
    <path d="M208 60A96 96 0 1 0 208 196" fill="url(#sx-ball)" stroke="#8ea3c0" strokeWidth="2"/>
    <path d="M76 84Q92 58 122 50" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round"/>
    <circle cx="140" cy="128" r="4" className="sx-dot"/><T x={140} y={150}>centre</T>
    {cut>0&&<path className="sx-line" style={{stroke:'#a5351c',strokeDasharray:'6 5'}} d={`M208 46V${46+164*cut}`}/>}
    <g transform={`translate(${slide} 0)`}>
      <path d={arc} fill="none" stroke="#8ea3c0" strokeWidth="5" strokeLinecap="round"/>
      <path className="sx-mirror" d={arc} pathLength={1} style={{strokeDasharray:'1 1',strokeDashoffset:1-silver}} visibility={silver>0?undefined:'hidden'}/>
    </g>
    {silver>0&&<g style={{opacity:silver}}><T x={300} y={36} c="sx-mid">spherical mirror</T></g>}
    {silver<=0&&<T x={322} y={36}>{cut<1?'cut a small piece':'take it out'}</T>}
  </>
}

/** What a driver sees behind: the same eye and the same size of mirror, flat and then convex. */
function WideView({p}:{p:number}){
  const eye:Point=[190,AXIS],half=20,X=POLE,R=160
  // Reflect the line from the eye to the mirror's edge, then see where it leaves the board.
  const edge=(convex:boolean):Point=>{
    const turn=convex?Math.asin(half/R)*2:0,angle=Math.atan2(half,X-eye[0])+turn
    const reach=Math.min((X-8)/Math.cos(angle),(AXIS-6-half)/Math.sin(angle))
    return [X-reach*Math.cos(angle),half+reach*Math.sin(angle)]
  }
  const wedge=(convex:boolean)=>{const [x,d]=edge(convex),corner=x>8?`L8 ${AXIS-d}L8 ${AXIS+d}`:''
    return `M${X} ${AXIS-half}L${x} ${AXIS-d}${corner}L${x} ${AXIS+d}L${X} ${AXIS+half}Z`}
  const grow=during(p,.35,.8)
  return <>
    <g style={{opacity:grow}}><path d={wedge(true)} fill="#d2e8e3" stroke="#146c61" strokeWidth="1.6"/></g>
    <path d={wedge(false)} fill={grow>.5?'none':'#e6e9ef'} stroke="#8b93a3" strokeWidth="1.6" strokeDasharray="5 5"/>
    <CarTop x={62} y={AXIS}/><CarTop x={58} y={30} tone="#d79e37"/><CarTop x={58} y={234} tone="#3f5f8a"/>
    <path className="sx-mirror" d={`M${X+1.5} ${AXIS-half}Q${X-1.5} ${AXIS} ${X+1.5} ${AXIS+half}`}/>
    <circle cx={eye[0]} cy={eye[1]} r="8" className="sx-part"/><circle cx={eye[0]+3} cy={eye[1]} r="3.5" className="sx-solid"/>
    <T x={eye[0]} y={eye[1]+24} c="sx-small">driver</T>
    <T x={X+12} y={AXIS-4} at="start">convex</T><T x={X+12} y={AXIS+13} at="start">mirror</T>
    <T x={392} y={36} at="end" c="sx-small">dashed: view in a flat mirror</T>
    <Show p={during(p,.7,1)}><T x={392} y={236} at="end" c="sx-green">wider view: all three seen</T></Show>
  </>
}

/** Rays between a lamp at F and the mirror, with the case of a torch around them. */
const TorchCase=({glow}:{glow:number})=><>
  <path d="M254 46H196V218H254" fill="none" stroke="#19283e" strokeWidth="3" strokeLinejoin="round"/>
  <path d="M256 46C284 50 292 92 304 104H388V160H304C292 172 284 214 256 218" fill="#26364f" stroke="#19283e" strokeWidth="2"/>
  <rect x="326" y="98" width="26" height="8" rx="3" fill="#d79e37"/>
  <path d="M196 50V214" stroke="#9eb3d1" strokeWidth="5"/>
  {glow>0&&<rect x="8" y="80" width="186" height="104" fill="#ffd45c" style={{opacity:.3*glow}}/>}
</>

function scene({id,beat,p,values,solved}:Frame){
  switch(id){
    case 'spoon':return <>
      <Spoon x={104}/><T x={104} y={26} c="sx-mid">inside: upside down</T>
      <Show p={beat?beat===1?p*2.5:1:0}><Spoon x={296} back/><T x={296} y={26} c="sx-mid">outside: small</T></Show>
      {beat===2&&<Show p={p*2}><T x={200} y={116} c="sx-big sx-red">Why?</T></Show>}
    </>
    case 'sphere':return beat===0?<CutSphere p={p}/>:<>
      <circle cx="140" cy="128" r="96" className="sx-dash"/>
      <path className="sx-mirror" d="M208 60A96 96 0 0 1 208 196"/>
      <circle cx="140" cy="128" r="4" className="sx-dot"/><T x={140} y={150}>centre</T>
      {beat===1&&<>{[80,104,128,152,176].map(y=>{const x=140+Math.sqrt(96**2-(y-128)**2);return <path key={y} className="sx-hatch" d={`M${x+4} ${y}l10-7`}/>})}
        <Ray a={[150,96]} b={[228,96]} p={p}/><Ray a={[228,96]} b={[154,158]} p={p*2-1} tone="out"/>
        <T x={318} y={120} c="sx-mid">concave</T><T x={318} y={140} c="sx-small">shiny side faces centre</T></>}
      {beat===2&&<>{[80,104,128,152,176].map(y=>{const x=140+Math.sqrt(96**2-(y-128)**2);return <path key={y} className="sx-hatch" d={`M${x-4} ${y}l-10 7`}/>})}
        <Ray a={[330,96]} b={[228,96]} p={p}/><Ray a={[228,96]} b={[308,29]} p={p*2-1} tone="out"/>
        <T x={318} y={150} c="sx-mid">convex</T><T x={318} y={170} c="sx-small">shiny side bulges out</T></>}
    </>
    case 'words':return <>
      <Mirror kind="concave"/>
      <Axis kind="concave" marks={beat===0?'P':'PC'} axisLabel={beat>=2}/>
      {beat===0&&<><circle cx={POLE} cy={AXIS} r={6+10*(1-p)} className="sx-gold"/><T x={POLE-12} y={AXIS-14} at="end">pole</T></>}
      {beat===1&&<><path className="sx-dash" d={`M${CX} ${AXIS}L${onMirror(62,'concave')[0]} 62M${CX} ${AXIS}L${onMirror(202,'concave')[0]} 202`}/>
        <T x={CX} y={AXIS-14}>centre of curvature</T></>}
      {beat===2&&<g style={{opacity:p}}><Span x1={CX} x2={POLE} y={210} label="R, radius of curvature"/></g>}
      {beat===3&&<g className="rx-measure" style={{opacity:p}}><path d="M300 52V212M294 52h12M294 212h12"/><T x={308} y={136} at="start">aperture</T></g>}
    </>
    case 'where-c':return <><Mirror kind="convex"/><Axis kind="convex" marks={solved?'PFC':'P'}/><T x={90} y={60}>object side (front)</T>{solved||[[POLE-80,AXIS-14],[POLE-14,AXIS-14],[POLE+80,AXIS-14]].map(([x,y])=><T key={x} x={x} y={y} c="sx-mid sx-red">?</T>)}</>
    case 'focus':{
      const convex=beat===3
      const kind=convex?'convex':'concave'
      const focus:Point=[convex?POLE+F*SCALE:FX,AXIS]
      return <>
        {beat===2&&<Sun x={6} y={AXIS} s={1.5}/>}
        <Mirror kind={kind}/>
        <Axis kind={kind} marks={beat===4?'PFC':beat===0?'P':'PF'}/>
        {[76,104,160,188].map(y=>{
          const hit=onMirror(y,kind)
          const out:Point=convex?[hit[0]-(focus[0]-hit[0])*2.2,hit[1]+(hit[1]-AXIS)*2.2]:[focus[0]-(hit[0]-focus[0])*1.1,AXIS-(hit[1]-AXIS)*1.1]
          return <g key={y}>
            <Ray a={[14,y]} b={hit} p={beat?1:p}/>
            <Ray a={hit} b={out} p={beat===0?0:beat===1||convex?p:1} tone="out"/>
            {convex&&<Ray a={hit} b={focus} p={p*2-1} tone="back" dashed arrow={false}/>}
          </g>
        })}
        {beat===2&&<g>
          {/* A sheet of paper held at F, scorching where the light gathers. */}
          <path d={`M${FX-13} ${AXIS+46}L${FX-5} ${AXIS-34}L${FX+9} ${AXIS-38}L${FX+1} ${AXIS+42}Z`} fill="#fff" stroke="#8b93a3" strokeWidth="1.6"/>
          <circle cx={FX} cy={AXIS} r={2+7*p} fill="#8c4a1c" style={{opacity:.3+.6*p}}/><circle cx={FX} cy={AXIS} r={3+3*p} fill="#ffb52e"/>
          {p>.5&&<path className="sx-thin" d={`M${FX} ${AXIS-14}q-7-10 0-20t0-20`} style={{opacity:during(p,.5,1)}}/>}
          <T x={FX} y={AXIS+66} c="sx-small">paper at F</T></g>}
        {beat===1&&<g style={{opacity:p}}><Span x1={FX} x2={POLE} y={224} label="f"/></g>}
        {beat===4&&<><Span x1={FX} x2={POLE} y={210} label="f"/><Span x1={CX} x2={POLE} y={236} label="R = 2f"/></>}
      </>
    }
    case 'rf':return <><Mirror kind="concave"/><Axis kind="concave"/><Span x1={CX} x2={POLE} y={242} label="R = 20 cm"/>
      <Span x1={FX} x2={POLE} y={218} label={solved?'f = 10 cm':'f = ?'}/></>
    case 'tiny':{
      // A true circle of radius 150 units, so the reflection is computed, not drawn by eye.
      const R=150,centre=POLE-R,h=values.height
      const angle=Math.asin(h/R),hit:Point=[centre+R*Math.cos(angle),AXIS-h]
      const cross=centre+R/(2*Math.cos(angle))
      const out:Point=[hit[0]-(hit[0]-cross)*1.7,hit[1]+h*1.7]
      const arc=Array.from({length:61},(_,i)=>{const a=(i-30)/30*.55;return (centre+R*Math.cos(a)).toFixed(1)+' '+(AXIS+R*Math.sin(a)).toFixed(1)}).join('L')
      return <>
        <path className="sx-mirror" d={'M'+arc}/>
        <path className="sx-thin" d={`M8 ${AXIS}H392`}/>
        <path className="sx-dash" d={`M${centre} ${AXIS}L${hit[0]} ${hit[1]}`}/>
        <Ray a={[14,hit[1]]} b={hit}/><Ray a={hit} b={out} tone="out"/>
        <circle cx={centre} cy={AXIS} r="4" className="sx-dot"/><T x={centre} y={AXIS+19}>C</T>
        <circle cx={POLE-R/2} cy={AXIS} r="4" className="sx-dot"/><T x={POLE-R/2+12} y={AXIS+19}>F</T>
        <T x={centre+52} y={AXIS-h*.5-10} c="sx-small">normal</T>
      </>
    }
    case 'rules':{
      if(beat===4)return <RayDiagram distance={45} kind="concave" show={p*3}/>
      const hit=(y:number)=>onMirror(y,'concave')
      // Each ray is [start, mirror point, end], aimed exactly through F or C where the rule says so.
      const rays:[Point,Point,Point][]=[
        [[14,86],hit(86),[hit(86)[0]+(FX-hit(86)[0])*2.4,86+(AXIS-86)*2.4]],
        [[FX+(FX-hit(162)[0])*1.5,AXIS-45],hit(162),[14,162]],
        [[CX-90,AXIS-45],hit(182),[CX-90,AXIS-45]],
        [[96,88],[POLE,AXIS],[96,176]]
      ]
      const [a,b,c]=rays[beat]
      return <>
        <Mirror kind="concave"/><Axis kind="concave"/>
        <g key={beat}>
          <Ray a={a} b={b} p={p*2}/>
          <g transform={beat===2?'translate(0 6)':undefined}><Ray a={b} b={c} p={p*2-1} tone="out"/></g>
        </g>
        <T x={14} y={28} at="start" c="sx-mid">Rule {beat+1}</T>
      </>
    }
    case 'through-c':return <><Mirror kind="concave"/><Axis kind="concave"/>
      <Ray a={[CX-90,AXIS-45]} b={onMirror(182,'concave')}/>
      {solved&&<g transform="translate(0 6)"><Ray a={onMirror(182,'concave')} b={[CX-90,AXIS-45]} p={p} tone="out"/></g>}
    </>
    case 'build':return <RayDiagram distance={45} kind="concave" show={[0,p,1+p,2+p][beat]}/>
    case 'explore':return <RayDiagram distance={values.distance} kind="concave"/>
    case 'cases':{
      if(beat===0)return <>
        <Mirror kind="concave"/><Axis kind="concave"/>
        {[0,1,2].map(i=>{const hit=onMirror(64+i*34,'concave'),focal:Point=[FX,AXIS+F*SCALE*.16]
          return <g key={i}><Ray a={[14,hit[1]-(hit[0]-14)*.16]} b={hit} p={p*2}/><Ray a={hit} b={focal} p={p*2-1} tone="out"/></g>})}
        {p>=1&&<><circle cx={FX} cy={AXIS+F*SCALE*.16} r="5" className="sx-image"/><T x={FX-12} y={AXIS+34} c="sx-violet">image at F</T></>}
        <T x={16} y={24} at="start">object very far away</T>
      </>
      const distance=[0,45,30,22,15,8][beat]
      return <><RayDiagram distance={distance} kind="concave" show={p*3}/>
        <T x={12} y={22} at="start" c="sx-mid">{['','beyond C','at C','between C and F','at F','between P and F'][beat]}</T></>
    }
    case 'dentist':return solved?<RayDiagram distance={8} kind="concave" show={p*3} tooth/>:<>
      <Mirror kind="concave"/><Axis kind="concave"/>
      {[45,22.5,8].map(d=><g key={d}><Tooth x={POLE-d*SCALE} base={AXIS} height={H} faint/><T x={POLE-d*SCALE} y={AXIS-H-10} c="sx-mid sx-red">?</T></g>)}
      <T x={16} y={28} at="start">wanted: upright and bigger</T>
    </>
    case 'at-c':return solved?<RayDiagram distance={30} kind="concave" show={p*3}/>:<><Mirror kind="concave"/><Axis kind="concave"/><Upright x={CX} height={H} kind="object" label="object"/></>
    case 'convex':return <RayDiagram distance={24} kind="convex" show={[p,1+p,2+p][beat]}/>
    case 'convex-explore':return <RayDiagram distance={values.distance} kind="convex"/>
    case 'rearview':return solved?<WideView p={p}/>:<RearMirror x={196} y={104}/>
    case 'uses':
      if(beat===2)return <RayDiagram distance={8} kind="concave" show={p*3} names={false} tooth/>
      return <>
        {beat===0?<TorchCase glow={during(p,.6,1)}/>:<Sun x={6} y={AXIS} s={1.5}/>}
        <Mirror kind="concave" label={false}/><Axis kind="concave" marks={beat===0?'F':'PFC'}/>
        {[84,108,156,180].map(y=>{const hit=onMirror(y,'concave'),lamp:Point=[FX,AXIS]
          return beat?<g key={y}><Ray a={[34,y]} b={hit} p={p*2}/><Ray a={hit} b={lamp} p={p*2-1} tone="out"/></g>:
            <g key={y}><Ray a={lamp} b={hit} p={p*2}/><Ray a={hit} b={[14,y]} p={p*2-1} tone="out"/></g>})}
        {beat?<g><circle cx={FX} cy={AXIS} r={6+13*during(p,.6,1)} className="sx-glow"/><path d={`M${FX-9} ${AXIS-7}h18l-3 15h-12Z`} fill="#b0702a" stroke="#19283e" strokeWidth="1.6"/></g>:
          <circle cx={FX} cy={AXIS} r="8" className="sx-gold"/>}
        <T x={112} y={34} c="sx-mid">{beat?'solar furnace':'bulb at F: parallel beam'}</T>
      </>
    case 'headlight':return <>
      <Mirror kind="concave" label={false}/><Axis kind="concave"/>
      {solved?<>{[84,108,156,180].map(y=>{const hit=onMirror(y,'concave')
        return <g key={y}><Ray a={[FX,AXIS]} b={hit} p={p*2}/><Ray a={hit} b={[14,y]} p={p*2-1} tone="out"/></g>})}<circle cx={FX} cy={AXIS} r="9" className="sx-gold"/></>:
        [CX,FX,POLE-9].map(x=><g key={x}><circle cx={x} cy={AXIS-22} r="9" className="sx-gold" style={{strokeDasharray:'4 3'}}/><T x={x} y={AXIS-38} c="sx-mid sx-red">?</T></g>)}
      <T x={130} y={34} c="sx-mid">{solved?'bulb at F':'where does the bulb go?'}</T>
    </>
    case 'recap':return beat===0?<><PairMirrors p={p*1.3}/><Show p={during(p,.75,1)}><Span x1={54} x2={150} y={214} label="R = 2f"/><Span x1={250} x2={346} y={214} label="R = 2f"/></Show></>:
      beat===1?<><RayDiagram distance={p<.5?45:8} kind="concave" show={p<.5?3:during(p,.5,1)*3}/><T x={14} y={26} at="start" c="sx-mid">{p<.5?'object outside F':'object inside F'}</T></>:
      <RayDiagram distance={24} kind="convex" show={p*3}/>
  }
}

const LESSON:Lesson={
  id:'mirrors',eyebrow:'Class 10 Science · Light',title:'Spherical mirrors',heading:'Why a spoon flips your face',
  intro:'Start from a spoon, meet concave and convex mirrors, and learn to draw where every image forms.',
  outline:['Concave and convex','P, C, F and f','Ray rules','Six image positions','Convex images','Real uses'],
  done:'You can find an image with two rays',steps:STEPS,scene
}

export default function Mirrors({onBack}:{onBack:()=>void}){
  return <LessonPlayer lesson={LESSON} onBack={onBack}/>
}
