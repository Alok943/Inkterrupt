# Antigravity Step 02A · Repair the classroom preview

Read HANDOFF.md and ANTIGRAVITY_STEP_02.md. Run git status --short -uall first. Keep Graphite + Studio and the existing graph contract. Edit only ClassroomShell.tsx, preview.tsx and classroom.css under apps/web/src/classroom. Keep all untracked work. Leave the live lab, transport, fixtures, assets, packages and configuration alone. No microphone or network integration here.

## Required corrections

1. Make the ended preview terminal. Disable lesson steps in both sidebar modes while ended and guard handleSelectStep in the parent. Remove its session reopening path. Only Restart preview may reopen. Preserve the summary count and step, clear selection and private text on end, and reset to Reading graphs, revision 1, unmuted, empty history on restart. Clear the shell's draftText on confirmed end, including a hidden draft. Cancel and Escape must preserve it.
2. Fix the 498 px document at 390 px. Inspect the 470 px SVG minimum and intrinsic grid/flex track widths through the shell. Use minmax(0, 1fr) or min-width zero where required. Prefer responsive SVG with readable labels. Confine any necessary horizontal scrolling to the plot. Do not hide document overflow to mask clipping. Keep both axes, header, keyboard, input, send and end controls reachable.
3. Make confirmation modal. Prefer native dialog.showModal() with accessible title, initial focus on Cancel, inert background and Escape routed to Cancel. Cover reverse tabbing. Restore focus to End session on dismissal or Restart preview on confirmation. Preserve drawer Escape behavior.
4. Identify any initial 404 by request URL and initiator. Report separately if outside scope. Leave build warning cleanup to Codex.

## Acceptance

Run the Step 02 dev and isolated build commands. Open /classroom-preview.html directly at 1440×900 and 390×844. Repeat these checks at both widths.

- Select AB at its centre, verify graph.segment.1 revision 1, interrupt, mute, then choose BC by keyboard and Practice. Expect revision 2 and cleared selection.
- Submit a question, type another draft, open End session. Tab and Shift+Tab repeatedly. Focus must stay inside. Escape and Cancel each preserve draft and restore focus.
- Confirm End preview. Reopen the plan and try Distance by pointer and keyboard. Remain ended. Restart, open input and verify both texts and selection are gone.
- With drawer closed assert document.documentElement.scrollWidth === innerWidth before and after opening input and restarting. Check control bounds and hit testing. Verify no external requests, microphone prompts or console errors.

Return changed paths, commands, measured widths, screenshots, failed checks and any missing resource URL. Leave uncommitted. Codex will rerun browser regressions before connecting this shell to live voice.
