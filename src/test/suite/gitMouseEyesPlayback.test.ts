// Check the mouse Play lease and ordering without launching VS Code or issuing input.
import * as assert from "assert";
import { setTimeout as wait } from "timers/promises";
import { EYES_PLAYBACK_LEASE_MS, MouseEyesPlayback, parseMouseEyesPlaybackUri } from "../../mouseEyesPlayback";

suite("Mouse Eyes playback", () => {
    const id = "5e33f2ca-49f4-4174-9fa7-c84bde0e47cd";
    const route = "/mouse-stage-preview-play/";
    const packet = (action: string, at: number, source = "razer", session = id) =>
        parseMouseEyesPlaybackUri(route + action, `source=${source}&id=${session}&atMs=${at}`)!;

    test("only decodes the three exact fields and physical mouse sources", () => {
        const query = `source=razer&id=${id}&atMs=1001`;
        assert.deepStrictEqual(parseMouseEyesPlaybackUri(route + "previous", query),
            { source: "razer", id, at: 1001, action: "previous" });
        for (const bad of [query + "&source=razer", query + "&extra=1", query.replace("razer", "wand"),
            query.replace(id, id.toUpperCase()), query.replace("1001", "1e3"), query.replace("1001", "9007199254740992")]) {
            assert.strictEqual(parseMouseEyesPlaybackUri(route + "previous", bad), undefined);
        }
        assert.strictEqual(parseMouseEyesPlaybackUri(route + "stage", query), undefined);
    });

    test("renew cannot start playback, stale packets cannot bind, and stop can beat start", async () => {
        let steps = 0;
        const playback = new MouseEyesPlayback(() => undefined, () => 1500, () => 0);
        const bind = () => ({ hold: {}, startedAt: 1000, isCurrent: () => true, step: async () => { steps++; return false; } });
        playback.receive(packet("renew", 1200), bind);
        playback.receive(packet("next", 751), bind);
        playback.receive(packet("next", 1501), bind);
        playback.receive(packet("stop", 1300), bind);
        playback.receive(packet("next", 1200), bind);
        assert.strictEqual(steps, 0);
        const other = "0f843ad4-32ea-4fdc-a8d5-60695a3140f0";
        playback.receive(packet("previous", 1500, "corsair", other), bind);
        assert.strictEqual(steps, 1);
        playback.stop("released", "corsair");
        await wait(75);
        assert.strictEqual(steps, 1);
    });

    test("settled steps reuse keyboard pacing, and renewal is bound to the exact source", async () => {
        let now = 0;
        const seen: string[] = [];
        let finish!: (ended: boolean) => void;
        const playback = new MouseEyesPlayback(() => undefined, () => 1_001 + now, () => now);
        const bind = () => ({ hold: {}, startedAt: 1000, isCurrent: () => true,
            step: (direction: string) => { seen.push(direction); return new Promise<boolean>(resolve => { finish = resolve; }); },
        });
        try {
            playback.receive(packet("previous", 1001), bind);
            assert.deepStrictEqual(seen, ["previous"]);
            now = 250;
            playback.receive(packet("renew", 1251), bind);
            playback.receive(packet("stop", 1251, "corsair"), bind);
            await wait(75);
            assert.strictEqual(seen.length, 1, "a slow step cannot queue another step");
            finish(false);
            now = EYES_PLAYBACK_LEASE_MS + 1;
            assert.strictEqual(seen.length, 1, "the first step after completion has a glance interval");
            await wait(80);
            assert.deepStrictEqual(seen, ["previous", "previous"], "same-source renewal retained the original direction");
            playback.stop("native release", "razer");
            finish(false);
            playback.receive(packet("renew", 1_001 + now), bind);
            await wait(75);
            assert.strictEqual(seen.length, 2, "release never leaves a queued repeated step");
        } finally { playback.stop("fixture ended"); }
    });

    test("an expired or ended hold cannot resume", async () => {
        let now = 0, steps = 0;
        const playback = new MouseEyesPlayback(() => undefined, () => 1_001 + now, () => now);
        const hold = {};
        const bind = () => ({ hold, startedAt: 1000, isCurrent: () => true, step: async () => { steps++; return false; } });
        try {
            playback.receive(packet("next", 1001), bind);
            now = EYES_PLAYBACK_LEASE_MS;
            playback.receive(packet("renew", 1_001 + now), bind);
            await wait(75);
            assert.strictEqual(steps, 1, "renewal after expiry cannot start a new step");
            playback.receive(packet("next", 1_001 + now), bind);
            assert.strictEqual(steps, 1, "a delayed restart of the retired ID is refused");
        } finally { playback.stop("fixture ended"); }
    });

    test("a new click continues the one active loop in the newest direction", async () => {
        const nextId = "0f843ad4-32ea-4fdc-a8d5-60695a3140f0";
        const olderId = "951bbf6a-bb2c-4d6b-9f2b-e4bd69c6bb07";
        const hold = {};
        let now = 1001;
        let finish!: (ended: boolean) => void;
        const seen: string[] = [];
        const playback = new MouseEyesPlayback(() => undefined, () => now, () => now);
        const bind = () => ({ hold, startedAt: 1000, isCurrent: () => true,
            step: (direction: string) => {
                seen.push(direction);
                return new Promise<boolean>(resolve => { finish = resolve; });
            },
        });
        try {
            playback.receive(packet("next", now), bind);
            now = 1100;
            playback.receive(packet("previous", now, "razer", nextId), bind);
            playback.receive(packet("next", 1090, "razer", olderId), bind);
            playback.receive(packet("stop", now), bind);
            playback.receive(packet("stop", now, "corsair", nextId), bind);
            assert.deepStrictEqual(seen, ["next"]);
            finish(true);
            await wait(80);
            assert.deepStrictEqual(seen, ["next", "previous"], "the old request cannot stop or redirect the continued loop");
            playback.stop("released", "razer");
            finish(false);
        } finally { playback.stop("fixture ended"); }
    });

    test("a genuinely new click starts Play again after its prior lease has expired", () => {
        const nextId = "0f843ad4-32ea-4fdc-a8d5-60695a3140f0";
        const hold = {};
        let now = 1001;
        let steps = 0;
        const ended: string[] = [];
        const playback = new MouseEyesPlayback(line => ended.push(line), () => now, () => now);
        const bind = () => ({ hold, startedAt: 1000, isCurrent: () => true,
            step: async () => { steps++; return false; },
        });
        try {
            playback.receive(packet("next", now), bind);
            now += EYES_PLAYBACK_LEASE_MS;
            playback.receive(packet("renew", now), bind);
            assert.deepStrictEqual(ended, ["Eyes play started: razer next.", "Eyes play stopped: lease ended."]);
            assert.strictEqual(steps, 1, "renew cannot revive the lease");
            playback.receive(packet("next", now, "razer", nextId), bind);
            assert.strictEqual(steps, 2);
        } finally { playback.stop("fixture ended"); }
    });
    for (const source of ["corsair", "razer"] as const) {
        for (const direction of ["next", "previous"] as const) {
            test(`live wheel adjusts speed without reversing or overlapping (${source} ${direction})`, async () => {
                const hold = {};
                let now = 1001;
                let finish!: (ended: boolean) => void;
                const seen: string[] = [], log: string[] = [];
                const playback = new MouseEyesPlayback(line => log.push(line), () => now, () => now);
                const bind = () => ({ hold, startedAt: 1000, isCurrent: () => true,
                    pace: () => ({ pace: { intervalMs: 200, fast: true, samples: 3 } }),
                    step: (stepDirection: string) => {
                        seen.push(stepDirection);
                        return new Promise<boolean>(resolve => { finish = resolve; });
                    },
                });
                const opposite = direction === "next" ? "previous" : "next";
                try {
                    playback.receive(packet(direction, now, source), bind);
                    now++;
                    assert.strictEqual(playback.adjustSpeed(source, hold, direction, now), true);
                    assert.ok(log.includes(`Eyes play speed: ${source} ${direction}, every 160 ms.`));
                    now++;
                    playback.adjustSpeed(source, hold, opposite, now);
                    assert.ok(log.includes(`Eyes play speed: ${source} ${direction}, every 200 ms.`));
                    assert.deepStrictEqual(seen, [direction], "wheel tuning never starts a second step");
                    assert.strictEqual(playback.adjustSpeed(source, {}, direction, ++now), false, "another hold cannot tune it");
                    const count = log.length;
                    playback.adjustSpeed(source, hold, direction, now - 10);
                    playback.adjustSpeed(source, hold, direction, now + 1);
                    assert.strictEqual(log.length, count, "old and future wheel input are consumed without tuning");
                    finish(false);
                    await wait(5);
                    now = 1201;
                    await wait(220);
                    assert.deepStrictEqual(seen, [direction, direction], "opposite wheel only slows the original travel");
                    playback.stop("physical release", source);
                    finish(false);
                    now++;
                    assert.strictEqual(playback.adjustSpeed(source, hold, direction, now), false);
                    await wait(30);
                    assert.strictEqual(seen.length, 2, "release retires the adjusted loop");
                } finally { playback.stop("fixture ended"); finish(false); }
            });
        }
    }

    test("live speed stays bounded, cannot renew a lease, and resets on a fresh click", async () => {
        const hold = {};
        let now = 1001;
        const log: string[] = [];
        const playback = new MouseEyesPlayback(line => log.push(line), () => now, () => now);
        const bind = () => ({ hold, startedAt: 1000, isCurrent: () => true,
            step: () => new Promise<boolean>(() => undefined),
        });
        try {
            playback.receive(packet("next", now), bind);
            playback.adjustSpeed("razer", hold, "next", ++now);
            assert.ok(log.includes("Eyes play speed: razer next, every 40 ms."), "unpaced Play starts with its existing 50 ms glance");
            for (let i = 0; i < 30; i++) { playback.adjustSpeed("razer", hold, "next", ++now); }
            assert.strictEqual(log[log.length - 1], "Eyes play speed: razer next, every 16 ms.");
            for (let i = 0; i < 30; i++) { playback.adjustSpeed("razer", hold, "previous", ++now); }
            assert.strictEqual(log[log.length - 1], "Eyes play speed: razer next, every 1000 ms.");
            playback.receive(packet("next", ++now, "razer", "0f843ad4-32ea-4fdc-a8d5-60695a3140f0"), bind);
            playback.adjustSpeed("razer", hold, "previous", ++now);
            assert.strictEqual(log[log.length - 1], "Eyes play speed: razer next, every 63 ms.", "fresh click resets its speed");
            now += EYES_PLAYBACK_LEASE_MS;
            assert.strictEqual(playback.adjustSpeed("razer", hold, "next", now), true);
            await wait(10);
            assert.strictEqual(log[log.length - 1], "Eyes play stopped: lease ended.", "speed input does not keep an expired Play alive");
        } finally { playback.stop("fixture ended"); }
    });

});

// Ethan (2026-12-11): Play sometimes "stops randomly ... It shouldn't until I let go of the button", perhaps
// "when it takes a while to load". These reproduce this window reading Agentic Mouse's renewals late, as
// distinct from renewals Mouse never sent. Only the VS Code step and the timer are doubles. — Claude Opus 5.5
suite("Mouse Eyes Play across a stalled window", () => {
    const route = "/mouse-stage-preview-play/";
    const ids = ["5e33f2ca-49f4-4174-9fa7-c84bde0e47cd", "0f843ad4-32ea-4fdc-a8d5-60695a3140f0"];
    const wall0 = 10_000;
    const settle = () => new Promise<void>(resolve => setImmediate(resolve));
    const fixture = (source: "corsair" | "razer", options: { paced?: boolean; endDetail?: () => string | undefined } = {}) => {
        const clock = { now: 0 };
        // The one pending Play timer, fired by the test, so an overdue timer can run before queued input.
        let pending: { callback: () => void; ms: number } | undefined;
        const timers = { set: (callback: () => void, ms: number) => (pending = { callback, ms }),
            clear: (handle: unknown) => { if (handle === pending) { pending = undefined; } } };
        const seen: string[] = [], log: string[] = [];
        let finish: (edge: boolean) => void = () => undefined;
        let stillPlaying: () => boolean = () => false;
        let current = true;
        const hold = {};
        const playback = new MouseEyesPlayback(line => log.push(line), () => wall0 + clock.now, () => clock.now, timers);
        const bind = () => ({ hold, startedAt: wall0 - 1000, isCurrent: () => current, endDetail: options.endDetail,
            pace: options.paced ? () => ({ pace: { intervalMs: 200, fast: true, samples: 3 } }) : undefined,
            step: (travel: string, playing: () => boolean) => {
                seen.push(travel);
                stillPlaying = playing;
                return new Promise<boolean>(resolve => { finish = resolve; });
            },
        });
        // `sentAt` is Agentic Mouse's wall time for the packet; this window may read it much later.
        const send = (action: string, sentAt = wall0 + clock.now, id = 0) => playback.receive(
            parseMouseEyesPlaybackUri(route + action, `source=${source}&id=${ids[id]}&atMs=${sentAt}`)!, bind);
        return {
            clock, seen, log, playback, hold, send,
            delay: () => pending?.ms,
            fire: () => { const due = pending; pending = undefined; due?.callback(); },
            finish: async (edge = false) => { finish(edge); await settle(); },
            playing: () => stillPlaying(),
            loseHold: () => { current = false; },
            stopped: () => log.filter(line => line.startsWith("Eyes play stopped")),
        };
    };
    const renewEvery250 = (from: number, through: number) => {
        const sent: number[] = [];
        for (let at = from; at <= through; at += 250) { sent.push(at); }
        return sent;
    };

    for (const source of ["corsair", "razer"] as const) {
        for (const direction of ["next", "previous"] as const) {
            test(`a load that stalls this window keeps Play when Mouse kept renewing (${source} ${direction})`, async () => {
                const f = fixture(source);
                try {
                    f.send(direction);
                    f.clock.now = 250;
                    f.send("renew");
                    // The first step's file load blocks this window past the 1,000 ms deadline. Mouse renewed
                    // every 250 ms throughout; those renewals are read only when the window resumes.
                    f.clock.now = 1_400;
                    for (const sentAt of renewEvery250(10_500, 11_250)) { f.send("renew", sentAt); }
                    assert.deepStrictEqual(f.stopped(), [], "a waiting renewal is read before its old deadline is judged");
                    assert.ok(f.playing(), "the in-flight step still belongs to Play");
                    await f.finish();
                    assert.strictEqual(f.delay(), 50, "the next step keeps the default glance after completion");
                    f.clock.now = 1_450;
                    f.fire();
                    assert.deepStrictEqual(f.seen, [direction, direction], "one step at a time, no catch-up");
                    await f.finish(true);
                    assert.deepStrictEqual(f.stopped(), ["Eyes play stopped: worktree edge."]);
                } finally { f.playback.stop("fixture ended"); await f.finish(); }
            });

            test(`an overdue Play timer reads renewals already waiting behind it (${source} ${direction})`, async () => {
                const f = fixture(source);
                try {
                    f.send(direction);
                    f.clock.now = 40;
                    await f.finish();
                    assert.strictEqual(f.delay(), 50);
                    // The window blocks before this timer runs. Once it resumes, the overdue timer runs before the
                    // Mouse renewals that arrived during the block.
                    f.clock.now = 1_300;
                    f.fire();
                    assert.deepStrictEqual(f.stopped(), [], "the overdue timer does not judge the lease before reading input");
                    assert.deepStrictEqual(f.seen, [direction], "nothing moves while the lease is unproven");
                    assert.strictEqual(f.delay(), 0, "one immediate turn, not a wait");
                    for (const sentAt of renewEvery250(10_250, 11_250)) { f.send("renew", sentAt); }
                    f.fire();
                    assert.deepStrictEqual(f.seen, [direction, direction]);
                    assert.deepStrictEqual(f.stopped(), []);
                } finally { f.playback.stop("fixture ended"); await f.finish(); }
            });
        }
    }

    for (const source of ["corsair", "razer"] as const) {
        test(`an unrelated renewal cannot end a stalled Play before its own renewals arrive (${source})`, async () => {
            const f = fixture(source);
            try {
                f.send("next");
                await f.finish();
                f.clock.now = 1_300;
                f.fire();
                f.send("renew", wall0 + 1_200, 1);
                for (const sentAt of renewEvery250(10_250, 11_250)) { f.send("renew", sentAt); }
                f.fire();
                assert.deepStrictEqual(f.stopped(), []);
                assert.deepStrictEqual(f.seen, ["next", "next"]);
            } finally { f.playback.stop("fixture ended"); await f.finish(); }
        });

        test(`a speed adjustment before queued renewals still respects slow Play pacing (${source})`, async () => {
            const f = fixture(source, { paced: true });
            try {
                f.send("next");
                for (let at = 1; at <= 8; at++) {
                    f.clock.now = at;
                    f.playback.adjustSpeed(source, f.hold, "previous", wall0 + at);
                }
                await f.finish();
                assert.strictEqual(f.delay(), 992, "the next step is due at 1000 ms");
                f.clock.now = 800;
                f.playback.adjustSpeed(source, f.hold, "previous", wall0 + 800);
                for (const sentAt of renewEvery250(10_250, 10_750)) { f.send("renew", sentAt); }
                f.fire();
                assert.deepStrictEqual(f.seen, ["next"], "checking the hold cannot advance the file early");
                assert.strictEqual(f.delay(), 200);
                f.clock.now = 1_000;
                f.fire();
                assert.deepStrictEqual(f.seen, ["next", "next"]);
            } finally { f.playback.stop("fixture ended"); await f.finish(); }
        });
    }

    test("an ordinary slow load keeps Play while renewals arrive on time", async () => {
        const f = fixture("razer");
        try {
            f.send("next");
            for (const at of [250, 500, 750, 1_000, 1_250]) {
                f.clock.now = at;
                f.send("renew");
                assert.ok(f.playing(), `still playing at ${at} ms`);
            }
            f.clock.now = 1_300;
            await f.finish();
            f.clock.now = 1_350;
            f.fire();
            assert.deepStrictEqual(f.seen, ["next", "next"]);
            assert.deepStrictEqual(f.stopped(), []);
        } finally { f.playback.stop("fixture ended"); await f.finish(); }
    });

    test("a speed wheel read before queued renewals cannot end Play or overlap its loading step", async () => {
        for (const source of ["corsair", "razer"] as const) {
            const f = fixture(source, { paced: true });
            try {
                f.send("next");
                f.clock.now = 1_400;
                assert.strictEqual(f.playback.adjustSpeed(source, f.hold, "previous", wall0 + 1_400), true);
                assert.deepStrictEqual(f.stopped(), []);
                assert.strictEqual(f.delay(), 0);
                for (const sentAt of renewEvery250(10_250, 11_250)) { f.send("renew", sentAt); }
                f.fire();
                assert.deepStrictEqual(f.seen, ["next"], "the recheck cannot enter another step during the load");
                await f.finish();
                f.fire();
                assert.deepStrictEqual(f.seen, ["next", "next"], "the original load completion owns the next step");
                assert.ok(f.log.includes(`Eyes play speed: ${source} next, every 250 ms.`));
            } finally { f.playback.stop("fixture ended"); await f.finish(); }
        }
    });

    test("speed input alone cannot extend an expired lease or leave a second step", async () => {
        const f = fixture("razer");
        try {
            f.send("next");
            f.clock.now = 1_400;
            f.playback.adjustSpeed("razer", f.hold, "next", wall0 + 1_400);
            assert.strictEqual(f.playing(), false, "no movement is authorized while awaiting input");
            f.fire();
            assert.deepStrictEqual(f.stopped(), ["Eyes play stopped: lease ended."]);
            await f.finish();
            assert.strictEqual(f.delay(), undefined);
            assert.deepStrictEqual(f.seen, ["next"]);
        } finally { f.playback.stop("fixture ended"); await f.finish(); }
    });

    test("renewals Mouse never sent cannot be bridged: a lease-length gap or only old renewals still end Play", async () => {
        const gap = fixture("corsair");
        try {
            gap.send("next");
            gap.clock.now = 250;
            gap.send("renew");
            // Mouse stops renewing after a whole-lease gap, so a renewal 750 ms after the last means some were lost.
            gap.clock.now = 1_050;
            gap.send("renew", 11_000);
            assert.deepStrictEqual(gap.stopped(), ["Eyes play stopped: lease ended."]);
            assert.strictEqual(gap.playing(), false, "the in-flight step learns at once");
            await gap.finish();
            assert.strictEqual(gap.delay(), undefined, "no timer survives");
            assert.deepStrictEqual(gap.seen, ["next"]);
        } finally { gap.playback.stop("fixture ended"); await gap.finish(); }

        const lost = fixture("razer");
        try {
            lost.send("previous");
            lost.clock.now = 40;
            await lost.finish();
            // The physical release and its stop were lost: the last renewals Mouse sent are all too old to read.
            lost.clock.now = 1_300;
            lost.fire();
            lost.send("renew", 10_250);
            lost.send("renew", 10_500);
            lost.fire();
            assert.deepStrictEqual(lost.stopped(), ["Eyes play stopped: lease ended."]);
            lost.send("renew", 11_290);
            lost.fire();
            assert.deepStrictEqual(lost.seen, ["previous"], "a later renewal of the ended ID cannot revive it");
        } finally { lost.playback.stop("fixture ended"); await lost.finish(); }
    });

    test("a release read after the stall wins over the renewals sent before it, even while loading", async () => {
        for (const lateStop of [false, true]) {
            const f = fixture("razer");
            try {
                f.send("next");
                f.clock.now = 250;
                f.send("renew");
                f.clock.now = 1_400;
                // Release came after these renewals. A stop read too late to be fresh still stops the exact live run.
                for (const sentAt of lateStop ? [] : renewEvery250(10_500, 11_000)) { f.send("renew", sentAt); }
                f.send("stop", lateStop ? 10_600 : 11_100);
                assert.deepStrictEqual(f.stopped(), ["Eyes play stopped: mouse stopped."]);
                assert.strictEqual(f.playing(), false, "the loading step is told immediately");
                await f.finish();
                assert.strictEqual(f.delay(), undefined);
                assert.deepStrictEqual(f.seen, ["next"]);
            } finally { f.playback.stop("fixture ended"); await f.finish(); }
        }
    });

    test("after a stall only the newest click's renewals continue Play; a retired click ID cannot", async () => {
        const f = fixture("corsair");
        try {
            f.send("next");
            f.clock.now = 250;
            f.send("renew");
            f.clock.now = 400;
            f.send("previous", 10_400, 1);
            assert.ok(f.log.includes("Eyes play continued: corsair previous."));
            f.clock.now = 1_500;
            f.send("renew", 10_300, 0);
            for (const sentAt of renewEvery250(10_650, 11_400)) { f.send("renew", sentAt, 1); }
            assert.deepStrictEqual(f.stopped(), []);
            await f.finish();
            f.clock.now = 1_550;
            f.fire();
            assert.deepStrictEqual(f.seen, ["next", "previous"], "the newest click's direction, one step");
            f.send("stop", 11_550, 0);
            assert.deepStrictEqual(f.stopped(), [], "the retired ID cannot stop the newer Play either");
        } finally { f.playback.stop("fixture ended"); await f.finish(); }
    });

    test("a stall keeps the live speed adjustment and start-to-start pacing without catch-up", async () => {
        const f = fixture("razer", { paced: true });
        try {
            f.send("next");
            f.clock.now = 10;
            assert.strictEqual(f.playback.adjustSpeed("razer", f.hold, "next", wall0 + 10), true);
            assert.ok(f.log.includes("Eyes play speed: razer next, every 160 ms."));
            f.clock.now = 1_400;
            for (const sentAt of renewEvery250(10_250, 11_250)) { f.send("renew", sentAt); }
            await f.finish();
            assert.strictEqual(f.delay(), 0, "an overdue paced step runs once at once");
            f.fire();
            f.clock.now = 1_420;
            await f.finish();
            assert.strictEqual(f.delay(), 140, "then the tuned 160 ms start-to-start cadence, not a backlog");
            assert.deepStrictEqual(f.seen, ["next", "next"]);
            assert.deepStrictEqual(f.stopped(), []);
        } finally { f.playback.stop("fixture ended"); await f.finish(); }
    });

    test("a stop while the button may still be held names the failed ownership condition", () => {
        const f = fixture("razer", { endDetail: () => "navigation reset: reviewed document changed" });
        try {
            f.send("next");
            f.loseHold();
            f.clock.now = 10;
            f.send("renew");
            assert.deepStrictEqual(f.stopped(), ["Eyes play stopped: review hold ended (navigation reset: reviewed document changed)."]);
        } finally { f.playback.stop("fixture ended"); }
    });
});
