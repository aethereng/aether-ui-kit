export interface HeldTips {
    /** Whether the cell at `at` (its data-cell), whose tooltip says `tip`, is drawn in a tooltip. Read in a draw. */
    wraps(at: string, tip: string | undefined): boolean;
    /** The table's focusin: the cell taking focus, and whether it is drawn in a tooltip. */
    focusIn(event: FocusEvent): void;
    /** The table's focusout: the cell is drawn as its value asks, where a draw kept it otherwise. */
    focusOut(): void;
}
export declare function heldTips(): HeldTips;
