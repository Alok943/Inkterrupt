export type SourceKind = 'explanation' | 'example' | 'exercise' | 'solution'
export type AllowedSourceKind = Exclude<SourceKind, 'solution'>
export type SourceLanguage = 'en' | 'hi'
export type AnswerState = 'streaming' | 'complete' | 'interrupted'

export interface SourcePassage {
  sourceId: string
  title: string
  edition: string
  level: string
  subject: string
  chapter: string
  section: string | null
  pdfPage: number
  printedPage: string | null
  language: SourceLanguage
  kind: SourceKind
  text: string
  synthetic?: boolean
}

export interface TurnEvidence {
  turnKey: string
  sources: unknown
}

export interface AnswerEvidenceInput {
  activeTurnKey: string | null | undefined
  answerState: AnswerState
  evidence?: TurnEvidence | null
}

export interface ResolvedAnswerReferences {
  turnKey: string
  sources: SourcePassage[]
}

const ALLOWED_KINDS = new Set<string>(['explanation', 'example', 'exercise'])
const ALLOWED_LANGUAGES = new Set<string>(['en', 'hi'])

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function isPositiveInteger(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    Number.isInteger(value) &&
    value > 0
  )
}

function parseNullableString(value: unknown): {ok: true; value: string | null} | {ok: false} {
  if (value === null) return {ok: true, value: null}
  if (typeof value === 'string') {
    const trimmed = value.trim()
    return {ok: true, value: trimmed.length > 0 ? trimmed : null}
  }
  return {ok: false}
}

export function validateSourcePassage(item: unknown): SourcePassage | null {
  try {
    if (typeof item !== 'object' || item === null || Array.isArray(item)) {
      return null
    }
    const record = item as Record<string, unknown>

    if (!isNonEmptyString(record.sourceId)) return null
    if (!isNonEmptyString(record.title)) return null
    if (!isNonEmptyString(record.edition)) return null
    if (!isNonEmptyString(record.level)) return null
    if (!isNonEmptyString(record.subject)) return null
    if (!isNonEmptyString(record.chapter)) return null
    if (!isNonEmptyString(record.text)) return null

    if (typeof record.kind !== 'string' || !ALLOWED_KINDS.has(record.kind)) {
      return null
    }
    if (typeof record.language !== 'string' || !ALLOWED_LANGUAGES.has(record.language)) {
      return null
    }
    if (!isPositiveInteger(record.pdfPage)) return null

    const section = parseNullableString(record.section)
    if (!section.ok) return null

    const printedPage = parseNullableString(record.printedPage)
    if (!printedPage.ok) return null

    if (record.synthetic !== undefined && typeof record.synthetic !== 'boolean') {
      return null
    }

    return {
      sourceId: record.sourceId.trim(),
      title: record.title.trim(),
      edition: record.edition.trim(),
      level: record.level.trim(),
      subject: record.subject.trim(),
      chapter: record.chapter.trim(),
      section: section.value,
      pdfPage: record.pdfPage,
      printedPage: printedPage.value,
      language: record.language as SourceLanguage,
      kind: record.kind as AllowedSourceKind,
      text: record.text,
      synthetic: record.synthetic === true,
    }
  } catch {
    return null
  }
}

export function validateSources(sources: unknown): SourcePassage[] {
  if (!Array.isArray(sources)) return []
  const seen = new Set<string>()
  const valid: SourcePassage[] = []

  for (let i = 0; i < sources.length; i++) {
    const parsed = validateSourcePassage(sources[i])
    if (!parsed) continue
    if (seen.has(parsed.sourceId)) continue
    seen.add(parsed.sourceId)
    valid.push(parsed)
  }

  return valid
}

export function selectAnswerReferences(
  input: AnswerEvidenceInput,
): ResolvedAnswerReferences | null {
  try {
    if (!input || input.answerState !== 'complete') return null
    if (!isNonEmptyString(input.activeTurnKey)) return null

    const evidence = input.evidence
    if (typeof evidence !== 'object' || evidence === null || Array.isArray(evidence)) {
      return null
    }
    if (!isNonEmptyString(evidence.turnKey)) return null
    if (evidence.turnKey !== input.activeTurnKey) return null

    const sources = validateSources(evidence.sources)
    if (sources.length === 0) return null

    return {turnKey: input.activeTurnKey, sources}
  } catch {
    return null
  }
}
