const paths={
  arrow:'M4 12h16m-6-6 6 6-6 6',
  diagonal:'M5 19 19 5M7 5h12v12',
  down:'m6 9 6 6 6-6',
  wave:'M3 10v4m4.5-8v12M12 3v18m4.5-14v10M21 10v4',
  clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
  palette:'M12 3a9 9 0 0 0 0 18c4 0-1-6 4-6h1c7 0 4-12-5-12ZM7 13h.1M9 9h.1M13 7h.1M17 10h.1',
  check:'m5 12 5 5L20 6',
  mixtures:'M8 3h8m-6 0v6l-6 10q-1 2 2 2h12q3 0 2-2L14 9V3M7 14h10',
  eclipse:'M19 12a7 7 0 1 0-14 0 7 7 0 1 0 14 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.6 1.6m12.8 12.8L20 20M4 20l1.6-1.6M18.4 5.6 20 4',
  motion:'M3 3v18h18M6 16l6-7 3 3 6-8m-5 0h5v5',
  guided:'m8 5 12 7-12 7z',
  draw:'m4 16 12-12q1-1 2 0l2 2q1 1 0 2L8 20l-5 1zM14 6l4 4',
  electricity:'M14 2 4 14h7l-1 8 10-13h-7z',
  balancing:'M12 3v18m-6 0h12M3 7h18M6 7l-4 8h8L6 7zm12 0-4 8h8l-4-8z',
  story:'M2 5h20v14H2zM2 5l10 8L22 5',
  saved:'M6 21V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4z',
}
export function Icon({id,size=20}:{id:keyof typeof paths,size?:number}){
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={id==='wave'?2.6:1.8} strokeLinecap="round" strokeLinejoin="round" fill="none"><path d={paths[id]}/></svg>
}

export function Emblem(){
  return <svg viewBox="0 0 42 40" width="39" height="38" aria-hidden="true" fill="currentColor">
    <path d="M20 36C17 30 8 29 2 29V12c7 1 14 6 18 14zm2 0c3-6 12-7 18-7V12c-7 1-14 6-18 14z"/>
    <path d="M20 22Q16 15 9 12V6q9 4 11 16M22 22q4-7 11-10V6q-9 4-11 16"/>
    <path d="M21 0Q22 7 27 8Q22 9 21 15Q20 9 15 8Q20 7 21 0" fill="var(--spark)"/>
  </svg>
}

export function Spark(){
  return <svg viewBox="0 0 30 30" width="26" height="26" fill="currentColor" aria-hidden="true">
    {Array.from({length:12},(_,i)=><path key={i} transform={'rotate('+30*i+' 15 15)'} d="M14 11 15 0 16 11Z"/>)}
    <circle cx="15" cy="15" r="3.2"/>
  </svg>
}

function Face(){
  return <g stroke="#161420" strokeWidth="4" fill="white">
    {[-15,15].map(x=><g key={x}><ellipse cx={x} rx="16" ry="24"/><ellipse cx={x+5} cy="4" rx="7" ry="13" fill="#161420"/></g>)}
    <path d="M-18 36Q2 59 23 31M18 29l9 4" fill="none" strokeLinecap="round"/>
  </g>
}

export function Friends(){
  return <>
    <svg className="friend left" viewBox="0 0 300 340" aria-hidden="true">
      <g stroke="#161420" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" fill="none">
        <path d="M35 114q-28-16-15-33t14 7q-1 18 19 10M205 63l9-19 5 19 20 4-21 6-7 17-5-17-15-7z" fill="#ffdb44"/>
        <g transform="rotate(-13 146 170)">
          <path fill="#fff" d="M98 68h88v93l64 109q14 25-16 25H47q-27 0-14-25l65-109Z"/>
          <path fill="#70dbb0" d="M77 196q28 12 62-3 30-12 66 0l45 77q14 25-16 25H47q-27 0-14-25Z"/>
          <rect x="85" y="60" width="113" height="23" rx="11" fill="#fff"/>
          <path d="M98 106h23m-23 20h13m-13 20h23"/>
          <g transform="translate(148 198)"><Face/></g>
          <path d="M79 209Q36 207 19 161m187 41q38 10 55-35" strokeWidth="8"/>
          <path d="M26 169q19-18 6-26l-7 4q-6-28-14-14-19-1-9 21 4 11 24 15ZM252 169q-15-22-3-25l6 5q4-25 12-19 20-6 15 16-3 18-30 23Z" fill="#fff"/>
          <circle cx="125" cy="28" r="12" fill="#70dbb0"/><circle cx="166" cy="42" r="6" fill="#70dbb0"/>
        </g>
      </g>
    </svg>
    <svg className="friend right" viewBox="0 0 300 340" aria-hidden="true">
      <g stroke="#161420" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" fill="none">
        <path d="m54 63 21-34 18 5-15 15 16 5-40 36 13-25Z" fill="#ff7559"/>
        <path d="m221 83 15-26m-5 35 27-10M52 256q-26 10-21 33"/>
        <g transform="rotate(12 150 170)">
          <path d="M150 36 176 96 232 57 220 127 290 116 241 170 293 207 222 211 244 277 178 244 149 309 126 247 60 283 78 218 9 220 60 170 11 122 83 132 66 64 126 98Z" fill="#ffda39"/>
          <g transform="translate(142 156) scale(-1.18 1.18)"><Face/></g>
          <ellipse cx="152" cy="172" rx="143" ry="40" transform="rotate(-36 152 172)" strokeDasharray="355 350" strokeDashoffset="84"/>
          <circle cx="242" cy="102" r="14" fill="#ff91c5"/>
        </g>
      </g>
    </svg>
  </>
}
