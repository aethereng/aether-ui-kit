<script setup lang="ts">
/* A point in the CALLER's SVG drawing that a person moves by pointer and by the arrow keys.
 *
 * IT DRAWS A <g>, NOT AN <svg>: the caller places it inside its own drawing, in that drawing's user
 * units, so the point sits on the caller's lines and axes and moves with its transforms.
 *
 * CONTROLLED, ONE EMIT. `x` and `y` are the caller's; a drag or a key proposes a position, the
 * caller's `constrain` shapes it (a box, one axis, a grid, an arc), and `move` carries the result.
 * The caller places the point; nothing here moves on its own.
 *
 * THE SCREEN'S DIRECTIONS. ArrowUp moves the point up on screen, also in a drawing whose y runs up:
 * the drawing's screen matrix is read at the key press and its flips applied.
 *
 * ONE LAYOUT READ PER DRAG. The screen matrix is read once at pointerdown and its inverse kept; each
 * move maps the pointer through it, with no read of the page's layout.
 *
 * The matrix read is the parent's, the coordinate system `x` and `y` are in, so a point inside a
 * transformed group of the drawing maps through that group's transform too. */
import { ref, useTemplateRef } from 'vue'
import { invert, keyProposal, screenToUser, type Matrix, type Point } from '../core/movablePoint'
import type { MovablePointProps } from '../core/types'

const props = withDefaults(defineProps<MovablePointProps>(), {
  roledescription: 'movable point',
  step: 1,
  shiftStep: undefined,
  constrain: (x: number, y: number) => ({ x, y }),
  r: 7,
  hit: 22,
  disabled: false,
})

const emit = defineEmits<{ move: [x: number, y: number] }>()

const root = useTemplateRef<SVGGElement>('root')

/** The screen matrix of the coordinate system the point is drawn in: its parent's, or the drawing's. */
function screenMatrix(): Matrix | null {
  const g = root.value
  if (!g) return null
  const parent = g.parentNode
  const holder = parent instanceof SVGGraphicsElement ? parent : g.ownerSVGElement
  return holder?.getScreenCTM() ?? null
}

/** Shapes a proposed position by the caller's constraint and emits it, when it moves the point. */
function propose(x: number, y: number) {
  const from = { x: props.x, y: props.y }
  const to = props.constrain(x, y, from)
  if (to.x === from.x && to.y === from.y) return
  emit('move', to.x, to.y)
}

/* ---- pointer ---- */
type Drag = { pointerId: number; inverse: Matrix; offset: Point }
let drag: Drag | null = null
const dragging = ref(false)

function onPointerDown(e: PointerEvent) {
  // a second press, with the drag held or after one that never ended, starts the drag over from it
  if (props.disabled) return
  if (e.pointerType !== 'touch' && e.button !== 0) return
  const g = root.value
  const screen = screenMatrix()
  const inverse = screen && invert(screen)
  if (!g || !inverse) return
  e.preventDefault()
  g.focus({ preventScroll: true })
  try {
    g.setPointerCapture(e.pointerId)
  } catch {
    // a pointer the browser no longer tracks: the drag still follows moves over the point
  }
  const at = screenToUser(inverse, e.clientX, e.clientY)
  drag = { pointerId: e.pointerId, inverse, offset: { x: props.x - at.x, y: props.y - at.y } }
  dragging.value = true
}

function onPointerMove(e: PointerEvent) {
  if (!drag || e.pointerId !== drag.pointerId) return
  const at = screenToUser(drag.inverse, e.clientX, e.clientY)
  propose(at.x + drag.offset.x, at.y + drag.offset.y)
}

function onPointerEnd(e: PointerEvent) {
  if (!drag || e.pointerId !== drag.pointerId) return
  drag = null
  dragging.value = false
}

/* ---- keys ---- */
function onKeydown(e: KeyboardEvent) {
  if (props.disabled || e.altKey || e.ctrlKey || e.metaKey) return
  const step = e.shiftKey && props.shiftStep !== undefined ? props.shiftStep : props.step
  const to = keyProposal(e.key, { x: props.x, y: props.y }, step, screenMatrix())
  if (!to) return
  e.preventDefault()
  propose(to.x, to.y)
}
</script>

<template>
  <g
    ref="root"
    class="aether-movable-point"
    :class="{ 'aether-movable-point--disabled': disabled, 'aether-movable-point--dragging': dragging }"
    role="button"
    :aria-roledescription="roledescription"
    :aria-label="label"
    :aria-disabled="disabled ? 'true' : undefined"
    :tabindex="disabled ? undefined : 0"
    :transform="`translate(${x} ${y})`"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="onPointerEnd"
    @pointercancel="onPointerEnd"
    @lostpointercapture="onPointerEnd"
    @keydown="onKeydown"
  >
    <circle class="aether-movable-point__hit" :r="hit" />
    <circle class="aether-movable-point__ring" :r="r + 4" />
    <circle class="aether-movable-point__dot" :r="r" />
  </g>
</template>

<style scoped>
/* The default ink at no specificity, so a caller's class or style on the point sets its colour. */
:where(.aether-movable-point) {
  color: var(--aether-ink);
}
/* The ring replaces the outline; touch-action none, so a drag on a touch screen moves the point
   and not the page. */
.aether-movable-point {
  outline: none;
  cursor: grab;
  touch-action: none;
}
.aether-movable-point--dragging {
  cursor: grabbing;
}
.aether-movable-point--disabled {
  opacity: 0.55;
  cursor: default;
}
.aether-movable-point__hit {
  fill: transparent;
}
.aether-movable-point__ring {
  display: none;
  fill: none;
  stroke: var(--aether-cool);
  stroke-width: 2;
}
.aether-movable-point:focus-visible .aether-movable-point__ring {
  display: inline;
}
/* The surface's stroke round the dot, so it reads where it sits on a line. */
.aether-movable-point__dot {
  fill: currentColor;
  stroke: var(--aether-surface);
  stroke-width: 2;
}
</style>
