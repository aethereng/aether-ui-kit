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
  /** The height in pixels. Without one the height is the width over `aspect`. */
  height?: number
  /** Width over height, where no `height` is given. Default 1.6. */
  aspect?: number
  /** The point the marker stands on, held by the app: a playhead. `null` or none draws no marker. */
  at?: PlotPlace | null
  /** The name of the plot, read first: the caption of its table too. Default "<y label> against <x label>". */
  ariaLabel?: string
  /** What the table says for a number that is not one. Default "no value". */
  noValue?: string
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
