import * as assert from "assert";
import { execFileSync } from "child_process";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { readIndexSnapshot, readStageTransactionPaths, restoreStageTransaction } from "../../gitStageUndo";
import { pathToFileURL } from "url";
import { StageTransactionObserver } from "../../stageTransactionObserver";
import { StageTransactionStore, StoredStageTransaction } from "../../stageTransactionStore";

suite("Git stage undo safety", () => {
    let root: string;
    const git = (...args: string[]): string => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
    const write = (name: string, content: string): void => fs.writeFileSync(path.join(root, name), content);

    setup(() => {
        root = fs.mkdtempSync(path.join(os.tmpdir(), "better-git-undo-safety-"));
        git("init", "-q");
        git("config", "user.name", "Undo Test");
        git("config", "user.email", "undo@example.invalid");
        git("config", "commit.gpgsign", "false");
        write("a.txt", "base\n");
        git("add", "a.txt");
        git("commit", "-qm", "base");
    });
    teardown(() => fs.rmSync(root, { recursive: true, force: true }));

    const stage = async (): Promise<StoredStageTransaction> => {
        const before = await readIndexSnapshot(root);
        write("a.txt", "staged\n");
        git("add", "a.txt");
        const after = await readIndexSnapshot(root);
        return { schema: 2, kind: "observedIndexChange", repoRoot: root,
            ...after, beforeIndexTree: before.indexTree, afterIndexTree: after.indexTree,
            recordedAt: new Date().toISOString() };
    };

    const observer = () => new StageTransactionObserver(
        new StageTransactionStore(path.join(root, ".git", "undo.json")), readIndexSnapshot);
    const details = (...names: string[]) => {
        const uris = names.map(name => pathToFileURL(path.join(root, name)).href);
        return { kind: "betterGitStage" as const, uri: uris[0], uris };
    };

    test("a warm stage separates a terminal add even before its notification", async () => {
        const owner = observer();
        await owner.prepare(root);
        write("b.txt", "external");
        git("add", "b.txt");
        const prepared = await owner.prepareStage(root);
        write("a.txt", "reviewed");
        git("add", "a.txt");
        owner.notify(root);
        await owner.observe(root, { ...details("a.txt"), prepared });
        assert.strictEqual((await owner.undoLatest(restoreStageTransaction)).status, "undone");
        assert.strictEqual(git("diff", "--cached", "--name-only"), "b.txt");
        assert.strictEqual((await owner.undoLatest(restoreStageTransaction)).status, "undone");
        assert.strictEqual(git("diff", "--cached", "--name-only"), "");
        assert.strictEqual(fs.readFileSync(path.join(root, "a.txt"), "utf8"), "reviewed");
        assert.strictEqual(fs.readFileSync(path.join(root, "b.txt"), "utf8"), "external");
    });

    test("a later whole-file stage preserves an unseen partial stage of the same file", async () => {
        const owner = observer();
        await owner.prepare(root);
        write("a.txt", "partial");
        git("add", "a.txt");
        write("a.txt", "all changes");
        const prepared = await owner.prepareStage(root);
        git("add", "a.txt");
        await owner.observe(root, { ...details("a.txt"), prepared });
        assert.strictEqual((await owner.undoLatest(restoreStageTransaction)).status, "undone");
        assert.strictEqual(git("show", ":a.txt"), "partial");
    });

    test("a mixed receipt cannot restore an unrelated path even after an early notification", async () => {
        const owner = observer();
        const prepared = await owner.prepareStage(root);
        write("a.txt", "ours");
        write("other", "theirs");
        git("add", "other");
        git("add", "a.txt");
        owner.notify(root);
        await owner.observe(root, { ...details("a.txt"), prepared });
        const tree = git("write-tree");
        assert.strictEqual((await owner.undoLatest(restoreStageTransaction)).status, "mixed-stage");
        assert.strictEqual(git("write-tree"), tree);
        assert.strictEqual(fs.existsSync(path.join(root, ".git", "index.lock")), false);
    });

    test("a no-op add cannot take ownership of the preceding external receipt", async () => {
        const owner = observer();
        await owner.prepare(root);
        write("other", "external");
        git("add", "other");
        const prepared = await owner.prepareStage(root);
        git("add", "a.txt");
        await owner.observe(root, { ...details("a.txt"), prepared });
        assert.strictEqual((await owner.loadLatestReceipt())?.kind, "observedIndexChange");
        assert.strictEqual((await owner.undoLatest(restoreStageTransaction)).status, "undone");
    });

    test("exact multi-file restore survives another window observing it first", async () => {
        const owner = observer();
        const second = observer();
        const names = ["a.txt", "file #1%.txt"];
        await second.prepare(root);
        const prepared = await owner.prepareStage(root);
        for (const name of names) { write(name, "stage batch"); }
        git("add", ...names);
        await second.observe(root);
        await owner.observe(root, { ...details(...names), prepared });
        assert.deepStrictEqual((await owner.loadLatestReceipt())?.uris, details(...names).uris);
        assert.strictEqual((await second.undoLatest(restoreStageTransaction)).status, "undone");
        assert.strictEqual(git("diff", "--cached", "--name-only"), "");
        assert.strictEqual((await owner.undoLatest(restoreStageTransaction)).status, "empty");
    });

    test("a delayed save leaves a newer unrelated stage unlabelled", async () => {
        const owner = observer();
        const prepared = await owner.prepareStage(root);
        write("a.txt", "ours");
        git("add", "a.txt");
        await owner.observe(root);
        write("other", "external");
        git("add", "other");
        await owner.observe(root, { ...details("a.txt"), prepared });
        const latest = await owner.loadLatestReceipt();
        assert.strictEqual(latest?.kind, "observedIndexChange");
        assert.strictEqual(latest?.uri, undefined);
        assert.strictEqual((await owner.undoLatest(restoreStageTransaction)).status, "undone");
        assert.strictEqual(git("diff", "--cached", "--name-only"), "a.txt");
    });

    test("a stage immediately after an unreported commit remains undoable", async () => {
        const owner = observer();
        await owner.prepare(root);
        git("commit", "--allow-empty", "-qm", "new HEAD");
        const prepared = await owner.prepareStage(root);
        write("a.txt", "new");
        git("add", "a.txt");
        await owner.observe(root, { ...details("a.txt"), prepared });
        assert.strictEqual((await owner.undoLatest(restoreStageTransaction)).status, "undone");
        assert.strictEqual(git("diff", "--cached", "--name-only"), "");
    });

    test("reads exact HEAD identity despite log settings and a file named HEAD", async () => {
        write("HEAD", "a working file, not a revision\n");
        git("config", "format.pretty", "oneline");
        git("config", "log.showSignature", "true");
        git("config", "log.decorate", "full");
        const snapshot = await readIndexSnapshot(root);
        assert.strictEqual(snapshot.headCommit, git("rev-parse", "--verify", "HEAD"));
        assert.strictEqual(snapshot.headTree, git("rev-parse", "HEAD^{tree}"));
        assert.strictEqual(snapshot.indexTree, git("write-tree"));
    });

    test("fresh snapshots see a same-tree HEAD move without cached identity", async () => {
        const before = await readIndexSnapshot(root);
        git("commit", "--allow-empty", "-qm", "same tree, new commit");
        const after = await readIndexSnapshot(root);
        assert.notStrictEqual(after.headCommit, before.headCommit);
        assert.strictEqual(after.headTree, before.headTree);
        assert.strictEqual(after.headCommit, git("rev-parse", "HEAD"));
    });

    test("reads a replacement commit tree afresh without changing the HEAD object id", async () => {
        const before = await readIndexSnapshot(root);
        write("a.txt", "replacement tree\n");
        git("add", "a.txt");
        git("commit", "-qm", "replacement");
        const replacement = git("rev-parse", "HEAD");
        git("reset", "--hard", before.headCommit!);
        git("replace", before.headCommit!, replacement);
        const replaced = await readIndexSnapshot(root);
        assert.strictEqual(replaced.headCommit, before.headCommit);
        assert.strictEqual(replaced.headTree, git("rev-parse", `${before.headCommit}^{tree}`));
        assert.notStrictEqual(replaced.headTree, before.headTree);
        git("replace", "-d", before.headCommit!);
        assert.strictEqual((await readIndexSnapshot(root)).headTree, before.headTree);
    });

    test("restores the exact prior index and keeps later working-file edits", async () => {
        const receipt = await stage();
        write("a.txt", "later unsaved-on-disk work\n");
        assert.strictEqual(await restoreStageTransaction(receipt), "undone");
        assert.strictEqual(git("write-tree"), receipt.beforeIndexTree);
        assert.strictEqual(fs.readFileSync(path.join(root, "a.txt"), "utf8"), "later unsaved-on-disk work\n");
        assert.strictEqual(fs.existsSync(path.join(root, ".git/index.lock")), false);
    });

    test("keeps cached stat information for files untouched by Undo", async () => {
        write("untouched.txt", "unchanged file that must not be rehashed\n");
        git("add", "untouched.txt");
        git("commit", "-qm", "add unchanged fixture");
        const before = git("ls-files", "--debug", "--", "untouched.txt");
        assert.ok(!before.includes("ctime: 0:0"), "fixture must begin with populated stat information");
        const receipt = await stage();
        assert.strictEqual(await restoreStageTransaction(receipt), "undone");
        assert.strictEqual(git("ls-files", "--debug", "--", "untouched.txt"), before);
        assert.strictEqual(git("write-tree"), receipt.beforeIndexTree);
        assert.strictEqual(fs.readFileSync(path.join(root, "untouched.txt"), "utf8"), "unchanged file that must not be rehashed\n");
    });

    test("finds receipt paths after Undo without including newer index changes", async () => {
        const receipt = await stage();
        await restoreStageTransaction(receipt);
        write("b.txt", "newer stage\n");
        git("add", "b.txt");
        assert.deepStrictEqual(await readStageTransactionPaths(receipt), ["a.txt"]);
    });

    test("preserves whitespace and newlines in restored filenames", async () => {
        const before = await readIndexSnapshot(root);
        const name = " leading \tname\n.txt ";
        write(name, "new file\n");
        git("add", "--", name);
        const after = await readIndexSnapshot(root);
        const receipt: StoredStageTransaction = { schema: 2, kind: "observedIndexChange", repoRoot: root,
            ...after, beforeIndexTree: before.indexTree, afterIndexTree: after.indexTree, recordedAt: new Date().toISOString() };
        assert.deepStrictEqual(await readStageTransactionPaths(receipt), [name]);
    });

    test("keeps both rename paths available for the restored change list", async () => {
        const before = await readIndexSnapshot(root);
        git("mv", "a.txt", "renamed.txt");
        const after = await readIndexSnapshot(root);
        const receipt: StoredStageTransaction = { schema: 2, kind: "observedIndexChange", repoRoot: root,
            ...after, beforeIndexTree: before.indexTree, afterIndexTree: after.indexTree, recordedAt: new Date().toISOString() };
        assert.deepStrictEqual(await readStageTransactionPaths(receipt), ["a.txt", "renamed.txt"]);
    });

    test("rechecks the index after a lock retry and preserves newer staged work", async () => {
        const receipt = await stage();
        const index = path.join(root, ".git/index");
        const newerIndex = path.join(root, ".git/newer-test-index");
        fs.copyFileSync(index, newerIndex);
        write("b.txt", "newer staged work\n");
        execFileSync("git", ["add", "b.txt"], { cwd: root, env: { ...process.env, GIT_INDEX_FILE: newerIndex } });
        const newerBytes = fs.readFileSync(newerIndex);
        fs.writeFileSync(`${index}.lock`, "owned by the competing Git writer", { flag: "wx" });
        const restore = restoreStageTransaction(receipt);
        // Complete that writer during the first retry delay, exactly the window
        // in which the old check-then-retry implementation overwrote its work.
        const writer = new Promise<void>((resolve) => setTimeout(() => {
            fs.renameSync(newerIndex, index);
            fs.unlinkSync(`${index}.lock`);
            resolve();
        }, 40));
        const [status] = await Promise.all([restore, writer]);
        assert.strictEqual(status, "index-changed");
        assert.deepStrictEqual(fs.readFileSync(index), newerBytes);
        assert.strictEqual(git("show", ":b.txt"), "newer staged work");
    });

    test("restores a linked worktree without changing the main worktree index", async () => {
        const mainRoot = root;
        const mainIndex = git("write-tree");
        const linked = path.join(root, "linked-test-worktree");
        git("worktree", "add", "--detach", linked);
        try {
            root = linked;
            const receipt = await stage();
            assert.strictEqual(await restoreStageTransaction(receipt), "undone");
            assert.strictEqual(git("write-tree"), receipt.beforeIndexTree);
        } finally { root = mainRoot; }
        assert.strictEqual(git("write-tree"), mainIndex);
    });

    test("restores a split index", async () => {
        git("update-index", "--split-index");
        const receipt = await stage();
        assert.strictEqual(await restoreStageTransaction(receipt), "undone");
        assert.strictEqual(git("write-tree"), receipt.beforeIndexTree);
    });

    test("preserves sparse-checkout exclusions while restoring the exact index", async () => {
        fs.mkdirSync(path.join(root, "omitted"));
        write("omitted/untouched.txt", "excluded file\n");
        git("add", ".");
        git("commit", "-qm", "sparse fixture");
        git("sparse-checkout", "init", "--cone");
        git("sparse-checkout", "set", "included");
        const before = git("ls-files", "-t", "--", "omitted/untouched.txt");
        assert.ok(before.startsWith("S "));
        assert.strictEqual(fs.existsSync(path.join(root, "omitted/untouched.txt")), false);
        const receipt = await stage();
        assert.strictEqual(await restoreStageTransaction(receipt), "undone");
        assert.strictEqual(git("write-tree"), receipt.beforeIndexTree);
        assert.strictEqual(git("ls-files", "-t", "--", "omitted/untouched.txt"), before);
        assert.strictEqual(fs.existsSync(path.join(root, "omitted/untouched.txt")), false);
    });

    test("restores the empty index on an unborn branch", async () => {
        git("checkout", "--orphan", "unborn-test");
        git("rm", "--cached", "a.txt");
        const receipt = await stage();
        assert.strictEqual(receipt.headCommit, "");
        assert.strictEqual(await restoreStageTransaction(receipt), "undone");
        assert.strictEqual(git("write-tree"), receipt.beforeIndexTree);
        assert.strictEqual(git("ls-files"), "");
        assert.strictEqual(fs.readFileSync(path.join(root, "a.txt"), "utf8"), "staged\n");
    });

    test("refuses a different HEAD commit even when both commits have the same tree", async () => {
        const receipt = await stage();
        git("commit", "--allow-empty", "--only", "-qm", "empty commit while a.txt stays staged");
        assert.strictEqual(git("rev-parse", "HEAD^{tree}"), receipt.headTree);
        assert.notStrictEqual(git("rev-parse", "HEAD"), receipt.headCommit);
        const bytes = fs.readFileSync(path.join(root, ".git/index"));
        assert.strictEqual(await restoreStageTransaction(receipt), "head-changed");
        assert.deepStrictEqual(fs.readFileSync(path.join(root, ".git/index")), bytes);
    });

    test("does not remove an existing index lock when retries run out", async () => {
        const receipt = await stage();
        const lock = path.join(root, ".git/index.lock");
        fs.writeFileSync(lock, "other writer", { flag: "wx" });
        await assert.rejects(restoreStageTransaction(receipt), /File exists/);
        assert.strictEqual(fs.readFileSync(lock, "utf8"), "other writer");
    });
});
