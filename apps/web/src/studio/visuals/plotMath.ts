// Safe recursive-descent math parser for [[plot:...]]. Mirrors apps/api/playground.py. Zero eval().

type Token =
  | {kind: 'num', value: number}
  | {kind: 'name', value: string}
  | {kind: 'op', value: string}

const NAMES = ['sqrt', 'sin', 'cos', 'tan', 'abs', 'log', 'ln', 'pi', 'x', 'e'] as const
const FUNCS: Record<string, (v: number) => number> = {
  sqrt: Math.sqrt,
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  abs: Math.abs,
  log: Math.log10,
  ln: Math.log,
}

function tokenize(rawText: string): Token[] | null {
  const text = rawText.toLowerCase()
  const out: Token[] = []
  let i = 0
  while (i < text.length) {
    const ch = text[i]
    if (ch === ' ') {
      i++
      continue
    }
    const numMatch = /^(?:\d+(?:\.\d+)?|\.\d+)/.exec(text.slice(i))
    if (numMatch) {
      out.push({kind: 'num', value: Number(numMatch[0])})
      i += numMatch[0].length
      continue
    }
    if ('+-*/^()'.includes(ch)) {
      out.push({kind: 'op', value: ch})
      i++
      continue
    }
    if (/[a-zA-Z]/.test(ch)) {
      const name = NAMES.find(n => text.startsWith(n, i))
      if (!name) return null
      out.push({kind: 'name', value: name})
      i += name.length
      continue
    }
    return null
  }
  return out
}

export function compilePlotExpression(expr: string): ((x: number) => number) | null {
  const raw = tokenize(expr.trim())
  if (!raw || !raw.length) return null
  const tokens = raw
  let pos = 0

  const peek = () => tokens[pos]
  const take = (kind: Token['kind'], value?: string) => {
    const t = tokens[pos]
    if (!t || t.kind !== kind || (value !== undefined && t.value !== value)) {
      throw new Error('Unexpected token')
    }
    pos++
    return t
  }

  function parseExpr(): (x: number) => number {
    let node = parseTerm()
    while (peek()?.kind === 'op' && (peek()!.value === '+' || peek()!.value === '-')) {
      const op = take('op').value
      const right = parseTerm()
      const left = node
      node = op === '+' ? x => left(x) + right(x) : x => left(x) - right(x)
    }
    return node
  }

  function parseTerm(): (x: number) => number {
    let node = parseUnary()
    while (pos < tokens.length) {
      const t = peek()!
      if (t.kind === 'op' && (t.value === '*' || t.value === '/')) {
        const op = take('op').value
        const right = parseUnary()
        const left = node
        node = op === '*' ? x => left(x) * right(x) : x => left(x) / right(x)
      } else if (t.kind === 'num' || t.kind === 'name' || (t.kind === 'op' && t.value === '(')) {
        const right = parsePower()
        const left = node
        node = x => left(x) * right(x)
      } else {
        break
      }
    }
    return node
  }

  function parseUnary(): (x: number) => number {
    if (peek()?.kind === 'op' && peek()!.value === '-') {
      take('op', '-')
      const inner = parseUnary()
      return x => -inner(x)
    }
    if (peek()?.kind === 'op' && peek()!.value === '+') {
      take('op', '+')
      return parseUnary()
    }
    return parsePower()
  }

  function parsePower(): (x: number) => number {
    const base = parseAtom()
    if (peek()?.kind === 'op' && peek()!.value === '^') {
      take('op', '^')
      const exp = parseUnary()
      return x => Math.pow(base(x), exp(x))
    }
    return base
  }

  function parseAtom(): (x: number) => number {
    const t = peek()
    if (!t) throw new Error('Expected atom')
    if (t.kind === 'num') {
      take('num')
      const val = t.value
      return () => val
    }
    if (t.kind === 'op' && t.value === '(') {
      take('op', '(')
      const inner = parseExpr()
      take('op', ')')
      return inner
    }
    if (t.kind === 'name') {
      take('name')
      if (t.value === 'x') return x => x
      if (t.value === 'pi') return () => Math.PI
      if (t.value === 'e') return () => Math.E
      take('op', '(')
      const inner = parseExpr()
      take('op', ')')
      const fn = FUNCS[t.value]
      return x => fn(inner(x))
    }
    throw new Error('Unexpected atom')
  }

  try {
    const fn = parseExpr()
    if (pos !== tokens.length) return null
    return (x: number) => {
      const y = fn(x)
      return Number.isFinite(y) ? y : Number.NaN
    }
  } catch {
    return null
  }
}

export type SamplePoint = {x: number, y: number}

export function samplePlot(expr: string, xMin: number, xMax: number, count = 120): SamplePoint[] {
  const fn = compilePlotExpression(expr)
  if (!fn || !(xMin < xMax)) return []
  const points: SamplePoint[] = []
  for (let i = 0; i < count; i++) {
    const x = xMin + ((xMax - xMin) * i) / (count - 1)
    points.push({x, y: fn(x)})
  }
  return points
}


// A pole can fall between samples without exceeding a viewport-sized jump.
// Bisect curved intervals. A continuous curve approaches its local chord,
// whereas the value near a pole keeps diverging. Break unresolved intervals.
export function canJoin(fn:(x:number)=>number,a:SamplePoint,b:SamplePoint,scale:number,depth=0):boolean{
  const x=(a.x+b.x)/2
  const y=fn(x)
  if(!Number.isFinite(y))return false
  const error=Math.abs(y-(a.y+b.y)/2)
  if(error<scale*0.001)return true
  if(depth>=9)return false
  return canJoin(fn,a,{x,y},scale,depth+1)&&canJoin(fn,{x,y},b,scale,depth+1)
}
