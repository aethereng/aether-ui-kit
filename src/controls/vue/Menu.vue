<script setup lang="ts">
/* A dropdown menu. Same platform story as Tooltip: `popover` for the top layer, CSS anchor
 * positioning for placement: with one addition: `popover="auto"` also gives light-dismiss, so a
 * click anywhere outside closes it without a document listener that has to be added, removed, and
 * taught not to fire on the opening click.
 *
 * The keyboard model is NOT here. It is in controls/core/menu.ts as pure functions: arrows wrap, disabled items are skipped rather than landed on, Home/End are
 * not optional, and Tab closes rather than walking into the surface. Every one of those is a thing
 * a hand-rolled menu forgets, and none of them need a browser to test. */
import { nextTick, ref, useId, watch } from 'vue'
import { firstItem, focusableItems, isTypeaheadKey, lastItem, menuKey, typeahead } from '../core/menu'
import type { MenuItem } from '../core/menu'
import { addAnchorName } from './anchorName'

const props = withDefaults(
  defineProps<{
    items: MenuItem[]
    /** Trigger text. The #trigger slot replaces the whole button when a caller needs an icon. */
    label?: string
    placement?: 'bottom' | 'top'
    /** Aligns the surface to the trigger's start or end edge. */
    align?: 'start' | 'end'
  }>(),
  { label: 'Menu', placement: 'bottom', align: 'start' },
)

const emit = defineEmits<{ select: [id: string] }>()

const surface = ref<HTMLElement | null>(null)
const anchorEl = ref<HTMLElement | null>(null)
const open = ref(false)
const cursor = ref<string | null>(null)
const id = `aether-menu-${useId()}`
const anchorName = `--${id}`
const supportsAnchor =
  typeof CSS !== 'undefined' && CSS.supports?.('position-anchor: --a') === true
/* Optional-called for the same reason as Tooltip's: jsdom has no popover API, and an unguarded
   showPopover throws on mount in any consumer's test. Without it the surface falls back to the
   `is-open` class for visibility and loses only light-dismiss, which onSurfaceKey already covers
   for Escape and Tab. */
const supportsPopover =
  typeof HTMLElement !== 'undefined' &&
  Object.prototype.hasOwnProperty.call(HTMLElement.prototype, 'popover')

/* Typeahead buffer. Cleared on a pause so "fi" then later "l" searches for "l", not "fil";
   without the reset, a menu becomes progressively harder to navigate the longer it stays open. */
let buffer = ''
let bufferTimer: ReturnType<typeof setTimeout> | null = null
function pushBuffer(ch: string) {
  if (bufferTimer) clearTimeout(bufferTimer)
  buffer += ch
  bufferTimer = setTimeout(() => (buffer = ''), 600)
  return buffer
}

function show(cursorAt: string | null) {
  if (supportsPopover) surface.value?.showPopover()
  open.value = true
  cursor.value = cursorAt
  focusCursor()
}

/* Found rather than reffed, because a caller supplying #trigger replaces the default button
   entirely: a ref bound inside the fallback content is null in exactly that case, which is when
   focus return matters just as much. */
function triggerEl(): HTMLElement | null {
  return anchorEl.value?.querySelector<HTMLElement>(
    'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
  ) ?? null
}

function hide(returnFocus = true) {
  if (!open.value) return
  if (supportsPopover) surface.value?.hidePopover()
  open.value = false
  cursor.value = null
  /* Returning focus to the trigger makes Escape feel like "back", and keeps focus from being lost.
     The browser does this for a modal <dialog> and does NOT do it for a popover. */
  if (returnFocus) triggerEl()?.focus()
}

/* Menus move real DOM focus rather than using aria-activedescendant: it is what the APG pattern
   specifies, and it means Enter and Space land on the focused element with no extra wiring.
   It is also load-bearing for dismissal: opening by MOUSE and leaving focus on the trigger put
   the keydown handler out of reach, so Escape did nothing. Every open lands on an item. */
async function focusCursor() {
  await nextTick()
  if (!cursor.value) return
  /* Found by comparing each item's id, not through a selector: a selector needs the id escaped, and
     CSS.escape is absent where jsdom runs a consumer's tests, so opening the menu threw there. */
  const id = cursor.value
  Array.from(surface.value?.querySelectorAll<HTMLElement>('[data-mid]') ?? [])
    .find((el) => el.dataset.mid === id)
    ?.focus()
}

function onTriggerKey(e: KeyboardEvent) {
  if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
    e.preventDefault()
    show(firstItem(props.items))
  } else if (e.key === 'ArrowUp') {
    // Opening upward lands on the last item, so the nearest item to the pointer is the first hit.
    e.preventDefault()
    show(lastItem(props.items))
  }
}

function onSurfaceKey(e: KeyboardEvent) {
  const r = menuKey(props.items, e.key, cursor.value)
  if (r.kind === 'move') {
    e.preventDefault()
    cursor.value = r.id!
    focusCursor()
    return
  }
  if (r.kind === 'activate') {
    /* A link item is followed by the browser: Enter on an <a> clicks it, and the click selects it
       below. Space follows no link, as on a Button given an href; it is held so the page does not
       scroll under the open menu. */
    if (props.items.find((i) => i.id === r.id)?.href !== undefined) {
      if (e.key === ' ') e.preventDefault()
      return
    }
    e.preventDefault()
    select(r.id!)
    return
  }
  if (r.kind === 'close') {
    /* Escape is consumed; Tab is NOT. Tab should close the menu and then move focus onward the way
       it normally would, so preventing it would trap the user in the surface it just closed. */
    if (e.key === 'Escape') e.preventDefault()
    hide(e.key === 'Escape')
    return
  }
  if (isTypeaheadKey(e.key)) {
    /* Searched among the rows a cursor may land on: a disabled item or a text row that starts with the
       letters would take the cursor where focus cannot follow. */
    const hit = typeahead(focusableItems(props.items), pushBuffer(e.key), cursor.value ?? '')
    if (hit) {
      e.preventDefault()
      cursor.value = hit
      focusCursor()
    }
  }
}

function select(itemId: string) {
  const item = props.items.find((i) => i.id === itemId)
  if (!item || item.disabled || item.separator) return
  emit('select', itemId)
  hide()
}

/* An item's element and its attributes: a <button> for an action, an <a> for a link. A disabled link
   keeps the <a> and loses its href, so nothing follows it, and says so with aria-disabled, as a
   disabled Button given an href does. */
function itemAttrs(item: MenuItem): Record<string, string | boolean | undefined> {
  if (item.href === undefined) return { type: 'button', disabled: item.disabled }
  if (item.disabled) return { 'aria-disabled': 'true' }
  return { href: item.href, target: item.target, rel: item.rel }
}

/* The browser can close an `auto` popover on its own: a click outside, or another popover opening.
   Without this the component's state would drift out of step with what is on screen. */
function onToggle(e: Event) {
  const newState = (e as ToggleEvent).newState
  if (newState === 'closed' && open.value) {
    open.value = false
    cursor.value = null
  }
}

/* Same reason as Tooltip's: the wrapper is `display: contents` and so generates no box, and an
   element with no box cannot be an anchor; named there, the surface falls back to the viewport
   corner. It goes on the trigger, found rather than reffed so a caller's own #trigger works too, and is
   added to the trigger's names, so a Tooltip around that trigger keeps its own. */
watch(
  [anchorEl, () => props.items],
  () => {
    const el = triggerEl()
    if (supportsAnchor && el) addAnchorName(el, anchorName)
  },
  { flush: 'post' },
)

watch(() => props.items, () => {
  // An item removed under the cursor would otherwise leave focus pointing at nothing.
  if (cursor.value && !props.items.some((i) => i.id === cursor.value)) cursor.value = firstItem(props.items)
})
</script>

<template>
  <span ref="anchorEl" class="aether-menu__anchor">
    <!-- `id` is the surface's, for a caller's trigger to name in aria-controls as the default does. -->
    <slot name="trigger" :open="open" :toggle="() => (open ? hide() : show(firstItem(items)))" :id="id">
      <button
        type="button"
        class="aether-menu__trigger"
        :aria-haspopup="'menu'"
        :aria-expanded="open"
        :aria-controls="id"
        @click="open ? hide(false) : show(firstItem(items))"
        @keydown="onTriggerKey"
      >
        {{ label }}
      </button>
    </slot>

    <div
      :id="id"
      ref="surface"
      popover="auto"
      role="menu"
      class="aether-menu"
      :class="[`aether-menu--${placement}`, `aether-menu--${align}`, { 'is-open': open }]"
      :style="supportsAnchor ? { positionAnchor: anchorName } : { position: 'fixed' }"
      @keydown="onSurfaceKey"
      @toggle="onToggle"
    >
      <template v-for="(item, i) in items" :key="item.id">
        <hr v-if="item.separator" class="aether-menu__sep" role="separator" />
        <!-- A text row is words: no tab stop and no item role, so the arrows pass it, and a reader
             reads its words where it stands. -->
        <div v-else-if="item.text" role="none" :class="`aether-menu__${item.text}`">
          <slot name="item" :item="item">{{ item.label }}</slot>
        </div>
        <!-- An item with a second line is named by its label and described by the line, so a reader
             hears the place first; one without keeps the single text it always had. -->
        <component
          :is="item.href === undefined ? 'button' : 'a'"
          v-else
          v-bind="itemAttrs(item)"
          :role="item.checked === undefined ? 'menuitem' : 'menuitemcheckbox'"
          :aria-checked="item.checked === undefined ? undefined : String(item.checked)"
          class="aether-menu__item"
          :data-mid="item.id"
          :tabindex="cursor === item.id ? 0 : -1"
          :aria-labelledby="item.line ? `${id}-${i}-l` : undefined"
          :aria-describedby="item.line ? `${id}-${i}-d` : undefined"
          @click="select(item.id)"
        >
          <!-- A toggle keeps its check's column while it is off, so its label stays where it was. -->
          <span v-if="item.checked !== undefined" class="aether-menu__check" aria-hidden="true">
            <svg v-if="item.checked" viewBox="0 0 16 16"><path d="M3 8.5l3.2 3.2L13 4.8" /></svg>
          </span>
          <span v-if="item.line" class="aether-menu__text">
            <span :id="`${id}-${i}-l`" class="aether-menu__label">
              <slot name="item" :item="item">{{ item.label }}</slot>
            </span>
            <span :id="`${id}-${i}-d`" class="aether-menu__line">{{ item.line }}</span>
          </span>
          <slot v-else name="item" :item="item">{{ item.label }}</slot>
        </component>
      </template>
    </div>
  </span>
</template>

<style scoped>
.aether-menu__anchor {
  display: contents;
}
.aether-menu {
  margin: 0;
  padding: 4px;
  border: 1px solid var(--aether-line-strong);
  /* A surface's corner, and its items' the control corner: 12 less the 4px padding is 8, so the two
     curves run side by side. */
  border-radius: var(--aether-radius-surface);
  background: var(--aether-surface);
  color: var(--aether-ink);
  box-shadow: var(--aether-shadow);
  min-width: 168px;
  font: inherit;
}
/* See Tooltip: only where `popover` is inert, and guarded this way round so it cannot outrank the
   UA's own `[popover]:popover-open` rule where the attribute does work. */
@supports not selector(:popover-open) {
  .aether-menu {
    display: none;
  }
  .aether-menu.is-open {
    display: block;
    position: fixed;
  }
}
@supports (position-anchor: --a) {
  .aether-menu {
    position: fixed;
    margin: 4px;
    position-try-fallbacks: flip-block;
  }
  .aether-menu--bottom.aether-menu--start {
    position-area: bottom span-right;
  }
  .aether-menu--bottom.aether-menu--end {
    position-area: bottom span-left;
  }
  .aether-menu--top.aether-menu--start {
    position-area: top span-right;
  }
  .aether-menu--top.aether-menu--end {
    position-area: top span-left;
  }
}
/* The trigger stands in a toolbar beside Buttons, so it draws at their height, whatever the font
   around it: the token is its least height and its line height is set from the kit's font size, as
   Button's is. */
.aether-menu__trigger {
  box-sizing: border-box;
  min-height: var(--aether-button-height);
  font: inherit;
  font-size: var(--aether-control-font-size);
  line-height: 1.2;
  color: var(--aether-ink);
  background: var(--aether-surface);
  border: 1px solid var(--aether-line-strong);
  border-radius: var(--aether-radius);
  padding: 5px 10px;
  cursor: pointer;
}
.aether-menu__trigger:focus-visible {
  outline: 2px solid var(--aether-cool);
  outline-offset: 2px;
}
/* On a touch screen the trigger keeps a 44px tap area as Button does, and draws at the button
   height still: a ::before reaches past the box by half of what it lacks above and below. `100%` in
   an inset is the box's own height, so the offset is negative only while the box is shorter than
   the floor. */
@media (pointer: coarse) {
  .aether-menu__trigger {
    position: relative;
  }
  .aether-menu__trigger::before {
    content: '';
    position: absolute;
    inset-inline: 0;
    inset-block: min(0px, calc((100% - var(--aether-touch)) / 2));
  }
}
/* A link item draws as a button item: the same box, no underline. */
.aether-menu__item {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  text-decoration: none;
  padding: 6px 9px;
  border: 0;
  border-radius: var(--aether-radius);
  background: none;
  color: var(--aether-ink);
  font: inherit;
  /* A row's words are drawn at the fields' text size (ui-kit.css), as Select's rows are. */
  font-size: var(--aether-field-font-size);
  text-align: left;
  cursor: pointer;
}
.aether-menu__item:focus-visible {
  background: var(--aether-selected-wash);
  color: var(--aether-selected);
  outline: none;
}
@media (hover: hover) {
  .aether-menu__item:hover:not(:disabled, [aria-disabled='true']) {
    background: var(--aether-selected-wash);
    color: var(--aether-selected);
    outline: none;
  }
}
.aether-menu__item:disabled,
.aether-menu__item[aria-disabled='true'] {
  color: var(--aether-faint);
  cursor: default;
}
/* An item's label over its second line. The column is held to the width of a documentation menu's
   panel, so a long line wraps under its label and the surface does not run across the page. On a
   phone 280px is the whole window: there the column is held to 65% of it, and the surface leaves
   the page's gutters in view. */
.aether-menu__text {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
  max-width: min(280px, 65vw);
}
/* The label lays out what the #item slot gives it (an icon and words) as the item does. */
.aether-menu__label {
  display: flex;
  align-items: center;
  gap: 8px;
}
/* The line has Listbox's second-line look: the soft ink, a step under the label's size. A disabled
   item draws it in the item's faint ink. */
.aether-menu__line {
  color: var(--aether-ink-soft);
  font-size: calc(var(--aether-field-font-size) - 1.5px);
  line-height: 1.35;
}
.aether-menu__item:disabled .aether-menu__line,
.aether-menu__item[aria-disabled='true'] .aether-menu__line {
  color: inherit;
}
/* A toggle's check, in the selected ink at the icon size, before the label. */
.aether-menu__check {
  flex: none;
  display: inline-flex;
  width: var(--aether-icon-size);
  height: var(--aether-icon-size);
  color: var(--aether-selected);
}
.aether-menu__check svg {
  width: 100%;
  height: 100%;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
}
/* A note has the second line's look, set where an item's words start, and wraps in the column a
   second line keeps. A heading is the caption over a group, in capitals as a Gallery family's title
   is, close over the first item it heads. Neither takes the pointer's hover. */
.aether-menu__note {
  box-sizing: border-box;
  padding: 4px 9px;
  max-width: calc(min(280px, 65vw) + 18px);
  color: var(--aether-ink-soft);
  font-size: calc(var(--aether-field-font-size) - 1.5px);
  line-height: 1.35;
  cursor: default;
}
.aether-menu__heading {
  padding: 6px 9px 2px;
  color: var(--aether-ink-soft);
  /* A caption in capitals, set under the items on purpose, as Listbox's group heading is. */
  font-size: var(--aether-text-sm);
  font-weight: var(--aether-weight-strong);
  letter-spacing: 0.06em;
  text-transform: uppercase;
  cursor: default;
}
.aether-menu__sep {
  margin: 4px 2px;
  border: 0;
  border-top: 1px solid var(--aether-line);
}
</style>
