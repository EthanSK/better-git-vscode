// Better Git's display monitor publishes the initial display list and changes as JSON lines.
// The profile writer owns stdin. EOF also ends the helper if VS Code crashes. — GPT-6.3 Astra
import AppKit

// Keep the display UUID and logical dimensions used by the existing settings. Never read
// pixels or window titles. Releasing both Create results matters in a long-lived process.
// Found and fixed by GPT-6.3 Astra.
func publishDisplays() {
    autoreleasepool {
        var displays: [[String: Any]] = []
        for screen in NSScreen.screens {
            guard let number = screen.deviceDescription[NSDeviceDescriptionKey("NSScreenNumber")] as? NSNumber
                else { return }
            let id = number.uint32Value
            let uuid = CGDisplayCreateUUIDFromDisplayID(id)?.takeRetainedValue()
            let value = uuid.map { CFUUIDCreateString(nil, $0) as String } ?? ""
            displays.append(["uuid": value, "width": screen.frame.width,
                             "height": screen.frame.height, "builtIn": CGDisplayIsBuiltin(id) != 0])
        }
        guard !displays.isEmpty, var bytes = try? JSONSerialization.data(withJSONObject: displays)
            else { return }
        bytes.append(10)
        FileHandle.standardOutput.write(bytes)
    }
}

let app = NSApplication.shared
app.setActivationPolicy(.prohibited)
let screenChange = NotificationCenter.default.addObserver(
    forName: NSApplication.didChangeScreenParametersNotification, object: nil, queue: .main
) { _ in publishDisplays() }
let wake = NSWorkspace.shared.notificationCenter.addObserver(
    forName: NSWorkspace.didWakeNotification, object: nil, queue: .main
) { _ in publishDisplays() }
publishDisplays()
DispatchQueue.global().async {
    while readLine() != nil {}
    exit(0)
}
app.run()
