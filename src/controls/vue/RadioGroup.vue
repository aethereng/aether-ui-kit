<script setup lang="ts" generic="V extends string = string">
/* One choice out of a few, drawn as a row of buttons.
 *
 * WHY IT IS A COMPONENT NOW. It already existed, but only as PropertyEditor's `enum` field with
 * `variant: 'buttons'`; so reaching it meant describing a form: a FieldDescriptor[], a
 * FieldValues object and a (key, value) change handler, to render two buttons. A consumer did
 * exactly that twice in one afternoon, for a units picker and an analysis-mode picker, neither of
 * which is a form. That is the same packaging failure v0.13.0 fixed for the other five controls,
 * left behind because this one had no standalone shape yet. PropertyEditor now composes it, as it
 * composes Switch, Select, Slider, TextField and NumberField.
 *
 * ONE PART FOR ONE CHOICE OUT OF A FEW. The kit had a second, Seg: the same set of options of
 * which one is chosen, drawn as a joined strip and announced as tabs. Its tabs never named a
 * panel and took no arrow keys, so it was a radio group in every way but its role. It is now
 * `variant="joined"` here, with this part's keyboard and roles; `null` came with it, for a group
 * where nothing is chosen.
 *
 * THE TILES LOOK is the same group drawn as cards, for a choice that wants a second line to say
 * what each option holds (a unit system and its units). It came from a native radio group a
 * consumer had built by hand, with this part's roles and keys typed again in its own file; the look
 * is new and the behaviour is this part's, so it is a look here and not a part of its own.
 *
 * A TILE WITH A DRAWING is a choice between shapes, recognised from a small picture faster than from a
 * word: an option's `icon`, or the `drawing` slot for the caller's own SVG. The group's tiles are then
 * figures, the drawing over a short label, all of them, so a row keeps one height.
 *
 * COMPACT TILES (`size="compact"`) are those drawings alone, a small square each in one row, for a picker that sits in
 * a narrow panel beside other fields (a section's seven kinds of shape). The words move to the accessible name and the
 * Tooltip, so the option is still named to a reader and to a resting pointer.
 *
 * ONE EMIT. v-model is the contract, and nothing else is offered.
 *
 * The keyboard model lives in this file rather than controls/core, and that is proportionate:
 * menuKey is in core because a caller building its own menu surface
 * reuses it, while this is ten lines of index arithmetic with exactly one
 * consumer: itself. It moves to core the day something else needs it. */
import { computed, nextTick, useSlots, useTemplateRef } from 'vue'
import type { RadioOption, RadioGroupProps } from '../core/types'
import Icon from './Icon.vue'
import { OptionHint } from './optionHint'

const props = withDefaults(defineProps<RadioGroupProps<V>>(), {
  ariaLabel: undefined,
  variant: 'separate',
  wrap: true,
  columns: undefined,
  hintPlacement: 'top',
  size: undefined,
  float: false,
})

/* A grid is the separate look's when `columns` asks for one, and always the tiles': the joined strip
   and the dots are a row by what they are. A count below one would be a grid with no column, so it is
   read as none; tiles then take a column each. */
const asked = computed(() => (props.columns !== undefined && props.columns >= 1 ? props.columns : 0))
/* The compact tiles are a row of squares, which wraps, unless `columns` asks for a grid. */
const compact = computed(() => props.variant === 'tiles' && props.size === 'compact')
const columnCount = computed(() =>
  props.variant === 'tiles'
    ? asked.value || (compact.value ? 0 : Math.max(1, props.options.length))
    : props.variant === 'separate'
      ? asked.value
      : 0,
)
const grid = computed(() => columnCount.value > 0)

const emit = defineEmits<{ 'update:modelValue': [value: V] }>()

defineSlots<{
  /** The tiles look: a tile's drawing above its label, for an option with no `icon`: the caller's own small SVG. */
  drawing?: (props: { option: RadioOption<V>; checked: boolean }) => unknown
}>()

const slots = useSlots()
/* Figures are the tiles look's when any option draws something, and then every tile has a drawing box, so a
   tile with none stands as tall as its neighbours. */
const figures = computed(() => props.variant === 'tiles' && (!!slots.drawing || props.options.some((o) => !!o.icon)))

const root = useTemplateRef<HTMLElement>('root')

/* Roving tabindex: exactly ONE button is tabbable, so the group is a single stop in the tab order.
   The tabbable one is the checked option; or the first, when
   nothing is checked, because a group you cannot tab into at all is worse than one starting at the
   top. */
function tabIndexFor(value: V): number {
  if (props.modelValue === value) return 0
  const anyChecked = props.options.some((o) => o.value === props.modelValue)
  return !anyChecked && props.options[0]?.value === value ? 0 : -1
}

/* An option's tone is drawn by pointing the selection tokens at it, on that option alone, so every look that draws its
   chosen option in the selection colour draws a toned one in its tone with no rule of its own. */
function toneStyle(opt: RadioOption<V>): Record<string, string> | undefined {
  if (!opt.tone) return undefined
  return { '--aether-selected': `var(--aether-tone-${opt.tone})`, '--aether-selected-wash': `var(--aether-tone-${opt.tone}-wash)` }
}

/* A compact tile shows no words, so its Tooltip names it, the hint after the name; every other option's Tooltip is its
   hint alone. A dot, a bar and a compact tile take the label as their accessible name. */
const tipOf = (opt: RadioOption<V>): string | undefined => (compact.value ? (opt.hint ? `${opt.label}: ${opt.hint}` : opt.label) : opt.hint)
const nameOf = (opt: RadioOption<V>): string | undefined =>
  props.variant === 'dots' || props.variant === 'bars' || compact.value ? opt.label : undefined

function select(opt: RadioOption<V>) {
  if (opt.disabled || opt.value === props.modelValue) return
  emit('update:modelValue', opt.value)
}

/* Arrows wrap and they SELECT as they move: the radio pattern, where the focused option is the
   chosen one, so there is no separate commit step. Home/End reach the ends. Space and Enter are
   left to the button's own click. `preventDefault` stops the page scrolling under the group.
   Disabled options are skipped rather than landed on, or an arrow could park focus somewhere that
   refuses to be chosen. With `wrap` false an arrow at an end is used and moves nothing: options in
   an order (steps, pages) do not go from the last to the first. */
function onKey(e: KeyboardEvent) {
  const opts = props.options.filter((o) => !o.disabled)
  if (opts.length === 0) return
  const at = opts.findIndex((o) => o.value === props.modelValue)
  const last = opts.length - 1
  let next = -1
  if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = at < last ? at + 1 : props.wrap ? 0 : -1
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = at > 0 ? at - 1 : at < 0 || props.wrap ? last : -1
  else if (e.key === 'Home') next = 0
  else if (e.key === 'End') next = last
  else return

  e.preventDefault()
  if (next < 0) return
  const value = opts[next]!.value
  emit('update:modelValue', value)
  /* Focus follows the checked option, or the roving tabindex points at a button the user is not on.
     Post-flush, because the tabindex that makes it focusable renders from the value just set, and
     because the parent has answered by then: an accepted option is the checked one, and one the
     parent refused leaves the checked option where it was, so focus goes back to it. With nothing
     checked there is no option to go back to, and focus goes to the one the arrow landed on.
     Scoped to THIS group's root: a document-wide lookup would find the first matching button on
     the page, so two groups sharing an option value would steal each other's focus: the kind of
     bug that survives a demo. */
  nextTick(() => {
    const held = props.options.find((o) => o.value === props.modelValue)?.value ?? value
    /* Compared by value rather than found through a selector, which would need the value escaped by
       CSS.escape: absent where jsdom runs a consumer's tests, so an arrow key threw there. */
    Array.from(root.value?.querySelectorAll<HTMLElement>('[data-rv]') ?? [])
      .find((el) => el.dataset.rv === held)
      ?.focus()
  })
}
</script>

<template>
  <div
    ref="root"
    :class="[
      'aether-radiogroup',
      `aether-radiogroup--${variant}`,
      {
        'aether-radiogroup--grid': grid,
        'aether-radiogroup--figures': figures,
        'aether-radiogroup--dots': variant === 'bars',
        'aether-radiogroup--tool': variant === 'joined' && size === 'tool',
        'aether-radiogroup--compact': compact,
        'aether-radiogroup--float': variant === 'joined' && float,
      },
    ]"
    :style="grid ? { gridTemplateColumns: `repeat(${columnCount}, minmax(0, 1fr))` } : undefined"
    role="radiogroup"
    :aria-label="ariaLabel"
    @keydown="onKey"
  >
    <!-- An option with a hint stands in the kit's Tooltip; one without stands alone (optionHint.ts). -->
    <OptionHint v-for="opt in options" :key="opt.value" :text="tipOf(opt)" :placement="hintPlacement">
      <button
        type="button"
        role="radio"
        :aria-checked="opt.value === modelValue"
        :data-rv="opt.value"
        :tabindex="tabIndexFor(opt.value)"
        :disabled="opt.disabled"
        :class="{ on: opt.value === modelValue }"
        :data-tone="opt.tone"
        :style="toneStyle(opt)"
        :aria-label="nameOf(opt)"
        :data-seen="opt.seen || undefined"
        @click="select(opt)"
      >
        <!-- A tile's title and line are two boxes, so a space between them keeps the name read from its
             text two words: a grid draws no text that is only a space. The mark says nothing a reader
             needs, since aria-checked says it. -->
        <template v-if="variant === 'tiles'">
          <!-- The drawing says nothing a reader needs: the label names the option. -->
          <span v-if="figures" class="aether-radiogroup__drawing" aria-hidden="true">
            <Icon v-if="opt.icon" :path="opt.icon" />
            <slot v-else name="drawing" :option="opt" :checked="opt.value === modelValue" />
          </span>
          <span v-if="!compact || !figures" class="aether-radiogroup__title">{{ opt.label }}</span>
          <template v-if="opt.line && !compact">{{ ' ' }}<span class="aether-radiogroup__line">{{ opt.line }}</span></template>
          <span v-if="!figures && !compact" class="aether-radiogroup__mark" aria-hidden="true">
            <svg viewBox="0 0 16 16" width="10" height="10" focusable="false">
              <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2" />
            </svg>
          </span>
        </template>
        <template v-else-if="variant !== 'dots' && variant !== 'bars'">{{ opt.label }}</template>
      </button>
    </OptionHint>
  </div>
</template>

<style scoped>
/* THE SEPARATE LOOK SPEAKS CHIP'S LANGUAGE. The joined look is in ui-kit.css.
 *
 * ui-kit.css carried two unconditional `.aether-property-editor__buttons` blocks, added in the
 * same commit, and the later won on source order. Lining them up against the rest of the kit shows
 * what the collision actually cost: the losing block was Chip's look (`--aether-radius`, a
 * selected-wash fill, accent text) and the winning one was the tab strip's (`--aether-panel` fill,
 * `--aether-ink` text, weight 600). So an enum group has been rendering as a visual twin of the
 * tab strip it is not: the exact confusion this component was extracted to end, made worse by
 * being invisible in the source.
 *
 * The active state therefore matches Chip, which is the kit's other single-value toggle: a value
 * is CHOSEN, and chosen reads as the accent wash everywhere else in this kit. The joined look keeps
 * panel/ink, the strip's own.
 *
 * `--aether-selected*` rather than `--aether-cool*`, which is where this departs from the dead
 * block's literal text: the two resolve to the same colour (the kit defines --aether-selected as
 * var(--aether-cool)) but only one of them says WHY it is that colour. Chip uses the selected
 * tokens; a radio's active option is the same idea and should move with them if a host ever
 * separates selection from the cool accent. */
.aether-radiogroup--separate {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}
/* `columns`: the options row after row in equal columns, each as wide as its column. The count of
   columns is set inline on the group, from the prop. */
.aether-radiogroup--separate.aether-radiogroup--grid {
  display: grid;
}
.aether-radiogroup--separate button {
  border: 1px solid var(--aether-line-strong);
  background: var(--aether-surface);
  color: var(--aether-ink-soft);
  border-radius: var(--aether-radius);
  padding: 5px 11px;
  font-size: 12.5px;
  font-family: inherit;
  cursor: pointer;
}
.aether-radiogroup--separate button.on {
  background: var(--aether-selected-wash);
  color: var(--aether-selected);
  /* currentColor, as Chip does: the active border follows the text colour. */
  border-color: currentColor;
  /* The one line the dead accent block did not carry, kept because BOTH the shipped look and Chip
     set it: weight is the part of "chosen" that survives when colour does not: a monochrome
     print, a high-contrast mode, or an option whose own colour is close to the ink. */
  font-weight: 600;
}
/* A toned option's words stay in the ink: a tone on its own wash measures under 4.5:1 for the warm one in the light
   palette, and the weight and the edge still say which is chosen. */
.aether-radiogroup--separate button.on[data-tone] {
  color: var(--aether-ink);
  border-color: var(--aether-selected);
}
.aether-radiogroup--separate button:disabled {
  cursor: default;
  opacity: 0.55;
}
/* THE DOTS LOOK: one dot per option, for options in an order where the labels would crowd the row
   (steps, pages). The label is each dot's accessible name and no tooltip is added: a dot is found by
   its place, and a caller that wants the label seen draws it beside the group.
   Off is a ring and on is filled, so the chosen dot differs in shape as well as in colour. The
   ring is --aether-faint, the kit's quietest text colour, which clears the 3:1 a part's edge needs.
   The button is the dot's box, larger than the dot and transparent: 24px with a mouse, the size
   WCAG 2.2 asks of a target, and the kit's dense touch floor under a coarse pointer, as a row of
   repeated options takes. The pressed look is the shared one (ui-kit.css reaches
   `.aether-radiogroup button`), painted over this round box. */
.aether-radiogroup--dots {
  /* Local geometry, as Slider's thumb: two numbers its rules agree on, not a theming surface. */
  --hit: 24px;
  --dot: 10px;
  display: flex;
  flex-wrap: wrap;
}
.aether-radiogroup--dots button {
  box-sizing: border-box;
  display: grid;
  place-items: center;
  width: var(--hit);
  height: var(--hit);
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: transparent;
  font: inherit;
  cursor: pointer;
}
.aether-radiogroup--dots button::before {
  content: '';
  box-sizing: border-box;
  width: var(--dot);
  height: var(--dot);
  border: 1.5px solid var(--aether-faint);
  border-radius: 50%;
}
@media (hover: hover) {
  .aether-radiogroup--dots button:hover:not(.on):not(:disabled)::before {
    border-color: var(--aether-ink);
  }
}
.aether-radiogroup--dots button.on::before {
  border-color: var(--aether-selected);
  background: var(--aether-selected);
}
.aether-radiogroup--dots button:disabled {
  cursor: default;
  opacity: 0.55;
}
/* Inside the dot's box, which touches its neighbours' boxes: a ring outside it would cross theirs. */
.aether-radiogroup--dots button:focus-visible {
  outline: 2px solid var(--aether-cool);
  outline-offset: -2px;
}
/* A step already seen (`seen`): its ring in the cool ink, which keeps the ring's 3:1, and a wash of
   the softer cool inside it. The chosen dot keeps the chosen look over it, filled. */
.aether-radiogroup--dots button[data-seen]:not(.on)::before {
  border-color: var(--aether-cool);
  background: color-mix(in srgb, var(--aether-cool-soft) 45%, transparent);
}
/* THE BARS LOOK is the dots drawn as bars (the root carries both classes): a bar per option, sharing
   the row's width, the button the bar's box at the dot's height and the bar a line across it.
   Unseen, the line is the faint ink at 70%, FileDrop's edge, which keeps 3:1 on the light and the
   timber surfaces (the strong line measures 1.65:1 on timber). Seen, it is the cool and the softer
   cool mixed half and half: the softer cool alone measures 2.7:1 on the light surface. Chosen, it is
   the selection colour and 6px where the rest are 4px, so it differs in shape as a chosen dot does,
   and from a seen bar in the dark theme, where the two colours are close. StepControl's course test
   paints each on its surface in the kit's palette and the gallery's two themes. */
.aether-radiogroup--bars {
  flex-wrap: nowrap;
  gap: 6px;
}
.aether-radiogroup--bars button {
  flex: 1 1 0;
  width: auto;
  min-width: 12px;
  border-radius: 6px;
}
.aether-radiogroup--bars button::before {
  width: 100%;
  height: 4px;
  border: 0;
  border-radius: 3px;
  background: color-mix(in srgb, var(--aether-faint) 70%, transparent);
}
.aether-radiogroup--bars button[data-seen]:not(.on)::before {
  background: color-mix(in srgb, var(--aether-cool) 50%, var(--aether-cool-soft));
}
.aether-radiogroup--bars button.on::before {
  height: 6px;
  background: var(--aether-selected);
}
@media (hover: hover) {
  .aether-radiogroup--bars button:hover:not(.on):not(:disabled)::before {
    background: var(--aether-ink-soft);
  }
}
/* THE TILES LOOK: a card per option, its label a title in the display face and its line under it,
   with a round mark in the top corner. Chosen is the selection colour, as in the separate look: the
   border doubled by an inset ring, the selection wash behind, the title in the colour and the mark
   filled with a tick in the surface colour. The mark differs in fill as well as colour, so the chosen
   tile still reads where colour does not. The end padding keeps a long title clear of the mark. A
   word wider than that room, as a wide face draws one, breaks inside it rather than running under
   the mark. */
.aether-radiogroup--tiles {
  display: grid;
  gap: 10px;
}
.aether-radiogroup--tiles button {
  position: relative;
  box-sizing: border-box;
  display: grid;
  align-content: start;
  justify-items: start;
  gap: 2px;
  width: 100%;
  height: 100%;
  padding: 12px 34px 12px 14px;
  border: 1px solid var(--aether-line-strong);
  border-radius: var(--aether-radius);
  background: var(--aether-surface);
  color: var(--aether-ink);
  font: inherit;
  text-align: start;
  overflow-wrap: anywhere;
  cursor: pointer;
  transition:
    border-color 120ms ease,
    background-color 120ms ease,
    box-shadow 120ms ease;
}
@media (hover: hover) {
  .aether-radiogroup--tiles button:hover:not(.on):not(:disabled) {
    border-color: var(--aether-ink-soft);
  }
}
.aether-radiogroup--tiles button.on {
  border-color: var(--aether-selected);
  background: var(--aether-selected-wash);
  box-shadow: inset 0 0 0 1px var(--aether-selected);
}
.aether-radiogroup--tiles button:disabled {
  cursor: default;
  opacity: 0.55;
}
.aether-radiogroup__title {
  font-family: var(--aether-font-display);
  /* A title's size, larger than any control text: the tile is read by its title first. */
  font-size: 22px;
  font-weight: var(--aether-weight-strong);
  letter-spacing: -0.01em;
  line-height: 1.15;
}
.aether-radiogroup--tiles button.on .aether-radiogroup__title {
  color: var(--aether-selected);
}
.aether-radiogroup__line {
  font-size: var(--aether-control-font-size);
  color: var(--aether-ink-soft);
  font-variant-numeric: tabular-nums;
}
.aether-radiogroup__mark {
  position: absolute;
  top: 10px;
  inset-inline-end: 10px;
  display: grid;
  place-items: center;
  box-sizing: border-box;
  width: 16px;
  height: 16px;
  border: 1px solid var(--aether-line-strong);
  border-radius: 50%;
  color: transparent;
}
.aether-radiogroup--tiles button.on .aether-radiogroup__mark {
  border-color: var(--aether-selected);
  background: var(--aether-selected);
  color: var(--aether-surface);
}
.aether-radiogroup--tiles button:focus-visible {
  outline: 2px solid var(--aether-cool);
  outline-offset: 2px;
}
/* THE FIGURES: a tiles group whose options carry drawings. Each tile is the drawing over a short label, centred,
   with no mark: the chosen tile is told apart by its doubled edge and its wash, which hold where colour does not,
   and its label keeps the ink, which a small label on the wash needs for its contrast. */
.aether-radiogroup--figures {
  gap: 8px;
}
.aether-radiogroup--figures button {
  align-content: center;
  justify-items: center;
  gap: 6px;
  padding: 14px 8px;
  text-align: center;
}
.aether-radiogroup--figures .aether-radiogroup__title,
.aether-radiogroup--figures button.on .aether-radiogroup__title {
  font-family: inherit;
  font-size: var(--aether-control-font-size);
  letter-spacing: 0;
  line-height: 1.3;
  color: var(--aether-ink);
}
.aether-radiogroup__drawing {
  display: grid;
  place-items: center;
  min-width: 48px;
  height: 36px;
  font-size: 28px;
  color: var(--aether-ink);
}
/* THE COMPACT TILES (`size="compact"`): a square per option at the tool size, holding its drawing alone at the tool
   icon size, in a row that wraps, 4 px apart as a row of tools is. Chosen is the tiles' own look, the edge doubled
   and the wash behind. The ring sits 1 px out, inside the 4 px gap, so it does not cross a neighbour's edge. */
.aether-radiogroup--compact {
  gap: 4px;
}
.aether-radiogroup--compact:not(.aether-radiogroup--grid) {
  display: flex;
  flex-wrap: wrap;
}
.aether-radiogroup--compact button {
  place-content: center;
  justify-items: center;
  min-width: var(--aether-button-height-tool);
  width: auto;
  height: var(--aether-button-height-tool);
  padding: 0 6px;
}
.aether-radiogroup--compact.aether-radiogroup--figures button {
  width: var(--aether-button-height-tool);
  padding: 0;
}
.aether-radiogroup--compact .aether-radiogroup__drawing {
  min-width: 0;
  height: auto;
  font-size: var(--aether-icon-size-tool);
}
.aether-radiogroup--compact .aether-radiogroup__title {
  font-family: inherit;
  font-size: var(--aether-control-font-size);
  letter-spacing: 0;
}
.aether-radiogroup--compact button:focus-visible {
  outline-offset: 1px;
}
@media (pointer: coarse) {
  .aether-radiogroup--dots {
    --hit: var(--aether-touch-dense);
  }
  /* The separate buttons are a row of repeated options too, so they take the dense floor the joined
     strip and Chip take (ui-kit.css). Without it they drew at their mouse height under a finger. */
  .aether-radiogroup--separate button {
    min-height: var(--aether-touch-dense);
  }
}
/* The kit's ring, carried over unchanged. It was already there: ui-kit.css named
   `.aether-property-editor__buttons button:focus-visible` in the shared block; so this is the
   same declaration under the new selector, at the OUTSIDE offset that block gives standalone
   controls. The inset variant beside it exists only for the joined look, which clips its children's
   corners with `overflow: hidden`; nothing clips this group, so outside is right. */
.aether-radiogroup--separate button:focus-visible {
  outline: 2px solid var(--aether-cool);
  outline-offset: 2px;
}
</style>
