import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react'
import type { ClassroomShellProps, VoiceState } from './types'

const WAVEFORM_HEIGHTS = [
  10, 18, 12, 26, 16, 32, 20, 38, 24, 30, 16, 28, 14, 22, 12, 16, 10,
]

const MOBILE_BREAKPOINT_PX = 820

function formatStatusLabel(voiceState: VoiceState, isMuted: boolean): string {
  if (isMuted) {
    return 'Muted · Preview'
  }
  switch (voiceState) {
    case 'speaking':
      return 'Speaking · Preview'
    case 'listening':
      return 'Listening · Preview'
    case 'paused':
      return 'Paused · Preview'
    case 'idle':
      return 'Idle · Preview'
  }
}

function BrandWaveformIcon() {
  return (
    <svg
      className="ic-logo-mark"
      viewBox="0 0 28 24"
      width="24"
      height="20"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="2" y="9" width="2.6" height="6" rx="1.3" />
      <rect x="6.5" y="5" width="2.6" height="14" rx="1.3" />
      <rect x="11" y="2" width="2.6" height="20" rx="1.3" />
      <rect x="15.5" y="6" width="2.6" height="12" rx="1.3" />
      <rect x="20" y="3.5" width="2.6" height="17" rx="1.3" />
      <rect x="24.5" y="9.5" width="2.2" height="5" rx="1.1" />
    </svg>
  )
}

function SidebarToggleIcon() {
  return (
    <svg
      viewBox="0 0 20 20"
      width="18"
      height="18"
      aria-hidden="true"
      focusable="false"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="2.5" y="3.5" width="15" height="13" rx="2.5" />
      <line x1="7.5" y1="3.5" x2="7.5" y2="16.5" />
    </svg>
  )
}

function EndSessionIcon() {
  return (
    <svg
      viewBox="0 0 20 20"
      width="16"
      height="16"
      aria-hidden="true"
      focusable="false"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M8 4H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h3" />
      <path d="M13 6l4 4-4 4" />
      <line x1="17" y1="10" x2="8" y2="10" />
    </svg>
  )
}

function MicIcon({ muted }: { muted: boolean }) {
  if (muted) {
    return (
      <svg
        viewBox="0 0 24 24"
        width="20"
        height="20"
        aria-hidden="true"
        focusable="false"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <line x1="3" y1="3" x2="21" y2="21" />
        <path d="M9 9v3a3 3 0 0 0 5.12 2.12" />
        <path d="M15 9.34V5a3 3 0 0 0-5.94-.6" />
        <path d="M17 16.95A7 7 0 0 1 5 12v-2" />
        <line x1="12" y1="19" x2="12" y2="22" />
        <line x1="8" y1="22" x2="16" y2="22" />
      </svg>
    )
  }
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      aria-hidden="true"
      focusable="false"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0" />
      <line x1="12" y1="18" x2="12" y2="22" />
      <line x1="8" y1="22" x2="16" y2="22" />
    </svg>
  )
}

function InterruptIcon() {
  return (
    <svg
      viewBox="0 0 20 20"
      width="16"
      height="16"
      aria-hidden="true"
      focusable="false"
      fill="currentColor"
    >
      <rect x="5" y="5" width="10" height="10" rx="2.2" />
    </svg>
  )
}

function KeyboardIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      aria-hidden="true"
      focusable="false"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="2.5" y="5.5" width="19" height="13" rx="2.5" />
      <line x1="6.5" y1="9.5" x2="6.51" y2="9.5" />
      <line x1="10.5" y1="9.5" x2="10.51" y2="9.5" />
      <line x1="14.5" y1="9.5" x2="14.51" y2="9.5" />
      <line x1="17.5" y1="9.5" x2="17.51" y2="9.5" />
      <line x1="7" y1="14.5" x2="17" y2="14.5" />
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      width="12"
      height="12"
      aria-hidden="true"
      focusable="false"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="3.2,8.4 6.6,11.6 12.8,4.6" />
    </svg>
  )
}

function CloseIcon() {
  return (
    <svg
      viewBox="0 0 20 20"
      width="18"
      height="18"
      aria-hidden="true"
      focusable="false"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
    >
      <line x1="5" y1="5" x2="15" y2="15" />
      <line x1="15" y1="5" x2="5" y2="15" />
    </svg>
  )
}

export function ClassroomShell({
  title,
  subtitle,
  badge = 'Preview',
  course,
  language,
  steps,
  currentStepId,
  onSelectStep,
  caption,
  transcript,
  voiceState,
  isMuted,
  isSessionEnded,
  isKeyboardOpen,
  onToggleMute,
  onInterrupt,
  onToggleKeyboard,
  onSubmitText,
  onEndSession,
  onRestartSession,
  endedSummary,
  boardRevision,
  lastSelection,
  children,
}: ClassroomShellProps) {
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth <= MOBILE_BREAKPOINT_PX : false,
  )
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth > MOBILE_BREAKPOINT_PX : true,
  )
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [draftText, setDraftText] = useState('')

  const toggleSidebarBtnRef = useRef<HTMLButtonElement>(null)
  const endSessionBtnRef = useRef<HTMLButtonElement>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const cancelConfirmBtnRef = useRef<HTMLButtonElement>(null)
  const confirmEndBtnRef = useRef<HTMLButtonElement>(null)
  const restartBtnRef = useRef<HTMLButtonElement>(null)
  const drawerCloseBtnRef = useRef<HTMLButtonElement>(null)
  const textInputRef = useRef<HTMLInputElement>(null)

  const currentStepIndex = Math.max(
    0,
    steps.findIndex((step) => step.id === currentStepId),
  )

  useEffect(() => {
    const media = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT_PX}px)`)
    const syncViewport = () => {
      const mobile = media.matches
      setIsMobile(mobile)
      setSidebarOpen(!mobile)
    }
    syncViewport()
    media.addEventListener('change', syncViewport)
    return () => media.removeEventListener('change', syncViewport)
  }, [])

  // Sync native modal dialog with confirmOpen state for top-layer inertness and focus trap
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (confirmOpen) {
      if (!dialog.open) {
        dialog.showModal()
      }
      cancelConfirmBtnRef.current?.focus()
    } else if (dialog.open) {
      dialog.close()
    }
  }, [confirmOpen])

  // Clear local draft and focus Restart preview when session ends
  useEffect(() => {
    if (isSessionEnded) {
      setDraftText('')
      setConfirmOpen(false)
      restartBtnRef.current?.focus()
    }
  }, [isSessionEnded])

  // Focus close button inside mobile drawer when opened
  useEffect(() => {
    if (isMobile && sidebarOpen && !confirmOpen) {
      drawerCloseBtnRef.current?.focus()
    }
  }, [isMobile, sidebarOpen, confirmOpen])

  // Focus text input when keyboard input bar opens
  useEffect(() => {
    if (isKeyboardOpen && !isSessionEnded) {
      textInputRef.current?.focus()
    }
  }, [isKeyboardOpen, isSessionEnded])

  // Handle Escape for mobile drawer (dialog Escape is handled natively via onCancel)
  useEffect(() => {
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape' || confirmOpen) return
      if (isMobile && sidebarOpen) {
        event.preventDefault()
        setSidebarOpen(false)
        toggleSidebarBtnRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [confirmOpen, isMobile, sidebarOpen])

  const closeMobileDrawer = (restoreFocus: boolean) => {
    setSidebarOpen(false)
    if (restoreFocus) {
      requestAnimationFrame(() => toggleSidebarBtnRef.current?.focus())
    }
  }

  const handleStepClick = (stepId: string) => {
    if (isSessionEnded) return
    onSelectStep(stepId)
    if (isMobile) {
      closeMobileDrawer(true)
    }
  }

  const handleCancelConfirm = () => {
    setConfirmOpen(false)
    requestAnimationFrame(() => endSessionBtnRef.current?.focus())
  }

  const handleConfirmEnd = () => {
    setDraftText('')
    setConfirmOpen(false)
    setSidebarOpen(false)
    onEndSession()
  }

  const handleDialogKeyDown = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (event.key !== 'Tab') return
    const cancelBtn = cancelConfirmBtnRef.current
    const confirmBtn = confirmEndBtnRef.current
    if (!cancelBtn || !confirmBtn) return
    if (event.shiftKey && document.activeElement === cancelBtn) {
      event.preventDefault()
      confirmBtn.focus()
    } else if (!event.shiftKey && document.activeElement === confirmBtn) {
      event.preventDefault()
      cancelBtn.focus()
    }
  }

  const handleTextSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmed = draftText.trim()
    if (!trimmed) return
    onSubmitText(trimmed)
    setDraftText('')
  }

  const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      onToggleKeyboard()
    }
  }

  const waveformActive =
    !isMuted && (voiceState === 'speaking' || voiceState === 'listening')
  const statusLabel = formatStatusLabel(voiceState, isMuted)
  const sidebarId = 'ic-lesson-sidebar'

  return (
    <div
      className="ic-shell"
      data-voice-state={voiceState}
      data-board-revision={boardRevision}
      data-last-selection={lastSelection ? JSON.stringify(lastSelection) : ''}
    >
      {/* Top application bar */}
      <header className="ic-header">
        <div className="ic-header-left">
          <button
            ref={toggleSidebarBtnRef}
            type="button"
            className="ic-icon-btn"
            aria-label={sidebarOpen ? 'Collapse lesson plan' : 'Open lesson plan'}
            aria-expanded={sidebarOpen}
            aria-controls={sidebarId}
            onClick={() => setSidebarOpen((open) => !open)}
          >
            <SidebarToggleIcon />
          </button>

          <span className="ic-brand" aria-label="Inkterrupt">
            <BrandWaveformIcon />
            <span className="ic-brand-word">
              inkterrupt<span className="ic-brand-dot">.</span>
            </span>
          </span>

          <span className="ic-header-divider" aria-hidden="true" />

          <span className="ic-header-topic">{title}</span>
          <span className="ic-preview-pill">{badge}</span>
        </div>

        <div className="ic-header-right">
          <span className="ic-lang-pill" aria-label={`Language: ${language}`}>
            {language}
          </span>
          <button
            ref={endSessionBtnRef}
            type="button"
            className="ic-end-btn"
            disabled={isSessionEnded}
            onClick={() => setConfirmOpen(true)}
          >
            <EndSessionIcon />
            <span>End session</span>
          </button>
        </div>
      </header>

      {/* Main body: collapsible sidebar + classroom canvas */}
      <div className="ic-body">
        {isMobile && sidebarOpen && (
          <div
            className="ic-drawer-backdrop"
            aria-hidden="true"
            onClick={() => closeMobileDrawer(true)}
          />
        )}

        <aside
          id={sidebarId}
          aria-label="Lesson plan"
          aria-hidden={!sidebarOpen}
          className={[
            'ic-sidebar',
            sidebarOpen ? 'is-open' : 'is-collapsed',
            isMobile ? 'is-drawer' : '',
          ]
            .filter(Boolean)
            .join(' ')}
          inert={!sidebarOpen}
        >
          <div className="ic-sidebar-inner">
            {isMobile && (
              <div className="ic-drawer-header">
                <span className="ic-drawer-title">Lesson plan</span>
                <button
                  ref={drawerCloseBtnRef}
                  type="button"
                  className="ic-icon-btn"
                  aria-label="Close lesson plan"
                  onClick={() => closeMobileDrawer(true)}
                >
                  <CloseIcon />
                </button>
              </div>
            )}

            <div className="ic-course-card">
              <span className="ic-section-label">Course</span>
              <div className="ic-course-row">
                <span className="ic-course-chip">{course.gradeLabel}</span>
                <span className="ic-course-chip">{course.subjectLabel}</span>
              </div>
              <div className="ic-course-meta">
                <span>{language}</span>
                <span aria-hidden="true">·</span>
                <span>{badge}</span>
              </div>
            </div>

            <nav className="ic-plan" aria-label="Lesson steps">
              <span className="ic-section-label">Lesson plan</span>
              <ol className="ic-step-list">
                {steps.map((step, index) => {
                  const isCurrent = step.id === currentStepId
                  const isDone = index < currentStepIndex
                  return (
                    <li
                      key={step.id}
                      className={[
                        'ic-step-item',
                        isCurrent ? 'is-current' : '',
                        isDone ? 'is-done' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                    >
                      <button
                        type="button"
                        className="ic-step-btn"
                        disabled={isSessionEnded}
                        aria-current={isCurrent ? 'step' : undefined}
                        onClick={() => handleStepClick(step.id)}
                      >
                        <span className="ic-step-marker" aria-hidden="true">
                          {isDone ? <CheckIcon /> : null}
                        </span>
                        <span className="ic-step-num">{step.number}</span>
                        <span className="ic-step-label">{step.label}</span>
                      </button>
                    </li>
                  )
                })}
              </ol>
            </nav>
          </div>
        </aside>

        {/* Classroom canvas */}
        <main className="ic-stage">
          {isSessionEnded ? (
            <section className="ic-ended" aria-live="polite">
              <span className="ic-ended-badge">{badge} ended</span>
              <h1 className="ic-ended-title">Session closed</h1>
              <p className="ic-ended-desc">
                You exited the local classroom preview for {course.gradeLabel}{' '}
                {course.subjectLabel} — {title}.
              </p>
              {endedSummary && (
                <dl className="ic-ended-stats">
                  <div>
                    <dt>Step reached</dt>
                    <dd>{endedSummary.stepLabel}</dd>
                  </div>
                  <div>
                    <dt>Typed prompts</dt>
                    <dd>{endedSummary.questionCount}</dd>
                  </div>
                </dl>
              )}
              <button
                ref={restartBtnRef}
                type="button"
                className="ic-restart-btn"
                onClick={onRestartSession}
              >
                Restart preview
              </button>
            </section>
          ) : (
            <>
              <div className="ic-stage-content">
                <div className="ic-topic-head">
                  <span className="ic-topic-bar" aria-hidden="true" />
                  <div className="ic-topic-copy">
                    <h1 className="ic-topic-title">{subtitle ?? title}</h1>
                    <div className="ic-topic-submeta">
                      <span>{course.gradeLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>{course.subjectLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>{title}</span>
                      <span aria-hidden="true">·</span>
                      <span>{language}</span>
                      <span aria-hidden="true">·</span>
                      <span className="ic-topic-submeta-accent">{badge}</span>
                    </div>
                  </div>
                </div>

                {/* Reusable board slot */}
                <div className="ic-board-slot">{children}</div>
              </div>

              {/* Floating bottom caption + voice dock */}
              <footer className="ic-dock-area" aria-label="Voice preview controls">
                {transcript.length > 0 && (
                  <div
                    className="ic-transcript"
                    role="log"
                    aria-label="Local typed transcript"
                  >
                    {transcript.map((entry) => (
                      <div key={entry.id} className="ic-transcript-item">
                        <span className="ic-transcript-tag">You · Rev {entry.boardRevision}</span>
                        <span className="ic-transcript-text">{entry.text}</span>
                      </div>
                    ))}
                  </div>
                )}

                <p className="ic-caption" aria-live="polite">
                  {caption}
                </p>

                {isKeyboardOpen && (
                  <form className="ic-input-bar" onSubmit={handleTextSubmit}>
                    <input
                      ref={textInputRef}
                      type="text"
                      className="ic-text-input"
                      placeholder="Type a question (added locally to preview transcript)…"
                      aria-label="Type a question"
                      value={draftText}
                      onChange={(event) => setDraftText(event.target.value)}
                      onKeyDown={handleInputKeyDown}
                    />
                    <button
                      type="submit"
                      className="ic-send-btn"
                      disabled={draftText.trim().length === 0}
                    >
                      Add
                    </button>
                  </form>
                )}

                <div className="ic-dock">
                  <button
                    type="button"
                    className={`ic-mic-btn${isMuted ? ' is-muted' : ''}`}
                    aria-label={isMuted ? 'Unmute simulated microphone' : 'Mute simulated microphone'}
                    aria-pressed={isMuted}
                    onClick={onToggleMute}
                  >
                    <MicIcon muted={isMuted} />
                  </button>

                  <span className="ic-dock-divider" aria-hidden="true" />

                  <div
                    className={[
                      'ic-wave-group',
                      waveformActive ? `is-active is-${voiceState}` : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  >
                    <div className="ic-waveform" aria-hidden="true">
                      {WAVEFORM_HEIGHTS.map((height, idx) => (
                        <span
                          key={idx}
                          className="ic-wave-bar"
                          style={{
                            height: `${height}px`,
                            animationDelay: `${(idx % 7) * 90}ms`,
                          }}
                        />
                      ))}
                    </div>
                    <span className="ic-status" aria-live="polite">
                      {statusLabel}
                    </span>
                  </div>

                  <span className="ic-dock-divider" aria-hidden="true" />

                  <div className="ic-dock-actions">
                    <button
                      type="button"
                      className="ic-dock-btn ic-interrupt-btn"
                      aria-label="Interrupt simulated teacher"
                      onClick={onInterrupt}
                    >
                      <InterruptIcon />
                      <span>Interrupt</span>
                    </button>
                    <button
                      type="button"
                      className={`ic-dock-btn ic-kbd-btn${isKeyboardOpen ? ' is-active' : ''}`}
                      aria-label={isKeyboardOpen ? 'Hide keyboard input' : 'Show keyboard input'}
                      aria-pressed={isKeyboardOpen}
                      onClick={onToggleKeyboard}
                    >
                      <KeyboardIcon />
                    </button>
                  </div>
                </div>
              </footer>
            </>
          )}
        </main>
      </div>

      {/* Native modal confirmation dialog */}
      <dialog
        ref={dialogRef}
        className="ic-modal"
        aria-labelledby="ic-confirm-title"
        aria-describedby="ic-confirm-desc"
        onKeyDown={handleDialogKeyDown}
        onCancel={(event) => {
          event.preventDefault()
          handleCancelConfirm()
        }}
        onClick={(event) => {
          if (event.target === dialogRef.current) {
            handleCancelConfirm()
          }
        }}
      >
        <div className="ic-modal-content">
          <h2 id="ic-confirm-title" className="ic-modal-title">
            End preview session?
          </h2>
          <p id="ic-confirm-desc" className="ic-modal-body">
            This closes the local classroom preview. No data leaves your browser.
          </p>
          <div className="ic-modal-actions">
            <button
              ref={cancelConfirmBtnRef}
              type="button"
              className="ic-modal-btn"
              onClick={handleCancelConfirm}
            >
              Cancel
            </button>
            <button
              ref={confirmEndBtnRef}
              type="button"
              className="ic-modal-btn ic-modal-btn--danger"
              onClick={handleConfirmEnd}
            >
              End preview
            </button>
          </div>
        </div>
      </dialog>
    </div>
  )
}
