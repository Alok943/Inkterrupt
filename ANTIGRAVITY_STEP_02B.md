# Antigravity Step 02B · Finish keyboard navigation

Keep the preview offline. Run git status --short -uall and preserve all uncommitted work. Limit edits to apps/web/src/classroom/ClassroomShell.tsx and apps/web/classroom-preview.html. The live lab now imports DistanceTimeGraph directly. Leave the component, fixtures, lab, samples, provider and tests alone.

## Reviewed in Chrome at 1440×900 and 390×844

Passed document width checks, dock reachability, pointer AB, interruption, mute, keyboard BC, Practice reset to revision 2, draft cleanup, ended navigation and Restart focus. Native showModal makes the background inert. Keep these fixes.

One keyboard issue remains. With Cancel focused, Shift+Tab moves to browser chrome. document.hasFocus() becomes false and document.activeElement is BODY while the dialog still matches :modal. A second Shift+Tab returns to End preview. The first Shift+Tab must go directly to End preview.

1. Keep showModal and native Escape handling. Add an End preview ref alongside cancelConfirmBtnRef. In dialog onKeyDown handle only the two Tab boundaries. Prevent default and focus the last button on Shift+Tab from the first, and focus the first on Tab from the last. Avoid window-level Tab listeners. Preserve Escape and restoring focus on cancel or end.
2. Resolve the browser-initiated /favicon.ico 404 with the same inline empty icon link as apps/web/index.html.
3. Run the Step 02 dev and isolated build commands and node tests/classroom.cjs with Playwright available. Confirm both sizes print empty failure lists. Check repeated forward and reverse cycles, Cancel with a hidden draft, and confirmation followed by restart. Include screenshots and results. Do not push.

The four names for future live integration are Mohit, Kalpit, Ishita and Ritu. No duplicate picker in this preview.
