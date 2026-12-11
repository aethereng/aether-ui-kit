<script setup lang="ts">
/* A file chooser with a zone that takes dropped files. See FileDropProps in ../core/types.
 *
 * The control is a real <input type="file">, hidden by size and clip and kept in the tab order: Tab reaches it, Enter and
 * Space open the chooser (the browser's own keys for it), and a screen reader reads it as the file input it is, named by
 * the <label> that draws the button look and opens it by pointer. `display: none` would take it out of the tab order and
 * leave a keyboard nothing to reach.
 *
 * A choice and a drop emit the same `choose`, with the first file only unless `multiple`. The input is cleared after each
 * choice, so the same file chosen again is read again. The names of what was given are read out by a polite live region,
 * which stays in the page while empty: a region added or shown at the moment it changes is not announced.
 *
 * Emits:
 *   choose: (File[]) the files chosen or dropped, never empty */
import { onBeforeUnmount, onMounted, ref, useId } from 'vue'
import type { FileDropProps } from '../core/types'

const props = withDefaults(defineProps<FileDropProps>(), {
  accept: undefined,
  multiple: false,
  dropText: undefined,
  disabled: false,
})

const emit = defineEmits<{
  choose: [files: File[]]
}>()

const inputId = useId()
const input = ref<HTMLInputElement | null>(null)
const over = ref(false)
const names = ref('')
/* dragenter and dragleave fire for each child the drag crosses, so the zone is over while the count of entered and not
   yet left targets is above zero. */
let depth = 0

/** Emits what a choice or a drop gave, the first file only unless `multiple`, and names it in the live region. */
function take(list: FileList | null | undefined): void {
  const all = Array.from(list ?? [])
  const files = props.multiple ? all : all.slice(0, 1)
  if (files.length === 0) return
  names.value = files.map((f) => f.name).join(', ')
  emit('choose', files)
}

function onChange(): void {
  const el = input.value
  if (!el) return
  take(el.files)
  el.value = ''
}

/** A drag that carries files; text or a link dragged over the zone is left to the page. */
const hasFiles = (e: DragEvent) => Array.from(e.dataTransfer?.types ?? []).includes('Files')

function onDragEnter(e: DragEvent): void {
  if (!hasFiles(e)) return
  e.preventDefault()
  if (props.disabled) return
  depth += 1
  over.value = true
}
/* Taken while disabled as well: without preventDefault the browser opens a dropped file in place of the page. */
function onDragOver(e: DragEvent): void {
  if (!hasFiles(e)) return
  e.preventDefault()
  e.dataTransfer!.dropEffect = props.disabled ? 'none' : 'copy'
}
function onDragLeave(e: DragEvent): void {
  if (!hasFiles(e) || props.disabled) return
  depth = Math.max(0, depth - 1)
  if (depth === 0) over.value = false
}
function onDrop(e: DragEvent): void {
  if (!hasFiles(e)) return
  e.preventDefault()
  depth = 0
  over.value = false
  if (!props.disabled) take(e.dataTransfer!.files)
}

/* The zone takes a pointer's drag and no focus: a keyboard and a screen reader reach the input in it. Its listeners are
   added here: bound in the template they read to the linter as a control with no role, and the comment that silences
   that check would stand beside the root element, where a build that keeps comments makes the template a fragment
   and a caller's id and class reach no element. */
const zone = ref<HTMLElement | null>(null)
const DRAG: [string, (e: DragEvent) => void][] = [
  ['dragenter', onDragEnter],
  ['dragover', onDragOver],
  ['dragleave', onDragLeave],
  ['drop', onDrop],
]
onMounted(() => DRAG.forEach(([type, fn]) => zone.value?.addEventListener(type, fn as (e: Event) => void)))
onBeforeUnmount(() => DRAG.forEach(([type, fn]) => zone.value?.removeEventListener(type, fn as (e: Event) => void)))

/** Opens the chooser, for a menu item or a button elsewhere on the page. It must run inside the user's press: a browser
 *  opens no chooser outside one. */
function open(): void {
  input.value?.click()
}
defineExpose({ open })
</script>

<template>
  <div ref="zone" class="aether-file-drop" :class="{ 'aether-file-drop--over': over, 'aether-file-drop--disabled': disabled }">
    <input
      :id="inputId"
      ref="input"
      class="aether-file-drop__input"
      type="file"
      :accept="accept"
      :multiple="multiple"
      :disabled="disabled"
      @change="onChange"
    />
    <label :for="inputId" class="aether-button aether-file-drop__opener">{{ label }}</label>
    <span v-if="dropText" class="aether-file-drop__text">{{ dropText }}</span>
    <span class="aether-file-drop__names" role="status" aria-live="polite">{{ names }}</span>
  </div>
</template>

<style scoped>
/* A dashed edge says the zone takes a drop; held over it, the edge and a wash take the selection colour. The edge is
   the faint text colour at 70%, which clears 3:1 on the surface in a light and a dark theme alike; --aether-line-strong
   measured 1.65:1 on a dark surface and the zone's edge all but vanished there. */
.aether-file-drop {
  position: relative;
  box-sizing: border-box;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 12px;
  padding: 14px 16px;
  border: 1px dashed color-mix(in srgb, var(--aether-faint) 70%, transparent);
  border-radius: var(--aether-radius-surface);
  background: var(--aether-surface);
  color: var(--aether-ink-soft);
  font-size: var(--aether-control-font-size);
}
.aether-file-drop--over {
  border-color: var(--aether-selected);
  background: var(--aether-selected-wash);
}
/* Hidden by size and clip, kept focusable: the input is the control a keyboard and a screen reader reach. */
.aether-file-drop__input {
  position: absolute;
  box-sizing: border-box;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  border: 0;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
  opacity: 0;
}
/* The focus sits on the hidden input, so the opener beside it draws the kit's ring. */
.aether-file-drop__input:focus-visible + .aether-file-drop__opener {
  outline: 2px solid var(--aether-cool);
  outline-offset: 2px;
}
.aether-file-drop__opener {
  display: inline-block;
}
/* Disabled, the opener and the words beside it dim alike: words left at full ink still invite a drop. */
.aether-file-drop--disabled .aether-file-drop__opener,
.aether-file-drop--disabled .aether-file-drop__text {
  opacity: 0.5;
}
.aether-file-drop--disabled .aether-file-drop__opener {
  cursor: default;
  pointer-events: none;
}
.aether-file-drop__text {
  color: var(--aether-faint);
}
.aether-file-drop__names {
  min-width: 0;
  overflow-wrap: anywhere;
  color: var(--aether-ink);
  font-weight: var(--aether-weight-strong);
}
</style>
