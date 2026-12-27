import './SourceReferences.css'
import {
  validateSources,
  type AllowedSourceKind,
  type SourceKind,
  type SourceLanguage,
  type SourcePassage,
} from './referenceValidation'

export type {SourceKind, SourceLanguage, SourcePassage}

export interface SourceReferencesProps {
  sources: SourcePassage[]
  /** Optional turn scope used to reset expanded disclosures when the active answer changes. */
  turnKey?: string
}

const KIND_LABELS: Record<AllowedSourceKind, string> = {
  explanation: 'Explanation',
  example: 'Example',
  exercise: 'Exercise',
}

function formatPageLabel(source: SourcePassage): string {
  if (source.printedPage !== null) return `p. ${source.printedPage}`
  return `PDF p. ${source.pdfPage}`
}

export function SourceReferences({sources, turnKey}: SourceReferencesProps) {
  const eligible = validateSources(sources)
  if (eligible.length === 0) return null

  return (
    <section
      className="src-ref"
      aria-label={eligible.length === 1 ? 'Source reference' : 'Source references'}
    >
      {eligible.map((source) => {
        const pageLabel = formatPageLabel(source)
        const kindLabel = KIND_LABELS[source.kind as AllowedSourceKind]
        const isSynthetic = source.synthetic === true
        const itemKey = turnKey ? `${turnKey}::${source.sourceId}` : source.sourceId

        return (
          <details className="src-ref-item" key={itemKey}>
            <summary className="src-ref-summary">
              <span className="src-ref-chevron" aria-hidden="true" />
              <span className="src-ref-summary-body">
                <span className="src-ref-summary-top">
                  <span className="src-ref-eyebrow">Reference</span>
                  {isSynthetic && (
                    <span className="src-ref-sample">Synthetic sample</span>
                  )}
                </span>
                <span className="src-ref-title" lang={source.language}>
                  {source.title}
                </span>
                <span className="src-ref-meta">
                  <span lang={source.language}>{source.chapter}</span>
                  <span className="src-ref-sep" aria-hidden="true">·</span>
                  <span className="src-ref-page">{pageLabel}</span>
                </span>
              </span>
            </summary>

            <div className="src-ref-panel">
              <div className="src-ref-panel-head">
                <span className="src-ref-tag">{kindLabel}</span>
                <span className="src-ref-edition">{source.edition}</span>
                {source.section && (
                  <span className="src-ref-section">
                    Section: <span lang={source.language}>{source.section}</span>
                  </span>
                )}
              </div>

              <blockquote className="src-ref-passage" lang={source.language}>
                {source.text}
              </blockquote>

              {isSynthetic && (
                <p className="src-ref-note">
                  Original synthetic example supplied for preview. Not a textbook or verified source.
                </p>
              )}
            </div>
          </details>
        )
      })}
    </section>
  )
}
