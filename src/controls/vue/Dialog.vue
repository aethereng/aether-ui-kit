<script setup lang="ts">
/* A modal dialog, which is mostly a thin wrapper over <dialog> because the platform already does
 * the expensive parts. `showModal()` gives the top layer (so nothing an ancestor clips can clip
 * this), a real focus trap, `inert` on everything behind it, Escape-to-close, `::backdrop`, and
 * focus returned to whatever opened it. None of that is reimplemented here.
 *
 * What IS here: keeping the element in step with a controlled `open` prop, closing on a backdrop
 * click, and locking page scroll: the one thing showModal() does not do. And its form: on a window
 * narrower than `sheetBelow` it is a sheet on the window's foot, still the same modal <dialog>.
 *
 * A closed dialog draws none of its head, content or footer: only the empty <dialog> element stays,
 * so a query of the page finds the buttons of the open dialogs and of no closed one. The slots are
 * drawn when it opens and dropped when it closes, so what a slot keeps in its own components' state
 * starts afresh at each opening; a caller keeps what must last in its own state. */
import { computed, onBeforeUnmount, onMounted, ref, watch, type FunctionalComponent } from 'vue'
import { PANEL_FROM } from '../core/sidePane'
import SheetGrab from './SheetGrab.vue'

const props = withDefaults(
  defineProps<{
    open: boolean
    /** Accessible name for the dialog. Rendered as the heading unless the #title slot replaces it. */
    title?: string
    /** Matches the widest call site seen in the wild; a caller with different content overrides it. */
    maxWidth?: string
    /** Escape and backdrop clicks close it. Set false for a dialog with unsaved work in it, and
     *  give the user an explicit way out: a dialog with no exit is worse than a dismissible one. */
    dismissible?: boolean
    /** Where it stands. 'center' (the default) in the middle of the window; 'top-end' in the window's top end
     *  corner, under a header, as a small sheet beside what opened it: a list of keyboard shortcuts. It is
     *  modal in both: the page behind is inert and dimmed, and Escape and a press outside close it. */
    placement?: 'center' | 'top-end'
    /** The window width, in CSS pixels, below which it is a sheet on the window's foot at any placement: the full
     *  width, its top corners rounded and its footer last. The default is PANEL_FROM, the width below which
     *  SidePane is a sheet; 0 keeps it a dialog at every width. */
    sheetBelow?: number
  }>(),
  { title: undefined, maxWidth: '720px', dismissible: true, placement: 'center', sheetBelow: PANEL_FROM },
)

const emit = defineEmits<{ 'update:open': [value: boolean] }>()

const el = ref<HTMLDialogElement | null>(null)
let restoreOverflow: string | null = null
/** Whether this opening's close has been asked for already (askClosed, below). */
let closeAsked = false
/** Whether the element closed itself (Escape) while `open` still reads true: a parent that has not
 *  taken the close it was asked for. Cleared when `open` goes false. */
const selfClosed = ref(false)
/** The head, content and footer are drawn while the dialog is open, and only then. */
const drawn = computed(() => props.open && !selfClosed.value)

/* Whether the window is narrower than `sheetBelow`, from a media query that reports each crossing, so the dialog
   changes form while open. No matchMedia (jsdom, a server render) reads as wide: the dialog in its placement. */
const sheet = ref(false)
let narrow: MediaQueryList | null = null
function readNarrow() {
  sheet.value = narrow?.matches ?? false
}
watch(
  () => props.sheetBelow,
  (below) => {
    narrow?.removeEventListener('change', readNarrow)
    const media = typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    narrow = below > 0 && media ? window.matchMedia(`(width < ${below}px)`) : null
    narrow?.addEventListener('change', readNarrow)
    readNarrow()
  },
  { immediate: true },
)

/* showModal() throws InvalidStateError if the dialog is already open, and close() on a closed
   dialog fires a spurious `close` event; so both are guarded on the element's own state rather
   than on the prop, which can be set to what it already is. */
/* showModal is optional-called because it does not exist everywhere the component might be
   constructed: jsdom has <dialog> but not showModal, so an unguarded call throws on mount and
   takes down any consumer's test that renders a dialog. Setting `open` is the degraded path: a
   non-modal dialog is still visible and still closes, it simply loses the top layer and the trap. */
function sync(open: boolean) {
  const d = el.value
  if (!d) return
  if (open && !d.open) {
    closeAsked = false
    if (typeof d.showModal === 'function') d.showModal()
    else d.open = true
    /* The one gap in the native behaviour: the page behind a modal still scrolls. Storing the
       previous value rather than assuming '' matters for a host that already had it set. */
    restoreOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
  } else if (!open && d.open) {
    closeAsked = true
    if (typeof d.close === 'function') d.close()
    else d.open = false
    /* Unconditional, and NOT left to the `close` event. Measured in Chrome 148: showModal()
       followed by close() fires no `close` event at all (checked synchronously and after a task);
       so a component that cleans up there leaves the page permanently unscrollable. release() is
       idempotent, so the handler below can also call it without doing this twice. */
    release()
  }
}

/* After the render ('post'): an opening draws the content first, so showModal() finds its controls
   and focuses the first of them; a closing drops the content, then closes the element. */
watch(
  () => props.open,
  (open) => {
    if (!open) selfClosed.value = false
    sync(open)
  },
  { flush: 'post' },
)
/* onMounted, not a watcher on the template ref: a ref watcher fires on the tick AFTER the element
   is assigned, so a dialog mounted with open=true would spend one frame closed and any test
   asserting straight after mount would see it shut. */
onMounted(() => props.open && sync(true))

function release() {
  if (restoreOverflow !== null) {
    document.body.style.overflow = restoreOverflow
    restoreOverflow = null
  }
}

/* Fires for Escape AND for close(). Cancelling a non-dismissible dialog has to preventDefault on
   `cancel` specifically: by the time `close` fires it has already gone. */
/* `cancel` is Escape, and it is the RELIABLE half of the pair: the browser fires it before closing,
   it is cancelable, and unlike `close` it actually arrives. So the state sync for a
   browser-initiated close hangs off this rather than off `close`. */
function onCancel(e: Event) {
  if (!props.dismissible) {
    e.preventDefault()
    return
  }
  release()
  askClosed()
}
function onClose() {
  release()
  if (el.value && !el.value.open && props.open) selfClosed.value = true
  askClosed()
}
/* One close asks the parent once. Escape fires `cancel` and then `close`, and a close made by `sync` can fire `close`
   too; each of those had emitted, so one close reached the parent two times. `closeAsked` is set by the first and by
   `sync` closing, and cleared when the dialog opens. A press outside asks every time, since a parent may refuse it and
   the dialog then stays open for the next. */
function askClosed() {
  if (closeAsked) return
  closeAsked = true
  emit('update:open', false)
}

/* A click on the backdrop lands on the <dialog> ELEMENT, not on any child: the backdrop is its
   pseudo-element and has no separate hit target. So "outside" means outside the element's own
   content box, which is what this compares. Without the rect check, a click on the padding would
   read as a backdrop click. */
function onClick(e: MouseEvent) {
  const d = el.value
  if (!d || !props.dismissible || e.target !== d) return
  const r = d.getBoundingClientRect()
  const outside =
    e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom
  if (outside) emit('update:open', false)
}

/* The head's holder. On a sheet it is the sheet's handle (SheetGrab, as SidePane's sheet draws it): the bar above the
   head, and a drag that starts anywhere on the head but on its close button. Elsewhere it adds nothing, and the head
   is the dialog's own child as before. */
const Bare: FunctionalComponent = (_, { slots }) => slots.default?.()
Bare.inheritAttrs = false

/* A drag on the handle pulls the sheet down after the pointer. Let go past half the sheet's height, it asks to close,
   as the close button does: the sheet settles at the nearer of its two places, open or gone, as SidePane's settles at
   the nearest height. Short of that, or on a parent that keeps it open, it springs back. A sheet that is not
   dismissible does not move. A tap does nothing. Escape and the close button are the keyboard's ways to close it. */
const pulled = ref<number | null>(null)
function onPull(down: number) {
  if (props.dismissible) pulled.value = Math.max(0, down)
}
function onLetGo(down: number | null) {
  const by = pulled.value
  pulled.value = null
  if (down !== null && by !== null && el.value && by > el.value.offsetHeight / 2) emit('update:open', false)
}
function onPullCancel() {
  pulled.value = null
}
const boxStyle = computed(() => {
  if (!sheet.value) return { maxWidth: props.maxWidth }
  return pulled.value === null ? undefined : { transform: `translateY(${pulled.value}px)` }
})

// A dialog unmounted while open would leave the page permanently unscrollable.
onBeforeUnmount(() => {
  release()
  narrow?.removeEventListener('change', readNarrow)
})
</script>

<template>
  <!-- The rule does not know a dialog element is interactive. The handler implements BACKDROP
       dismissal, which has no keyboard equivalent to add: Escape already closes a modal dialog
       natively and is handled above via `cancel`. A keyboard listener here would either duplicate
       that or invent a second way to do the same thing. -->
  <!-- eslint-disable-next-line vuejs-accessibility/click-events-have-key-events, vuejs-accessibility/no-static-element-interactions -->
  <dialog
    ref="el"
    class="aether-dialog"
    :class="sheet ? ['aether-dialog--sheet', { 'aether-dialog--pulled': pulled !== null }] : { 'aether-dialog--top-end': placement === 'top-end' }"
    :style="boxStyle"
    :aria-label="title"
    @cancel="onCancel"
    @close="onClose"
    @click="onClick"
  >
    <template v-if="drawn">
      <component :is="sheet ? SheetGrab : Bare" class="aether-dialog__top" @move="onPull" @release="onLetGo" @cancel="onPullCancel">
        <div class="aether-dialog__head">
          <slot name="title"><h2 v-if="title">{{ title }}</h2></slot>
          <button
            v-if="dismissible"
            type="button"
            class="aether-dialog__x"
            aria-label="Close"
            @click="emit('update:open', false)"
          >
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
              <path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
            </svg>
          </button>
        </div>
      </component>

      <div class="aether-dialog__body"><slot /></div>

      <div v-if="$slots.footer" class="aether-dialog__foot"><slot name="footer" /></div>
    </template>
  </dialog>
</template>

<style scoped>
.aether-dialog {
  /* width, not max-width: max-width is bound inline so a caller can change it. */
  width: calc(100vw - 32px);
  padding: 0;
  border: 1px solid var(--aether-line-strong);
  border-radius: var(--aether-radius-surface);
  background: var(--aether-surface);
  color: var(--aether-ink);
  box-shadow: var(--aether-shadow);
  font: inherit;
}
/* In the top end corner, under the host's header (--aether-dialog-corner-top), with the page's gutter at the end. The block end margin takes the
   rest, so the sheet is as tall as its content. A narrow window leaves the gutter on both sides, as in the middle. */
.aether-dialog--top-end {
  margin-block: var(--aether-dialog-corner-top) auto;
  margin-inline: auto 16px;
  box-shadow: var(--aether-shadow-hover);
}
/* Below `sheetBelow`, a sheet on the window's foot: the full width, as tall as its content up to the browser's cap on a
   modal's height, a rule along its top only and its top corners at the surface step. Its head has no rule under it,
   and its footer, last, takes the foot's safe area and shares its row among its buttons. */
.aether-dialog--sheet {
  width: 100%;
  max-width: none;
  margin: auto 0 0;
  border-width: 1px 0 0;
  border-radius: var(--aether-radius-surface) var(--aether-radius-surface) 0 0;
  box-shadow: var(--aether-sheet-shadow);
}
.aether-dialog--sheet .aether-dialog__head {
  box-sizing: border-box;
  min-height: 48px;
  padding: 0 8px 0 16px;
  border-bottom: 0;
}
/* The sheet's close is a larger mark in a larger box, for a thumb: two pixels over the icon size, in a 40px square. */
.aether-dialog--sheet .aether-dialog__x {
  width: 40px;
  height: 40px;
}
.aether-dialog--sheet .aether-dialog__x svg {
  width: calc(var(--aether-icon-size) + 2px);
  height: calc(var(--aether-icon-size) + 2px);
}
.aether-dialog--sheet .aether-dialog__body {
  padding-top: 4px;
}
.aether-dialog--sheet .aether-dialog__foot {
  --aether-button-height: var(--aether-touch);
  padding-bottom: max(20px, env(safe-area-inset-bottom));
}
/* The buttons are the caller's, drawn in its scope. */
.aether-dialog--sheet .aether-dialog__foot > :deep(*) {
  flex: 1 1 0;
}
@media (prefers-reduced-motion: no-preference) {
  /* It rises from the window's foot as it opens. */
  .aether-dialog--sheet {
    transition: transform 200ms ease;
  }
  @starting-style {
    .aether-dialog--sheet[open] {
      transform: translateY(100%);
    }
  }
  /* A drag moves it with the pointer; the transition brings it back when let go. */
  .aether-dialog--pulled {
    transition: none;
  }
}
.aether-dialog--sheet .aether-dialog__top {
  cursor: grab;
}
.aether-dialog::backdrop {
  /* The theme's scrim, the tint every dimmed ground behind a panel takes: a literal was the same in a
     light and a dark theme and left a dark page all but undimmed. ::backdrop inherits from its dialog
     in current engines, so the token reaches it; an older engine gives it nothing to inherit, and
     there the literal after the comma applies. */
  background: var(--aether-scrim, rgba(10, 12, 14, 0.44));
}
.aether-dialog__head {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 12px 12px 16px;
  border-bottom: 1px solid var(--aether-line);
}
.aether-dialog__head h2 {
  margin: 0;
  font-size: 14px;
  font-weight: 650;
  letter-spacing: 0.01em;
}
/* The close: an icon Button's box, a square of the button height, with its mark at the icon size. */
.aether-dialog__x {
  margin-left: auto;
  display: grid;
  place-items: center;
  width: var(--aether-button-height);
  height: var(--aether-button-height);
  padding: 0;
  border: 1px solid transparent;
  border-radius: 6px;
  background: none;
  color: var(--aether-ink-soft);
  cursor: pointer;
}
.aether-dialog__x svg {
  width: var(--aether-icon-size);
  height: var(--aether-icon-size);
}
@media (hover: hover) {
  .aether-dialog__x:hover {
    color: var(--aether-ink);
    border-color: var(--aether-line-strong);
  }
}
.aether-dialog__x:focus-visible {
  outline: 2px solid var(--aether-cool);
  outline-offset: 2px;
}
.aether-dialog__body {
  padding: 16px;
  /* The dialog itself is capped so a tall body scrolls inside it. */
  max-height: calc(100vh - 180px);
  overflow: auto;
}
.aether-dialog__foot {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding: 12px 16px;
  border-top: 1px solid var(--aether-line);
}
</style>
