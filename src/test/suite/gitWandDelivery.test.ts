import * as assert from "assert";
import { randomUUID } from "crypto";
import { WandArrivals, wandGapMs, wandLeaseMs } from "../../wandReviewUri";
import { wandStreamId } from "../../wandReviewStream";

suite("Wand selection delivery", () => {
    test("admits only the exact, fresh selection route", () => {
        const id = randomUUID();
        const link = { scheme:"vscode", authority:"ethansk.better-git-vscode", path:"/wand-review/connect",
            query:`version=2&id=${id}`, fragment:"" };
        assert.strictEqual(wandStreamId(link), id);
        for (const bad of [{ scheme:"http" }, { authority:"unrelated" }, { path:"/wand-review/step" }, { fragment:"path" },
            { query:link.query + "&seq=2" }, { query:link.query.replace("version=2", "version=1") },
            { query:link.query.replace("id=", "id=/") }, { query:"version=2&id=" + "-".repeat(36) }]) {
            assert.strictEqual(wandStreamId({ ...link, ...bad }), undefined);
        }
    });
    test("a missing step or heartbeat stays missing even during constant traffic", () => {
        for (const missing of [1, 26, 27, 28]) {
            const input = new WandArrivals(false);
            for (let seq = 1; seq < missing; ++seq) { assert.ok(input.receive(seq, seq)); }
            for (let seq = 1; seq <= 35; ++seq) { assert.ok(input.receive(missing + seq, 50 + seq * 160)); }
            assert.strictEqual(input.next, missing);
            assert.strictEqual(input.failure(210 + wandGapMs), `missing message ${missing}`);
        }
    });
    test("an old Receiver can fill a gap across several URL opens without ever going silent", () => {
        const input = new WandArrivals(false);
        for (const [seq, time] of [[1,0],[2,1116],[4,2221],[4,3158],[5,4240],[3,5353]]) {
            if (seq !== 1) { assert.ok(!input.failure(time)); }
            assert.strictEqual(input.receive(seq,time), time !== 3158);
        }
        assert.strictEqual(input.next, 6);
        const quiet = new WandArrivals(false);
        quiet.receive(1, 1); quiet.receive(3, 2);
        assert.strictEqual(quiet.failure(3 + wandLeaseMs), "missing heartbeat");
    });
    test("reordering, duplicates and slow Git after a complete release", () => {
        const input = new WandArrivals(false);
        assert.ok(input.receive(2, 0));
        assert.ok(!input.receive(2, 22));
        assert.ok(!input.failure(2999));
        assert.ok(input.receive(1, 2999));
        assert.strictEqual(input.next, 3);
        assert.ok(!input.receive(1, 3000));
        assert.ok(!input.failure(4000));
        assert.strictEqual(input.failure(6100), "missing heartbeat");
        input.confirmRelease();
        assert.ok(!input.failure(20000));
        assert.ok(!input.receive(4, 25000));
    });
    test("the 64 slot limit applies to missing predecessors, not a fast ordered burst", () => {
        const ordered = new WandArrivals(true), gap = new WandArrivals(false);
        for (let n = 1; n <= 188; n++) { assert.ok(ordered.receive(n, n)); }
        assert.ok(!ordered.failure(188));
        for (let n = 2; n <= 65; n++) { assert.ok(gap.receive(n, n)); }
        assert.strictEqual(gap.failure(65), "missing message 1");
    });
});
