import type {BoardCue} from './types'

export const FLOW_2_NODES: BoardCue = {
  kind: 'flow',
  labels: ['Sunlight hits leaf', 'Chlorophyll absorbs energy'],
  ids: ['1:0:0', '1:0:1'],
  offset: 0,
  index: 0,
}

export const FLOW_3_NODES: BoardCue = {
  kind: 'flow',
  labels: ['Moist air rises', 'Air cools', 'Water vapour condenses'],
  ids: ['1:1:0', '1:1:1', '1:1:2'],
  offset: 2,
  index: 1,
}

export const FLOW_4_NODES: BoardCue = {
  kind: 'flow',
  labels: ['Evaporation', 'Condensation', 'Precipitation', 'Collection'],
  ids: ['1:2:0', '1:2:1', '1:2:2', '1:2:3'],
  offset: 5,
  index: 2,
}

export const FLOW_5_NODES: BoardCue = {
  kind: 'flow',
  labels: ['Receptor', 'Sensory neuron', 'Spinal cord', 'Motor neuron', 'Effector muscle'],
  ids: ['1:3:0', '1:3:1', '1:3:2', '1:3:3', '1:3:4'],
  offset: 8,
  index: 3,
}

export const FLOW_LONG_HINDI: BoardCue = {
  kind: 'flow',
  labels: [
    'नमी वाली गर्म हवा तेजी से ऊपर उठती है',
    'ऊँचाई बढ़ने पर हवा का तापमान कम होता है',
    'जलवाष्प संघनित होकर बादल की बूँदें बनाती है',
  ],
  ids: ['2:0:0', '2:0:1', '2:0:2'],
  offset: 0,
  index: 0,
}

export const COMPARE_SPEED: BoardCue = {
  kind: 'compare',
  labels: ['Light ≈ 300,000 km/s', 'Sound in air ≈ 343 m/s'],
  ids: ['3:0:0', '3:0:1'],
  offset: 0,
  index: 0,
}

export const COMPARE_SIGNS_UNITS: BoardCue = {
  kind: 'compare',
  labels: ['Exothermic: ΔH = −890 kJ/mol', 'Endothermic: ΔH = +180 kJ/mol'],
  ids: ['3:1:0', '3:1:1'],
  offset: 2,
  index: 1,
}

export const COMPARE_LONG_HINDI: BoardCue = {
  kind: 'compare',
  labels: [
    'गर्म हवा (कम घनत्व, ऊपर उठती है — Low pressure zone at surface)',
    'ठंडी हवा (अधिक घनत्व, नीचे बैठती है — High pressure zone at surface)',
  ],
  ids: ['3:2:0', '3:2:1'],
  offset: 4,
  index: 2,
}

export const MATH_FRACTION: BoardCue = {
  kind: 'math',
  labels: ['θ ≈ diameter / distance'],
  ids: ['4:0:0'],
  offset: 0,
  index: 0,
}

export const MATH_STEPS: BoardCue = {
  kind: 'math',
  labels: ['3x = 20 − 5', '3x = 15', 'x = 5'],
  ids: ['4:1:0', '4:1:1', '4:1:2'],
  offset: 2,
  index: 1,
}

export const MATH_PHYSICS_CHEM: BoardCue = {
  kind: 'math',
  labels: [
    'F = G·m_1·m_2 / r^2',
    'v_f^2 − v_i^2 = 2a·Δx',
    'g = -9.8 m/s^2',
    'H_2O + CO_2 → H_2CO_3',
    'x = (−b ± √(b^2 − 4ac)) / (2a)',
  ],
  ids: ['4:2:0', '4:2:1', '4:2:2', '4:2:3', '4:2:4'],
  offset: 4,
  index: 2,
}

export const MATH_HINDI: BoardCue = {
  kind: 'math',
  labels: ['वेग (v) = दूरी / समय', 'चाल = 40 m / 20 s = 2 m/s'],
  ids: ['4:3:0', '4:3:1'],
  offset: 6,
  index: 3,
}

export const MATH_LITERAL_FALLBACKS: BoardCue = {
  kind: 'math',
  labels: [
    '\\int_0^1 x^2 \\, dx = \\frac{1}{3}',
    'a / b / c = (x + 1',
    '<img src=x onerror=alert(1)> <svg><script>alert(1)</script></svg>',
  ],
  ids: ['4:4:0', '4:4:1', '4:4:2'],
  offset: 8,
  index: 4,
}

export const EMPTY_BLOCK: BoardCue = {
  kind: 'flow',
  labels: [],
  ids: [],
  offset: 0,
  index: 90,
}

export const WHITESPACE_BLOCK: BoardCue = {
  kind: 'math',
  labels: ['   ', ''],
  ids: ['9:0:0', '9:0:1'],
  offset: 0,
  index: 91,
}

export const MISSING_ID_BLOCK: BoardCue = {
  kind: 'compare',
  labels: ['Known ID side', 'Missing ID side'],
  ids: ['9:2:0'],
  offset: 0,
  index: 92,
}

// Staged timeline cues for pause / resume / interrupt / redraw simulation.
export const TURN_ONE_CUES: BoardCue[] = [
  {kind: 'title', labels: ['Cloud formation · बादल कैसे बनते हैं'], ids: ['10:0:0'], offset: 0, index: 0},
  {kind: 'flow', labels: ['Moist air rises', 'Air cools', 'Water vapour condenses'], ids: ['10:1:0', '10:1:1', '10:1:2'], offset: 1, index: 1},
  {kind: 'math', labels: ['RH = (e / e_s) × 100%'], ids: ['10:2:0'], offset: 2, index: 2},
  {kind: 'note', labels: ['Late cue that must drop on interrupt or redraw'], ids: ['10:3:0'], offset: 3, index: 3},
]

export const TURN_TWO_CUES: BoardCue[] = [
  {kind: 'title', labels: ['Lightning vs Thunder'], ids: ['11:0:0'], offset: 0, index: 0},
  {kind: 'compare', labels: ['Light ≈ 300,000 km/s', 'Sound in air ≈ 343 m/s'], ids: ['11:1:0', '11:1:1'], offset: 1, index: 1},
  {kind: 'math', labels: ['t = d / v = 1000 m / 343 m/s ≈ 2.9 s'], ids: ['11:2:0'], offset: 2, index: 2},
  {kind: 'step', labels: ['Count seconds between flash and thunder, then divide by 3'], ids: ['11:3:0'], offset: 3, index: 3},
]
