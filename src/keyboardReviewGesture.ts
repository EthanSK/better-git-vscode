// Ethan's keyboard mode cycle: hold Option, tap/release Shift, then release all gesture keys to stage.
// Ethan: after entering, taps alternate eyes <-> explosion, never through normal with an unfinished set.
// Shift RELEASE is the toggle, while Option stays held. Releasing all gesture keys commits; pressing a
// navigation key with Option+Shift instead consumes the tap and preserves the old immediate-stage shortcut.
// This only interprets physical state. Shared review selection/Git/Undo remain in extension.ts.
export type KeyboardReviewMode = "normal" | "changes" | "files";
export interface ReviewKeyState {
    option: boolean; shift: boolean; navigation: boolean; usedShift: boolean;
    navigationKeys?: number; // Physical Z/X/comma/period bits for held-repeat pacing; no text/key logging.
}

export class KeyboardReviewGesture {
    mode: KeyboardReviewMode = "normal";
    private previous: ReviewKeyState | undefined;
    private shiftTap = false;
    private consumed = false;
    private blocked = false;
    private collecting = false;

    constructor(private readonly cycle: (mode: KeyboardReviewMode) => void,
        private readonly release: () => void,
        private readonly currentReviewMode?: () => KeyboardReviewMode) {}

    // Option+Shift+Next/Previous completes any marked batch in its command handler, then owns the chord so its eventual release cannot finish a second time.
    consumeStageShortcut(): void { this.consumed = true; this.shiftTap = false; this.collecting = false; this.mode = "normal"; }

    cancel(): void {
        this.mode = "normal"; this.collecting = false; this.shiftTap = false; this.blocked = true;
    }

    reset(): void { this.cancel(); this.previous = undefined; this.consumed = false; }

    sample(state: ReviewKeyState): void {
        const previous = this.previous;
        this.previous = state;
        if (!previous) {
            // A key already held as the window gains focus is never a completed Shift tap.
            this.blocked = state.shift || state.navigation;
            return;
        }
        const allUp = !state.option && !state.shift && !state.navigation;
        if (this.blocked) { if (allUp) { this.blocked = false; this.consumed = false; } return; }
        if (state.shift && !previous.shift) {
            this.shiftTap = state.option && !state.navigation;
            this.consumed = false;
        }
        if (state.navigation || state.usedShift) { this.shiftTap = false; }
        if (previous.shift && !state.shift) {
            if (state.option && this.shiftTap && !this.consumed) {
                // The real review owns its mode. A rejected/retired begin must not leave this interpreter
                // one tap ahead and make a fresh review enter explosion instead of Ethan's default eyes.
                const currentMode = this.currentReviewMode?.() ?? this.mode;
                this.mode = currentMode === "changes" ? "files" : "changes";
                this.collecting = true;
                this.cycle(this.mode);
            }
            this.shiftTap = false;
        }
        if (allUp) {
            const finish = this.collecting && !this.consumed;
            this.collecting = false; this.mode = "normal"; this.consumed = false;
            if (finish) { this.release(); }
        }
    }
}
