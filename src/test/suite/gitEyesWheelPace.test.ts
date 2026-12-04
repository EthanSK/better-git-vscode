// Check that wheel-click Play latches the just-delivered wheel pace, without launching VS Code or issuing input.
// — Claude Opus 5.5
import * as assert from "assert";
import { setTimeout as wait } from "timers/promises";
import {
    EYES_PLAY_PACE_FRESH_MS, EYES_PLAY_PACE_MAX_GAP_MS, EYES_PLAY_PACE_MIN_INTERVAL_MS, EyesPlayPaceResult,
    EyesWheelSample, estimateEyesPlayPace, recordEyesWheelSample,
} from "../../eyesWheelPace";
import { MouseEyesPlayback, parseMouseEyesPlaybackUri } from "../../mouseEyesPlayback";

suite("Eyes wheel pace for Play", () => {
    const sample = (at: number, fast = false, movedAt?: number, direction: "next" | "previous" = "next"): EyesWheelSample =>
        ({ at, direction, fast, movedAt });

    test("a fresh fast burst latches its physical cadence and fast step, even when busy detents did not move", () => {
        // The first detent moved; the next two arrived while it was still running and only updated the speed.
        const ledger = [sample(1000, false, 5000), sample(1090, true), sample(1180, true)];
        assert.deepStrictEqual(estimateEyesPlayPace(ledger, "next", 1181),
            { pace: { intervalMs: 90, fast: true, samples: 3, anchorAt: 5000 } });
    });

    test("slow input keeps the precise step at its slower pace", () => {
        const ledger = [sample(1000, false, 1), sample(1300, false, 2), sample(1600, false, 3)];
        assert.deepStrictEqual(estimateEyesPlayPace(ledger, "next", 1700),
            { pace: { intervalMs: 300, fast: false, samples: 3, anchorAt: 3 } });
    });

    test("two delivered detents can set the pace of a short scroll", () => {
        assert.deepStrictEqual(estimateEyesPlayPace([sample(1090), sample(1180, true)], "next", 1181),
            { pace: { intervalMs: 90, fast: true, samples: 2, anchorAt: undefined } });
    });

    test("no fresh reliable matching pace falls back to the default", () => {
        const burst = [sample(1000), sample(1090, true), sample(1180, true)];
        const reason = (ledger: EyesWheelSample[] | undefined, direction: "next" | "previous", at: number) =>
            estimateEyesPlayPace(ledger, direction, at).reason;
        assert.strictEqual(reason(undefined, "next", 1181), "no wheel before the click");
        assert.strictEqual(reason([sample(1180)], "next", 1181), "too few wheel steps", "single detent");
        assert.strictEqual(reason(burst, "next", 1180 + EYES_PLAY_PACE_FRESH_MS + 1), "wheel paused");
        assert.ok(estimateEyesPlayPace(burst, "next", 1180 + EYES_PLAY_PACE_FRESH_MS).pace, "the freshness bound is inclusive");
        assert.strictEqual(reason(burst, "previous", 1181), "wheel went the other way");
        const reversed = [sample(1000), sample(1090), sample(1180, false, undefined, "previous"), sample(1270)];
        assert.strictEqual(reason(reversed, "next", 1271), "too few wheel steps", "a reversal starts a new sequence");
        const paused = [sample(1000), sample(1090), sample(1091 + EYES_PLAY_PACE_MAX_GAP_MS)];
        assert.strictEqual(reason(paused, "next", 1092 + EYES_PLAY_PACE_MAX_GAP_MS), "too few wheel steps",
            "a pause inside the scroll starts a new sequence");
        assert.strictEqual(reason([sample(1300), sample(1400), sample(1500)], "next", 1200), "no wheel before the click",
            "scrolling that began after the click cannot define its pace");
    });

    test("detents after the click are kept but cannot decide its pace; they still anchor the next step", () => {
        const ledger = [sample(1000, false, 10), sample(1100, false, 20), sample(1200, false, 30),
            sample(1230, true, 40), sample(1250, true)];
        assert.deepStrictEqual(estimateEyesPlayPace(ledger, "next", 1210),
            { pace: { intervalMs: 100, fast: false, samples: 3, anchorAt: 40 } });
        assert.strictEqual(estimateEyesPlayPace(ledger, "next", 1250).pace?.intervalMs, 30,
            "a later click measures the latest detents");
    });

    test("one slow step cannot stretch the pace, and a degenerate cadence is bounded", () => {
        assert.strictEqual(estimateEyesPlayPace([sample(1000), sample(1040), sample(1480), sample(1520)], "next", 1521)
            .pace?.intervalMs, 40);
        assert.strictEqual(estimateEyesPlayPace([sample(1000), sample(1040), sample(1480)], "next", 1481)
            .pace?.intervalMs, 40, "an even sample uses the lower median");
        assert.strictEqual(estimateEyesPlayPace([sample(1000), sample(1002), sample(1004)], "next", 1005)
            .pace?.intervalMs, EYES_PLAY_PACE_MIN_INTERVAL_MS);
        assert.strictEqual(estimateEyesPlayPace([sample(1000), sample(1090, true), sample(1300)], "next", 1301)
            .pace?.fast, false, "a tie between fast and precise detents keeps the precise step");
    });

    test("the ledger excludes pre-hold and out-of-order detents and stays bounded", () => {
        let ledger: EyesWheelSample[] | undefined = undefined;
        ledger = recordEyesWheelSample(ledger, sample(900), 900);
        assert.strictEqual(ledger, undefined, "a detent from before the hold is not part of its cadence");
        for (let at = 1000; at < 1400; at += 10) { ledger = recordEyesWheelSample(ledger, sample(at), 900); }
        ledger = recordEyesWheelSample(ledger, sample(1300), 900);
        assert.strictEqual(ledger?.length, 16);
        assert.strictEqual(ledger?.at(-1)?.at, 1390);
    });
});

suite("Eyes Play follows the latched wheel pace", () => {
    const route = "/mouse-stage-preview-play/";
    const ids = ["5e33f2ca-49f4-4174-9fa7-c84bde0e47cd", "0f843ad4-32ea-4fdc-a8d5-60695a3140f0",
        "951bbf6a-bb2c-4d6b-9f2b-e4bd69c6bb07"];
    const wall = 10_000;

    test("a click without a pace starts immediately even when the clock advances during admission", () => {
        let monotonic = 0;
        let steps = 0;
        const playback = new MouseEyesPlayback(() => undefined, () => wall, () => ++monotonic);
        try {
            const click = parseMouseEyesPlaybackUri(route + "next", `source=corsair&id=${ids[0]}&atMs=${wall}`)!;
            playback.receive(click, () => ({
                hold: {}, startedAt: wall - 1, isCurrent: () => true,
                pace: () => ({ reason: "wheel paused" }),
                step: async () => { steps++; return false; },
            }));
            assert.strictEqual(steps, 1);
        } finally { playback.stop("fixture ended"); }
    });

    const fixture = (paces: EyesPlayPaceResult[]) => {
        const clock = { now: 0 };
        const seen: string[] = [], log: string[] = [];
        let paceCalls = 0;
        let finish: (ended: boolean) => void = () => undefined;
        const hold = {};
        const playback = new MouseEyesPlayback(line => log.push(line), () => wall + clock.now, () => clock.now);
        const bind = () => ({ hold, startedAt: wall - 1000, isCurrent: () => true,
            pace: () => paces[Math.min(paceCalls++, paces.length - 1)],
            step: (direction: string, _stillPlaying: () => boolean, fast: boolean) => {
                seen.push(`${direction}:${fast ? "fast" : "precise"}`);
                return new Promise<boolean>(resolve => { finish = resolve; });
            },
        });
        const send = (action: string, id = 0) => playback.receive(parseMouseEyesPlaybackUri(route + action,
            `source=razer&id=${ids[id]}&atMs=${wall + clock.now}`)!, bind);
        return { clock, seen, log, playback, send, finish: (ended = false) => finish(ended), paceCalls: () => paceCalls };
    };

    test("a slow latched pace runs start to start instead of the default glance after completion", async () => {
        const f = fixture([{ pace: { intervalMs: 150, fast: false, samples: 3 } }]);
        try {
            f.send("next");
            assert.deepStrictEqual(f.seen, ["next:precise"]);
            f.clock.now = 40;
            f.finish();
            await wait(70);
            assert.strictEqual(f.seen.length, 1, "the next step waits for the measured cadence, not 50 ms after completion");
            f.clock.now = 150;
            await wait(120);
            assert.deepStrictEqual(f.seen, ["next:precise", "next:precise"]);
            assert.ok(f.log.includes("Eyes play pace: every 150 ms, precise steps from 3 wheel steps."));
        } finally { f.playback.stop("fixture ended"); f.finish(); }
    });

    test("Play continues from the last real wheel step with fast steps and never catches up after a slow step", async () => {
        const f = fixture([{ pace: { intervalMs: 100, fast: true, samples: 4, anchorAt: wall } }]);
        try {
            f.clock.now = 30;
            f.send("next");
            assert.deepStrictEqual(f.seen, [], "the click arrived 30 ms after the wheel's last real step");
            f.clock.now = 100;
            await wait(110);
            assert.deepStrictEqual(f.seen, ["next:fast"]);
            f.clock.now = 400;
            f.finish();
            await wait(40);
            assert.deepStrictEqual(f.seen, ["next:fast", "next:fast"], "one step in flight, no backlog of missed intervals");
        } finally { f.playback.stop("fixture ended"); f.finish(); }
    });

    test("a fresh click retunes a waiting loop at once, while renewals never retune it", async () => {
        const f = fixture([{ pace: { intervalMs: 400, fast: false, samples: 3 } },
            { pace: { intervalMs: 60, fast: true, samples: 3 } }, { reason: "wheel paused" }]);
        try {
            f.send("next");
            f.clock.now = 10;
            f.finish();
            await wait(5);
            f.clock.now = 20;
            f.send("renew");
            assert.strictEqual(f.paceCalls(), 1, "a renewal never asks for a new pace");
            f.send("next", 1);
            f.send("renew");
            assert.strictEqual(f.paceCalls(), 2, "a retired click's renewal cannot retune the loop");
            f.clock.now = 60;
            await wait(80);
            assert.deepStrictEqual(f.seen, ["next:precise", "next:fast"], "not stuck behind the slower old pace");
            f.send("previous", 2);
            assert.strictEqual(f.seen.length, 2, "a click during an in-flight step never overlaps it");
            f.clock.now = 70;
            f.finish();
            await wait(100);
            assert.deepStrictEqual(f.seen, ["next:precise", "next:fast", "previous:precise"],
                "without a fresh matching pace the newest click uses the default precise step");
            assert.deepStrictEqual(f.log.filter(line => line.startsWith("Eyes play")), [
                "Eyes play started: razer next.",
                "Eyes play pace: every 400 ms, precise steps from 3 wheel steps.",
                "Eyes play continued: razer next.",
                "Eyes play pace: every 60 ms, fast steps from 3 wheel steps.",
                "Eyes play continued: razer previous.",
                "Eyes play pace: default, wheel paused.",
            ]);
        } finally { f.playback.stop("fixture ended"); f.finish(); }
    });
});
