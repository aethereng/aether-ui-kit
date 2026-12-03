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
 * SIZE. It fills its holder's width and redraws when that changes. Its height is `height`, or the
 * width over `aspect`. Text keeps the kit's small size at any width. It animates nothing.
 *
 * A screen reader gets the name, then a table of every point. */
import { computed, onBeforeUnmount, onMounted, ref, useId, useTemplateRef } from 'vue'
import { axisOf, drawable, linePath, lineStroke, nearestPoint, scaleOf, SERIES_COLORS, tickText } from '../core/plot'
import type { LinePlotProps, LineSeries, PlotPlace, PlotPoint } from '../core/plot'

const props = withDefaults(defineProps<LinePlotProps>(), {
  marks: () => [],
  references: () => [],
  format: undefined,
  height: undefined,
  aspect: 1.6,
  at: null,
  ariaLabel: undefined,
  noValue: 'no value',
})
const emit = defineEmits<{
  /** The point read, by pointer, finger or key, or null when none is. */
  read: [place: PlotPlace | null]
  /** The point picked: a click, a finger's scrub, or Enter or Space. */
  pick: [place: PlotPlace]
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
const height = computed(() =>
  props.height !== undefined && props.height > 0 ? props.height : Math.round(width.value / (props.aspect > 0 ? props.aspect : 1.6)),
)

// ── axes and scales ──
const TOP = 22
const BOTTOM = 40
const RIGHT = 16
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
  const target = Math.max(2, Math.round((height.value - TOP - BOTTOM) / 48))
  return axisOf(lo, hi, { target, zero: props.y.zero, range: props.y.range })
})
// room at the left for the longest tick of the y axis, in the kit's small figures
const left = computed(() => 12 + 6.5 * Math.max(1, ...yAxis.value.ticks.map((t) => text(t).length)))
const xAxis = computed(() => {
  const [lo, hi] = extent(drawnPoints.value.map((p) => p.x))
  const target = Math.max(2, Math.round((width.value - left.value - RIGHT) / 90))
  return axisOf(lo, hi, { target, zero: props.x.zero, range: props.x.range })
})
const px = computed(() => scaleOf(xAxis.value, left.value, width.value - RIGHT))
const py = computed(() => scaleOf(yAxis.value, height.value - BOTTOM, TOP))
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

// ── reading by pointer ──
const svg = useTemplateRef<SVGSVGElement>('svg')
function readAt(e: MouseEvent): void {
  const box = svg.value?.getBoundingClientRect()
  if (!box || box.width === 0) return
  const k = width.value / box.width
  const i = nearestPoint((e.clientX - box.left) * k, (e.clientY - box.top) * k, spots.value.map((o) => o.at))
  setReading(i < 0 ? null : placeOf(spots.value[i]!))
}
// A mouse reads by hovering and picks by its click. A finger has no hover and sends no move for a
// tap, and its leave arrives as it lifts, before the click: so a press reads the point under it, the
// click picks it, and a finger that lifts leaves it read. Dragged along the line, once it has gone
// clearly more across than up or down, it scrubs: it reads and picks the point under it as it goes.
// A vertical swipe is the page's scroll (touch-action lets it through) and picks nothing.
const SCRUB_PX = 6
let down: { x: number; y: number } | null = null
let scrubbing = false
function onDown(e: PointerEvent): void {
  readAt(e)
  if (e.pointerType === 'touch') {
    down = { x: e.clientX, y: e.clientY }
    scrubbing = false
  }
}
function onMove(e: PointerEvent): void {
  if (e.pointerType !== 'touch') {
    readAt(e)
    return
  }
  if (down === null) return
  const across = Math.abs(e.clientX - down.x)
  if (!scrubbing && (across < SCRUB_PX || across <= Math.abs(e.clientY - down.y))) return
  scrubbing = true
  readAt(e)
  pick()
}
function onUp(): void {
  down = null
  scrubbing = false
}
function onLeave(e: PointerEvent): void {
  if (e.pointerType !== 'touch') setReading(null)
}

// ── reading by keys: the points in order, series by series ──
function onKey(e: KeyboardEvent): void {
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
</script>

<template>
  <div ref="frame" class="aether-line-plot" data-line-plot>
    <!-- The rule reads role="group" as static. The svg takes the focus, and every pointer action on it
         has a key: the arrows, Home and End read, Enter and Space pick, Escape lets go. -->
    <!-- eslint-disable-next-line vuejs-accessibility/no-static-element-interactions -->
    <svg
      ref="svg"
      class="aether-line-plot__svg"
      :width="width"
      :height="height"
      :viewBox="`0 0 ${width} ${height}`"
      tabindex="0"
      role="group"
      :aria-label="name"
      @pointerdown="onDown"
      @pointermove="onMove"
      @pointerup="onUp"
      @pointercancel="onUp"
      @pointerleave="onLeave"
      @click="pick"
      @keydown="onKey"
      @blur="setReading(null)"
    >
      <defs>
        <clipPath :id="clipId">
          <rect :x="left - 3" :y="TOP - 3" :width="width - RIGHT - left + 6" :height="height - BOTTOM - TOP + 6" />
        </clipPath>
      </defs>
      <g class="aether-line-plot__grid">
        <line
          v-for="t in yAxis.ticks"
          :key="`gy${t}`"
          :x1="left"
          :x2="width - RIGHT"
          :y1="py(t)"
          :y2="py(t)"
          :class="{ 'aether-line-plot__zero': t === 0 }"
        />
      </g>
      <g class="aether-line-plot__ticks">
        <text v-for="t in yAxis.ticks" :key="`ty${t}`" :x="left - 6" :y="py(t)" text-anchor="end" dominant-baseline="central">
          {{ text(t) }}
        </text>
        <text v-for="t in xAxis.ticks" :key="`tx${t}`" :x="px(t)" :y="height - BOTTOM + 15" text-anchor="middle">{{ text(t) }}</text>
      </g>
      <text class="aether-line-plot__title" :x="left" :y="TOP - 9" data-axis="y">{{ title(y) }}</text>
      <text class="aether-line-plot__title" :x="width - RIGHT" :y="height - 6" text-anchor="end" data-axis="x">{{ title(x) }}</text>

      <g v-for="(r, i) in references" :key="`r${i}`" data-reference>
        <template v-if="Number.isFinite(r.y) && r.y >= yAxis.lo && r.y <= yAxis.hi">
          <line class="aether-line-plot__reference" :x1="left" :x2="width - RIGHT" :y1="py(r.y)" :y2="py(r.y)" />
          <text class="aether-line-plot__reference-label" :x="left + 4" :y="py(r.y) - 4">{{ r.label }}</text>
        </template>
      </g>

      <g :clip-path="`url(#${clipId})`">
        <path
          v-for="l in lines"
          :key="l.id"
          class="aether-line-plot__line"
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

      <circle v-if="marker" class="aether-line-plot__dot" :cx="marker.at.x" :cy="marker.at.y" r="4.5" :fill="marker.color" data-marker />
      <g v-if="read" class="aether-line-plot__read" data-read>
        <line :x1="read.at.x" :x2="read.at.x" :y1="TOP" :y2="height - BOTTOM" />
        <circle class="aether-line-plot__dot" :cx="read.at.x" :cy="read.at.y" r="4.5" :fill="read.color" />
      </g>
    </svg>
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
/* the dot carries a ring of the ground, so it reads where it lies on its line */
.aether-line-plot__dot {
  stroke: var(--aether-surface);
  stroke-width: 2;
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
  border-radius: 6px;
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
