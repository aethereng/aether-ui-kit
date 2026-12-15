<script setup lang="ts">
/* A pane beside the main area that changes form with the window: a column from 1280 px, a panel that pushes
 * its neighbour from 768 px, and below that a sheet over the holder's foot with three heights. The rules (the
 * breakpoints, the keys, the nearest height) are in ../core/sidePane; this listens to the window and the handle.
 *
 * IT PUSHES BY TAKING ROOM. The pane is a flex item: the host puts it beside its main area in a flex row, and
 * at column and panel width it takes its width there, so the main area narrows instead of being covered. A
 * panel takes its width as it starts to come out and gives it back as it finishes going in, so the main area
 * changes width once each way; its body slides across that width by a transform. At sheet width it stands over
 * the foot of the nearest positioned holder, so the host's row is `position: relative`. `--aether-side-pane-width` (340px) sets the
 * column and the panel; `--aether-side-pane-peek` (56px) the sheet's strip.
 *
 * WHAT EACH FORM OBEYS. A column always shows. A panel shows while `open`; Escape inside it asks to close
 * it, and focus that was inside goes back to what had it when the panel came out. A sheet always shows its
 * peek, the `peek` slot under the handle; at half and full the default slot shows under it. The handle is
 * the window splitter pattern: a focusable separator whose value is the height, read out by its name in
 * `heightNames`. Up and Down, Home and End, Enter and Space move it; a drag follows the pointer and settles
 * at the nearest height; a tap steps up. Escape inside a sheet that is up brings it down to its peek.
 *
 * The pane draws no close button: a panel's way back in is the host's (a Tabs strip's #end, the button that
 * brought it out), given `close` in the slot. `form` is emitted at mount and at each change, for a host
 * that lays out round the pane, such as a bar that opens the panel. */
import { computed, onBeforeUnmount, onMounted, ref, useId, useTemplateRef, watch } from 'vue'
import { heightForKey, nearestHeight, paneForm, SHEET_HEIGHTS, type SheetHeight, type SidePaneForm } from '../core/sidePane'
import type { SidePaneProps } from '../core/types'
import SheetGrab from './SheetGrab.vue'

const props = withDefaults(defineProps<SidePaneProps>(), {
  side: 'end',
  open: false,
  height: 'peek',
  heightNames: () => ({ peek: 'Peek', half: 'Half', full: 'Full' }),
  handleLabel: undefined,
})
const emit = defineEmits<{ 'update:open': [open: boolean]; 'update:height': [height: SheetHeight]; form: [form: SidePaneForm] }>()
defineSlots<{
  /** The pane's content: in the column, the panel, and the sheet at half and full. */
  default?: (props: { form: SidePaneForm; height: SheetHeight; close: () => void }) => unknown
  /** One line under the sheet's handle, shown at every height: the selection and its peak. */
  peek?: () => unknown
}>()

const uid = useId()
const root = useTemplateRef<HTMLElement>('root')
const grab = useTemplateRef<InstanceType<typeof SheetGrab>>('grab')
const form = ref<SidePaneForm>(paneForm(typeof window === 'undefined' ? 0 : window.innerWidth))
const index = computed(() => SHEET_HEIGHTS.indexOf(props.height))

function readForm() {
  const next = paneForm(window.innerWidth)
  if (next !== form.value) emit('form', (form.value = next))
}
/* Escape is taken as it bubbles from a control inside the pane, by a listener on the pane: the pane is a landmark
   and never focused itself, and a handler in the template would sit on its root next to a lint exemption. */
onMounted(() => {
  window.addEventListener('resize', readForm)
  root.value?.addEventListener('keydown', onEscape)
  emit('form', form.value)
})
onBeforeUnmount(() => {
  window.removeEventListener('resize', readForm)
  root.value?.removeEventListener('keydown', onEscape)
})

function close() {
  emit('update:open', false)
}

/* The panel hands focus back to what had it when it came out, if focus was inside it as it goes in. The watcher
   runs before the DOM updates, so the pane still holds the focus it is about to hide. */
let opener: HTMLElement | null = null
watch(
  () => props.open,
  (open) => {
    if (open) opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    else if (root.value?.contains(document.activeElement) && opener?.isConnected) opener.focus()
  },
)

function onEscape(e: KeyboardEvent) {
  if (e.key !== 'Escape') return
  if (form.value === 'panel' && props.open) close()
  else if (form.value === 'sheet' && props.height !== 'peek') {
    emit('update:height', 'peek')
    ;(grab.value?.$el as HTMLElement | undefined)?.focus()
  } else return
  e.stopPropagation()
}

function onHandleKey(e: KeyboardEvent) {
  const next = heightForKey(props.height, e.key)
  if (next === null) return
  e.preventDefault()
  if (next !== props.height) emit('update:height', next)
}

/* A drag sizes the sheet in pixels while it lasts, then settles at the nearest height; a tap steps up. The handle
   (SheetGrab) tells a drag from a tap. The sizes are read as the drag starts: the peek from its custom property, half
   and full from the holder the sheet stands in. */
const dragged = ref<number | null>(null)
let drag: { from: number; sizes: Record<SheetHeight, number> } | null = null

function sizes(el: HTMLElement): Record<SheetHeight, number> {
  const full = (el.offsetParent as HTMLElement | null)?.clientHeight ?? window.innerHeight
  const peek = parseFloat(getComputedStyle(el).getPropertyValue('--aether-side-pane-peek')) || 56
  return { peek, half: full / 2, full }
}
function onMove(down: number) {
  if (!root.value) return
  drag ??= { from: root.value.offsetHeight, sizes: sizes(root.value) }
  dragged.value = Math.min(drag.sizes.full, Math.max(drag.sizes.peek, drag.from - down))
}
function onUp(down: number | null) {
  const size = dragged.value
  const at = drag?.sizes
  drag = null
  dragged.value = null
  const next = down === null || size === null || !at ? heightForKey(props.height, 'Enter')! : nearestHeight(size, at)
  if (next !== props.height) emit('update:height', next)
}
function onCancel() {
  drag = null
  dragged.value = null
}
</script>

<template>
  <aside
    ref="root"
    class="aether-side-pane"
    :class="[
      `aether-side-pane--${form}`,
      `aether-side-pane--${side}`,
      { 'aether-side-pane--open': form !== 'panel' || open, 'aether-side-pane--dragging': dragged !== null },
    ]"
    :style="dragged === null ? undefined : { height: `${dragged}px` }"
    :aria-label="label"
    :data-form="form"
    :data-height="form === 'sheet' ? height : undefined"
  >
    <template v-if="form === 'sheet'">
      <!-- A focusable separator with a value is a widget in ARIA, the window splitter. Its keys and its drag are the
           ones that pattern names; the strip and its bar are the sheet handle Dialog's sheet draws too. -->
      <SheetGrab
        ref="grab"
        class="aether-side-pane__grab"
        role="separator"
        tabindex="0"
        aria-orientation="horizontal"
        :aria-label="handleLabel ?? `${label} height`"
        aria-valuemin="0"
        aria-valuemax="2"
        :aria-valuenow="index"
        :aria-valuetext="heightNames[height]"
        :aria-controls="`${uid}-body`"
        @keydown="onHandleKey"
        @move="onMove"
        @release="onUp"
        @cancel="onCancel"
      />
      <div v-if="$slots.peek" class="aether-side-pane__peek"><slot name="peek" /></div>
    </template>
    <div :id="`${uid}-body`" class="aether-side-pane__body"><slot :form="form" :height="height" :close="close" /></div>
  </aside>
</template>

<style scoped>
.aether-side-pane {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
  background: var(--aether-surface);
  color: var(--aether-ink);
}
.aether-side-pane__body {
  flex: 1 1 auto;
  min-height: 0;
  overflow: auto;
}

/* A column and a panel take their width in the host's row, with a rule on the side that faces the main area, drawn
   by a column itself and by a panel's body. */
.aether-side-pane--column,
.aether-side-pane--panel {
  flex: none;
  width: var(--aether-side-pane-width, 340px);
}
.aether-side-pane--column,
.aether-side-pane--panel .aether-side-pane__body {
  border-inline-start: 1px solid var(--aether-line);
}
.aether-side-pane--start.aether-side-pane--column,
.aether-side-pane--start.aether-side-pane--panel .aether-side-pane__body {
  border-inline-start: 0;
  border-inline-end: 1px solid var(--aether-line);
}
/* A panel is the room in the row; its body is the surface that slides across it, clipped by the room, and keeps one
   width so nothing in it reflows. A panel that is in takes no room and cannot be reached, its body moved out past
   the edge it slides from. */
.aether-side-pane--panel {
  background: none;
}
.aether-side-pane--panel .aether-side-pane__body {
  box-sizing: border-box;
  width: var(--aether-side-pane-width, 340px);
  background: var(--aether-surface);
}
.aether-side-pane--panel:not(.aether-side-pane--open) {
  width: 0;
  visibility: hidden;
}
.aether-side-pane--panel:not(.aether-side-pane--open) .aether-side-pane__body {
  transform: translateX(100%);
}
.aether-side-pane--panel.aether-side-pane--start:not(.aether-side-pane--open) .aether-side-pane__body {
  transform: translateX(-100%);
}

/* A sheet over the holder's foot, its top corners at the surface radius; full takes the whole holder, square. */
.aether-side-pane--sheet {
  position: absolute;
  inset-inline: 0;
  bottom: 0;
  z-index: var(--aether-side-pane-layer, 2);
  height: var(--aether-side-pane-peek, 56px);
  border-top: 1px solid var(--aether-line);
  border-radius: var(--aether-radius-surface) var(--aether-radius-surface) 0 0;
  box-shadow: var(--aether-sheet-shadow);
}
.aether-side-pane--sheet[data-height='half'] {
  height: 50%;
}
.aether-side-pane--sheet[data-height='full'] {
  height: 100%;
  border-radius: 0;
}
.aether-side-pane--sheet[data-height='peek']:not(.aether-side-pane--dragging) .aether-side-pane__body {
  visibility: hidden;
}

/* The handle spans the sheet's width, so a finger finds it anywhere along the top; its bar (SheetGrab) is what shows. */
.aether-side-pane__grab {
  flex: none;
  height: 20px;
  cursor: ns-resize;
}
.aether-side-pane__grab:focus-visible {
  outline: 2px solid var(--aether-cool);
  outline-offset: -2px;
  border-radius: var(--aether-radius-surface) var(--aether-radius-surface) 0 0;
}
.aether-side-pane__peek {
  flex: none;
  padding: 0 14px 8px;
  min-height: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
@media (pointer: coarse) {
  .aether-side-pane__grab {
    height: var(--aether-touch-dense);
  }
}

/* Coming out, a panel takes its room at once and its body slides into it; going in, the body slides out and the room
   goes when the slide ends. The main area beside it changes width once each way. */
@media (prefers-reduced-motion: no-preference) {
  .aether-side-pane--panel .aether-side-pane__body {
    transition: transform 200ms ease;
  }
  .aether-side-pane--panel:not(.aether-side-pane--open) {
    transition:
      width 0s linear 200ms,
      visibility 0s linear 200ms;
  }
  .aether-side-pane--sheet:not(.aether-side-pane--dragging) {
    transition: height 200ms ease;
  }
}
</style>
