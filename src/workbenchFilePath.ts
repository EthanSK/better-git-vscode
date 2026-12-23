// Decode VS Code Copy Path's home label for resource-less media previews; extension.ts owns clipboard access.
import * as path from "path";

/** Convert Copy Path's home label back to a path, without rewriting real URI resources. */
export const resolveWorkbenchFilePath = (copiedPath: string, homeDirectory: string): string => {
    // Ethan: deleted files must receive the same fire/eyes/staging behavior as other changes. Some image
    // tabs expose no resource, so we ask VS Code's Copy Path command. Its label service abbreviates home
    // as ~/ even for Copy Path: Uri.file("~/Projects/...") becomes /~/Projects/... and silently fails the
    // exact Git-membership check. Expand only this display-label prefix, once at the clipboard boundary;
    // never require a working file to exist (a deletion has none), guess a repo, or change Git-side identity.
    if (copiedPath === "~") { return homeDirectory; }
    if (copiedPath.startsWith("~/") || (path.sep === "\\" && copiedPath.startsWith("~\\"))) {
        return path.join(homeDirectory, copiedPath.slice(2));
    }
    return copiedPath;
};

type ImageTab = { readonly label: string; readonly input?: unknown };

// VS Code sometimes omits the input of an image comparison. Keep the path with that particular tab,
// never with its title. Closed and replaced tabs cannot lend their identities to new ones.
// Adapted from Claude Opus 5.6's tab tracker by GPT-6.3 Astra.
export class OpaqueTabFiles<T extends ImageTab> {
    private readonly files = new WeakMap<T, { label: string; file: string }>();
    private opening?: { done: Promise<void>; opened?: T; uncertain: boolean };
    private copying?: Promise<void>;
    private generation = 0;
    private lastActive?: T;

    constructor(private readonly active: () => T | undefined) {}

    fileFor(tab: T): string | undefined {
        const saved = this.files.get(tab);
        if (tab.input === undefined && saved?.label === tab.label) { return saved.file; }
        this.files.delete(tab);
        return undefined;
    }

    // Remember a path only when this specific open produced one fresh, matching active tab.
    // A failed, overlapping, reused or superseded open must use the manual path lookup instead.
    async open(file: string, name: string, command: () => PromiseLike<unknown>): Promise<void> {
        const before = this.active();
        const prior = this.opening;
        if (prior) { prior.uncertain = true; }
        let finish!: () => void;
        const pending: NonNullable<typeof this.opening> = {
            done: new Promise(resolve => { finish = resolve; }), uncertain: !!prior,
        };
        this.opening = pending;
        try {
            await command();
            const tab = this.active();
            if (tab && tab !== before && tab === pending.opened && !pending.uncertain
                && tab.input === undefined && !this.files.has(tab)
                && (tab.label === name || tab.label.startsWith(name + " ") || tab.label.endsWith(" ↔ " + name))) {
                this.files.set(tab, { file, label: tab.label });
            }
        } finally {
            if (this.opening === pending) { this.opening = undefined; }
            finish();
        }
    }

    // A tab switch, even away and back, invalidates an in-flight Copy Path.
    observe(opened: readonly T[], closed: readonly T[]): void {
        const current = this.active();
        if (current !== this.lastActive || (current && closed.includes(current))) { this.generation++; }
        this.lastActive = current;
        for (const tab of closed) { this.files.delete(tab); }
        const pending = this.opening;
        if (!pending) { return; }
        for (const tab of opened) {
            if (pending.opened) { pending.uncertain = true; }
            pending.opened = tab;
        }
    }

    // A clipboard operation belongs to exactly one tab. Wait for it to finish before a different tab
    // starts its own lookup. Text, notebook and already identified tabs never join this queue.
    async resolve(tab: T, lookup: (current: () => boolean) => Promise<string | undefined>): Promise<void> {
        const label = tab.label;
        const generation = this.generation;
        const current = () => tab.input === undefined && this.active() === tab
            && label === tab.label && generation === this.generation;
        while (current() && !this.fileFor(tab)) {
            const pending = this.opening?.done ?? this.copying;
            if (pending) { await pending; continue; }
            const copy = lookup(current).then(file => {
                if (file && current()) { this.files.set(tab, { file, label }); }
            }, () => undefined);
            this.copying = copy;
            try { await copy; }
            finally { if (this.copying === copy) { this.copying = undefined; } }
            return;
        }
    }
}
