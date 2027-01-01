// Ethan's review selection must never be staged from an incomplete gesture. Open Code
// once, then keep the step and heartbeat order on one private, per-selection stream.
// This client cannot accept commands from a TCP port or choose a path from a link.
import { lstat } from "fs/promises";
import { createConnection, Socket } from "net";
import { parseWandReviewUri, WandReviewCommand, wandLeaseMs } from "./wandReviewUri";

export const WAND_STREAM_CAPABILITY = "wand-review-stream-v2";

export function wandStreamId(uri: {scheme: string; authority: string; path: string; query: string; fragment: string}): string | undefined {
    if (uri.scheme !== "vscode" || uri.authority.toLowerCase() !== "ethansk.better-git-vscode"
        || uri.path !== "/wand-review/connect" || uri.fragment || uri.query.length !== 49) { return; }
    return /^version=2&id=([0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/i.exec(uri.query)?.[1];
}

type Connection = { socket?: Socket };
export class WandReviewStreams {
    private readonly connections = new Map<string, Connection>();
    constructor(private readonly focused: () => boolean,
        private readonly admit: (packet: WandReviewCommand) => boolean,
        private readonly failed: (id: string, reason: string) => void) {}

    has(id: string): boolean { return this.connections.has(id); }
    close(id: string): void {
        const link = this.connections.get(id);
        this.connections.delete(id);
        link?.socket?.destroy();
    }
    dispose(): void { for (const id of this.connections.keys()) { this.close(id); } }

    async open(id: string): Promise<void> {
        if (!process.getuid || !this.focused() || this.has(id) || this.connections.size >= 8) { return; }
        const link: Connection = {};
        this.connections.set(id, link);
        const current = () => this.connections.get(id) === link;
        const reject = (reason: string) => {
            if (!current()) { return; }
            this.close(id);
            this.failed(id, reason);
        };
        try {
            const directory = `/tmp/wand-review-${process.getuid()}`;
            const name = `${directory}/${id}.sock`;
            const [dir, file] = await Promise.all([lstat(directory), lstat(name)]);
            if (!current()) { return; }
            if (!this.focused() || !dir.isDirectory() || dir.uid !== process.getuid() || (dir.mode & 0o077) !== 0
                || !file.isSocket() || file.uid !== dir.uid) { reject("invalid endpoint"); return; }
            const socket = link.socket = createConnection(name);
            let buffer = "", next = 1;
            socket.setEncoding("utf8");
            socket.setTimeout(wandLeaseMs, () => reject("missing heartbeat"));
            socket.on("error", () => reject("connection error"));
            socket.on("close", () => reject("disconnected"));
            socket.on("data", chunk => {
                if (!current() || !this.focused()) { reject("focus changed"); return; }
                buffer += chunk;
                let end: number;
                while ((end = buffer.indexOf("\n")) >= 0) {
                    const line = buffer.slice(0, end);
                    buffer = buffer.slice(end + 1);
                    const split = line.indexOf("?");
                    const packet = split <= 0 || end > 600 ? undefined : parseWandReviewUri({
                        scheme: "vscode", authority: "ethansk.better-git-vscode",
                        path: line.slice(0, split), query: line.slice(split + 1),
                    });
                    if (!packet || packet.id !== id || packet.seq !== next || (next === 1) !== (packet.phase === "begin")) {
                        reject(`expected message ${next}`); return;
                    }
                    const terminal = packet.phase === "finish" || packet.phase === "cancel";
                    if (terminal && buffer.length) { reject("input after release"); return; }
                    if (!this.admit(packet) || !current()) { reject("review unavailable"); return; }
                    // Receipt means accepted in order, never a claim that Git already staged anything.
                    ++next;
                    if (terminal) {
                        this.connections.delete(id);
                        socket.end("+");
                        return;
                    }
                    socket.write("+");
                }
                if (buffer.length > 600) { reject("oversize message"); }
            });
        } catch { reject("connection unavailable"); }
    }
}
