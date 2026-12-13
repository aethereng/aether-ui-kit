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
/** How a line is drawn: `solid`, `faint` (thinner and half seen, for a line that is context) or `dashed`. */
export type LineStyle = 'solid' | 'faint' | 'dashed';
/** The SVG stroke of each line style. LinePlot's lines and Legend's line samples both draw from this,
 *  so a legend and a plot cannot draw one style two ways. */
export declare function lineStroke(style?: LineStyle): {
    'stroke-width': number;
    'stroke-opacity': number;
    'stroke-linecap': 'round';
    'stroke-dasharray'?: string;
};
/** A row of a legend for lines: a sample of the line, drawn by `lineStroke`, and its label. */
export interface LegendRow {
    label: string;
    /** Any CSS colour: the colour the line is drawn in. */
    color: string;
    style: LineStyle;
}
/** The colours a series without its own takes, in turn: theme tokens, so each reads in every theme. */
export declare const SERIES_COLORS: readonly string[];
/** A series of a line plot: its points in the order the line joins them. */
export interface LineSeries {
    id: string;
    label: string;
    points: readonly PlotPoint[];
    style?: LineStyle;
    /** Any CSS colour. Without one the series takes the next of `SERIES_COLORS`. */
    color?: string;
}
/** One axis of a line plot. */
export interface PlotAxisSpec {
    label: string;
    unit?: string;
    /** Both ends, fixed (`axisOf`'s `range`). */
    range?: readonly [number, number];
    /** Whether the axis holds 0 as well as the data. Default true. */
    zero?: boolean;
}
/** A point drawn as a dot with its label beside it. */
export interface PlotMark extends PlotPoint {
    label: string;
}
/** A line across the plot at one `y`, with its label. */
export interface PlotReference {
    y: number;
    label: string;
}
/** A point of a series, by the series' id and the point's index in it. */
export interface PlotPlace {
    series: string;
    index: number;
}
export interface LinePlotProps {
    series: readonly LineSeries[];
    x: PlotAxisSpec;
    y: PlotAxisSpec;
    marks?: readonly PlotMark[];
    references?: readonly PlotReference[];
    /** The text of a number on the ticks, in the tip and in the table. Default `String`. */
    format?: (value: number) => string;
    /** The height in pixels. Without one the height is the width over `aspect`. In the diagram variant it is the box's
     *  height, default 52, and the row of the label and unit above the box adds to it. */
    height?: number;
    /** Width over height, where no `height` is given. Default 1.6. */
    aspect?: number;
    /** The point the marker stands on, held by the app, which a person cannot move. `null` or none draws no marker. */
    at?: PlotPlace | null;
    /** The playhead a person seeks, as a v-model (`v-model:playhead`): its place along the `playheadSeries`, counted in points,
     *  so 0 is the first point and 2.5 is halfway from the third to the fourth. A click or a drag puts it on the point nearest
     *  the pointer, and the arrow keys, Home and End step it from point to point; each emits the place, a whole number. With a
     *  playhead the plot is a slider. `null` or none: no playhead. */
    playhead?: number | null;
    /** The id of the series the playhead runs along. Default the first series. */
    playheadSeries?: string;
    /** The name of the plot, read first: the caption of its table too. Default "<y label> against <x label>". */
    ariaLabel?: string;
    /** What the table says for a number that is not one. Default "no value". */
    noValue?: string;
    /** Prints each line's value at its two ends and at its peak, the point of the largest size, beside a dot and in
     *  the kit's result figures, so a value is read without hover. The read-out on hover is unchanged. Default false. */
    values?: boolean;
    /** 'line' (default): the lines against two axes. 'diagram': a member diagram, compact and with no axes: the y
     *  label and unit in a row above a box, the zero line across the middle of the box, and the area between each line
     *  and zero tinted by its sign. The values run even about zero and the line spans the box. With `values` the
     *  diagram prints each line's peak alone, as a larger dot in the peak tone with its value beside it in the strong
     *  weight, on the side of the dot with the more room and inside the box. */
    variant?: 'line' | 'diagram';
}
/** Where a line's values are printed: the places in `points` of the first and the last point that are numbers and
 *  of the one of the largest size, each once, in the line's order. Empty where no point is a number. */
export declare function printedPlaces(points: readonly PlotPoint[]): number[];
/** The place in `points` of a line's peak: the first of the points of the largest size that are numbers. -1 where
 *  no point is a number. */
export declare function peakPlace(points: readonly PlotPoint[]): number;
/** A member diagram's range of values: even about zero, so its zero line stands at the middle and a value's sign is
 *  the side it is drawn on. [-1, 1] where no value is a number other than zero. */
export declare function evenRange(values: readonly number[]): [number, number];
/** The area between a line and the zero line at `zeroY`: one closed path for each run of points unbroken by a point
 *  that is not a number. */
export declare function areaPath(points: readonly PlotPoint[], at: (p: PlotPoint) => PlotPoint, zeroY: number): string;
/** Where a peak's value is printed beside its dot at `at`, in a box `width` wide from `top` to `bottom`: on the side of
 *  the dot with the more room, `step` pixels off it and anchored there; below the dot when it stands in the upper half
 *  of the box, its baseline `drop` pixels under the dot, and otherwise above it, its baseline `rise` pixels over the
 *  dot; kept inside the box. `x` and `y` are the text's anchor and baseline. */
export declare function peakTextPlace(at: PlotPoint, width: number, top: number, bottom: number, step?: number, drop?: number, rise?: number): {
    x: number;
    y: number;
    anchor: 'start' | 'end';
};
/** The place in `at` of the point nearest to (`x`, `y`), all in pixels, so that two points at one `x`
 *  are told apart by where the pointer stands; -1 where no point in `at` is a number. */
export declare function nearestPoint(x: number, y: number, at: readonly PlotPoint[]): number;
/** Where a playhead at `position` stands on a line through `points`: on point `position` where it is a whole number, and
 *  otherwise that far along the segment between the two points either side. Null where the position is not a number, or
 *  where a point it stands on or between is not one, as the line is broken there. Positions past either end stand on it. */
export declare function playheadPoint(position: number, points: readonly PlotPoint[]): PlotPoint | null;
/** The place one key step takes a playhead at `position` to, among the points it may stand on (`stops`, in increasing
 *  order): the next stop past it for `1`, the one before it for `-1`, the first for `'first'` and the last for `'last'`.
 *  A position between two stops steps to the one on the side asked for. At an end it stays; null where there is no stop. */
export declare function playheadStep(position: number, stops: readonly number[], to: 1 | -1 | 'first' | 'last'): number | null;
