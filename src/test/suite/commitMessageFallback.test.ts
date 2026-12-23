import * as assert from "assert";
import * as vscode from "vscode";
import { CommitMessageGenerator } from "../../codexCommitMessage";

suite("Commit message isolation", () => {
    const create = () => {
        const generator = Object.create(CommitMessageGenerator.prototype) as any;
        generator.globalState = { get: () => undefined };
        generator.output = { appendLine: () => undefined };
        generator.disposed = false;
        return generator;
    };

    test("missing Codex ends discovery without looking up another executable", async () => {
        const generator = create();
        let attempts = 0;
        generator.findExecutable = async () => { attempts++; return undefined; };
        await assert.rejects(generator.resolveProviderExecution(), /Codex CLI was not found/);
        assert.strictEqual(attempts, 1);
    });

    test("only Codex receives the captured diff, even when generation fails", async () => {
        const generator = create();
        const context = { scope: "staged", content: "EXACT_STAGED_CONTEXT", truncated: false };
        const calls: string[] = [];
        generator.findExecutable = async () => "/test/codex";
        generator.selectModel = async () => ({ id: "mock" });
        generator.generateWithCodex = async (execution: any, supplied: unknown) => {
            assert.strictEqual(supplied, context);
            calls.push(execution.executable);
            throw new Error("unsupported model");
        };
        const tokens = new vscode.CancellationTokenSource();
        try {
            const execution = await generator.resolveProviderExecution();
            await assert.rejects(generator.generate(execution, context, tokens.token), /unsupported model/);
            assert.deepStrictEqual(calls, ["/test/codex"]);
        } finally { tokens.dispose(); }
    });

    test("cancellation prevents generation even before model selection", async () => {
        const generator = create();
        const tokens = new vscode.CancellationTokenSource();
        tokens.cancel();
        try {
            await assert.rejects(generator.generate({ executable: "/unused" }, {}, tokens.token), vscode.CancellationError);
        } finally { tokens.dispose(); }
    });
});
