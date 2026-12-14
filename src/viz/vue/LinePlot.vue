<script setup lang="ts">
/* Lines of points against two axes, read by pointer, touch and keys.
 *
 * PLAIN DATA. Each series is its points in the order the line joins them, and a point that is not a
 * number breaks the line there. The axes hold the data and 0 with their ends on clean ticks
 * (`viz/core/plot`), unless an axis is told `zero: false` or given a fixed `range`. Every word is the
 * caller's: the axis labels and units, the series labels, a mark's and a reference's label.
 *
 * READING. A mouse reads the point nearest it, in pixels, so two points at one x are told apart by
 * the pointer's height; a click picks it. A finger reads the point under its press; dragged clearly
 * more across than up or down it scrubs, reading and picking as it goes, while a vertical swipe
 * scrolls the page. With the focus on the plot the arrow keys walk the points, series by series, and
 * Enter or Space picks. `read` says what is read, or null; `pick` says what was picked. The marker
 * at `at` is the app's: the plot only draws it.
 *
 * THE PLAYHEAD. Given `playhead`, a place along one series counted in points, the plot draws a
 * playhead there and a person seeks it: a click, or a drag with a mouse, puts it on the point of its
 * series nearest the pointer; a finger's tap or its scrub along the line does the same; the arrow
 * keys step it from point to point, and Home and End reach the ends. Each emits the place, and the
 * app moves the playhead by answering, as a v-model. The plot is then a slider: it is one stop in the
 * tab order and its keys were already the plot's, so a second focusable handle would be a second
 * stop holding the same keys. Hovering still reads any point.
 *
 * SIZE. It fills its holder's width and redraws when that changes. Its height is `height`, or the
 * width over `aspect`. Text keeps the kit's small size at any width. It animates nothing.
 *
 * A screen reader gets the name, then a table of every point. */
import { computed, onBeforeUnmount, onMounted, ref, useId, useTemplateRef } from 'vue'
import { areaPath, axisOf, drawable, evenRange, linePath, lineStroke, nearestPoint, peakPlace, peakTextPlace, playheadPoint, playheadStep, printedPlaces, scaleOf, SERIES_COLORS, tickText } from '../core/plot'
import type { LinePlotProps, LineSeries, PlotPlace, PlotPoint } from '../core/plot'
import { largestOf, resultText } from '../../controls/core/results'

const props = withDefaults(defineProps<LinePlotProps>(), {
  marks: () => [],
  references: () => [],
  format: undefined,
  height: undefined,
  aspect: 1.6,
  at: null,
  playhead: null,
  playheadSeries: undefined,
  ariaLabel: undefined,
  noValue: 'no value',
  values: false,
  variant: 'line',
})
const emit = defineEmits<{
  /** The point read, by pointer, finger or key, or null when none is. */
  read: [place: PlotPlace | null]
  /** The point picked: a click, a finger's scrub, or Enter or Space. */
  pick: [place: PlotPlace]
  /** The playhead sought: the place along its series, a whole number of points. */
  'update:playhead': [position: number]
}>()
defineSlots<{
  /** The box beside the point read. `x` and `y` are its numbers as text, with their units. */
  tip?(props: { series: LineSeries; index: number; point: PlotPoint; x: string; y: string }): unknown
}>()

// ── size: the holder's width, measured; until it is, a width that still draws ──
const frame = useTemplateRef<HTMLElement>('frame')
const width = ref(320)
let watcher: ResizeObserver | null = null
function measure(): void {
  const w = frame.value?.clientWidth ?? 0
  if (w > 0) width.value = w
}
onMounted(() => {
  measure()
  if (typeof ResizeObserver !== 'undefined' && frame.value) {
    watcher = new ResizeObserver(measure)
    watcher.observe(frame.value)
  }
})
onBeforeUnmount(() => watcher?.disconnect())
// A diagram's row of label and unit above its box, and the box's height where none is given.
const HEAD = 20
const BOX = 52
const diagram = computed(() => props.variant === 'diagram')
const asked = computed(() => (props.height !== undefined && props.height > 0 ? props.height : undefined))
const height = computed(() =>
  diagram.value ? (asked.value ?? BOX) + HEAD : (asked.value ?? Math.round(width.value / (props.aspect > 0 ? props.aspect : 1.6))),
)

// ── axes and scales: the room around the lines holds the ticks and titles, or in a diagram a hair of the box ──
const room = computed(() => (diagram.value ? { top: HEAD + 6, bottom: 6, right: 4 } : { top: 22, bottom: 40, right: 16 }))
const text = (v: number): string => tickText(v, props.format)
const withUnit = (v: number, unit?: string): string => (unit ? `${text(v)} ${unit}` : text(v))
const title = (a: { label: string; unit?: string }): string => (a.unit ? `${a.label} (${a.unit})` : a.label)

function extent(values: number[]): [number, number] {
  let lo = Infinity
  let hi = -Infinity
  for (const v of values) {
    if (v < lo) lo = v
    if (v > hi) hi = v
  }
  return [lo, hi]
}
const drawnPoints = computed(() => [...props.series.flatMap((s) => s.points), ...props.marks].filter(drawable))
const yAxis = computed(() => {
  const ys = [...drawnPoints.value.map((p) => p.y), ...props.references.map((r) => r.y).filter(Number.isFinite)]
  const [lo, hi] = extent(ys)
  const target = Math.max(2, Math.round((height.value - room.value.top - room.value.bottom) / 48))
  const range = diagram.value ? (props.y.range ?? evenRange(ys)) : props.y.range
  return axisOf(lo, hi, { target, zero: props.y.zero, range })
})
// room at the left for the longest tick of the y axis, in the kit's small figures; a diagram has no ticks
const left = computed(() => (diagram.value ? room.value.right : 12 + 6.5 * Math.max(1, ...yAxis.value.ticks.map((t) => text(t).length))))
const xAxis = computed(() => {
  const [lo, hi] = extent(drawnPoints.value.map((p) => p.x))
  const target = Math.max(2, Math.round((width.value - left.value - room.value.right) / 90))
  // a diagram's line spans its box, end to end
  const range = diagram.value && hi > lo ? (props.x.range ?? ([lo, hi] as const)) : props.x.range
  return axisOf(lo, hi, { target, zero: props.x.zero, range })
})
const px = computed(() => scaleOf(xAxis.value, left.value, width.value - room.value.right))
const py = computed(() => scaleOf(yAxis.value, height.value - room.value.bottom, room.value.top))
const placed = (p: PlotPoint): PlotPoint => ({ x: px.value(p.x), y: py.value(p.y) })

const colorOf = (s: LineSeries, i: number): string => s.color ?? SERIES_COLORS[i % SERIES_COLORS.length]!
const lines = computed(() =>
  props.series.map((s, i) => ({ id: s.id, color: colorOf(s, i), d: linePath(s.points, placed), stroke: lineStroke(s.style) })),
)
const clipId = `aether-line-plot-${useId()}`

// ── the points that can be read, in the order the keys walk them ──
interface Spot {
  series: LineSeries
  color: string
  index: number
  point: PlotPoint
  at: PlotPoint
}
// A point past a fixed end is cut off with its line, so it is not read either.
const within = (p: PlotPoint): boolean =>
  p.x >= xAxis.value.lo && p.x <= xAxis.value.hi && p.y >= yAxis.value.lo && p.y <= yAxis.value.hi
const spots = computed<Spot[]>(() =>
  props.series.flatMap((s, i) =>
    s.points.flatMap((point, index) =>
      drawable(point) && within(point) ? [{ series: s, color: colorOf(s, i), index, point, at: placed(point) }] : [],
    ),
  ),
)

// ── with `values`: each line's ends and peak, printed in the kit's result figures ──
/* The text beside a printed point goes on the side away from its neighbours on the line, so the line
   does not run through it, unless that side has no room; and it is anchored away from a near edge. */
function beside(own: readonly Spot[], k: number): { x: number; y: number; anchor: 'start' | 'middle' | 'end' } {
  const at = own[k]!.at
  const near = [own[k - 1], own[k + 1]].filter((o): o is Spot => o !== undefined)
  const higher = near.length > 0 && near.reduce((sum, o) => sum + o.at.y, 0) / near.length < at.y
  const below = higher ? height.value - room.value.bottom - at.y > 16 : at.y - room.value.top < 16
  const anchor = at.x - left.value < 40 ? 'start' : width.value - room.value.right - at.x < 40 ? 'end' : 'middle'
  return { x: at.x + (anchor === 'start' ? 5 : anchor === 'end' ? -5 : 0), y: at.y + (below ? 15 : -8), anchor }
}
/* In its box a diagram prints a line's peak alone, its value beside the dot; the place is peakTextPlace's. Its ends are
   printed under the box (ends, below). */
const textPlace = (own: readonly Spot[], k: number): { x: number; y: number; anchor: 'start' | 'middle' | 'end' } =>
  diagram.value ? peakTextPlace(own[k]!.at, width.value, HEAD, height.value) : beside(own, k)
const printed = computed(() =>
  props.values
    ? props.series.flatMap((s) => {
        const own = spots.value.filter((o) => o.series === s)
        const points = own.map((o) => o.point)
        const largest = largestOf(points.map((p) => p.y))
        const places = diagram.value ? [peakPlace(points)].filter((k) => k >= 0) : printedPlaces(points)
        return places.map((k) => ({ o: own[k]!, text: resultText(own[k]!.point.y, largest), ...textPlace(own, k) }))
      })
    : [],
)
/* A diagram also prints each line's two end values under its box: the start's under the left edge, the end's under the
   right, in the same figures as the peak. The peak keeps its place in the box, so an end that is the peak is printed in
   both: once by its dot, and once in the row with the other end. */
const ends = computed(() =>
  diagram.value && props.values
    ? props.series.flatMap((s) => {
        const own = spots.value.filter((o) => o.series === s)
        const largest = largestOf(own.map((o) => o.point.y))
        return own.length > 0 ? [{ id: s.id, first: resultText(own[0]!.point.y, largest), last: resultText(own[own.length - 1]!.point.y, largest) }] : []
      })
    : [],
)
// ── in a diagram: the zero line, and each line's area to it ──
const zeroY = computed(() => py.value(0))
const areas = computed(() => (diagram.value ? props.series.map((s) => ({ id: s.id, d: areaPath(s.points, placed, zeroY.value) })) : []))
const spotOf = (p: PlotPlace | null): number =>
  p === null ? -1 : spots.value.findIndex((o) => o.series.id === p.series && o.index === p.index)

const reading = ref<PlotPlace | null>(null)
function setReading(p: PlotPlace | null): void {
  const now = reading.value
  if (now === p || (now !== null && p !== null && now.series === p.series && now.index === p.index)) return
  reading.value = p
  emit('read', p)
}
const placeOf = (o: Spot): PlotPlace => ({ series: o.series.id, index: o.index })
const read = computed(() => spots.value[spotOf(reading.value)] ?? null)
const marker = computed(() => spots.value[spotOf(props.at)] ?? null)

function pick(): void {
  if (read.value !== null) emit('pick', placeOf(read.value))
}

// ── the playhead: a place along one series, which a person seeks ──
const head = computed(() => {
  const i = props.playheadSeries === undefined ? 0 : props.series.findIndex((s) => s.id === props.playheadSeries)
  const s = props.series[i]
  return s === undefined ? null : { series: s, color: colorOf(s, i) }
})
const seeking = computed(() => head.value !== null && props.playhead !== null && props.playhead !== undefined)
// the points of its series the playhead can stand on, in order: those drawn
const own = computed(() => (head.value === null ? [] : spots.value.filter((o) => o.series.id === head.value!.series.id)))
const stops = computed(() => own.value.map((o) => o.index))
const playheadAt = computed(() => {
  if (!seeking.value) return null
  const p = playheadPoint(props.playhead!, head.value!.series.points)
  return p === null || !within(p) ? null : { point: p, at: placed(p) }
})
function seekTo(k: number | null): void {
  if (k !== null && k !== props.playhead) emit('update:playhead', k)
}

// ── reading by pointer ──
const svg = useTemplateRef<SVGSVGElement>('svg')
/** The spot of `among` nearest the pointer, or null. */
function nearestTo(e: MouseEvent, among: readonly Spot[]): Spot | null | undefined {
  const box = svg.value?.getBoundingClientRect()
  if (!box || box.width === 0) return undefined
  const k = width.value / box.width
  const i = nearestPoint((e.clientX - box.left) * k, (e.clientY - box.top) * k, among.map((o) => o.at))
  return i < 0 ? null : among[i]!
}
function readAt(e: MouseEvent): void {
  const o = nearestTo(e, spots.value)
  if (o !== undefined) setReading(o === null ? null : placeOf(o))
}
// the playhead goes to the point of its own series nearest the pointer
function seekAt(e: MouseEvent): void {
  if (seeking.value) seekTo(nearestTo(e, own.value)?.index ?? null)
}
// A mouse reads by hovering and picks by its click. A finger has no hover and sends no move for a
// tap, and its leave arrives as it lifts, before the click: so a press reads the point under it, the
// click picks it, and a finger that lifts leaves it read. Dragged along the line, once it has gone
// clearly more across than up or down, it scrubs: it reads and picks the point under it as it goes.
// A vertical swipe is the page's scroll (touch-action lets it through) and picks nothing.
// The playhead follows the same gestures: a mouse seeks as its button goes down and as it drags, a
// finger by its tap (the click) and by its scrub. A finger does not seek as it goes down, because a
// press can still turn into the page's scroll.
const SCRUB_PX = 6
let down: { x: number; y: number } | null = null
let scrubbing = false
let dragging = false
function onDown(e: PointerEvent): void {
  readAt(e)
  if (e.pointerType === 'touch') {
    down = { x: e.clientX, y: e.clientY }
    scrubbing = false
  } else if (seeking.value && e.button === 0) {
    dragging = true
    seekAt(e)
    // a drag that leaves the plot keeps seeking until the button comes up; jsdom has no capture
    svg.value?.setPointerCapture?.(e.pointerId)
  }
}
function onMove(e: PointerEvent): void {
  if (e.pointerType !== 'touch') {
    readAt(e)
    if (dragging) seekAt(e)
    return
  }
  if (down === null) return
  const across = Math.abs(e.clientX - down.x)
  if (!scrubbing && (across < SCRUB_PX || across <= Math.abs(e.clientY - down.y))) return
  scrubbing = true
  readAt(e)
  pick()
  seekAt(e)
}
function onUp(): void {
  down = null
  scrubbing = false
  dragging = false
}
function onClick(e: MouseEvent): void {
  pick()
  seekAt(e)
}
function onLeave(e: PointerEvent): void {
  if (e.pointerType !== 'touch') setReading(null)
}

// ── reading by keys: the points in order, series by series ──
// With a playhead, the arrows, Home and End step it along its series, and read the point it lands on.
const STEPS: Record<string, 1 | -1 | 'first' | 'last'> = {
  ArrowRight: 1,
  ArrowUp: 1,
  ArrowLeft: -1,
  ArrowDown: -1,
  Home: 'first',
  End: 'last',
}
function onKey(e: KeyboardEvent): void {
  const to = STEPS[e.key]
  if (seeking.value && to !== undefined) {
    const k = playheadStep(props.playhead!, stops.value, to)
    if (k !== null) {
      seekTo(k)
      setReading({ series: head.value!.series.id, index: k })
    }
    e.preventDefault()
    return
  }
  const list = spots.value
  if (list.length === 0) return
  const now = spotOf(reading.value)
  let next: Spot | null | undefined
  if (e.key === 'ArrowRight' || e.key === 'ArrowUp') next = list[Math.min(list.length - 1, now + 1)]
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') next = list[Math.max(0, now < 0 ? list.length - 1 : now - 1)]
  else if (e.key === 'Home') next = list[0]
  else if (e.key === 'End') next = list[list.length - 1]
  else if (e.key === 'Escape') next = null
  else if (e.key === 'Enter' || e.key === ' ') {
    pick()
    e.preventDefault()
    return
  } else return
  setReading(next ? placeOf(next) : null)
  e.preventDefault()
}

const name = computed(() => props.ariaLabel ?? `${props.y.label} against ${props.x.label}`)
const tip = computed(() => {
  const o = read.value
  if (o === null) return null
  return { o, x: withUnit(o.point.x, props.x.unit), y: withUnit(o.point.y, props.y.unit) }
})
const cell = (v: number): string => (Number.isFinite(v) ? text(v) : props.noValue)
// what a screen reader hears as the slider's value: where the playhead stands, in the axes' words
const headText = computed(() => {
  const o = playheadAt.value
  return o === null ? undefined : `${props.y.label} ${withUnit(o.point.y, props.y.unit)}, ${props.x.label} ${withUnit(o.point.x, props.x.unit)}`
})
</script>

<template>
  <div ref="frame" class="aether-line-plot" data-line-plot>
    <!-- The rule reads role="group" as static. The svg takes the focus, and every pointer action on it
         has a key: the arrows, Home and End read, or step the playhead; Enter and Space pick, Escape
         lets go. With a playhead the svg is a slider, whose value is the playhead's place. -->
    <!-- eslint-disable-next-line vuejs-accessibility/no-static-element-interactions -->
    <svg
      ref="svg"
      class="aether-line-plot__svg"
      :class="{ 'aether-line-plot__svg--seek': seeking }"
      :width="width"
      :height="height"
      :viewBox="`0 0 ${width} ${height}`"
      tabindex="0"
      :role="seeking ? 'slider' : 'group'"
      :aria-label="name"
      :aria-valuemin="seeking ? (stops[0] ?? 0) : undefined"
      :aria-valuemax="seeking ? (stops[stops.length - 1] ?? 0) : undefined"
      :aria-valuenow="seeking ? playhead! : undefined"
      :aria-valuetext="seeking ? headText : undefined"
      @pointerdown="onDown"
      @pointermove="onMove"
      @pointerup="onUp"
      @pointercancel="onUp"
      @pointerleave="onLeave"
      @click="onClick"
      @keydown="onKey"
      @blur="setReading(null)"
    >
      <defs>
        <clipPath :id="clipId">
          <rect :x="left - 3" :y="room.top - 3" :width="width - room.right - left + 6" :height="height - room.bottom - room.top + 6" />
        </clipPath>
        <template v-if="diagram">
          <clipPath :id="`${clipId}-up`"><rect x="0" :y="HEAD" :width="width" :height="Math.max(0, zeroY - HEAD)" /></clipPath>
          <clipPath :id="`${clipId}-down`"><rect x="0" :y="zeroY" :width="width" :height="Math.max(0, height - zeroY)" /></clipPath>
        </template>
      </defs>
      <template v-if="diagram">
        <text class="aether-line-plot__head" x="0" :y="HEAD - 7" data-axis="y">{{ y.label }}</text>
        <text v-if="y.unit" class="aether-line-plot__head-unit" :x="width" :y="HEAD - 7" text-anchor="end">{{ y.unit }}</text>
        <rect class="aether-line-plot__box" x="0.5" :y="HEAD + 0.5" :width="width - 1" :height="height - HEAD - 1" />
        <g v-for="a in areas" :key="`a-${a.id}`" data-area>
          <path class="aether-line-plot__area aether-line-plot__area--positive" :d="a.d" :clip-path="`url(#${clipId}-up)`" />
          <path class="aether-line-plot__area aether-line-plot__area--negative" :d="a.d" :clip-path="`url(#${clipId}-down)`" />
        </g>
        <line class="aether-line-plot__zero-line" :x1="left" :x2="width - room.right" :y1="zeroY" :y2="zeroY" />
      </template>
      <template v-else>
      <g class="aether-line-plot__grid">
        <line
          v-for="t in yAxis.ticks"
          :key="`gy${t}`"
          :x1="left"
          :x2="width - room.right"
          :y1="py(t)"
          :y2="py(t)"
          :class="{ 'aether-line-plot__zero': t === 0 }"
        />
      </g>
      <g class="aether-line-plot__ticks">
        <text v-for="t in yAxis.ticks" :key="`ty${t}`" :x="left - 6" :y="py(t)" text-anchor="end" dominant-baseline="central">
          {{ text(t) }}
        </text>
        <text v-for="t in xAxis.ticks" :key="`tx${t}`" :x="px(t)" :y="height - room.bottom + 15" text-anchor="middle">{{ text(t) }}</text>
      </g>
      <text class="aether-line-plot__title" :x="left" :y="room.top - 9" data-axis="y">{{ title(y) }}</text>
      <text class="aether-line-plot__title" :x="width - room.right" :y="height - 6" text-anchor="end" data-axis="x">{{ title(x) }}</text>
      </template>

      <g v-for="(r, i) in references" :key="`r${i}`" data-reference>
        <template v-if="Number.isFinite(r.y) && r.y >= yAxis.lo && r.y <= yAxis.hi">
          <line class="aether-line-plot__reference" :x1="left" :x2="width - room.right" :y1="py(r.y)" :y2="py(r.y)" />
          <text class="aether-line-plot__reference-label" :x="left + 4" :y="py(r.y) - 4">{{ r.label }}</text>
        </template>
      </g>

      <g :clip-path="`url(#${clipId})`">
        <path
          v-for="l in lines"
          :key="l.id"
          class="aether-line-plot__line"
          :class="{ 'aether-line-plot__line--diagram': diagram }"
          :d="l.d"
          :stroke="l.color"
          v-bind="l.stroke"
          :data-series="l.id"
        />
        <g v-for="(m, i) in marks" :key="`m${i}`" data-mark>
          <template v-if="drawable(m)">
            <circle class="aether-line-plot__mark" :cx="px(m.x)" :cy="py(m.y)" r="3.5" />
            <text class="aether-line-plot__mark-label" :x="px(m.x) + 6" :y="py(m.y) - 6">{{ m.label }}</text>
          </template>
        </g>
      </g>

      <g v-for="v in printed" :key="`v-${v.o.series.id}-${v.o.index}`" data-value>
        <template v-if="diagram">
          <circle class="aether-line-plot__peak" :cx="v.o.at.x" :cy="v.o.at.y" r="3" />
          <text class="aether-line-plot__peak-value" :x="v.x" :y="v.y" :text-anchor="v.anchor">{{ v.text }}</text>
        </template>
        <template v-else>
          <circle class="aether-line-plot__value-dot" :cx="v.o.at.x" :cy="v.o.at.y" r="2.5" :fill="v.o.color" />
          <text class="aether-line-plot__value" :x="v.x" :y="v.y" :text-anchor="v.anchor">{{ v.text }}</text>
        </template>
      </g>
      <circle v-if="marker" class="aether-line-plot__dot" :cx="marker.at.x" :cy="marker.at.y" r="4.5" :fill="marker.color" data-marker />
      <g v-if="playheadAt" class="aether-line-plot__playhead" data-playhead>
        <line :x1="playheadAt.at.x" :x2="playheadAt.at.x" :y1="room.top" :y2="height - room.bottom" />
        <circle :cx="playheadAt.at.x" :cy="playheadAt.at.y" r="6" :stroke="head!.color" />
      </g>
      <g v-if="read" class="aether-line-plot__read" data-read>
        <line :x1="read.at.x" :x2="read.at.x" :y1="room.top" :y2="height - room.bottom" />
        <circle class="aether-line-plot__dot" :cx="read.at.x" :cy="read.at.y" r="4.5" :fill="read.color" />
      </g>
    </svg>
    <!-- Hidden from a screen reader, which reads every value in the table below. -->
    <div v-for="e in ends" :key="`e-${e.id}`" class="aether-line-plot__ends" aria-hidden="true" data-ends>
      <span>{{ e.first }}</span><span>{{ e.last }}</span>
    </div>
    <div
      v-if="tip"
      class="aether-line-plot__tip"
      :class="{ 'aether-line-plot__tip--left': tip.o.at.x > width / 2 }"
      :style="{ left: `${tip.o.at.x}px`, top: `${tip.o.at.y}px` }"
      data-tip
    >
      <slot name="tip" :series="tip.o.series" :index="tip.o.index" :point="tip.o.point" :x="tip.x" :y="tip.y">
        <span class="aether-line-plot__dim">{{ tip.o.series.label }}</span>
        <span>{{ y.label }} {{ tip.y }}</span>
        <span>{{ x.label }} {{ tip.x }}</span>
      </slot>
    </div>
    <table class="aether-line-plot__sr" data-table>
      <caption>
        {{ name }}
      </caption>
      <thead>
        <tr>
          <td />
          <th scope="col">{{ title(x) }}</th>
          <th scope="col">{{ title(y) }}</th>
        </tr>
      </thead>
      <tbody>
        <template v-for="s in series" :key="s.id">
          <tr v-for="(p, i) in s.points" :key="`${s.id}-${i}`">
            <th scope="row">{{ s.label }}</th>
            <td>{{ cell(p.x) }}</td>
            <td>{{ cell(p.y) }}</td>
          </tr>
        </template>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.aether-line-plot {
  position: relative;
  width: 100%;
  min-width: 0;
}
.aether-line-plot__svg {
  display: block;
  max-width: 100%;
  overflow: visible;
  /* a finger over the plot still scrolls the page up and down */
  touch-action: pan-y;
  font-size: var(--aether-text-sm);
  border-radius: 4px;
}
/* a playhead is pressed and dragged, so the plot shows the hand every pressable part shows */
.aether-line-plot__svg--seek {
  cursor: pointer;
}
.aether-line-plot__svg:focus-visible {
  outline: 2px solid var(--aether-cool);
  outline-offset: 2px;
}
/* one hairline a tick, with the zero line a step stronger: the picture is the lines */
.aether-line-plot__grid line {
  stroke: var(--aether-line);
  stroke-width: 1;
}
.aether-line-plot__grid .aether-line-plot__zero {
  stroke: var(--aether-line-strong);
}
.aether-line-plot__ticks text {
  fill: var(--aether-faint);
  font-variant-numeric: tabular-nums;
}
.aether-line-plot__title {
  fill: var(--aether-ink-soft);
}
/* the stroke itself, width, dash and cap, is lineStroke's, shared with Legend's line samples */
.aether-line-plot__line {
  fill: none;
  stroke-linejoin: round;
}
.aether-line-plot__reference {
  stroke: var(--aether-ink-soft);
  stroke-opacity: 0.7;
  stroke-width: 1;
  stroke-dasharray: 2 3;
}
.aether-line-plot__reference-label,
.aether-line-plot__mark-label {
  fill: var(--aether-ink-soft);
}
.aether-line-plot__mark {
  fill: var(--aether-ink-soft);
  stroke: var(--aether-surface);
  stroke-width: 1.5;
}
/* A printed value, in ink over a halo of the ground, so a line or a grid line under it does not cut it. */
.aether-line-plot__value {
  fill: var(--aether-ink);
  font-family: var(--aether-font-mono);
  font-size: var(--aether-text-sm);
  font-weight: var(--aether-weight-strong);
  font-variant-numeric: tabular-nums;
  paint-order: stroke;
  stroke: var(--aether-surface);
  stroke-width: 3px;
  stroke-linejoin: round;
}
.aether-line-plot__value-dot {
  stroke: var(--aether-surface);
  stroke-width: 1.5;
}
/* the dot carries a ring of the ground, so it reads where it lies on its line */
.aether-line-plot__dot {
  stroke: var(--aether-surface);
  stroke-width: 2;
}
/* The playhead: a rule across the plot in the accent and a ring on the line in the series' colour,
   hollow so it is told apart from the read dot and the app's marker, both filled. */
.aether-line-plot__playhead line {
  stroke: var(--aether-cool);
  stroke-width: 1.5;
}
.aether-line-plot__playhead circle {
  fill: var(--aether-surface);
  stroke-width: 2.5;
}
.aether-line-plot__read line {
  stroke: var(--aether-line-strong);
  stroke-width: 1;
}
.aether-line-plot__tip {
  position: absolute;
  display: flex;
  flex-direction: column;
  padding: 4px 8px;
  border: 1px solid var(--aether-line-strong);
  border-radius: var(--aether-radius-small);
  background: var(--aether-surface);
  color: var(--aether-ink);
  font-family: var(--aether-font-mono);
  font-size: var(--aether-text-sm);
  line-height: 1.35;
  white-space: nowrap;
  pointer-events: none;
  transform: translate(10px, -110%);
}
.aether-line-plot__tip--left {
  transform: translate(calc(-100% - 10px), -110%);
}
.aether-line-plot__dim {
  color: var(--aether-faint);
}
/* The diagram variant: the label and unit above the box, the box in a field's colours and corner, the area to the
   zero line in the tint of its sign, the line in ink, the peak's dot in the peak tone and its value beside it in the strong weight. */
.aether-line-plot__head {
  fill: var(--aether-ink);
  font-size: var(--aether-control-font-size);
  font-weight: var(--aether-weight-strong);
}
.aether-line-plot__head-unit {
  fill: var(--aether-ink-soft);
}
.aether-line-plot__box {
  fill: var(--aether-surface);
  stroke: var(--aether-line-strong);
  stroke-width: 1;
  rx: var(--aether-radius-small);
}
.aether-line-plot__area--positive {
  fill: var(--aether-plot-positive);
  fill-opacity: 0.45;
}
.aether-line-plot__area--negative {
  fill: var(--aether-plot-negative);
  fill-opacity: 0.35;
}
.aether-line-plot__zero-line {
  stroke: var(--aether-faint);
  stroke-opacity: 0.6;
  stroke-width: 0.8;
}
.aether-line-plot__line--diagram {
  stroke: var(--aether-ink);
  stroke-width: 1.4;
}
.aether-line-plot__peak {
  fill: var(--aether-plot-peak);
}
.aether-line-plot__peak-value {
  fill: var(--aether-ink);
  font-family: var(--aether-font-mono);
  font-size: var(--aether-text-sm);
  font-weight: var(--aether-weight-strong);
  font-variant-numeric: tabular-nums;
}
/* A diagram's end values, each under its end of the box, in the soft ink of the unit above it. */
.aether-line-plot__ends {
  display: flex;
  justify-content: space-between;
  margin-top: 2px;
  color: var(--aether-ink-soft);
  font-family: var(--aether-font-mono);
  font-size: var(--aether-text-sm);
  line-height: 1.4;
  font-variant-numeric: tabular-nums;
}
/* Visually hidden, and still read. Display none would take it out of the accessibility tree. */
.aether-line-plot__sr {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0 0 0 0);
  clip-path: inset(50%);
  white-space: nowrap;
  border: 0;
}
</style>
