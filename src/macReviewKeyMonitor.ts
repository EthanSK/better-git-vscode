// Sample modifier/review-key release state for keyboard mode gestures and continuous-hold repeat pacing.
import { spawn } from "child_process";
import { ReviewKeyState } from "./keyboardReviewGesture";
import { MonitorProcess } from "./macKeyReleaseMonitor";

// VS Code has no modifier-only key-up API. The bundled helper (native/reviewKeyMonitor.swift) uses the
// CoreGraphics read-only key-state query, confined to the focused Code window. No event tap, input injection,
// permission prompt, shell, global key logger, per-ratchet child or extension-host timer. Only four modifier
// positions are sampled at rest; the four existing navigation positions are read during a modifier gesture. A
// native 10 ms sample observes releases without delaying a single command. Blur/dispose kills this owned child.
// The same sampling used to run inside osascript, where the interpreter cost more than the checks.
// — Claude Opus 5.6
export const parseReviewKeyState = (line: string): ReviewKeyState | undefined => {
    const match = /^state ([01]) ([01]) ([01]) ([01])(?: (\d|1[0-5]))?$/.exec(line);
    if (!match || (match[5] !== undefined && (Number(match[5]) !== 0) !== (match[3] === "1"))) { return undefined; }
    return { option: match[1] === "1", shift: match[2] === "1", navigation: match[3] === "1", usedShift: match[4] === "1",
        ...(match[5] === undefined ? {} : { navigationKeys: Number(match[5]) }) };
};

export class MacReviewKeyMonitor {
    private child: MonitorProcess | undefined;
    private disposed = false;
    constructor(private readonly executable: string, private readonly sample: (state: ReviewKeyState) => void,
        private readonly reset: () => void, private readonly log: (message: string) => void,
        private readonly options: { platform?: string; spawn?: (file: string, args: readonly string[]) => MonitorProcess } = {}) {}

    focus(focused: boolean): void {
        // VS Code also emits window-state events for activity/idle changes with the same focused value.
        // Restarting here used to lose the first Option–Shift tap after idle or cancel an unfinished set.
        // Preserve a live reader; a reader that exited is absent and can still restart on the next event.
        if (focused === (this.child !== undefined)) { return; }
        this.stop();
        if (!focused || this.disposed || (this.options.platform ?? process.platform) !== "darwin") { return; }
        let buffer = "";
        let child: MonitorProcess;
        try {
            const args = ["review", String(process.pid)];
            child = this.options.spawn ? this.options.spawn(this.executable, args)
                : spawn(this.executable, args, { stdio: ["pipe", "pipe", "ignore"] }) as unknown as MonitorProcess;
        } catch { this.log("Keyboard modifier monitor could not start."); return; }
        this.child = child;
        this.log("Keyboard modifier monitor started.");
        let receivedSample = false;
        child.stdout?.on("data", (chunk: Buffer | string) => {
            if (this.child !== child) { return; }
            buffer += typeof chunk === "string" ? chunk : chunk.toString("utf8");
            if (buffer.length > 4096) { this.stop(); this.log("Keyboard modifier monitor rejected oversized output."); return; }
            let end: number;
            while ((end = buffer.indexOf("\n")) >= 0) {
                const line = buffer.slice(0, end); buffer = buffer.slice(end + 1);
                const state = parseReviewKeyState(line);
                if (!state) { this.stop(); this.log("Keyboard modifier monitor rejected invalid output."); return; }
                // One liveness receipt per child, never per key/ratchet and never typed key contents.
                if (!receivedSample) { receivedSample = true; this.log("Keyboard modifier monitor received its first sample."); }
                this.sample(state);
            }
        });
        const failed = () => {
            if (this.child !== child) { return; }
            this.stop(); this.log("Keyboard modifier monitor stopped; pending keyboard review cancelled.");
        };
        child.on("error", failed); child.on("exit", failed);
    }

    dispose(): void { this.disposed = true; this.stop(); }
    private stop(): void {
        const child = this.child; this.child = undefined;
        child?.kill(); this.reset();
    }
}
