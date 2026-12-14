/** The significant figures a result shows. */
export declare const RESULT_FIGURES = 3;
/** A value under this fraction of the largest value of its quantity prints as 0. */
export declare const NOISE = 1e-9;
/** The smallest size, once rounded, that prints plainly. */
export declare const PLAIN_MIN = 0.001;
/** The largest size, once rounded, that prints plainly. */
export declare const PLAIN_MAX = 99999;
/** How `resultText` prints a value. */
export interface ResultTextOptions {
    /** The value is one of a column whose largest size is `largest`: it prints to the last place the
     *  largest prints to, so the column reads with one number of decimals. */
    column?: boolean;
}
/** The largest size among finite values: what `resultText` judges noise against. 0 for none. */
export declare function largestOf(values: Iterable<number>): number;
/** Whether a value is noise beside the largest value of its quantity: under NOISE of its size. */
export declare function isNoise(value: number, largest: number): boolean;
/**
 * A computed result as the screen shows it: RESULT_FIGURES significant figures; 0 for noise beside
 * `largest`, the largest size among the values of the same quantity (with none given, only an exact
 * zero prints as 0); plain from PLAIN_MIN to PLAIN_MAX, else a mantissa ×10 to a superscript power.
 * Not a number prints `NaN`, and an infinity `∞` with its sign. With `column`, and a `largest` that is
 * not 0, the value prints to the column's last place (columnText).
 */
export declare function resultText(value: number, largest?: number, options?: ResultTextOptions): string;
/** What a copy handler reads of its event; a ClipboardEvent is one. */
export interface CopyEventLike {
    clipboardData: Pick<DataTransfer, 'setData'> | null;
    preventDefault(): void;
}
/**
 * A copy handler that puts each shown result's full value on the clipboard: the selection's text, with
 * the text of every <data value> element in it, whole or in part, replaced by its `value`. A selection
 * inside one such element copies its value. Gives the text it put on the clipboard; null where the
 * selection holds no such element, and the browser's own copy goes ahead untouched. Lines break where
 * the page breaks them.
 */
export declare function copyFullValues(event: CopyEventLike, selection?: Selection | null): string | null;
