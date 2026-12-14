<script setup lang="ts">
/* Thin, neutral playback control. Controlled (like NetworkGraph/Gantt): the caller owns
 * current/duration/playing/speed; Player renders + emits deltas. Replaces two duplicated
 * Vuetify playback bars with one shared, framework-free component. Uses a native range input:
 * no Vuetify dependency.
 *
 * It does NOT position or size itself. Both real consumers float it over a 3-D canvas at
 * their own width and offset, so the host owns the wrapper; the player fills it.
 *
 * Emits:
 *   toggle: play/pause (or replay when at end)
 *   seek: (t:number) scrub to time t
 *   set-speed: (s:number) cycle/choose speed
 *   stop: dismiss the player
 *   scrub-start / scrub-end: caller pauses on start, resumes on end (one playhead rule)
 *   update:captions: (on:boolean) the captions toggle, drawn only when `captions` is bound
 *   start: the Start button before the compute; its Cancel emits `stop`
 *
 * `live` draws a live mark at the start of the playing bar: Badge's pulsing dot and words, bare, in the page's face.
 *
 * THREE PHASES, in the order a long compute goes through them: `estimate` before it starts, a card with
 * what will run, how long it will take and Start and Cancel; `precompute` while it runs, a bar with no
 * scrubber, the percent done and `timeLeft` after it, where the playing bar shows its time; `play` once
 * there is something to play.
 */
import { computed, nextTick, onBeforeUnmount, useTemplateRef } from 'vue'
import Badge from './Badge.vue'
import Button from './Button.vue'
import { DEFAULT_SPEEDS, cycleSpeed, isAtEnd, stepToMark } from '../core/player'
import type { PlayerLabels } from '../core/types'

const props = withDefaults(
  defineProps<{
    current: number
    duration: number
    playing: boolean
    speed?: number
    speeds?: number[]
    phase?: 'play' | 'precompute' | 'estimate'
    precomputePct?: number
    /** How long the compute has left, in the caller's words, such as "about 2 min left": with `phase: 'precompute'`,
     *  after the percent beside the bar, in the place of the playing bar's time; ProgressOverlay's `timeLeft`. */
    timeLeft?: string
    /** How long the compute will take, in the caller's words, such as "about 6 min": with `phase: 'estimate'`, under
     *  `computeLabel` and above Start and Cancel. */
    estimate?: string
    /** The result comes in whole steps, such as load steps: `current` is the step shown, from 1 to `duration`, the number
     *  of steps. The bar draws Previous and Next around play, its seek line moves a whole step at a time, and the count
     *  reads `countLabel(current, duration)`. */
    stepped?: boolean
    /** The count beside a stepped seek line. Defaults to `3 of 10`. */
    countLabel?: (n: number, total: number) => string
    format?: (t: number) => string
    /** 'cycle' is one button that steps through `speeds`; 'presets' lays them all out as a
     *  row of toggles. Both real consumers exist: the editor diagnostic cycles, the viewer
     *  shows the ladder; so this is the interaction axis they differ on, and one component draws
     *  both. */
    speedMode?: 'cycle' | 'presets' | 'none'
    /** Label a speed. Defaults to `1×`; a host wanting `½×` supplies its own. */
    speedLabel?: (s: number) => string
    /** Render the dismiss button. The editor diagnostic has no stop affordance of its own;
     *  it is left via the surrounding UI; so the button has to be omittable. */
    stoppable?: boolean
    /** What is computed: beside the progress bar during `phase: 'precompute'`, and the card's title with
     *  `phase: 'estimate'`. */
    computeLabel?: string
    /** Not focusable, no events from any button or the scrubber, and dimmed as the kit's other disabled
     *  controls are. A drag already under way still ends with `scrub-end`, so a caller that paused on
     *  `scrub-start` is never left paused. */
    disabled?: boolean
    /** The accessible names of the controls, in the caller's words. Any left out keep the kit's English. */
    labels?: Partial<PlayerLabels>
    /** Captions on or off, for `v-model:captions`. Bound, the bar draws a captions toggle, pressed while on; left out, it
     *  draws none. The caller draws the captions. */
    captions?: boolean
    /** The starts of the parts of the timeline, such as a spoken text's sentences. Given, the seek line's arrow keys go from
     *  one to the next (see `stepToMark`), and Home and End go to 0 and the end. */
    marks?: number[]
    /** How far into a part the playhead must be for a back arrow to go to its start rather than to the part before, in the
     *  caller's units. */
    markGrace?: number
    /** The seek line's value as read out, such as "0:12 of 1:00". Left out, a screen reader reads the number. */
    valueText?: (current: number, duration: number) => string
    /** What plays is still arriving, such as the steps of a compute that runs on: the playing bar draws a live mark before
     *  its first button, a pulsing dot and `labels.live`. */
    live?: boolean
  }>(),
  {
    live: false,
    labels: () => ({}),
    captions: undefined,
    marks: undefined,
    markGrace: 1,
    valueText: undefined,
    speed: 1,
    speeds: () => DEFAULT_SPEEDS,
    phase: 'play',
    precomputePct: 0,
    timeLeft: undefined,
    estimate: undefined,
    stepped: false,
    countLabel: (n: number, total: number) => `${n} of ${total}`,
    format: (t: number) => `${t.toFixed(2)} s`,
    speedMode: 'cycle',
    speedLabel: (s: number) => `${s}×`,
    stoppable: true,
    computeLabel: 'Computing…',
    disabled: false,
  },
)

const emit = defineEmits<{
  toggle: []
  seek: [t: number]
  'set-speed': [s: number]
  stop: []
  'scrub-start': []
  'scrub-end': []
  'update:captions': [on: boolean]
  start: []
}>()

/* Optional icon slots. Every glyph below is a TEXT character by default -- the kit ships no icon
 * set and never will -- but a host with one should not have to accept `❯` next to its own
 * iconography. Each slot falls back to the character it replaces, so an existing consumer that
 * passes nothing is byte-identical to before.
 * Scoped so the play slot can render the right glyph for the state without the host tracking it. */
defineSlots<{
  play?: (props: { playing: boolean; atEnd: boolean }) => unknown
  stop?: () => unknown
  captions?: () => unknown
  previous?: () => unknown
  next?: () => unknown
}>()

const DEFAULT_LABELS: PlayerLabels = {
  play: 'Play',
  pause: 'Pause',
  replay: 'Replay',
  seek: 'Scrub',
  speed: 'Playback speed',
  stop: 'Stop',
  captions: 'Captions',
  previous: 'Previous step',
  next: 'Next step',
  start: 'Start',
  cancel: 'Cancel',
  live: 'Live',
}
const L = computed<PlayerLabels>(() => ({ ...DEFAULT_LABELS, ...props.labels }))

const atEnd = computed(() => isAtEnd(props.current, props.duration))
const pct = computed(() => Math.round(props.precomputePct))
// A zero-length timeline would make step 0, which browsers reject; fall back to a
// continuous range until a real duration arrives. A stepped line moves one whole step.
const step = computed(() => (props.stepped ? 1 : props.duration > 0 ? props.duration / 600 : 'any'))
const first = computed(() => (props.stepped ? 1 : 0))

function onToggle() {
  // replay from the start when parked at the end, else play/pause
  if (atEnd.value) emit('seek', first.value)
  emit('toggle')
}

/* Previous and Next ask for the step beside the one shown, and each is disabled at its end. A button disabled under the
   focus gives it to the page, so once the parent has answered, a press that left its own button disabled puts the focus
   on the seek line, as StepControl puts it on its dots. */
const scrub = useTemplateRef<HTMLInputElement>('scrub')
const atFirst = computed(() => props.current <= 1)
function onStep(by: 1 | -1, e: MouseEvent) {
  const pressed = e.currentTarget as HTMLButtonElement
  emit('seek', Math.min(props.duration, Math.max(1, Math.round(props.current) + by)))
  nextTick(() => {
    if (pressed.disabled && (document.activeElement === pressed || document.activeElement === document.body)) scrub.value?.focus()
  })
}
function onSpeed() {
  emit('set-speed', cycleSpeed(props.speeds, props.speed))
}

/* With marks, the seek line's keys go from mark to mark in place of the range's own small steps. Only the keys named here
   are taken; Page Up and Page Down keep the range's own steps. */
function onSeekKey(e: KeyboardEvent) {
  if (!props.marks) return
  const k = e.key
  let to: number
  if (k === 'ArrowRight' || k === 'ArrowUp') to = stepToMark(props.marks, props.current, props.duration, 1, props.markGrace)
  else if (k === 'ArrowLeft' || k === 'ArrowDown') to = stepToMark(props.marks, props.current, props.duration, -1, props.markGrace)
  else if (k === 'Home') to = 0
  else if (k === 'End') to = props.duration
  else return
  e.preventDefault()
  emit('seek', to)
}

/* The scrub handshake has to survive the pointer leaving the slider. A release outside the
 * input never fires pointerup on it, so binding scrub-end to the element alone strands the
 * caller in the paused state it entered on scrub-start; the player looks alive but the
 * clock never restarts. Listen on the window for the release instead. */
let scrubbing = false
function endScrub() {
  if (!scrubbing) return
  scrubbing = false
  window.removeEventListener('pointerup', endScrub)
  window.removeEventListener('pointercancel', endScrub)
  emit('scrub-end')
}
function onScrubStart() {
  if (scrubbing) return
  scrubbing = true
  window.addEventListener('pointerup', endScrub)
  window.addEventListener('pointercancel', endScrub)
  emit('scrub-start')
}
onBeforeUnmount(() => {
  // unmounting mid-drag (the host hides the player) must not leak the listeners
  window.removeEventListener('pointerup', endScrub)
  window.removeEventListener('pointercancel', endScrub)
})
</script>

<template>
  <div
    class="aether-player"
    :class="{ compute: phase === 'precompute', 'aether-player--estimate': phase === 'estimate', 'aether-player--disabled': disabled }"
  >
    <template v-if="phase === 'estimate'">
      <span class="at-title">{{ computeLabel }}</span>
      <span v-if="estimate !== undefined" class="at-estimate">{{ estimate }}</span>
      <div class="at-actions">
        <Button v-if="stoppable" :label="L.cancel" :disabled="disabled" @click="emit('stop')" />
        <Button :label="L.start" tone="primary" :disabled="disabled" @click="emit('start')">
          <template #icon><span class="at-start-glyph">▶</span></template>
        </Button>
      </div>
    </template>

    <template v-else-if="phase === 'precompute'">
      <span class="at-label">{{ computeLabel }}</span>
      <div class="at-progress">
        <div class="at-progress-fill" :style="{ width: pct + '%' }" />
      </div>
      <span class="at-time">{{ pct }}%</span>
      <span v-if="timeLeft !== undefined" class="at-time at-left">{{ timeLeft }}</span>
      <button
        v-if="stoppable"
        class="at-btn at-stop"
        :disabled="disabled"
        :title="L.stop"
        :aria-label="L.stop"
        @click="emit('stop')"
      >
        <slot name="stop">✕</slot>
      </button>
    </template>

    <template v-else>
      <Badge v-if="live" class="at-live" live bare>{{ L.live }}</Badge>
      <button
        v-if="stepped"
        class="at-btn at-prev"
        :disabled="disabled || atFirst"
        :aria-label="L.previous"
        @click="onStep(-1, $event)"
      >
        <slot name="previous">‹</slot>
      </button>
      <button
        class="at-btn at-play"
        :disabled="disabled"
        :aria-label="atEnd ? L.replay : playing ? L.pause : L.play"
        @click="onToggle"
      >
        <slot name="play" :playing="playing" :at-end="atEnd">{{
          atEnd ? '⟲' : playing ? '❚❚' : '▶'
        }}</slot>
      </button>
      <button v-if="stepped" class="at-btn at-next" :disabled="disabled || atEnd" :aria-label="L.next" @click="onStep(1, $event)">
        <slot name="next">›</slot>
      </button>

      <input
        ref="scrub"
        class="at-scrub"
        :disabled="disabled"
        type="range"
        :min="first"
        :max="Math.max(duration, 1e-6)"
        :step="step"
        :value="current"
        :aria-label="L.seek"
        :aria-valuetext="valueText?.(current, duration)"
        @pointerdown="onScrubStart"
        @keydown="onSeekKey"
        @input="emit('seek', +($event.target as HTMLInputElement).value)"
      />

      <span class="at-time">{{ stepped ? countLabel(current, duration) : `${format(current)} / ${format(duration)}` }}</span>

      <button
        v-if="captions !== undefined"
        class="at-btn at-cc"
        :class="{ on: captions }"
        :disabled="disabled"
        :aria-pressed="captions"
        :aria-label="L.captions"
        @click="emit('update:captions', !captions)"
      >
        <slot name="captions">CC</slot>
      </button>

      <template v-if="speedMode === 'presets'">
        <div class="at-speeds" role="group" :aria-label="L.speed">
          <button
            v-for="s in speeds"
            :key="s"
            class="at-btn at-speed-opt"
            :disabled="disabled"
            :class="{ on: s === speed }"
            :aria-pressed="s === speed"
            @click="emit('set-speed', s)"
          >
            {{ speedLabel(s) }}
          </button>
        </div>
      </template>
      <button v-else-if="speedMode !== 'none'" class="at-btn at-speed" :aria-label="L.speed" :disabled="disabled" @click="onSpeed">
        {{ speedLabel(speed) }}
      </button>

      <button
        v-if="stoppable"
        class="at-btn at-stop"
        :disabled="disabled"
        :title="L.stop"
        :aria-label="L.stop"
        @click="emit('stop')"
      >
        <slot name="stop">✕</slot>
      </button>
    </template>
  </div>
</template>

<style scoped>
/* Every surface value here is a token, because both real consumers float this over a 3-D
 * canvas: they need a transparent, blurred bar, which an opaque hardcoded background makes
 * impossible. The kit's own palette supplies the defaults. */
.aether-player {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  /* The padding and border inside the width, so the bar stops at its holder's edge in a host whose boxes are content-box. */
  box-sizing: border-box;
  padding: 6px 12px 6px 8px;
  border-radius: var(--aether-player-radius);
  background: var(--aether-player-bg);
  backdrop-filter: var(--aether-player-backdrop);
  -webkit-backdrop-filter: var(--aether-player-backdrop);
  border: 1px solid var(--aether-line-strong);
  color: var(--aether-ink);
  /* The page's face, which the live mark's words and the card's take; the read-outs and the buttons set mono on
     themselves. */
  font-style: normal;
  font-weight: normal;
  font-size: 13px;
  line-height: 1.4;
  box-shadow: var(--aether-player-shadow);
}
.at-btn {
  flex: none;
  min-width: 34px;
  height: 28px;
  padding: 0 8px;
  border: 1px solid var(--aether-line-strong);
  border-radius: 8px;
  background: var(--aether-surface);
  color: var(--aether-ink);
  cursor: pointer;
  font: 13px/1 var(--aether-font-mono);
}
@media (hover: hover) {
  .at-btn:hover:not(:disabled) {
    border-color: var(--aether-cool);
  }
}
/* The bar is the visible thing, so it dims as a whole: Switch's, Checkbox's, Slider's and RadioGroup's
   dimming, applied once to the bar and to no button in it. */
.aether-player--disabled {
  opacity: 0.55;
}
.at-btn:disabled {
  cursor: default;
}
/* Focus ring, here rather than in ui-kit.css for the same reason the touch targets are: these
   elements are only reachable from this component's own scoped CSS at a specificity a global rule
   cannot beat. Without it, the shared stylesheet's ring covered every control EXCEPT the one a
   Player-only consumer actually tabs through, and keyboard focus fell back to the browser's
   blue -- the exact leak the ring exists to stop. */
.at-btn:focus-visible,
.at-scrub:focus-visible {
  outline: 2px solid var(--aether-cool);
  outline-offset: 2px;
}
.at-play {
  font-size: 12px;
}
.at-speed {
  min-width: 40px;
}
.at-stop {
  min-width: 28px;
}
/* the step arrows are drawn larger than the bar's mono text, so they read at a glance beside play */
.at-prev,
.at-next {
  font-size: 17px;
}
/* Before the compute the bar is a card: what will run, how long it will take, and its two buttons at the end. It keeps the
   bar's ground, edge and face, and takes the surface corner in place of the bar's pill. */
.aether-player--estimate {
  display: grid;
  gap: 2px;
  padding: 12px 12px 12px 14px;
  border-radius: var(--aether-radius-surface);
}
.at-title {
  font-size: 14px;
  font-weight: var(--aether-weight-strong);
}
.at-estimate {
  color: var(--aether-ink-soft);
}
.at-actions {
  display: flex;
  justify-content: flex-end;
  gap: 6px;
  margin-top: 8px;
}
.at-start-glyph {
  font-size: 10px;
}
.at-speeds {
  flex: none;
  display: flex;
  gap: 2px;
}
.at-speed-opt {
  min-width: 30px;
  padding: 0 5px;
  font-size: 11px;
}
/* A chosen speed preset, and the captions toggle while captions are on. */
.at-speed-opt.on,
.at-cc.on {
  background: var(--aether-cool-wash);
  color: var(--aether-cool);
  border-color: currentColor;
  font-weight: 600;
}
.at-scrub {
  flex: 1 1 auto;
  min-width: 120px;
  accent-color: var(--aether-cool);
}
/* the precompute bar is a plain div: there is nothing to scrub yet */
.at-progress {
  flex: 1 1 auto;
  min-width: 120px;
  position: relative;
  height: 4px;
  background: var(--aether-line-strong);
  border-radius: 999px;
  overflow: hidden;
}
.at-progress-fill {
  position: absolute;
  inset: 0 auto 0 0;
  background: var(--aether-cool);
  border-radius: 999px;
}
.at-label,
.at-time {
  flex: none;
  white-space: nowrap;
  font-family: var(--aether-font-mono);
  font-variant-numeric: tabular-nums;
  opacity: 0.85;
}
/* The live mark, 16px from the bar's start and 10px before its first button. */
.at-live {
  flex: none;
  margin-inline: 8px 2px;
}
/* ---- touch targets ---- */
/* Every control in this bar is ~30px, under the 44px touch minimum, and this is the kit
   component most likely to be used on a tablet: a player bar floating over a live canvas.
   It could not be fixed from ui-kit.css. A global sheet does reach a scoped component, by class,
   but it would lose to these rules on specificity, since scoping adds an attribute selector to
   them. So the fix belongs here.

   Last block in the file on purpose: `min-width` is a straight same-specificity contest against
   .at-speed's 40px and .at-stop's 28px, and only source order decides it. */
@media (pointer: coarse) {
  /* Load-bearing. The bar's declared minimums already exceed a 390px viewport before any of
     this, so growing every child without letting the row wrap would make the overflow worse.
     Wrapping is what makes the rest of this safe. */
  .aether-player {
    flex-wrap: wrap;
    row-gap: 18px;
  }
  /* the card's rows are its title, its estimate and its buttons, which keep their own spacing */
  .aether-player--estimate {
    row-gap: 2px;
  }

  /* The buttons stay 28px tall and the 44px is a ::before past them, so the bar is as tall as it
     is on a mouse. The offset is read off the button (100% is its padding box, 26px inside the
     border), which is 9px above and below. 18px between wrapped rows is the 9px of each strip,
     which keeps two rows' tap areas from overlapping. The WIDTH is drawn, not invisible: the
     buttons sit 6px apart, and two 44px areas that close would share most of their width. */
  .at-btn {
    position: relative;
    min-width: 44px;
  }
  .at-btn::before {
    content: '';
    position: absolute;
    inset-inline: 0;
    inset-block: min(0px, calc((100% - var(--aether-touch)) / 2));
  }

  /* 2px was the tightest spacing between two adjacent targets anywhere in the kit -- adjacent
     44px buttons 2px apart still mis-tap. */
  .at-speeds {
    gap: 6px;
  }
  .at-speed-opt {
    min-width: 44px;
    padding: 0 8px;
    font-size: 12px;
  }

  /* A native range input. Its thumb is UA-sized and small, but the whole track responds to a
     pointer, so a taller box is a genuinely bigger target. Deliberately NOT restyled with
     appearance:none -- that discards the platform track AND thumb and would mean rebuilding
     both, which is a visual redesign. Left to wrap onto its own row
     naturally rather than being forced there with flex-basis:100%, so a tablet in landscape
     keeps a single-row bar. */
  .at-scrub {
    min-height: 44px;
    margin-block: -8px;
  }
}
</style>
