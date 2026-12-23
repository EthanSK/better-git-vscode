import { lstat } from "fs/promises";
import { dirname } from "path";

export interface MarkedFileChangesHost {
    readonly state: (file: string) => Promise<string>;
    // Reports any create, change or delete directly inside this folder.
    readonly watch: (directory: string, touched: (file: string) => void) => { dispose(): unknown };
    readonly changed: (file: string) => void;
}

interface Mark {
    file: string;
    seen?: string; // the file's state when it was marked
    changed: boolean;
    checking: boolean;
    checkAgain: boolean;
}

// Ethan: "maybe have a new emoji for this if there've been changes while it's being held for staging."
// Remembers which marked files changed on disk after he marked them, so their 💥💥 becomes ⚠️.
//
// - Keep Ethan's warning for as long as the file stays marked. Passing through it during Play does
//   not mean he saw the edit. Unmarking and marking it again starts afresh. — GPT-6.3 Astra
// - It exists only while files are marked. Release, cancel or an empty set drops every folder watcher.
// - Nothing here reads file contents, runs Git, polls, or changes what release stages. Release still stages
//   the latest version. — Claude Opus 5.6
export class MarkedFileChanges {
    private readonly marks = new Map<string, Mark>();
    private readonly watchers = new Map<string, { dispose(): unknown }>();

    constructor(private readonly host: MarkedFileChangesHost) { }

    // Safe to call on every repaint: an unchanged set starts no work.
    update(current: readonly string[]): void {
        if (!this.marks.size && !current.length) { return; }
        const wanted = new Map(current.map(file => [keyOf(file), file]));
        for (const key of [...this.marks.keys()]) {
            if (!wanted.has(key)) { this.marks.delete(key); }
        }
        for (const [key, file] of wanted) {
            if (this.marks.has(key)) { continue; }
            const mark: Mark = { file, changed: false, checking: false, checkAgain: false };
            this.marks.set(key, mark);
            this.watchFolder(file);
            void this.check(mark);
        }
        if (!this.marks.size) {
            for (const watcher of this.watchers.values()) { watcher.dispose(); }
            this.watchers.clear();
        }
    }

    has(file: string): boolean {
        return this.marks.get(keyOf(file))?.changed === true;
    }

    // Git refreshed this repository. Catches what a folder watcher cannot, such as the folder itself going away.
    recheck(root: string): void {
        const prefix = keyOf(root).replace(/[\\/]$/, "");
        for (const [key, mark] of this.marks) {
            if (key.startsWith(prefix) && /^[\\/]/.test(key.slice(prefix.length))) { void this.check(mark); }
        }
    }

    dispose(): void {
        this.update([]);
    }

    // Reuse one watcher per folder for the duration of the hold. Repaints start no new work.
    private watchFolder(file: string): void {
        const directory = dirname(file);
        if (this.watchers.has(directory)) { return; }
        this.watchers.set(directory, this.host.watch(directory, touched => {
            const mark = this.marks.get(keyOf(touched));
            if (mark) { void this.check(mark); }
        }));
    }

    // The first read is the state he marked; later reads compare with it. One read runs per file at a time,
    // and an event during a read causes one more, so a burst of saves cannot build up a queue.
    private async check(mark: Mark): Promise<void> {
        if (mark.changed) { return; }
        if (mark.checking) { mark.checkAgain = true; return; }
        mark.checking = true;
        do {
            mark.checkAgain = false;
            const now = await this.host.state(mark.file);
            if (this.marks.get(keyOf(mark.file)) !== mark) { return; } // unmarked or marked again meanwhile
            if (mark.seen === undefined) { mark.seen = now; }
            else if (mark.seen !== now) {
                mark.changed = true;
                this.host.changed(mark.file);
            }
        } while (mark.checkAgain && !mark.changed);
        mark.checking = false;
    }
}

// Same case-insensitive path match as the other Source Control badges.
const keyOf = (file: string): string => file.toLowerCase();

// Changes with any save, replacement, deletion or permission change, without reading the file. A missing file
// has its own state, so deleting, renaming or restoring a marked file counts too.
export const fileStateOnDisk = async (file: string): Promise<string> => {
    try {
        const { mtimeNs, size, ino, mode } = await lstat(file, { bigint: true });
        return [mtimeNs, size, ino, mode].join(":");
    } catch (error) {
        return String((error as NodeJS.ErrnoException).code);
    }
};
