# Inkterrupt · Antigravity task 01

## Build a clickable binary search board

Work in `C:\Users\aloks\Desktop\inkterrupt`. Read sections 5 and 7 of [the spec](docs/technical-spec.md) for the demo context. Only implement the board component and its standalone preview described here.

The teacher says “mid = 3” while the first cell also contains 3. A learner asks “Sir, ye 3 kaise aaya?” The board must capture which 3 they mean. The main test is whether both selections produce distinct IDs while the array stays in place.

### Ownership

Start with `git status --short`. Preserve existing work. Use the existing React, TypeScript and Vite setup. Create only these files.

| File | Responsibility |
|---|---|
| `apps/web/src/board/BinarySearchBoard.tsx` | Named export, typed props, rendering and selection |
| `apps/web/src/board/board.css` | Scoped component styles |
| `apps/web/src/board/preview.tsx` | Demo states, controls and event readout |
| `apps/web/board-preview.html` | Vite development entry loading `/src/board/preview.tsx` |

Keep the preview independent of the voice console. Leave main.tsx, style.css, capture.js, the backend, dependencies, lockfiles and configuration untouched. No accounts, credentials, microphone, AI calls, WebSockets, storage or new packages. Codex will connect the board to the session later.

## Component contract

Export these types alongside the named component. Keep state in the preview parent so a live session can take its place. The selection callback is a UI event. The server will assemble the full student question later.

```tsx
export type BoardId = `cell.${number}` | "mid.label"

export type BoardSelection = {
  selected_id: BoardId
  board_revision: number
}

export type BoardProps = {
  values: readonly number[]
  target: number
  low: number
  high: number
  mid: number | null
  board_revision: number
  showIndices: boolean
  highlighted: BoardId | null
  selected: BoardId | null
  onSelect: (event: BoardSelection) => void
}
```

- Render the values exactly as received. Bounds are inclusive and indices are zero-based. Never sort, slice away cells, grade answers or compute the next move.
- Give each cell a stable `data-board-id` such as `cell.3`. Its ID comes from its original position. The separate midpoint control uses `mid.label`. Hide that control when mid is null.
- Use native buttons for the hit targets and responsive SVG for the pointer and elimination marks. Decorative SVG must ignore pointer events and be hidden from screen readers. Keep buttons keyboard accessible with visible focus and meaningful names. When indices are hidden, avoid announcing the hidden index in the accessible name.
- Use a distinct outline for learner selection and a separate fill for teacher emphasis. Both must be legible together. Cross out eliminated cells and keep them selectable for questions. Clicking only reports selection. It never advances the lesson.
- On a revision change, the preview clears its old selection. The component renders props directly and never emits a selection on mount or rerender.

## Preview fixtures

Use explicit fixture data. Place Previous, Next and Reset outside the board. Show a small readout of the last selection as JSON and label this page “Board preview”. No fake connection status or invented timing numbers.

For revisions 4 through 6 use [3, 7, 11, 15, 19, 23, 27] with target 23.

| Revision | Bounds | Mid | Index labels | Teacher emphasis | Prompt |
|---|---|---|---|---|---|
| 4 | 0–6 | 3 | Hidden | mid.label | Which 3 do you mean? |
| 5 | 0–6 | 3 | Visible | cell.3 | What value is at index 4? |
| 6 | 4–6 | 5 | Visible | None | Why can we discard the first four values? |
| 7 | 0–6 | null | Hidden | None | Find 6 on your own. |

Revision 7 uses [2, 6, 9, 14, 21, 28, 35] with target 6. Do not reveal the answer or midpoint. Reset returns to revision 4 and clears the readout.

## Visual direction

Match the existing dark charcoal and mint voice lab. Use system fonts and tabular numerals. Keep the target above the array, mid label aligned over its cell, and indices beneath. Reserve space for labels to prevent jumps. Use a single row with at least 44 px hit targets. At narrow widths let only the board scroll horizontally if needed. Scope CSS under board-specific classes. Respect reduced motion.

## Run and verify

From the repository root in PowerShell, start the isolated preview.

```powershell
npm.cmd --prefix apps/web run dev -- --host 127.0.0.1 --port 5174 --strictPort
```

Open [the preview](http://127.0.0.1:5174/board-preview.html). This is a development-only entry. Keep the existing FastAPI server on 8765 running. In another terminal run the checks below. The separate output directory keeps the live voice lab build untouched.

```powershell
npm.cmd --prefix apps/web run build -- --outDir dist/board-check
git diff --check
git status --short
```

The existing build type-checks the preview but bundles the main entry. Also test the preview in a browser.

- At revision 4, select the midpoint label. Expect `{"selected_id":"mid.label","board_revision":4}`. Click the first 3. Expect `{"selected_id":"cell.0","board_revision":4}`. Click 15. Expect `cell.3`.
- Use Tab, Enter and Space. Each activation fires once. Focus, highlight and selection remain distinguishable.
- Move through all fixtures. Revision 5 reveals labels without moving cells. Revision 6 retains seven cells with four crossed out. Revision 7 clears prior selection and hides the midpoint. Verify Reset.
- Check 390 px and 1280 px widths, dark theme contrast, no document overflow and no browser errors. Confirm no microphone prompt or Sarvam requests.

Return a short summary of changed files, commands run, checks passed or skipped, and any blockers. Include desktop and mobile screenshots if available. Leave the changes for review. Do not push, publish or change the live integration.
