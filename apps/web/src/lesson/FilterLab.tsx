import {useState} from 'react'
import './filterLab.css'

const options = {sand:'Sand only', salt:'Salt only', both:'Both', neither:'Neither'}
export type Guess = keyof typeof options

function Grains({x,y}:{x:number,y:number}){
  return <g transform={`translate(${x} ${y})`} fill="#ba7522">
    {Array.from({length:28},(_,i)=><circle key={i} cx={(i%10-4.5)*5+(i%3)} cy={-Math.floor(i/10)*4} r={1.7+(i%3)*.32}/>)}
  </g>
}

function Experiment(){
  return <svg className="filter-art" viewBox="0 0 420 162" role="img" aria-label="A beaker of sand and salt water is poured through filter paper into a second beaker.">
    <path d="M26 91 Q60 84 94 91 V135 Q94 141 88 141 H32 Q26 141 26 135Z" fill="#95d6e2"/>
    <Grains x={60} y={137}/>
    <g fill="none" stroke="#1a494c" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 53 L26 61 V135 Q26 141 32 141 H88 Q94 141 94 135 V53 M18 53 H94 M27 69 h10 M27 80 h7 M27 91 h10"/>
      <path d="M114 91 h33 m-8 -7 8 7 -8 7 M267 91 h33 m-8 -7 8 7 -8 7"/>
      <path d="M158 39 H262 L216 94 V116 H204 V94Z" fill="#fff"/>
      <path d="M169 44 H251 L210 89Z" fill="#f5e6c2" stroke="#ac823f" strokeWidth="1.6"/>
      <path d="M318 53 L326 61 V135 Q326 141 332 141 H388 Q394 141 394 135 V53 M318 53 H394"/>
    </g>
    <text x="360" y="114" fill="#1a494c" fontSize="34" textAnchor="middle">?</text>
    <g fontSize="14" fontWeight="600" fill="#1a494c" textAnchor="middle">
      <text x="60" y="27">Mixture</text><text x="210" y="27">Filter paper</text>
      <text x="360" y="27">Filtrate</text>
    </g>
  </svg>
}

const targets = {sand:'Follow sand',salt:'Follow salt',paper:'Paper fibres'}
export type Focus = keyof typeof targets
export function CloseUp({focus,point}:{focus?:Focus,point?:(id:Focus)=>void}){
  return <svg className="filter-art" viewBox="0 0 420 176" role="img" aria-label="Enlarged model. A sand grain stops above a gap in the paper. Dissolved salt particles pass through with water.">
    <defs>
      <linearGradient id="water" x2="0" y2="1">
        <stop stopColor="#eaf9fa"/><stop offset="1" stopColor="#b7e6ed"/>
      </linearGradient>
    </defs>
    <rect width="420" height="176" fill="url(#water)"/>
    <g onClick={()=>point?.('paper')} fill={focus==='paper'?'#ffda87':'#fff8e5'} stroke="#98703c" strokeWidth="1.6">
      {[0,82,164,246,328,410].map(x=><g key={x} transform={'translate('+x+' 0)'}>
        <rect y="83" width="62" height="20" rx="10"/>
        <path d="M10 90q11 6 23 0t19 1M15 97h28" stroke="#dfc690" fill="none"/>
      </g>)}
    </g>
    <g opacity={focus&&focus!=='sand'?.35:1} onClick={()=>point?.('sand')}>
      <g className="sand-grain">
        <path d="M133 60l14-13 19 3 10 16-8 17h-26l-11-11Z" fill="#dfa149" stroke="#915015" strokeWidth="2"/>
        <path d="M139 64l11-10 11 2-14 8Z" fill="#ffdc93"/>
      </g>
    </g>
    <g className="filter-ions" opacity={focus&&focus!=='salt'?.35:1} onClick={()=>point?.('salt')}>
      {[236,318,236,318].map((x,i)=><circle className="salt-ion" key={i} cx={x} cy={i<2?144:119} r="5" fill="#166292" stroke="white" strokeWidth="1.5" style={{animationDelay:i*0.19+'s'}}/>)}
    </g>
    <g fill="#163f47" fontSize="15" fontWeight="600">
      <text x="16" y="26">Sand grain</text><text x="223" y="22">Dissolved salt</text>
      <text x="16" y="126">Paper fibres</text>
      <text x="16" y="161" fontSize="12" fontWeight="400">Enlarged model · not to scale</text>
    </g>
    {point&&<g className="filter-targets" fill="transparent" aria-hidden="true">
      <rect data-target="sand" width="198" height="83" onClick={()=>point('sand')}/>
      <rect data-target="paper" y="83" width="216" height="20" onClick={()=>point('paper')}/>
      <rect data-target="fibres" y="103" width="165" height="38" onClick={()=>point('paper')}/>
      <rect data-target="salt" x="204" width="174" height="83" onClick={()=>point('salt')}/>
      <rect data-target="dots" x="204" y="103" width="150" height="65" onClick={()=>point('salt')}/>
    </g>}
  </svg>
}

export function FilterLab({guess,choose,active,focus,inspect,connecting}:{connecting:boolean,focus?:Focus,inspect:(value:Focus)=>void,guess:Guess|null,choose:(answer:Guess|null)=>void,active:boolean}){
  const [play,replay]=useState(0)
  function point(id:Focus){
    if(connecting) return
    inspect(id)
    replay(n=>n+1)
  }
  return <div className="filter-lab">
    {!active&&<div className="filter-chapter">Class 9 · Chemistry</div>}
    <h1>What stays on the filter paper?</h1>
    {guess===null?<><p>Stir salt into water until it dissolves. Add sand, then pour the mixture through paper.</p>
    <Experiment/></>:<>
      <p className="point-help">{active?'Tap an object to interrupt and ask about it.':'Tap the diagram or choose an object to explore.'}</p>
      <CloseUp key={play} focus={focus} point={connecting?undefined:point}/>
      <div role="group" aria-label="Explore the filter" className="filter-choices paths">
        {(Object.keys(targets) as Focus[]).map(k=><button key={k} disabled={connecting} aria-pressed={focus===k} onClick={()=>point(k)}>
          {targets[k]}
        </button>)}
      </div>
    </>}
    {guess===null?<div role="group" aria-label="Predict what stays on the paper" className="filter-choices">
      {(Object.keys(options) as Guess[]).map(k=><button key={k} onClick={()=>choose(k)}>{options[k]}</button>)}
    </div>:<div className="filter-result" role="status" tabIndex={-1} ref={node=>{if(node && document.activeElement===document.body) node.focus({preventScroll:true})}}>
      <b>{guess==='sand'?'You got it.':'You chose “'+options[guess]+'”.'} Only the sand stays on the paper.</b>
      <p>{focus==='paper'?'Tiny spaces between the paper fibres let water and dissolved salt through. The sand grains are too wide.':
        focus==='sand'?'The grain is wider than the gaps between the paper fibres. It gets trapped.':
        focus==='salt'?'The blue dots represent dissolved salt. They fit through the gaps with the water, so clear water can still contain salt.':
        'Follow a particle to see why the sand stays behind while dissolved salt passes through with the water.'}</p>
      {!active&&<button onClick={()=>choose(null)}>Try again</button>}
    </div>}
  </div>
}
