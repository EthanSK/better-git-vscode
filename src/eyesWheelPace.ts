// Remember the physical Eyes wheel detents of one side-button hold, so a wheel-click Play can continue
// at the pace Ethan was just scrolling. Pure and VS Code-free: the non-GUI suite checks every rule.
// Ethan (2026-12-04): click the wheel "very briefly after ... scrolling" and Play should "go to the next
// change automatically, but at the same speed as we were just scrolling". — Claude Opus 5.5

export type EyesWheelDirection = "next" | "previous";

// One timestamped Eyes wheel detent that reached Better Git. Agentic Mouse coalesces in-flight events
// upstream; only delivered detents are measured, never reconstructed suppressed ones. — Claude Opus 5.5
export interface EyesWheelSample {
    // Agentic Mouse's physical `wheelAtMs`, not the URI delivery time.
    readonly at: number;
    readonly direction: EyesWheelDirection;
    // The detent qualified for the established fast page/visible-hunk step, including a busy detent
    // that only updated the measured speed.
    readonly fast: boolean;
    // Local `Date.now()` when this detent started an actual step. Absent for a busy detent.
    readonly movedAt?: number;
}

// A pace frozen for one fresh Play click. — Claude Opus 5.5
export interface EyesPlayPace {
    // Start-to-start step cadence, measured from physical wheel time.
    readonly intervalMs: number;
    readonly fast: boolean;
    readonly samples: number;
    // Local wall time when the most recent wheel step actually started. Play continues from it.
    readonly anchorAt?: number;
}

export type EyesPlayPaceResult =
    | { readonly pace: EyesPlayPace; readonly reason?: undefined }
    | { readonly pace?: undefined; readonly reason: string };

// Bounded pacing rules, chosen conservatively. Every miss falls back to today's default Play pace.
// — Claude Opus 5.5
// No human-pause limit: Ethan (2026-12-11) needs "a few seconds" between scrolling and the wheel click, and
// the pace belongs to the hold just as Agentic Mouse keeps its direction. The 750 ms Play lease still bounds
// only the click packet's own delivery, never this pause. The previous 600 ms window removed that forgiveness.
// — Claude Opus 5.5
// Detents further apart than this are separate deliberate presses, not one continuous scroll.
export const EYES_PLAY_PACE_MAX_GAP_MS = 500;
// One display frame: a measured cadence never asks for two steps inside the same 60 Hz frame.
export const EYES_PLAY_PACE_MIN_INTERVAL_MS = 16;
// Two delivered detents are enough to time a short scroll. Use more when present.
const EYES_PLAY_PACE_MIN_SAMPLES = 2;
// The latest few detents decide the pace, so speeding up or slowing down just before the click counts.
const EYES_PLAY_PACE_WINDOW = 4;
const EYES_WHEEL_LEDGER_LIMIT = 16;

// Append one delivered detent. Callers already reject out-of-order, future and invalid timestamps;
// this also keeps detents from before the hold began out of the cadence sample. — Claude Opus 5.5
export const recordEyesWheelSample = (
    ledger: EyesWheelSample[] | undefined, sample: EyesWheelSample, holdStartedAt: number,
): EyesWheelSample[] | undefined => {
    if (!Number.isSafeInteger(sample.at) || sample.at <= holdStartedAt) { return ledger; }
    const last = ledger?.[ledger.length - 1];
    if (last && sample.at <= last.at) { return ledger; }
    const next = ledger ?? [];
    next.push(sample);
    if (next.length > EYES_WHEEL_LEDGER_LIMIT) { next.splice(0, next.length - EYES_WHEEL_LEDGER_LIMIT); }
    return next;
};

// Estimate the pace for a click at physical time `clickAt`, however long after this hold's latest scroll.
// The physical wheel may still be scrolling when the click is processed: later detents stay in the ledger
// for the next click, but cannot decide this click's pace. They can still anchor timing because they were
// real steps. After a long pause the anchor is far in the past, so the first step starts at once.
// — Claude Opus 5.5
export const estimateEyesPlayPace = (
    ledger: readonly EyesWheelSample[] | undefined, direction: EyesWheelDirection, clickAt: number,
): EyesPlayPaceResult => {
    const all = ledger ?? [];
    const prior = all.filter(sample => sample.at <= clickAt);
    const last = prior[prior.length - 1];
    if (!last) { return { reason: "no wheel before the click" }; }
    if (last.direction !== direction) { return { reason: "wheel went the other way" }; }
    let first = prior.length - 1;
    while (first > 0 && prior[first - 1].direction === direction
        && prior[first].at - prior[first - 1].at <= EYES_PLAY_PACE_MAX_GAP_MS) { first--; }
    const burst = prior.slice(first);
    if (burst.length < EYES_PLAY_PACE_MIN_SAMPLES) { return { reason: "too few wheel steps" }; }
    const window = burst.slice(-EYES_PLAY_PACE_WINDOW);
    const later = window.slice(1);
    const intervals = later.map((sample, index) => sample.at - window[index].at).sort((a, b) => a - b);
    // Lower median: one slow file open cannot stretch the pace, and Play's one-step-in-flight rule
    // already absorbs a genuinely slow step.
    const measured = intervals[(intervals.length - 1) >> 1];
    const intervalMs = Math.min(EYES_PLAY_PACE_MAX_GAP_MS, Math.max(EYES_PLAY_PACE_MIN_INTERVAL_MS, measured));
    // Fast only when most measured detents used the fast step; a tie keeps the precise step.
    const fast = later.filter(sample => sample.fast).length * 2 > later.length;
    let anchorAt: number | undefined;
    for (let index = all.length - 1; index >= 0 && anchorAt === undefined; index--) { anchorAt = all[index].movedAt; }
    return { pace: { intervalMs, fast, samples: window.length, anchorAt } };
};
