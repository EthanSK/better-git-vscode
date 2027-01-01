// One immutable pending stage set for mouse, wand and keyboard review; Git changes only when its owner finishes.
// History guard: Ethan corrected "stage while scrolling" to ADD TO THE SET (2026-10-02), never Git add on
// each ratchet. His subsequent reverse-removal and eyes-preview decisions apply to this SAME set in both
// modes. A terminal review step or the wand's explicit mode switch confirms the current preview.
type MarkOrigin = "earlier" | "current";

export interface MouseStageSelection<T> {
    readonly items: readonly T[];
    readonly cursorIndex: number;
    readonly initialDirection: "next" | "previous";
    // Preserve earlier marks when backtracking through a new range. Badges and release read the
    // same entry for each file. Found and fixed by GPT-6.3 Astra.
    readonly marks: ReadonlyMap<number, MarkOrigin>;
    readonly jumpStartIndex?: number;
    readonly rebaseDirectionAtEndpoint?: boolean;
    // Only moving past the worktree edge gives an approved file a direction to continue in.
    // A Wand mode switch also approves the file, without asking to move. — GPT-6.3 Astra
    readonly reviewedEndpoint?: { readonly index: number; readonly direction?: "next" | "previous" };
}

export const createMouseStageSelection = <T>(
    items: readonly T[],
    anchorIndex: number,
    initialDirection: "next" | "previous" = "next",
    rebaseDirectionAtEndpoint = false
): MouseStageSelection<T> | undefined => {
    if (!Number.isInteger(anchorIndex) || anchorIndex < 0 || anchorIndex >= items.length) {
        return undefined;
    }
    return { items, cursorIndex: anchorIndex, initialDirection, marks: new Map([[anchorIndex, "current"]]), rebaseDirectionAtEndpoint };
};

// Ethan: when I leave a reviewed file, add it to the stage set. A click can move the editor away
// from 👀 during the same hold. Adopt only the file where review actually resumes, never intermediate
// tabs. The first real crossing here chooses direction, even if earlier marks are still present.
// Found and fixed by GPT-6.3 Astra.
export const resumeMouseStagePreview = <T>(
    selection: MouseStageSelection<T>, currentIndex: number
): MouseStageSelection<T> | undefined => {
    if (!Number.isInteger(currentIndex) || currentIndex < 0 || currentIndex >= selection.items.length) {
        return undefined;
    }
    if (currentIndex === selection.cursorIndex) { return selection; }
    const marks = new Map<number, MarkOrigin>();
    for (const index of selection.marks.keys()) { marks.set(index, "earlier"); }
    if (!marks.has(currentIndex)) { marks.set(currentIndex, "current"); }
    return { ...selection, marks, cursorIndex: currentIndex, jumpStartIndex: currentIndex, reviewedEndpoint: undefined };
};

// Ethan: switching apps pauses the Wand's stage set. A new gesture can start on a different
// file, but leaving the app did not approve the old Eyes preview. Keep the range's direction,
// pivot and approved endpoint when returning in place. Only live working files can rejoin.
// Found and fixed by GPT-6.3 Astra.
export const resumePausedWandSelection = <T>(
    paused: MouseStageSelection<T>, items: readonly T[], cursorIndex: number, key: (item: T) => string
): MouseStageSelection<T> => {
    const indices = new Map(items.map((item, i) => [key(item), i]));
    const remap = (old: number) => indices.get(key(paused.items[old]));
    const same = paused.marks.has(paused.cursorIndex) && remap(paused.cursorIndex) === cursorIndex;
    const preview = mouseStagePreviewIndex(paused);
    const marks = new Map<number, MarkOrigin>();
    for (const [old, origin] of paused.marks) {
        const index = remap(old);
        if (index !== undefined && (same || old !== preview)) { marks.set(index, same ? origin : "earlier"); }
    }
    if (!marks.has(cursorIndex)) { marks.set(cursorIndex, "current"); }
    const jump = paused.jumpStartIndex;
    return {
        ...paused, items, cursorIndex, marks,
        jumpStartIndex: !same ? cursorIndex : jump === undefined ? undefined : remap(jump),
        reviewedEndpoint: same && paused.reviewedEndpoint ? { ...paused.reviewedEndpoint, index: cursorIndex }
            : marks.get(cursorIndex) === "earlier" && !same ? { index: cursorIndex } : undefined,
    };
};

// Ethan: reversing the direction that built a range must remove the file being left, even after switching
// eyes <-> explosion mode. Both modes edit this one set; mode toggles never rebuild a remembered old range.
const moveToMouseStageItem = <T>(
    selection: MouseStageSelection<T>, cursorIndex: number, isLive?: (item: T) => boolean
): MouseStageSelection<T> => {
    const currentIndex = selection.cursorIndex;
    if (currentIndex === cursorIndex) { return selection; }
    const marks = new Map(selection.marks);
    const direction = cursorIndex > currentIndex ? "next" : "previous";
    // A mouse keeps its direction after the first crossing. Wand and keyboard can turn either way
    // again after backing up to the new starting file, regardless of marks from before the jump.
    // Found and fixed by GPT-6.3 Astra.
    // A marked file staged elsewhere stays in the set, but cannot pin the direction after
    // backing up to the last live member. Keep the fixed mouse rule. Found and fixed by GPT-6.3 Astra.
    const pivot = selection.jumpStartIndex;
    const crossedPivot = pivot !== undefined && Math.min(currentIndex, cursorIndex) < pivot && pivot < Math.max(currentIndex, cursorIndex);
    let canChoose = currentIndex === pivot || (selection.rebaseDirectionAtEndpoint && marks.size === 1);
    if (!canChoose && selection.rebaseDirectionAtEndpoint && pivot === undefined && isLive && direction !== selection.initialDirection) {
        canChoose = true;
        for (const index of marks.keys()) {
            if (index !== currentIndex && isLive(selection.items[index])) { canChoose = false; break; }
        }
    }
    const initialDirection = canChoose ? direction : selection.initialDirection;
    if (direction !== initialDirection && marks.get(currentIndex) === "current") { marks.delete(currentIndex); }
    if (!marks.has(cursorIndex)) { marks.set(cursorIndex, "current"); }
    return { ...selection, initialDirection, cursorIndex, marks, reviewedEndpoint: undefined,
        jumpStartIndex: selection.rebaseDirectionAtEndpoint ? (crossedPivot ? cursorIndex : pivot) : undefined };
};

// Keep marks for release and Undo, but walk only rows that are still in Changes.
// Found by GPT-6.3 Astra, Claude Opus 5.6 and Gemini 4 Neon. Fixed by GPT-6.3 Astra.
export const moveMouseStageSelection = <T>(
    selection: MouseStageSelection<T>, delta: -1 | 1, isLive?: (item: T) => boolean
): MouseStageSelection<T> => {
    for (let i = selection.cursorIndex + delta; i >= 0 && i < selection.items.length; i += delta) {
        if (!isLive || isLive(selection.items[i])) { return moveToMouseStageItem(selection, i, isLive); }
    }
    return selection;
};

// Ethan: an extra terminal step or the wand's mode switch confirms this file. Keep one approval marker
// for both its explosion badge and release membership; ordinary navigation clears it. — GPT-6.1 Sol
export const mouseStagePreviewIndex = <T>(selection: MouseStageSelection<T>): number | undefined =>
    selection.reviewedEndpoint?.index === selection.cursorIndex ? undefined : selection.cursorIndex;

// Restore the established same-transaction mode confirmation without the old parallel preview flag.
// A manually opened member adds only itself; it never invents a range through unvisited files. — GPT-6.1 Sol
export const includeCurrentMouseStageItem = <T>(
    selection: MouseStageSelection<T>, currentIndex = selection.cursorIndex
): MouseStageSelection<T> | undefined => {
    const current = resumeMouseStagePreview(selection, currentIndex);
    return current && { ...current, reviewedEndpoint: current.reviewedEndpoint ?? { index: currentIndex } };
};

export const selectedMouseStageItems = <T>(
    selection: MouseStageSelection<T>, excludeCurrent = false
): readonly T[] => {
    // Ethan's eyes mode is a preview: releasing stages the reviewed files before this one, so he can stop
    // on a file that needs more analysis. File/explosion mode includes the endpoint. Compute this at finish
    // without mutating the shared selection, so switching modes midway preserves every earlier decision.
    const preview = excludeCurrent ? mouseStagePreviewIndex(selection) : undefined;
    return selection.items.filter((_, index) => index !== preview && selection.marks.has(index));
};

export const planMouseStagePreviewBoundary = <T>(
    selection: MouseStageSelection<T>, currentIndex: number, direction: "next" | "previous", isLive?: (item: T) => boolean
): { selection: MouseStageSelection<T>; target?: T } | undefined => {
    const current = resumeMouseStagePreview(selection, currentIndex);
    if (!current) { return undefined; }
    const moved = moveMouseStageSelection(current, direction === "next" ? 1 : -1, isLive);
    if (moved === current) {
        // Only a real file-boundary callback approves this terminal file: viewing its final hunk alone does
        // not. Keep it pending until release, idempotent on further ratchets, and never wrap worktrees. A
        // manually opened terminal file is the endpoint too; do not invent a range through unvisited gaps.
        return { selection: { ...current, reviewedEndpoint: { index: currentIndex, direction } } };
    }
    return { selection: moved, target: moved.items[moved.cursorIndex] };
};

// Ethan (2026-11-19): "sometimes BetterGit is skipping ... file as I go down". His live log showed a
// six-minute hold whose file list had been captured at the hold threshold. Another agent then changed
// a file further down that list (it became newly unstaged ninety seconds into the hold), so the walk
// stepped straight over it and the release left it behind. The pending SET must stay exactly what he
// built, but the road AHEAD of him has to follow the live Changes list, like ordinary Next already does.
//
// Before an ordinary step rebuild only the files strictly beyond `fromIndex` in the direction of
// travel. On a manual jump ("both") use the full live list and keep all marks, including the cursor:
//   - a file that has become changed since the snapshot is added, so the next step lands on it;
//   - an unmarked file that is no longer changed is dropped, so a step is not spent on (or, in eyes mode,
//     blocked by) a file with nothing left to review;
//   - every MARKED file, the cursor and (on ordinary steps) everything behind it stay included, even when
//     Git no longer lists them. Membership is Ethan's decision; only release, cancel or his own reverse
//     movement may change it.
// Matching is by `key` (the file URI), never by index, because adding or dropping a file shifts indices.
// Returns the SAME selection object when nothing ahead changed, so identity checks by callers still hold.
// Pure and synchronous: no Git process, no wait, no I/O on the press path. — Claude Fable 5.2
export const reconcileMouseStageSelection = <T>(
    selection: MouseStageSelection<T>,
    fromIndex: number,
    direction: "next" | "previous" | "both",
    liveItems: readonly T[],
    key: (item: T) => string
): { selection: MouseStageSelection<T>; fromIndex: number } => {
    const items = selection.items;
    if (!Number.isInteger(fromIndex) || fromIndex < 0 || fromIndex >= items.length) {
        return { selection, fromIndex };
    }
    const forward = direction !== "previous";
    // A user can click a file that became changed after the hold began. At that jump refresh
    // both sides, preserving every mark by URI. Ordinary steps still refresh only what is ahead.
    // Found and fixed by GPT-6.3 Astra.
    const boundary = direction === "both" ? -1 : fromIndex;
    // Think in travel order for both directions: "fixed" is the current file plus everything already
    // behind it, "ahead" is what the next steps will reach, nearest first.
    const fixed = forward ? items.slice(0, boundary + 1) : items.slice(boundary);
    const oldAhead = forward ? items.slice(boundary + 1) : items.slice(0, boundary).reverse();
    const live = forward ? liveItems : [...liveItems].reverse();
    const fixedKeys = new Set(fixed.map(key));
    // A resolved conflict may move from Merge Changes to Changes and sort below the file on screen.
    // Start at the displayed file, or the nearest surviving predecessor if that file left the list.
    const liveIndices = new Map(live.map((item, index) => [key(item), index]));
    let anchor: number | undefined;
    for (let i = boundary; i >= 0 && i < items.length; i += forward ? -1 : 1) {
        anchor = liveIndices.get(key(items[i]));
        if (anchor !== undefined) { break; }
    }
    const ahead = live.slice((anchor ?? -1) + 1).filter(item => !fixedKeys.has(key(item)));
    const aheadKeys = new Set(ahead.map(key));
    const markedKeys = new Set([...selection.marks.keys()].map(index => key(items[index])));
    // A marked file ahead that Git no longer lists keeps its place next to its old neighbours.
    oldAhead.forEach((item, index) => {
        const itemKey = key(item);
        if (aheadKeys.has(itemKey) || !markedKeys.has(itemKey)) { return; }
        const follower = oldAhead.slice(index + 1).find(later => aheadKeys.has(key(later)));
        const position = follower === undefined ? ahead.length : ahead.findIndex(candidate => key(candidate) === key(follower));
        ahead.splice(position, 0, item);
        aheadKeys.add(itemKey);
    });
    if (ahead.length === oldAhead.length && ahead.every((item, index) => key(item) === key(oldAhead[index]))) {
        return { selection, fromIndex };
    }
    const nextItems = forward ? [...fixed, ...ahead] : [...ahead.reverse(), ...fixed];
    const indexByKey = new Map(nextItems.map((item, index) => [key(item), index]));
    const remap = (index: number): number | undefined => indexByKey.get(key(items[index]));
    const cursorIndex = remap(selection.cursorIndex);
    // Unreachable while the cursor stays marked (every mover marks it); never guess a cursor if it is not.
    if (cursorIndex === undefined) { return { selection, fromIndex }; }
    const endpoint = selection.reviewedEndpoint;
    const endpointIndex = endpoint && remap(endpoint.index);
    const marks = new Map<number, MarkOrigin>();
    for (const [index, owner] of selection.marks) {
        const moved = remap(index);
        if (moved === undefined) { return { selection, fromIndex }; }
        marks.set(moved, owner);
    }
    return {
        selection: {
            ...selection,
            items: nextItems,
            cursorIndex,
            marks,
            jumpStartIndex: selection.jumpStartIndex === undefined ? undefined : remap(selection.jumpStartIndex),
            reviewedEndpoint: endpoint && endpointIndex !== undefined ? { ...endpoint, index: endpointIndex } : undefined,
        },
        fromIndex: remap(fromIndex) ?? cursorIndex,
    };
};
