// Better Git's keyboard reader. VS Code has no key-up event, so keyboard batches and the one-stage-per-hold
// guard read a few physical key positions from macOS. It never reads which other key was typed, needs no
// permission, and exits with its Code window. It replaced two osascript processes: the checks and their 10 ms
// pace are the same, without running a JavaScript interpreter for every check. — Claude Opus 5.6
import CoreGraphics
import Darwin

// Physical Z, X, comma and period. Their order is the bit order of the navigation mask below.
let navigationKeys: [CGKeyCode] = [6, 7, 43, 47]

// `review <Code process ID>` runs only while a Code window is focused. It prints
// `state <Option> <Shift> <navigation> <Shift used> <navigation mask>` when something changes.
// Keep the 10 ms pace: a slower one can miss a quick Shift tap. — Claude Opus 5.6
func reviewKeys(parent: pid_t) {
    var last = -1, ticks = 0, keyDowns: UInt32 = 0
    var used = false, priorShift = false, priorNavigation = false
    while true {
        ticks += 1
        if ticks % 100 == 0 && getppid() != parent { return }
        let option = isDown(58) || isDown(61)
        let shift = isDown(56) || isDown(60)
        // At rest only Option and Shift are read. Navigation keys matter once a gesture has started.
        var mask = 0
        if option || shift || priorShift || priorNavigation {
            for (bit, key) in navigationKeys.enumerated() where isDown(key) { mask |= 1 << bit }
        }
        if shift || priorShift {
            // Any other key makes this a shortcut or text selection, not a bare Shift tap. This is only a
            // count of key presses, so it cannot say which key it was.
            let count = CGEventSource.counterForEventType(.combinedSessionState, eventType: .keyDown)
            if !priorShift { used = false; keyDowns = count }
            if count != keyDowns || (shift && mask != 0) { used = true }
        }
        let state = mask << 3 | (used ? 4 : 0) | (shift ? 2 : 0) | (option ? 1 : 0)
        if state != last {
            print("state \(option ? 1 : 0) \(shift ? 1 : 0) \(mask != 0 ? 1 : 0) \(used ? 1 : 0) \(mask)")
            last = state
        }
        if !shift { used = false }
        priorShift = shift
        priorNavigation = mask != 0
        usleep(10_000)
    }
}

// `release` waits on input without using the processor. Each `<id> <key code>` line is answered once that key
// is up, or after 15 seconds. The id keeps a late answer from ending a newer hold. — Claude Opus 5.6
func answerReleaseRequests() {
    while let line = readLine() {
        let fields = line.split(separator: " ", omittingEmptySubsequences: false)
        guard fields.count == 2, isNumber(fields[0], digits: 9), isNumber(fields[1], digits: 3) else {
            print("invalid")
            continue
        }
        guard let key = CGKeyCode(fields[1]), navigationKeys.contains(key) else {
            print("rejected \(fields[0])")
            continue
        }
        let deadline = clock_gettime_nsec_np(CLOCK_UPTIME_RAW) + 15_000_000_000
        var down = isDown(key)
        while down && clock_gettime_nsec_np(CLOCK_UPTIME_RAW) < deadline {
            usleep(10_000)
            down = isDown(key)
        }
        print("\(down ? "timeout" : "released") \(fields[0])")
    }
}

func isDown(_ key: CGKeyCode) -> Bool { CGEventSource.keyState(.combinedSessionState, key: key) }

func isNumber(_ text: Substring, digits: Int) -> Bool {
    (1...digits).contains(text.utf8.count) && text.utf8.allSatisfy { (48...57).contains($0) }
}

setlinebuf(stdout) // A pipe would otherwise hold the lines back.
let arguments = CommandLine.arguments
if arguments.count == 3, arguments[1] == "review", let parent = pid_t(arguments[2]) {
    reviewKeys(parent: parent)
} else if arguments.count == 2, arguments[1] == "release" {
    answerReleaseRequests()
} else {
    exit(64)
}
