# Change Log

## 1.10.6

- Switching apps during Magic Wand review keeps your marked files and your place in the review. If the connection drops, resume in the same worktree. Only confirming the set stages it.

## 1.10.5

- Fixed a stall in Magic Wand Review changes and Stage files. With Wand Receiver 363 or later, each selection uses one connection. If the connection breaks, the unfinished selection is cancelled without staging.

## 1.10.4

- Review changes keeps your earlier marks if a file fails to open. A file you skip while it’s loading stays out of the stage set.
- If VS Code refreshes the file you’re leaving as the next file opens, your review now follows you to the next file.
- Switching modes with the Magic Wand recognises files added to Changes during the hold. Viewing the staged copy no longer selects unseen working edits.
- You can go back past a file staged elsewhere. After a jump to the top or bottom, finishing review opens the nearest remaining file.

## 1.10.2

- Fixed Review changes after a jump to another file during a hold. The next review step moves 👀 to the file under review. Moving on adds it to the stage set and keeps earlier marks. Skipped files stay out.

## 1.10.1

- When you turn the Magic Wand past the first or last change and stage the batch, Better Git opens the nearest remaining unstaged file in the same worktree. Your next hold shows 👀 on that file.

## 1.10.0

- A marked file now shows ⚠️ if it changes on disk before you release. You still stage its latest version and can undo the batch in one step.
- Switching between ordinary editors leaves the clipboard alone. Better Git remembers the image comparisons it opens. Manually opened comparisons with no path can still use Copy Path and replace non-text clipboard contents.
- On macOS, a native helper handles keyboard review and key releases at the same 10 ms interval, with less CPU overhead.

## 1.9.0

- Undo separates earlier staging work from your next Better Git stage. If the saved action includes unexpected files, Better Git leaves everything staged and warns you.
- Commit messages now use Codex only. Generation stops if Codex fails. If you previously chose another service, Better Git asks before switching.

## 1.8.4

- On macOS, Better Git now uses display-change notifications for diff layout and zoom. This removes the script that started every five seconds while display switching was enabled.

## 1.8.3

- Keep an ordered Wand release through a slow file open. Cancelling an old Wand review no longer pulls either mouse back to the previous file.
- Keep Play at the chosen speed after a stall and ignore renewals from other clicks.

## 1.8.2

- Restore the existing Magic Wand mode-change protocol so switching Review Changes and Stage Files keeps the pending selection. Switching never stages; release still stages the selection with one Undo.

## 1.8.1

- Keep the last scrolling speed while the same Next/Previous button stays held, so there is time to click the middle mouse button for Play.
- Keep Play running when a slow file open delays messages that Agentic Mouse already sent. Release still stops playback and stages the marked set.

## 1.8.0

- Click Next or Previous to move one change on release, with no timer or artificial delay. Requires the matching Agentic Mouse update.

## 1.7.2

- Keep the pending marked set when Shift+Next/Previous stages the current file. Stage the set and current file together with one Undo.
- Finish marked files on normal review handoffs and app switches, keeping captured staging in its original worktree. Explicit cancellation still cancels.
- Keep Smart Next/Previous inside an active keyboard review.

## 1.7.1

- Show ⏳ on the marked files after release while their staging action waits or finishes. Clear it on completion or failure and leave the Eyes preview unmarked.

## 1.7.0

- Retain a held mouse review while its selected worktree loads, then start on that worktree. Releasing before it is ready leaves files unstaged.
- Support immediate Eyes entry and its deliberate quick Undo with the matching Agentic Mouse update. The companion owns the optional old tap behavior; Better Git adds no hold delay.
- Keep ignored loading-time wheel input from setting the next Eyes Play pace.

## 1.6.3

- Fold the requested worktree’s Staged Changes with the current VS Code Git layout, including repositories discovered after startup.
- Keep Better Git’s Index previews from reopening Staged Changes when Source Control becomes visible.

## 1.6.2

- Show the exact locally stored original image when reviewing an unstaged Git LFS image change. Previewing keeps the index and working image unchanged.
- Keep a newer file selection when an older image lookup finishes, including its pending navigation landing.

## 1.6.0

- Adjust Eyes Play speed while holding the side button. Scroll with the travel direction to speed up, or against it to slow down. Release still stages the marked set with one Undo.

## 1.5.1

- Keep the current Eyes marks when an older hold's release comes from another mouse or the opposite navigation button.
- Keep the preview unstaged if an Eyes hold ends before Better Git captures its selection.

## 1.5.0

- Click the middle mouse button just after scrolling in a held Eyes review to keep moving at that pace. Release the side button to stop.
- Release after finishing the last file in an Eyes review to stage it and select another unstaged file in the same worktree, even if that file is above it.

## 1.4.2

- Recover Eyes review when a busy VS Code startup temporarily blocks the check that lets Agentic Mouse connect.

## 1.4.1

- Start Eyes Play again with a fresh wheel click if it stopped during the same hold. With the matching Agentic Mouse update, a click during Play uses the latest scroll direction for the next step.

## 1.4.0

- With the matching Agentic Mouse update, hold Next or Previous, scroll in Eyes review, then click the wheel to keep reviewing in that direction. Release the side button to stop and stage the marked files with one Undo.

## 1.3.1

- Keep Eyes review moving to the adjacent file when VS Code wraps the current diff and briefly loses track of its editor.

## 1.3.0

- Agentic Mouse Next and Previous follow the clicked file in the order shown by Source Control, including name, path, status, and folder views.
- If the review editor closes during a hold, scrolling leaves the remaining files alone. A delayed editor update also preserves Eyes mode, so releasing the button keeps the unfinished file unstaged.

## 1.2.191

- Switching worktrees clears the previous mouse hold. Next and Stage follow the selected worktree even when its previous editor stays open.
- Starting review cancels a pending return to the app that opened the link. Stage & Next leaves a fully staged file in place.

## 1.2.189

- Worktree link notifications show the action first, followed by the worktree name and Better Git. The status bar shows the current step first.

## 1.2.187

- Spin the held Stage wheel in Eyes mode to review several changes already on screen or page through a tall change. The first tick after a pause or reversal advances one change.
- Open Index diffs directly. The experimental staged-row highlight has been removed because it could expand Staged Changes during navigation.

## 1.2.185

- Fast scrolling with an Agentic Mouse stage button held now stops at the change being shown. Deliberate Next and Previous button presses still count individually. Requires the companion mouse update.

## 1.2.182

- Keep reviewing the files ahead of you when a previously reviewed conflict moves into Changes.
- Check that a Worktree link is still current before another VS Code window opens it. Windows running different versions fall back to the one that received the link.
- If a Worktree link times out, show which step was running when its time ran out.

## 1.2.181

- A single edit in the open file stops a Worktree link that is still opening again. In 1.2.180 only a second edit did.

## 1.2.180

- A Worktree link is no longer lost when the VS Code window that owns the worktree is slow to answer. The window that received the link opens it instead.
- Keep Editor Front no longer skips returning to VS Code when you navigate or click during the handoff.
- If you switch apps while a Worktree link is finding its window, the link still loads and finishes when you return in time.
- A leftover diff-layout registration from a window that closed uncleanly no longer stops automatic layout switching.
- A Worktree link is no longer stopped when Git refreshes the diff you have open or another tool rewrites that file. Only your own edit stops it.

## 1.2.179

- A held review now follows the live Changes list. A file that becomes changed while you hold is your next stop instead of being skipped, and a file with nothing left to review no longer takes or blocks a step. Files you already marked stay in the pending set.

## 1.2.178

- Keep opening the requested worktree when a mouse sends a cleanup with no active hold.
- Show the current step and elapsed time in the status bar when Worktree link notifications are enabled.

## 1.2.176

- Preserve the app handoff on older VS Code versions that lack the native Focus Window command.

## 1.2.175

- Open Worktree links in the existing macOS VS Code window that owns the requested worktree. Keep Editor Front returns to that same window.

## 1.2.172

- Keep a manually selected diff layout across files and monitor changes until its VS Code window reloads. Side by Side stays side by side in narrow editors.
- When switching apps while holding a keyboard review batch, stage the earlier reviewed files and leave the current preview unstaged. One Undo restores the batch.

## 1.2.166

- Speed up Next and Previous Change in unstaged text diffs by reading the current file's diff instead of diffing the entire worktree. Preserve partially staged changes and rename handling.

## 1.2.165

- Keep the keyboard modifier reader alive when VS Code becomes idle or active without losing focus, so those notifications cannot discard an Option–Shift tap or pending review set.
- Start in eyes mode when retrying a keyboard review that could not begin or was retired. Existing eyes/file toggles, release staging and immediate Shift shortcuts keep their behavior.
- Add quiet debug-log receipts for modifier-reader startup and its first sample, without recording typed keys or logging each navigation step.

## 1.2.164

- Restore the earlier Source Control scroll jump: when the current review file nears the bottom, move it to the top instead of keeping ten rows above it. This applies to ordinary navigation, eyes review and Stage files mode.

## 1.2.163

- For optional Worktree-link return focus, finish opening the target in Source Control before returning to the origin app once. Keep Editor Front retains its existing app-switching order.
- Reduce the explicit link's native tree settling gap from 500 to 400 ms. Review navigation and staging timing are unchanged.
- Leave VS Code in front when a manual return finishes a presentation interrupted by an app switch.

## 1.2.161

- Show 🧯 for the staged file being reviewed, keeping 🔥🔥 for unstaged changes and preserving eyes/explosion markers and the badge-off setting.
- After staging in place or finishing a worktree, keep the same file and review position on its Index side. This prevents a later Source Control reveal from opening Staged Changes for the leftover working-file view. Manual expansion remains available.
- Document VS Code's separate new-group expansion limit and its native setting for keeping an empty Staged Changes header available to fold.

## 1.2.158

- Keep local stage/index history files for 30 days, independently of the three-entry Undo stack and verbose debug logging. Record successful Better Git stages and exact Undos separately from observed changes whose author is unknown. File writing and path lookup run outside review/staging queues.

## 1.2.157

- Reliably collapse the other worktrees when a Worktree link returns to Codex or another origin app. The origin activates first, VS Code briefly comes forward for its native Source Control operation, then Better Git returns to the origin. Switching apps or starting a review during the operation takes priority over that final return. Keep Editor Front still leaves VS Code in front.

## 1.2.156

- Show the last staged filename after a batch, replacing the file-count summary. Click the status to reopen that same staged diff; hover to see the complete batch.
- Follow the selection's final review direction, including keyboard and wand ranges that reverse direction from their starting file. Keep the exact staged group and batch Undo unchanged.

## 1.2.155

- Apply Source Control lookahead scrolling to ordinary Next Change, Previous Change and Stage + Next as well as held batches. Keep roughly ten following rows visible without blocking navigation.
- Restore native accessibility after an ordinary navigation scroll, which has no hold release. Preserve the original pointer location after the synthetic pane scroll.

## 1.2.154

- Keep roughly ten files visible below the current file while building a review batch on macOS. Scroll the Source Control pane without changing its selection, moving the pointer or waiting in the staging queue.
- Match the complete file path even when review decorations append tooltip text. Restore borrowed native accessibility state when the held review ends.

## 1.2.153

- Start the next file from its beginning when Next crosses a file boundary, including Stage + Next and held review. A text diff starts at its first change; a plain new file starts at line 1, even on a revisit.
- Keep saved cursor and scroll positions for ordinary Source Control switches, Previous and Undo. Suppress the destination's saved position through the complete forward open and landing without a timed delay.

## 1.2.152

- Keep an unfocused window at the automatic handoff boundary unknown. Failed or late editor activation must not be counted as a user choosing to return to Codex.

## 1.2.151

- Add local worktree-link usage diagnostics when debug logging is enabled. Distinguish observable review input, Codex returns, configured automatic returns and unknown outcomes without counting the automatic handoff as user input or changing app focus, navigation or staging.

## 1.2.150

- Start VS Code's Git extension before Better Git. A command arriving immediately after an extension restart can no longer abort activation while the current changed-file editor is being observed.

## 1.2.149

- Keep paging through unread large replacements when VS Code merges a predicted inner change and wraps or jumps past it. Retain the pre-press target so the rescue cannot restart from the wrapped cursor.
- Start first forward visits to new files at line 1, including keyboard review and stage-and-next. Preserve remembered review positions and backward EOF entry.
- Reduce held keyboard Next/Previous pacing from 100 to 50 ms after completion. Fresh presses remain immediate and slow operations do not accumulate repeats.

## 1.2.148

- In eyes review, an extra Next past the final change now marks the final file for staging on release. Previous mirrors this at the first file; the file stays open and the pending batch never crosses worktrees.
- Share that endpoint decision between its explosion badge and exact release membership for mouse, wand and keyboard review. Keep unfinished previews excluded and reverse removal intact.
- Keep deleted-image hold entry working when VS Code hides even the canonical index preview's resource input; retain staged-view rejection and exact Undo.

## 1.2.147

- Let the matching Agentic Mouse update automatically verify running Better Git commands after app and extension restarts, so Default holds can keep starting in eyes review.
- Publish one small private process-bound receipt per production activation. Keep this work off the mouse/navigation path and clean up closed-host leftovers without a polling loop.

## 1.2.146

- Start Default Agentic Mouse holds in eyes review through the same button-down input, so separate mode messages cannot arrive too early.
- Ignore a separately marked startup hint after an intentional mode toggle. Keep legacy and entered VS Code page holds on their existing bindings.
- Preserve an existing selected group if the same hold-ready threshold is delivered again.

## [1.2.145]

- Continue from the landed change after switching files with Next/Previous, including immediate direction reversal and stage-and-advance.
- Restore the real position left before a native diff wrap, while preserving independent scrolling and exact Undo.
- Present the last tall change from its bottom when Previous loops inside the only changed file.

## 1.2.144

- Reduce the macOS held-key Next/Previous glance gap from 300 ms to 100 ms. Preserve immediate fresh presses, no queued repeats during loading, release-to-stage, and mouse/wand timing.

## 1.2.143

- Start keyboard, mouse and wand review from deleted-image comparisons even when another version of the image is already staged. Resolve native media resources correctly and show the exact unstaged deletion preview when VS Code hides the comparison side.
- Pace continuous macOS keyboard Next/Previous holds with a 300 ms glance interval after each completed step. Fresh presses remain immediate, and repeats do not queue behind loading changes. Preserve mouse/wand timing, mode toggles, release-to-stage and legacy immediate stage shortcuts.
- Let a recent Worktree-link retry finish its native tree sequence after admission instead of timing out halfway through collapse. Waiting and loading still expire after ten seconds; newer links, review input and focus/ownership checks remain protected.
- Document the behavior and its safety boundaries, expand deleted-image and focus-race coverage, and prevent temporary test-profile cleanup from replacing the actual test result.

## 1.2.142

- Give native Staged Changes group focus and refreshed tree expansion a bounded 500 ms settling gap during explicit Worktree-link presentation. Review navigation and staging input keep their existing timing.
- Acknowledge Code's requested app activation before returning from the early app handoff; deliberate switches to another app still win.
- Record why a deferred Worktree presentation ended, including expiry, cursor movement, edits and review navigation. Preserve the existing ten-second limit and one recent-link policy.

## 1.2.141

- Resume the last cursor, selection and scroll position when returning to a visited unstaged text file through Source Control or Better Git navigation.
- Clear saved positions after successful staging, while preserving them on failure and retaining exact stage Undo and cancellation views.
- Keep a bounded, session-only cache of coordinates; first visits, staged views and media previews retain their existing behavior.

## 1.2.140

- Fix missing review badges and ignored stage/navigation actions when an image preview reports a home-shortened path such as `~/Projects/...`, including deleted-image comparisons.
- Run isolated review fixtures under the test user's home directory and cover deleted image comparisons, staged-new LFS deletions, keyboard review and exact batch Undo.
- Preserve the reasons behind the agreed review, release, Undo, worktree-link and model-selection behavior beside the owning code.

## 1.2.139

- Enter keyboard Review changes by holding Option and tapping/releasing Shift. Further Shift taps alternate Review changes and Stage files while preserving the same pending batch.
- Stage the batch once when all gesture keys are released; eyes review leaves the current preview unstaged. Escape and app blur cancel safely.
- Restore immediate whole-file staging for existing Option + Shift + Next/Previous shortcuts, without also toggling modes on Shift release. Preserve held-key repeat protection and mouse/wand behavior.
- Supersede the 1.2.138 persistent shifted-navigation toggle; document both the new modifier-only gesture and the legacy shortcuts.

## 1.2.138

- Toggle pending keyboard eyes review with Shift + Next/Previous instead of immediately staging the whole file. Use ordinary Next/Previous to review hunks and collect reviewed files, then toggle again to stage the batch while leaving the current preview unstaged.
- Cancel keyboard review with Escape. Keep exact batch Undo, held-key repeat protection and immediate mouse/button staging.
- Build on the stable 1.2.132 review behavior, without the subsequently rolled-back wheel-idle cutoff or background mouse transport.

## 1.2.132

- Warm the neighbouring small text files in the background after a review opens, without delaying staging or navigation.
- Update the current-file fire marker as soon as a navigation target is verified open, in both directions.

## 1.2.131

- Let Magic Wand review build a selection in either direction after backtracking through its starting file. Keep physical mouse hold behavior and the existing staging/Undo transaction unchanged.

## 1.2.130

- Show the existing Eyes review indicator for Magic Wand Review changes; keep file staging and exact Undo behavior unchanged.

## 1.2.129

- Reduce the normal Undo snapshot check from three Git subprocesses to two, preserving fresh HEAD/index reads, ordered history, exact Undo and the existing compatibility fallback.

## 1.2.128

- Advance to the next file as soon as staging finishes, while preserving ordered Undo receipt saving and immediate Undo safety.


## 1.2.126

- Recover Source Control's repository registration order when Git's API list was already reordered before Better Git activated. Preserve the existing collapse/expand sequence, delays and exact-root check, including staged-only and clean worktrees.
- Include the attempted position and actual selected repository in debug logs when native selection does not match.

## 1.2.125

- Log stage-and-next queue waits, Git and Undo timings, selected targets and navigation cancellation reasons when debug logging is enabled. Keep navigation, staging and input timing unchanged.

## 1.2.124

- Expire deferred Worktree-link selection ten seconds after the link arrives, so returning to VS Code later cannot run an old collapse/select request. Preserve the immediate handoff and normal focus-interruption recovery within that window.

## 1.2.123

- Support Agent Flow selection capture from Shift-click, Command-A and Shift-keyboard word/line extension.
- Require matching fresh native input intent; exclude stale selections and programmatic Git hunk changes.

## 1.2.121

- When an app switch interrupts a held staging selection, stage its reviewed files once and leave the current preview unstaged in both Eyes and file mode. Keep the background editor still and preserve one exact batch Undo.
- Keep normal button release and explicit cancellation unchanged; late releases cannot stage the interrupted gesture again.

## 1.2.120

- Open Worktree links through one native Collapse All Repositories action, then expand the requested worktree and collapse its Staged Changes. Use short waits between queued native steps instead of cycling through repository inputs or waiting on every worktree's activity.
- Preserve Source Control's discovery order when Git's repository lookup reorders its API array, including newly opened worktrees with longer paths.
- Keep deleted, conflicting, clean and staged-only worktrees on the same presentation path, preserving background loading and the early optional app handoff.

## 1.2.119

- Keep an interrupted Worktree link presentation pending until the receiving window regains focus, including focus changes while its work is queued. Preserve cancellation and newer-link ownership without polling or an extra launch delay.
- Collapse peer worktrees and Staged Changes when the first unstaged file is deleted, while opening its Git content and expanding the requested worktree’s Changes group.
- Distinguish repository loading from deferred native presentation in the Worktree link log.

## 1.2.118

- Complete the optional origin-app then VS Code handoff before worktree discovery, Git refresh and Source Control settling, so the origin is immediately available through the app switcher.
- Keep loading behind another app after an immediate switch away, and defer native repository/group folding until the receiving window regains focus. Do not repeat the app handoff after loading.

## 1.2.117

- Leave the current eyes preview file unstaged on release and keep its editor, cursor and scroll position. Stage only the other selected files as one exact Undo transaction.
- Keep an eyes-only release inert, and exclude the final preview endpoint after queued readiness and wheel steps finish. Ordinary file-mode release still stages its full selected set and advances.

## 1.2.116

- Keep one pending stage set across eyes/file mode toggles. Moving opposite the original Next/Previous hold direction always removes the file just left, including beyond the starting file.
- Finish file-mode wheel steps received before release before committing the reduced batch, matching eyes-mode ordering. Preserve release-only staging and one exact batch Undo.

## 1.2.115

- Remove the file just left from the pending stage set when eyes review crosses back toward the starting file; reviewing it again adds it back.
- Preserve mirrored Previous review, within-file hunk navigation and rapid queued wheel steps. Releasing Stage commits only the remaining files as one Undo transaction.

## 1.2.114

- Support Agentic Mouse starting held review in eyes mode without jumping to another change.
- Retain eyes mode for the active hold when its URL arrives before the readiness shortcut; show it only when that hold becomes ready, and clear it on cancellation or release.
- Keep mode toggles separate from navigation and preserve release-only batch staging with one exact Undo.

## 1.2.113

- Open Worktree links in the receiving VS Code window while another app remains in front, without an eight-second foreground wait or the misleading retry error.
- Load the requested repository immediately behind another app, then complete native Source Control folding on window activation; cancel that pending presentation when a newer link or review interaction takes over.
- Keep repository refresh settling, latest-link ordering and unchanged editor tabs for clean or staged-only worktrees.

## 1.2.112

- Hold Stage and the adjacent preview button to review changes with the wheel. Show eyes on the previewed file instead of the bright purple circle.
- Add previewed files to the pending stage set without staging at file boundaries; stage the whole set only when Stage is released, with one Undo transaction.
- Preserve the accumulated set through reverse review and queued pre-release wheel steps, and stop at either end of the worktree.

## 1.2.111

- Let Agentic Mouse toggle a purple current-file badge while a held Stage gesture is in preview mode. A second adjacent-button press turns the badge off without moving the review, and releasing Stage clears it.
- Finish every wheel step received before Stage release before staging the final reviewed file. Boundary stages remain separately undoable, and wheel steps arriving after release do nothing.

## 1.2.110

- Next and Previous change resume from the part of the file currently in view after scrolling, even when the cursor remains elsewhere or still appears on screen.
- Keep exact consecutive navigation and staging behavior when the viewport has not moved independently.

## 1.2.109

- While Stage and its adjacent preview button are held, each wheel step past the end of a file stages the selected files immediately and continues reviewing the next unstaged file. Wheel steps within a file still review its changes.
- Keep each boundary stage separately undoable, preserve the reviewed file and cursor on Undo, and stop at the final file without entering another worktree or staging twice on release.

## 1.2.103

- Select an explicit small Codex model starting with GPT-6 Luna, and discover newer supported models from the installed CLI.
- Fall back once from Codex to Claude Code using the newest advertised generation, then its smallest model family. Keep Claude-only selection available.
- Show the selected model and fallback in progress and Better Git AI output; cancellation stops both providers.

## 1.2.102

- Keep linked worktrees expanded when the first review file is in Merge Changes, including repeated links and both plain conflict views and the three-way merge editor. Keep Staged Changes and other worktrees collapsed.

## 1.2.101

- Optionally switch VS Code diffs to Inline while a chosen macOS display is connected, and Automatic when it is unplugged. Match its display ID or unique dimensions across restarts. Other users keep their current diff settings by default.

## 1.2.100

- Undo a stage back to the reviewed file's saved cursor selection and scroll position, including Stage + Next, VS Code Git staging, and mouse staging after navigation or batch preview.
- Keep the existing exact Git-index Undo and three-entry history; older receipts without a saved text view still reopen the restored file normally.

## 1.2.98

- Expand a linked worktree with no unstaged files without opening or selecting a staged file. Keep Staged Changes collapsed and preserve the current editor, including completely clean worktrees and staged deletions. This uses native commit-input focus when Auto Reveal and commit inputs are enabled.

## 1.2.97

- Keep the final review tab open when Stage + Next or Stage + Previous stages the last unstaged file in a worktree. The same behavior applies when a held batch stages all remaining files, so another worktree is not activated by closing the review tab.

## 1.2.96

- Wait for the VS Code window to become frontmost before a Worktree link drives Source Control reveal and collapse. This keeps Chrome-to-VS Code handoffs from acting on a partially rendered SCM tree.

## 1.2.95

- Add an optional macOS worktree-link setting to activate the origin app, then bring VS Code back to front, leaving the origin next in app switching.
- Wait for native activation before returning to the same editor process. Keep the existing return-focus behavior by default and respect switches to another app during the handoff.

## 1.2.94

- Release stages the marked file paths even when new files appear or the change list refreshes during a hold. Shrinking the group keeps its exact selected files; unrelated files are never added to the batch.
- Log mouse release arrival and the captured batch size when diagnostic logging is enabled.

## [1.2.93] — keep a held stage selection while using the editor

- Keep the selected batch through editor and gutter clicks, tab changes and editing while the stage button remains held.
- Stage the captured selection on release even when editor movement supersedes its subsequent navigation; retain exact batch Undo.
- Remove the one-minute physical-hold expiry and preserve unrelated editors when advancing after a batch.

## [1.2.92] — browse changes inside a held stage range

- While Agentic Mouse is holding a stage-ready range and its adjacent Stage button, make each wheel step open the next or previous change without changing the selected batch.
- Keep release behavior unchanged: releasing the adjacent button returns the wheel to range selection, and releasing the original hold stages the selected files together and advances.

## [1.2.91] — keep staged changes still during review

- Open the next review file before closing the previous pinned editor, preventing a background staged file from briefly activating and expanding Staged Changes.
- Preserve deliberately expanded groups and unsaved editors, without adding a navigation delay or changing mouse timing.

## [1.2.90] — preview a held mouse range

- Open each newly selected range endpoint in the main editor while a stage-ready mouse hold is extended or contracted with the wheel.
- Restore the exact file, diff, cursor selection and viewport from before batch selection when the adjacent cancel chord is pressed. The later release remains inert.
- Keep the live range through VS Code's delayed Git preview and decoration updates. Release still stages the selected files as one batch, advances past them and records one exact Undo transaction.

## [1.2.89] — stop held keyboard staging from repeating

- Treat one continuous Stage-and-Next/Previous keyboard hold as one action, so macOS key repeat cannot stage and advance through several files.
- Allow the next physical press immediately after release, with no debounce on normal keyboard use.
- Keep mouse F18/F19 staging, command-palette calls and rapid separate mouse presses on their existing unthrottled path.

## [1.2.88] — undo through the live adjacent chord

- Apply the adjacent-cell rule to the bare F16 that Agentic Mouse's live Karabiner rules actually emit between the source-tagged F14 and F15: before stage-ready it cancels the hold and performs the exact Undo; after stage-ready it cancels only the pending stage.
- Keep a release-only hold alive through its short-release registration even when button-down captured no unstaged review item, so a quick chord on a just-staged file still undoes instead of being dropped as stale input.
- Return the chord to Undo when readiness could not light a stage-ready decoration. Short navigation, long staging, range selection, the inert later release and the three-entry Undo cap are unchanged.

## [1.2.87] — restore quick adjacent Undo

- Press the adjacent mouse cell before the 200 ms stage-ready threshold to cancel the unfinished hold and Undo the previous stage.
- Press the same adjacent cell after stage-ready to cancel only the pending stage selection and preserve earlier Undo history.
- Keep normal short navigation, long staging, range selection and stale-cancel protection unchanged.

## [1.2.86] — stage a held mouse range

- After a mouse hold becomes ready to stage, use each wheel step to expand or contract a contiguous file selection above or below the held file.
- Stage the selected files together on release, then advance past the selected range. Keep short presses, single-file holds and adjacent cancellation unchanged.
- Save the complete batch as one exact Undo transaction. One Undo restores every file in the batch while preserving older staged work and the three-transaction history limit.

## [1.2.85] — make adjacent mouse cancellation atomic

- Give each mouse a source-tagged F16 cancel chord so holding 8+7 or 5+4 cancels the active review gesture as one command.
- Consume a late source-tagged cancel without turning it into an unrelated staging Undo. Keep bare F16 exact Undo unchanged.
- Preserve the 200 ms release-only hold behavior: short release navigates once and long release stages then advances once.

## [1.2.84] — decide mouse holds on release

- Keep the review file, cursor and viewport still while Next or Previous is held. A short button-up navigates once; a long button-up stages the current change and advances once.
- Preserve the previous button-down navigation and exact-view restoration system behind an application-scoped experimental setting that is off by default.
- Use the existing release boundary so the adjacent cancel chord can consume a short release without moving the review or invoking ordinary Undo.

## [1.2.83] — deliver the delayed mouse-hold restore

- Match Razer's safe Command+Shift readiness transport so the hold signal reaches Better Git without passing through VoiceInk's Control+Shift+Option shortcut.
- Pair with Agentic Mouse's corrected 200 ms hold threshold, which now emits readiness after changing the internal hold state instead of suppressing the same event.

## [1.2.82] — cancel active mouse holds and expose their trace

- Treat the Agentic Mouse exact-Undo action as a hold cancel while Next/Previous is still pressed: restore the exact pre-press view, preserve the Git index, and consume the later release. Keep ordinary exact Undo unchanged when no hold is active.
- Log source-tagged button-down, readiness, clear, cancel, release, staging and ignored-event reasons in a persistent Better Git log output channel. Add an off-by-default notification switch for temporarily showing each phase in VS Code.
- Make the current-hunk overview-ruler marker opaque bright yellow in dark themes and purple in light themes so it stands out clearly from native red/green diff marks.

## [1.2.81] — highlight the current hunk in the overview ruler

- Overlay the hunk selected by Better Git with the theme's orange/yellow find-match colour in the editor overview ruler, while leaving every other change red or green.
- Move the marker with Next/Previous navigation, span the complete selected hunk, follow cross-file navigation, and clear it when review ends or the user moves the cursor manually.
- Compute the marker asynchronously and coalesce rapid refreshes so painting it does not delay navigation.

## [1.2.80] — exact mouse-hold view restoration

- Restore the exact tab, cursor selection and scroll position captured before a mouse Next/Previous press when its hold becomes ready to stage.
- Keep immediate short-press navigation and release-to-stage unchanged. Restoration waits in the existing navigation queue instead of using an opposite navigation guess or a fixed delay.

## [1.2.79] — optional return to the originating app

- Add an off-by-default macOS setting to return focus after a Worktree link opens Source Control.
- Include the configured app in copied links and accept another app through returnTo metadata. Links without metadata can use a configured fallback.
- Keep failed opens, invalid destinations, ordinary commands and newer unrelated app selections from triggering a return.

## 1.2.78 — 2026-09-14

- At the mouse hold threshold, run one navigation step in the opposite direction. Keep the original file receipt for release staging.
- Ignore duplicate readiness signals and skip reversal when the initial navigation did not move.

## 1.2.77 — 2026-09-14

- Restore the original file, selection and scroll position when a mouse navigation press reaches the stage-hold threshold. Release still stages the original file and advances.
- Keep quick presses immediate and prevent cancelled or superseded holds from rewinding later navigation.

## [1.2.74] — allow more time before worktree collapse

- Increase the Worktree-link presentation wait from 150 ms to 500 ms before collapsing Staged Changes.
- Cover a larger native Source Control tree with 331 staged and 395 unstaged entries.

## [1.2.73] — settle Source Control before worktree collapse

- Allow VS Code’s pending Source Control update to arrive before collapsing the linked worktree’s Staged Changes group. Keep this presentation wait confined to opening a worktree.
- Add opt-in native checks for first and repeated opens, switching repositories, a hidden Source Control view, staging readiness, rapid stages and three Undos.

## [1.2.72] — return to Codex after a Worktree link

- Support `returnTo=codex` on Worktree links. On macOS, return the already-running Codex app to the front after the worktree opens, so Chrome's redirect does not cover it.
- Leave focus alone when an unrelated app is active, Codex is not running, or opening the worktree fails. Ordinary worktree commands and copied links keep their existing behaviour.

## [1.2.71] — collapse Staged Changes when opening a Worktree link

- Collapse the selected worktree's Staged Changes group and the other repositories while revealing the first unstaged working file.
- Prepare the target before the recursive collapse so its groups are available on first use as well as repeated clicks. Keep staging, Undo and the manual collapse button independent of this preparation.

## [1.2.70] — collapse other worktrees when opening a link

- Reuse the manual collapse button when a Worktree link opens an unstaged working file, then reveal that file in the selected repository.
- Keep this action independent of startup automation and preserve existing expansion when Auto Reveal is off or the target uses a staged/deleted Git-only editor.

## [1.2.69] — start Worktree links at the top unstaged change

- Choose the first unstaged file using the same list/tree order as review navigation, including root files, numbered names, new files, and deletions.
- Keep Stage and Next/Previous in that same sequence after opening the link.

## [1.2.68] — keep stage-and-advance releases in order

- Prefer unstaged deletions and merge conflicts over already-staged files when opening a Worktree link.
- Queue Stage and Next/Previous with change navigation so rapid mouse releases each stage the next file, including after opening a Worktree link.
- Keep an in-progress stage tied to its original file and cancel its pending navigation when you switch tabs or worktrees. Stop queued releases when the final unstaged file closes, preserving other open editors.
- Continue advancing after a successful stage if an Undo snapshot cannot be saved; show the warning without waiting for it to be dismissed.
- Extend real-host and manual URI coverage through hold feedback, staging, fire movement, rapid releases, and exact Undo.

## [1.2.67] — open worktrees from links

- Add a Better Git URI handler and command to open a specific local worktree in Source Control, including worktrees outside the workspace.
- Open a change to use VS Code’s automatic expansion and reveal while preserving other repositories and workspace folders. Explain the clean-worktree and disabled-Auto-Reveal cases.
- Add a repository-header action to copy the link. Decode paths once and wait for the target repository’s first Git scan.

## [1.2.66] — preserve Git’s unchanged-file cache after Undo

- Preserve cached file metadata when Undo restores the index, avoiding unnecessary content checks across unchanged files during the following Git refresh. Exact index restoration, later working edits, and the three-entry history limit remain intact.

## [1.2.65] — keep the latest three Undo entries

- Limit the shared stage/index Undo history to the latest three transitions across repositories.
- Compact saved histories from older versions on first access, preserving exact restore checks and cross-window safety metadata. Unchanged reads and Git notifications do not rewrite the history.

## [1.2.64] — abandon stale navigation after a review change

- Make the default developer test command non-GUI, with a short E2E smoke set and opt-in exhaustive coverage. Route macOS E2Es to the Mini and refuse MacBook launches before builds or fixture creation.
- Cancel queued change-navigation presses when the selected tab/group changes, the user moves the caret, or the displayed document changes. Delayed Git reads cannot resume an old burst after switching away and back.
- Keep normal rapid presses serialized, including intentional file rollover. Check ownership again before delayed caret placement and backward landing.
- Resolve duplicated plain-file editors by the active editor group, so Next and Previous do not move another visible copy of the same file. Preserve diff editors that omit their public group number when the editor is unambiguous.
- Add heavy-burst, interrupted-diff, and split-editor regression tests, plus a 50-shortcut Computer Use stress mode.

## [1.2.63] — select the file restored by Undo

- Open the restored working-tree file after Undo, including stages made with VS Code's own stage button. Partially staged files reopen their unstaged diff, and repeated Undo follows the history back through the correct files.
- Keep keyboard focus in Source Control so consecutive Cmd+Z presses continue undoing stages. Allow VS Code's batched sidebar update to arrive before opening the restored file so automatic selection can find its new row.
- Resolve external multi-file stages from the saved index trees. Keep the current affected file when possible; otherwise select the first restored change in the Source Control sort order.
- Read restored deletions from the index, including newly added files that never existed in a commit. Undo never recreates the deleted working file.

## [1.2.62] — show when a mouse hold is ready to stage

- Change the current-file fire badge to 💥💥 when Agentic Mouse reports a ready hold. The tooltip says “Release to stage”; no file is staged until release.
- Restore the configured badge on release, Undo, or a review/focus change. Corsair and Razer hold signals are independent, and an empty badge setting stays disabled.

## [1.2.61] — keep nearby change navigation steady

- **Stop the upward-then-downward scroll bounce during rapid Next.** After reviewing a tall change, selecting a nearby added/replaced change that is already fully visible now moves only the caret instead of letting VS Code recenter the viewport. Previous uses the same steady hand-off.
- **Keep native navigation where it is needed.** Deleted-only stops are not skipped, Ignore Trim Whitespace is respected, and unsaved editor changes remain under VS Code's native navigation. Off-screen changes and file rollover keep their existing behavior.
- **Cover the real input path.** New regression tests reproduce native backward recentering and guard the hand-off; the isolated Computer Use harness also checks rapid mouse-shortcut Next/Previous input.

## [1.2.60] — late mouse staging keeps the original file

- **Stage the file reviewed before navigation.** Agentic Mouse's one-second follow-up stages the captured origin, even when Next or Previous has already displayed another file.
- **Avoid an extra jump.** If navigation already crossed files, keep that destination open. Within-file navigation still stages and advances normally.
- **Keep each gesture exact.** Corsair and Razer origins are independent, consumed once, and expire after one second of input time. An unavailable origin never substitutes the current file. Existing keyboard shortcuts and held staging chords are unchanged.

## [1.2.59] — safer undo and review edge cases

- **Keep undo history consistent across windows.** Shared repository baselines and atomic receipt consumption prevent delayed windows from duplicating stages or recording another window's Undo as a redo. The persistent 100-entry limit is unchanged.
- **Protect newer staged work during Undo.** Undo now owns Git's index lock before rechecking and atomically restoring the index; a competing writer cannot be overwritten after a retry. New receipts also detect HEAD commit changes even when the committed files are identical.
- **Do not stage unseen notebook edits.** Stage & Next recognizes an already-staged notebook comparison and leaves later working-copy edits unstaged.
- **Prevent duplicate AI commit-message generation.** A repository is reserved before diff collection or provider selection, including while a replacement confirmation is open.
- **Keep tall-hunk navigation working for spaces and non-ASCII filenames.** Git's quoted paths are decoded correctly, and added file contents cannot be mistaken for diff headers.

## [1.2.58] — repeatable stage undo history

- **Made repeated Source Control Undo work as a real LIFO history.** Each `Cmd+Z` / `Ctrl+Z` now restores and removes one exact stage/index transition, then exposes the previous entry instead of deleting all undo state after the first press.
- **Kept up to 100 undo entries across windows and extension-host restarts.** The previous single receipt migrates into the new bounded history automatically. Atomic writes, a cross-window lock, and transition deduplication prevent concurrent VS Code windows from losing or duplicating entries.
- **Preserved the existing fail-closed safety boundary.** Every entry still requires the exact recorded `HEAD` and post-stage index tree. A commit, checkout, reset, or unexpected index change discards only that repository's invalid history while leaving other worktrees' valid entries intact.
- **Serialized rapid repeated Undo.** Fast key repeats and mouse presses consume one entry each instead of racing on the same latest receipt.

## [1.2.57] — fire badge follows image and non-text review tabs

- **Fixed modified images showing Git's `M` without Better Git's 🔥🔥 current-review badge.** VS Code 1.135 opens a PNG comparison with an active tab whose public `input` is absent, so the old `TabInputCustom`-only image handling could not identify the file.
- **Unified review-file detection across every editor shape Better Git supports.** Text diffs, plain added/deleted files, merge editors, custom/binary editors, notebook diffs, and opaque file-backed image/media comparisons now feed the same async resolver used by the badge, navigation, staging, repository selection, and open verification.
- **Made async badge movement race-safe and clipboard-safe.** Rapid tab switches coalesce to the final active file, and the opaque-tab path fallback restores the prior clipboard without overwriting a newer user copy.
- **Added a real VS Code status matrix.** Modified, staged-modified, untracked, staged-new, deleted, staged-deleted, and renamed images; modified notebooks; clipboard preservation; and rapid image-to-text switching are now required to show the correct 🔥🔥 badge.

## [1.2.56] — immediate Cmd-Z waits for the latest stage receipt

- **Removed the race between staging and Undo.** Cmd-Z now reads its receipt through the index observer's serialized queue, so every already-notified Git-index transition finishes saving before Undo decides what to restore.
- **Kept the fix deterministic.** The barrier uses the observer's existing operation order; it adds no delay, polling interval, retry window, or focus-dependent guess.
- **Preserved exact fail-closed restoration.** Undo still requires matching `HEAD` and index trees, restores the captured previous index exactly, clears the one-shot receipt, and never creates a redo entry.

## [1.2.55] — Cmd-Z undoes staging from Source Control

- **Made the Source Control Changes list's unused Undo shortcut useful.** `Cmd+Z` on macOS and `Ctrl+Z` on Windows/Linux now invoke Better Git's exact, fail-closed undo of the latest stage/index transition while that list has focus.
- **Preserved ordinary editing undo.** The binding is disabled in every text input, including editors and the Source Control commit-message box, so their existing Undo behavior is unchanged.
- **Kept every existing index-safety boundary.** Undo still requires the saved `HEAD` and current index tree to match the latest receipt before restoring the exact previous index, including partial staging.

## [1.2.54] — plain merge conflicts navigate like normal changes

- **Made the ordinary Source Control conflict view keyboard-navigable.** With the detailed Merge Editor disabled, Next and Previous now move between complete conflict-marker blocks in the plain working-file editor instead of immediately skipping to another file.
- **Kept conflict review in the normal file sequence.** Reaching the final or first conflict rolls into the adjacent changed file, and entering another plain conflict lands on its first or last block in the matching direction—even while Source Control retains focus.
- **Restored the full Better Git VS Code identity.** The current Marketplace subtitle and package keywords no longer use the mistaken agentic branding; the extension, repository, namespace, and canonical project path remain Better Git VS Code.

## [1.2.53] — Undo Stage follows every staging route

- **Made Undo Stage independent of the staging button.** Better Git now observes exact Git-index tree transitions, so F16 can undo a stage performed through Better Git, VS Code's keyboard or Source Control UI, another mouse control, or `git add`.
- **Kept the operation exact and fail-closed.** Each receipt records `HEAD` plus the before/after index trees; a later index transition becomes the new undo target, while a commit, checkout, reset, conflicting index, or stale receipt is refused without changing the index.
- **Prevented the undo from becoming a redo.** Better Git suppresses its own `read-tree` transition while refreshing vscode.git, updates the observer baseline, and never creates a second receipt from the restore itself.

## [1.2.52] — Stage + Next survives brief Git locks and VS Code restarts

- **Fixed Stage + Next failing silently when another Git operation briefly owns `index.lock`.** Better Git now retries only that exact transient lock condition for a short, bounded window, never deletes the lock, and reports a clear error if Git remains busy.
- **Persisted the exact undo receipt outside the extension host.** F16 can still undo the latest successful Stage + Next after a VS Code window or extension-host restart.
- **Kept undo fail-closed.** The receipt records the exact before/after index tree IDs; F16 restores the before tree only while the current index still equals the recorded after tree and refuses after any intervening staging change.

## [1.2.51] — exact fail-closed undo for Stage + Next

- **Added `Undo the latest Stage + Next action`.** It restores the exact Git index tree from immediately before the latest Better Git Stage + Next, including a file's previous partial-staging state.
- **The undo refuses after any later index change.** Staging through VS Code, Git, another Better Git action, or another tool cannot be silently removed by the new command.
- **Added the Agentic Mouse F16 route.** A rapid double press can invoke the exact undo while the existing F18 single press remains Stage + Next.

## [1.2.50] — keyboard navigation cannot inherit mouse direction

- **Removed the remaining Dvorak-only keyboard defaults from Smart Forward and Smart Back.** Those commands are intentionally direction-flipped for the G502 thumb buttons and must never own ordinary keyboard keys.
- **Fixed the misleading reversal after switching macOS from Dvorak to British while Better Git's static Dvorak setting was still enabled.** The visible `Option+>` / `Option+<` keys can no longer fall into mouse navigation; British mode uses only the canonical `>` / `<` and `Z` / `X` bindings.
- **Mouse behavior is unchanged.** User-configured F13/F17 continue to invoke Smart Back/Forward with the established thumb-button directions; only shipped keyboard shortcuts were removed.
- **The Command Palette titles now state the actual mouse behavior:** Smart Back goes to the next review change and Smart Forward goes to the previous review change.

## [1.2.49] — consistent left/right navigation direction

- **Fixed the new physical Z/X pair being directionally reversed:** physical Z is now Previous and physical X is Next, matching the established right-hand rule where the left key (`<`) is Previous and the right key (`>`) is Next.
- **QWERTY now contributes `Alt+Z` / `Alt+X` for Previous / Next; Dvorak contributes `Alt+;` / `Alt+Q` for Previous / Next.** Shift adds the matching Stage-and-Previous / Stage-and-Next actions.
- **The Dvorak `Alt+Q` collision remains safe:** physical X now owns `Alt+Q` for Next when Left/Both is active, while Revert-and-Save remains disabled on that chord. Right-only keeps the Revert shortcut.
- **Removed the temporary user-level Dvorak bindings used during diagnosis,** so the installed extension is the sole owner of the hand/layout mapping and future releases cannot be masked by stale overrides.

## [1.2.48] — adjacent Z/X left-hand navigation

- **The left-hand pair is now physical `Z` / `X`:** Option+Z goes to the next change and Option+X goes to the previous change, with Shift adding Stage-and-Advance. Both hands remain enabled by default.
- **Dvorak uses the characters VS Code actually dispatches:** physical Z / X is contributed as `Alt+;` / `Alt+Q`; QWERTY uses `Alt+Z` / `Alt+X`. Both are ordinary non-composing keys, avoiding the dead-key failure of Option+backtick while keeping the pair adjacent.
- **The existing Dvorak `Alt+Q` Revert-and-Save collision is handled explicitly:** when Dvorak and Left/Both are active, physical X owns `Alt+Q` for Previous and the revert default is disabled. Dvorak Right-only and every QWERTY hand setting retain `Alt+Q` for Revert-and-Save.
- **Regression coverage pins the full 16-binding hand/layout matrix and the mutually exclusive Revert when-clause,** so physical X can never silently invoke a revert while it is configured for navigation.

## [1.2.47] — reliable left-hand navigation on macOS Dvorak

- **The left-hand pair is now physical `Z` / `1`:** Option+Z goes to the next change and Option+1 goes to the previous change, with Shift adding Stage-and-Advance. The adjacent `1` key replaces tilde because macOS consumes Option+backtick as grave-accent composition inside text editors before VS Code can run a shortcut.
- **Dvorak now uses the characters VS Code actually dispatches:** physical Z is contributed as `Alt+;` while physical 1 remains `Alt+1`. VS Code deliberately forces `Dvorak - QWERTY Cmd` through its key-code fallback, where the v1.2.46 `[KeyZ]` scan-code binding could never match the live `Alt+;` event.
- **Both hands remain enabled by default.** The established right-hand QWERTY `Alt+.` / `Alt+,` and Dvorak `Alt+V` / `Alt+W` pair is unchanged, as are explicit `left` and `right` choices.
- **Regression coverage rejects printable scan-code navigation bindings.** The exact QWERTY/Dvorak matrix is pinned as character bindings so a manifest-only scan-code test cannot repeat v1.2.46's false pass.

## [1.2.46] — physical left-hand keys avoid Dvorak dead-key composition

> **Superseded by v1.2.47:** live VS Code 1.129 troubleshooting proved that these scan-code bindings do not work reliably. `Dvorak - QWERTY Cmd` is forced through key-code dispatch, and text inputs still turn Option+backtick into `KeyInComposition` before shortcut resolution.

- **The left-hand pair now binds VS Code physical scan codes:** `Alt+[KeyZ]` for Next and `Alt+[Backquote]` for Previous, with matching Shift stage-and-advance variants. The physical keys stay fixed across QWERTY and Dvorak without character remapping.
- **Fixed Option + physical tilde inserting a backtick and breaking subsequent shortcuts under Dvorak.** macOS treats that chord as a dead-key composition, so the old character binding was not reliably dispatched; the editor then consumed later Option presses as text. The scan-code binding intercepts the physical chord instead.
- **The established right-hand pair is unchanged.** QWERTY still uses `Alt+.` / `Alt+,`, Dvorak still uses `Alt+V` / `Alt+W`, and `navigationHands` still defaults to `both`.

## [1.2.45] — both navigation hands by default

- **Both physical navigation pairs are now enabled by default.** New installs can use either the right-hand `>` / `<` pair or the left-hand `Z` / tilde pair without changing Settings; existing explicit `right` or `left` choices remain respected.
- **The README and Settings description state the QWERTY tradeoff clearly.** Because `Alt+Z` now belongs to Better Git by default, choose `navigationHands: "right"` to restore VS Code's built-in Toggle Word Wrap shortcut.
- **Dvorak behavior is unchanged.** Both still maps the physical left pair to `Option+;` / `Option+backtick` and the physical right pair to `Option+V` / `Option+W`.

## [1.2.44] — left- or right-hand change navigation

- **Added a navigation-hand setting with Right, Left, and Both choices.** The existing physical `>` / `<` shortcuts remain the default. Left adds physical `Z` for Next Change and the tilde/backtick key for Previous Change; Both keeps both pairs active so either hand can navigate.
- **Dvorak mode follows the same physical keys.** On Dvorak, the left-hand pair resolves to `Option+;` for Next and `Option+backtick` for Previous, while the established right-hand `Option+V` / `Option+W` pair remains unchanged.
- **Stage-and-advance mirrors every enabled pair.** Adding Shift to either hand's shortcuts stages the current file and advances in the corresponding direction. Left and Both are opt-in because `Option+Z` takes over VS Code's Toggle Word Wrap shortcut while enabled.

## [1.2.43] — last-staged badge follows its worktree

- **Fixed the persistent `Staged: …` status-bar badge sometimes failing to reopen the file after review moved to another worktree.** The click now resolves the Git repository from the remembered staged file instead of whichever repository owns the currently active tab.
- **The staged diff remains available even when the working file is gone.** A staged-new file that is subsequently removed from disk now reopens from its index blob rather than falling into a raw-file open that can silently fail.
- **Added the exact multi-worktree edge case to the real-host suite.** It stages a new file in one linked worktree, removes its working copy, switches the active diff to the primary worktree, and requires the badge to reopen the original worktree's staged index diff.

## [1.2.42] — one-click Source Control collapse

- **Added a Collapse All button beside Better Git's AI sparkle in Git Source Control headers.** It invokes the existing manual collapse command, folding every worktree / repository section without opening the Command Palette.
- **The safe behavior is unchanged.** The button dispatches the same one-shot VS Code collapse used by the Command Palette action; it does not restore row-walking, retries, or automatic tree manipulation.

## [1.2.41] — provider selection survives hot updates

- **Fixed provider setup failing immediately after an automatic extension update.** VS Code can restart the extension host for newly installed code while its existing window still has the old configuration registry, so v1.2.40's new provider setting could be rejected as unregistered until a full window reload.
- **The selected Codex or Claude Code provider now belongs to Better Git's extension state.** First-use setup and **Better Git: Change Commit Message AI Provider** read and write the same global state directly, so they do not depend on VS Code re-registering a new setting in an already-running window.
- **Executable paths remain ordinary settings.** Only the setup-flow choice moved; the existing Codex and Claude executable overrides are unchanged.

## [1.2.40] — choose Codex or Claude for commit messages

- **Commit-message generation now supports Codex and Claude Code.** The first click detects the locally installed CLIs, asks which signed-in account to use instead of silently choosing one, and saves that provider globally. **Better Git: Change Commit Message AI Provider** switches it later.
- **Fast effort is explicit and deterministic.** Codex runs with `model_reasoning_effort="none"` and Claude with `--effort low`; both receive the same bounded staged-first change context and schema-validated output contract.
- **Claude keeps the existing privacy boundary.** It runs from an empty temporary workspace with tools, settings sources, and session persistence disabled. Cancellation, untracked-symbolic-link protection, no automatic commit, and edited-input overwrite protection remain shared across both providers.

## [1.2.39] — Codex commit messages without Copilot

- **Added Generate Commit Message with Codex to Source Control.** The sparkle in each Git repository header and the Commit dropdown use the already-signed-in Codex CLI, so no GitHub Copilot subscription or separate OpenAI API key is required.
- **The selected repository is always explicit.** If anything is staged, only the staged diff is sent; otherwise the working-tree diff and untracked files are used. The generated text fills that repository's commit-message box and never commits automatically.
- **Codex runs ephemerally and read-only.** Better Git passes only bounded change context, requests schema-validated output, keeps project/user instructions out of the generation prompt, supports cancellation, and leaves an edited commit-message box untouched unless the user confirms replacement.
- VS Code reserves the literal right-of-input `scm/inputBox` slot for proposed-API extensions such as bundled Copilot. Better Git uses supported Marketplace surfaces beside it rather than patching VS Code or colliding with Copilot's command.

## [1.2.38] — Previous leaves the file at the first change

- **Fixed Previous Change looping back to the bottom of the same file from its first change.** VS Code can implement an exhausted Previous by wrapping downward to a later change in the current diff. The large-replacement fallback introduced in v1.2.35 mistook that wrong-direction move for a no-op and consumed it as another within-file step.
- **Outer-replacement rescue now runs only after a genuine no-op.** Opposite-direction wraps fall through to the adjacent changed file in both directions, while the unread large-replacement protection remains active when VS Code truly does not move.
- **Added the exact intermittent edge case to the real-host suite.** The copied AIMVS `profile-pic.service.ts` fixture first proves native Previous wraps downward, then requires Better Git Previous to open the preceding changed file.

## [1.2.37] — ten lines by default

- **Tall-hunk and large-replacement steps now move exactly ten logical lines by default.** `better-git-vscode.hunkStagingLineStep` remains fully configurable: any positive value is an exact custom step, while explicit `0` keeps viewport-minus-overlap auto mode.
- **The runtime fallback, manifest, docs, and real-host regression agree on the new default.** The copied AIMVS `profile-pic.service.ts` case now requires default +10, then custom +7 and mirrored -7, without leaving the file or accepting VS Code's native L53→L149 skip.

## [1.2.36] — add worktrees without replacing the workspace

- **Added `Add Worktree to Workspace` to linked-worktree header menus.** Unlike VS Code's built-in `Open Worktree in Current Window`, it appends the clicked worktree to Explorer and preserves every folder already in the current workspace.
- **Added `Open & Reveal File in Explorer` to changed-file Source Control menus.** It targets the clicked row, opens the editable file, and automatically adds that worktree when Explorer does not contain it.
- **Corrected the Shift+Cmd+E Source Control-focus contract.** `isInDiffEditor` becomes false while Source Control owns keyboard focus, so a split custom binding can fall through to VS Code's non-worktree-aware reveal command even with a diff visibly active. Worktree-aware reveal bindings must invoke Better Git unconditionally; Ethan's live binding now does.
- **Expanded real-host coverage.** The regressions require selected-row reveal to prefer its menu argument over a stale editor and require header-add to preserve all existing multi-root workspace folders.

## [1.2.35] — step through the whole replacement

- **Fixed large replacements skipping unread code even after the rendered-endpoint fix.** Git's unified diff could contain several short added-line runs inside one broad `@@` group, while VS Code treated the same visual replacement differently. Better Git measured only the small current run, then accepted an enormous native jump or cross-file rollover while the broader replacement still continued off-screen.
- **Navigation now retains both geometries.** Nearby native change stops remain native, but a broader group with an unread far edge owns the press before an oversized jump and after a native no-op. It reuses the exact caret-owned edge contract in both directions, so there is no overshoot-and-return flicker and no premature file change.
- **Tall-hunk steps now default to exactly five logical lines and remain fully configurable.** Any positive `hunkStagingLineStep` is an exact custom step; explicit `0` preserves viewport-minus-overlap auto mode.
- **The regression uses a byte-for-byte copy of the reported AIMVS `profile-pic.service.ts` before/after change.** In the real VS Code host, native navigation reproduces L53→L149; Better Git instead moves +5 by default, then +7 and -7 under a custom setting while staying in the same file. Full real-host coverage is now 39/39.

## [1.2.34] — detect what the hunk actually shows

- **Fixed a hunk near the bottom of the editor skipping ahead while unread lines were still off-screen.** Auto tall-hunk detection no longer compares the hunk's line count with the whole viewport's logical line span; that could call a 31-line hunk a fit in a 33-line viewport even when the previous hunk left only seven of those lines visible.
- **Auto mode now checks the rendered hunk endpoints.** A newly reached hunk whose final visual position is hidden is lifted into view on that same navigation press. If zoom, wrapping, sticky context, or diff alignment still leaves a tail off-screen, later Next/Previous presses stay inside the hunk until its exact edge has been presented.
- **Added a real viewport-boundary regression.** The isolated Extension Development Host sizes a hunk below the raw viewport line count, strands it at the bottom, and proves Better Git presents or steps through its hidden tail before changing files.

## [1.2.33] — keep manual collapse available

- **Restored the Command Palette collapse independently of automation.** **Better Git: Collapse all worktree / repository sections in Source Control** is always visible and enabled again, even while experimental Source Control startup behavior is off.
- **Kept startup behavior inert by default.** With `experimentalScmTreeStateManagement` off, activation still performs no Source Control reveal, focus, selection, traversal, or collapse. Only an explicit manual invocation dispatches the safe one-shot `workbench.view.scm` plus `workbench.scm.action.collapseAllRepositories` pair.
- **Added a manual-versus-automatic regression.** The eight-repository, two-launch MacBook-display test now waits beyond the old loop interval with an empty startup trace, invokes the manual command while both automatic settings are off, and requires exactly one built-in collapse pair with no `list.*` commands.

## [1.2.32] — restore the index.html browser action

- **Fixed the missing Source Control action.** VS Code does not provide `resourceFilename` or `resourceScheme` in an SCM resource menu's context-key overlay, so v1.2.28-v1.2.31's precise-looking `when` clause evaluated false for every changed file. The SCM contribution now uses the provider key VS Code actually exposes, while the existing command handler still refuses every non-local/non-`index.html` URI.
- **Added the action to Explorer as well.** Right-clicking any local `index.html` now offers **Open index.html in System Browser** even when the file is unchanged; Explorer does expose the filename and scheme keys, so other Explorer files remain uncluttered.
- **Replaced manifest-only confidence with a native-menu regression.** The isolated test opens real Source Control and Explorer context menus, reads the native menu items, verifies the exact VS Code PID/window is on the MacBook's Built-in Retina Display, and closes only that test window.

## [1.2.31] — Source Control tree automation off by default

- **Turned every Better Git Source Control show/hide path off by default.** With `better-git-vscode.experimentalScmTreeStateManagement` left off, activation performs no SCM-state read, discovery timer, view reveal/focus, row selection/walk, or expand/collapse command. The rest of Better Git remains active.
- **Withdrew v1.2.30's automatic exact-state restorer.** Its generic `list.*` traversal became quadratic with many worktrees and could visibly select or operate on Source Control Graph instead of the Changes tree. VS Code still exposes no reliable per-repository/group node API, so shipping that behavior as a broken experiment would not be safe.
- **Kept only a narrow double-opt-in collapse experiment.** Enabling the master switch exposes the manual collapse command; also enabling `collapseWorktreesOnStartup` waits for 2+ repositories to settle, then dispatches `workbench.view.scm` and VS Code's built-in `workbench.scm.action.collapseAllRepositories` exactly once. There are no retries, repository-open listeners, or row-driving commands.
- **Expanded the restart regression to eight repositories/worktrees and three modes.** Across two Extension Development Host launches it proves master-off and enabled-with-collapse-off traces remain empty beyond the old loop interval, while double-opt-in collapse emits exactly the two allowed commands once. Exact-window screenshots and placement checks keep every test window on the MacBook's `Built-in Retina Display` and close only that isolated window.

## [1.2.30] — preserve Source Control expansion state

- **Worktrees, repositories, Changes groups, and Staged Changes groups now reopen exactly as you left them.** Better Git no longer overwrites VS Code's saved tree with its old default-on collapse, and it repairs the current VS Code restart regression that otherwise reopens saved-collapsed repositories and groups.
- `better-git-vscode.collapseWorktreesOnStartup` is now **off by default**. Existing explicit `true` overrides still opt into the legacy collapse-all behavior, and the manual **Collapse all worktree / repository sections in Source Control** command remains available.
- Added a two-launch isolated Extension Development Host regression. It seeds one repository open and one closed plus independently mixed nested group state, exits, relaunches the same workspace/profile, and compares the exact saved expanded-node set after Better Git's restoration.

## [1.2.29] — Copy Worktree Name at the top

- **Moved Copy Worktree Name to the top of the worktree-header right-click menu.** It now appears before VS Code's built-in Git repository actions, keeping this frequent clipboard action immediately reachable.
- Pinned the top-menu contribution order in the real Extension Development Host manifest regression test.

## [1.2.28] — Source Control context-menu shortcuts

- **Open changed `index.html` files in the system browser.** Right-click a local `index.html` in Source Control and choose **Open index.html in System Browser**. This folds the previously separate `ethansk.open-index-in-system-browser` helper into Better Git VS Code and keeps the action hidden for every other filename.
- **Copy a linked worktree's name from its repository header.** Right-click a worktree header in Source Control and choose **Copy Worktree Name**. It silently copies the worktree root folder name, matching VS Code's built-in clipboard actions and keeping the frequent action fast.
- Added real Extension Development Host coverage for both manifest contributions, both runtime command registrations, and the worktree-name clipboard result.

## [1.2.27] — Better Git VS Code

- **Restored the original Better Git VS Code identity everywhere.** The Marketplace identifier remains `EthanSK.better-git-vscode`, command and setting IDs remain `better-git-vscode.*`, and the repository, documentation, runtime strings, test fixtures, and active personal shortcuts all use the established name again.
- **Kept the refreshed Marketplace presentation.** The clearer README structure, SCM category, AI-review keywords, contributor guide, and navigation behavior documentation are also retained.
- **The temporary alternate Marketplace identity was withdrawn.** Microsoft’s pending request to deprecate the established listing was cancelled before it could be applied; the original listing remains the maintained update path for existing users.
- **Review behavior is unchanged from v1.2.26.** The caret-owned navigation contract, exact final-edge presentation, reversible stepping, restart collapse behavior, and all 35 real Extension Development Host regressions remain intact.

## [1.2.26] (ethansk fork) — stable caret-owned navigation and restart collapse

- **Removed the visible overshoot-and-return in new files and large diff hunks.** The v1.2.22 workaround forced an off-screen reveal and then returned to the requested line. It looked “jumpy jumpy,” and it mistook a legitimate unchanged viewport (caused by VS Code's sticky/cursor-surrounding context) for a dropped scroll.
- **New-file and tall-hunk stepping now share one symmetric caret-owned contract.** Every press advances from the current caret by the configured logical step, a final partial press lands on the exact file/hunk edge, and only a later press changes hunk or file. Previous always reverses from the current caret; it never resets to the bottom.
- **Wrapped final lines are fully presented before rollover.** With word wrap enabled, the last visual segment—not merely the first visible segment of the same logical line—must appear before navigation can leave the file/hunk. Unwrapped long lines retain column 0 and are not horizontally yanked.
- **Backward cross-file entry now lands tall diffs at the last hunk's exact bottom.** Normal Previous, no-context Previous, and stage-and-Previous use the same landing helper, so the next Previous reviews upward instead of skipping the hunk.
- **Repository/worktree headers collapse after window reloads and extension-host restarts by default.** Startup now uses the same plain collapse-all behavior as the manual command. It no longer re-expands the primary through `scm.autoReveal` or opens a preview file as a side effect. VS Code still provides no public API for persisting individual repository header states.
- Expanded the real Extension Development Host suite to 35 tests: sticky-context one-line steps, rapid input, direction reversal, full forward/backward boundaries, wrapped variable-length hunks, wrapped final segments, partially staged phantom-hunk protection, stage-and-Previous landing, renderer-event monotonicity, and final-edge-before-rollover ordering.

## [1.2.25] (ethansk fork) — always present new-file edges before rollover

- **Fixed: new/untracked-file navigation changed files as soon as EOF or line 1 merely entered the viewport.** The cursor could still be several steps away, so Next skipped the final remaining lines and Previous unexpectedly opened the prior file at its bottom.
- New-file stepping now follows one symmetric contract from the current cursor: move by exactly the configured logical-line jump, clamp a final partial step to the last line or line 1, visibly present that edge, and only let the following press change files.
- The final downward step uses an EOF-safe bottom reveal instead of an impossible near-EOF `AtTop` placement. It waits for the exact editor to publish EOF before a rapid queued second press can roll over. Reversing direction always continues from the current caret.
- Added real Extension Development Host regressions for short files, EOF already visible, file start already visible, reversing from EOF, and rapid rollover with heavily wrapped EOF lines. Full suite: 28/28 passing.

## [1.2.24] (ethansk fork) — reliable wrapped untracked-file stepping

- **Fixed: Option+`>` could step once and then stop in a new/untracked file, while Option+`<` became irregular.** Wrapped TypeScript editors with sticky context do not always report the exact logical line requested with `revealRange(AtTop)`. The v1.2.22 fallback treated that reported viewport top as the next five-line anchor, causing shifted +7/-3 steps, stale repeated targets, and extra retry flicker.
- New-file navigation now uses the caret pinned by the prior Better Git VS Code step as the exact configured logical-line progression anchor, while the live viewport remains authoritative for deciding when the file edge is actually visible. The default remains an exact five logical lines in either direction.
- The focus-independent editor-scoped reveal remains intact for Source Control workflows. Wrapped editors no longer perform an unattainable second exact-top retry; ordinary unwrapped editors retain the bounded retry needed for tall-hunk cursor/view coupling.
- Real Extension Development Host coverage now includes variable-length wrapped TypeScript with sticky context, Source Control focus, rapid repeated presses and direction reversals, editor/SCM focus switching, and a custom seven-line jump. Full suite: 24/24 passing.

## [1.2.23] (ethansk fork) — reveal files from worktrees outside Explorer

- **Fixed: `Open & reveal current file in Explorer` silently failed for files whose linked worktree was visible in Source Control but not present as an Explorer workspace folder.** Source Control can open a repository independently, but Explorer has no tree node it can select until that worktree root belongs to the workspace.
- The reveal command now opens the real editable file, resolves its owning worktree, automatically adds the missing worktree root to the workspace, waits for Explorer's folder-change event, and then reveals the file. Existing in-workspace behavior and cursor/scroll restoration are unchanged.
- New setting **`better-git-vscode.autoAddWorktreeOnReveal`** defaults to on. Turn it off to keep workspace folders unchanged; reveal will still open the editable file and clearly explain why it could not select an Explorer node.
- A single-folder window still requires VS Code's normal quick restart when it becomes multi-root. The editable file is opened before requesting that transition so it survives the restart and VS Code's normal active-file auto-reveal can select it afterward.
- Added real Extension Development Host coverage that creates a linked Git worktree outside a multi-root test workspace, opens a diff backed by that worktree, runs the reveal command, and verifies the root is added and the editable file becomes active.

## [1.2.22] (ethansk fork) — focus-independent scroll stepping

- **Fixed: new-file and tall-hunk stepping silently failed when the target editor was not focused.** The v1.2.18 workaround called VS Code's global `editorScroll` command, which scrolls only the focused editor widget and ignores the `TextEditor` the extension intended to move. Review commands launched from Source Control, another split, or an unfocused/background VS Code window could therefore pin the caret while leaving the viewport stuck at line 1.
- **Scrolling now uses the public, editor-scoped `TextEditor.revealRange` API and verifies the exact requested viewport on the exact editor object.** When the destination is already visible—the edge case that caused v1.2.18's repeated-next freeze—the extension first reveals a nearby off-screen forcing anchor, waits for that exact viewport, then immediately reveals the real target at the top. Small documents that fully fit the viewport are treated as unscrollable success, and timeout fallbacks verify/retry before pinning the caret to the viewport VS Code actually achieved.

## [1.2.21] (ethansk fork) — restore the + button to the far right (fixes inverse button order)

- **Fixed the user-reported "inverse buttons" regression from v1.2.19.** Moving the editor-title `+` from `navigation@100` to `navigation@9` put it to the LEFT of VS Code's built-in Previous/Next Change arrows instead of the RIGHT, reversing the visual order and breaking the stable hover-position muscle memory established in v1.2.16.
- Restored the `+` to `navigation@100`, the far-right position in VS Code's ascending right-aligned navigation group. The built-in diff arrows at orders 10/11 remain to its LEFT, so the `+` returns to its original stable mouse target.
- On crowded diff title bars the `+` may again overflow into the `…` menu; that tradeoff is deliberate because v1.2.20's always-visible status-bar `Stage & Next` button is now the overflow-proof fallback.

## [1.2.20] (ethansk fork) — fixed-location status-bar Stage & Next button

- **Added a persistent `+ Stage & Next` button to the bottom-left status bar.** It runs the exact same `stage-current-file-and-advance` command as the editor-title `+`, including remembering whether review was moving forward or backward.
- The status-bar control does not move when VS Code swaps editor-title actions between modified, added, staged, plain-file, and diff views. The existing editor-title `+` remains available; this is an additional stable mouse target.
- New setting `better-git-vscode.showStageAndAdvanceInStatusBar` defaults to on and can hide the status-bar button without affecting the editor-title action or the existing last-staged-file indicator.

## [1.2.19] (ethansk fork) — keep the `+` stage-and-advance button visible

- **Fixed: the editor-title `+` button disappeared into the `…` overflow menu on crowded staged/index diffs.** v1.2.16 pinned the button furthest right with `navigation@100`, but current VS Code overflows the highest-order title actions first. The command was still present under `…`; it had not been removed.
- The `+` now sits at `navigation@9`, immediately before VS Code's built-in Previous/Next Change arrows (orders 10/11). This prioritizes the primary stage-and-advance action so it remains visible while a less important later action overflows.

## [1.2.18] (ethansk fork) — repeated next-change reliably scrolls new files and tall hunks

- **Fixed: next-change moved five lines once, then got stuck forever on untracked (`U`) files.** The first press moved the caret from line 1 to line 6, but VS Code ignored the request to put line 6 at the top because it was already visible; the viewport stayed at line 1, so every later press recomputed line 6 and became a no-op. New-file review now performs a real relative logical-line scroll, waits for the viewport to settle, then pins the caret to the new top.
- **Fixed the same latent downward-scroll bug for tall modified hunks.** New-file stepping and tall-hunk staging share the corrected viewport mover, with symmetric next/previous behavior and exact configured jump sizes.
- **Rapid presses are no longer lost or applied to stale editors.** All next/previous change navigation—keyboard layouts and smart mouse entry points alike—runs through one shared queue, so key repeat and quick double/triple presses execute in order after each viewport/editor transition settles.
- **Real E2E coverage now proves the viewport moved, not merely the caret.** Production-shaped 240-line untracked and staged-new files, a 220-line modified hunk, custom jump sizes, reverse navigation, Source-Control-focused review, and rapid triple presses all run against a real VS Code extension host. The suite can also reuse the locally installed VS Code binary via `BGV_VSCODE_EXECUTABLE_PATH`, so releases no longer need to skip E2E testing on this Mac.

## [1.2.17] (ethansk fork) — no-context navigation now picks a changed file

- **Fixed: next/previous change silently did nothing when no changed file had focus.** This commonly happened after stage-and-advance staged the final unstaged file and closed its editor, leaving either no tab or a clean/settings tab active. Next now opens the first changed file; previous opens the last and lands at its bottom/last hunk.
- **No-context picks prefer unstaged work, then staged work.** Merge conflicts, untracked files, and other working-tree changes remain the actionable review queue; once that queue is empty, navigation continues through staged index diffs instead of dead-ending after staging everything.
- **A completely clean repository now gives quiet feedback** with `Better Git: No changes to navigate` in the status bar for four seconds—never an error or warning popup. Debug logging records unstaged picks, staged fallbacks, and clean-repo no-ops.
- **Dual-state safety is preserved.** If VS Code cannot tell whether the active view is the staged or unstaged copy of the same path, navigation still refuses to guess; only a path that matches no change at all is treated as missing context. Starting a review also never closes the user's active non-review editor.
- **Smart mouse navigation covers the genuinely-empty-tab case.** With no tab/editor open it starts change review using the existing intentional direction flip, while any active clean/editor tab still keeps normal VS Code browser back/forward behavior.

## [1.2.16] (ethansk fork) — pin the "+" stage-and-advance button to a stable rightmost position

- **Fixed: the `+` (stage-current-file-and-advance) button in the editor title bar stopped moving.** Before, it would SHIFT left/right depending on what file/diff/git state you were on, so you couldn't just hover one spot and click — you had to hunt for it. The cause: VS Code's built-in diff up/down "Previous/Next Change" arrows live in the SAME right-aligned editor-title navigation group as the `+`, and they spawn/despawn depending on whether the current tab is a diff (and other state). The `+` had no explicit sort order, so when those arrows appeared or disappeared the `+`'s position slid.
- **The fix pins the `+` as the RIGHTMOST navigation item** by giving it an explicit high sort order (`navigation@100`). The editor-title navigation group is right-aligned and sorts ascending by order, so the highest-order item is anchored to the right edge; the built-in arrows (which VS Code registers at orders 10/11 — confirmed against VS Code source) always render to its LEFT and simply collapse their space when they despawn, WITHOUT moving the `+`. Net effect: the `+` now stays in the exact same on-screen spot across every file type / diff / git state, so you can hover-and-click the same pixel every time.
- The `+`'s visibility condition is unchanged (`gitOpenRepositoryCount != 0`) so its slot is always present in git-repo editors, and the built-in arrows keep spawning/despawning as before — only their position RELATIVE to the `+` is now fixed.

## [1.2.15] (ethansk fork) — fix new-file scroll overshooting to the bottom + make it viewport-derived

- **Fixed: on a brand-new (untracked) file that looked like it was at the TOP, pressing next flew straight past the whole file instead of scrolling down a few lines.** The new-file scroll decided "am I at the edge?" and where to step purely from the **cursor** position, never from what was actually on screen. But the cursor and the visible viewport routinely drift apart in the review flow — when you arrive at a new file by going *backward*, the cursor gets parked at the file's last line while a short file still renders from its top. So you'd see the top, press next, and the extension read "cursor is at the last line → nothing more below → roll to the next file." It looked like it jumped to the bottom / shot past the file.
- **The fix makes new-file scrolling viewport-derived, exactly like the tall-hunk stepper.** Every press now reads the live viewport: next scrolls down a step and only rolls to the next file once the file's **last line is actually on screen**; previous mirrors it (scroll up a step, roll to the previous file only once the **first line is on screen**). The cursor is pinned to the top visible line so it stays glued to what you're reading. This also fixes a long-standing "the first few presses don't seem to scroll" feel on tall new files (the old centered reveal wouldn't move the view until the cursor passed the middle).
- **Fixed a matching edge case in the other direction:** when *previous* wraps around to the **last** file and that file is brand-new, it now lands showing the file's bottom (so the next *previous* steps up through it) instead of skipping the whole file unseen — the same fix that already existed for the ordinary previous-file rollover, now shared by both paths.
- Shorter-than-a-screen files, exactly-screen-height files, and reversing direction mid-scroll all behave correctly and symmetrically now, because the decision is recomputed live from the viewport on every press. Debug logging (the "Better Git VS Code" output channel, setting `better-git-vscode.debugLogging`) now covers the new-file scroll decisions too.

## [1.2.14] (ethansk fork) — add current file's git worktree to the workspace

- **New command: `Better Git: Add current file's git worktree to workspace`.** Adds the git worktree that the currently-open (or under-review) file lives in to your VS Code workspace as a workspace folder — so you can pull a worktree into your sidebar without leaving the editor. It resolves the worktree root via the git extension's repository model (each linked worktree is its own repository, so its root is the worktree root), with a filesystem `.git`-walk fallback. If the file isn't in a git repo it shows an info message (no error); if the worktree is already a workspace folder it says so and does nothing.
- **Caveat handled:** adding the first extra folder to a single-folder window converts it to a multi-root workspace, which restarts the extension host. The command does the add as its last action (and briefly warns you about the reload) so nothing is lost to the restart. Available from the Command Palette when a git repository is open.

## [1.2.13] (ethansk fork) — collapse command does a plain collapse-all (no re-open primary)

- **The `Collapse all worktree / repository sections` command now does a PLAIN collapse-all** — it folds every repo section including the primary/main one, and no longer re-expands the primary afterward. The old behaviour re-opened the primary's first change in a preview tab to keep it expanded, which was an annoying pop-up; now it just collapses everything. (The auto-on-startup path is unchanged for anyone who enables `collapseWorktreesOnStartup`.)
## [1.2.12] (ethansk fork) — fix tall-hunk UP-stepping looping back to the bottom + collapse-worktrees off by default

- **Fixed: stepping UP through a tall hunk (`Alt+,`) looped back to the BOTTOM of the same hunk at the top instead of going to the previous change.** This is the exact mirror of the v1.2.10 down-direction fix, which was only ever applied to the bottom edge. Going up, the code decided "top reached → advance to previous change" purely from the viewport geometry (`remainingAbove <= 0`), with no caret-based signal. When a line or two of viewport render slack left that check just shy of zero, the press re-entered the step path (and could even scroll above the hunk); when the built-in advance did fire it could re-land inside the same hunk and the on-landing reposition re-showed that hunk's bottom — an infinite within-hunk loop that never reached the previous change.
- **The fix makes the up and down branches provably symmetric.** Up now mirrors down exactly: a caret-based "reached the far edge → advance" signal (`caret <= hunk.start`, mirroring `caret >= hunk.end`), a final step that reveals the hunk's **first line at the TOP** and parks the caret there (mirroring the final down-step revealing the last line at the bottom), then the next press advances to the previous change. The symmetry is documented in-code so it can't drift again.
- **Belt-and-braces anti-loop guard:** after any built-in advance, if it re-landed the caret inside the same hunk we were just stepping through, the extension no longer re-reveals that hunk (which was the visible "bounce"). Applies to both directions and all entry points (keyboard `Alt+.`/`Alt+,`, the smart mouse Forward/Back buttons, and the stage buttons — all route through the same navigation).
- **Changed: `better-git-vscode.collapseWorktreesOnStartup` now defaults to OFF (opt-in).** Auto-collapsing the other worktree/repository sections on startup is now off by default; turn the setting on to enable it. The manual `Better Git: Collapse all worktree / repository sections in Source Control` command still works regardless.

## [1.2.11] (ethansk fork) — reliably collapse worktrees on extension-host restart

- **Fixed: auto-collapse of the extra worktree/repository sections now fires reliably on an extension-host restart** ("Developer: Restart Extension Host"), not only on a fresh window open. On a restart the Source Control view re-renders from its saved state at the same instant the extension re-activates, so the single collapse could be undone a beat later. The startup collapse now re-fires a few times over the first ~1.6s to win that race. No-op if already collapsed; the review-in-flight guard still prevents any diff hijack.
## [1.2.10] (ethansk fork) — fix tall-hunk stepping getting STUCK near the bottom + debug logging

- **Fixed: stepping DOWN through a tall hunk got permanently stuck a few lines short of the bottom** and never advanced to the next file. On a hunk whose last lines are near end-of-file, the final down-step asked VS Code to put a near-EOF line at the *top* of the viewport — which it can't do (it clamps the scroll, since there aren't a screenful of lines below it). The viewport silently stopped moving, but the "have I reached the bottom?" check still said "no", so every further next-change press was a dead no-op: the last few changed lines never scrolled on screen and it never rolled to the next change/file. (`Alt+,` up-stepping was unaffected and already worked.)
- **The fix guarantees the tail is seen AND that it advances.** The final down-step now reveals the hunk's **last line at the BOTTOM** of the viewport (a downward scroll, which is never EOF-clamped) instead of trying to place an unreachable line at the top — so the tail lines always show — and parks the caret on that last line. The very next press sees the caret at the hunk end and definitively advances to the next change/file. No more no-op loop, no skipped tail.
- **New: a "Better Git VS Code" output channel with optional debug logging** (setting `better-git-vscode.debugLogging`, default off). When enabled, each tall-hunk step logs the direction, viewport height, hunk extent, top/bottom visible lines, caret line, computed target, remaining lines, and the decision taken (stepped / advanced / reached-end). Open it via View → Output → "Better Git VS Code". Off by default so there's zero noise in normal use — flip it on to diagnose any future stepping issue instantly.

## [1.2.9] (ethansk fork) — edge-case audit: every entry point inherits every guard

Broad correctness pass making the **mouse buttons, the `+` button, and the keyboard** behave identically across every file-state, by routing each broken entry point through the ONE shared function instead of a divergent per-case branch.

- **Mouse smart Back/Forward now engage change-nav on merge-conflict and binary/image change views** (before: they fell through to browser back/forward on those while the keyboard navigated). This covers the 3-way merge editor *and* the default plain-editor conflict view (`git.mergeEditor=false`), plus binary/image changes shown as a custom editor — all recognised via the same shared predicates the keyboard uses.
- **Fixed: the smart mouse buttons corrupted "last nav direction", making the `+` button advance the WRONG way.** They delegated via the `next/previous-scm-change` commands, which write `lastNavDirection`; combined with the intentional mouse flip, reviewing forward with the mouse then clicking `+` advanced *backward*. The mouse now calls the underlying nav functions directly, so it never writes `lastNavDirection` (as the design always intended) — `+` keeps advancing in your actual review direction.
- **Stage-and-advance now works on merge-conflict files** (before: a silent no-op that stranded you on the conflict) and no longer skips conflicts as advance targets. Both the guard and the advance list are now derived from the same shared changes list the navigation uses (which includes merge conflicts).
- **Fixed: stage-and-advance onto an untracked target did nothing** with `git.untrackedChanges="separate"` — it now routes through the shared open path that verifies the tab actually switched (same fallback plain navigation already had).
- **Fixed: backward rollover into a new file skipped the whole file.** Reaching a genuinely-new file by pressing *previous* now lands at its bottom and steps up through it (mirroring how modified files land at their last hunk), instead of landing at the top and immediately jumping past it.
- **Fixed: dual-state deleted/untracked files permanently dead-ended next/previous navigation.** A plain-editor change view is now correctly treated as the unstaged side, so the ambiguity guard no longer strands you with no recovery.
- **Fixed: tall-hunk stepping used the wrong diff for partially-staged files** — it parsed the working-vs-HEAD diff while the editor shows working-vs-index, mis-detecting hunk extents. It now parses the same diff the editor displays.
- **Fixed: tall hunks could advance before their last few changed lines were ever scrolled on screen** (the "tiny tail" was skipped). Stepping now shows every changed line before advancing. This also fixes a previous-direction "bounce" on hunks only slightly taller than the viewport.
- **Fixed: a nav/reveal keypress could throw (do nothing) when the git extension wasn't ready or no repos had loaded** — it now no-ops gracefully like every other git-touching path.
- **Fixed: a late worktree auto-collapse could yank you off the diff you were actively reviewing.** It now skips the re-reveal while a review is in flight.
- **Fixed: rapid navigation while focus was in the Source Control panel could blank/lose your clipboard** — the clipboard-based path lookup is now avoided in the common path (resolved from the active tab instead) and serialized so concurrent presses can't interleave.

## [1.2.8] (ethansk fork) — mouse Forward/Back buttons now navigate **every** review view (new/untracked, deleted, …)

- **Fixed: the smart mouse Forward/Back buttons (`smart-forward` / `smart-back`) only navigated inside modified-file diffs** — on newly-added / untracked ("U") files and deleted files they fell through to plain browser back/forward history and did nothing useful: no new-file 5-line scroll, no advance to the next change. The keyboard `Alt+,` / `Alt+.` worked on all of these, so mouse and keyboard behaved inconsistently.
- **Root cause:** the smart commands decided "am I in a review view?" by checking **only** for a side-by-side diff tab (`TabInputTextDiff`). But VS Code opens a reviewed change in three different shapes: a **diff** (modified/renamed files), a **plain `file:` editor** (whole-new / untracked / staged-new files — they have no original side to diff), and a **plain `git:` editor** (a deleted file's HEAD blob). Only the first matched, so the other two routed to browser navigation.
- **Fix — made general, not a per-case patch.** The mouse buttons are now thin wrappers that engage `next-scm-change` / `previous-scm-change` for **all** the review shapes the keyboard already handles, each recognised by **reusing the extension's existing predicates** (one source of truth, no divergent checks): the diff check for modified/renamed files (so hunk navigation, cross-file rollover, and v1.2.6 tall-hunk staging all work via the mouse for free); `newFileScrollEditor()` for the new-file 5-line scroll; and `isChangeFileUri()` for a deleted file's HEAD view. Because the new-file gate requires a *genuinely-added* file, a **modified file you opened as a plain editor to edit** is deliberately **not** hijacked — its review view is the diff, so the mouse still does normal browser back/forward while you're editing.
- **Direction semantics unchanged.** Forward/Back go exactly the same way they did before — only which views *engage* change-navigation is broadened. Genuine non-review editors (a clean file you're just editing) still get plain browser history navigation, untouched.
- **Note:** the mouse stage-and-advance buttons (bind e.g. F18/F19 to `stage-and-next-changed-file` / `stage-and-previous-changed-file`) already share the same `stageCurrentFileAndAdvance` function as the keyboard `Shift+Alt+.` / `Shift+Alt+,` and the editor-title `+` button, so they inherit every edge case too.

## [1.2.7] (ethansk fork) — the editor-title `+` button now stages **and advances**

- **The `+` button in the editor title bar now stages the current file AND jumps to the next change** — in whatever direction you last navigated. Before, clicking `+` only staged the file and left you sitting on it, so you had to reach for the keyboard to move on. Now the whole review-and-stage flow works with the **mouse alone**: click `+` to stage-and-advance, again and again, sweeping through the changeset without touching the keyboard.
- **It follows your last-navigated direction.** If you last jumped *forward* through changes (`>` / `Alt+.` / next-changed-file), `+` advances forward to the next unstaged file; if you last jumped *backward* (`<` / `Alt+,` / previous-changed-file), `+` advances backward. A fresh session with no navigation yet defaults to advancing **forward** (top-to-bottom, the common case).
- **Identical to the keyboard shortcut.** The button runs the **exact same** underlying function as `Shift+Alt+.` / `Shift+Alt+,` (stage-and-next / stage-and-previous) — same staging, same advance target, same cross-file rollover, same "last staged" status-bar record. Both the keyboard commands and the button share one `stageCurrentFileAndAdvance(direction)` implementation, so they can never drift apart.
- **Safe on non-diff editors.** If there's nothing stageable under the cursor, the button quietly does nothing (never an error) — its change-detection guard is the same one the keyboard shortcuts use.
- The plain, no-advance `Stage current file` command is still registered (bind it to a key if you preferred the old button behaviour); it's just no longer what the `+` button runs.

## [1.2.6] (ethansk fork) — step through TALL hunks in stages (stage-scrolling)

- **New: a hunk taller than your screen now steps through in stages using the same next/previous-change keys.** Before, one press of next-change landed you at the *top* of a tall hunk and the rest ran off the bottom — so you had to take your hands off the keyboard, scroll manually, then press next again. Now: next-change lands at the top of a tall hunk; pressing next **again scrolls down about a screenful within that same hunk**; repeat until the bottom is on screen; the *next* press then advances to the next hunk. `previous-change` mirrors it — it steps **up** through a tall hunk in stages, and once the top is visible the next press goes to the previous hunk. Reversing direction mid-scroll feels natural (pressing previous while stepping down a hunk steps back up — it never teleports).
- **Only tall hunks stage.** A hunk that already fits on screen behaves **exactly as before** — one press goes straight to the next/previous hunk. Staging engages only when the hunk is taller than your **visible editor** (measured live from the viewport, so it adapts to your window size). New-file line-scrolling, modified-file hunk nav, cross-file rollover, the smart mouse buttons, and Dvorak/QWERTY key gating are all untouched.
- **Reading context carries across each step.** Each step scrolls ~one viewport *minus a few lines of overlap*, so you never lose your place with a blind full-page jump. If only a sliver of the hunk remains past the edge, it skips the pointless tiny step and just advances.
- **How it knows a hunk's height.** VS Code's built-in change navigation only exposes hunk *starts*, so the extension parses the file's unified diff from the git API to learn each hunk's full extent (the modified/right-side line span). Everything is best-effort — if the diff can't be read, it silently falls back to plain hunk-to-hunk navigation, never a dead keypress.
- **New settings** (all under **Settings → Better Git VS Code**):
  - `better-git-vscode.hunkStagingEnabled` (boolean, default **true**) — master toggle for the whole feature.
  - `better-git-vscode.hunkStagingThreshold` (number, default **0** = *auto*, use the live viewport height) — minimum hunk height in lines before staging engages; set a positive number to override with a fixed value.
  - `better-git-vscode.hunkStagingLineStep` (number, default **0** = *auto*, one viewport minus the overlap) — lines scrolled per within-hunk step; set a positive number for a fixed step.
  - `better-git-vscode.hunkStagingOverlap` (number, default **4**) — lines of overlap kept between steps so reading context carries across.

## [1.2.5] (ethansk fork) — fix reversed/broken `>` `<` change navigation on QWERTY

- **Fixed: on QWERTY keyboards the headline `>` / `<` keys (`Alt+.` / `Alt+,`) navigated changes BACKWARDS (and did editor history navigation outside a diff).** Root cause: those keys were bound to `smart-forward` / `smart-back` — the **mouse-button** commands whose in-diff direction was *intentionally reversed* for mouse thumb-buttons in v0.8.3 (commit `6043d05`). The keyboard keys silently inherited that mouse flip, so pressing `>` went to the *previous* change and `<` to the *next*, and outside a diff the keys fell back to `navigateForward`/`navigateBack` instead of change navigation. **Dvorak keyboards were never affected** — their physical `>`/`<` keys type `v`/`w`, which were bound straight to the real `next-scm-change`/`previous-scm-change` commands. That correct Dvorak behaviour is the source of truth and is now reverse-mapped onto QWERTY.
- **QWERTY `Alt+.` / `Alt+,` now run `next-scm-change` / `previous-scm-change` directly** — the exact same canonical commands (hunk nav, new-file scrolling, cross-file rollover) that Dvorak mode's `Alt+V` / `Alt+W` run. One behaviour, defined once; each layout is now purely a *character remap of the same physical keys* (Dvorak mode = thin key wrapper, never a behaviour fork). Dvorak bindings and behaviour are completely unchanged.
- **Dropped the legacy QWERTY `Alt+Z` / `Alt+A` defaults** for next/previous change. `Alt+Z` was shadowing VS Code's built-in **Toggle Word Wrap** (that default now works again); the `>`/`<` keys are the advertised home for change navigation. Rebind in `keybindings.json` if you miss them.
- **`smart-forward` / `smart-back` are now mouse-only commands with no default QWERTY keyboard binding** (their reversed direction is a thumb-button ergonomic, not a keyboard one). In Dvorak mode they keep `Alt+.` / `Alt+,` — on Dvorak those characters sit on different physical keys, so nothing collides and existing Dvorak setups are preserved exactly. Bind your mouse Forward/Back buttons to them (e.g. Karabiner → F13/F17).

## [1.2.4] (ethansk fork) — keep the primary/main repo expanded when collapsing worktrees

- **The auto-collapse now leaves your PRIMARY / main repository expanded and folds only the OTHER worktrees.** Previously (v1.2.2) the startup collapse folded *every* repository/worktree section — including the main working copy at the top, the one you're actually working in. Now the top/primary repo stays expanded and only the additional linked worktrees below it collapse. The manual **Collapse all worktree / repository sections** command does the same (keeps the primary open).
- **How it detects the primary.** It's the repository whose root matches your first workspace folder (`vscode.workspace.workspaceFolders[0]`) — your main working copy. Linked worktrees live outside the workspace folder (e.g. `~/Documents/claude-worktrees/…`) so they don't match. If that can't be resolved it falls back to the first repository the git extension discovered.
- **How it keeps the primary expanded (and the honest limits).** VS Code has **no** command to collapse or expand a *single* repository — the only built-ins (`collapseAllRepositories` / `expandAllRepositories`) act on all of them at once. So the extension collapses everything, then re-expands *just* the primary by nudging VS Code's own `scm.autoReveal`: it opens one of the primary repo's changed files in a preview tab (preview + `preserveFocus`, so keyboard focus stays on Source Control), which makes the Source Control view `expandTo` that file — re-opening the primary's header while every other worktree stays folded. Consequences, stated plainly: it relies on **`scm.autoReveal`** being on (VS Code default true) — if you've turned it off, the primary collapses with the rest; it opens the primary repo's first change in a **preview tab** (a reasonable landing spot for a diff-review tool, but it is an extra tab); and if the primary has **no changes**, there's nothing to reveal toward, so it stays collapsed. All best-effort and wrapped in try/catch — it never breaks startup.

## [1.2.3] (ethansk fork) — "Better Git VS Code" category in the Command Palette

- **All commands now carry the `Better Git` category**, so the Command Palette shows them as "Better Git: Next git change", "Better Git: Collapse all worktree / repository sections in Source Control", etc. Typing "Better Git" groups every command of the extension together instead of them being scattered by title. Titles themselves are unchanged, so muscle memory and existing keybindings are unaffected.

## [1.2.2] (ethansk fork) — collapse worktree / repository sections on startup

- **New: worktree / repository sections in Source Control now collapse automatically on window open / reload.** When you work with multiple git worktrees or repositories in one window, VS Code's Source Control panel shows each as its own collapsible section and renders them **all expanded** every time the window loads — noisy once you have a few worktrees (VS Code has no reliable way to persist the collapsed state, upstream [microsoft/vscode#322318](https://github.com/microsoft/vscode/issues/322318)). The extension now folds them for you shortly after the window loads.
- **How it works (and its honest limits).** There is exactly one built-in command that collapses the repository/worktree section headers — `workbench.scm.action.collapseAllRepositories` — and it's a *view action*: it only runs when the Source Control view is the active sidebar, so the extension briefly reveals Source Control to run it. Because VS Code discovers repositories asynchronously, the extension **polls until the repositories have populated** (up to ~10s) before collapsing, and briefly watches for late-appearing worktrees during a ~12s startup window. It only auto-runs when there are **2+ repositories** (the multi-worktree case) so single-repo windows are left untouched and unfocused. It's a best-effort workaround for the missing native "remember collapsed state" — timing-dependent by nature, and it does focus the Source Control panel when it fires.
- **New setting `better-git-vscode.collapseWorktreesOnStartup`** (boolean, default `true`) toggles the auto-collapse. Turn it off to leave the sections however VS Code renders them.
- **New command `better-git-vscode.collapse-worktrees`** ("Collapse all worktree / repository sections in Source Control") to fold the sections manually any time they've crept back open — bind it to a key if you like. Unlike the startup path it has no 2-repo gate.

## [1.2.1] (ethansk fork) — fix the v1.2.0 nav regression + real E2E suite

- **Fixed: `next change` stopped advancing / did a 5-line jump on MODIFIED files.** v1.2.0's new-file scroll mode decided "is this a new file?" from the **active tab** but then moved the cursor in **`vscode.window.activeTextEditor`** — a different concept (the *focused* editor). In the normal review flow keyboard focus sits in the Source Control panel (SCM single-clicks open files with `preserveFocus`), so those two frequently pointed at **different files**: the cursor stepped invisibly in a stale/hidden editor (looked like a total no-op — "not going to next change") or 5-line-stepped a modified file's editor (hijacking hunk navigation). Navigation now decides **and** acts on the same tab-derived editor.
- **The 5-line step is now structurally impossible on modified/deleted/renamed files.** New strict gate: it only fires when the active tab is a **plain single editor** (not a side-by-side diff — modified files always open as diffs), showing the **on-disk file** (a deleted file's view is HEAD content under a `git:` uri and is excluded), whose git status is **genuinely whole-file-new** (`UNTRACKED` / `INDEX_ADDED` / `INTENT_TO_ADD`; renames — git's delete+add trap — fail this check), **and** a visible editor for that exact document exists. Anything else → normal hunk navigation, never a silent no-op. Trade-off: a staged-new file opened as its empty-original *diff* now advances to the next file (open the plain file to scroll-step it) — modified-file navigation is never compromised.
- **Fixed: stage-then-edit dual state.** A file staged as new (`INDEX_ADDED`) and then edited again has a real hunk diff — it now navigates hunk-to-hunk instead of being hijacked into 5-line crawling.
- **Fixed: deleted files dead-ending navigation.** `next change` on a deleted file's view now reliably advances to the next changed file (the active change is resolved from the tab, focus-independently, instead of a possibly-stale focused editor).
- **Stepping is visible now.** The stepped editor is focused (an unfocused editor renders no caret, so steps used to be invisible) and each step reveals the cursor centered.
- **New: real E2E test suite** (`npm test`, `@vscode/test-electron`) that builds a throwaway git repo fixture and pins the behaviour for every file state: modified (hunk nav — the regression guard), untracked (±5 stepping + edge fall-through), staged-new (plain vs diff), deleted (unstaged + staged), renamed, dual-state, short/empty new files, and the `newFileNavLineJump` setting.

## [1.2.0] (ethansk fork) — scroll through newly-added files

- **Next/previous-change now scrolls through a fully-added new file instead of skipping it.** When you're reviewing a brand-new file (untracked, staged-new, or intent-to-add — i.e. the whole file is one big new diff), there are no per-hunk changes to jump between, so `next change` / `previous change` used to just fly straight past it to the next file — you never got to actually read the new file. Now, on a fully-added file, those shortcuts step the cursor **down/up 5 lines** so you can page through and review the entire file. When you reach the bottom (or top), they fall through to the next (or previous) changed file exactly as before, so your keyboard review flow is uninterrupted.
- **Only affects newly-added files.** Modified files still navigate change-to-change via VS Code's diff navigation as before — the new behaviour is gated on the file's git status being a whole-new-file state (`UNTRACKED` / `INDEX_ADDED` / `INTENT_TO_ADD`), detected via the git API.
- **New setting `better-git-vscode.newFileNavLineJump`** (number, default `5`) controls how many lines each step moves. Bump it up to page faster through big new files, or down to `1` for line-by-line.

## [1.1.0] (ethansk fork) — last-staged status bar

- **New status bar item showing the last file you staged through the extension.** When you stage-and-advance (`Shift+Alt+.` / `Shift+Alt+,`) the review flies file-to-file so fast it's easy to stage something without noticing. A bottom-left indicator — `$(check) Staged: <filename>` — now persists for the session showing the **last file staged via this extension**, so you can always see (and undo) what just got staged.
- **Click it to reopen that file's staged diff.** The item is clickable: it reopens the staged (index) diff for the last-staged file via the extension's existing diff machinery (`getFileChanges` + `openChangeEntry`, so it handles newly-added / staged-deleted files too), letting you review and unstage it on the spot. Falls back to opening the file if it's no longer staged.
- **Updates from a single stage chokepoint.** Every stage path the extension performs — the editor-title `+` button (`stage-current-file`) and both stage-and-advance commands — routes through one helper that records the staged file only *after* `git add` succeeds and *before* the editor advances, so the bar always reflects the file that was actually staged (never a failed/empty stage, never the file you jumped to).
- **New setting `better-git-vscode.showLastStagedInStatusBar`** (boolean, default `true`) toggles the indicator. Flipping it off hides the item live; flipping it back on re-shows the current last-staged file.

## [1.0.4] (ethansk fork) — open changes at your position + Ctrl+Shift+G

- **New `better-git-vscode.open-change-at-position` command** — the mirror image of the reveal command. From a plain file editor it opens that file's side-by-side **changes (diff)** view scrolled to the **exact cursor + scroll position you were just viewing**, instead of `git.openChange`'s default of jumping to the file's first change. (It captures your cursor/top-line *before* opening the diff, then re-applies them to the diff's right side, clamped to the diff's length — same clamping the reveal command uses, since a partially-staged file's content can differ.)
- **`Ctrl+Shift+G` now opens the current file's changes at your position AND the Source Control pane.** It's a composite default binding (built on VS Code's `runCommands`) that runs `better-git-vscode.open-change-at-position` then `workbench.view.scm`. This shadows VS Code's stock "show Source Control" chord (which only did the latter). Bound to `Ctrl+Shift+G` on every platform (not `Cmd` on mac, since `Cmd+Shift+G` is taken there). **Fully overridable** in your own `keybindings.json` like any other default.

## [1.0.3] (ethansk fork) — Dvorak mode toggle

- **New `better-git-vscode.dvorakMode` setting (boolean, default false).** Flip it on and the four navigation commands swap from their QWERTY positions to Dvorak-comfortable physical keys — no hand-editing `keybindings.json` required:
  - `alt+v` → next change (QWERTY default `alt+z`)
  - `alt+w` → previous change (QWERTY default `alt+a`)
  - `shift+alt+v` → stage-and-next (QWERTY default `shift+alt+.`)
  - `shift+alt+w` → stage-and-previous (QWERTY default `shift+alt+,`)
- Implemented purely with VS Code's native `config.better-git-vscode.dvorakMode` when-clauses: each of those four commands now ships two keybinding entries — the QWERTY default gated `!config.…dvorakMode` and the Dvorak key gated `config.…dvorakMode` — so turning the toggle on disables the old default AND enables the new key in one step (no `-command` minus-entries, no extension restart). This replaces the manual Dvorak override block users (incl. the author) previously kept in their own `keybindings.json`. **User keybindings still take precedence over all defaults.**
- Smart forward/back (`alt+,`/`alt+.`), changed-file nav (`cmd/ctrl+alt+,`/`.`), revert (`alt+q`) and reveal (`alt+r`) are intentionally **left on their defaults** in both modes.
- README updated: the old "manually remap on Dvorak" instructions are replaced with the one-toggle approach (with a note that custom keybindings still work).

## [1.0.2] (ethansk fork) — full rename, no prompt, fire default

- **Command-id rename (this time for real):** the entire command + configuration namespace moved from the old fork slug to **`better-git-vscode.*`**. Every `contributes.commands` / `keybindings` / `configuration` key in `package.json` and every `registerCommand` / `executeCommand` / `getConfiguration` call in `src/extension.ts` now uses the new namespace. The redundant leading verb was also dropped from individual command ids (e.g. `next-changed-file`, `previous-changed-file`, `stage-and-next-changed-file`). Ethan's personal `keybindings.json` was migrated to the new ids; Karabiner is unaffected (it sends f-keys/chords into VS Code, which resolves them through `keybindings.json`, so only the command ids there needed updating).
- **Removed the "Jump to next file?" prompt entirely.** When navigation runs out of changes in the current file it now jumps straight to the next/previous changed file — silently, always, no modal. The `promptBeforeNextFile` setting and its confirmation path are gone (a confirmation defeats the point of keyboard-fast review). The now-dead `isNavigationPromptOpen` guard and the `getNextFileName` / `getPreviousFileName` helpers were deleted.
- **Default "currently reviewing" badge is now double fire 🔥🔥** (was a red circle). Still fully configurable via `better-git-vscode.currentFileBadge` — set it to anything (or empty to disable).
- **Repo renamed** to `EthanSK/better-git-vscode` (old URL auto-redirects). `package.json` `repository.url` and the README links/credits updated; the upstream credit now points at the author's GitHub profile.

## [1.0.1] (ethansk fork) — rename polish

- **Name cleanup:** swept the whole repo to make every user-facing / cosmetic reference read as **Better Git VS Code** (the display name, README title + body, the keybindings & Dvorak sections, the marketplace description, and the settings group title).
- (Superseded by 1.0.2: this release deliberately kept the old command-id namespace. v1.0.2 reversed that and renamed the ids too.)

## [1.0.0] (ethansk fork) — first public Marketplace release

- **Renamed for public release:** extension is now **Better Git VS Code** (`name: better-git-vscode`, publisher `EthanSK`).
- **New headline keybindings:** `alt+.` → smart-forward (next change), `alt+,` → smart-back (previous change). On QWERTY these are the physical `>` / `<` keycaps, so the keys literally point forward/back. The other commands were reconciled onto matching `.`/`,` chords (next/prev changed file = `ctrl/cmd+alt+.`/`,`; stage-and-advance = `shift+alt+.`/`,`); `alt+z`/`alt+a` (in-file change nav), `alt+q` (revert) and `alt+r` (reveal) kept.
- **Original icon:** replaced the upstream logo with an original high-tech 128/256px tile (dark slate, neon cyan→green git "spine", up/down nav chevrons, red `-` / green `+` change-marker nodes, subtle circuit traces). Authored as `src/icon.svg`, rasterized to `src/icon.png`.
- **README rewrite** with our branding, a full keybindings table (mac + win/linux), a Dvorak remap section, and an overriding-keybindings note. Credits the upstream author; LICENSE retained.

## [1.0]

- Initial release

## [1.4.5]

- Close file after last change

## [0.8.5] (ethansk fork)

- `reveal-current-file-in-explorer` now **preserves your cursor and scroll position** — when it opens the working file from a staged diff, you land exactly where you were reading in the diff instead of jumping to the top. The cursor and top-visible-line are captured from the diff's active side and re-applied (clamped to the working file's length, since a partially-staged file's index and working-tree content can differ).

## [0.8.4] (ethansk fork)

- New: **`better-git-vscode.reveal-current-file-in-explorer`** — **opens the real working file in a normal editor AND reveals/selects it in the Explorer tree**, and crucially it **works from staged diffs**, where VS Code's built-in "Reveal in Explorer" silently does nothing. (Reveal alone only highlights the tree node — it also opens the editable on-disk file so you don't have to press Space/Enter after.) The staged side of a diff is a read-only `git:`-scheme virtual document (the index blob) with no node in the `file:`-based Explorer tree, so the built-in reveal has nothing to select — a confirmed, still-open upstream bug ([microsoft/vscode#240657](https://github.com/microsoft/vscode/issues/240657)). This command resolves that `git:` uri back to the on-disk `file:` path and reveals *that* via the supported [`revealInExplorer`](https://github.com/microsoft/vscode/issues/94720) command (works from unstaged diffs and plain editors too). Bind it to `cmd+shift+e` with `"when": "isInDiffEditor"`.
- Note: go-to-definition / cmd-click in **staged** diffs is a separate VS Code *by-design* limitation ([microsoft/vscode#34034](https://github.com/microsoft/vscode/issues/34034)) — semantic features are disabled on the read-only `git:` index side because results would be inaccurate; they work on the working-tree/unstaged side. Not fixed here (documented in the README).

## [0.8.1] (ethansk fork)

- Fix: "The editor could not be opened because the file was not found" when navigating onto a **staged** file that was newly added or staged for deletion. The staged diff was always built as HEAD ↔ index regardless of git status, so the side that legitimately has no content — HEAD for a brand-new staged file, the index for a staged deletion — pointed `git show` at a blob that doesn't exist, and VS Code's git content provider threw "file not found". The staged diff now picks its sides by git status (newly-added → empty original; staged deletion → empty modified; modified/renamed/copied → HEAD ↔ index as before), using git's empty-tree object as the guaranteed-resolvable empty side, exactly as VS Code's own Source Control does.
- Fix: staged **renames and copies** (the "R" rows) now open — same "file not found" class of bug. The HEAD side was built at the *new* path, but a rename's HEAD content lives at the *old* path, so `git show HEAD:<newpath>` failed and the diff never opened. It now uses the change's `originalUri` for the HEAD side (correct for rename/copy, identical for everything else).
- Generalised across **all** git states so they're navigable + diffable + badge-able: intent-to-add (treated like a new file), type-changed, and **merge-conflict** files (now included in navigation, opened via the conflict / 3-way merge editor, with the "currently reviewing" badge following them). The `GitStatus` table now documents every state. IGNORED is the only state intentionally skipped.

## [0.8.0] (ethansk fork)

- Fix: next-change navigation jumping to the wrong file (or getting stuck) when a file was partially staged / staged-then-edited — such a file appears twice (staged + unstaged) and the position lookup matched by path only, locking onto the wrong copy. Navigation entries are now tagged with their staged/unstaged side, the current side is detected from the active diff, and the matching side is opened.
- New: `shift+alt+z` stages the current file and jumps to the next unstaged file, so you can review-and-stage without clicking the + manually.
- New: `shift+alt+a` — the reverse mirror — stages the current file and jumps to the *previous* unstaged file, for reviewing bottom-to-top.
- New: a **Stage current file** button (a `+` icon) in the editor title bar — top-right, next to the built-in diff/open icons — shown whenever a git repo is open. It stages the file you're viewing *without* navigating, so you can stage from the diff with a click. Backed by a stage-only command `better-git-vscode.stage-current-file` (also in the Command Palette). Shares all of stage-and-advance's logic (no-op on a staged file, change-file safety guard, untracked-aware list); at the first file it falls back to the next instead of stranding you.
- Fix: navigation occasionally jumping to the wrong file (not the visually-next one in the Source Control list). The file-ordering compared names with a naive `a < b`, which diverges from VS Code's list view for numbered files (e.g. `item-2` vs `item-10`, `v2` vs `v10`) and some punctuation. Now uses the same numeric, case-insensitive collator VS Code uses (`compareFileNames`), so the order matches the panel exactly. Affected both staged and unstaged navigation.
- New (opt-in, `better-git-vscode.revealStagedInSourceControl`, default off): also highlight/select staged files in the Source Control view while navigating. Works around a VS Code limitation where `scm.autoReveal` can't reveal staged (`git:`-scheme) diffs by briefly making the file the active editor first so auto-reveal selects its row, then opening the staged diff. Tradeoffs: a brief flash, and partially-staged files highlight the unstaged copy. Tracked upstream at microsoft/vscode#320087.
- New: a `▶` "currently reviewing" badge on the file you're viewing, shown right on the built-in Source Control rows (and Explorer/tabs) via a `FileDecorationProvider` — a supported overlay that needs no patching, no debug port, and triggers no corruption warning. The badge follows you as you navigate. Note: it keys on the file path, so a partially-staged (dual-state) file shows the badge on both its staged and unstaged rows (it marks the file, not the side). The extension now activates `onStartupFinished` so the badge works immediately.
- The "currently reviewing" badge now defaults to a colourful `🔵` (configurable via `better-git-vscode.currentFileBadge`, set empty to disable) for far better visibility — the Source Control panel ignores decoration colours, so an emoji is the most visible option there.
- Navigation now LOOPS: pressing next on the last file wraps to the first (and previous on the first wraps to the last) in a single press, instead of closing the editor and needing an extra press.
- `shift+alt+z` (stage current + advance to next unstaged) now does NOTHING when you're already viewing a *staged* file's diff, instead of jumping to an unstaged file — it's only for working through unstaged files.
- The current-file badge default is now a louder `🔴` (still configurable via `better-git-vscode.currentFileBadge`).
- `shift+alt+z` (stage current + advance to next unstaged): when you stage the LAST unstaged file, it now lands on the PREVIOUS unstaged file instead of closing the editor. It only closes when that was the only unstaged file left.
- Fix: clicking an unstaged file in the Source Control panel and then pressing `shift+alt+z` jumped to the *first* unstaged file instead of the one right after the file you clicked. The command resolved the "current file" from `activeTextEditor`, which doesn't register a Source Control panel click (focus stays on the panel, so the editor reference is stale/empty). It now reads the active diff *tab* — the same source navigation uses — so it stays in sync with whatever you clicked.
- Fix: an intermittent bug where "previous change" navigation would jump to the *last* change instead of the previous one. The looping logic treated "couldn't locate the current file" (-1) the same as "at the first file" (0) and wrapped to the end. It only triggered when the active diff's staged/unstaged side wasn't readable (so a dual-state file's position was guessed wrong) — hence intermittent. Navigation now bails when it can't confidently locate the current file (a re-press works), and only loops at a genuine first/last boundary.
- Fix: untracked (brand-new) files are now included in navigation and stage-and-advance. They were filtered out everywhere (`status !== 7`), so `alt+z` and `shift+alt+z` skipped new files entirely — a real gap when reviewing AI-generated changesets, which add lots of new files. New files are now gathered from both the working-tree and untracked groups (deduped) and opened via `git.openChange` like any other change, so you can review, stage, and advance through them too.
- Fix: the "currently reviewing" badge now follows untracked (new) files too. Git opens an untracked file as a plain file editor (`vscode.open`, not a diff — there's no original side to compare against), and the badge resolver only recognized diff tabs, so the badge vanished on new files. It now also badges a plain-file tab when that file is an actual change.
- Fix: the "currently reviewing" badge now follows **deleted** files (staged and unstaged), and the resolver is general across change types. Two things were missed: (1) a deletion has no working file, so git opens it via `vscode.open` of the HEAD version — a single read-only `git:`-scheme editor, *not* a diff — and the resolver only handled diff tabs; (2) the single-editor fallback required a `file:` uri, but a deletion's editor uri is `git:`. The badge resolver now decodes a single editor's uri through the same general helper that handles `git:` paths, and diffs resolve from whichever side exists (modified else original) — so modify / add / delete / rename / staged variants are all covered without per-status code.
