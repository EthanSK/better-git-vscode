// Exercise the listener protocol and lifetime without changing real display settings. — GPT-6.3 Astra
import * as assert from "assert";
import { spawn } from "child_process";
import { once } from "events";
import { MacDisplayMonitor, parseDisplays } from "../../macDisplayMonitor";

suite("Display notification listener", () => {
    const screen = { uuid: "id", width: 1440, height: 900, builtIn: false };

    test("rejects corrupt and transient empty snapshots instead of switching modes", () => {
        for (const value of ["[", "[]", "{}", "[null]", '[{"width":1}]',
            JSON.stringify([{ ...screen, height: 0 }])]) {
            assert.throws(() => parseDisplays(value));
        }
    });

    test("reuses one child, consumes successive notifications and exits on disposal", async () => {
        const errors: unknown[] = [];
        let launches = 0;
        let changes = 0;
        const child = spawn(process.execPath, ["-e", "process.stdin.pipe(process.stdout)"]);
        let next: () => void = () => {};
        const listener = new MacDisplayMonitor("test", () => { changes++; next(); },
            error => errors.push(error), () => { launches++; return child; });
        try {
            assert.strictEqual(listener.current(), undefined);
            const send = async (width: number) => {
                const received = new Promise<void>(resolve => { next = resolve; });
                child.stdin.write(JSON.stringify([{ ...screen, width }]) + "\n");
                await received;
                assert.deepStrictEqual(listener.current(), [{ ...screen, width }]);
            };
            await send(1440);
            for (let i = 0; i < 100; i++) { listener.current(); }
            await send(1920);
            assert.strictEqual(launches, 1);
            assert.strictEqual(changes, 2);
            const closed = once(child, "close");
            listener.dispose();
            await closed;
            assert.deepStrictEqual(errors, []);
        } finally { listener.dispose(); }
    });

    test("a missing helper does not start a relaunch loop and permits an explicit retry", async () => {
        let notify: () => void = () => {};
        let errors = 0;
        const listener = new MacDisplayMonitor("/nonexistent/better-git-display-monitor", () => assert.fail(),
            () => { errors++; notify(); });
        try {
            for (let attempt = 1; attempt <= 2; attempt++) {
                const failed = new Promise<void>(resolve => { notify = resolve; });
                listener.current();
                await failed;
                assert.strictEqual(errors, attempt);
            }
        } finally { listener.dispose(); }
    });
});
