import * as assert from "assert";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { fileStateOnDisk, MarkedFileChanges } from "../../markedFileChanges";

// A held batch with scripted file states and folder events, so every order can be tested without timing.
const held = () => {
    const states = new Map<string, string>();
    const folders = new Map<string, (file: string) => void>();
    const log = { reads: [] as string[], watched: [] as string[], stopped: [] as string[], changed: [] as string[] };
    const changes = new MarkedFileChanges({
        state: async file => { log.reads.push(file); return states.get(file) ?? "first"; },
        watch: (directory, touched) => {
            log.watched.push(directory);
            folders.set(directory, touched);
            return { dispose: () => { log.stopped.push(directory); folders.delete(directory); } };
        },
        changed: file => { log.changed.push(file); },
    });
    return {
        changes, log,
        mark: async (...marks: string[]) => {
            changes.update(marks);
            await settled();
        },
        save: async (file: string, state: string) => {
            states.set(file, state);
            folders.get(path.dirname(file))?.(file);
            await settled();
        },
        setSilently: (file: string, state: string) => { states.set(file, state); },
        touch: (file: string) => { folders.get(path.dirname(file))?.(file); },
    };
};
const settled = () => new Promise<void>(resolve => setImmediate(resolve));

suite("Marked files that change during a held review", () => {
    test("flags only the marked file that changed, once", async () => {
        const { changes, log, mark, save } = held();
        await mark("/repo/a.ts", "/repo/b.ts");
        await save("/repo/unrelated.ts", "second");
        assert.deepStrictEqual(log.changed, []);

        await save("/repo/a.ts", "second");
        await save("/repo/a.ts", "third");
        assert.deepStrictEqual(log.changed, ["/repo/a.ts"]);
        assert.strictEqual(changes.has("/repo/a.ts"), true);
        assert.strictEqual(changes.has("/repo/b.ts"), false);
    });

    test("an event without a new state, such as a late one from before the mark, changes nothing", async () => {
        const { log, mark, touch } = held();
        await mark("/repo/a.ts");
        touch("/repo/a.ts");
        await settled();
        assert.deepStrictEqual(log.changed, []);
    });

    test("a change during the first read is still caught", async () => {
        const { changes, setSilently, touch } = held();
        changes.update(["/repo/a.ts"]); // the read has started, not finished
        setSilently("/repo/a.ts", "second");
        touch("/repo/a.ts");
        await settled();
        assert.strictEqual(changes.has("/repo/a.ts"), true);
    });

    test("repaints of an unchanged batch start no work", async () => {
        const { log, mark } = held();
        await mark("/repo/a.ts", "/repo/b.ts");
        await mark("/repo/a.ts", "/repo/b.ts");
        assert.deepStrictEqual(log.reads, ["/repo/a.ts", "/repo/b.ts"]);
        assert.deepStrictEqual(log.watched, ["/repo"]);
    });

    test("Play moving the cursor through a still-marked file cannot clear its warning", async () => {
        const { changes, log, mark, save } = held();
        await mark("/repo/a.ts", "/repo/b.ts");
        await save("/repo/a.ts", "second");
        await mark("/repo/a.ts");
        await mark("/repo/a.ts", "/repo/b.ts");
        assert.strictEqual(changes.has("/repo/a.ts"), true);
        assert.strictEqual(log.reads.filter(file => file === "/repo/a.ts").length, 2);
    });

    test("unmarking and marking again starts from the current version", async () => {
        const { changes, mark, save } = held();
        await mark("/repo/a.ts", "/repo/b.ts");
        await save("/repo/b.ts", "second");
        await mark("/repo/a.ts");
        assert.strictEqual(changes.has("/repo/b.ts"), false);
        await mark("/repo/a.ts", "/repo/b.ts");
        assert.strictEqual(changes.has("/repo/b.ts"), false);
    });

    test("watches each folder once and stops them all when the hold ends", async () => {
        const { changes, log, mark, save } = held();
        await mark("/repo/a.ts", "/repo/b.ts", "/repo/src/c.ts");
        await mark("/repo/a.ts"); // scrolling back must not restart the watcher for src
        await mark("/repo/a.ts", "/repo/src/c.ts");
        assert.deepStrictEqual(log.watched, ["/repo", "/repo/src"]);
        assert.deepStrictEqual(log.stopped, []);

        await save("/repo/a.ts", "second");
        await mark();
        assert.deepStrictEqual(log.stopped, ["/repo", "/repo/src"]);
        assert.strictEqual(changes.has("/repo/a.ts"), false);
    });

    test("a Git refresh checks marked files in that repository only", async () => {
        const { changes, log, mark, setSilently } = held();
        await mark("/work/repo/a.ts", "/work/repo-2/a.ts");
        setSilently("/work/repo/a.ts", "ENOENT");
        setSilently("/work/repo-2/a.ts", "ENOENT");
        changes.recheck("/work/repo");
        await settled();
        assert.deepStrictEqual(log.changed, ["/work/repo/a.ts"]);
    });

    test("the state on disk changes for a save, replacement, deletion and restore, but not a read", async () => {
        const directory = fs.mkdtempSync(path.join(os.tmpdir(), "better-git-marks-"));
        try {
            const file = path.join(directory, "a.txt");
            fs.writeFileSync(file, "one");
            const saved = await fileStateOnDisk(file);
            fs.readFileSync(file);
            assert.strictEqual(await fileStateOnDisk(file), saved);

            fs.writeFileSync(file, "longer");
            const edited = await fileStateOnDisk(file);
            assert.notStrictEqual(edited, saved);

            fs.writeFileSync(path.join(directory, "new.txt"), "longer");
            fs.renameSync(path.join(directory, "new.txt"), file);
            const replaced = await fileStateOnDisk(file);
            assert.notStrictEqual(replaced, edited);

            fs.renameSync(file, path.join(directory, "renamed.txt"));
            const missing = await fileStateOnDisk(file);
            assert.strictEqual(missing, "ENOENT");
            fs.writeFileSync(file, "back");
            assert.notStrictEqual(await fileStateOnDisk(file), missing);
        } finally {
            fs.rmSync(directory, { recursive: true, force: true });
        }
    });
});
