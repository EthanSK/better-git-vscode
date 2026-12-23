// Runs the real keyboard helper source with scripted key positions in place of macOS's, so its sampling and
// request protocol are covered without pressing keys. Needs Apple's Swift compiler, as the build does; skipped
// elsewhere. Real keys, processor use and the packaged binary still need a Mac test. — Claude Opus 5.6
import * as assert from "assert";
import { execFileSync } from "child_process";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { parseReviewKeyState } from "../../macReviewKeyMonitor";

// Declared before the helper source, these replace macOS's key reads, sleep and clock. FRAMES holds one
// `<keys down>:<key presses so far>` entry per 10 ms check; the last one repeats while answering requests.
const SCRIPTED_KEYS = `
import CoreGraphics
import Darwin
let frames = String(cString: getenv("FRAMES")).split(separator: "|", omittingEmptySubsequences: false).map { entry -> (Set<CGKeyCode>, UInt32) in
    let parts = entry.split(separator: ":", omittingEmptySubsequences: false)
    return (Set(parts[0].split(separator: ",").map { CGKeyCode($0)! }), UInt32(parts[1])!)
}
var frame = 0
enum CGEventSource {
    static func keyState(_ state: CGEventSourceStateID, key: CGKeyCode) -> Bool { frames[min(frame, frames.count - 1)].0.contains(key) }
    static func counterForEventType(_ state: CGEventSourceStateID, eventType: CGEventType) -> UInt32 { frames[min(frame, frames.count - 1)].1 }
}
@discardableResult func usleep(_ microseconds: UInt32) -> Int32 {
    precondition(microseconds == 10_000)
    frame += 1
    if frame == frames.count && CommandLine.arguments[1] == "review" { exit(0) }
    return 0
}
func clock_gettime_nsec_np(_ clock: clockid_t) -> UInt64 { UInt64(frame) * 1_000_000_000 }
`;

suite("Native keyboard helper", () => {
    let directory: string | undefined;
    let helper: string;

    suiteSetup(function () {
        this.timeout(120_000);
        if (process.platform !== "darwin") { this.skip(); }
        try { execFileSync("/usr/bin/xcrun", ["--find", "swiftc"], { stdio: "ignore" }); } catch { this.skip(); }
        directory = fs.mkdtempSync(path.join(os.tmpdir(), "better-git-keys-"));
        const source = path.join(directory, "reviewKeyMonitor.swift");
        helper = path.join(directory, "review-key-monitor");
        const native = path.resolve(__dirname, "../../../src/native/reviewKeyMonitor.swift");
        fs.writeFileSync(source, SCRIPTED_KEYS + fs.readFileSync(native, "utf8"));
        execFileSync("/usr/bin/xcrun", ["swiftc", source, "-o", helper], { stdio: "pipe" });
    });
    suiteTeardown(() => { if (directory) { fs.rmSync(directory, { recursive: true, force: true }); } });

    const run = (args: string[], frames: string[], input = ""): string[] =>
        execFileSync(helper, args, { encoding: "utf8", input, timeout: 5000, env: { FRAMES: frames.join("|") } })
            .split("\n").filter(line => line);
    const review = (...frames: string[]): string[] => {
        const lines = run(["review", String(process.pid)], frames);
        for (const line of lines) { assert.ok(parseReviewKeyState(line), `the extension accepts "${line}"`); }
        return lines;
    };

    test("reports each modifier change once, including the shortest Shift tap", () => {
        assert.deepStrictEqual(review(":0", ":0", "58:0", "58:0", "58,56:0", "58:0", ":0", ":0"), [
            "state 0 0 0 0 0", "state 1 0 0 0 0", "state 1 1 0 0 0", "state 1 0 0 0 0", "state 0 0 0 0 0",
        ]);
        assert.deepStrictEqual(review("61:0", "61,60:0"), ["state 1 0 0 0 0", "state 1 1 0 0 0"], "the right-hand keys count too");
    });

    test("another key makes the held Shift a shortcut until the next press", () => {
        assert.deepStrictEqual(review("58:4", "58,56:4", "58,56:5", "58:5", "58:5", "58,56:5", "58:5"), [
            "state 1 0 0 0 0", "state 1 1 0 0 0", "state 1 1 0 1 0", "state 1 0 0 1 0", "state 1 0 0 0 0",
            "state 1 1 0 0 0", "state 1 0 0 0 0",
        ]);
        assert.deepStrictEqual(review("58,56:0", "58:1"), ["state 1 1 0 0 0", "state 1 0 0 1 0"], "a key pressed as Shift lifts still counts");
    });

    test("tracks each navigation key until it is up, even after both modifiers are released", () => {
        assert.deepStrictEqual(review("58:0", "58,56:0", "58,56,7:1", "7:1", ":1", "7:2"), [
            "state 1 0 0 0 0", "state 1 1 0 0 0", "state 1 1 1 1 2", "state 0 0 1 1 2", "state 0 0 0 0 0",
        ], "a navigation key alone, outside a gesture, is not read");
        assert.deepStrictEqual(review("58,6:0", "58,7:0", "58,43:0", "58,47:0", "58,6,7,43,47:0").map(line => line.split(" ")[5]),
            ["1", "2", "4", "8", "15"]);
    });

    test("stops when its Code window is gone", () => {
        const frames = Array.from({ length: 150 }, (_, index) => index % 2 ? "58:0" : ":0");
        assert.strictEqual(run(["review", "1"], frames).length, 99, "the parent is checked every 100 samples");
        assert.strictEqual(review(...frames).length, 150);
    });

    test("answers each release request by id and rejects anything but the four stage keys", () => {
        assert.deepStrictEqual(run(["release"], ["7:0", "7:0", ":0"], "1 7\n2 47\n"), ["released 1", "released 2"]);
        assert.deepStrictEqual(run(["release"], [":0"], "3 56\nx 7\n4 7 extra\n1234567890 7\n5 1000\n6 6\n"),
            ["rejected 3", "invalid", "invalid", "invalid", "invalid", "released 6"]);
        assert.deepStrictEqual(run(["release"], ["43:0"], "9 43\n"), ["timeout 9"]);
    });
});
