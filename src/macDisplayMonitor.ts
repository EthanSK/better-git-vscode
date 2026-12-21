// One native display listener for the profile's elected writer. The extension reuses the
// last snapshot on focus and preference changes. Found and fixed by GPT-6.3 Astra.
import { ChildProcessWithoutNullStreams, spawn } from "child_process";
import { createInterface } from "readline";
import { MacDisplay } from "./gitDiffViewDisplayMatch";

export function parseDisplays(line: string): MacDisplay[] {
    const result: unknown = JSON.parse(line);
    if (!Array.isArray(result) || !result.length || !result.every((display) =>
        display && typeof display.uuid === "string" && typeof display.builtIn === "boolean"
        && Number.isFinite(display.width) && Number.isFinite(display.height)
        && display.width > 0 && display.height > 0)) {
        throw new Error("Unexpected display monitor result");
    }
    return result;
}

export class MacDisplayMonitor {
    private child?: ChildProcessWithoutNullStreams;
    private snapshot?: MacDisplay[];
    constructor(
        private readonly executable: string,
        private readonly changed: () => void,
        private readonly report: (error: unknown) => void,
        private readonly launch = (file: string) => spawn(file, []),
    ) {}

    // Never launch another process to check for a change. After a failure a real focus
    // or preference event can reconnect, without a background relaunch loop. — GPT-6.3 Astra
    current(): MacDisplay[] | undefined {
        if (!this.child) {
            const child = this.child = this.launch(this.executable);
            const lines = createInterface({ input: child.stdout });
            child.stderr.resume();
            const failed = (error: unknown): void => {
                if (this.child !== child) { return; }
                this.dispose();
                this.report(error);
            };
            child.on("error", failed);
            child.stdin.on("error", failed);
            lines.on("error", failed);
            child.once("close", (code, signal) => {
                lines.close();
                failed(new Error(`Display monitor stopped (${signal ?? code})`));
            });
            lines.on("line", line => {
                if (this.child !== child) { return; }
                try { this.snapshot = parseDisplays(line); }
                catch (error) { this.report(error); return; }
                this.changed();
            });
        }
        return this.snapshot;
    }

    dispose(): void {
        const child = this.child;
        this.child = undefined;
        this.snapshot = undefined;
        child?.stdin.end();
        if (child?.pid && child.exitCode === null && !child.signalCode) { child.kill(); }
    }
}
