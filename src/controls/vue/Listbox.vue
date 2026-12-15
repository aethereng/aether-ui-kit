<script setup lang="ts">
/* One choice out of a long list that stays open: a box of rows that scrolls, in groups under a
 * heading where the caller gives groups. A picker over a catalogue of hundreds (a member's section)
 * is the case that asked for it.
 *
 * THE PARTS TRIED FIRST. Select is the platform's popup: it closes on a choice, it cannot stand open
 * under a filter, and a filter cannot narrow its rows. RadioGroup chooses as the arrows move, so
 * arrowing through a catalogue would choose every row on the way, and it is drawn as a few buttons.
 * Menu runs commands, and a command has no chosen state to show.
 *
 * THE KEYBOARD MODEL IS MENU'S, from controls/core/menu.ts: the arrows move the focus and wrap,
 * Home and End reach the ends, a disabled row is passed over, and typing a row's first letters
 * moves to it. The focus moves WITHOUT choosing; Enter, Space or a click chooses. Escape and Tab are
 * left to the page. The filter is the caller's: a SearchField or TextField above the list, whose
 * words narrow `options` or `groups`.
 *
 * ROVING TABINDEX, not aria-activedescendant. Each row takes the focus itself, so the browser
 * scrolls the row it lands on into view and draws its focus ring, and the list is one stop in the
 * tab order. With aria-activedescendant the focus stays on the box, and this part would have to
 * scroll the active row into view and mark it itself. RadioGroup and Menu move the focus the same
 * way.
 *
 * A CHOICE EMITS EVERY TIME, the chosen row included, so a picker that closes on a choice also
 * closes when the chosen row is pressed again. A v-model that already holds the value is unmoved. */
import { computed, nextTick, onMounted, ref, useId, useTemplateRef } from 'vue'
import type { ListboxProps, SelectOption } from '../core/types'
import { isTypeaheadKey, menuKey, typeahead } from '../core/menu'

const props = withDefaults(defineProps<ListboxProps>(), {
  options: () => [],
  groups: () => [],
  ariaLabel: undefined,
  disabled: false,
  rows: 8,
})

const emit = defineEmits<{ 'update:modelValue': [value: string] }>()

const root = useTemplateRef<HTMLElement>('root')
const uid = `aether-listbox-${useId()}`

/* The rows in the order they are drawn: the flat options as one section with no heading, then a
   section a group. The keys walk this order, so the arrows cross from one group into the next. */
const sections = computed(() => [
  ...(props.options.length > 0 ? [{ id: `${uid}-flat`, label: null, options: props.options }] : []),
  ...props.groups.map((g, i) => ({ id: `${uid}-g${i}`, label: g.label, options: g.options })),
])
const all = computed<SelectOption[]>(() => sections.value.flatMap((s) => s.options))
const items = computed(() => all.value.map((o) => ({ id: o.value, label: o.label, disabled: props.disabled || o.disabled === true })))
const usable = (value: string | null): boolean => value !== null && items.value.some((i) => i.id === value && !i.disabled)

/* The row the keys last moved to: where the focus is, which is not the chosen row. */
const active = ref<string | null>(null)

/* The one row that takes Tab: the row the keys are on, else the chosen row, else the first that can
   be chosen. A filter that removes the row the keys were on hands the stop to the chosen row, so the
   list keeps its place in the tab order. */
const stop = computed<string | null>(() => {
  if (usable(active.value)) return active.value
  if (usable(props.modelValue)) return props.modelValue
  return items.value.find((i) => !i.disabled)?.id ?? null
})

/* Compared by value rather than found through a selector, which would need the value escaped by
   CSS.escape: absent where jsdom runs a consumer's tests. */
function rowEl(value: string): HTMLElement | undefined {
  return Array.from(root.value?.querySelectorAll<HTMLElement>('[data-lv]') ?? []).find((el) => el.dataset.lv === value)
}

function moveTo(value: string): void {
  active.value = value
  void nextTick(() => rowEl(value)?.focus())
}

function choose(opt: SelectOption): void {
  if (props.disabled || opt.disabled) return
  active.value = opt.value
  emit('update:modelValue', opt.value)
}

/* Typeahead buffer, as Menu keeps one: cleared after a pause, so a later letter starts a new search. */
let buffer = ''
let bufferTimer: ReturnType<typeof setTimeout> | null = null
function pushBuffer(ch: string): string {
  if (bufferTimer) clearTimeout(bufferTimer)
  buffer += ch
  bufferTimer = setTimeout(() => (buffer = ''), 600)
  return buffer
}

function onKey(e: KeyboardEvent): void {
  if (e.altKey || e.ctrlKey || e.metaKey) return
  const cursor = stop.value
  const r = menuKey(items.value, e.key, cursor)
  if (r.kind === 'move') {
    e.preventDefault()
    moveTo(r.id!)
  } else if (r.kind === 'activate') {
    e.preventDefault()
    const opt = all.value.find((o) => o.value === r.id)
    if (opt) choose(opt)
  } else if (r.kind === 'none' && isTypeaheadKey(e.key)) {
    const hit = typeahead(
      items.value.filter((i) => !i.disabled),
      pushBuffer(e.key),
      cursor ?? '',
    )
    if (hit) {
      e.preventDefault()
      moveTo(hit)
    }
  }
}

/* A click or a Tab onto a row makes it the row the arrows start from. */
function onFocus(value: string): void {
  active.value = value
}

/* The chosen row is scrolled into view as the list opens: a picker over hundreds opened on the row a
   member already has would otherwise show the top of the catalogue. Optional-called, because jsdom
   has no scrollIntoView. */
onMounted(() => {
  if (props.modelValue !== null) rowEl(props.modelValue)?.scrollIntoView?.({ block: 'nearest' })
})

/** Moves the focus into the list, onto the row that takes Tab; for a filter above the list whose
 *  Down arrow goes into it. */
function focus(): void {
  const value = stop.value
  if (value !== null) moveTo(value)
}
defineExpose({ focus })
</script>

<template>
  <div
    ref="root"
    class="aether-listbox"
    role="listbox"
    :aria-label="ariaLabel"
    :aria-disabled="disabled || undefined"
    :style="{ '--rows': String(rows) }"
    @keydown="onKey"
  >
    <!-- A section with a heading is a group named by it; the flat options stand in a box that the
         accessibility tree passes over. -->
    <div
      v-for="s in sections"
      :key="s.id"
      :role="s.label === null ? 'none' : 'group'"
      :aria-labelledby="s.label === null ? undefined : `${s.id}-h`"
      class="aether-listbox__section"
    >
      <div v-if="s.label !== null" :id="`${s.id}-h`" role="presentation" class="aether-listbox__heading">
        {{ s.label }}
      </div>
      <!-- The keys are the list's (onKey above, on the box); a row takes a click. -->
      <!-- eslint-disable-next-line vuejs-accessibility/click-events-have-key-events -->
      <div
        v-for="opt in s.options"
        :key="opt.value"
        role="option"
        class="aether-listbox__row"
        :data-lv="opt.value"
        :aria-selected="opt.value === modelValue"
        :aria-disabled="disabled || opt.disabled || undefined"
        :tabindex="opt.value === stop ? 0 : -1"
        @click="choose(opt)"
        @focus="onFocus(opt.value)"
      >
        <span class="aether-listbox__text">
          <span class="aether-listbox__label">{{ opt.label }}</span>
          <span v-if="opt.subtitle" class="aether-listbox__subtitle">{{ opt.subtitle }}</span>
        </span>
        <span class="aether-listbox__check" aria-hidden="true" />
      </div>
    </div>
  </div>
</template>

<style scoped>
/* The box speaks the fields' language: their border, radius and ground. It is `rows` rows tall and
   scrolls past them. `--row` is the least height of a row and `--heading` the height of a group's
   heading, local geometry as Slider's thumb is. */
.aether-listbox {
  --row: 30px;
  --heading: 23px;
  box-sizing: border-box;
  max-height: calc(var(--rows) * var(--row) + 8px);
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 4px;
  border: 1px solid var(--aether-line-strong);
  border-radius: var(--aether-field-radius);
  background: var(--aether-field-ground);
  color: var(--aether-ink);
}
/* A row the keys move to is scrolled clear of the heading stuck at the top of the box. Scrolled to the
   box's top edge, it stood under the heading and its focus ring was hidden. */
.aether-listbox:has(.aether-listbox__heading) {
  scroll-padding-top: var(--heading);
}
.aether-listbox[aria-disabled='true'] {
  opacity: 0.55;
}
/* A group's heading stays at the top of the box while its rows scroll under it, so a reader deep in
   a family of hundreds still sees which family it is. Its look is Select's group heading. It is one
   line at `--heading` tall, the room the box keeps clear above a row, and a label too long for the
   line ends in an ellipsis. Its ground is the box's, so the rows scroll under it unseen. */
.aether-listbox__heading {
  position: sticky;
  top: -4px;
  z-index: 1;
  box-sizing: border-box;
  height: var(--heading);
  overflow: hidden;
  margin: 0 -4px;
  padding: 6px 13px 3px;
  white-space: nowrap;
  text-overflow: ellipsis;
  background: var(--aether-field-ground);
  color: var(--aether-ink-soft);
  /* A caption in capitals, set under the rows on purpose, as Select's group label is. */
  font-size: 11px;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}
.aether-listbox__row {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: var(--row);
  padding: 4px 9px;
  border-radius: 5px;
  /* The fields' text size (ui-kit.css), as Select's rows read it: 16px under a coarse pointer. */
  font-size: var(--aether-field-font-size);
  cursor: pointer;
}
/* The focus ring is drawn inside the row: the box clips what reaches past its edge. */
.aether-listbox__row:focus-visible {
  outline: 2px solid var(--aether-cool);
  outline-offset: -2px;
}
@media (hover: hover) {
  .aether-listbox__row:hover:not([aria-disabled='true']) {
    background: var(--aether-selected-wash);
  }
}
/* The chosen row: the selection's ink, its weight and a tick, so it reads chosen without colour. */
.aether-listbox__row[aria-selected='true'] {
  color: var(--aether-selected);
  font-weight: 650;
}
.aether-listbox__row[aria-disabled='true'] {
  color: var(--aether-faint);
  cursor: default;
}
.aether-listbox__text {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.aether-listbox__subtitle {
  color: var(--aether-ink-soft);
  /* A row's second line, a step under its first with a mouse and on touch alike. */
  font-size: calc(var(--aether-field-font-size) - 1.5px);
  font-weight: 400;
}
/* A tick drawn by two borders of a box turned 45 degrees, in the row's ink. */
.aether-listbox__check {
  flex: none;
  width: 5px;
  height: 10px;
  margin-right: 3px;
  border-right: 2px solid currentColor;
  border-bottom: 2px solid currentColor;
  transform: rotate(45deg) translate(-1px, -1px);
  visibility: hidden;
}
.aether-listbox__row[aria-selected='true'] .aether-listbox__check {
  visibility: visible;
}
/* Rows repeat, so under a coarse pointer each takes the kit's dense floor, as a joined RadioGroup's
   options and a row of chips do. */
@media (pointer: coarse) {
  .aether-listbox {
    --row: var(--aether-touch-dense);
  }
}
</style>
