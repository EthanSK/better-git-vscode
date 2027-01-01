/** Strict transport admission only; Better Git owns the review transaction. */
export interface WandReviewCommand {phase:"begin"|"step"|"mode"|"finish"|"cancel"|"heartbeat";id:string;seq:number;direction:"next"|"previous";mode:"changes"|"files"}
export function parseWandReviewUri(uri:{scheme:string;authority:string;path:string;query:string}):WandReviewCommand|undefined {
 if(uri.scheme!=="vscode" || uri.authority.toLowerCase()!=="ethansk.better-git-vscode" || uri.query.length>512){return;}
 const match=/^\/wand-review\/(begin|step|mode|finish|cancel|heartbeat)$/.exec(uri.path);if(!match){return;}
 const p=new URLSearchParams(uri.query),keys=[...p.keys()];
 if(keys.length!==5 || new Set(keys).size!==5 || keys.some(k=>!["id","seq","direction","mode","version"].includes(k)) || p.get("version")!=="1"){return;}
 const id=p.get("id")??"",raw=p.get("seq")??"",seq=Number(raw),direction=p.get("direction"),mode=p.get("mode");
 if(!/^[0-9a-f-]{36}$/i.test(id)||!/^\d+$/.test(raw)||!Number.isSafeInteger(seq)||seq>2147483647||(direction!=="next"&&direction!=="previous")||(mode!=="changes"&&mode!=="files")){return;}
 return {phase:match[1] as WandReviewCommand["phase"],id,seq,direction,mode};
}

// VS Code may deliver individual links out of order. Track the highest UNBROKEN
// arrival separately from Git work. Newer traffic cannot keep a hole alive.
export const wandLeaseMs = 3000;
// Older versions open a URL for each packet. A delayed predecessor can
// legitimately arrive more than one lease after its successor while other
// packets are still arriving. Never extend the deadline with that traffic.
export const wandGapMs = 2 * wandLeaseMs;
export class WandArrivals {
    private through = 0;
    private readonly ahead = new Set<number>();
    private gapAt?: number;
    private last = 0;
    private complete = false;
    constructor(readonly streamed: boolean) {}
    get next(): number { return this.through + 1; }
    receive(seq: number, now: number): boolean {
        if (seq <= this.through || this.ahead.has(seq) || this.complete) { return false; }
        if (seq === this.next) {
            this.through++;
            while (this.ahead.delete(this.next)) { this.through++; }
            if (this.ahead.size === 0) { this.gapAt = undefined; }
        } else {
            this.ahead.add(seq);
            this.gapAt ??= now;
        }
        this.last = now;
        return true;
    }
    confirmRelease(): void { this.complete = true; }
    failure(now: number): string | undefined {
        if (this.complete) { return; }
        if (this.ahead.size >= 64 || (this.gapAt !== undefined && now - this.gapAt >= wandGapMs)) {
            return `missing message ${this.next}`;
        }
        if (now - this.last > wandLeaseMs) { return "missing heartbeat"; }
    }
}
