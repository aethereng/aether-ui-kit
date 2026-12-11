<script setup lang="ts">
/* THIS FILE IS THE EXAMPLE: rendered as the demo and sliced for the Template/Script tabs. */
import { computed, ref } from 'vue'
import MovablePoint from '@aether/ui-kit/controls/movable-point'

/* Each drawing is the page's own <svg>; the point is placed in it and the page's constraint shapes
   every position the pointer or a key proposes. The point moves when the page moves it. */
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const ticks = (from: number, to: number, by: number) =>
  Array.from({ length: Math.floor((to - from) / by) + 1 }, (_, i) => from + i * by)

/* In a box: both axes clamped. Shift+arrow moves by 1, finer than the step of 10. */
const box = ref({ x: 120, y: 80 })
const inBox = (x: number, y: number) => ({ x: clamp(x, 40, 260), y: clamp(y, 30, 130) })

/* On one axis: y stays on the line, x is clamped to it. */
const along = ref(150)
const onAxis = (x: number) => ({ x: clamp(x, 20, 280), y: 80 })

/* On a grid of 20: a position is rounded to the nearest crossing. Shift+arrow moves by 60, coarser. */
const grid = ref({ x: 140, y: 80 })
const onGrid = (x: number, y: number) => ({
  x: clamp(Math.round(x / 20) * 20, 20, 280),
  y: clamp(Math.round(y / 20) * 20, 20, 140),
})

/* On an arc: projected onto a circle of radius 60 round (150, 130), its angle held to 0..180 degrees. */
const C = { x: 150, y: 130 }
const R = 60
const angle = ref(90)
const atAngle = (deg: number) => ({
  x: C.x + R * Math.cos((deg * Math.PI) / 180),
  y: C.y - R * Math.sin((deg * Math.PI) / 180),
})
const angleOf = (x: number, y: number) => {
  const deg = (Math.atan2(C.y - y, x - C.x) * 180) / Math.PI
  // below the centre: to the nearer end of the arc
  return deg >= 0 ? deg : deg < -90 ? 180 : 0
}
const onArc = (x: number, y: number) => atAngle(angleOf(x, y))
const arcPoint = computed(() => atAngle(angle.value))
const arcPath = `M ${C.x + R} ${C.y} A ${R} ${R} 0 0 0 ${C.x - R} ${C.y}`
</script>

<template>
  <div class="g-ex g-ex--full">
    <div class="g-mp-row">
      <div class="g-mp-cell">
        <span class="g-variant">In a box; Shift+arrow moves by 1</span>
        <svg class="g-mp" viewBox="0 0 300 160" width="300" height="160">
          <line
            v-for="x in ticks(40, 260, 20)"
            :key="'x' + x"
            class="g-mp-grid"
            :x1="x"
            :x2="x"
            y1="30"
            y2="130"
          />
          <line
            v-for="y in ticks(30, 130, 20)"
            :key="'y' + y"
            class="g-mp-grid"
            x1="40"
            x2="260"
            :y1="y"
            :y2="y"
          />
          <rect class="g-mp-axis" x="40" y="30" width="220" height="100" />
          <MovablePoint
            :x="box.x"
            :y="box.y"
            :label="`Point at x ${box.x}, y ${box.y}`"
            :step="10"
            :shift-step="1"
            :constrain="inBox"
            @move="(x, y) => (box = { x: Math.round(x), y: Math.round(y) })"
          />
        </svg>
      </div>

      <div class="g-mp-cell">
        <span class="g-variant">On one axis</span>
        <svg class="g-mp" viewBox="0 0 300 160" width="300" height="160">
          <line class="g-mp-axis" x1="20" x2="280" y1="80" y2="80" />
          <line
            v-for="x in ticks(20, 280, 20)"
            :key="x"
            class="g-mp-axis"
            :x1="x"
            :x2="x"
            y1="76"
            y2="84"
          />
          <MovablePoint
            :x="along"
            :y="80"
            :label="`Offset at ${along}`"
            :step="10"
            :constrain="onAxis"
            @move="(x) => (along = Math.round(x))"
          />
        </svg>
      </div>

      <div class="g-mp-cell">
        <span class="g-variant">On a grid of 20; Shift+arrow moves by 60</span>
        <svg class="g-mp" viewBox="0 0 300 160" width="300" height="160">
          <line
            v-for="x in ticks(20, 280, 20)"
            :key="'x' + x"
            class="g-mp-grid"
            :x1="x"
            :x2="x"
            y1="20"
            y2="140"
          />
          <line
            v-for="y in ticks(20, 140, 20)"
            :key="'y' + y"
            class="g-mp-grid"
            x1="20"
            x2="280"
            :y1="y"
            :y2="y"
          />
          <MovablePoint
            :x="grid.x"
            :y="grid.y"
            :label="`Node at column ${grid.x / 20}, row ${grid.y / 20}`"
            :step="20"
            :shift-step="60"
            :constrain="onGrid"
            @move="(x, y) => (grid = { x, y })"
          />
        </svg>
      </div>

      <div class="g-mp-cell">
        <span class="g-variant">On an arc, from 0 to 180 degrees</span>
        <svg class="g-mp" viewBox="0 0 300 160" width="300" height="160">
          <line class="g-mp-axis" x1="60" x2="240" :y1="C.y" :y2="C.y" />
          <path class="g-mp-axis" :d="arcPath" fill="none" />
          <MovablePoint
            :x="arcPoint.x"
            :y="arcPoint.y"
            :label="`Angle at ${Math.round(angle)} degrees`"
            :step="10"
            :constrain="onArc"
            @move="(x, y) => (angle = angleOf(x, y))"
          />
        </svg>
      </div>
    </div>

    <code class="g-ex-state"
      >box = ({{ box.x }}, {{ box.y }}) · axis = {{ along }} · grid = ({{ grid.x }}, {{ grid.y }}) ·
      arc = {{ Math.round(angle) }}°</code
    >
  </div>
</template>

<style scoped>
.g-mp-row {
  display: flex;
  flex-wrap: wrap;
  gap: 16px 24px;
}
.g-mp-cell {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.g-mp {
  max-width: 100%;
  height: auto;
  background: var(--aether-surface);
  border: 1px solid var(--aether-line);
  border-radius: 6px;
}
.g-mp-grid {
  stroke: var(--aether-line);
  stroke-width: 1;
}
.g-mp-axis {
  fill: none;
  stroke: var(--aether-ink-soft);
  stroke-width: 1.5;
}
</style>
