/** What committing a number box gives. A blank box gives `null`. */
export type NumberCommit = {
    kind: 'keep';
} | {
    kind: 'give';
    value: number | null;
} | {
    kind: 'refuse';
};
/** A number box at the moment its text is committed. */
export interface NumberBox {
    /** The text in the box. */
    text: string;
    /** The text the held number shows as in the box; '' where it holds none. */
    shown: string;
    /** The number held; null or undefined where it holds none. Anything else is held as it is, and given over. */
    held: unknown;
    /** The box holds text it cannot read: a browser number input's `validity.badInput`, which reports such text as ''. */
    bad?: boolean;
}
/** Reads typed text as a number: null for a blank box, undefined for text that is no finite number. A U+2212 minus reads as '-'. */
export declare function readNumber(text: string): number | null | undefined;
/** What the box gives on commit. `read` is the box's own reading of its text, `readNumber` by default. */
export declare function numberCommit(box: NumberBox, read?: (text: string) => number | null | undefined): NumberCommit;
/** Whether the box holds anything other than the held number's text, which Escape puts back. */
export declare function holdsTyped(box: NumberBox): boolean;
