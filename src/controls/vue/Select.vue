<script setup lang="ts">
/* A single-choice dropdown over a native <select>.
 *
 * Native on purpose: it is the one control where the platform's own popup beats anything we could
 * build; it renders above everything without a portal, it works on touch, and on mobile it becomes
 * the OS picker. What it did NOT allow was theming its options, which is why `appearance:
 * base-select` matters: it opts the control into the customizable-select rendering, and the popup
 * and its rows become ordinary styleable boxes. Behind @supports, so a browser without it is left
 * with the fully native control.
 *
 * GROUPS ARE SUPPORTED, and they are not decoration. A real consumer's load-case picker lists
 * "Load cases" then "ULS combinations", each combination subtitled with its factored formula.
 * Flattened into a single list those rows are indistinguishable, which is a correctness problem in
 * a structural model. */

import { nextTick } from 'vue'
import type { SelectGroup, SelectOption } from '../core/types'

const props = withDefaults(
  defineProps<{
    modelValue: string
    /** Flat options, or groups. Groups render as <optgroup>, which the platform labels for us. */
    options?: SelectOption[]
    groups?: SelectGroup[]
    disabled?: boolean
    /** The value is shown and cannot be changed here: the list does not open and no key moves the value, while the
     *  field keeps its focus and its role, and a reader is told it is read-only. Drawn as a read-only TextField is. */
    readonly?: boolean
    /** `compact`: a button's height and text (--aether-button-height, --aether-control-font-size) and a button's
     *  corner, for a Select in a row of buttons or at the head of a dense pane; its list opens at the same size. Under
     *  a coarse pointer it is a field's touch size, as every field is. */
    size?: 'compact'
    /** `filled`: drawn as a filled Button is, for a choice in an app's bar beside filled buttons: the filled ground
     *  (--aether-button-fill), the soft line for its edge, the filled shadow (--aether-button-filled-shadow) and the
     *  chosen words at the medium weight. Its open list is drawn as any Select's. */
    variant?: 'filled'
  }>(),
  { options: () => [], groups: () => [], disabled: false, readonly: false, size: undefined, variant: undefined },
)

const emit = defineEmits<{ 'update:modelValue': [value: string]; repick: [value: string] }>()

/* The browser has already moved the selection when `change` fires, and `:value` is patched only
 * when modelValue moves or the component renders. A parent that refuses, or answers with the value
 * it already held, moves nothing, so the box would keep showing the option the parent declined.
 * After the parent has answered, the selection is set back to the prop; a parent that accepted has
 * already moved it there. */
function onChange(e: Event) {
  const select = e.target as HTMLSelectElement
  if (props.readonly) {
    select.value = props.modelValue
    return
  }
  emit('update:modelValue', select.value)
  nextTick(() => {
    select.value = props.modelValue
  })
}

/* The shown row picked again emits `repick`, and `update:modelValue` stays silent, as the value did not move. The browser
 * fires `change` only when the value moves, so Select reads the pick itself where the list is its own (appearance:
 * base-select). The shown row is armed where the browser is about to pick it, before `change` could fire: at the mouse's
 * release on it, or at Enter or Space pressed on it. The pick is read at the click or at the key's release that follows,
 * once the browser has made it: the list closed, the value unmoved. A list the platform draws is read the same way where
 * the browser gives the page its rows' events; where it gives none, a row picked again emits nothing. */
let again: string | null = null
const picks = (e: MouseEvent | KeyboardEvent) => (e instanceof KeyboardEvent ? e.key === 'Enter' || e.key === ' ' : e.button === 0)
function armPick(e: MouseEvent | KeyboardEvent) {
  const row = (e.target as Element).closest('option')
  again = row && picks(e) && !row.disabled && row.value === props.modelValue ? row.value : null
}
function endPick(e: MouseEvent | KeyboardEvent) {
  if (!picks(e)) return
  const select = e.currentTarget as HTMLSelectElement
  const value = again
  again = null
  if (value !== null && select.value === value && !isOpen(select)) emit('repick', value)
}
/* Whether the list is open. A browser that does not know `:open` throws on it; there the list is the platform's, which
 * has closed by the time a row's click reaches the page. */
function isOpen(select: HTMLSelectElement): boolean {
  try {
    return select.matches(':open')
  } catch {
    return false
  }
}

/* READ-ONLY. A native select has no `readonly`, so the field holds the gestures that open its list or move its value: the
 * mouse's press, which takes the focus here instead, and the keys that open the list, step the value or pick a row by its
 * first letter. Tab and the keys held with Ctrl or Meta go on as usual. A list a platform opens some other way still moves
 * nothing: `change` sets the shown value back (onChange). Returns whether it held, so the pick is not armed. */
const MOVES = new Set(['Enter', ' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'PageUp', 'PageDown', 'F4'])
function hold(e: MouseEvent | KeyboardEvent): boolean {
  if (!props.readonly) return false
  if (e instanceof KeyboardEvent) {
    if (!e.ctrlKey && !e.metaKey && (MOVES.has(e.key) || e.key.length === 1)) e.preventDefault()
  } else {
    e.preventDefault()
    ;(e.currentTarget as HTMLSelectElement).focus({ preventScroll: true })
  }
  return true
}
</script>

<template>
  <select
    :class="['aether-select', { 'aether-select--compact': size === 'compact', 'aether-select--filled': variant === 'filled', 'aether-select--readonly': readonly }]"
    :value="modelValue"
    :disabled="disabled"
    :aria-readonly="readonly || undefined"
    @change="onChange"
    @mousedown="hold"
    @mouseup="armPick"
    @keydown="hold($event) || armPick($event)"
    @click="endPick"
    @keyup="endPick"
  >
    <!-- The closed field's content: the browser clones the chosen option's text into <selectedcontent>,
         which Vue does not know as an element, hence <component is>. Only a browser that draws the
         field with appearance: base-select draws this button; the select keeps the focus, the keys
         and the role, and the button is disabled with it. A row's subtitle is in its text, flat or
         grouped, so the clone carries it. -->
    <button type="button" class="aether-select__button" :disabled="disabled"><component :is="'selectedcontent'" /></button>
    <option
      v-for="opt in options"
      :key="opt.value"
      :value="opt.value"
      :disabled="opt.disabled"
    >
      {{ opt.subtitle ? `${opt.label}: ${opt.subtitle}` : opt.label }}
    </option>
    <optgroup v-for="g in groups" :key="g.label" :label="g.label">
      <option
        v-for="opt in g.options"
        :key="opt.value"
        :value="opt.value"
        :disabled="opt.disabled"
      >
        {{ opt.subtitle ? `${opt.label}: ${opt.subtitle}` : opt.label }}
      </option>
    </optgroup>
  </select>
</template>

<style scoped>
.aether-select {
  box-sizing: border-box;
  width: 100%;
  font: inherit;
  font-size: var(--aether-field-font-size);
  color: var(--aether-ink);
  background: var(--aether-field-ground);
  border: 1px solid var(--aether-line-strong);
  border-radius: var(--aether-field-radius);
  /* The kit's field height (ui-kit.css); the text sits on its middle. */
  min-height: var(--aether-field-height);
  padding: 0 9px;
  accent-color: var(--aether-cool);
  /* A picker is pressed. Left at the UA default it computed to `auto`: an arrow,
     the same pointer the page background gets: while every other control you click in this kit
     shows a hand. The rows get it too, below, where they are styleable at all. */
  cursor: pointer;
}
/* Dimmed the way Switch, Checkbox, Slider and RadioGroup are, so a control that cannot be used reads
   so at a glance. */
.aether-select:disabled {
  cursor: default;
  opacity: 0.55;
}
.aether-select:focus-visible {
  outline: 2px solid var(--aether-cool);
  outline-offset: 2px;
}
/* FILLED: the filled Button's look, read from its tokens, so a Select in a bar of filled buttons stands as they do: the
   ground --aether-button-fill, the edge the soft line, the shadow --aether-button-filled-shadow; the chosen words at the
   medium weight (below, on the button that holds them). Before the read-only rule, whose edge it keeps. */
.aether-select--filled {
  background: var(--aether-button-fill);
  border-color: var(--aether-line);
  box-shadow: var(--aether-button-filled-shadow);
}
/* READ-ONLY: TextField's read-only look on the field: full ink on the same surface, the edge in
   --aether-field-readonly-edge, an arrow for the pointer, and no chevron where the kit draws one (below), as the list
   does not open. Focus still draws its ring. */
.aether-select--readonly {
  border-color: var(--aether-field-readonly-edge);
  cursor: default;
}
/* COMPACT: as wide as its chosen option, as a button is as wide as its words; a caller that wants it wider sets a width.
   The field and its rows read their height and text from the two properties below, so setting them here sizes both at
   a button's. Not under a coarse pointer, where the field keeps the touch height and the 16px text below which iOS zooms
   the page on focus (touch.css). */
.aether-select--compact {
  width: auto;
}
@media not (pointer: coarse) {
  .aether-select--compact {
    --aether-field-height: var(--aether-button-height);
    --aether-field-font-size: var(--aether-control-font-size);
    border-radius: var(--aether-radius);
  }
}

/* A list that does not fit beside its field growing right tries these four places, in the order the
   list below gives. Leftward first: from the field's right edge toward the viewport's left, less a
   16 px gutter, below the field or above it. A leftward place takes a list whole wherever it fits,
   and caps a longer one at the room only from a field right of the middle: one whose left edge is no
   more than a gutter short of the middle, or whose right edge is within two gutters of the viewport's.
   That is its min-width: the list's own width or the room at that threshold, whichever is less, and
   never less than the field's. The rightward places run a list from the field's left edge to the
   viewport's right less the gutter, where that gives at least half the viewport. A row longer than the
   panel ends in an ellipsis. With the rightward places first, a list that fitted leftward whole from a
   field left of the middle was capped on the right, its longest row cut; with none of these, the
   browser moved such a panel back inside the viewport, flush with its edge and away from its field.
   Both thresholds are written in vw, which counts a vertical scrollbar, so they overlap by the gutter
   less the scrollbar, and every field takes one or the other where the scrollbar is narrower than the
   gutter. Each place is written out, above and below, and the list below holds five places: in
   Chrome 158 a sixth and a seventh were never taken. */
@position-try --aether-select-start-below {
  position-area: self-end span-self-start;
  min-width: calc-size(max-content, max(anchor-size(width), min(size, 50vw + anchor-size(width) - 32px, 100vw - 48px)));
  max-width: stretch;
  margin-inline: 16px 0;
}
@position-try --aether-select-start-above {
  position-area: self-start span-self-start;
  min-width: calc-size(max-content, max(anchor-size(width), min(size, 50vw + anchor-size(width) - 32px, 100vw - 48px)));
  max-width: stretch;
  margin-inline: 16px 0;
}
@position-try --aether-select-end-below {
  position-area: self-end span-self-end;
  min-width: max(anchor-size(width), calc(50vw - 16px));
  max-width: stretch;
}
@position-try --aether-select-end-above {
  position-area: self-start span-self-end;
  min-width: max(anchor-size(width), calc(50vw - 16px));
  max-width: stretch;
}

/* Behind @supports on purpose: where it is unsupported the native control is left completely alone,
   because base-select strips the native appearance wholesale and a browser that ignored the opt-in
   while applying the option styling below would render a half-built dropdown. */
@supports (appearance: base-select) {
  .aether-select {
    appearance: base-select;
    /* The base appearance lays the box out as a flex row that stretches its content, which put the
       chosen option's words at the top of a field taller than they are. */
    align-items: center;
  }
  /* The closed field's text on one line, ending in an ellipsis where the field stops short of it,
     where a long chosen option wrapped and made the field taller. The button only holds the text:
     what the base appearance gives a button is taken off, so the field draws as before. */
  .aether-select__button {
    display: block;
    flex: 1;
    margin: 0;
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    text-align: start;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    cursor: inherit;
  }
  /* A filled field's chosen words at a filled button's weight; its list's rows keep their own. */
  .aether-select--filled .aether-select__button {
    font-weight: 500;
  }
  /* The disclosure chevron, in place of the triangle the base appearance draws: a 16px line drawing in the soft ink,
     masked from one path so it takes currentColor, turned over while the list is open. */
  .aether-select::picker-icon {
    content: '';
    flex: none;
    width: var(--aether-icon-size);
    height: var(--aether-icon-size);
    margin-inline-start: 6px;
    background-color: currentColor;
    mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M4.5 6.5l3.5 3.5 3.5-3.5' fill='none' stroke='black' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E")
      center / 100% no-repeat;
    color: var(--aether-ink-soft);
    transition: rotate 0.15s ease;
  }
  .aether-select:open::picker-icon {
    rotate: 180deg;
  }
  /* Hidden, its room kept, so a read-only field's text ends where an editable one's does. */
  .aether-select--readonly::picker-icon {
    visibility: hidden;
  }
  /* At least as wide as its field, and as wide as its longest option where that fits beside the field.
     The panel is anchored to the select, so anchor-size() reads the field's width, border included. A
     longer list takes one of the position-try rules above, whose max-width: stretch is the room from
     the field to the viewport's edge less the gutter below; a row longer than the panel ends in an
     ellipsis. No width here is written in vw: 100vw counts a vertical scrollbar where the room a place
     leaves does not, so a cap in vw let a list on a page that scrolls run into its gutter. */
  .aether-select::picker(select) {
    appearance: base-select;
    box-sizing: border-box;
    min-width: anchor-size(width);
    /* The browser's own place above the field, growing right as it does below, then the four rules
       above. The browser tries the side with more room, above or below, first. */
    position-try-fallbacks:
      self-start span-self-end,
      --aether-select-start-below,
      --aether-select-start-above,
      --aether-select-end-below,
      --aether-select-end-above;
    /* 4 px from the field, below it or above: a top margin alone left a list opened above its field
       touching it, since the browser's own places move the box and not its margins. The 16 px gutter
       is a margin too, at the end: a place is taken only where the margin box fits, so a list that
       would end inside the gutter takes another place. The two leftward rules above move it to the
       start. */
    margin-block: 4px;
    margin-inline-end: 16px;
    padding: 4px;
    border: 1px solid var(--aether-line-strong);
    border-radius: 9px;
    background: var(--aether-surface);
    box-shadow: var(--aether-shadow);
  }
  /* A row is drawn like its field: the field's text size and its height, from the tokens the field
     reads (--aether-field-font-size and --aether-field-height, ui-kit.css), so the list is the
     field's size with a mouse and on touch. A row in a group draws its words as written: the
     group label's capitals, spacing and size below are inherited by every option in the group
     unless a row sets its own. One line each, ending in an ellipsis where the panel stops short of
     it. A block rather than a flex row, because text-overflow reaches only a block's own lines;
     align-content centres the line in the row. */
  .aether-select option {
    display: block;
    align-content: center;
    min-height: var(--aether-field-height);
    padding: 0 9px;
    border-radius: 5px;
    background: transparent;
    color: var(--aether-ink);
    font-size: var(--aether-field-font-size);
    letter-spacing: normal;
    text-transform: none;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    /* Only reachable inside @supports: an option is UA-drawn and takes no styling at all until
       `base-select` opts the control into ordinary boxes. Where it is unsupported the rows keep
       the platform's own cursor, which is the platform's to decide. */
    cursor: pointer;
  }
  /* The ink Menu gives a row it cannot run. Without it the colour above made a disabled row look
     like any other. */
  .aether-select option:disabled {
    color: var(--aether-faint);
    cursor: default;
  }
  /* The blue, replaced. `:hover` is the pointer highlight and `:focus` the keyboard one: both are
     needed, or arrowing through the list leaves the system colour in place for keyboard users.
     Neither applies to a disabled row, which lights up for nothing it can do. */
  .aether-select option:focus:not(:disabled) {
    background: var(--aether-cool-wash);
    color: var(--aether-cool);
  }
  @media (hover: hover) {
    .aether-select option:hover:not(:disabled) {
      background: var(--aether-cool-wash);
      color: var(--aether-cool);
    }
  }
  .aether-select option:checked {
    font-weight: 650;
  }
  /* The tick beside the selected row, which base-select adds and the native control never had. It
     sits in the row's line, so the space after it is its own margin. */
  .aether-select option::checkmark {
    margin-inline-end: 6px;
    color: var(--aether-cool);
  }
  .aether-select optgroup {
    padding: 4px 0;
    color: var(--aether-ink-soft);
    /* A caption in capitals, set under the rows on purpose. */
    font-size: 11px;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }
}
</style>
