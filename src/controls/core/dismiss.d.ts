export interface DismissTarget {
    /** Whether the popover is open now. */
    isOpen(): boolean;
    /** Closes it. */
    close(): void;
    /** The element holding both the popover and the control that opens it. */
    root(): Element | null;
    /** The control that opens it; it takes focus back when Escape closes the popover. */
    trigger(): HTMLElement | null;
}
export interface DismissOptions {
    /**
     * The popover takes Escape before the page under it: the key is marked as used
     * (`preventDefault`), so a page handler that reads `defaultPrevented` can skip the same press.
     * An Escape pressed outside the root is read in the window's capture phase. One pressed inside
     * it goes first to what the popover holds, and is read as it leaves the root: a field that uses
     * it (to put back a value typed and not given) keeps the popover open, and the next Escape
     * closes it. False reads Escape after the page's own handlers and leaves it unmarked; an Escape
     * from inside the root that something has used by then keeps the popover open.
     * Default true.
     */
    first?: boolean;
    /**
     * Escape pressed while an input method composes text stays with the composition, where it
     * cancels what is being composed. False closes the popover on it as well. Default true.
     */
    keepComposition?: boolean;
}
export declare function bindDismiss(win: Window, target: DismissTarget, options?: DismissOptions): () => void;
