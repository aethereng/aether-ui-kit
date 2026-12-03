/** A point in the plot's own numbers, or in its pixels: `x` across and `y` up the page or down it. */
export interface PlotPoint {
    x: number;
    y: number;
}
/** An axis: its two ends and its ticks, every tick a whole number of steps from 0. */
export interface PlotAxis {
    lo: number;
    hi: number;
    ticks: number[];
}
export interface PlotAxisOptions {
    /** About how many steps the axis spans. Default 4. */
    target?: number;
    /** Whether the axis holds 0 as well as its data. Default true. */
    zero?: boolean;
    /** Both ends, fixed: the data does not move them. Ignored unless both are numbers and the second is the larger. */
    range?: readonly [number, number];
}
/** The size of a tick step that reads cleanly: 1, 2 or 5 times a power of ten, the first at or above
 *  `raw`. NaN where `raw` is not a positive number. */
export declare function niceStep(raw: number): number;
/**
 * The axis that holds `min` to `max`, and 0 unless `zero` is false, its ends on ticks, about `target`
 * steps long. With `range` its ends are those two numbers and its ticks the clean steps between them.
 * An axis with nothing to hold (no number in `min` and `max`, or every value 0) runs 0 to 1, and one
 * whose values are all one number other than 0 holds 0 as well, so it still has a length.
 */
export declare function axisOf(min: number, max: number, options?: PlotAxisOptions): PlotAxis;
/** A tick as the axis prints it: by `format` where one is given, else as `String` writes the number. */
export declare function tickText(v: number, format?: (value: number) => string): string;
/** Whether a point can be drawn: both its numbers are finite. */
export declare const drawable: (p: PlotPoint) => boolean;
/** The pixel of a value on `axis`, from `from` at its low end to `to` at its high end, to a tenth of a
 *  pixel, so a line and a dot on it are placed on the same figures. A y axis passes its bottom as `from`. */
export declare function scaleOf(axis: PlotAxis, from: number, to: number): (v: number) => number;
/** The line through `points` in their order as an SVG path, each placed in pixels by `at`, and broken
 *  at a point that cannot be drawn: the next one that can starts a new piece. */
export declare function linePath(points: readonly PlotPoint[], at: (p: PlotPoint) => PlotPoint): string;
/** The place in `at` of the point nearest to (`x`, `y`), all in pixels, so that two points at one `x`
 *  are told apart by where the pointer stands; -1 where no point in `at` is a number. */
export declare function nearestPoint(x: number, y: number, at: readonly PlotPoint[]): number;
