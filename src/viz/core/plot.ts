// The arithmetic of a line plot: its axes, their ticks and the words on them, the line through a
// series' points and the point nearest a place on the screen. Framework-free; LinePlot draws with it.
//
// An axis holds its data's range and 0 by default, with both ends on ticks and every tick a whole
// number of steps from 0, so it reads from a clean number and keeps still while points arrive: its
// ends move only when the range crosses a tick. Two options change that. `zero: false` is an axis
// that holds its data and not 0, as a time that starts at 1990 needs. `range` fixes both ends, so a
// plot of values that run from 0 to 1 stays 0 to 1 whatever is drawn on it.

/** A point in the plot's own numbers, or in its pixels: `x` across and `y` up the page or down it. */
export interface PlotPoint {
  x: number
  y: number
}

/** An axis: its two ends and its ticks, every tick a whole number of steps from 0. */
export interface PlotAxis {
  lo: number
  hi: number
  ticks: number[]
}

export interface PlotAxisOptions {
  /** About how many steps the axis spans. Default 4. */
  target?: number
  /** Whether the axis holds 0 as well as its data. Default true. */
  zero?: boolean
  /** Both ends, fixed: the data does not move them. Ignored unless both are numbers and the second is the larger. */
  range?: readonly [number, number]
}

/** The size of a tick step that reads cleanly: 1, 2 or 5 times a power of ten, the first at or above
 *  `raw`. NaN where `raw` is not a positive number. */
export function niceStep(raw: number): number {
  if (!(raw > 0) || !Number.isFinite(raw)) return Number.NaN
  const e = 10 ** Math.floor(Math.log10(raw))
  const f = raw / e
  return (f <= 1 + 1e-9 ? 1 : f <= 2 + 1e-9 ? 2 : f <= 5 + 1e-9 ? 5 : 10) * e
}

/** A multiple of `step`, rounded to twelve figures so that 3 × 0.1 is 0.3. */
const stepAt = (i: number, step: number): number => Number((i * step).toPrecision(12))

/**
 * The axis that holds `min` to `max`, and 0 unless `zero` is false, its ends on ticks, about `target`
 * steps long. With `range` its ends are those two numbers and its ticks the clean steps between them.
 * An axis with nothing to hold (no number in `min` and `max`, or every value 0) runs 0 to 1, and one
 * whose values are all one number other than 0 holds 0 as well, so it still has a length.
 */
export function axisOf(min: number, max: number, options: PlotAxisOptions = {}): PlotAxis {
  const target = options.target ?? 4
  const range = options.range
  if (range && Number.isFinite(range[0]) && Number.isFinite(range[1]) && range[1] > range[0]) {
    const [lo, hi] = range
    const step = niceStep((hi - lo) / target)
    const ticks: number[] = []
    for (let i = Math.ceil(lo / step - 1e-9); i <= Math.floor(hi / step + 1e-9); i++) ticks.push(stepAt(i, step))
    return { lo, hi, ticks }
  }
  let lo = min
  let hi = max
  if (options.zero !== false || !(hi > lo)) {
    lo = Math.min(0, lo)
    hi = Math.max(0, hi)
  }
  if (!(hi > lo) || !Number.isFinite(hi - lo)) return { lo: 0, hi: 1, ticks: [0, 0.5, 1] }
  const step = niceStep((hi - lo) / target)
  const ticks: number[] = []
  for (let i = Math.floor(lo / step + 1e-9); i <= Math.ceil(hi / step - 1e-9); i++) ticks.push(stepAt(i, step))
  return { lo: ticks[0]!, hi: ticks[ticks.length - 1]!, ticks }
}

/** A tick as the axis prints it: by `format` where one is given, else as `String` writes the number. */
export function tickText(v: number, format?: (value: number) => string): string {
  return format ? format(v) : String(v)
}

/** Whether a point can be drawn: both its numbers are finite. */
export const drawable = (p: PlotPoint): boolean => Number.isFinite(p.x) && Number.isFinite(p.y)

/** The pixel of a value on `axis`, from `from` at its low end to `to` at its high end, to a tenth of a
 *  pixel, so a line and a dot on it are placed on the same figures. A y axis passes its bottom as `from`. */
export function scaleOf(axis: PlotAxis, from: number, to: number): (v: number) => number {
  const k = (to - from) / (axis.hi - axis.lo)
  return (v) => Math.round((from + (v - axis.lo) * k) * 10) / 10
}

/** The line through `points` in their order as an SVG path, each placed in pixels by `at`, and broken
 *  at a point that cannot be drawn: the next one that can starts a new piece. */
export function linePath(points: readonly PlotPoint[], at: (p: PlotPoint) => PlotPoint): string {
  let pen = false
  let d = ''
  for (const p of points) {
    if (!drawable(p)) {
      pen = false
      continue
    }
    const q = at(p)
    d += `${pen ? 'L' : 'M'}${q.x} ${q.y}`
    pen = true
  }
  return d
}

/** How a line is drawn: `solid`, `faint` (thinner and half seen, for a line that is context) or `dashed`. */
export type LineStyle = 'solid' | 'faint' | 'dashed'

/** The SVG stroke of each line style. LinePlot's lines and Legend's line samples both draw from this,
 *  so a legend and a plot cannot draw one style two ways. */
export function lineStroke(style: LineStyle = 'solid'): {
  'stroke-width': number
  'stroke-opacity': number
  'stroke-linecap': 'round'
  'stroke-dasharray'?: string
} {
  if (style === 'faint') return { 'stroke-width': 1.5, 'stroke-opacity': 0.55, 'stroke-linecap': 'round' }
  if (style === 'dashed') return { 'stroke-width': 2, 'stroke-opacity': 1, 'stroke-linecap': 'round', 'stroke-dasharray': '6 4' }
  return { 'stroke-width': 2, 'stroke-opacity': 1, 'stroke-linecap': 'round' }
}

/** A row of a legend for lines: a sample of the line, drawn by `lineStroke`, and its label. */
export interface LegendRow {
  label: string
  /** Any CSS colour: the colour the line is drawn in. */
  color: string
  style: LineStyle
}

/** The colours a series without its own takes, in turn: theme tokens, so each reads in every theme. */
export const SERIES_COLORS: readonly string[] = [
  'var(--aether-cool)',
  'var(--aether-warm)',
  'var(--aether-rose)',
  'var(--aether-ink-soft)',
]

/** A series of a line plot: its points in the order the line joins them. */
export interface LineSeries {
  id: string
  label: string
  points: readonly PlotPoint[]
  style?: LineStyle
  /** Any CSS colour. Without one the series takes the next of `SERIES_COLORS`. */
  color?: string
}

/** One axis of a line plot. */
export interface PlotAxisSpec {
  label: string
  unit?: string
  /** Both ends, fixed (`axisOf`'s `range`). */
  range?: readonly [number, number]
  /** Whether the axis holds 0 as well as the data. Default true. */
  zero?: boolean
}

/** A point drawn as a dot with its label beside it. */
export interface PlotMark extends PlotPoint {
  label: string
}

/** A line across the plot at one `y`, with its label. */
export interface PlotReference {
  y: number
  label: string
}

/** A point of a series, by the series' id and the point's index in it. */
export interface PlotPlace {
  series: string
  index: number
}

export interface LinePlotProps {
  series: readonly LineSeries[]
  x: PlotAxisSpec
  y: PlotAxisSpec
  marks?: readonly PlotMark[]
  references?: readonly PlotReference[]
  /** The text of a number on the ticks, in the tip and in the table. Default `String`. */
  format?: (value: number) => string
  /** The height in pixels. Without one the height is the width over `aspect`. In the diagram variant it is the box's
   *  height, default 52, and the row of the label and unit above the box adds to it. */
  height?: number
  /** Width over height, where no `height` is given. Default 1.6. */
  aspect?: number
  /** The point the marker stands on, held by the app, which a person cannot move. `null` or none draws no marker. */
  at?: PlotPlace | null
  /** The playhead a person seeks, as a v-model (`v-model:playhead`): its place along the `playheadSeries`, counted in points,
   *  so 0 is the first point and 2.5 is halfway from the third to the fourth. A click or a drag puts it on the point nearest
   *  the pointer, and the arrow keys, Home and End step it from point to point; each emits the place, a whole number. With a
   *  playhead the plot is a slider. `null` or none: no playhead. */
  playhead?: number | null
  /** The id of the series the playhead runs along. Default the first series. */
  playheadSeries?: string
  /** The name of the plot, read first: the caption of its table too. Default "<y label> against <x label>". */
  ariaLabel?: string
  /** What the table says for a number that is not one. Default "no value". */
  noValue?: string
  /** Prints each line's value at its two ends and at its peak, the point of the largest size, beside a dot and in
   *  the kit's result figures, so a value is read without hover. The read-out on hover is unchanged. Default false. */
  values?: boolean
  /** 'line' (default): the lines against two axes. 'diagram': a member diagram, compact and with no axes: the y
   *  label and unit in a row above a box, the zero line across the middle of the box, and the area between each line
   *  and zero tinted by its sign. The values run even about zero and the line spans the box. With `values` the
   *  diagram prints each line's peak alone, as a larger dot in the peak tone with its value beside it in the strong
   *  weight, on the side of the dot with the more room and inside the box. */
  variant?: 'line' | 'diagram'
}

/** Where a line's values are printed: the places in `points` of the first and the last point that are numbers and
 *  of the one of the largest size, each once, in the line's order. Empty where no point is a number. */
export function printedPlaces(points: readonly PlotPoint[]): number[] {
  const at = points.flatMap((p, i) => (drawable(p) ? [i] : []))
  return at.length === 0 ? [] : [...new Set([at[0]!, peakPlace(points), at[at.length - 1]!])].sort((a, b) => a - b)
}

/** The place in `points` of a line's peak: the first of the points of the largest size that are numbers. -1 where
 *  no point is a number. */
export function peakPlace(points: readonly PlotPoint[]): number {
  let peak = -1
  points.forEach((p, i) => {
    if (drawable(p) && (peak < 0 || Math.abs(p.y) > Math.abs(points[peak]!.y))) peak = i
  })
  return peak
}

/** A member diagram's range of values: even about zero, so its zero line stands at the middle and a value's sign is
 *  the side it is drawn on. [-1, 1] where no value is a number other than zero. */
export function evenRange(values: readonly number[]): [number, number] {
  let most = 0
  for (const v of values) if (Number.isFinite(v) && Math.abs(v) > most) most = Math.abs(v)
  return most > 0 ? [-most, most] : [-1, 1]
}

/** The area between a line and the zero line at `zeroY`: one closed path for each run of points unbroken by a point
 *  that is not a number. */
export function areaPath(points: readonly PlotPoint[], at: (p: PlotPoint) => PlotPoint, zeroY: number): string {
  let d = ''
  let run: PlotPoint[] = []
  const close = (): void => {
    if (run.length > 0) d += `M${run[0]!.x} ${zeroY}${run.map((q) => `L${q.x} ${q.y}`).join('')}L${run[run.length - 1]!.x} ${zeroY}Z`
    run = []
  }
  for (const p of points) {
    if (drawable(p)) run.push(at(p))
    else close()
  }
  close()
  return d
}

/** Where a peak's value is printed beside its dot at `at`, in a box `width` wide from `top` to `bottom`: on the side of
 *  the dot with the more room, `step` pixels off it and anchored there; below the dot when it stands in the upper half
 *  of the box, its baseline `drop` pixels under the dot, and otherwise above it, its baseline `rise` pixels over the
 *  dot; kept inside the box. `x` and `y` are the text's anchor and baseline. */
export function peakTextPlace(
  at: PlotPoint,
  width: number,
  top: number,
  bottom: number,
  step = 8,
  drop = 14,
  rise = 6,
): { x: number; y: number; anchor: 'start' | 'end' } {
  const anchor = at.x > width / 2 ? 'end' : 'start'
  const y = at.y < (top + bottom) / 2 ? at.y + drop : at.y - rise
  return { x: anchor === 'end' ? at.x - step : at.x + step, y: Math.min(Math.max(y, top + 12), bottom - 4), anchor }
}

/** The place in `at` of the point nearest to (`x`, `y`), all in pixels, so that two points at one `x`
 *  are told apart by where the pointer stands; -1 where no point in `at` is a number. */
export function nearestPoint(x: number, y: number, at: readonly PlotPoint[]): number {
  let best = -1
  let away = Infinity
  at.forEach((p, i) => {
    const d = Math.hypot(p.x - x, p.y - y)
    if (Number.isFinite(d) && d < away) {
      away = d
      best = i
    }
  })
  return best
}

/** Where a playhead at `position` stands on a line through `points`: on point `position` where it is a whole number, and
 *  otherwise that far along the segment between the two points either side. Null where the position is not a number, or
 *  where a point it stands on or between is not one, as the line is broken there. Positions past either end stand on it. */
export function playheadPoint(position: number, points: readonly PlotPoint[]): PlotPoint | null {
  if (points.length === 0 || !Number.isFinite(position)) return null
  const p = Math.max(0, Math.min(points.length - 1, position))
  const i = Math.floor(p)
  const a = points[i]!
  const s = p - i
  if (!drawable(a)) return null
  // on a point, the point after it has no say
  if (s === 0) return { x: a.x, y: a.y }
  const b = points[i + 1]!
  if (!drawable(b)) return null
  return { x: a.x + (b.x - a.x) * s, y: a.y + (b.y - a.y) * s }
}

/** The place one key step takes a playhead at `position` to, among the points it may stand on (`stops`, in increasing
 *  order): the next stop past it for `1`, the one before it for `-1`, the first for `'first'` and the last for `'last'`.
 *  A position between two stops steps to the one on the side asked for. At an end it stays; null where there is no stop. */
export function playheadStep(position: number, stops: readonly number[], to: 1 | -1 | 'first' | 'last'): number | null {
  if (stops.length === 0) return null
  if (to === 'first') return stops[0]!
  if (to === 'last') return stops[stops.length - 1]!
  if (to === 1) return stops.find((k) => k > position) ?? stops[stops.length - 1]!
  return [...stops].reverse().find((k) => k < position) ?? stops[0]!
}
