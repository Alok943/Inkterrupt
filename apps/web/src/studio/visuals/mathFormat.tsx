import type {ReactNode} from 'react'

export type MathFormatResult = {
  mode: 'formatted' | 'literal'
  nodes: ReactNode
}

// Known unit patterns where `/` should remain inline rather than becoming a stacked algebraic fraction.
const UNIT_SLASH_RE = /^(?:[kMcmµμnpd]?m|km|cm|mm|nm|kg|mg|g|mol|kcal|cal|kJ|J|kW|W|kPa|Pa|MPa|N|V|A|Ω|Hz|kHz|MHz|L|mL|s|ms|min|hr|h|K|°C|C|rad|deg|rev|cycles?)\/(?:[kMcmµμnpd]?m|cm|mm|s|ms|min|hr|h|kg|g|mol|L|mL|K|°C|C|m\^?2|m²|m\^?3|m³|cm\^?2|cm²|cm\^?3|cm³|s\^?2|s²)(?:\^[+-]?\d+|[²³¹⁰⁴⁵⁶⁷⁸⁹⁻]+)?$/

// Constructs indicating unsupported notation (LaTeX commands, markup, URLs, control chars).
const UNSUPPORTED_RE = /\\[a-zA-Z]+|\\[{}\[\](),;:! ]|<\/?[a-zA-Z][^>]*>|https?:\/\/|\r|\n|\t|[\x00-\x1f]/

function hasBalancedDelimiters(text: string): boolean {
  const stack: string[] = []
  const pairs: Record<string, string> = {')': '(', '}': '{', ']': '['}
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (ch === '(' || ch === '{' || ch === '[') {
      stack.push(ch)
      if (stack.length > 3) return false
    } else if (ch === ')' || ch === '}' || ch === ']') {
      if (stack.pop() !== pairs[ch]) return false
    }
  }
  return stack.length === 0
}

function hasNestedBraces(text: string): boolean {
  let depth = 0
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '{') {
      depth++
      if (depth > 1) return true
    } else if (text[i] === '}') {
      depth--
    }
  }
  return false
}

function isSimpleInlineToken(ch: string): boolean {
  return /[\p{L}\p{N}\p{M}°Ωµμ]/u.test(ch)
}

type Segment = {kind: 'op'; text: string} | {kind: 'term'; text: string}

function splitTopLevelTerms(input: string): Segment[] {
  const segments: Segment[] = []
  let depth = 0
  let buf = ''

  const flush = () => {
    if (buf) {
      segments.push({kind: 'term', text: buf})
      buf = ''
    }
  }

  for (let i = 0; i < input.length; i++) {
    const ch = input[i]
    if (ch === '(' || ch === '{' || ch === '[') {
      depth++
      buf += ch
      continue
    }
    if (ch === ')' || ch === '}' || ch === ']') {
      depth--
      buf += ch
      continue
    }

    if (depth === 0) {
      const two = input.slice(i, i + 2)
      if (two === '<=' || two === '>=' || two === '!=' || two === '->' || two === '+-') {
        flush()
        segments.push({kind: 'op', text: two})
        i++
        continue
      }
      const prev = input.slice(0, i).trimEnd()
      const prevCh = prev.slice(-1)
      const isUnarySign = (ch === '-' || ch === '−' || ch === '+' || ch === '±')
        && (!prev || prevCh === '=' || prevCh === '≈' || prevCh === '≠' || prevCh === '<' || prevCh === '>'
          || prevCh === '≤' || prevCh === '≥' || prevCh === '(' || prevCh === ':' || prevCh === ','
          || prevCh === '^' || prevCh === '_' || prevCh === '→' || prevCh === '⇌' || prevCh === '/' || prevCh === '×' || prevCh === '·')

      if (!isUnarySign && (
        ch === '=' || ch === '≈' || ch === '≠' || ch === '≤' || ch === '≥'
        || ch === '<' || ch === '>' || ch === '∝' || ch === '→' || ch === '⇌'
        || ch === '±' || ch === ':' || ch === ','
        || ((ch === '+' || ch === '-' || ch === '−') && i > 0 && input[i - 1] === ' ' && input[i + 1] === ' ')
      )) {
        flush()
        segments.push({kind: 'op', text: ch})
        continue
      }
    }
    buf += ch
  }
  flush()
  return segments
}

function findTopLevelSlashes(term: string): number[] {
  const positions: number[] = []
  let depth = 0
  for (let i = 0; i < term.length; i++) {
    const ch = term[i]
    if (ch === '(' || ch === '{' || ch === '[') depth++
    else if (ch === ')' || ch === '}' || ch === ']') depth--
    else if (depth === 0 && ch === '/') positions.push(i)
  }
  return positions
}

function stripOuterParens(raw: string): string {
  const s = raw.trim()
  if (s.length < 2 || s[0] !== '(' || s[s.length - 1] !== ')') return s
  let depth = 0
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '(') depth++
    else if (s[i] === ')') {
      depth--
      if (depth === 0 && i < s.length - 1) return s
    }
  }
  return s.slice(1, -1).trim()
}

function isUnitSlash(term: string, slashIdx: number): boolean {
  if (slashIdx <= 0 || slashIdx >= term.length - 1) return false
  if (term[slashIdx - 1] === ' ' || term[slashIdx + 1] === ' ') return false

  let start = slashIdx - 1
  while (start > 0 && !/[\s()=+,:×·]/.test(term[start - 1])) start--
  let end = slashIdx + 1
  while (end < term.length && !/[\s()=+,:×·]/.test(term[end])) end++

  return UNIT_SLASH_RE.test(term.slice(start, end))
}

function readScriptArgument(text: string, start: number, isSuperscript: boolean): {value: string; next: number} | null {
  if (start >= text.length) return null
  if (text[start] === '{') {
    const close = text.indexOf('}', start + 1)
    if (close < 0 || close === start + 1) return null
    return {value: text.slice(start + 1, close), next: close + 1}
  }

  let idx = start
  let out = ''
  if (text[idx] === '-' || text[idx] === '−' || text[idx] === '+') {
    out += text[idx]
    idx++
  }
  if (idx >= text.length) return null

  if (/\d/.test(text[idx])) {
    while (idx < text.length && /\d/.test(text[idx])) {
      out += text[idx]
      idx++
    }
    if (isSuperscript && idx < text.length && (text[idx] === '+' || text[idx] === '-' || text[idx] === '−')) {
      const after = text[idx + 1]
      if (!after || /[\s,);]/.test(after)) {
        out += text[idx]
        idx++
      }
    }
    return {value: out, next: idx}
  }

  // Lowercase descriptive subscripts like `F_net`, `v_avg`, `v_max` (up to 7 letters) or single letter/Greek symbol.
  if (!isSuperscript && /[a-z]/.test(text[idx])) {
    let end = idx
    while (end < text.length && /[a-z]/.test(text[end]) && end - idx < 7) end++
    const nextCh = text[end]
    if (end - idx > 1 && (!nextCh || !/[a-zA-Z]/.test(nextCh))) {
      return {value: out + text.slice(idx, end), next: end}
    }
  }

  if (/\p{L}/u.test(text[idx])) {
    out += text[idx]
    idx++
    while (idx < text.length && /\p{M}/u.test(text[idx])) {
      out += text[idx]
      idx++
    }
    return {value: out, next: idx}
  }

  return null
}

function renderInlineAtom(text: string, keyPrefix: string): {nodes: ReactNode[]; ok: boolean} {
  const nodes: ReactNode[] = []
  let i = 0
  let plain = ''
  let part = 0

  const flushPlain = () => {
    if (plain) {
      nodes.push(<span key={`${keyPrefix}-t-${part++}`}>{plain}</span>)
      plain = ''
    }
  }

  while (i < text.length) {
    const isSqrtWord = text.slice(i, i + 5) === 'sqrt(' && (i === 0 || !isSimpleInlineToken(text[i - 1]))
    const isRadicalParen = text[i] === '√' && text[i + 1] === '('
    if (isSqrtWord || isRadicalParen) {
      const openIdx = isSqrtWord ? i + 4 : i + 1
      let depth = 0
      let closeIdx = -1
      for (let j = openIdx; j < text.length; j++) {
        if (text[j] === '(') depth++
        else if (text[j] === ')') {
          depth--
          if (depth === 0) {
            closeIdx = j
            break
          }
        }
      }
      if (closeIdx < 0) return {nodes: [], ok: false}
      const inner = text.slice(openIdx + 1, closeIdx).trim()
      if (!inner) return {nodes: [], ok: false}
      const renderedInner = renderExpression(inner, `${keyPrefix}-rad-${part}`)
      if (!renderedInner.ok) return {nodes: [], ok: false}
      flushPlain()
      nodes.push(
        <span key={`${keyPrefix}-sqrt-${part++}`} className="bv-sqrt">
          <span className="bv-sqrt-sign" aria-hidden="true">√</span>
          <span className="bv-sqrt-body">{renderedInner.nodes}</span>
        </span>
      )
      i = closeIdx + 1
      continue
    }

    const ch = text[i]
    if ((ch === '_' || ch === '^') && i > 0 && !/\s/.test(text[i - 1])) {
      const parsed = readScriptArgument(text, i + 1, ch === '^')
      if (!parsed) return {nodes: [], ok: false}
      flushPlain()
      if (ch === '_') {
        nodes.push(<sub key={`${keyPrefix}-sub-${part++}`} className="bv-sub">{parsed.value}</sub>)
      } else {
        nodes.push(<sup key={`${keyPrefix}-sup-${part++}`} className="bv-sup">{parsed.value}</sup>)
      }
      i = parsed.next
      continue
    }

    if (ch === '_' || ch === '^') {
      return {nodes: [], ok: false}
    }

    plain += ch
    i++
  }

  flushPlain()
  return {nodes, ok: true}
}

function renderTerm(rawTerm: string, keyPrefix: string): {nodes: ReactNode[]; ok: boolean} {
  const trimmed = rawTerm.trim()
  if (!trimmed) return {nodes: [], ok: true}

  const slashes = findTopLevelSlashes(trimmed)
  const algebraicSlashes = slashes.filter(pos => !isUnitSlash(trimmed, pos))

  if (algebraicSlashes.length > 1) {
    return {nodes: [], ok: false}
  }

  if (algebraicSlashes.length === 1) {
    const slashPos = algebraicSlashes[0]
    const leftRaw = trimmed.slice(0, slashPos).trim()
    const rightRaw = trimmed.slice(slashPos + 1).trim()
    if (!leftRaw || !rightRaw) return {nodes: [], ok: false}

    const numText = stripOuterParens(leftRaw)
    const denText = stripOuterParens(rightRaw)
    if (!numText || !denText) return {nodes: [], ok: false}

    const num = renderExpression(numText, `${keyPrefix}-num`)
    const den = renderExpression(denText, `${keyPrefix}-den`)
    if (!num.ok || !den.ok) return {nodes: [], ok: false}

    return {
      nodes: [
        <span key={`${keyPrefix}-frac`} className="bv-frac">
          <span className="bv-frac-num">{num.nodes}</span>
          <span className="bv-frac-bar" aria-hidden="true"/>
          <span className="bv-frac-den">{den.nodes}</span>
        </span>
      ],
      ok: true,
    }
  }

  return renderInlineAtom(trimmed, keyPrefix)
}

function renderExpression(expr: string, keyPrefix: string): {nodes: ReactNode[]; ok: boolean} {
  const segments = splitTopLevelTerms(expr)
  const nodes: ReactNode[] = []

  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i]
    if (seg.kind === 'op') {
      const isTightPunct = seg.text === ':' || seg.text === ','
      nodes.push(
        <span
          key={`${keyPrefix}-segop-${i}`}
          className={isTightPunct ? 'bv-punct' : 'bv-op'}
        >
          {isTightPunct ? `${seg.text} ` : ` ${seg.text} `}
        </span>
      )
    } else {
      const rendered = renderTerm(seg.text, `${keyPrefix}-seg-${i}`)
      if (!rendered.ok) return {nodes: [], ok: false}
      if (rendered.nodes.length) {
        nodes.push(<span key={`${keyPrefix}-term-${i}`} className="bv-term">{rendered.nodes}</span>)
      }
    }
  }

  return {nodes, ok: true}
}

/**
 * Safely formats a simple mathematical expression into pure React elements.
 * Preserves signs, units, subscripts, superscripts, and Hindi/Devanagari text verbatim.
 * Falls back deterministically to the exact literal text for unsupported notation.
 * Never outputs raw HTML, model SVG, or evaluated code.
 */
export function formatMath(raw: string): MathFormatResult {
  const trimmed = raw.trim()
  if (!trimmed) return {mode: 'literal', nodes: ''}

  if (UNSUPPORTED_RE.test(raw) || !hasBalancedDelimiters(trimmed) || hasNestedBraces(trimmed)) {
    return {mode: 'literal', nodes: raw}
  }

  const parsed = renderExpression(trimmed, 'm')
  if (!parsed.ok) {
    return {mode: 'literal', nodes: raw}
  }

  return {mode: 'formatted', nodes: parsed.nodes}
}
