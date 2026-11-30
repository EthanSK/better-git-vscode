// Exercises Hello Chat's wire contract against a real local Unix socket. — GPT-6.2 Sol
import * as assert from "assert";
import * as fs from "fs/promises";
import * as net from "net";
import * as path from "path";
import * as readline from "readline";
import { randomUUID } from "crypto";
import { listenForVoiceNavigation, VoiceNavigationAction, VoiceNavigationOutcome } from "../../voiceNavigationBridge";

suite("Hello Chat navigation transport", () => {
    let directory: string;
    let endpoint: string;
    let bridge: { dispose(): void } | undefined;
    let focused: boolean;
    let move: (mayStart: () => boolean) => Promise<VoiceNavigationOutcome>;
    let observed: VoiceNavigationAction[];
    const sockets: net.Socket[] = [];

    setup(async function () {
        if (!process.getuid) { this.skip(); return; }
        directory = await fs.mkdtemp("/tmp/bgv-voice-test-");
        focused = true;
        observed = [];
        move = async mayStart => mayStart() ? "moved" : "refused";
        await new Promise<void>(resolve => {
            bridge = listenForVoiceNavigation(directory, process.getuid!(), process.pid, action =>
                focused ? async mayStart => {
                    observed.push(action);
                    return move(mayStart);
                } : undefined, message => {
                if (message === "Voice navigation endpoint ready.") { resolve(); }
            });
            assert.ok(bridge);
        });
        const [name] = await fs.readdir(directory);
        endpoint = path.join(directory, name);
        assert.match(name, new RegExp(`^vscode-${process.pid}-${process.pid}-[0-9a-f-]+\\.sock$`));
        assert.strictEqual((await fs.lstat(endpoint)).mode & 0o777, 0o600);
    });

    teardown(async () => {
        for (const socket of sockets.splice(0)) { socket.destroy(); }
        bridge?.dispose();
        if (directory) { await fs.rm(directory, { recursive: true, force: true }); }
    });

    const probe = (action = "next-file", issuedAtMs = Date.now(), id = randomUUID()) =>
        ({ version: 1, type: "probe", id, issuedAtMs, action });
    async function connect() {
        const socket = net.createConnection(endpoint);
        sockets.push(socket);
        const reader = readline.createInterface({ input: socket });
        const input = reader[Symbol.asyncIterator]();
        return {
            close: () => {
                reader.close();
                socket.destroy();
            },
            send: async (message: unknown) => {
                socket.write(JSON.stringify(message) + "\n");
                const result = await input.next();
                return result.done ? undefined : JSON.parse(result.value);
            }
        };
    }
    const execute = (id: string) => ({ version: 1, type: "execute", id });
    const assertStatus = async (reply: Promise<unknown>, id: string, status: string) =>
        assert.deepStrictEqual(await reply, { version: 1, id, status });

    test("uses a fresh connection-bound execute and echoes observed status", async () => {
        const client = await connect();
        const request = probe("previous-change");
        await assertStatus(client.send(request), request.id, "ready");
        move = async () => "no-change";
        await assertStatus(client.send(execute(request.id)), request.id, "no-change");
        assert.deepStrictEqual(observed, ["previous-change"]);
    });

    test("refuses background, expired, and future probes without a move", async () => {
        focused = false;
        const background = probe();
        await assertStatus((await connect()).send(background), background.id, "refused");
        focused = true;
        for (const time of [Date.now() - 3_001, Date.now() + 1_000]) {
            const request = probe("next-file", time);
            await assertStatus((await connect()).send(request), request.id, "refused");
        }
        assert.deepStrictEqual(observed, []);
    });

    test("rejects an invalid action, UUID, timestamp, frame, or execute on another connection", async () => {
        const first = await connect();
        const request = probe();
        await assertStatus(first.send(request), request.id, "ready");
        for (const invalid of [probe("stage"), { ...probe(), id: "wrong" }, { ...probe(), issuedAtMs: Infinity },
            { ...probe(), extra: "a".repeat(512) }, execute(request.id)]) {
            assert.strictEqual(await (await connect()).send(invalid), undefined);
        }
        assert.strictEqual(await first.send(execute(randomUUID())), undefined);
        assert.deepStrictEqual(observed, []);
    });

    test("admits rapid distinct actions while consuming a UUID once", async () => {
        const first = probe("next-change");
        const second = probe("previous-file");
        const attempt = async (request: ReturnType<typeof probe>) => {
            const client = await connect();
            await assertStatus(client.send(request), request.id, "ready");
            return client.send(execute(request.id));
        };
        await Promise.all([assertStatus(attempt(first), first.id, "moved"), assertStatus(attempt(second), second.id, "moved")]);
        await assertStatus(attempt({ ...first, id: first.id.toUpperCase() as typeof first.id }), first.id.toUpperCase(), "refused");
        assert.deepStrictEqual([...observed].sort(), ["next-change", "previous-file"]);
    });

    test("does not admit work queued past connection loss", async () => {
        const client = await connect();
        const request = probe();
        await assertStatus(client.send(request), request.id, "ready");
        let finish!: () => void;
        let entered!: () => void;
        let completed!: () => void;
        const queued = new Promise<void>(resolve => { entered = resolve; });
        const unblock = new Promise<void>(resolve => { finish = resolve; });
        const result = new Promise<void>(resolve => { completed = resolve; });
        let admitted: boolean | undefined;
        move = async mayStart => {
            entered();
            await unblock;
            admitted = mayStart();
            completed();
            return admitted ? "moved" : "refused";
        };
        const response = client.send(execute(request.id));
        await queued;
        client.close();
        // Let the peer consume EOF before dequeuing the deliberately held request.
        await new Promise(resolve => setTimeout(resolve, 30));
        finish();
        assert.strictEqual(await response, undefined);
        await result;
        assert.strictEqual(admitted, false);
    });
});
