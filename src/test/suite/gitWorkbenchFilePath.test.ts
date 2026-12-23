// Non-GUI coverage for home-shortened paths, including nonexistent deleted files; run through npm test.
import * as assert from "assert";
import * as path from "path";
import { OpaqueTabFiles, resolveWorkbenchFilePath } from "../../workbenchFilePath";

suite("Workbench review path", () => {
    const home = path.resolve("home", "reviewer");

    test("expands home labels for deleted images without checking for a working file", () => {
        for (const relative of ["Projects/app/deleted.png", "Projects/app/deleted.txt", "Projects/app/space # é%.png"]) {
            assert.strictEqual(resolveWorkbenchFilePath(`~/${relative}`, home), path.join(home, relative));
        }
        assert.strictEqual(resolveWorkbenchFilePath("~", home), home);
    });

    test("preserves absolute paths and literal tildes inside real paths", () => {
        for (const copied of [path.join(home, "Projects/app/image.png"), "/tmp/~literal.png", "/tmp/~/deleted.png",
            "/~/literal-root.png", "~another-user/file.png", "relative/file.png", "", "  /tmp/spaces.png  "]) {
            assert.strictEqual(resolveWorkbenchFilePath(copied, home), copied);
        }
    });

    test("keeps platform-specific separators", () => {
        assert.strictEqual(resolveWorkbenchFilePath("~\\Projects\\deleted.png", home),
            path.sep === "\\" ? path.join(home, "Projects\\deleted.png") : "~\\Projects\\deleted.png");
    });
});

// Regression checks for the exact ownership boundary of VS Code's Copy Path fallback. — GPT-6.3 Astra
suite("Image comparison paths", () => {
    const image = () => ({ label: "same.png (Working Tree)", input: undefined as unknown });
    type Tab = ReturnType<typeof image>;
    const A = "file:///left/same.png", B = "file:///right/same.png";
    let active: Tab | undefined;
    let paths: OpaqueTabFiles<Tab>;
    const show = (tab: Tab) => { active = tab; paths.observe([tab], []); };
    setup(() => {
        active = undefined;
        paths = new OpaqueTabFiles<Tab>(() => active);
    });

    test("opening remembers only the new tab, including lookups while the command is still running", async () => {
        const a = image(), b = image();
        let during: Promise<void> | undefined;
        let reads = 0;
        await paths.open(A, "same.png", async () => {
            show(a);
            during = paths.resolve(a, async () => { reads++; return B; });
        });
        await during;
        assert.strictEqual(reads, 0);
        assert.strictEqual(paths.fileFor(a), A);
        show(b);
        assert.strictEqual(paths.fileFor(b), undefined);
        await Promise.all([1, 2, 3].map(() => paths.resolve(b, async () => { reads++; return B; })));
        assert.strictEqual(reads, 1);
        assert.strictEqual(paths.fileFor(b), B);
        assert.strictEqual(paths.fileFor(a), A);
        paths.observe([], [a]);
        assert.strictEqual(paths.fileFor(a), undefined);
    });

    test("no-op, failed, unrelated and overlapping opens never identify by filename", async () => {
        const a = image(), b = image();
        show(a);
        await paths.open(B, "same.png", async () => {});
        assert.strictEqual(paths.fileFor(a), undefined);
        await assert.rejects(paths.open(B, "same.png", async () => { show(b); throw Error("open failed"); }));
        assert.strictEqual(paths.fileFor(b), undefined);
        await paths.open(A, "other.png", async () => show(a));
        await paths.open(A, "same.png", async () => paths.open(B, "same.png", async () => show(b)));
        assert.strictEqual(paths.fileFor(a), undefined);
        assert.strictEqual(paths.fileFor(b), undefined);
    });

    test("a tab switch never borrows a previous lookup, even after switching back", async () => {
        const a = image(), b = image();
        show(a);
        let unlock!: () => void;
        const gate = new Promise<void>(resolve => { unlock = resolve; });
        const first = paths.resolve(a, async current => {
            await gate;
            assert.ok(!current());
            return A;
        });
        show(b);
        let readB = false;
        const second = paths.resolve(b, async () => { readB = true; return B; });
        assert.ok(!readB);
        unlock();
        await Promise.all([first, second]);
        assert.strictEqual(paths.fileFor(a), undefined);
        assert.strictEqual(paths.fileFor(b), B);
        show(a);
        await paths.resolve(a, async () => { show(b); show(a); return B; });
        assert.strictEqual(paths.fileFor(a), undefined);
    });

    test("public inputs skip Copy Path and relabelled or reused tabs cannot inherit stale files", async () => {
        const a = image();
        show(a);
        await paths.resolve(a, async () => A);
        a.label = "other.png";
        assert.strictEqual(paths.fileFor(a), undefined);
        a.input = {};
        let read = false;
        await paths.resolve(a, async () => { read = true; return A; });
        assert.strictEqual(read, false);
    });
});
