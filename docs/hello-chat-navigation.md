# Hello Chat navigation

Better Git exposes four one-shot review actions for local Hello Chat on macOS.
Built-in phrases and custom commands use the same action values.

The [versioned JSON contract](hello-chat-navigation-v1.json) is the editable
source for the facts below and for Better Git's TypeScript constants. Run
`npm run protocol:generate` after editing it.

<!-- BEGIN HELLO CHAT facts -->
## Version 1

| Action | Better Git owner |
| --- | --- |
| `next-change` | `better-git-vscode.next-scm-change` |
| `previous-change` | `better-git-vscode.previous-scm-change` |
| `next-file` | `better-git-vscode.next-changed-file` |
| `previous-file` | `better-git-vscode.previous-changed-file` |

Discover endpoints at `/tmp/better-git-voice-{uid}/vscode-{codePid}-{extensionHostPid}-{uuid}.sock`.
The admission window is 3000 ms from the phrase's original timestamp.
A request frame can use up to 512 bytes including its newline.

| Action outcome | Meaning |
| --- | --- |
| `moved` | Better Git observed a different tab, file, selection, or viewport in the bound worktree. |
| `no-change` | The navigation completed and the observed review view did not change. |
| `refused` | Better Git declined to start. |
| `unknown` | Better Git could no longer confirm the outcome after the action started. A lost connection after sending execute has the same meaning to the client. |
<!-- END HELLO CHAT facts -->

## Sending a request

When the phrase is accepted, capture the foreground VS Code application's PID, a
new UUID v4, and the current Unix time in integer milliseconds. VS Code must
already be foreground. Substitute the values in the endpoint templates above.
Use matching sockets owned by the current user under the owner-only directory.
The Code PID is the native app PID. Multiple workbench windows can share it.

Messages are UTF-8 JSON objects followed by one newline. Open a separate
connection to each candidate and send this probe with the phrase's original ID
and time.

<!-- BEGIN HELLO CHAT probe -->
```json
{"version":1,"type":"probe","id":"b21532d0-6d21-48a6-9f0b-bf0bd2193a52","issuedAtMs":1796000000000,"action":"next-change"}
```
<!-- END HELLO CHAT probe -->

The server replies with `version`, `id` and `status`. A focused workbench with a
valid current review file replies `ready` and keeps the connection open. A
valid probe declined by the workbench replies `refused` and closes. Malformed
frames close the connection. There is no tab, file path, text, or worktree name
in the reply. The open connection holds that workbench's exact tab and repo.

When exactly one connection returns `ready`, close the others. Recheck the
foreground Code PID immediately before sending this second frame on the
original connection. The admission window applies to both probe and action.
Future dates are refused.

<!-- BEGIN HELLO CHAT execute -->
```json
{"version":1,"type":"execute","id":"b21532d0-6d21-48a6-9f0b-bf0bd2193a52"}
```
<!-- END HELLO CHAT execute -->

The server returns one final reply and closes the connection.

A focus change, editor or worktree switch, worktree link in progress, or active
keyboard or pointer review hold can invalidate the request. A fresh request
uses a new UUID. Several valid requests can move within the same tab in order.
When a request moves to another file, a request probed against the old tab will
be refused. Wait for the result before probing the new tab. Never resend an
execute whose outcome is uncertain. The transport has no Stage or Undo action.
