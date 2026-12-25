# Inkterrupt · Antigravity Step 02

Build the classroom shell for Classes 9–12. Use a Class 9 distance–time graph as the first interactive example. Keep the shell reusable for equations and diagrams. The older binary search demo stays independent.

## Visual references

Open [Graphite](docs/design/graphite.png) and [Studio](docs/design/studio.png). Use Graphite's dark dotted canvas, mint waveform wordmark, amber selection and bottom voice dock. Borrow Studio's collapsible lesson plan and navigation. Build live HTML and SVG. Keep the PNGs out of the app.

## Files and boundaries

Start with git status. Create only apps/web/classroom-preview.html and files under apps/web/src/classroom/. Use the existing React, TypeScript and Vite stack. Preserve Step 01, the voice lab, dependencies and backend. Codex owns audio, session transport, grading and model calls. This preview runs with local fixtures and no permissions or credentials.

Export ClassroomShell with a ReactNode children slot for the board. Pass in the title, lesson steps, current step, caption, voice state and callbacks. Keep mock transitions in preview.tsx. Scope styles to the classroom. Use native controls, keyboard focus, meaningful accessible names and reduced motion support.

## Screen

- Header with inkterrupt. wordmark, Motion, Hinglish and End session. End opens a confirmation with Cancel and End preview. Offer Restart after ending.
- Collapsible 240 px sidebar with Class 9, Science, and four navigable steps covering Distance, Reading graphs, At rest and Practice. Start on Reading graphs. Make the current step obvious. Show only the available course. Keep labels data-driven for future subjects.
- The board fills the remaining area. Use charcoal #0C0E10, surfaces #141619, primary text #F5F5F4, mint #89F0BD and amber #FFBC42. Use the system sans stack. Keep controls away from axis labels.
- Bottom dock with caption, microphone toggle, waveform, status, interrupt and keyboard input. Label the experience “Preview” throughout. Use simulated states only. Show a text field when keyboard is activated. Enter adds a local transcript entry. No AI response is needed.
- At mobile widths the sidebar becomes a dismissible drawer. Escape closes it and restores focus. Ensure the graph and dock stay usable at 390 px. Omit decorative controls without behavior.

## Demo interaction

Draw a lightweight responsive SVG with Time (s) on x and Distance (m) on y. Plot O (0,0), A (20,60), B (40,60) and C (60,120) on linear scales. Give the three segments wide transparent hit targets and matching keyboard controls. Preserve the exact coordinates even if the reference differs.

1. Start in simulated Speaking state. Selecting AB turns it amber and pauses the simulated teacher. Keep the graph in place. Show “Yahaan distance kyun nahi badh raha?” as an example question.
2. Emit exactly one selection per activation. Use the callback shape below. OA, AB and BC map to graph.segment.0, graph.segment.1 and graph.segment.2. Keep this mapping independent of screen position.
3. Interrupt switches to Listening and preserves the current selection. Mute toggles the simulated microphone. Changing steps clears selection, changes the prompt and advances the revision. Practice starts with no answer highlighted.
4. Keep the graph fixture separate from the shell. Future lessons can replace it through children.

```ts
type Selection = { selected_id: string, board_revision: number }
type VoiceState = 'idle' | 'listening' | 'speaking' | 'paused'
// AB on the initial board
const example: Selection = { selected_id: 'graph.segment.1', board_revision: 1 }
```

## Verification

Run these from the Inkterrupt root in separate terminals.

```powershell
npm.cmd --prefix apps/web run dev -- --host 127.0.0.1 --port 5175 --strictPort
npm.cmd --prefix apps/web run build -- --outDir dist/classroom-check
```

Open http://127.0.0.1:5175/classroom-preview.html directly. The production build bundles the main entry, so check the preview separately in a browser. At 1440×900 and 390×844 verify graph coordinates, keyboard selection, sidebar collapse, interruption, mute, typing, revision reset and session exit. Verify no page overflow, console errors, microphone prompt or external requests. Leave edits uncommitted and return screenshots, changed paths and test results.
