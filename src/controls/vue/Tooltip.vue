<script setup lang="ts">
/* A tooltip that survives being inside something with `overflow: hidden`; which is the only
 * reason it exists as a component rather than a CSS sibling.
 *
 * `popover` puts the surface in the TOP LAYER, outside every ancestor's overflow, clip, transform
 * and stacking context. Measured inside the kit's own Disclosure, whose __body clips by design: an
 * absolutely-positioned 260px surface showed 0 of 260px, the same surface as a popover showed 260.
 * There is no Teleport here and none is needed.
 *
 * Position comes from CSS anchor positioning, so the browser tracks the anchor through scroll and
 * resize itself: no listeners, no measuring loop. `position-try-fallbacks` does the collision flip.
 * Where anchor positioning is unsupported the popover still reaches the top layer (that half is
 * broadly available), and a small rect-based fallback places it.
 *
 * Three ways in, by who is asking. A fine pointer: hover after a dwell. The keyboard: focus, at once.
 * A finger: a tap on the trigger opens it and a second tap closes it, a finger held on any trigger opens
 * it, and a tap anywhere else, or Escape, closes it. A finger has no hover, and the focus a tap gives is not :focus-visible, so before
 * this a tooltip could not be opened on a touch screen at all.
 *
 * A tap toggles only where the trigger is not itself a control (a button, a link, a field). A tap on
 * a control does what the control does and nothing more: a tooltip left open after "Fit view" or
 * "Delete" would sit over the result of the action. A control that has something to say after its
 * action (a copy that says "Copied") opens its own tooltip through the exposed `show()`. */
import { onBeforeUnmount, onMounted, onUpdated, ref, useId } from 'vue'
import { addAnchorName } from './anchorName'

const props = withDefaults(
  defineProps<{
    /** The tooltip text. Plain string on purpose: rich content in a tooltip is unreachable by
     *  keyboard and awkward to reach by touch. Anything interactive belongs in a Menu or a Dialog. */
    text: string
    placement?: 'top' | 'bottom' | 'left' | 'right'
    /** The slot is a term in running text rather than a control: the tooltip draws it as an inline
     *  span the keyboard reaches (tabindex 0, no role), with a dotted underline and the kit's focus
     *  ring, and the caller's attributes go to that span. */
    term?: boolean
    /** The slot is a plain label that explains itself on demand: the tooltip draws it as the label with
     *  an info mark after it, a span the keyboard reaches as a term is, without the term's underline, and
     *  the caller's attributes go to that span. Where `term` is set too, the term is drawn. */
    label?: boolean
  }>(),
  { placement: 'bottom', term: false, label: false },
)
/* The caller's attributes go where the caller's element is: to the wrapper as before, or to the term
   the tooltip draws, so a data attribute or a class set on a term lands on the term. */
defineOptions({ inheritAttrs: false })

/** Dwell before showing on hover, in ms. Fine pointer only: keyboard focus shows immediately, because a
 *  keyboard user has already committed by landing on the control, and a tap shows immediately too. */
const DELAY = 400

const tip = ref<HTMLElement | null>(null)
const anchor = ref<HTMLElement | null>(null)
const id = `aether-tip-${useId()}`
const anchorName = `--${id}`
const shown = ref(false)
let timer: ReturnType<typeof setTimeout> | null = null
// True while keyboard focus opened the tip. Only such a tip answers to focus changes.
let fromFocus = false
/* A touch press on a trigger that is not a control, waiting for the click that completes the tap. A
   press the browser takes over for a scroll fires pointercancel and no click, so it never opens a tip.
   `tapWasOpen` is whether the tip was open when that press began, which is what the tap toggles. */
let tapping = false
let tapWasOpen = false
let watcher: MutationObserver | null = null
/** How long a finger holds a trigger before the tip opens, in ms: a press held that long is not a tap. */
const LONG_PRESS = 500
let pressTimer: ReturnType<typeof setTimeout> | null = null
/* Set when a long press opened the tip. The click that may end that press is then held back, so it
   neither toggles the tip shut nor reaches a control: a long press on a toolbar button asks for its
   name and does not press it. */
let longPressed = false

/* A tooltip does next to nothing until it is first reached. A table can hold several hundred of them,
   most never hovered, so at mount each draws its surface and its description (a screen reader reads the
   description without moving focus) and hears only the events that can reach it first: a pointer coming
   in, a press, focus and the browser's long-press menu. The first of these arms it: the rest of its
   listeners, the watch on its trigger and the surface's position. Its anchor name goes on the trigger
   when it shows. */
const armed = ref(false)

function arm() {
  const a = anchor.value
  if (armed.value || !a) return
  armed.value = true
  /* The click a long press ends is held back before the trigger hears it, so this listens in the capture
     phase. It is the DOM's own listener, not a Vue one: Vue stamps an event with the time its first Vue
     listener sees it and skips it in a listener attached no earlier, so a Vue listener here would see
     every click first and could keep the trigger's own handler from running. */
  a.addEventListener('click', onClickCapture, true)
  // A popup the trigger opened before the tip was armed is one the tip comes back after, once it closes.
  expandedSeen = triggerExpanded()
  watcher = new MutationObserver(onAnchorChange)
  watcher.observe(a, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'aria-expanded'] })
}

const supportsAnchor =
  typeof CSS !== 'undefined' && CSS.supports?.('position-anchor: --a') === true
/* Optional-called: jsdom implements neither showPopover nor the `popover`
   attribute, so an unguarded call throws on mount and breaks any consumer test that renders a
   tooltip. Where it is missing the `is-open` class carries visibility instead; see the
   `@supports not selector(:popover-open)` block, which only applies there. */
const supportsPopover =
  typeof HTMLElement !== 'undefined' &&
  Object.prototype.hasOwnProperty.call(HTMLElement.prototype, 'popover')

function clear() {
  if (timer) {
    clearTimeout(timer)
    timer = null
  }
}

function show() {
  clear()
  arm()
  if (!props.text) return
  const el = tip.value
  if (!el || shown.value || triggerExpanded()) return
  nameAnchor()
  if (supportsPopover) el.showPopover()
  shown.value = true
  if (!supportsAnchor) place()
}

function hide() {
  clear()
  fromFocus = false
  listenOutside(false)
  const el = tip.value
  if (!el || !shown.value) return
  if (supportsPopover) el.hidePopover()
  shown.value = false
}

function showAfterDelay() {
  clear()
  timer = setTimeout(show, DELAY)
}

/* The pointer's own answer, per event, rather than a media query: a touch laptop's finger is a touch
   and its trackpad is a mouse, and each is treated as what it is. A pen hovers, so it is a mouse here. */
const isTouch = (e: PointerEvent) => e.pointerType === 'touch'

const CONTROL = 'button, a[href], input, select, textarea, summary, label, [role="button"], [role="link"], [contenteditable]'
/* Whether the press landed on a control INSIDE the tooltip's own trigger. `closest` alone would also
   find a control that merely contains the whole tooltip, and that one is not this trigger. */
function onControl(target: EventTarget | null): boolean {
  const a = anchor.value
  const hit = target instanceof Element ? target.closest(CONTROL) : null
  return !!a && !!hit && a.contains(hit)
}

function onPointerEnter(e: PointerEvent) {
  arm()
  if (!isTouch(e)) showAfterDelay()
}
/* A touch pointer leaves the trigger the moment the finger lifts, which is the moment a tap is made. A tip that
   keyboard focus holds stays while that focus does: the pointer leaving ends only what the pointer began, and a
   trigger can move out from under a resting pointer as the page lays out again. */
function onPointerLeave(e: PointerEvent) {
  if (isTouch(e)) return
  if (fromFocus && shown.value && holdsFocus()) clear()
  else hide()
}
function onPointerDown(e: PointerEvent) {
  arm()
  tapping = false
  longPressed = false
  clearPress()
  if (!isTouch(e)) {
    hide()
    return
  }
  pressTimer = setTimeout(onLongPress, LONG_PRESS)
  if (onControl(e.target)) {
    hide()
    return
  }
  clear()
  tapping = true
  tapWasOpen = shown.value
}
function onPointerUp() {
  clearPress()
}
function onPointerCancel() {
  tapping = false
  clearPress()
}
function clearPress() {
  if (pressTimer) {
    clearTimeout(pressTimer)
    pressTimer = null
  }
}
/* A finger held on any trigger, a control included, opens the tip and keeps it open after the finger
   lifts, until a press elsewhere or Escape. */
function onLongPress() {
  clearPress()
  longPressed = true
  tapping = false
  show()
  if (shown.value) listenOutside(true)
}
/* A touch browser answers a held finger with a menu of its own, or by selecting the words under it, and
   may do so before the timer above. That answer opens the tip at once; on a trigger that is not a control
   the browser's own menu is not shown. A right click starts no timer, so it stays the page's. */
function onContextMenu(e: MouseEvent) {
  if (!pressTimer) return
  if (!onControl(e.target)) e.preventDefault()
  onLongPress()
}
function onClickCapture(e: MouseEvent) {
  if (!longPressed) return
  longPressed = false
  e.preventDefault()
  e.stopPropagation()
}
function onClick() {
  if (!tapping) return
  tapping = false
  if (tapWasOpen) {
    hide()
    return
  }
  show()
  if (shown.value) listenOutside(true)
}

/* While a tap holds the tip open, a press anywhere outside the trigger and Escape pressed anywhere
   close it: focus may be nowhere near the trigger, so the document is what hears them. The press is
   heard in the capture phase, so a page that stops its own bubbling still closes the tip. */
function onDocPointerDown(e: PointerEvent) {
  const a = anchor.value
  if (a && e.target instanceof Node && a.contains(e.target)) return
  hide()
}
function onDocKey(e: KeyboardEvent) {
  if (e.key === 'Escape') hide()
}
function listenOutside(on: boolean) {
  if (typeof document === 'undefined') return
  if (on) {
    document.addEventListener('pointerdown', onDocPointerDown, true)
    document.addEventListener('keydown', onDocKey, true)
  } else {
    document.removeEventListener('pointerdown', onDocPointerDown, true)
    document.removeEventListener('keydown', onDocKey, true)
  }
}

/* Keyboard focus shows the tip, and only that: the browser's own :focus-visible says whether the
   focus came from the keyboard. A pointer that focuses the trigger, and a script that returns focus
   to it when a Dialog closes, do not match, so they open nothing. Where the selector is not
   understood the question has no answer, and no tip is shown. */
function keyboardFocus(el: Element | null): boolean {
  try {
    return el?.matches(':focus-visible') === true
  } catch {
    return false
  }
}
function onFocusIn(e: FocusEvent) {
  arm()
  // A focus taken while the trigger's popup is open or closing is the popup's, handed back (below).
  if (expandedSeen) return
  if (keyboardFocus(e.target as Element | null)) {
    show()
    fromFocus = shown.value
  }
}

/* A trigger whose popup is open says so with aria-expanded: a Menu's button, a disclosure. The attribute is
   looked for anywhere in the slot, so a button the caller wraps in a span of its own counts as well as one
   that is the slot's first element. The tip stands down while the popup is open, so it does not lie over
   it, and stays down on the focus the popup hands back to the trigger as it closes. `expandedSeen` holds
   from the moment the attribute is seen set until the task after its clearing is heard. That covers a focus
   handed back before the attribute clears, and one handed back after it in the same task: in Vue's next
   tick or a promise chain. A focus handed back from a later task, such as a timer, opens the tip as any
   other keyboard focus does. The next focus the trigger takes opens it. */
function triggerExpanded(): boolean {
  return anchor.value?.querySelector('[aria-expanded="true"]') != null
}
let expandedSeen = false
let expandedClear: ReturnType<typeof setTimeout> | null = null
function onExpandedChange() {
  if (expandedClear) clearTimeout(expandedClear)
  expandedClear = null
  if (triggerExpanded()) {
    expandedSeen = true
    if (shown.value) hide()
    return
  }
  if (expandedSeen) expandedClear = setTimeout(() => {
    expandedClear = null
    expandedSeen = false
  })
}

/* A trigger removed or disabled while it holds focus can fire no focusout, so the listeners above never
   hear it go. What is left is the anchor's own change: a tip that keyboard focus opened hides once focus
   is no longer on an enabled control inside the anchor. */
function holdsFocus(): boolean {
  const a = anchor.value
  const f = document.activeElement
  return !!a && !!f && a.contains(f) && !f.matches(':disabled')
}

function onAnchorChange() {
  onExpandedChange()
  if (fromFocus && shown.value && !holdsFocus()) hide()
}

/* Only runs where CSS anchor positioning is missing. Deliberately one-shot rather than tracked on
   scroll: a tooltip is dismissed by the very movement that would invalidate its position, so a
   listener would fire only to reposition something about to disappear. */
function place() {
  const el = tip.value
  const a = anchor.value
  if (!el || !a) return
  const r = a.getBoundingClientRect()
  const t = el.getBoundingClientRect()
  const gap = 6
  let top = r.bottom + gap
  let left = r.left + r.width / 2 - t.width / 2
  if (props.placement === 'top') top = r.top - t.height - gap
  if (props.placement === 'left') {
    top = r.top + r.height / 2 - t.height / 2
    left = r.left - t.width - gap
  }
  if (props.placement === 'right') {
    top = r.top + r.height / 2 - t.height / 2
    left = r.right + gap
  }
  el.style.top = `${Math.max(4, Math.min(top, innerHeight - t.height - 4))}px`
  el.style.left = `${Math.max(4, Math.min(left, innerWidth - t.width - 4))}px`
}

/* aria-describedby goes on the TRIGGER, which is the caller's element inside the slot; so it is
 * set imperatively rather than bound.
 *
 * And it is set only when the tooltip says something the accessible name does not. Half the real
 * call sites are label restatements on icon buttons ("Fit view" on a button already labelled "Fit
 * view"), where a description would make a screen reader read the same words twice. */
const FOCUSABLE =
  'button, a[href], input, select, textarea, summary, [role="button"], [role="link"], [contenteditable], [tabindex]:not([tabindex="-1"])'
/** The element the tip describes and anchors to: the slot's first element where it can take focus, else the first
 *  element inside it that can, such as a button the caller wraps in a span, else the slot's first element. */
function describedTrigger(): HTMLElement | null {
  const first = anchor.value?.firstElementChild as HTMLElement | null
  if (!first || first.matches(FOCUSABLE)) return first
  return first.querySelector<HTMLElement>(FOCUSABLE) ?? first
}

function wireTrigger() {
  const trigger = describedTrigger()
  if (!trigger) return
  const name = (trigger.getAttribute('aria-label') || trigger.textContent || '').trim()
  const restatesName = name.toLowerCase() === props.text.trim().toLowerCase()
  if (restatesName || !props.text) trigger.removeAttribute('aria-describedby')
  else trigger.setAttribute('aria-describedby', id)
  wiredText = props.text
}
/* Wired once mounted, and again only when the words change: hooks rather than a watcher, which would
   cost each of several hundred tips an effect and a queued job at mount. */
let wiredText: string | null = null
onMounted(wireTrigger)
onUpdated(() => {
  if (props.text !== wiredText) wireTrigger()
})

/* anchor-name goes on the TRIGGER, not on the wrapper. The wrapper is `display: contents` so it adds
   nothing to layout; and an element with `display: contents` generates no box, which means it cannot be
   an anchor at all. Named there, the popover silently fell back to the viewport corner. Anchoring to the
   trigger is also what you actually want: the tooltip should track the button. It is named as the tip
   shows, so a trigger the slot has replaced since is the one named, and a tip never shown names none:
   every named anchor is one more the browser tracks through each layout. */
function nameAnchor() {
  const trigger = describedTrigger()
  if (supportsAnchor && trigger) addAnchorName(trigger, anchorName)
}

/* For a control that has something to say once its own action is done (a copy that says "Copied" or
   "Not copied"): a tap on a control opens no tip by itself, so that control asks for it. */
defineExpose({ show, hide })

function onKey(e: KeyboardEvent) {
  // Escape dismisses a tooltip without closing whatever is behind it.
  if (e.key === 'Escape' && shown.value) hide()
}

/* The wrapper's listeners: those that can reach a tip first, then all of them. An event after the arming one
   comes in a later task, when the armed set is on the wrapper; the browser's own long-press menu can come in
   the task of the press, so its listener is there from the start (it acts only on a press that is held). */
const atRest = { pointerenter: onPointerEnter, pointerdown: onPointerDown, focusin: onFocusIn, contextmenu: onContextMenu }
const whenArmed = {
  ...atRest,
  pointerleave: onPointerLeave,
  pointerup: onPointerUp,
  pointercancel: onPointerCancel,
  click: onClick,
  focusout: hide,
  keydown: onKey,
}

onBeforeUnmount(() => {
  clear()
  clearPress()
  anchor.value?.removeEventListener('click', onClickCapture, true)
  listenOutside(false)
  watcher?.disconnect()
  if (expandedClear) clearTimeout(expandedClear)
  // A popover left open while its element is removed leaves a stranded surface in the top layer.
  if (shown.value && supportsPopover) tip.value?.hidePopover()
})
</script>

<template>
  <!-- A wrapper, not a control. The interactive element is the caller's, inside the slot; these
       listeners only observe it: pointer and focus to open, Escape to dismiss without closing
       whatever is behind. Moving them onto the trigger would mean reaching into slotted content
       and rewriting a caller's own element. -->
  <!-- eslint-disable-next-line vuejs-accessibility/no-static-element-interactions -->
  <span
    ref="anchor"
    class="aether-tooltip__anchor"
    v-bind="term || label ? {} : $attrs"
    v-on="armed ? whenArmed : atRest"
  >
    <!-- A term is not a control: a tab stop with no role, which the tip describes. A tap on it opens
         the tip, as on any trigger that is not a control. -->
    <!-- eslint-disable-next-line vuejs-accessibility/no-noninteractive-tabindex -->
    <span v-if="term" class="aether-tooltip__term" tabindex="0" v-bind="$attrs"><slot /></span>
    <!-- A label is a tab stop with no role, as a term is; the mark after it says there is more to read. -->
    <!-- eslint-disable-next-line vuejs-accessibility/no-noninteractive-tabindex -->
    <span v-else-if="label" class="aether-tooltip__label" tabindex="0" v-bind="$attrs"
      ><slot /><svg class="aether-tooltip__mark" viewBox="0 0 16 16" aria-hidden="true">
        <circle cx="8" cy="8" r="6" />
        <path d="M8 7.2v4" />
        <circle class="aether-tooltip__dot" cx="8" cy="4.9" r="0.9" /></svg
    ></span>
    <slot v-else />
    <div
      :id="id"
      ref="tip"
      popover="manual"
      role="tooltip"
      class="aether-tooltip"
      :class="[`aether-tooltip--${placement}`, { 'is-open': shown }]"
      :style="armed ? (supportsAnchor ? { positionAnchor: anchorName } : { position: 'fixed' }) : undefined"
    >
      {{ text }}
    </div>
  </span>
</template>

<style scoped>
.aether-tooltip__anchor {
  display: contents;
}
/* Inline, so a term of several words wraps with its sentence; the underline is drawn on each line. The inline margin
   leaves room for the focus ring between the term and the words beside it: a space alone is narrower than the ring's
   reach, and the ring sat flush against them. */
.aether-tooltip__term {
  margin-inline: 0.2em;
  cursor: help;
  text-decoration: underline dotted var(--aether-ink-soft);
  text-underline-offset: 3px;
}
.aether-tooltip__term:focus-visible {
  outline: 2px solid var(--aether-cool);
  outline-offset: 1px;
  border-radius: 2px;
}
/* A label and its mark, on one line; the mark in the softer ink, at the icon size for a line of text. */
.aether-tooltip__label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: help;
}
.aether-tooltip__label:focus-visible {
  outline: 2px solid var(--aether-cool);
  outline-offset: 2px;
  border-radius: 2px;
}
.aether-tooltip__mark {
  flex: none;
  width: var(--aether-icon-size);
  height: var(--aether-icon-size);
  fill: none;
  stroke: var(--aether-ink-soft);
  stroke-width: 1.3;
}
.aether-tooltip__dot {
  fill: var(--aether-ink-soft);
  stroke: none;
}
/* A held finger is the tip's, so it does not select the words of a term or a label, and the browser
   lays no menu of its own over them. */
@media (pointer: coarse) {
  .aether-tooltip__term,
  .aether-tooltip__label {
    -webkit-touch-callout: none;
    -webkit-user-select: none;
    user-select: none;
  }
}
.aether-tooltip {
  /* The UA default for a popover is centred in the viewport with a border and padding; all of it
     has to be cleared before anything below applies. */
  margin: 0;
  border: 1px solid var(--aether-line-strong);
  border-radius: var(--aether-radius-small);
  padding: 5px 8px;
  max-width: 260px;
  width: max-content;
  /* A word longer than the widest line, such as a path or an id, breaks inside the bubble. */
  overflow-wrap: anywhere;
  background: var(--aether-panel);
  color: var(--aether-ink);
  font: inherit;
  font-size: 11.5px;
  line-height: 1.45;
  box-shadow: var(--aether-shadow);
  /* A tooltip must never eat a pointer event: it can appear under the cursor, and a surface that
     swallows the click makes the button beneath it feel broken. */
  pointer-events: none;
}
/* Only where `popover` is not understood. There, the attribute is inert and the element would
   otherwise render permanently visible, so visibility becomes ours to own. Guarded this way round
   because an unconditional `display: none` would BEAT the UA's `[popover]:popover-open` rule on
   specificity and stop the popover from ever appearing where it does work. */
@supports not selector(:popover-open) {
  .aether-tooltip {
    display: none;
  }
  .aether-tooltip.is-open {
    display: block;
    position: fixed;
  }
}
@supports (position-anchor: --a) {
  /* The tip tries the other side, then the crossing axis: a tip beside an anchor as wide as a phone
     fits on neither side, so it goes below, then above (`flip-start` turns right into bottom). With
     only the two flips the browser pushed it back inside the screen, over the anchor it explains. */
  .aether-tooltip {
    position: fixed;
    margin: 6px;
    position-try-fallbacks: flip-block, flip-inline, flip-start, flip-start flip-block;
  }
  .aether-tooltip--top {
    position-area: top;
  }
  .aether-tooltip--bottom {
    position-area: bottom;
  }
  .aether-tooltip--left {
    position-area: left;
  }
  .aether-tooltip--right {
    position-area: right;
  }
}
</style>
