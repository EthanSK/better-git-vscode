// Read immutable index snapshots/paths and restore exact Undo receipts without changing working files.
import { fileURLToPath } from "url";
import { execFile } from "child_process";
import * as fs from "fs";
import * as path from "path";
import { promisify } from "util";
import { randomUUID } from "crypto";
import { runWithTransientGitIndexRetry } from "./gitIndexRetry";
import type { StoredStageTransaction } from "./stageTransactionStore";

const exec = promisify(execFile);

export interface IndexSnapshot {
    headTree: string;
    headCommit?: string;
    indexTree: string;
}

export type RestoreResult = "undone" | "head-changed" | "index-changed" | "mixed-stage";

export const sameHead = (left: Pick<IndexSnapshot, "headTree" | "headCommit">,
    right: Pick<IndexSnapshot, "headTree" | "headCommit">): boolean =>
    left.headTree === right.headTree &&
    (left.headCommit === undefined || right.headCommit === undefined || left.headCommit === right.headCommit);

const git = async (root: string, args: string[], env = process.env): Promise<string> =>
    (await exec("git", args, { cwd: root, env, encoding: "utf8" })).stdout.trim();

const readHead = async (root: string): Promise<{ headTree: string; headCommit: string }> => {
    // Read the commit and its tree from one resolved revision. No cache: HEAD,
    // replacement objects and linked worktrees must be checked on every read.
    // Explicit formatting suppresses user log/signature settings and -- keeps
    // a working file named HEAD from making the revision ambiguous.
    try {
        const head = await git(root, [
            "log", "-1", "--no-walk", "--format=%H%n%T", "--no-show-signature",
            "--no-notes", "--no-decorate", "HEAD", "--",
        ]);
        const parts = head.split("\n");
        if (parts.length === 2 && parts.every(value => /^[0-9a-f]{40,64}$/.test(value))) {
            return { headCommit: parts[0], headTree: parts[1] };
        }
    } catch {
        // Preserve the established unborn/error behavior on unusual Git setups.
    }
    let headCommit: string;
    try {
        headCommit = await git(root, ["rev-parse", "--verify", "--quiet", "HEAD"]);
    } catch (error) {
        if ((error as { code?: unknown }).code !== 1) {
            throw error;
        }
        return { headTree: "", headCommit: "" }; // unborn branch
    }
    // Resolve the captured commit, not HEAD again while it might be moving.
    return { headCommit, headTree: await git(root, ["rev-parse", `${headCommit}^{tree}`]) };
};

export const readIndexSnapshot = async (root: string): Promise<IndexSnapshot> => {
    const head = await readHead(root);
    const indexTree = await runWithTransientGitIndexRetry(() => git(root, ["write-tree"]));
    return { ...head, indexTree };
};

// External stages have no saved editor URI. Read the immutable receipt trees,
// not today's working tree/index, and retain both paths of a staged rename.
export const readStageTransactionPaths = async (
    receipt: Pick<StoredStageTransaction, "repoRoot" | "beforeIndexTree" | "afterIndexTree">
): Promise<string[]> => {
    const { stdout } = await exec("git", [
        "diff-tree", "--no-commit-id", "--name-only", "--no-renames", "-r", "-z",
        receipt.beforeIndexTree, receipt.afterIndexTree, "--",
    ], { cwd: receipt.repoRoot, encoding: "utf8", maxBuffer: 16 * 1024 * 1024 });
    // Do not trim: spaces, tabs and newlines are valid parts of Git filenames.
    return stdout.split("\0").filter(Boolean);
};

// Staging a batch may leave some requested files unchanged. Check the
// actual delta, including deletions and names with literal Git metacharacters.
export const stagePathScope = async (
    receipt: Pick<StoredStageTransaction, "repoRoot" | "beforeIndexTree" | "afterIndexTree" | "uri" | "uris">
): Promise<"requested" | "unrelated" | "mixed"> => {
    const uris = receipt.uris ?? (receipt.uri ? [receipt.uri] : []);
    const expected = new Set(uris.map(uri => path.relative(receipt.repoRoot, fileURLToPath(uri)).split(path.sep).join("/")));
    const changed = await readStageTransactionPaths(receipt);
    if (!changed.some(name => expected.has(name))) { return "unrelated"; }
    return changed.every(name => expected.has(name)) ? "requested" : "mixed";
};

// Own Git's actual index.lock before checking or replacing the index. Work on a
// private copy because git write-tree/read-tree would otherwise contend with our
// lock. The final rename is the normal atomic Git index installation protocol.
export const restoreStageTransaction = async (receipt: StoredStageTransaction): Promise<RestoreResult> => {
    const root = receipt.repoRoot;
    // An outside write can still land between preparation and notification.
    // Check immutable paths before taking Git's lock, including older saved
    // receipts. Never restore another file by accident. Found and fixed by GPT-6.3 Astra.
    if (receipt.kind === "betterGitStage" && await stagePathScope(receipt) !== "requested") {
        return "mixed-stage";
    }
    const indexPath = path.resolve(root, await git(root, ["rev-parse", "--git-path", "index"]));
    const lockPath = `${indexPath}.lock`;
    return runWithTransientGitIndexRetry(async () => {
        let lock: fs.promises.FileHandle;
        try {
            lock = await fs.promises.open(lockPath, "wx", 0o600);
        } catch (error) {
            if ((error as NodeJS.ErrnoException).code === "EEXIST") {
                throw new Error(`Unable to create '${lockPath}': File exists.`);
            }
            throw error;
        }
        const temporaryIndex = `${indexPath}.better-git-${randomUUID()}`;
        let installed = false;
        let closed = false;
        try {
            try {
                await fs.promises.copyFile(indexPath, temporaryIndex);
            } catch (error) {
                if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
                    throw error;
                }
            }
            const env = { ...process.env, GIT_INDEX_FILE: temporaryIndex };
            const currentHead = await readHead(root);
            if (!sameHead(receipt, currentHead)) {
                return "head-changed";
            }
            if (await git(root, ["write-tree"], env) !== receipt.afterIndexTree) {
                return "index-changed";
            }
            // A one-tree merge restores the exact tree while reusing stat data for
            // unchanged entries. Plain read-tree clears that cache for every
            // file, forcing the next status to reopen/rehash the whole repo.
            // -i confines this to our private index; never inspect or update
            // working files while restoring a partially staged transaction.
            await git(root, ["read-tree", "-m", "-i", receipt.beforeIndexTree], env);
            await lock.writeFile(await fs.promises.readFile(temporaryIndex));
            await lock.sync();
            if (!sameHead(currentHead, await readHead(root))) {
                return "head-changed";
            }
            await lock.close();
            closed = true;
            await fs.promises.rename(lockPath, indexPath);
            installed = true;
            return "undone";
        } finally {
            if (!closed) {
                await lock.close();
            }
            // Only remove the lock we created, never a pre-existing Git lock.
            if (!installed) {
                await fs.promises.rm(lockPath, { force: true });
            }
            await fs.promises.rm(temporaryIndex, { force: true });
            await fs.promises.rm(`${temporaryIndex}.lock`, { force: true });
        }
    });
};
