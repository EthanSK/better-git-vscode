import * as assert from "assert";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { codexBaseline, discoverCommitModels, selectCodexCommitModel } from "../../commitMessageModels";

suite("Commit model selection", () => {
    const codex = (model: string, efforts = ["low"], hidden = false) => ({ model, hidden,
        supportedReasoningEfforts: efforts.map(reasoningEffort => ({ reasoningEffort })) });
    test("Codex uses the newest small generation, not a newer flagship or hidden model", () => {
        const selected = selectCodexCommitModel([codex("gpt-8-astra"), codex("gpt-6-luna"),
            codex("gpt-7-luna"), codex("gpt-9-mini", ["low"], true), codex("claude-opus-9")]);
        assert.strictEqual(selected.id, "gpt-7-luna");
        assert.strictEqual(selected.effort, "low");
    });
    test("Codex ranks version numbers numerically and picks the smallest at that version", () => {
        assert.strictEqual(selectCodexCommitModel([codex("gpt-9-luna"), codex("gpt-10-luna"),
            codex("gpt-10-mini"), codex("gpt-10-nano")]).id, "gpt-10-nano");
    });
    test("Codex uses supported none effort but never invents it", () => {
        assert.strictEqual(selectCodexCommitModel([codex("gpt-6-luna", ["none", "low"])]).effort, "none");
        assert.strictEqual(selectCodexCommitModel([codex("gpt-6-luna", ["low"])]).effort, "low");
    });
    test("old, malformed or special-purpose catalogues use Luna rather than the CLI default", () => {
        for (const list of [[], [null], [codex("gpt-5.5")], [codex("codex-auto-review")],
            [codex("gpt-6-mini-preview")], [codex("gpt-6-luna", ["ultra"])]]) {
            assert.deepStrictEqual(selectCodexCommitModel(list), codexBaseline);
        }
    });
});

suite("Commit model discovery", () => {
    let directory: string;
    setup(() => { directory = fs.mkdtempSync(path.join(os.tmpdir(), "bgv-model-protocol-")); });
    teardown(() => fs.rmSync(directory, { recursive: true, force: true }));
    const script = (body: string): string => {
        const executable = path.join(directory, "fake-cli");
        fs.writeFileSync(executable, `#!${process.execPath}\n${body}`); fs.chmodSync(executable, 0o755); return executable;
    };
    test("Codex handshakes, handles split lines and follows pagination without starting a turn", async () => {
        const executable = script(`const rl = require('readline').createInterface({input:process.stdin});
rl.on('line',line=>{const m=JSON.parse(line);let r;
if(m.method==='initialize') r={id:m.id,result:{}};
else if(m.method==='initialized') return;
else if(m.method==='model/list') r={id:m.id,result:{data:[m.params.cursor?'second':'first'],nextCursor:m.params.cursor?null:'page2'}};
else process.exit(9);
const s=JSON.stringify(r)+'\\n';process.stdout.write(s.slice(0,5));setTimeout(()=>process.stdout.write(s.slice(5)),5);});`);
        assert.deepStrictEqual(await discoverCommitModels(executable, directory, new AbortController().signal), ["first", "second"]);
    });
    test("cancellation and a hung CLI terminate discovery", async () => {
        const executable = script("setInterval(()=>{},1000)");
        const controller = new AbortController();
        const running = discoverCommitModels(executable, directory, controller.signal);
        controller.abort(); await assert.rejects(running, /cancelled/);
        await assert.rejects(discoverCommitModels(executable, directory, new AbortController().signal, 30), /timed out/);
    });
    test("exit, error response and excessive output fail instead of hanging", async () => {
        for (const body of ["process.exit(1)", "process.stdout.write('x'.repeat(1000001));setInterval(()=>{},1000)",
            "console.log(JSON.stringify({id:1,error:{message:'no'}}));setInterval(()=>{},1000)"]) {
            await assert.rejects(discoverCommitModels(script(body), directory, new AbortController().signal, 500));
        }
    });
});
