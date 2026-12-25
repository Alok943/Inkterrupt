# Inkterrupt · Current implementation direction

Classes 9–12, starting with Class 9 Science. Graphite canvas and Studio navigation.
Use [Step 02](../ANTIGRAVITY_STEP_02.md) and [its correction brief](../ANTIGRAVITY_STEP_02A.md) for the simulated classroom. Retest before wiring live transport.

The live lab starts in Reading graphs. It streams 16 kHz PCM to the server.
Use one socket per board lifetime. Step and positive revision are fixed at socket
creation (default reading-graphs and 1). A future controller must close the old
socket, discard its callbacks, reset selection and increment revision on navigation.
The lab accepts the initial revision from the local client and checks every
board.select against it. It has no authenticated progress or grading.
The interrupt control clears pending replies and retains selection. The server
never accepts coordinates, model instructions or answers from board events.

The server maps graph.segment.0/1/2 to OA/AB/BC. On this cumulative distance graph
OA and BC each add 60 m in 20 s. AB stays at 60 m from 20 to 40 s. Its speed is
zero. Ask the learner to explain the difference between a horizontal line and a
straight rising line, then calculate BC independently. Checked grading, a fresh
transfer problem and a recap remain planned. See [measurements](voice-benchmark.md).

---

## Historical proposal · binary search prototype

The following original draft preserves the architecture rationale and design targets.
Its audience, examples, schedule and message schemas are historical.

# Inkterrupt — Hackathon project and technical design

**Sarvam Year-End Hackathon · Track 04 · Learn a New Skill**  
**Design draft v1.0 · 24 December 2026 · Build window 25–30 December**

Inkterrupt is a Hinglish voice tutor that lets a student interrupt an explanation, point to the exact part of a diagram that confused them, and take over the board. The student leaves with evidence of what they can solve independently.

This is a build specification. The architecture, contracts and acceptance targets below are proposed. No model quality, latency or learning outcome has been measured yet.

## 1. Product and scope

**First learner.** A college student who can recite the complexity of binary search but struggles to explain why it is safe to discard half an array.

**Teaching sequence.** Present a problem → let the student try → identify the mistake → give the smallest useful hint → ask for an explanation → test a fresh problem.

**Definition of done.** In one desktop browser session, the student can interrupt the teacher, select a board element, get an explanation of that element and finish a new search without the teacher giving away the next move. The recap separates independent choices from assisted ones.

| Priority | What ships |
|---|---|
| Essential | One complete binary search lesson, live Hinglish speech, interruptible playback, selectable board, validated moves, hints, independent retry and recap |
| If the core passes | A second lesson on linear equations, board replay, exportable notes |
| Deferred | Freehand recognition, arbitrary diagrams, textbook uploads, multiple avatars, long-term profiles, school deployment and pricing |

The live experience supports simultaneous microphone capture and audio playback with interruption. Native speech-to-speech reasoning and continuous overlapping dialogue remain outside the demo claim.

## 2. System architecture

Deploy one browser client and one long-running Python service. The server holds the lesson state and provider credentials. The browser knows what the learner has actually heard and seen.

```mermaid
flowchart TD
    subgraph Browser
      A["Microphone and local speech detection"] --> B["Session client"]
      B --> C["Audio queue and SVG board"]
      C -->|"Clicks and playback acknowledgements"| B
    end
    B <-->|"WebSocket over TLS"| D["FastAPI session controller"]
    D <-->|"Audio and transcripts"| E["Saaras V4"]
    D <--> F["Lesson state and answer checker"]
    D <-->|"Context and proposed step"| G["105B Conversations"]
    D --> H["Step validator"]
    F --> H
    H -->|"Approved phrase"| I["Bulbul voice adapter"]
    I -->|"Tagged audio"| D
    H -->|"Approved board actions"| D
```

| Component | Choice | Responsibility |
|---|---|---|
| Classroom | React, TypeScript, SVG, Zustand | Render addressable objects, collect clicks, display captions and preserve visible state |
| Audio | MediaDevices, AudioWorklet, Web Audio API | Capture with echo cancellation requested, detect speech locally, queue and stop playback |
| Session controller | FastAPI, asyncio, WebSocket | Own turn IDs, cancel work, enforce timeouts and route events |
| Lesson engine | Python functions, Pydantic schemas, versioned JSON lesson files | Compute valid moves, check model proposals and track practice attempts |
| Speech recognition | Saaras V4 streaming | Transcribe Hinglish and emit speech boundaries. Test recognition of numbers and technical terms |
| Teaching | Sarvam 105B Conversations | Choose a hint, analogy, question and delivery style from the permitted next moves |
| Voice | Bulbul v4 Flash | Convert approved phrases to audio. Isolate provider-specific controls behind one adapter |
| Storage | In-memory session state, local lesson files | Keep one worker for the demo. Reload resets the lesson unless the same live session reconnects |

**Trust boundary.** A model can propose an explanation or a semantic action. Only the lesson engine changes the answer state. The browser draws from a fixed set of components. It never executes model-generated JavaScript, HTML or arbitrary SVG.

## 3. Technical decisions and trade-offs

| ID | Decision and rationale | Trade-off or trigger to revisit |
|---|---|---|
| D01 | Use separate speech recognition, language and voice models. This gives us explicit board events, editable captions and a replaceable voice. | Transcription loses vocal nuance. Do not infer frustration solely from tone. |
| D02 | Begin with one 105B Conversations call per substantive student turn. Pass the current goal, visible board, last few turns and a short mistake summary. | Its 32K context and lack of extended reasoning favour bounded lessons. Test standard 105B separately for complex explanations if the pilot reveals gaps. |
| D03 | Calculate answers in code. Let the model choose how to teach. | Each new subject needs its own checks. This is acceptable for a single lesson. |
| D04 | Use short, complete teaching steps. Start speech after the first step validates. | Slightly slower than speaking raw tokens, but malformed instructions cannot reach the board. |
| D05 | Use playback boundaries to synchronise speech and visuals. | Phrase-level timing is enough for the demo. Word-level timing requires a verified alignment source. |
| D06 | Use a persistent WebSocket for control messages and binary audio. Keep provider connections server-side. | One deployment is simple. Multiple workers would need session affinity or shared state. |
| D07 | Keep progress in memory and skip retrieval infrastructure for the curated lesson. | A server restart loses progress. Add durable storage only when cross-session recall is in scope. |
| D08 | Use the existing lesson state and selected object ID to resolve “ye kya hai?” | No screenshot or vision call is needed for structured objects. Handwriting needs a separate pipeline. |

### Provider checks before committing to the demo voice

On 25 December, run identical Hinglish phrases through the available voices. Include a technical term, a number, a question, a playful correction and a calm explanation. Record first audio delay, clarity and whether listeners recognise the intended delivery.

Confirm Pro access, permitted use, streaming support, available speakers, expression controls and quotas from the participant guide. Use Flash if Pro is unavailable or unreliable. Keep one consistent voice throughout the demo. Treat tone labels as application metadata until the adapter maps them to documented controls. Never read a raw tone tag aloud.

## 4. What happens when the student interrupts

```mermaid
sequenceDiagram
    participant S as Student
    participant UI as Browser
    participant API as Controller
    participant AI as Tutor and voice
    API->>UI: Play turn 8, step 2
    UI->>API: Step started, board revision 4
    S->>UI: Select midpoint and start speaking
    UI->>UI: Pause audio and freeze pending actions
    UI->>API: Speech start and selected object
    alt Brief acknowledgement
        API->>UI: Resume same step from pause
    else Question or stop request
        API->>AI: Cancel turn 8
        API->>UI: Invalidate turn 8 and clear queue
        UI->>API: Confirm visible board revision 4
        API->>AI: Turn 9 with question and selected object
        AI-->>API: Proposed explanation
        API->>API: Validate step against revision 4
        API->>UI: New audio and approved highlight
    end
```

1. On local speech onset, pause immediately. Keep a short microphone buffer so the first syllable survives. Route a stop button directly to cancellation.
2. Treat a brief standalone “haan” as a possible acknowledgement. If the utterance continues into “haan, lekin…”, keep listening. Ambiguous speech leaves playback paused until the transcript resolves.
3. On a genuine interruption, invalidate the old turn before cancelling upstream work. Drop all late audio and board commands for that turn, even if the provider cannot cancel generation.
4. Preserve completed marks. Discard unplayed actions. If a sentence was cut off, record it as interrupted so the tutor does not assume the learner heard the ending.
5. If the selected object disappeared or the board changed, ask the student to select it again. Do not guess.

## 5. Session protocol and board state

These are internal application contracts, independent of Sarvam’s wire formats. Use one authenticated session per browser. A turn is one teacher response. A step is one short utterance and its associated actions.

### Learner event

```json
{
  "type": "student.question",
  "session_id": "demo-01",
  "event_id": "e37",
  "interrupts_turn": 8,
  "board_revision": 4,
  "selected_id": "mid.label",
  "transcript": "Sir, ye 3 kaise aaya?"
}
```

The server assembles this event from the client selection and final transcript. Selecting the first array cell would send `cell.0` instead. Both objects display 3, but only one refers to the midpoint index.

### Visible lesson state

```json
{
  "lesson": "binary-search-v1",
  "board_revision": 4,
  "values": [3, 7, 11, 15, 19, 23, 27],
  "target": 23,
  "low": 0,
  "high": 6,
  "mid": 3,
  "visible_ids": ["array", "mid.label", "cell.0", "cell.1", "cell.2", "cell.3", "cell.4", "cell.5", "cell.6"],
  "phase": "explain_midpoint",
  "hints_used": 0
}
```

### Validated teaching step

```json
{
  "type": "teacher.step",
  "turn_id": 9,
  "step_id": 1,
  "base_revision": 4,
  "speech": "Teen seat number hai, pandrah uss seat pe baitha hai. Ab bata, index teen pe value kya hai?",
  "tone": "playful",
  "on_audio_start": [
    {"op": "show_indices", "target": "array"},
    {"op": "highlight", "target": "cell.3"}
  ],
  "on_audio_end": [],
  "wait_for_student": true
}
```

The server assigns IDs and revisions. The model supplies only the proposed speech, tone and allowed operations. For a stronger follow-up, ask the learner to identify the value at another index.

| Message | Direction | Handling |
|---|---|---|
| `board.select`, `student.move` | Browser → server | Include event ID, target ID and visible revision. Ignore duplicates and reject stale moves. |
| `audio.chunk` | Server → browser | Attach turn ID, step ID and sequence number to each binary payload. Play in order only for the active turn. |
| `step.started`, `step.ended` | Browser → server | Apply the corresponding action batch once, acknowledge the resulting revision and update visible state. |
| `turn.cancel` | Server → browser | Clear queued audio and future actions for that turn. Never undo acknowledged changes. |
| `state.snapshot` | Server → browser | Restore the last acknowledged board after reconnect. If the session expired, offer restart. |

**Rendering rules.** Apply each action batch atomically. Validate allowed operations, target existence, bounds, lesson phase and revision. Ignore duplicated acknowledgements. A revision mismatch requests a snapshot. If speech fails, show captions and let the student advance the same step manually.

## 6. Teaching logic and correctness

For the demo, the lesson engine owns a sorted array with inclusive bounds. It computes `mid = low + (high - low) // 2`. If the target is greater than the middle value, set `low = mid + 1`. If smaller, set `high = mid - 1`. Equality ends the search. When low exceeds high, the target is absent.

| Student behaviour | Teacher response | Evidence to record |
|---|---|---|
| Confuses index 3 with value 15 | Reveal index labels and use the seat analogy. Ask about another cell. | Can the student distinguish position from value? |
| Discards the side containing the target | Keep the board unchanged. Ask which side can still contain 23 and why. | First attempt, hint count and corrected move |
| Gets the answer by guessing | Ask what would break if the array were unsorted. | Explanation of the sorting assumption |
| Struggles twice | Switch to a three-item example and drop teasing. | Whether a simpler example helps |
| Says “samajh gaya” | Offer a new problem without revealing the next move. | Independent performance |

Default to calm delivery. Enable light teasing only by choice. Joke about a choice, never a learner’s intelligence. Stop on request. Do not let the model mark a learner as having mastered a concept based on one correct click.

**Failure handling.** Retry a malformed step once with the validation error. If it fails again, use a lesson-authored hint. Populate factual numbers from checked state wherever possible. Schema validation alone cannot guarantee correct spoken reasoning. Review sampled transcripts against the lesson rubric.

## 7. Two-minute demo for judges

| Time | Live action |
|---|---|
| 0–20 s | Show [3, 7, 11, 15, 19, 23, 27]. Ask “23 dhoondhna hai. Sabse pehle kaunsa element check karega?” Select 15. |
| 20–45 s | Show mid = 3. Click the 3 and interrupt with “Sir, ye 3 kaise aaya?” Let the judges see playback stop and the board stay intact. |
| 45–70 s | Reveal indices. Explain that 3 is the position and 15 is the value. Ask the student to identify the value at index 4. |
| 70–95 s | Cross out the first four values. Ask why that is safe. Select 23 from the remaining range. |
| 95–120 s | Hand over [2, 6, 9, 14, 21, 28, 35] with target 6. Show the learner’s independent choices and hints used. |

**Pitch.** “Inkterrupt lets you stop a lesson at the exact step you didn’t understand. Then it hands you the chalk to see whether the explanation worked.”

## 8. Build order and release checks

| Date | Work | Exit check |
|---|---|---|
| 25 Dec | Build the microphone → Saaras → 105B Conversations → Bulbul loop. Instrument timestamps. | Compare voices over at least 30 turns and identify the slowest stage. |
| 26 Dec | Implement pause, resume, cancellation and tone controls. | Test “haan”, “ruk jao” and a question mid-sentence. No old audio resumes after cancellation. |
| 27 Dec | Implement binary search state, SVG objects, click-to-ask and move validation. | Exercise odd and even lengths, one item, target absent, wrong half and stale moves. |
| 28 Dec | Connect audio to board events and add recap. | Interrupt before, during and after a highlight. Verify board and speech stay consistent. |
| 29 Dec | Run a small consenting college-student pilot. Fix the largest observed failure. | Save aggregate results, limitations and a backup recording with permission. |
| 30 Dec | Complete README, demo and final submission. | Verify the live link in a clean browser. Confirm deadline and final form in Discord. |

### What to measure

- **Responsiveness.** Measure end of student speech to first audible teacher sample on the browser clock. Target a median below 1.2 seconds. Report median, 95th percentile and sample count. Separately log transcript finalisation, first validated phrase and first audio arrival.
- **Interruptions.** Target playback stopping within 200 ms of speech detection. Count false stops on acknowledgements and stale actions after cancellation. Require zero stale actions in the scripted regression tests.
- **Learning.** Give comparable unseen problems before and after the lesson. Award one point each for midpoint selection, safe elimination and a correct explanation using sorted order. Record hints separately. Report paired scores and sample size. A small pilot cannot establish that humour caused improvement.
- **Cost.** Log billed speech seconds, generated characters, input and output tokens, cancelled requests and provider errors. Report measured cost per completed lesson only when rates are known. Keep beta credits separate from commercial pricing.
- **Privacy.** Keep API keys server-side. Use anonymous session IDs. Do not store raw audio by default. Get permission for recordings and remove personal data before publishing examples.

### Submission package

Submit under **Track 04 — Learn a New Skill**. Keep a public repository with setup instructions, environment variable names, lesson fixtures and tests. Include a short demo, observed results, limitations and a reproducible note about the speech model. Log daily progress separately from the final submission. Confirm the latest instructions on Discord.

## 9. Reference links

- [Sarvam Year-End Hackathon — tracks, scoring and timeline](https://www.sarvam.ai/year-end-hackathon)
- [Sarvam model catalogue — context windows and modalities](https://docs.sarvam.ai/api/getting-started/models)
- [Chat completions — model capabilities](https://docs.sarvam.ai/api/token-factory/chat-completions)
- [Streaming speech recognition — voice activity and interruptions](https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/streaming-api)
- [WebSocket speech generation — Flash streaming baseline](https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/streaming-api/web-socket)
- [API pricing](https://docs.sarvam.ai/api/getting-started/pricing) · [Account rate limits](https://docs.sarvam.ai/api/getting-started/rate-limits)
