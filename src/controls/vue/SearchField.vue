<script setup lang="ts">
/* Search input with a clear button that appears only once there is something to clear.
 *
 * Extracted after two surfaces shipped it identically: same wrapper, same absolutely
 * positioned circular button, same glyph, same "only when non-empty" rule, down to matching
 * CSS in both source files. That is the bar: two real consumers sharing a render paradigm, a
 * data shape (one string) and an interaction contract.
 *
 * Controlled, like the rest of the kit: the caller owns the query string. The box and its rules
 * are in ui-kit.css. */
import { ref } from 'vue'
import { useInputAttrs } from './inputAttrs'

/* The input is the control, so `id`, every `aria-*` and the attributes only a form control reads go
   to it, and the rest to the wrapper; inputAttrs.ts names them. They all fell on the wrapper before,
   where a <label for> cannot point and a phone does not read `inputmode`. They are bound after the
   input's own, so a caller's `aria-label` or `autocomplete` replaces the default. */
defineOptions({ inheritAttrs: false })
const { inputAttrs, rootAttrs } = useInputAttrs()

withDefaults(
  defineProps<{
    modelValue: string
    /** Also the input's accessible name, unless the caller passes `aria-label` or `aria-labelledby`. */
    placeholder?: string
  }>(),
  { placeholder: 'Search…' },
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const slots = defineSlots<{
  /** A leading icon inside the box before the text, the caller's own markup (the kit's Icon, an inline
   *  SVG, a font glyph), drawn at --aether-icon-size in the soft ink. It is decoration and aria-hidden:
   *  the input keeps its own name. It lies over the input and lets a press through to it, so a press on
   *  it puts the focus in the field. The kit draws none by default. */
  icon?: () => unknown
}>()

const inputEl = ref<HTMLInputElement | null>(null)

/* A host with a focus-the-search shortcut (ours binds "/") needs a way in without
 * reaching through the DOM for an input it does not own. */
defineExpose({ focus: () => inputEl.value?.focus() })

function onClear() {
  emit('update:modelValue', '')
  // return the caret to the field: clearing is almost always followed by retyping
  inputEl.value?.focus()
}
</script>

<template>
  <span class="aether-search" :class="{ has: modelValue.length > 0, 'aether-search--icon': slots.icon }" v-bind="rootAttrs">
    <span v-if="slots.icon" class="aether-search__icon" aria-hidden="true"><slot name="icon" /></span>
    <input
      ref="inputEl"
      type="search"
      :value="modelValue"
      :placeholder="placeholder"
      :aria-label="placeholder"
      autocomplete="off"
      v-bind="inputAttrs"
      @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)"
    />
    <button
      class="aether-search__clear"
      type="button"
      aria-label="Clear search"
      title="Clear search"
      @click="onClear"
    >
      <svg viewBox="0 0 10 10" aria-hidden="true">
        <path d="M2.6 2.6 7.4 7.4M7.4 2.6 2.6 7.4" />
      </svg>
    </button>
  </span>
</template>
