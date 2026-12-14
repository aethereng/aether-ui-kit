<script setup lang="ts">
/* A short looping picture under a one-line caption. The picture is the default slot: an inline SVG the host
 * animates with CSS, coloured from the theme's tokens so it turns with the theme. The part plays it, pauses it
 * while the pointer is over it or focus is in it, and holds one frame of it under reduced motion.
 *
 * WHY AN INLINE SVG. It is the one picture format that can be paused where it stands and that takes the page's
 * custom properties; an animated image in an <img> plays on whatever the page does. It needs no file beside the
 * part either, so a host ships its picture in its own source.
 *
 * WHY THE FIGURE TAKES FOCUS. A loop that runs past five seconds needs a way to stop it, and a keyboard user has
 * no hover. The figure is one tab stop, named by its caption, and focus in it pauses the picture. A tap focuses
 * it as well, so on a touch screen a tap pauses it and a tap elsewhere plays it again.
 *
 * THE PAUSE IS CSS. The style sets `animation-play-state: paused` on everything in the picture, important so a
 * shorthand `animation` on the host's own elements cannot run over it. A small pause mark in the corner says the
 * picture is stopped and why. Under reduced motion nothing plays and no mark shows: the picture is a still.
 *
 * WHICH FRAME IS THE STILL. Each animation paused at its start shows the loop's first frame. `stillAt` picks
 * another moment, in seconds from the start, and holdFrame (controls/core) puts every animation there, each
 * with its own delay counted, so the still is a frame the loop really shows. */
import { onBeforeUnmount, onMounted, onUpdated, ref, useId, watch } from 'vue'
import { holdFrame } from '../core/animatedFigure'
import type { AnimatedFigureProps } from '../core/types'

const props = withDefaults(defineProps<AnimatedFigureProps>(), { stillAt: 0 })
const picture = ref<HTMLElement | null>(null)
/* The caption names the figure by reference: Chrome gives a focusable figure no name from its figcaption. */
const captionId = useId()
let reduced: MediaQueryList | null = null

/** Under reduced motion the style already holds the picture; this moves it to the chosen frame. */
function hold(): void {
  if (reduced?.matches && picture.value) holdFrame(picture.value, props.stillAt)
}

onMounted(() => {
  reduced =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null
  reduced?.addEventListener('change', hold)
  hold()
})
onUpdated(hold)
onBeforeUnmount(() => reduced?.removeEventListener('change', hold))
watch(() => props.stillAt, hold)
</script>

<template>
  <figure class="aether-animated-figure" tabindex="0" :aria-labelledby="captionId">
    <div ref="picture" class="aether-animated-figure__picture">
      <slot />
      <span class="aether-animated-figure__mark" aria-hidden="true">
        <svg viewBox="0 0 12 12" width="12" height="12" fill="currentColor">
          <rect x="2.5" y="2" width="2.5" height="8" rx="0.75" />
          <rect x="7" y="2" width="2.5" height="8" rx="0.75" />
        </svg>
      </span>
    </div>
    <figcaption :id="captionId" class="aether-animated-figure__caption">{{ caption }}</figcaption>
  </figure>
</template>

<style scoped>
.aether-animated-figure {
  box-sizing: border-box;
  display: grid;
  gap: 8px;
  min-width: 0;
  margin: 0;
}
/* The focus ring is drawn on the picture's frame: round the whole figure it runs against the caption's ends. */
.aether-animated-figure:focus-visible {
  outline: none;
}
.aether-animated-figure:focus-visible .aether-animated-figure__picture {
  outline: 2px solid var(--aether-cool);
  outline-offset: 2px;
}

/* The picture's frame: the surface family's ground, edge and corner, as Card draws them. */
.aether-animated-figure__picture {
  position: relative;
  overflow: hidden;
  background: var(--aether-surface);
  border: 1px solid var(--aether-line);
  border-radius: var(--aether-radius-surface);
}
.aether-animated-figure__picture > :deep(svg) {
  display: block;
  width: 100%;
  height: auto;
}

.aether-animated-figure__caption {
  font-size: 0.84rem;
  line-height: 1.45;
  color: var(--aether-ink-soft);
}

/* The pause, while focus is in the figure and while a pointer that can hover is over it. */
.aether-animated-figure:focus-within .aether-animated-figure__picture :deep(*),
.aether-animated-figure:focus-within .aether-animated-figure__picture :deep(*::before),
.aether-animated-figure:focus-within .aether-animated-figure__picture :deep(*::after) {
  animation-play-state: paused !important;
}
@media (hover: hover) {
  .aether-animated-figure:hover .aether-animated-figure__picture :deep(*),
  .aether-animated-figure:hover .aether-animated-figure__picture :deep(*::before),
  .aether-animated-figure:hover .aether-animated-figure__picture :deep(*::after) {
    animation-play-state: paused !important;
  }
}
/* The still: nothing in the picture plays. */
@media (prefers-reduced-motion: reduce) {
  .aether-animated-figure__picture :deep(*),
  .aether-animated-figure__picture :deep(*::before),
  .aether-animated-figure__picture :deep(*::after) {
    animation-play-state: paused !important;
  }
}

/* The pause mark, shown only while a moving picture is paused. */
.aether-animated-figure__mark {
  position: absolute;
  top: 8px;
  inset-inline-end: 8px;
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  box-sizing: border-box;
  border: 1px solid var(--aether-line-strong);
  border-radius: var(--aether-radius-pill);
  background: var(--aether-surface);
  color: var(--aether-ink-soft);
  opacity: 0;
}
@media (prefers-reduced-motion: no-preference) {
  .aether-animated-figure:focus-within .aether-animated-figure__mark {
    opacity: 1;
  }
}
@media (hover: hover) and (prefers-reduced-motion: no-preference) {
  .aether-animated-figure:hover .aether-animated-figure__mark {
    opacity: 1;
  }
}
</style>
