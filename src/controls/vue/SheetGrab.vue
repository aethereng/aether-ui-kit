<script setup lang="ts">
/* The grab handle of a sheet, drawn by SidePane's sheet and by Dialog's: a strip across the sheet's top with a bar
 * 36 x 4 px at its middle, 8 px below the strip's top edge, in the line colour a dialog's border takes. The host gives
 * the strip its height, its role, its name and its keys, as attributes on this part; a host may put a head under the
 * bar in the default slot, and a press anywhere on the strip but on a control in that head moves the sheet.
 *
 * A press that moves past TAP_SLOP is a drag: `move` gives how far the pointer has gone down since the press (up is
 * negative) and `release` the same where it lets go. A press that never got that far is a tap, released as null.
 * `cancel` is a drag the browser took back. What a drag does is the host's. */
import { TAP_SLOP } from '../core/sidePane'

const emit = defineEmits<{ move: [down: number]; release: [down: number | null]; cancel: [] }>()

let press: { id: number; y: number; moved: boolean } | null = null

/* A press on a button, field or link inside the strip is that control's: capturing the pointer here would take its
   click away from it. The strip itself may be focusable (SidePane's separator), so only a control inside it counts. */
function onDown(e: PointerEvent) {
  const strip = e.currentTarget as HTMLElement
  const control = (e.target as Element).closest('button, a[href], input, select, textarea, [tabindex]')
  if (e.button !== 0 || (control && control !== strip)) return
  press = { id: e.pointerId, y: e.clientY, moved: false }
  strip.setPointerCapture?.(e.pointerId)
}
function onMove(e: PointerEvent) {
  if (!press || e.pointerId !== press.id) return
  const down = e.clientY - press.y
  if (!press.moved && Math.abs(down) < TAP_SLOP) return
  press.moved = true
  emit('move', down)
}
function onUp(e: PointerEvent) {
  if (!press || e.pointerId !== press.id) return
  const down = press.moved ? e.clientY - press.y : null
  press = null
  emit('release', down)
}
function onCancel() {
  if (!press) return
  press = null
  emit('cancel')
}
</script>

<template>
  <div class="aether-sheet-grab" @pointerdown="onDown" @pointermove="onMove" @pointerup="onUp" @pointercancel="onCancel">
    <span class="aether-sheet-grab__bar" aria-hidden="true" />
    <slot />
  </div>
</template>

<style scoped>
/* The strip takes the touch and keeps a drag from panning the page or selecting the head's words. */
.aether-sheet-grab {
  display: flex;
  flex-direction: column;
  touch-action: none;
  user-select: none;
}
.aether-sheet-grab__bar {
  flex: none;
  align-self: center;
  width: 36px;
  height: 4px;
  margin-top: 8px;
  border-radius: var(--aether-radius-pill);
  background: var(--aether-line-strong);
}
</style>
