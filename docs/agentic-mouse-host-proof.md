# Running-host proof for Default eyes entry

The Agentic Mouse Default page starts fresh holds in eyes review without relying on a startup mode URL arriving after button-down. In Better Git 1.3.2, physical Razer side buttons 5 and 8 use Control-Option-F17/F13 so the shortcut does not overlap Agent Flow's recording modifiers. Both directions retain the same review command and SCM ordering. Older Agentic Mouse builds use their established fallback until the matching version is installed.

The canonical producer and schema are in [reviewHostCapability.ts](../src/reviewHostCapability.ts). On macOS, a Production activation publishes only after registering its commands. Development/Test hosts never advertise into the normal integration. The private directory is `~/Library/Application Support/BetterGit/active-hosts`; each activation owns `<hostPid>-<activationId>.json`. Writes use an atomic rename and mode 0600 in a newly created mode-0700 directory. Receipts contain the extension version, the `atomic-default-eyes-begin-v2` capability, activation identity, and Code/extension-host PIDs and start times. They contain no workspace, file or window-title data.

Both sides normalize `/bin/ps -o lstart=` under `LC_ALL=C,TZ=UTC` by trimming and collapsing whitespace. The companion validates bounded schema/size, filename PID/UUID, actual process paths/start identities and the complete current normal extension-host PID set from `code --status`. Installed files are not proof of a running host. Missing, stale or mismatched proof cannot enable unknown commands.

The companion refreshes from directory, process and session events, coalescing work already in progress; it uses its existing short Karabiner lease. No polling service or input wait is added. Unrelated process forks trigger revalidation, and the supported path can return automatically when the same qualified host set remains. A hold retains the branch selected on button-down even if proof expires or changes during it, preserving its release, cancellation and compatibility-startup identity.

Each producer removes only its unique receipt on disposal. A new activation also prunes up to 128 recognized receipts whose host PIDs have exited, after publishing its own readiness. It preserves live hosts, malformed/unrelated files, other owners and unknown process errors. This bounds crash cleanup work without periodic jobs; receivers never rewrite producer receipts.

Legacy bindings, the entered VS Code page and wand remain separate. For a hold that selected the new begin binding, the companion's startup hint carries `initial=1` and is ignored by Better Git. A legacy hold keeps its unmarked startup hint. Explicit in-hold toggles retain their existing transport; this contract does not claim broader stale-toggle or pre-readiness-toggle behavior has changed.

## Eyes Play

A wheel click after a held Eyes scroll asks Better Git to keep reviewing in that direction. Both mouse sources use the existing nonactivating VS Code URI bridge and the running-host `continuous-eyes-review-v1` capability. The wire parser and lease settings live in [mouseEyesPlayback.ts](../src/mouseEyesPlayback.ts).

The start packet binds to the exact current focused, stage-ready Eyes hold. Renewal keeps playback alive on the same hold and never starts it. The side button still finishes the current review and owns its staging and Undo. The extension stops scheduling work at release, cancellation, a changed review owner or the worktree edge.

Better Git estimates the pace from timestamped wheel detents delivered to the current hold. A click within 600 ms of a measured scroll in the same direction keeps its approximate start-to-start interval and precise or fast step. The existing navigation path finishes each step before another can start. A click after a pause or a single detent uses the default precise step and the 50 ms after-step interval.

When all running hosts advertise `continuous-eyes-review-click-v2`, the mouse sends a fresh ID and current direction on every middle click. A fresh click can start after the previous playback stopped. During playback, the exact same hold can adopt the new ID, direction and pace for its next step. Late packets for the previous ID cannot redirect, retune or stop that step.

## Immediate Eyes and explicit quick Undo (1.7.0)

The matching Agentic Mouse companion owns physical hold classification. With its old single-tap setting off (the factory default), button-down emits the existing modern BEGIN with `initialMode: changes`, then READY immediately. No receiver timer or new repeat engine is introduced. Normal FINISH followed by terminal F15 excludes an untouched Eyes preview, including a quick release. A hold received while the selected worktree loads captures only that exact destination after it becomes visible; releasing first retires it without staging.

The same private activation receipt now additionally advertises `explicit-mouse-undo-v1`, after its handler is registered. The schema and existing three capabilities remain unchanged. The companion requires this token and `atomic-default-eyes-begin-v2` in the same current all-host proof before selecting default immediate Eyes. Missing, old or mixed hosts cannot silently select a path without quick Undo. Legacy tap mode may retain its compatible readiness-based admission.

The internal command `better-git-vscode.cancel-mouse-hold-and-undo` accepts exactly one physical source, `corsair` or `razer`. Its keyboard adapters are Control-Option-Command-F16 for Corsair and Control-Option-F16 for Razer. It requires focused Code and the exact active latest hold for that source, with no queued release. It synchronously consumes the hold, then reuses the existing cancellation and serialized exact-stage Undo owners once. Missing, invalid, other-source, nonphysical, duplicate, released or background requests do nothing; there is no global Undo fallback. View-restoration failure does not discard a deliberate Undo, matching the older pre-ready chord policy.

The companion classifies only the second adjacent-cancel press against its captured owner-down ingress: below 200 ms requests explicit Undo; at or above 200 ms uses existing cancel-only. This does not schedule a default readiness timer. The optional old tap/hold setting retains a native 200 ms readiness timer and its established pre-ready chord. Unrelated typing no longer cancels that optional timer; no new global key listener is added to reproduce Karabiner's incidental cancellation of already-consumed keys. Both mice and both mode pages share this policy. Exact-device Karabiner routing remains the transport.


The additional `explicit-mouse-cancel-v1` capability registers `better-git-vscode.cancel-mouse-hold` over Control-Option-Command-F14 (Corsair) and Control-Option-F14 (Razer). It accepts exactly one physical source and requires the focused window's latest active matching hold with no queued release. It calls the same cancellation owner only: no Git, Undo or global fallback. Repeated, missing and other-source requests are inert. The sender must prove the original captured Code/host lifetime, foreground, device, session and permission before this cleanup; losing proof cannot redirect it to another host. Default immediate entry requires this token along with atomic Eyes and explicit Undo in the same current all-host proof. Actual unknown/changed proof still refuses new entry; a duplicate filesystem event is not permission to retain a changed activation or capability set.


A short F14 release is still pending navigation rather than an accepted Git transaction: an explicit cancel before its queued F15 action runs prevents that navigation. A FINISH already accepted into `releaseQueued` remains owned by its saved staging transaction and cannot be cancelled by this adapter.

## Navigation click on physical release

`release-click-navigation-v1` adds `better-git-vscode.release-mouse-navigation-click` on Control-Option-Command-F12 (Corsair) and Control-Option-F12 (Razer). It accepts exactly one physical source, using the active latest hold's captured direction. It refuses background, queued/short release, experimental button-down navigation, missing and other-source requests. It consumes a valid owner synchronously before a duplicate can enter.

Agentic Mouse chooses this command only when the same captured physical hold has had no wheel, Play, selection, mode or cancel interaction. Duration is irrelevant: there is no click threshold, readiness timer or artificial delay. The sender must prove its captured Code/host/generation/session ownership through the existing all-host proof; the source-only keyboard command cannot independently distinguish two generations of the same mouse. Missing or mixed capability proof cannot enable this route.

The adapter calls the existing ordinary navigation handoff, `navigateAfterReview`. An untouched modern Eyes preview stays unstaged and moves once. A populated receiver set still finishes through its captured batch/Undo transaction and shares that one advance, rather than being discarded. Ordinary interacted holds retain FINISH and release-to-stage. A release while the exact worktree is still loading or its view is waiting for capture cancels that accepted intent without navigation, stage or Undo, so later readiness cannot revive it. Normal queued clicks in an already-bound view retain their order.

Legacy F14/F15 and the user's Razer F15 override remain unchanged. Neither chained Cancel+Next nor FINISH+Next is used. Existing native H Chat navigation continues to use its separate supported navigation owners; this physical-release adapter does not fabricate a mouse hold for another caller.
