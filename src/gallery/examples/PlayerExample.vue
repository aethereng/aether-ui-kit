<script setup lang="ts">
/* THIS FILE IS THE EXAMPLE: rendered as the demo and sliced for the Template/Script tabs. */
import { computed, ref, onBeforeUnmount } from 'vue'
import Player from '@aether/ui-kit/controls/player'

/* The CALLER owns the clock. Player renders a position and emits intent; it never advances
   time itself, which is what lets the same bar drive an animation, a long computation, or
   a scrubbable diff. */
const current = ref(0)
const duration = ref(6)
const playing = ref(false)
const speed = ref(1)

let raf = 0
let last = 0
function step(ts: number) {
  if (!playing.value) return
  const dt = (ts - last) / 1000
  last = ts
  current.value += dt * speed.value
  if (current.value >= duration.value) {
    current.value = duration.value
    playing.value = false
    return
  }
  raf = requestAnimationFrame(step)
}

function onToggle() {
  if (playing.value) {
    playing.value = false
    return
  }
  if (current.value >= duration.value) current.value = 0 // replay from the top
  playing.value = true
  last = performance.now()
  if (raf) cancelAnimationFrame(raf)
  raf = requestAnimationFrame(step)
}

function onSeek(t: number) {
  current.value = Math.max(0, Math.min(t, duration.value))
}

/* Scrubbing pauses and then restores; the bar reports the gesture boundaries so the caller can
   decide that. */
let wasPlaying = false
function onScrubStart() {
  wasPlaying = playing.value
  playing.value = false
}
function onScrubEnd() {
  if (wasPlaying) onToggle()
}

onBeforeUnmount(() => cancelAnimationFrame(raf))

/* A spoken text on the same clock: each sentence starts at a second, the seek line's arrows go from
   one to the next, and the caller draws the sentence under way while captions are on. */
const sentences = [
  { at: 0, text: 'A beam carries its load to two supports.' },
  { at: 2, text: 'The moment is largest at mid-span.' },
  { at: 4, text: 'Halve the span and the moment falls by four.' },
]
const captions = ref(true)
const said = computed(() => [...sentences].reverse().find((s) => s.at <= current.value)?.text ?? '')
const clock = (t: number) => `0:${String(Math.floor(t)).padStart(2, '0')}`

/* A result that comes in whole steps, such as the load steps of an analysis: `current` is the step shown,
   from 1 to the number of steps. Previous and Next ask for the step beside it; play walks the steps. */
const loadStep = ref(3)
const loadSteps = 10
const walking = ref(false)
let walk: ReturnType<typeof setInterval> | undefined
function onWalk() {
  clearInterval(walk)
  walking.value = !walking.value
  if (!walking.value) return
  walk = setInterval(() => {
    if (loadStep.value >= loadSteps) {
      walking.value = false
      return clearInterval(walk)
    }
    loadStep.value += 1
  }, 600)
}

/* Before a long compute starts, the bar says what will run and how long it will take, and waits for Start. */
const phase = ref<'estimate' | 'precompute' | 'play'>('estimate')
const built = ref(0)
let build: ReturnType<typeof setInterval> | undefined
function onStart() {
  phase.value = 'precompute'
  built.value = 0
  build = setInterval(() => {
    built.value += 5
    if (built.value >= 100) {
      clearInterval(build)
      phase.value = 'play'
    }
  }, 100)
}
function onCancel() {
  clearInterval(build)
  phase.value = 'estimate'
}
onBeforeUnmount(() => {
  clearInterval(walk)
  clearInterval(build)
})
</script>

<template>
  <div class="g-ex g-ex--full">
    <span class="g-variant">cycle (default): one button steps the speed</span>
    <Player
      :current="current"
      :duration="duration"
      :playing="playing"
      :speed="speed"
      @toggle="onToggle"
      @seek="onSeek"
      @set-speed="speed = $event"
      @scrub-start="onScrubStart"
      @scrub-end="onScrubEnd"
      @stop="current = 0"
    />
  </div>

  <div class="g-ex g-ex--full">
    <!-- Same state as the bar above, so they read as two views of one player and the ladder
         tracks the cycling button.
         No `:speeds` override, deliberately. It used to pass [0.2, 0.5, 1, 2, 5] while the cycling
         button beside it stepped through DEFAULT_SPEEDS [0.25, 0.5, 1, 2, 4], which made the
         sentence above false: cycling to 0.25 or 4 highlighted nothing in this row, and clicking 0.2
         or 5 set a speed the button could not reach. Both now read the one ladder. -->
    <span class="g-variant">presets: every speed shown</span>
    <Player
      :current="current"
      :duration="duration"
      :playing="playing"
      :speed="speed"
      speed-mode="presets"
      @toggle="onToggle"
      @seek="onSeek"
      @set-speed="speed = $event"
      @scrub-start="onScrubStart"
      @scrub-end="onScrubEnd"
    />
  </div>

  <div class="g-ex g-ex--full">
    <!-- phase="precompute" swaps the scrub for a progress bar: there is nothing to scrub yet. -->
    <span class="g-variant">precompute: still building, with the time left</span>
    <Player
      :current="0"
      :duration="duration"
      :playing="false"
      phase="precompute"
      :precompute-pct="40"
      time-left="about 2 min left"
      compute-label="Precomputing"
      stoppable
      @stop="() => {}"
    />
  </div>

  <div class="g-ex g-ex--full">
    <!-- marks: the arrows on the seek line go from sentence to sentence. A bound v-model:captions
         draws the toggle; the caller draws the caption itself. speed-mode="none" draws no speed. -->
    <span class="g-variant">a spoken text: sentence marks, captions, the caller's words</span>
    <Player
      v-model:captions="captions"
      :current="current"
      :duration="duration"
      :playing="playing"
      :marks="sentences.map((s) => s.at)"
      :format="clock"
      :value-text="(t, d) => `${clock(t)} of ${clock(d)}`"
      :labels="{ seek: 'Position in the explanation', captions: 'Captions' }"
      :stoppable="false"
      speed-mode="none"
      @toggle="onToggle"
      @seek="onSeek"
      @scrub-start="onScrubStart"
      @scrub-end="onScrubEnd"
    />
    <p v-if="captions" class="g-ex-state">{{ said }}</p>
  </div>

  <div class="g-ex g-ex--full">
    <!-- stepped: current counts whole steps from 1, Previous and Next sit around play, and the count
         reads in the caller's words. -->
    <span class="g-variant">steps: previous and next, a whole step at a time</span>
    <Player
      :current="loadStep"
      :duration="loadSteps"
      :playing="walking"
      stepped
      :count-label="(n, total) => `Load step ${n} of ${total}`"
      speed-mode="none"
      :stoppable="false"
      @toggle="onWalk"
      @seek="loadStep = $event"
    />
  </div>

  <div class="g-ex g-ex--full">
    <!-- phase="estimate" comes before the compute: what will run, how long it will take, Cancel and
         Start. Start begins the compute; Cancel emits stop. The holder sets its width, as it does
         the bar's. -->
    <span class="g-variant">before the compute: an estimate, Start and Cancel</span>
    <div :class="{ 'g-player-card': phase === 'estimate' }">
      <Player
        :current="phase === 'play' ? current : 0"
        :duration="duration"
        :playing="phase === 'play' && playing"
        :phase="phase"
        compute-label="Motion"
        estimate="about 6 min"
        :precompute-pct="built"
        :time-left="`about ${Math.max(1, Math.round(((100 - built) * 6) / 100))} min left`"
        @start="onStart"
        @stop="onCancel"
        @toggle="onToggle"
        @seek="onSeek"
      />
    </div>
  </div>

  <div class="g-ex g-ex--full">
    <!-- live: what plays is still arriving, such as the steps of a compute that runs on. The mark stands at the bar's
         start, in the page's face; labels.live gives its word in the caller's language. -->
    <span class="g-variant">live: a result still arriving</span>
    <Player
      live
      :current="current"
      :duration="duration"
      :playing="playing"
      :speed="speed"
      @toggle="onToggle"
      @seek="onSeek"
      @set-speed="speed = $event"
      @scrub-start="onScrubStart"
      @scrub-end="onScrubEnd"
      @stop="current = 0"
    />
  </div>

  <code class="g-ex-state">
    current = {{ current.toFixed(2) }}s · playing = {{ playing }} · speed = {{ speed }}×
  </code>
</template>

<style scoped>
/* The card before the compute stands at the width an app gives it beside its canvas. */
.g-player-card {
  width: min(230px, 100%);
}
</style>

