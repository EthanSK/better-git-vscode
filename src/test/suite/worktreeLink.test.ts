import * as assert from 'assert';
import * as fs from 'fs';
import * as path from 'path';
import { execFileSync } from 'child_process';
import { randomUUID } from 'crypto';
import * as vscode from 'vscode';
import { runWithTransientGitIndexRetry } from '../../gitIndexRetry';
import { WorktreeLinkProgress } from '../../gitWorktreeLinkProgress';

suite('Worktree link E2E', () => {
    let root: string;
    let target: string;
    let git: any;
    let api: any;
    const runGit = (cwd: string, ...args: string[]) => execFileSync('git', ['-C', cwd, ...args], { encoding: 'utf8' });
    const resetTarget = () => runWithTransientGitIndexRetry(async () => runGit(target, 'reset', '--hard', 'HEAD'));
    const activePath = () => {
        const input = vscode.window.tabGroups.activeTabGroup.activeTab?.input;
        return input instanceof vscode.TabInputTextDiff ? input.modified.fsPath
            : input instanceof vscode.TabInputText ? input.uri.fsPath : undefined;
    };
    suiteSetup(async () => {
        // The launcher owns this temporary parent until the host exits. Keep these repositories outside
        // EVERY workspace folder: a nested repository is not equivalent to a footer-opened worktree.
        assert.ok(process.env.BGV_REVEAL_WORKTREE_PATH, 'Run with --grep or --all for the external fixture');
        root = fs.realpathSync(fs.mkdtempSync(path.join(path.dirname(process.env.BGV_REVEAL_WORKTREE_PATH!), 'bgv-link-')));
        target = path.join(root, 'outside worktree + % #');
        runGit(root, 'init', '-b', 'main');
        runGit(root, 'config', 'user.email', 'test@local.invalid');
        runGit(root, 'config', 'user.name', 'Link test');
        runGit(root, 'config', 'commit.gpgsign', 'false');
        fs.writeFileSync(path.join(root, 'review.txt'), 'base\n');
        runGit(root, 'add', '.');
        runGit(root, 'commit', '-m', 'base');
        runGit(root, 'worktree', 'add', '-b', 'target', target);
        fs.writeFileSync(path.join(target, 'review.txt'), 'changed\n');
        git = (await vscode.extensions.getExtension<any>('vscode.git')!.activate()).getAPI(1);
        api = await vscode.extensions.getExtension('EthanSK.better-git-vscode')!.activate();
        console.log(`Worktree link host: VS Code ${vscode.version}`);
    });
    test('expiry identifies the phase running at the shared link deadline', () => {
        for (const slowPhase of ['Reading Git status', 'Waiting for the VS Code window']) {
            let now = 0;
            const messages: string[] = [];
            const progress = new WorktreeLinkProgress('target', false, 10000, text => messages.push(text), () => now);
            progress.update(slowPhase);
            now = 14000;
            progress.update('Opening Source Control');
            progress.update('Waiting for the VS Code window');
            progress.stop('expired');
            const expected = slowPhase === 'Reading Git status'
                ? 'Worktree link timed out · Reading Git status' : 'Timed out waiting for the VS Code window';
            assert.strictEqual(messages[messages.length - 1], expected + ' (14000ms)');
            progress.dispose();
        }
    });
    test('opens the exact outside worktree without replacing workspace folders or modifying Git', async () => {
        const folders = vscode.workspace.workspaceFolders?.map(folder => folder.uri.toString());
        const before = runGit(target, 'status', '--porcelain=v1');
        await vscode.commands.executeCommand('better-git-vscode.open-worktree-in-source-control', vscode.Uri.file(target));
        assert.strictEqual(activePath(), path.join(target, 'review.txt'));
        assert.deepStrictEqual(vscode.workspace.workspaceFolders?.map(folder => folder.uri.toString()), folders);
        assert.strictEqual(runGit(target, 'status', '--porcelain=v1'), before);
        assert.strictEqual(fs.readFileSync(path.join(target, 'review.txt'), 'utf8'), 'changed\n');
    });
    test('repeated opening the same diff emits the editor change required for SCM reveal', async () => {
        let changes = 0;
        const listener = vscode.window.tabGroups.onDidChangeTabs(() => { changes++; });
        try {
            await vscode.commands.executeCommand('better-git-vscode.open-worktree-in-source-control', { rootUri: vscode.Uri.file(target) });
            assert.strictEqual(activePath(), path.join(target, 'review.txt'));
            assert.ok(changes > 0, 'same diff must change inputs so VS Code can reveal its row again');
        } finally { listener.dispose(); }
    });
    test('link folds only in an active window without blocking background opens with startup automation off', async () => {
        const config = vscode.workspace.getConfiguration('better-git-vscode');
        const beforeSetting = config.inspect<boolean>('experimentalScmTreeStateManagement')?.workspaceValue;
        try {
            await config.update('experimentalScmTreeStateManagement', false, vscode.ConfigurationTarget.Workspace);
            const before = api.getScmTreeCommandTrace().length;
            for (let i = 0; i < 2; i++) {
                await vscode.commands.executeCommand('better-git-vscode.open-worktree-in-source-control', vscode.Uri.file(target));
                assert.strictEqual(activePath(), path.join(target, 'review.txt'));
            }
            const trace: string[] = api.getScmTreeCommandTrace().slice(before);
            assert.ok(!trace.includes('workbench.scm.action.focusNextInput'), 'links must never cycle repository inputs');
            if (vscode.window.state.focused) {
                assert.strictEqual(trace.filter(command => command === 'workbench.scm.action.collapseAllRepositories').length, 2);
                assert.strictEqual(trace.filter(command => command === 'list.collapseAllToFocus').length, 2);
            } else {
                assert.ok(trace.every(command => command === 'workbench.view.scm'), 'background links must not operate the focused tree');
            }
        } finally {
            await config.update('experimentalScmTreeStateManagement', beforeSetting, vscode.ConfigurationTarget.Workspace);
        }
    });
    test('a link with Auto Reveal disabled leaves repository expansion alone', async () => {
        const config = vscode.workspace.getConfiguration('scm');
        const previous = config.inspect<boolean>('autoReveal')?.workspaceValue;
        try {
            await config.update('autoReveal', false, vscode.ConfigurationTarget.Workspace);
            const before = api.getScmTreeCommandTrace().length;
            await vscode.commands.executeCommand('better-git-vscode.open-worktree-in-source-control', vscode.Uri.file(target));
            assert.strictEqual(activePath(), path.join(target, 'review.txt'));
            assert.deepStrictEqual(api.getScmTreeCommandTrace().slice(before), ['workbench.view.scm']);
        } finally {
            await config.update('autoReveal', previous, vscode.ConfigurationTarget.Workspace);
        }
    });
    test('reuses an already opened worktree through a filesystem alias', async () => {
        const actual = path.join(path.dirname(root), 'alias-actual');
        const alias = path.join(path.dirname(root), 'alias-link');
        fs.mkdirSync(actual);
        runGit(actual, 'init', '-b', 'main');
        fs.writeFileSync(path.join(actual, 'new.txt'), 'new file\n');
        fs.symlinkSync(actual, alias, 'dir');
        const repository = await git.openRepository(vscode.Uri.file(alias));
        assert.ok(repository);
        await repository.status();
        await vscode.commands.executeCommand('better-git-vscode.open-worktree-in-source-control', vscode.Uri.file(alias));
        assert.ok(activePath());
        assert.strictEqual(fs.realpathSync(activePath()!), path.join(actual, 'new.txt'));
        await vscode.commands.executeCommand('better-git-vscode.open-worktree-in-source-control', vscode.Uri.file(actual));
        assert.strictEqual(fs.realpathSync(activePath()!), path.join(actual, 'new.txt'));
    });
    test('staged-only links leave editor tabs and the index unchanged', async () => {
        await resetTarget();
        fs.writeFileSync(path.join(target, 'review.txt'), 'staged only\n');
        runGit(target, 'add', 'review.txt');
        const tab = vscode.window.tabGroups.activeTabGroup.activeTab;
        const before = runGit(target, 'status', '--porcelain=v1');
        let events = 0;
        const listener = vscode.window.tabGroups.onDidChangeTabs(() => { events++; });
        try {
            await vscode.commands.executeCommand('better-git-vscode.open-worktree-in-source-control', vscode.Uri.file(target));
            assert.strictEqual(vscode.window.tabGroups.activeTabGroup.activeTab, tab);
            assert.strictEqual(events, 0, 'must not temporarily preview a staged file');
            assert.strictEqual(runGit(target, 'status', '--porcelain=v1'), before);
        } finally { listener.dispose(); await resetTarget(); }
    });
    test('copies a chat-compatible link for the selected header, including path punctuation', async () => {
        const previous = await vscode.env.clipboard.readText();
        let copied = '';
        try {
            await vscode.commands.executeCommand('better-git-vscode.copy-worktree-link', { rootUri: vscode.Uri.file(target) });
            copied = await vscode.env.clipboard.readText();
            const wrapper = new URL(copied);
            assert.strictEqual(wrapper.origin, 'https://vscode.dev');
            const uri = new URL(decodeURIComponent(wrapper.searchParams.get('url')!));
            assert.strictEqual(uri.hostname, 'ethansk.better-git-vscode');
            assert.strictEqual(uri.searchParams.get('path'), target);
        } finally {
            if (copied && await vscode.env.clipboard.readText() === copied) { await vscode.env.clipboard.writeText(previous); }
        }
    });
    test('a clean worktree and invalid path do not fall back to a different repository', async () => {
        const before = activePath();
        const traceStart = api.getScmTreeCommandTrace().length;
        await vscode.commands.executeCommand('better-git-vscode.open-worktree-in-source-control', { rootUri: vscode.Uri.file(root) });
        assert.strictEqual(activePath(), before);
        const repositories = git.repositories.map((repo: any) => repo.rootUri.fsPath).sort();
        await vscode.commands.executeCommand('better-git-vscode.open-worktree-in-source-control', { rootUri: vscode.Uri.file(path.join(root, 'missing')) });
        assert.strictEqual(activePath(), before);
        assert.deepStrictEqual(git.repositories.map((repo: any) => repo.rootUri.fsPath).sort(), repositories);
        assert.ok(api.getScmTreeCommandTrace().slice(traceStart).includes('workbench.view.scm'));
    });
    for (const command of ['stage-current-file-and-advance', 'stage-and-next-changed-file']) {
        test(`link-opened review: ${command} stages the highlighted file and opens the next`, async () => {
            await resetTarget();
            fs.writeFileSync(path.join(target, 'review.txt'), 'changed again\n');
            fs.writeFileSync(path.join(target, 'zz-next.txt'), 'next file\n');
            const mainBefore = runGit(root, 'status', '--porcelain=v1');
            await vscode.commands.executeCommand('better-git-vscode.open-worktree-in-source-control', vscode.Uri.file(target));
            assert.strictEqual(activePath(), path.join(target, 'review.txt'));
            await vscode.commands.executeCommand(`better-git-vscode.${command}`);
            assert.strictEqual(runGit(target, 'diff', '--cached', '--name-only').trim(), 'review.txt');
            assert.strictEqual(activePath(), path.join(target, 'zz-next.txt'), 'Stage must advance from the link-opened file');
            assert.strictEqual(runGit(root, 'status', '--porcelain=v1'), mainBefore);
        });
    }
    for (const source of ['corsair', 'razer']) {
        for (const direction of ['next', 'previous']) {
            test(`link-opened hold release: ${source} ${direction} advances, moves fire and undoes`, async () => {
                await resetTarget();
                fs.writeFileSync(path.join(target, 'review.txt'), 'held change\n');
                fs.writeFileSync(path.join(target, 'zz-next.txt'), 'next file\n');
                await vscode.commands.executeCommand('better-git-vscode.open-worktree-in-source-control', vscode.Uri.file(target));
                // Repeat the link with its diff already active, as when returning to a task footer.
                await vscode.commands.executeCommand('better-git-vscode.open-worktree-in-source-control', vscode.Uri.file(target));
                await api.whenReviewDecorationSettled();
                const first = vscode.Uri.file(path.join(target, 'review.txt'));
                const next = vscode.Uri.file(path.join(target, 'zz-next.txt'));
                assert.strictEqual(api.getReviewDecorationBadge(first), '🔥🔥');
                await vscode.commands.executeCommand('better-git-vscode.stage-hold-ready', source);
                assert.strictEqual(runGit(target, 'diff', '--cached', '--name-only'), '', 'Hold must not stage');
                await vscode.commands.executeCommand('better-git-vscode.stage-hold-clear', source);
                await vscode.commands.executeCommand(`better-git-vscode.stage-and-${direction}-changed-file`);
                await api.whenReviewDecorationSettled();
                assert.strictEqual(runGit(target, 'diff', '--cached', '--name-only').trim(), 'review.txt');
                assert.strictEqual(activePath(), next.fsPath);
                assert.strictEqual(api.getReviewDecorationBadge(first), undefined);
                assert.strictEqual(api.getReviewDecorationBadge(next), '🔥🔥');
                await vscode.commands.executeCommand('better-git-vscode.undo-last-stage-and-advance');
                await api.whenReviewDecorationSettled();
                assert.strictEqual(runGit(target, 'diff', '--cached', '--name-only'), '');
                assert.strictEqual(activePath(), first.fsPath);
                assert.strictEqual(api.getReviewDecorationBadge(first), '🔥🔥');
                assert.strictEqual(fs.readFileSync(first.fsPath, 'utf8'), 'held change\n');
            });
        }
    }
    for (const kind of ['partially staged text', 'partially staged image', 'deleted', 'new']) {
        test(`link-opened ${kind}: release stages exactly that file and opens the next`, async () => {
            await resetTarget();
            runGit(target, 'clean', '-fd');
            const firstName = kind === 'partially staged image' ? '00-first.png' : kind === 'new' ? '00-new.txt' : 'review.txt';
            const first = vscode.Uri.file(path.join(target, firstName));
            const next = vscode.Uri.file(path.join(target, 'zz-next.txt'));
            if (kind === 'partially staged image') {
                fs.writeFileSync(first.fsPath, Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9WlqB9sAAAAASUVORK5CYII=', 'base64'));
                runGit(target, 'add', firstName);
                fs.writeFileSync(first.fsPath, Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAAAAAA6fptVAAAACklEQVR4nGNgAAAAAgABSK+kcQAAAABJRU5ErkJggg==', 'base64'));
            } else if (kind === 'deleted') {
                fs.unlinkSync(first.fsPath);
            } else {
                fs.writeFileSync(first.fsPath, 'first change\n');
                if (kind === 'partially staged text') {
                    runGit(target, 'add', firstName);
                    fs.appendFileSync(first.fsPath, 'unstaged change\n');
                }
            }
            if (kind !== 'deleted') { fs.writeFileSync(next.fsPath, 'next file\n'); }
            await vscode.commands.executeCommand('better-git-vscode.open-worktree-in-source-control', vscode.Uri.file(target));
            await api.whenReviewDecorationSettled();
            assert.strictEqual(api.getCurrentReviewUri(), first.toString());
            if (kind === 'deleted') {
                // Add the next entry after the link opens the deletion fallback.
                fs.writeFileSync(next.fsPath, 'next file\n');
                await git.getRepository(first).status();
            }
            await vscode.commands.executeCommand('better-git-vscode.stage-hold-ready', 'corsair');
            await vscode.commands.executeCommand('better-git-vscode.stage-hold-clear', 'corsair');
            await vscode.commands.executeCommand('better-git-vscode.stage-and-next-changed-file');
            await api.whenReviewDecorationSettled();
            assert.strictEqual(runGit(target, 'diff', '--cached', '--name-only').trim(), firstName);
            assert.strictEqual(activePath(), next.fsPath);
            assert.strictEqual(api.getReviewDecorationBadge(next), '🔥🔥');
            if (kind === 'deleted') { assert.ok(!fs.existsSync(first.fsPath)); }
        });
    }
    test('link-opened rapid hold releases consume two files in order', async () => {
        await resetTarget();
        runGit(target, 'clean', '-fd');
        fs.writeFileSync(path.join(target, 'review.txt'), 'first\n');
        fs.writeFileSync(path.join(target, 'yy-second.txt'), 'second\n');
        fs.writeFileSync(path.join(target, 'zz-third.txt'), 'third\n');
        await vscode.commands.executeCommand('better-git-vscode.open-worktree-in-source-control', vscode.Uri.file(target));
        await Promise.all([
            vscode.commands.executeCommand('better-git-vscode.stage-and-next-changed-file'),
            vscode.commands.executeCommand('better-git-vscode.stage-and-next-changed-file'),
        ]);
        assert.strictEqual(runGit(target, 'diff', '--cached', '--name-only').trim(), 'review.txt\nyy-second.txt');
        assert.strictEqual(activePath(), path.join(target, 'zz-third.txt'));
        await vscode.commands.executeCommand('better-git-vscode.undo-last-stage-and-advance');
        assert.strictEqual(runGit(target, 'diff', '--cached', '--name-only').trim(), 'review.txt');
        assert.strictEqual(activePath(), path.join(target, 'yy-second.txt'));
        await vscode.commands.executeCommand('better-git-vscode.undo-last-stage-and-advance');
        assert.strictEqual(runGit(target, 'diff', '--cached', '--name-only'), '');
        assert.strictEqual(activePath(), path.join(target, 'review.txt'));
    });
    test('switching worktrees during a slow stage preserves the new selection and cancels queued releases', async () => {
        await resetTarget();
        runGit(target, 'clean', '-fd');
        fs.writeFileSync(path.join(target, 'review.txt'), 'first\n');
        fs.writeFileSync(path.join(target, 'zz-next.txt'), 'next\n');
        fs.writeFileSync(path.join(root, 'review.txt'), 'other worktree\n');
        await vscode.commands.executeCommand('better-git-vscode.open-worktree-in-source-control', vscode.Uri.file(target));
        const prototype = Object.getPrototypeOf(git.getRepository(vscode.Uri.file(target)));
        const original = prototype.add;
        let release!: () => void;
        let entered!: () => void;
        const gate = new Promise<void>(resolve => { release = resolve; });
        const started = new Promise<void>(resolve => { entered = resolve; });
        prototype.add = async function (...args: any[]) {
            if (this.rootUri.fsPath === target) { entered(); await gate; }
            return original.apply(this, args);
        };
        let stages: Promise<unknown>[] = [];
        try {
            stages = [
                Promise.resolve(vscode.commands.executeCommand('better-git-vscode.stage-and-next-changed-file')),
                Promise.resolve(vscode.commands.executeCommand('better-git-vscode.stage-and-next-changed-file')),
            ];
            await Promise.race([started, new Promise((_, reject) => setTimeout(() => reject(new Error('Stage did not reach Git')), 5000))]);
            await vscode.commands.executeCommand('better-git-vscode.open-worktree-in-source-control', vscode.Uri.file(root));
            release();
            await Promise.all(stages);
            assert.strictEqual(activePath(), path.join(root, 'review.txt'));
            assert.strictEqual(runGit(target, 'diff', '--cached', '--name-only').trim(), 'review.txt');
            assert.strictEqual(runGit(root, 'diff', '--cached', '--name-only'), '');
        } finally {
            release();
            await Promise.allSettled(stages);
            prototype.add = original;
            fs.writeFileSync(path.join(root, 'review.txt'), 'base\n');
        }
    });
    test('the last file stays open without queued releases staging an older editor from another worktree', async () => {
        await resetTarget();
        runGit(target, 'clean', '-fd');
        fs.writeFileSync(path.join(root, 'review.txt'), 'other worktree\n');
        await vscode.window.showTextDocument(vscode.Uri.file(path.join(root, 'review.txt')), { preview: false });
        fs.writeFileSync(path.join(target, 'review.txt'), 'last file\n');
        await vscode.commands.executeCommand('better-git-vscode.open-worktree-in-source-control', vscode.Uri.file(target));
        await Promise.all(Array.from({ length: 3 }, () => vscode.commands.executeCommand('better-git-vscode.stage-and-next-changed-file')));
        assert.strictEqual(runGit(target, 'diff', '--cached', '--name-only').trim(), 'review.txt');
        assert.strictEqual(runGit(root, 'diff', '--cached', '--name-only'), '');
        assert.strictEqual(activePath(), path.join(target, 'review.txt'));
        fs.writeFileSync(path.join(root, 'review.txt'), 'base\n');
    });
    test('a new worktree link finishes the marked Razer set and ignores its later release', async () => {
        await resetTarget();
        const hold = { source: 'razer', direction: 'next' };
        fs.writeFileSync(path.join(root, 'review.txt'), 'older work\n');
        fs.writeFileSync(path.join(target, 'review.txt'), 'newer work\n');
        try {
            await vscode.commands.executeCommand('better-git-vscode.open-worktree-in-source-control', vscode.Uri.file(root));
            await vscode.commands.executeCommand('git.openChange', vscode.Uri.file(path.join(root, 'review.txt')));
            await vscode.commands.executeCommand('better-git-vscode.begin-mouse-navigation-hold', hold);
            await vscode.commands.executeCommand('better-git-vscode.stage-hold-ready', 'razer');
            await vscode.commands.executeCommand('better-git-vscode.open-worktree-in-source-control', vscode.Uri.file(target));
            await vscode.commands.executeCommand('better-git-vscode.finish-mouse-navigation-hold', hold);
            assert.strictEqual(activePath(), path.join(target, 'review.txt'));
            assert.strictEqual(runGit(root, 'diff', '--cached', '--name-only').trim(), 'review.txt', 'only the already-marked old set commits at the handoff');
            assert.strictEqual(runGit(target, 'diff', '--cached', '--name-only'), '');

            // A fresh press belongs to the new worktree, including its own Undo.
            await vscode.commands.executeCommand('better-git-vscode.begin-mouse-navigation-hold', hold);
            await vscode.commands.executeCommand('better-git-vscode.stage-hold-ready', 'razer');
            await vscode.commands.executeCommand('better-git-vscode.finish-mouse-navigation-hold', hold);
            assert.strictEqual(runGit(target, 'diff', '--cached', '--name-only').trim(), 'review.txt');
            await vscode.commands.executeCommand('better-git-vscode.undo-last-stage-and-advance');
            assert.strictEqual(runGit(target, 'diff', '--cached', '--name-only'), '');
        } finally {
            runGit(root, 'restore', '--staged', '--worktree', 'review.txt');
        }
    });
    for (const released of [false, true]) {
        test(`pending worktree handoff preserves the ${released ? 'already released' : 'still marked'} batch in its captured repository`, async () => {
            await resetTarget(); runGit(target, 'clean', '-fd');
            fs.writeFileSync(path.join(root, 'review.txt'), 'marked old work\n');
            fs.writeFileSync(path.join(root, 'zz-marked.txt'), 'second marked file\n');
            fs.writeFileSync(path.join(target, 'review.txt'), 'unreviewed new work\n');
            let finish: Thenable<unknown> | undefined;
            try {
                await vscode.commands.executeCommand('better-git-vscode.open-worktree-in-source-control', vscode.Uri.file(root));
                const hold = { source: 'razer', direction: 'next' };
                await vscode.commands.executeCommand('better-git-vscode.begin-mouse-navigation-hold', hold);
                await vscode.commands.executeCommand('better-git-vscode.stage-hold-ready', 'razer');
                await vscode.commands.executeCommand('better-git-vscode.adjust-mouse-stage-selection', 'razer', 'down');
                assert.strictEqual(api.getReviewDecorationBadge(vscode.Uri.file(path.join(root, 'review.txt'))), '💥💥');
                assert.strictEqual(api.getReviewDecorationBadge(vscode.Uri.file(path.join(root, 'zz-marked.txt'))), '💥💥');
                if (released) { finish = vscode.commands.executeCommand('better-git-vscode.finish-mouse-navigation-hold', hold); }
                const opened = vscode.commands.executeCommand('better-git-vscode.open-worktree-in-source-control', vscode.Uri.file(target));
                await Promise.all([finish, opened]);
                await api.whenReviewNavigationSettled(); await api.whenStageTransactionsSettled();
                assert.strictEqual(runGit(root, 'diff', '--cached', '--name-only').trim(), 'review.txt\nzz-marked.txt');
                assert.strictEqual(runGit(target, 'diff', '--cached', '--name-only'), '', 'no file in the new worktree was approved');
                assert.strictEqual(activePath(), path.join(target, 'review.txt'), 'the captured stage cannot reclaim the old view');
                const exactOldIndex = runGit(root, 'write-tree');
                await vscode.commands.executeCommand('better-git-vscode.finish-mouse-navigation-hold', hold);
                assert.strictEqual(runGit(root, 'write-tree'), exactOldIndex, 'a late release cannot create another stage');
            } finally {
                await Promise.allSettled([finish]);
                runGit(root, 'restore', '--staged', '--worktree', 'review.txt');
                runGit(root, 'reset', '--', 'zz-marked.txt'); fs.rmSync(path.join(root, 'zz-marked.txt'), { force: true });
            }
        });
    }

    test('a Razer hold while a different worktree is loading cannot cancel the link or stage the old file', async () => {
        await resetTarget();
        const old = vscode.Uri.file(path.join(root, 'review.txt'));
        const chosen = vscode.Uri.file(target);
        fs.writeFileSync(old.fsPath, 'old file\n');
        fs.writeFileSync(path.join(target, 'review.txt'), 'new file\n');
        await vscode.commands.executeCommand('better-git-vscode.open-worktree-in-source-control', chosen);
        await vscode.commands.executeCommand('better-git-vscode.open-worktree-in-source-control', vscode.Uri.file(root));
        await vscode.commands.executeCommand('git.openChange', old);
        const prototype = Object.getPrototypeOf(git.getRepository(chosen));
        const status = prototype.status;
        let entered!: () => void;
        let release!: () => void;
        const started = new Promise<void>(resolve => { entered = resolve; });
        const gate = new Promise<void>(resolve => { release = resolve; });
        prototype.status = async function (...args: unknown[]) {
            if (this.rootUri.fsPath === target) { entered(); await gate; }
            return status.apply(this, args);
        };
        const opening = vscode.commands.executeCommand('better-git-vscode.open-worktree-in-source-control', chosen);
        try {
            await Promise.race([started, new Promise((_, reject) => setTimeout(() => reject(new Error('Link never requested status')), 5000))]);
            const hold = { source: 'razer', direction: 'next' };
            await vscode.commands.executeCommand('better-git-vscode.begin-mouse-navigation-hold', hold);
            await vscode.commands.executeCommand('better-git-vscode.stage-hold-ready', 'razer');
            await vscode.commands.executeCommand('better-git-vscode.finish-mouse-navigation-hold', hold);
        } finally {
            release();
            prototype.status = status;
            await opening;
            fs.writeFileSync(old.fsPath, 'base\n');
        }
        assert.strictEqual(activePath(), path.join(target, 'review.txt'));
        assert.strictEqual(runGit(root, 'diff', '--cached', '--name-only'), '');
        assert.strictEqual(runGit(target, 'diff', '--cached', '--name-only'), '');
    });
    for (const source of ['corsair', 'razer']) {
        for (const direction of ['next', 'previous']) {
            for (const loadingPhase of ['path', 'status']) {
                for (const mode of ['changes', 'files']) {
                    test(`${source} ${direction} held during worktree loading arms only the newly opened review (${loadingPhase}, ${mode})`, async () => {
                        await resetTarget();
                        const old = vscode.Uri.file(path.join(root, 'review.txt'));
                        const chosen = vscode.Uri.file(target);
                        const nextFile = vscode.Uri.file(path.join(target, 'review.txt'));
                        fs.writeFileSync(old.fsPath, 'old file\n');
                        fs.writeFileSync(nextFile.fsPath, 'new file\n');
                        await vscode.commands.executeCommand('better-git-vscode.open-worktree-in-source-control', chosen);
                        await vscode.commands.executeCommand('better-git-vscode.open-worktree-in-source-control', vscode.Uri.file(root));
                        await vscode.commands.executeCommand('git.openChange', old);
                        const prototype = Object.getPrototypeOf(git.getRepository(chosen));
                        const status = prototype.status;
                        const promisesFs: any = fs.promises;
                        const realpath = promisesFs.realpath;
                        let entered!: () => void;
                        let release!: () => void;
                        const started = new Promise<void>(resolve => { entered = resolve; });
                        const gate = new Promise<void>(resolve => { release = resolve; });
                        prototype.status = async function (...args: unknown[]) {
                            if (loadingPhase === 'status' && this.rootUri.fsPath === target) { entered(); await gate; }
                            return status.apply(this, args);
                        };
                        if (loadingPhase === 'path') {
                            promisesFs.realpath = async function (file: unknown, ...args: unknown[]) {
                                if (String(file) === target) { entered(); await gate; }
                                return realpath.call(this, file, ...args);
                            };
                        }
                        const opening = vscode.commands.executeCommand('better-git-vscode.open-worktree-in-source-control', chosen);
                        const hold = { source, direction, initialMode: 'changes' };
                        const hasWheelProbe = loadingPhase === 'status' && mode === 'changes';
                        const logging = vscode.workspace.getConfiguration('better-git-vscode');
                        const oldLogging = logging.inspect<boolean>('debugLogging')?.workspaceValue;
                        const scmConfig = vscode.workspace.getConfiguration('scm');
                        const oldAutoReveal = scmConfig.inspect<boolean>('autoReveal')?.workspaceValue;
                        let lastIgnoredWheelAt = 0;
                        let begun: Thenable<unknown> = Promise.resolve();
                        let ready: Thenable<unknown> = Promise.resolve();
                        try {
                            await Promise.race([started, new Promise((_, reject) => setTimeout(() => reject(new Error('Link never requested status')), 5000))]);
                            if (hasWheelProbe) {
                                await logging.update('debugLogging', true, vscode.ConfigurationTarget.Workspace);
                                // Auto Reveal off is a supported view. It isolates hold intake from the
                                // native tree's settling gaps, so real detents remain fresh for Play.
                                await scmConfig.update('autoReveal', false, vscode.ConfigurationTarget.Workspace);
                            }
                            // The same real hold stays down through loading. Readiness is an input signal,
                            // not permission to capture the old visible worktree or stage an unseen file.
                            begun = vscode.commands.executeCommand('better-git-vscode.begin-mouse-navigation-hold', hold);
                            ready = vscode.commands.executeCommand('better-git-vscode.stage-hold-ready', source);
                            if (hasWheelProbe) {
                                await Promise.all([begun, ready]);
                                for (let i = 0; i < 2; i++) {
                                    await new Promise(resolve => setTimeout(resolve, 5));
                                    lastIgnoredWheelAt = Date.now();
                                    await api.sampleReviewUri(vscode.Uri.parse(`vscode://ethansk.better-git-vscode/mouse-stage-preview/${direction}?source=${source}&wheelAtMs=${lastIgnoredWheelAt}`));
                                }
                                assert.strictEqual(activePath(), old.fsPath, 'loading detents never move the old review');
                            }
                            if (mode === 'files') {
                                await begun;
                                await vscode.commands.executeCommand('better-git-vscode.set-mouse-stage-preview-mode', source, false);
                            }
                            release();
                            await opening;
                            await begun;
                            await ready;
                            await api.whenReviewNavigationSettled();
                            assert.strictEqual(activePath(), nextFile.fsPath);
                            assert.strictEqual(api.getReviewDecorationBadge(nextFile), mode === 'changes' ? '👀' : '💥💥',
                                'a still-held input should arm the exact ready destination without another press');
                            assert.strictEqual(runGit(root, 'diff', '--cached', '--name-only'), '');
                            assert.strictEqual(runGit(target, 'diff', '--cached', '--name-only'), '');
                            if (hasWheelProbe) {
                                // Play pace has no pause window any more (2026-12-11), so elapsed time cannot
                                // explain a default pace here; only the cleared loading ledger can. — Claude Opus 5.5
                                api.clearMouseDebugTrace();
                                const id = randomUUID();
                                const wall = Date.now();
                                await api.sampleReviewUri(vscode.Uri.parse(`vscode://ethansk.better-git-vscode/mouse-stage-preview-play/${direction}?source=${source}&id=${id}&atMs=${wall}`));
                                assert.ok(api.getMouseDebugTrace().some((line: string) => line.startsWith('Eyes play pace: default,')),
                                    'ignored loading detents must not set the new view’s Play pace: ' + api.getMouseDebugTrace().join(' | '));
                                await api.sampleReviewUri(vscode.Uri.parse(`vscode://ethansk.better-git-vscode/mouse-stage-preview-play/stop?source=${source}&id=${id}&atMs=${wall}`));
                                await vscode.commands.executeCommand('better-git-vscode.undo-last-stage-and-advance', source); // ready hold cancels only
                            }
                            await vscode.commands.executeCommand('better-git-vscode.finish-mouse-navigation-hold', hold);
                            if (mode === 'files') {
                                assert.strictEqual(runGit(target, 'diff', '--cached', '--name-only').trim(), 'review.txt', 'only the now-visible destination stages on its real release');
                                await vscode.commands.executeCommand('better-git-vscode.undo-last-stage-and-advance');
                                assert.strictEqual(fs.readFileSync(nextFile.fsPath, 'utf8'), 'new file\n');
                            }
                        } finally {
                            release();
                            prototype.status = status;
                            promisesFs.realpath = realpath;
                            await opening;
                            await begun;
                            await ready;
                            await vscode.commands.executeCommand('better-git-vscode.cancel-mouse-navigation-hold', source);
                            await vscode.commands.executeCommand('better-git-vscode.stage-hold-clear', { source, terminal: true });
                            fs.writeFileSync(old.fsPath, 'base\n');
                            if (hasWheelProbe) {
                                await logging.update('debugLogging', oldLogging, vscode.ConfigurationTarget.Workspace);
                                await scmConfig.update('autoReveal', oldAutoReveal, vscode.ConfigurationTarget.Workspace);
                            }
                        }
                        assert.strictEqual(runGit(root, 'diff', '--cached', '--name-only'), '');
                        assert.strictEqual(runGit(target, 'diff', '--cached', '--name-only'), '');
                    });
                }
            }
            for (const releaseKind of ['short', 'long', 'release-click']) {
                test(`${source} ${direction} released ${releaseKind} before worktree loading finishes never arms or stages later`, async () => {
                    await resetTarget();
                    const old = vscode.Uri.file(path.join(root, 'review.txt'));
                    const chosen = vscode.Uri.file(target);
                    const nextFile = vscode.Uri.file(path.join(target, 'review.txt'));
                    fs.writeFileSync(old.fsPath, 'old file\n');
                    fs.writeFileSync(nextFile.fsPath, 'new file\n');
                    await vscode.commands.executeCommand('better-git-vscode.open-worktree-in-source-control', chosen);
                    await vscode.commands.executeCommand('better-git-vscode.open-worktree-in-source-control', vscode.Uri.file(root));
                    await vscode.commands.executeCommand('git.openChange', old);
                    const prototype = Object.getPrototypeOf(git.getRepository(chosen));
                    const status = prototype.status;
                    let entered!: () => void;
                    let release!: () => void;
                    const started = new Promise<void>(resolve => { entered = resolve; });
                    const gate = new Promise<void>(resolve => { release = resolve; });
                    prototype.status = async function (...args: unknown[]) {
                        if (this.rootUri.fsPath === target) { entered(); await gate; }
                        return status.apply(this, args);
                    };
                    const opening = vscode.commands.executeCommand('better-git-vscode.open-worktree-in-source-control', chosen);
                    // File mode makes any accidental release fallback observable in the index.
                    const hold = { source, direction, initialMode: 'files' };
                    try {
                        await Promise.race([started, new Promise((_, reject) => setTimeout(() => reject(new Error('Link never requested status')), 5000))]);
                        await vscode.commands.executeCommand('better-git-vscode.begin-mouse-navigation-hold', hold);
                        if (releaseKind === 'long') { await vscode.commands.executeCommand('better-git-vscode.stage-hold-ready', source); }
                        if (releaseKind === 'long') {
                            await vscode.commands.executeCommand('better-git-vscode.finish-mouse-navigation-hold', hold);
                        } else if (releaseKind === 'release-click') {
                            await vscode.commands.executeCommand('better-git-vscode.release-mouse-navigation-click', source);
                        } else {
                            await vscode.commands.executeCommand('better-git-vscode.cancel-mouse-navigation-hold', source);
                            await vscode.commands.executeCommand('better-git-vscode.stage-hold-clear', { source, terminal: true });
                        }
                        release();
                        await opening;
                        await api.whenReviewNavigationSettled();
                        assert.strictEqual(activePath(), nextFile.fsPath);
                        assert.strictEqual(api.getReviewDecorationBadge(nextFile), '🔥🔥', 'an ended hold must not appear on the newly ready file');
                        assert.strictEqual(runGit(root, 'diff', '--cached', '--name-only'), '');
                        assert.strictEqual(runGit(target, 'diff', '--cached', '--name-only'), '');
                        // A duplicate release cannot acquire the newly visible file.
                        await vscode.commands.executeCommand('better-git-vscode.finish-mouse-navigation-hold', hold);
                        assert.strictEqual(runGit(target, 'diff', '--cached', '--name-only'), '');
                        assert.strictEqual(api.getReviewDecorationBadge(nextFile), '🔥🔥');
                    } finally {
                        release();
                        prototype.status = status;
                        await opening;
                        await api.whenReviewNavigationSettled();
                        fs.writeFileSync(old.fsPath, 'base\n');
                    }
                });
            }
        }
    }
    for (const source of ['corsair', 'razer']) {
        for (const direction of ['next', 'previous']) {
            for (const ending of ['long', 'short', 'cancel', 'ready-during-binding', 'release-click']) {
                test(`${source} ${direction} ${ending} while the ready worktree is waiting for hold capture`, async () => {
                    await resetTarget();
                    const old = vscode.Uri.file(path.join(root, 'review.txt'));
                    const chosen = vscode.Uri.file(target);
                    const nextFile = vscode.Uri.file(path.join(target, 'review.txt'));
                    fs.writeFileSync(old.fsPath, 'old file\n');
                    fs.writeFileSync(nextFile.fsPath, 'new file\n');
                    await vscode.commands.executeCommand('better-git-vscode.open-worktree-in-source-control', chosen);
                    await vscode.commands.executeCommand('better-git-vscode.open-worktree-in-source-control', vscode.Uri.file(root));
                    await vscode.commands.executeCommand('git.openChange', old);
                    const config = vscode.workspace.getConfiguration('better-git-vscode');
                    const oldLogging = config.inspect<boolean>('debugLogging')?.workspaceValue;
                    await config.update('debugLogging', true, vscode.ConfigurationTarget.Workspace);
                    api.clearMouseDebugTrace();
                    const command = vscode.commands.executeCommand;
                    const prototype = Object.getPrototypeOf(git.getRepository(chosen));
                    const status = prototype.status;
                    let enterNavigation!: () => void, releaseNavigation!: () => void;
                    let enterStatus!: () => void, releaseStatus!: () => void;
                    const navigationEntered = new Promise<void>(resolve => { enterNavigation = resolve; });
                    const navigationGate = new Promise<void>(resolve => { releaseNavigation = resolve; });
                    const statusEntered = new Promise<void>(resolve => { enterStatus = resolve; });
                    const statusGate = new Promise<void>(resolve => { releaseStatus = resolve; });
                    let heldNativeCommand = false;
                    vscode.commands.executeCommand = async function <T>(id: string, ...args: unknown[]): Promise<T> {
                        if (!heldNativeCommand && id === 'workbench.action.compareEditor.nextChange') {
                            heldNativeCommand = true;
                            enterNavigation();
                            await navigationGate;
                            return undefined as T; // The now-superseded old step never moves another view.
                        }
                        return command<T>(id, ...args);
                    };
                    prototype.status = async function (...args: unknown[]) {
                        if (this.rootUri.fsPath === target) { enterStatus(); await statusGate; }
                        return status.apply(this, args);
                    };
                    const hold = { source, direction, initialMode: 'changes' };
                    let opening: Thenable<unknown> = Promise.resolve();
                    let action: Thenable<unknown> = Promise.resolve();
                    const oldNavigation = command('better-git-vscode.next-scm-change');
                    const reached = async (promise: Promise<void>, phase: string) => {
                        await Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error('Never reached ' + phase)), 5000))]);
                    };
                    const traceReached = async (text: string) => {
                        const end = Date.now() + 5000;
                        while (!api.getMouseDebugTrace().some((line: string) => line.includes(text))) {
                            assert.ok(Date.now() < end, 'Never observed ' + text);
                            await new Promise(resolve => setTimeout(resolve, 10));
                        }
                    };
                    try {
                        await reached(navigationEntered, 'old navigation queue gate');
                        opening = command('better-git-vscode.open-worktree-in-source-control', chosen);
                        await reached(statusEntered, 'target status gate');
                        await command('better-git-vscode.begin-mouse-navigation-hold', hold);
                        if (ending !== 'ready-during-binding') { await command('better-git-vscode.stage-hold-ready', source); }
                        releaseStatus();
                        await traceReached('worktree view ready; held capture queued.');
                        assert.strictEqual(activePath(), nextFile.fsPath, 'view is ready before queued capture');
                        if (ending === 'long') { await command('better-git-vscode.finish-mouse-navigation-hold', hold); }
                        if (ending === 'short') {
                            await command('better-git-vscode.cancel-mouse-navigation-hold', source);
                            await command('better-git-vscode.stage-hold-clear', { source, terminal: true });
                        }
                        if (ending === 'cancel') {
                            action = command('better-git-vscode.undo-last-stage-and-advance', source);
                            await traceReached('cancel input received.'); // F20 already arrived: cancel only.
                        }
                        if (ending === 'release-click') {
                            action = command('better-git-vscode.release-mouse-navigation-click', source);
                            await traceReached('cancel input received.');
                        }
                        if (ending === 'ready-during-binding') { await command('better-git-vscode.stage-hold-ready', source); }
                        releaseNavigation();
                        await Promise.all([opening, oldNavigation, action]);
                        await api.whenReviewNavigationSettled();
                        assert.strictEqual(api.getReviewDecorationBadge(nextFile), ending === 'ready-during-binding' ? '👀' : '🔥🔥');
                        assert.strictEqual(runGit(root, 'diff', '--cached', '--name-only'), '');
                        assert.strictEqual(runGit(target, 'diff', '--cached', '--name-only'), '');
                    } finally {
                        releaseStatus(); releaseNavigation();
                        prototype.status = status;
                        vscode.commands.executeCommand = command;
                        await Promise.all([opening, oldNavigation, action]);
                        await command('better-git-vscode.cancel-mouse-navigation-hold', source);
                        await command('better-git-vscode.stage-hold-clear', { source, terminal: true });
                        fs.writeFileSync(old.fsPath, 'base\n');
                        await config.update('debugLogging', oldLogging, vscode.ConfigurationTarget.Workspace);
                    }
                });
            }
        }
    }
    test('a clean linked worktree owns Next and Stage even with the previous dirty editor visible', async () => {
        await resetTarget();
        runGit(target, 'clean', '-fd');
        const old = vscode.Uri.file(path.join(root, 'review.txt'));
        fs.writeFileSync(old.fsPath, 'old change\n');
        try {
            await vscode.commands.executeCommand('better-git-vscode.open-worktree-in-source-control', vscode.Uri.file(root));
            await vscode.commands.executeCommand('git.openChange', old);
            await vscode.commands.executeCommand('better-git-vscode.open-worktree-in-source-control', vscode.Uri.file(target));
            const retained = vscode.window.tabGroups.activeTabGroup.activeTab;
            assert.strictEqual(activePath(), old.fsPath);
            const hold = { source: 'razer', direction: 'next' };
            await vscode.commands.executeCommand('better-git-vscode.begin-mouse-navigation-hold', hold);
            await vscode.commands.executeCommand('better-git-vscode.stage-hold-ready', 'razer');
            await vscode.commands.executeCommand('better-git-vscode.finish-mouse-navigation-hold', hold);
            await vscode.commands.executeCommand('better-git-vscode.stage-and-next-changed-file');
            await vscode.commands.executeCommand('better-git-vscode.next-scm-change');
            assert.strictEqual(runGit(root, 'diff', '--cached', '--name-only'), '');
            assert.strictEqual(runGit(target, 'diff', '--cached', '--name-only'), '');
            assert.strictEqual(vscode.window.tabGroups.activeTabGroup.activeTab, retained);
            fs.writeFileSync(path.join(target, 'review.txt'), 'new change after the link\n');
            await git.getRepository(vscode.Uri.file(target)).status();
            await vscode.commands.executeCommand('better-git-vscode.next-scm-change');
            assert.strictEqual(activePath(), path.join(target, 'review.txt'));

            // Intentionally selecting the old diff again makes its worktree current.
            await vscode.commands.executeCommand('git.openChange', old);
            await vscode.commands.executeCommand('better-git-vscode.stage-and-next-changed-file');
            assert.strictEqual(runGit(root, 'diff', '--cached', '--name-only').trim(), 'review.txt');
            assert.strictEqual(runGit(target, 'diff', '--cached', '--name-only'), '');
        } finally {
            runGit(root, 'restore', '--staged', '--worktree', 'review.txt');
        }
    });
    test('a staged-only link ignores hold-to-stage and preserves its index', async () => {
        await resetTarget();
        runGit(target, 'clean', '-fd');
        fs.writeFileSync(path.join(target, 'review.txt'), 'staged only\n');
        runGit(target, 'add', 'review.txt');
        const traceStart = api.getScmTreeCommandTrace().length;
        await vscode.commands.executeCommand('better-git-vscode.open-worktree-in-source-control', vscode.Uri.file(target));
        const trace = api.getScmTreeCommandTrace().slice(traceStart);
        if (vscode.window.state.focused) {
            assert.ok(trace.includes('list.collapseAllToFocus'), 'Collapse staged groups without opening a file');
        } else {
            assert.ok(!trace.includes('workbench.scm.action.focusNextInput'), 'Background links defer native input focus without blocking repository loading');
        }
        const before = runGit(target, 'diff', '--cached', '--binary');
        const tab = vscode.window.tabGroups.activeTabGroup.activeTab;
        await vscode.commands.executeCommand('better-git-vscode.stage-and-next-changed-file');
        assert.strictEqual(vscode.window.tabGroups.activeTabGroup.activeTab, tab);
        assert.strictEqual(runGit(target, 'diff', '--cached', '--binary'), before);
    });
    // Ethan's own typing is review input that stops a Worktree link. Git refreshing the open diff, or another
    // tool rewriting the open file, is not (1.2.180). Until then every content change of the visible document
    // ended the link, which made the tests on either side of these two fail intermittently on every version.
    // — Claude Fable 5.2
    test('typing in the open file stops a link that is still opening', async () => {
        await resetTarget();
        runGit(target, 'clean', '-fd');
        fs.writeFileSync(path.join(target, 'review.txt'), 'review change\n');
        fs.writeFileSync(path.join(target, '00-first.txt'), 'the link would open this\n');
        const review = vscode.Uri.file(path.join(target, 'review.txt'));
        const editor = await vscode.window.showTextDocument(review, { preview: false });
        const before = runGit(target, 'status', '--porcelain=v1');
        try {
            // Not awaited: the edit has to arrive while the link is still opening.
            const opening = vscode.commands.executeCommand('better-git-vscode.open-worktree-in-source-control', vscode.Uri.file(target));
            assert.ok(await editor.edit(edit => edit.insert(new vscode.Position(0, 0), 'typed ')), 'the edit was applied');
            assert.ok(editor.document.isDirty, 'typing leaves the document dirty');
            await opening;
            assert.strictEqual(activePath(), review.fsPath, 'his edit wins: the link must not replace the file he is typing in');
            assert.strictEqual(runGit(target, 'status', '--porcelain=v1'), before);
        } finally {
            // Discard the test's typing so no later test sees a dirty document.
            await vscode.window.showTextDocument(review, { preview: false });
            await vscode.commands.executeCommand('workbench.action.files.revert');
        }
    });
    test('another tool rewriting the open file does not stop a link', async () => {
        await resetTarget();
        runGit(target, 'clean', '-fd');
        fs.writeFileSync(path.join(target, 'review.txt'), 'review change\n');
        fs.writeFileSync(path.join(target, '00-first.txt'), 'the link opens this\n');
        const review = vscode.Uri.file(path.join(target, 'review.txt'));
        const editor = await vscode.window.showTextDocument(review, { preview: false });
        const reloads: boolean[] = [];
        const listener = vscode.workspace.onDidChangeTextDocument(event => {
            if (event.contentChanges.length && event.document === editor.document) { reloads.push(event.document.isDirty); }
        });
        try {
            fs.writeFileSync(review.fsPath, 'rewritten on disk by another tool\n');
            // Not awaited: the reload has to arrive while the link is still opening. The file watcher's own
            // timing is unpredictable, so ask VS Code to reload the clean document from disk right now. That
            // is the same event a watcher reload sends: one content change, and the document stays clean.
            const opening = vscode.commands.executeCommand('better-git-vscode.open-worktree-in-source-control', vscode.Uri.file(target));
            await vscode.commands.executeCommand('workbench.action.files.revert');
            assert.strictEqual(editor.document.getText(), 'rewritten on disk by another tool\n', 'the open document was reloaded from disk');
            assert.ok(reloads.length > 0 && reloads.every(dirty => !dirty), 'the reload reached the extension as a clean content change');
            await opening;
            await api.whenReviewDecorationSettled();
            assert.strictEqual(api.getCurrentReviewUri(), vscode.Uri.file(path.join(target, '00-first.txt')).toString(),
                'a disk reload is not his edit: the link still opens its first file');
        } finally { listener.dispose(); }
    });
    for (const treeView of [false, true]) {
        for (const kind of ['modified', 'untracked', 'deleted']) {
            test(`the link opens the top unstaged ${kind} in ${treeView ? 'tree' : 'list'} review order and staging advances`, async () => {
                await resetTarget();
                runGit(target, 'clean', '-fd');
                const base = runGit(target, 'rev-parse', 'HEAD').trim();
                const config = vscode.workspace.getConfiguration('better-git-vscode');
                const previous = config.inspect<boolean>('treeView')?.workspaceValue;
                const files = ['.notes/findings.md', 'item-2.txt', 'item-10.txt'];
                try {
                    for (const file of files) {
                        fs.mkdirSync(path.dirname(path.join(target, file)), { recursive: true });
                        fs.writeFileSync(path.join(target, file), 'base\n');
                    }
                    runGit(target, 'add', '.');
                    runGit(target, 'commit', '-m', 'ordering fixture');
                    for (const file of files) { fs.writeFileSync(path.join(target, file), 'changed\n'); }
                    const first = treeView ? files[0] : files[1];
                    if (kind === 'untracked') { runGit(target, 'rm', '--cached', first); }
                    if (kind === 'deleted') { fs.unlinkSync(path.join(target, first)); }
                    await config.update('treeView', treeView, vscode.ConfigurationTarget.Workspace);
                    const before = runGit(target, 'status', '--porcelain=v1');
                    await vscode.commands.executeCommand('better-git-vscode.open-worktree-in-source-control', vscode.Uri.file(target));
                    await api.whenReviewDecorationSettled();
                    assert.strictEqual(api.getCurrentReviewUri(), vscode.Uri.file(path.join(target, first)).toString());
                    assert.strictEqual(runGit(target, 'status', '--porcelain=v1'), before, 'opening the link must not mutate Git');
                    await vscode.commands.executeCommand('better-git-vscode.stage-and-next-changed-file');
                    assert.strictEqual(activePath(), path.join(target, treeView ? files[1] : files[2]));
                    assert.strictEqual(runGit(target, 'diff', '--name-only').split('\n').includes(first), false);
                } finally {
                    await config.update('treeView', previous, vscode.ConfigurationTarget.Workspace);
                    await runWithTransientGitIndexRetry(async () => runGit(target, 'reset', '--hard', base));
                    runGit(target, 'clean', '-fd');
                }
            });
        }
    }
    for (const stagedBase of [false, true]) {
        test(`repeated ${stagedBase ? 'modified' : 'new'} image links change editor inputs for native reveal`, async () => {
            await resetTarget();
            runGit(target, 'clean', '-fd');
            const image = vscode.Uri.file(path.join(target, '00-repeat.png'));
            fs.writeFileSync(image.fsPath, Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9WlqB9sAAAAASUVORK5CYII=', 'base64'));
            if (stagedBase) {
                runGit(target, 'add', '00-repeat.png');
                fs.writeFileSync(image.fsPath, Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAAAAAA6fptVAAAACklEQVR4nGNgAAAAAgABSK+kcQAAAABJRU5ErkJggg==', 'base64'));
            }
            await vscode.commands.executeCommand('better-git-vscode.open-worktree-in-source-control', vscode.Uri.file(target));
            const before = runGit(target, 'status', '--porcelain=v1');
            let changes = 0;
            const listener = vscode.window.tabGroups.onDidChangeTabs(() => { changes++; });
            try {
                await vscode.commands.executeCommand('better-git-vscode.open-worktree-in-source-control', vscode.Uri.file(target));
                await api.whenReviewDecorationSettled();
                assert.ok(changes > 0, 'Repeat must change the custom/image editor input');
                assert.strictEqual(api.getCurrentReviewUri(), image.toString());
                assert.strictEqual(runGit(target, 'status', '--porcelain=v1'), before);
            } finally {
                listener.dispose();
                // The next fixture resets/removes this image. Dispose its
                // test-owned preview first: a late native media-editor close
                // during the next link correctly invalidates tab ownership.
                const imageTabs = vscode.window.tabGroups.all.flatMap(group => group.tabs)
                    .filter(tab => tab.label.includes('00-repeat.png'));
                if (imageTabs.length > 0) { await vscode.window.tabGroups.close(imageTabs, true); }
            }
        });
    }
    test('the link prefers an unstaged deletion over an already-staged file', async () => {
        await resetTarget();
        runGit(target, 'clean', '-fd');
        fs.writeFileSync(path.join(target, '00-staged.txt'), 'already staged\n');
        runGit(target, 'add', '00-staged.txt');
        fs.unlinkSync(path.join(target, 'review.txt'));
        const traceStart = api.getScmTreeCommandTrace().length;
        await vscode.commands.executeCommand('better-git-vscode.open-worktree-in-source-control', vscode.Uri.file(target));
        await api.whenReviewDecorationSettled();
        assert.strictEqual(api.getCurrentReviewUri(), vscode.Uri.file(path.join(target, 'review.txt')).toString());
        if (vscode.window.state.focused) {
            const trace = api.getScmTreeCommandTrace().slice(traceStart);
            assert.ok(trace.includes('workbench.scm.action.collapseAllRepositories')
                && trace.includes('list.collapseAllToFocus'),
                'deletions must fold peers and Staged Changes too');
            assert.ok(api.getScmTreeCommandTrace().slice(traceStart).includes('list.expand'),
                'reopen the deleted file\'s Changes group without relying on Auto Reveal');
        }
        await vscode.commands.executeCommand('better-git-vscode.stage-and-next-changed-file');
        assert.strictEqual(runGit(target, 'diff', '--name-only'), '');
        assert.strictEqual(runGit(target, 'show', ':00-staged.txt'), 'already staged\n');
    });
    test('a newly opened conflict stages and advances even when an exact Undo snapshot is unavailable', async () => {
        const conflicted = path.join(path.dirname(root), 'conflicted-worktree');
        fs.mkdirSync(conflicted);
        runGit(conflicted, 'init', '-b', 'main');
        runGit(conflicted, 'config', 'user.email', 'test@local.invalid');
        runGit(conflicted, 'config', 'user.name', 'Link test');
        runGit(conflicted, 'config', 'commit.gpgsign', 'false');
        fs.writeFileSync(path.join(conflicted, 'conflict.txt'), 'base\n');
        runGit(conflicted, 'add', '.');
        runGit(conflicted, 'commit', '-m', 'base');
        fs.writeFileSync(path.join(conflicted, '00-staged.txt'), 'already staged\n');
        runGit(conflicted, 'add', '00-staged.txt');
        const blob = (text: string) => execFileSync('git', ['-C', conflicted, 'hash-object', '-w', '--stdin'], { input: text, encoding: 'utf8' }).trim();
        const entries = ['base\n', 'ours\n', 'theirs\n'].map((text, index) => `100644 ${blob(text)} ${index + 1}\tconflict.txt\n`).join('');
        runGit(conflicted, 'update-index', '--force-remove', 'conflict.txt');
        execFileSync('git', ['-C', conflicted, 'update-index', '--index-info'], { input: entries });
        fs.writeFileSync(path.join(conflicted, 'conflict.txt'), 'resolved working text\n');
        await vscode.commands.executeCommand('better-git-vscode.open-worktree-in-source-control', vscode.Uri.file(conflicted));
        assert.strictEqual(activePath(), path.join(conflicted, 'conflict.txt'), 'Open the remaining conflict, not the staged file');
        fs.writeFileSync(path.join(conflicted, 'zz-next.txt'), 'next\n');
        await git.getRepository(vscode.Uri.file(conflicted)).status();
        await Promise.race([
            vscode.commands.executeCommand('better-git-vscode.stage-and-next-changed-file'),
            new Promise((_, reject) => setTimeout(() => reject(new Error('Stage waited for the Undo warning to be dismissed')), 3000)),
        ]);
        assert.strictEqual(activePath(), path.join(conflicted, 'zz-next.txt'));
        assert.strictEqual(runGit(conflicted, 'ls-files', '-u'), '');
        assert.strictEqual(runGit(conflicted, 'show', ':conflict.txt'), 'resolved working text\n');
    });
    test('staged-only and clean links preserve the editor with a single implicit repository', async () => {
        await resetTarget();
        runGit(target, 'clean', '-fd');
        fs.writeFileSync(path.join(target, 'review.txt'), 'single staged\n');
        runGit(target, 'add', 'review.txt');
        await git.openRepository(vscode.Uri.file(target));
        // This is the final test: closed fixture repositories remain closed
        // until the disposable host exits, rather than rediscovering mid-check.
        for (const repo of git.repositories.filter((repo: any) => repo.rootUri.fsPath !== target)) {
            await vscode.commands.executeCommand('git.close', repo.rootUri);
        }
        await git.openRepository(vscode.Uri.file(target));
        assert.strictEqual(git.repositories.length, 1);
        const config = vscode.workspace.getConfiguration('scm');
        const previous = config.inspect<boolean>('alwaysShowRepositories')?.workspaceValue;
        await config.update('alwaysShowRepositories', false, vscode.ConfigurationTarget.Workspace);
        const original = vscode.window.tabGroups.activeTabGroup.activeTab;
        const listenerEvents: string[] = [];
        const listener = vscode.window.tabGroups.onDidChangeTabs(() => listenerEvents.push(activePath() ?? 'none'));
        try {
            for (const staged of [true, false]) {
                if (!staged) { await resetTarget(); }
                const before = runGit(target, 'status', '--porcelain=v1');
                await vscode.commands.executeCommand('better-git-vscode.open-worktree-in-source-control', vscode.Uri.file(target));
                assert.strictEqual(vscode.window.tabGroups.activeTabGroup.activeTab, original);
                assert.deepStrictEqual(listenerEvents, [], 'No transient file preview');
                assert.strictEqual(runGit(target, 'status', '--porcelain=v1'), before, 'No Git action from control-row selection');
            }
        } finally {
            listener.dispose();
            await config.update('alwaysShowRepositories', previous, vscode.ConfigurationTarget.Workspace);
        }
    });
});
