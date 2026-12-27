import type {SourcePassage} from './SourceReferences'

// Local synthetic fixtures for the isolated component preview only.
// Original synthetic material — not NCERT or verified textbook text.
export const DEMO_WALK: SourcePassage = {
  sourceId: 'demo-walk-1',
  title: 'A walk to the gate',
  edition: 'Synthetic demo',
  level: '9',
  subject: 'Science',
  chapter: 'Motion',
  section: 'Waiting',
  pdfPage: 2,
  printedPage: '1',
  language: 'en',
  kind: 'explanation',
  text: 'A student walks 25 metres and waits at the gate for ten seconds. The clock advances during the wait. The total distance travelled remains 25 metres.',
  synthetic: true,
}

export const DEMO_MOTION_TABLE: SourcePassage = {
  sourceId: 'demo-motion-table-1',
  title: 'Bus stop readings',
  edition: 'Synthetic motion pack · 2026 draft',
  level: '9',
  subject: 'Science',
  chapter: 'Motion',
  section: 'Reading a pause table',
  pdfPage: 5,
  printedPage: '4',
  language: 'en',
  kind: 'example',
  text: [
    'Readings recorded for a short ride and stop:',
    'Time · Total distance',
    '0 s  · 0 m',
    '10 s · 20 m',
    '20 s · 40 m',
    '30 s · 40 m (waiting)',
    '40 s · 40 m (waiting)',
    'Speed from 20 s to 40 s = (40 − 40) m ÷ 20 s = 0 m/s.',
  ].join('\n'),
  synthetic: true,
}

export const DEMO_EXAMPLE: SourcePassage = {
  sourceId: 'demo-example-2',
  title: 'Reading a flat interval',
  edition: 'Synthetic demo',
  level: '9',
  subject: 'Science',
  chapter: 'Motion',
  section: 'Worked example',
  pdfPage: 4,
  printedPage: '3',
  language: 'en',
  kind: 'example',
  text: 'Between 20 s and 40 s the total distance stays at 60 m. Zero change in distance over 20 s gives an average speed of 0 m/s for that interval.',
  synthetic: true,
}

export const DEMO_SOLUTION: SourcePassage = {
  sourceId: 'demo-solution-hidden',
  title: 'Teacher answer key',
  edition: 'Synthetic demo',
  level: '9',
  subject: 'Science',
  chapter: 'Motion',
  section: 'Solutions',
  pdfPage: 9,
  printedPage: '8',
  language: 'en',
  kind: 'solution',
  text: 'Hidden solution text that must never be revealed by SourceReferences.',
  synthetic: true,
}

export const DEMO_UNKNOWN_PAGE: SourcePassage = {
  sourceId: 'demo-pdf-only',
  title: 'Speed and pauses on a straight road',
  edition: 'Synthetic draft',
  level: '9',
  subject: 'Science',
  chapter: 'Motion',
  section: null,
  pdfPage: 7,
  printedPage: null,
  language: 'en',
  kind: 'exercise',
  text: 'Compare two intervals where the clock ticks forward by 15 seconds: one where the line climbs steadily, and one where the line remains horizontal.',
  synthetic: true,
}

export const DEMO_LONG_HINDI: SourcePassage = {
  sourceId: 'demo-long-hi',
  title: 'दूरी–समय ग्राफ़ में रुकावट और कुल दूरी का अर्थ समझने के लिए एक विस्तृत उदाहरण',
  edition: 'Synthetic demo (Hindi)',
  level: '9',
  subject: 'Science',
  chapter: 'गति (Motion)',
  section: 'विराम अवस्था और क्षैतिज रेखा',
  pdfPage: 11,
  printedPage: '10',
  language: 'hi',
  kind: 'explanation',
  text: 'जब कोई विद्यार्थी सीधे रास्ते पर चलकर कुछ देर के लिए दरवाज़े पर रुक जाता है, तब समय लगातार आगे बढ़ता रहता है, लेकिन पहले से तय की गई कुल दूरी कम नहीं होती और न ही वापस शून्य होती है। दूरी–समय ग्राफ़ पर यह विराम अवस्था एक सीधी क्षैतिज रेखा द्वारा दिखाई देती है, जिसका ढलान शून्य होता है और यह बताता है कि उस अंतराल के दौरान औसत चाल शून्य है।',
  synthetic: true,
}

export const DEMO_LONG_ENGLISH: SourcePassage = {
  sourceId: 'demo-long-en',
  title: 'Understanding horizontal intervals, cumulative readings, and why distance never drops backward during a stop',
  edition: 'Synthetic demo (Long)',
  level: '9',
  subject: 'Science',
  chapter: 'Motion',
  section: 'Cumulative distance versus position',
  pdfPage: 12,
  printedPage: '11',
  language: 'en',
  kind: 'explanation',
  text: 'A cumulative distance–time graph records every metre travelled as the wheels turn forward. Even when a cyclist slows to a complete stop at a crossing or turns back toward the starting point, the odometer reading cannot decrease. During a stop the clock continues forward while the added distance is zero, producing a flat horizontal segment whose zero slope corresponds directly to zero speed for that exact time interval.',
  synthetic: true,
}

export const DEMO_LONG_TOKEN: SourcePassage = {
  sourceId: 'demo-long-token',
  title: 'Unbreakable token wrapping check',
  edition: 'Synthetic stress fixture',
  level: '9',
  subject: 'Science',
  chapter: 'Motion',
  section: 'Line wrap check',
  pdfPage: 14,
  printedPage: null,
  language: 'en',
  kind: 'explanation',
  text: 'Identifier: distance_time_interval_20s_to_40s_zero_speed_cumulative_odometer_reading_40_metres_unchanged.',
  synthetic: true,
}

export const DEMO_UNTRUSTED_TEXT: SourcePassage = {
  sourceId: 'demo-text-only',
  title: 'Plain text safety check <script>ignored</script>',
  edition: 'Synthetic demo',
  level: '9',
  subject: 'Science',
  chapter: 'Motion',
  section: '<b>Literal markup</b>',
  pdfPage: 13,
  printedPage: null,
  language: 'en',
  kind: 'explanation',
  text: 'All supplied strings such as <b>bold</b> and <img src=x onerror=alert(1)> must appear verbatim as harmless plain text.',
  synthetic: true,
}

export const DEMO_EMPTY_ENTRY: SourcePassage = {
  sourceId: 'demo-empty',
  title: 'Empty passage',
  edition: 'Synthetic demo',
  level: '9',
  subject: 'Science',
  chapter: 'Motion',
  section: null,
  pdfPage: 1,
  printedPage: null,
  language: 'en',
  kind: 'explanation',
  text: '   ',
  synthetic: true,
}

// Runtime validation stress fixture: only the final valid passage should pass.
export const DEMO_MALFORMED_MIX: unknown[] = [
  null,
  undefined,
  'not-an-object',
  42,
  {...DEMO_WALK, sourceId: 'bad-pdf-zero', pdfPage: 0},
  {...DEMO_WALK, sourceId: 'bad-pdf-neg', pdfPage: -2},
  {...DEMO_WALK, sourceId: 'bad-pdf-frac', pdfPage: 2.5},
  {...DEMO_WALK, sourceId: 'bad-lang', language: 'fr'},
  {...DEMO_WALK, sourceId: 'bad-kind', kind: 'summary'},
  {...DEMO_WALK, sourceId: 'bad-printed-type', printedPage: 12},
  {...DEMO_WALK, sourceId: 'bad-section-type', section: ['Waiting']},
  {...DEMO_WALK, sourceId: 'bad-missing-level', level: ''},
  DEMO_SOLUTION,
  DEMO_WALK,
]

// Alternate second-turn passage sharing the EXACT same sourceId as DEMO_WALK.
export const DEMO_WALK_TURN_B: SourcePassage = {
  ...DEMO_WALK,
  title: 'Second turn — same sourceId',
  section: 'Repeated reference check',
  text: 'Turn B reuses sourceId "demo-walk-1". Its disclosure must start collapsed even if Turn A was open.',
}
