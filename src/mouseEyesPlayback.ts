// Own the short Agentic Mouse Play lease. The existing Eyes step still owns navigation and pending stage marks.
import { EYES_PLAY_PACE_MIN_INTERVAL_MS, EyesPlayPace, EyesPlayPaceResult } from "./eyesWheelPace";
import { KEYBOARD_NAVIGATION_REPEAT_MS } from "./keyboardNavigationRepeat";

export const CONTINUOUS_EYES_REVIEW_CAPABILITY = "continuous-eyes-review-v1";
export const CONTINUOUS_EYES_CLICK_CAPABILITY = "continuous-eyes-review-click-v2";
export const EYES_PLAYBACK_LEASE_MS = 750;

type PlaybackSource = "corsair" | "razer";
type PlaybackDirection = "next" | "previous";
type PlaybackAction = PlaybackDirection | "renew" | "stop";
interface PlaybackPacket { source: PlaybackSource; id: string; action: PlaybackAction; at: number; }
interface PlaybackOwner {
    hold: object;
    startedAt: number;
    isCurrent(): boolean;
    // The just-delivered wheel pace for a fresh click at physical time `clickAt`. — Claude Opus 5.5
    pace?(direction: PlaybackDirection, clickAt: number): EyesPlayPaceResult;
    step(direction: PlaybackDirection, stillPlaying: () => boolean, fast: boolean): Promise<boolean>;
}
interface PlaybackRun {
    owner: PlaybackOwner;
    key: string;
    direction: PlaybackDirection;
    lastPacketAt: number;
    expiresAt: number;
    // A fresh click chooses step size and timing basis; physical wheel input can adjust its interval.
    // Renewals only keep the existing run alive. — Claude Opus 5.5; GPT-6.1 Sol
    // `lastStepAt` and `settledAt` use the monotonic clock of the most recent actual step. — Claude Opus 5.5
    pace?: EyesPlayPace;
    intervalMs: number;
    lastSpeedWheelAt: number;
    lastStepAt: number;
    settledAt?: number;
    stepping: boolean;
}

export const parseMouseEyesPlaybackUri = (path: string, query: string): PlaybackPacket | undefined => {
    const action = /^\/mouse-stage-preview-play\/(next|previous|renew|stop)$/.exec(path)?.[1] as PlaybackAction | undefined;
    if (!action || query.length > 160) { return undefined; }
    const args = new URLSearchParams(query);
    const source = args.get("source"), id = args.get("id"), atText = args.get("atMs");
    if ((source !== "corsair" && source !== "razer") || !id || !atText || [...args].length !== 3
        || !/^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/.test(id)
        || !/^[1-9]\d{0,15}$/.test(atText)) { return undefined; }
    const at = Number(atText);
    return Number.isSafeInteger(at) ? { source, id, action, at } : undefined;
};

export class MouseEyesPlayback {
    private active: PlaybackRun | undefined;
    private waiting: ReturnType<typeof setTimeout> | undefined;
    private readonly closed = new Map<string, number>();
    private readonly lastClick = new WeakMap<object, number>();
    private startsBlockedUntil = 0;

    constructor(private readonly log: (message: string) => void,
        private readonly wallNow = Date.now, private readonly now = () => performance.now()) {}

    receive(packet: PlaybackPacket, bind: () => PlaybackOwner | undefined): void {
        const remaining = EYES_PLAYBACK_LEASE_MS - (this.wallNow() - packet.at);
        if (remaining <= 0 || remaining > EYES_PLAYBACK_LEASE_MS) { return; }
        const now = this.now();
        const key = `${packet.source}:${packet.id}`;
        for (const [id, expires] of this.closed) { if (expires <= now) { this.closed.delete(id); } }
        if (this.closed.has(key)) { return; }
        if (packet.action === "stop") {
            if (this.active?.key === key) { this.stop("mouse stopped"); }
            else if (this.closed.size < 64) { this.closed.set(key, now + EYES_PLAYBACK_LEASE_MS); }
            else { this.startsBlockedUntil = now + EYES_PLAYBACK_LEASE_MS; }
            return;
        }
        if (this.active) {
            const reason = this.endReason(this.active);
            if (reason) { this.stop(reason); }
        }
        if (packet.action === "renew") {
            const run = this.active;
            if (run?.key === key && packet.at > run.lastPacketAt) {
                run.lastPacketAt = packet.at;
                run.expiresAt = now + remaining;
            }
            return;
        }
        if (this.closed.has(key) || this.closed.size >= 64 || this.startsBlockedUntil > now) { return; }
        const owner = bind();
        // A delayed URL can never attach to a newer hold of the same physical mouse.
        if (!owner || packet.at <= owner.startedAt || !owner.isCurrent()) { return; }
        const current = this.active;
        if (packet.at <= (this.lastClick.get(owner.hold) ?? owner.startedAt)
            || (current && (current.owner.hold !== owner.hold || current.key === key
                || !current.key.startsWith(`${packet.source}:`)))) { return; }
        this.lastClick.set(owner.hold, packet.at);
        const estimate = owner.pace?.(packet.action, packet.at);
        const pace = estimate?.pace;
        // Continue from the wheel's last real step, not from the click, so the click does not add an extra
        // quick step. Its wall time is never treated as future: the first step waits at most one interval.
        // — Claude Opus 5.5
        const anchor = pace?.anchorAt === undefined ? undefined
            : now - Math.max(0, this.wallNow() - pace.anchorAt);
        if (current) {
            // Mouse acknowledged a repeat click without sending it after the receiver stopped.
            // Every fresh click gets a new ID. While Play is moving, transfer it in place
            // so the next step can use the latest direction without queuing a second loop.
            // Found and fixed by GPT-6.2 Sol.
            this.retire(current.key);
            current.key = key;
            current.direction = packet.action;
            current.lastPacketAt = packet.at;
            current.expiresAt = now + remaining;
            // The fresh click also brings its own frozen pace. A waiting loop is rescheduled from its most
            // recent actual step, so it is never stuck behind a slower old pace; an in-flight step keeps
            // running alone and the new pace applies when it settles. — Claude Opus 5.5
            current.pace = pace;
            current.intervalMs = pace?.intervalMs ?? KEYBOARD_NAVIGATION_REPEAT_MS;
            current.lastSpeedWheelAt = packet.at;
            if (anchor !== undefined) { current.lastStepAt = Math.max(current.lastStepAt, anchor); }
            this.log(`Eyes play continued: ${packet.source} ${current.direction}.`);
            this.logPace(estimate);
            if (!current.stepping && this.waiting !== undefined) { this.schedule(current); }
            return;
        }
        const run: PlaybackRun = { key, owner, direction: packet.action, lastPacketAt: packet.at, expiresAt: now + remaining,
            pace, intervalMs: pace?.intervalMs ?? KEYBOARD_NAVIGATION_REPEAT_MS, lastSpeedWheelAt: packet.at,
            lastStepAt: anchor ?? Number.NEGATIVE_INFINITY, stepping: false };
        this.active = run;
        this.log(`Eyes play started: ${packet.source} ${run.direction}.`);
        this.logPace(estimate);
        if (this.dueAt(run) > now) { this.schedule(run); } else { void this.repeat(run); }
    }

    // Ethan: while Play is held, scroll with its direction to boost speed and against it to slow down.
    // Consume those detents in this exact live hold, including while its step is busy. They neither
    // reverse the review nor extend its lease. A fresh click still owns choosing direction/step size.
    // — GPT-6.1 Sol
    adjustSpeed(source: PlaybackSource, hold: object, direction: PlaybackDirection, at: number): boolean {
        const run = this.active;
        if (!run || run.owner.hold !== hold || !run.key.startsWith(`${source}:`)) { return false; }
        const reason = this.endReason(run);
        if (reason) { this.stop(reason); return false; }
        const age = this.wallNow() - at;
        if (!Number.isSafeInteger(at) || at <= run.lastSpeedWheelAt || age < 0 || age >= EYES_PLAYBACK_LEASE_MS) {
            return true;
        }
        run.lastSpeedWheelAt = at;
        // One delivered detent changes rate by 25%; reciprocal adjustments undo each other until a bound.
        // Keep the established frame minimum and allow a deliberate slowdown to one step per second.
        run.intervalMs = Math.min(1000, Math.max(EYES_PLAY_PACE_MIN_INTERVAL_MS,
            run.intervalMs * (direction === run.direction ? 1 / 1.25 : 1.25)));
        this.log(`Eyes play speed: ${source} ${run.direction}, every ${Math.round(run.intervalMs)} ms.`);
        if (!run.stepping) { this.schedule(run); }
        return true;
    }

    stop(reason: string, source?: string): void {
        const run = this.active;
        if (!run || (source !== undefined && !run.key.startsWith(`${source}:`))) { return; }
        this.active = undefined;
        clearTimeout(this.waiting);
        this.waiting = undefined;
        this.retire(run.key);
        this.log(`Eyes play stopped: ${reason}.`);
    }

    private isCurrent(run: PlaybackRun): boolean {
        return this.active === run && this.endReason(run) === undefined;
    }

    private endReason(run: PlaybackRun): "lease ended" | "review hold ended" | undefined {
        if (!run.owner.isCurrent()) { return "review hold ended"; }
        return this.now() >= run.expiresAt ? "lease ended" : undefined;
    }

    private retire(key: string): void {
        const expires = this.now() + EYES_PLAYBACK_LEASE_MS;
        if (this.closed.size < 64) { this.closed.set(key, expires); }
        else { this.startsBlockedUntil = expires; }
    }

    private logPace(estimate: EyesPlayPaceResult | undefined): void {
        if (!estimate) { return; }
        const pace = estimate.pace;
        this.log(pace ? `Eyes play pace: every ${Math.round(pace.intervalMs)} ms, ${pace.fast ? "fast" : "precise"} steps from ${pace.samples} wheel steps.`
            : `Eyes play pace: default, ${estimate.reason}.`);
    }

    private dueAt(run: PlaybackRun): number {
        // Wheel pace: start-to-start from the most recent actual step, one step in flight, no backlog
        // or catch-up. A step slower than the interval simply runs the next one when it settles.
        // — Claude Opus 5.5; GPT-6.2 Sol
        if (run.pace) { return run.lastStepAt + run.intervalMs; }
        // The same glance interval as held Option+Next/Previous, starting only after this step settles.
        // The first unpaced step is already due, even if the clock advanced during click handling.
        // Found and fixed by GPT-6.2 Sol.
        return (run.settledAt ?? Number.NEGATIVE_INFINITY) + run.intervalMs;
    }

    private schedule(run: PlaybackRun): void {
        clearTimeout(this.waiting);
        this.waiting = setTimeout(() => {
            this.waiting = undefined;
            void this.repeat(run);
        }, Math.max(0, this.dueAt(run) - this.now()));
    }

    private async repeat(run: PlaybackRun): Promise<void> {
        if (this.active !== run) { return; }
        const reason = this.endReason(run);
        if (reason) { this.stop(reason); return; }
        run.stepping = true;
        run.lastStepAt = this.now();
        try {
            const direction = run.direction;
            const atWorktreeEdge = await run.owner.step(direction, () => this.isCurrent(run), run.pace?.fast ?? false);
            run.stepping = false;
            run.settledAt = this.now();
            if (this.active !== run) { return; }
            if (atWorktreeEdge && direction === run.direction) { this.stop("worktree edge"); return; }
            this.schedule(run);
        } catch (error) {
            run.stepping = false;
            if (this.active === run) { this.stop(String(error)); }
        }
    }
}
