<script setup lang="ts">
/* A collapsible panel. See DisclosureProps in ../core/types for why this is a button + region
 * rather than a <details>/<summary>, which would have given the keyboard and screen-reader
 * contract for free.
 *
 * Controlled: the caller owns `open`. `v-model:open` is the intended binding.
 *
 * Emits:
 *   update:open: (boolean) the state the caller should move to
 */
import { nextTick, useId, useTemplateRef } from 'vue'
import type { DisclosureProps } from '../core/types'

const props = withDefaults(defineProps<DisclosureProps>(), {
  open: false,
  meta: undefined,
  disabled: false,
  variant: 'panel',
  native: false,
  chevron: 'start',
})

const emit = defineEmits<{
  'update:open': [boolean]
}>()

/* An empty <slot name="aside" /> renders no element and a flex gap applies only between items, so only
 * `head` is branched on. */
const slots = defineSlots<{
  /** The collapsible content. */
  default?: () => unknown
  /** Rich content drawn in the toggle in place of the label and meta: a name, a colour ramp, a value. The
   *  head stays one button, the chevron first, so the slot holds drawn content and no control (a control
   *  goes in `aside`). `label` stays the toggle's accessible name (aria-label), so what the slot draws
   *  must say what `label` says. */
  head?: () => unknown
  /** Header controls that must stay reachable while COLLAPSED: a link, a menu, a status badge.
   *  Renders as a SIBLING of the toggle, never inside it, so it is its own tab stop. */
  aside?: () => unknown
}>()

/* aria-controls needs an IDREF, and the region is not the caller's element to name. useId arrived
 * in Vue 3.5 (this kit's peer floor), so it is stable across SSR without a module-level counter.
 * Caveat worth knowing: useId is unique per APP, not per document: a page that mounts several Vue
 * apps hands each one its own `v-0`, and colliding ids would make one panel's toggle point at
 * another's region. Vue's remedy is `app.config.idPrefix`, which only the host can set. Every
 * current consumer mounts one app per page, so none of them hits it. */
const regionId = useId()

/* THE NATIVE RENDERING stays controlled. With script, a press on the summary asks the caller and the
   browser's own toggle is prevented, as the button asks. A toggle the browser makes itself (find in
   page opening it) asks too, and the element then takes back what `open` says, so the caller's
   answer decides both ways. With no script nothing intercepts, and the element opens by itself. */
const details = useTemplateRef<HTMLDetailsElement>('details')
function press() {
  if (!props.disabled) emit('update:open', !props.open)
}
function onToggle() {
  const el = details.value
  if (!el || el.open === props.open) return
  emit('update:open', el.open)
  nextTick(() => {
    if (el.open !== props.open) el.open = props.open
  })
}
</script>

<template>
  <details
    v-if="native"
    ref="details"
    class="aether-disclosure aether-disclosure--native"
    :class="{ 'aether-disclosure--open': open, 'aether-disclosure--quiet': variant === 'quiet' }"
    :open="open"
    @toggle="onToggle"
  >
    <!-- A summary is the details element's own toggle, in the tab order, and Enter and Space reach it
         as a click; the lint rules do not count it among the interactive elements. -->
    <!-- eslint-disable-next-line vuejs-accessibility/click-events-have-key-events, vuejs-accessibility/no-static-element-interactions -->
    <summary
      class="aether-disclosure__head aether-disclosure__toggle"
      :aria-disabled="disabled || undefined"
      :tabindex="disabled ? -1 : undefined"
      :aria-label="slots.head ? label : undefined"
      @click.prevent="press"
    >
      <span v-if="chevron !== 'end'" class="aether-disclosure__chev" aria-hidden="true"></span>
      <span v-if="slots.head" class="aether-disclosure__content"><slot name="head" /></span>
      <span v-else class="aether-disclosure__labels">
        <span class="aether-disclosure__label">{{ label }}</span>
        <span v-if="props.meta" class="aether-disclosure__meta">{{ props.meta }}</span>
      </span>
      <span v-if="chevron === 'end'" class="aether-disclosure__chev" aria-hidden="true"></span>
    </summary>
    <div class="aether-disclosure__region">
      <div class="aether-disclosure__body"><slot /></div>
    </div>
  </details>
  <div
    v-else
    class="aether-disclosure"
    :class="{ 'aether-disclosure--open': open, 'aether-disclosure--quiet': variant === 'quiet' }"
  >
    <div class="aether-disclosure__head">
      <button
        class="aether-disclosure__toggle"
        type="button"
        :aria-expanded="open"
        :aria-controls="regionId"
        :disabled="disabled"
        :aria-label="slots.head ? label : undefined"
        @click="emit('update:open', !open)"
      >
        <span v-if="chevron !== 'end'" class="aether-disclosure__chev" aria-hidden="true"></span>
        <span v-if="slots.head" class="aether-disclosure__content"><slot name="head" /></span>
        <span v-else class="aether-disclosure__labels">
          <span class="aether-disclosure__label">{{ label }}</span>
          <span v-if="props.meta" class="aether-disclosure__meta">{{ props.meta }}</span>
        </span>
        <span v-if="chevron === 'end'" class="aether-disclosure__chev" aria-hidden="true"></span>
      </button>
      <slot name="aside" />
    </div>

    <!-- `hidden="until-found"` rather than a CSS `display: none`, and it is the one thing a
         <details> gave for free that had to be rebuilt deliberately: it keeps the collapsed text
         reachable by the browser's find-in-page, which then fires `beforematch` so we can tell the
         caller to open. A plain `display: none` makes Ctrl+F silently miss everything inside every
         collapsed panel on the page.
         `.attr` is load-bearing: `hidden` is a DOM property as well as an attribute, and assigning
         the string through the property path risks it coercing to a plain boolean and collapsing
         back to a bare `hidden` -- which still hides, but loses findability without erroring.
         Browsers that do not know `until-found` treat the unknown value as plain hidden, so the
         degradation is the old behaviour.
         This choice does NOT cost the reveal animation, which was the open question when the first
         consumer adopted it: see the transition block in the styles below for how the two coexist
         and what the trade is. -->
    <div
      :id="regionId"
      class="aether-disclosure__region"
      :hidden.attr="open ? undefined : 'until-found'"
      @beforematch="emit('update:open', true)"
    >
      <!-- The padding and top border live on this inner element, not on the region. `until-found`
           hides the region's CONTENTS (content-visibility) while the region itself keeps its own
           box -- so padding and a border declared on the region would paint as a stray strip under
           the header of every closed panel. -->
      <div class="aether-disclosure__body"><slot /></div>
    </div>
  </div>
</template>

<style scoped>
.aether-disclosure {
  border: 1px solid var(--aether-line);
  /* The SURFACE radius, not the control one: see the token's note in ui-kit.css. This was a
     literal 8px here and again in Card, so the two panels a consumer stacks in one column agreed
     only by coincidence. */
  border-radius: var(--aether-radius-surface);
  background: var(--aether-disclosure-ground);
  overflow: hidden;
}
/* The head is a plain row, NOT the click target: only .aether-disclosure__toggle toggles, so
   `cursor: pointer` belongs there; on the head it would advertise the aside as a toggle.
   The box-sizing is stated because the 44px floor in the coarse block below counts the head's
   padding only under border-box. Under a consumer's content-box the same floor draws the head
   64px, the padding added to it. */
.aether-disclosure__head {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 14px;
}
@media (hover: hover) {
  .aether-disclosure__head:hover {
    background: var(--aether-panel);
  }
}
/* The toggle has to read as header text, so it carries no button chrome -- which means undoing
   the font, colour, padding and alignment a UA stylesheet imposes on <button>.
   `min-width: 0` lets it shrink so a long label truncates instead of shoving the aside out. */
/* At least the kit's small button height: a head of one short line draws its toggle as tall as a
   CopyButton beside it, whatever the head's font. */
.aether-disclosure__toggle {
  flex: 1 1 auto;
  min-width: 0;
  min-height: var(--aether-button-height-small);
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  color: inherit;
  text-align: left;
  cursor: pointer;
}
.aether-disclosure__toggle:disabled {
  cursor: default;
  opacity: 0.55;
}
/* Own focus ring rather than the shared one in ui-kit.css: scoping adds an attribute selector to
   these rules, so a global ring would lose the specificity contest against them. */
.aether-disclosure__toggle:focus-visible {
  outline: 2px solid var(--aether-cool);
  outline-offset: 3px;
  border-radius: 4px;
}
/* A CSS border triangle, not a `▸` glyph. The glyph was the first attempt and it rendered as a
   speck: at 11px in --aether-faint it was smaller and weaker than the marker on the gallery's own
   panels, so the component looked less finished than the thing it was meant to replace. A border
   triangle is font-independent (a glyph's size and weight vary with whatever font the host sets),
   crisp at any DPI, and takes a token via currentColor. --aether-ink-soft rather than --aether-faint
   because this is the affordance that says the panel opens; faint is for incidental metadata.
   Its size is --aether-disclosure-chevron-size, the triangle's height: the width is five eighths of it,
   so the default 8px draws a triangle 5px wide and 8px tall. */
.aether-disclosure__chev {
  flex: none;
  width: 0;
  height: 0;
  border-left: calc(var(--aether-disclosure-chevron-size) * 5 / 8) solid currentColor;
  border-top: calc(var(--aether-disclosure-chevron-size) / 2) solid transparent;
  border-bottom: calc(var(--aether-disclosure-chevron-size) / 2) solid transparent;
  color: var(--aether-ink-soft);
  transition: transform 0.15s ease;
}
.aether-disclosure--open .aether-disclosure__chev {
  transform: rotate(90deg);
}
.aether-disclosure__labels {
  min-width: 0;
}
/* The caller's rich head, on one line with the chevron, taking the row's width so a value can sit at its end. */
.aether-disclosure__content {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 8px;
}
.aether-disclosure__label {
  display: block;
  font-weight: 600;
  font-size: 14px;
}
.aether-disclosure__meta {
  display: block;
  color: var(--aether-faint);
  font-size: 12px;
}
/* ---- the reveal ---- */
/* This used to be a CSS Grid `0fr -> 1fr` row, which is the usual clever way to animate to an
   unmeasured `auto` height. Replaced after live testing (not spec-reading) turned up two
   independent ways it silently failed to open at all -- aria-expanded correct, the --open
   class correct, the `hidden` attribute correctly removed, and the row still measured as a few
   px, in a fixed reveal-does-not-happen way that survived a full close/reopen cycle:

     1. `transition-behavior: allow-discrete` on content-visibility (the previous version of
        this comment blamed only this, and it IS real: content-visibility stayed reported as
        "hidden" long after the attribute driving it was gone) -- but fixing that alone was not
        enough on its own.
     2. The grid row's OWN sizing: even with content-visibility genuinely visible and the body's
        real height measurable (262px in the case that exposed this), the region's
        grid-template-rows still computed near-zero. `.aether-disclosure__body` carries
        `overflow: hidden` for the clip this technique needs, and a grid item with overflow set
        gets an automatic minimum size of 0 -- which is supposed to bound only how far the item
        may SHRINK, not its preferred size, but is what this row's `1fr` measured against
        regardless of an explicit `min-height` override on the body.

   Two failure modes in one already-narrow technique is a pattern -- the
   grid-row auto-height trick depends on several still-settling engine behaviours agreeing with
   each other at once (content-visibility timing, grid track sizing against an overflow:hidden
   item, `until-found`'s own UA-level styling), and "worked when checked once" was never proof
   the combination is reliable.
   `max-height` costs a ceiling that has to be a real number rather than true `auto` -- 2000px,
   comfortably past any content this component holds today -- and animates slightly faster than
   ideal for a short panel, since the transition covers the fixed distance to that ceiling
   rather than the content's actual height. Both are the standard, known trade of this
   technique, and worth it for something that reliably opens: no grid, no discrete-property
   transition, nothing for `until-found`'s own styling to race.
   Behind `prefers-reduced-motion` because the setting is live for real users here, and because
   the Vuetify transition this replaces was gated the same way. With motion reduced the panel
   snaps, which is exactly the previous behaviour. */
.aether-disclosure__region {
  max-height: 0;
  overflow: hidden;
}
.aether-disclosure--open .aether-disclosure__region {
  max-height: 2000px;
}
@media (prefers-reduced-motion: no-preference) {
  .aether-disclosure__region {
    transition: max-height 0.22s ease;
  }
}
.aether-disclosure__body {
  overflow: hidden;
  border-top: 1px solid var(--aether-line);
  padding: 12px 14px;
}

/* ---- the native rendering ---- */
/* The summary is the head and the toggle at once, so it takes back the head's padding the toggle's
   rule cleared, and the browser's marker gives way to the chevron. The open state is read off the
   element's own `open`, not the class: with no script the element opens by itself and the class
   stays as it was drawn.
   A shut <details> lends its hidden content no width, where the button's region still measures its
   text, so in a holder that sizes its items by their content (a flex column at flex-start) the card
   drew as narrow as its head and widened as it opened. It fills its holder's width instead. */
.aether-disclosure--native:not(.aether-disclosure--quiet) {
  box-sizing: border-box;
  width: 100%;
}
.aether-disclosure--native > summary.aether-disclosure__head {
  padding: 10px 14px;
  margin: 0;
  list-style: none;
}
.aether-disclosure--native > summary::-webkit-details-marker {
  display: none;
}
.aether-disclosure--native > .aether-disclosure__region {
  max-height: none;
}
.aether-disclosure--native[open] .aether-disclosure__chev {
  transform: rotate(90deg);
}
.aether-disclosure--native:not([open]) .aether-disclosure__chev {
  transform: none;
}
.aether-disclosure--native > summary[aria-disabled='true'] {
  cursor: default;
  opacity: 0.55;
}
/* The card clips at its border, so the row's ring is drawn inside it. */
.aether-disclosure--native:not(.aether-disclosure--quiet) > summary:focus-visible {
  outline-offset: -2px;
}

/* ---- the quiet look ---- */
/* No card: the toggle is a line of small words in the faint ink, as wide as its words, and the region
   opens under it with no rule above. The chevron takes the words' ink. */
.aether-disclosure--quiet {
  border: 0;
  border-radius: 0;
  background: none;
  overflow: visible;
}
.aether-disclosure--quiet .aether-disclosure__head,
.aether-disclosure--quiet.aether-disclosure--native > summary.aether-disclosure__head {
  padding: 0;
}
@media (hover: hover) {
  .aether-disclosure--quiet .aether-disclosure__head:hover {
    background: none;
  }
  .aether-disclosure--quiet .aether-disclosure__toggle:hover {
    color: var(--aether-ink);
  }
}
.aether-disclosure--quiet .aether-disclosure__toggle {
  flex: 0 1 auto;
  width: max-content;
  max-width: 100%;
  min-height: 0;
  gap: 6px;
  color: var(--aether-faint);
  font-size: 12.5px;
}
.aether-disclosure--quiet .aether-disclosure__label {
  font-size: inherit;
  font-weight: 500;
}
.aether-disclosure--quiet .aether-disclosure__chev {
  color: inherit;
}
.aether-disclosure--quiet .aether-disclosure__body {
  border-top: 0;
  padding: 6px 0 0;
}

/* ---- touch targets ---- */
/* Last block in the file on purpose: `min-height` clamps the used height regardless of order, but
   these rules are a same-specificity contest with the ones above, so source order decides. */
@media (pointer: coarse) {
  /* The full 44px, not --aether-touch-dense: the dense floor is for controls that repeat inside a
     rail (chips, segments), and a full-width panel header is not one of those. Adjacent stacked
     panels mis-tap vertically, which is exactly what the larger figure is for. Mostly a floor --
     a two-line header already measures more than this. */
  /* The floor sits on the head and the toggle stretches over all of it, padding included, so the
     header is 44px tall and the whole of it takes the tap. It was the toggle that carried the
     floor, inside a head with 10px of padding on both sides, which drew a one-line header 64px
     tall. An invisible area past the header cannot reach 44px instead: the panel clips at its
     border (overflow: hidden, for its radius), so the row is where the tap area has to live.
     The toggle's own padding takes back what its negative margin gives the head, so the label
     stays where it was. */
  .aether-disclosure__head {
    min-height: var(--aether-touch);
  }
  .aether-disclosure__toggle {
    align-self: stretch;
    margin-block: -10px;
    padding-block: 10px;
  }
  /* The quiet line keeps its height in the text, and its 44px is an area past it, above and below,
     as Player's buttons take theirs; nothing clips it, as the quiet look draws no card. */
  .aether-disclosure--quiet .aether-disclosure__head {
    min-height: 0;
  }
  .aether-disclosure--quiet .aether-disclosure__toggle {
    position: relative;
    margin-block: 0;
    padding-block: 0;
  }
  .aether-disclosure--quiet .aether-disclosure__toggle::before {
    content: '';
    position: absolute;
    inset-inline: 0;
    inset-block: min(0px, calc((100% - var(--aether-touch)) / 2));
  }
}
</style>
