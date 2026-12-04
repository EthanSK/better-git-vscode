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
