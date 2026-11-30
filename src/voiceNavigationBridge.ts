// Hello Chat's local request/reply transport for Better Git navigation. Each
// connection binds its execute message to the workbench that answered its probe. — GPT-6.2 Sol
import * as fs from "fs";
import * as net from "net";
import * as path from "path";
import { randomUUID } from "crypto";

// BEGIN HELLO CHAT facts
const actions = ["next-change", "previous-change", "next-file", "previous-file"] as const;
export type VoiceNavigationAction = typeof actions[number];
type VoiceNavigationProbeStatus = "ready" | "refused";
export type VoiceNavigationOutcome = "moved" | "no-change" | "refused" | "unknown";
const protocolVersion = 1;
const requestLifetimeMs = 3000;
const maxFrameBytes = 512;
// END HELLO CHAT facts
type Navigate = (mayStart: () => boolean) => Promise<VoiceNavigationOutcome>;
type Probe = { id: string; issuedAtMs: number; action: VoiceNavigationAction };

const finishedRequestRetentionMs = 30_000;
const maxRequestIds = 1024;
const maxClients = 32;

function readMessage(frame: Buffer): Record<string, unknown> | undefined {
    try {
        const value: unknown = JSON.parse(frame.toString("utf8"));
        if (!value || typeof value !== "object" || Array.isArray(value)) { return; }
        return value as Record<string, unknown>;
    } catch { return; }
}

function readProbe(message: Record<string, unknown>): Probe | undefined {
    const { id, issuedAtMs, action } = message;
    if (message.version !== protocolVersion || message.type !== "probe" || Object.keys(message).length !== 5
        || typeof id !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)
        || typeof issuedAtMs !== "number" || !Number.isSafeInteger(issuedAtMs) || issuedAtMs <= 0) { return; }
    const knownAction = actions.find(candidate => candidate === action);
    if (knownAction) { return { id, issuedAtMs, action: knownAction }; }
}

function isFresh(probe: Probe): boolean {
    const age = Date.now() - probe.issuedAtMs;
    return age >= 0 && age <= requestLifetimeMs;
}

export function listenForVoiceNavigation(
    directory: string, uid: number, editorPID: number,
    capture: (action: VoiceNavigationAction) => Navigate | undefined,
    log: (message: string) => void
): { dispose(): void } | undefined {
    try {
        try { fs.mkdirSync(directory, { mode: 0o700 }); }
        catch (error) {
            if ((error as NodeJS.ErrnoException).code !== "EEXIST") { throw error; }
        }
        const state = fs.lstatSync(directory);
        if (!state.isDirectory() || state.uid !== uid || (state.mode & 0o077) !== 0) {
            log("Voice navigation directory is not private.");
            return;
        }
    } catch (error) {
        log(`Could not prepare voice navigation endpoint (${(error as NodeJS.ErrnoException).code ?? "error"}).`);
        return;
    }

    // BEGIN HELLO CHAT socket
    const destination = path.join(directory, `vscode-${editorPID}-${process.pid}-${randomUUID()}.sock`);
    // END HELLO CHAT socket
    const clients = new Set<net.Socket>();
    // Scoped to a live workbench. Mark at execute, so probing several windows does
    // not consume the request in any of them. An open operation never expires. — GPT-6.2 Sol
    const usedRequests = new Map<string, number>();
    let ready = false;
    let disposed = false;
    const server = net.createServer(socket => {
        if (!ready || disposed || clients.size >= maxClients) { socket.destroy(); return; }
        clients.add(socket);
        socket.on("close", () => clients.delete(socket));
        socket.on("error", () => socket.destroy());
        socket.setTimeout(requestLifetimeMs, () => socket.destroy());
        let input = Buffer.alloc(0);
        let request: { probe: Probe; navigate: Navigate } | undefined;
        let executing = false;

        socket.on("data", chunk => {
            if (executing) { return; }
            if (input.length + chunk.length > maxFrameBytes) { socket.destroy(); return; }
            input = Buffer.concat([input, chunk]);
            const end = input.indexOf(10);
            if (end >= 0 && end !== input.length - 1) {
                socket.destroy();
                return;
            }
            if (end < 0) { return; }
            const message = readMessage(input.subarray(0, end));
            input = Buffer.alloc(0);
            if (!message) { socket.destroy(); return; }

            if (!request) {
                const probe = readProbe(message);
                if (!probe) { socket.destroy(); return; }
                let navigate;
                try { navigate = isFresh(probe) ? capture(probe.action) : undefined; }
                catch { log("Could not capture the voice review context."); }
                const reply: { version: number; id: string; status: VoiceNavigationProbeStatus } =
                    { version: protocolVersion, id: probe.id, status: navigate ? "ready" : "refused" };
                if (!navigate) { socket.end(JSON.stringify(reply) + "\n"); return; }
                request = { probe, navigate };
                socket.write(JSON.stringify(reply) + "\n");
                return;
            }
            const { probe, navigate } = request;
            if (message.version !== protocolVersion || message.type !== "execute" || message.id !== probe.id
                || Object.keys(message).length !== 3) { socket.destroy(); return; }
            executing = true;
            const started = performance.now();
            const reply = (status: VoiceNavigationOutcome) => {
                log(`${probe.action}: ${status} (${Math.round(performance.now() - started)} ms).`);
                if (!socket.destroyed) { socket.end(JSON.stringify({ version: protocolVersion, id: probe.id, status }) + "\n"); }
            };
            const now = performance.now();
            for (const [id, expires] of usedRequests) {
                if (expires <= now) { usedRequests.delete(id); }
            }
            const id = probe.id.toLowerCase();
            if (!isFresh(probe) || usedRequests.has(id) || usedRequests.size >= maxRequestIds) {
                reply("refused");
                return;
            }
            usedRequests.set(id, Infinity);
            socket.setTimeout(0);
            void (async () => {
                try { reply(await navigate(() => !disposed && !socket.destroyed && isFresh(probe))); }
                catch { reply("unknown"); }
                finally { usedRequests.set(id, performance.now() + finishedRequestRetentionMs); }
            })();
        });
    });
    server.on("error", (error: NodeJS.ErrnoException) => {
        log(`Voice navigation endpoint unavailable (${error.code ?? "error"}).`);
    });
    server.listen(destination, () => {
        try {
            fs.chmodSync(destination, 0o600);
            ready = !disposed;
            if (ready) { log("Voice navigation endpoint ready."); }
        } catch (error) {
            log(`Could not protect voice navigation endpoint (${(error as NodeJS.ErrnoException).code ?? "error"}).`);
        }
        if (!ready) { server.close(); }
    });
    server.unref();
    return {
        dispose() {
            disposed = true;
            for (const socket of clients) { socket.destroy(); }
            server.close();
        }
    };
}
