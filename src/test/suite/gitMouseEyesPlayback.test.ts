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

    test("live speed stays bounded, cannot renew a lease, and resets on a fresh click", () => {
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
            assert.strictEqual(playback.adjustSpeed("razer", hold, "next", now), false);
            assert.strictEqual(log[log.length - 1], "Eyes play stopped: lease ended.", "speed input does not keep an expired Play alive");
        } finally { playback.stop("fixture ended"); }
    });

});
