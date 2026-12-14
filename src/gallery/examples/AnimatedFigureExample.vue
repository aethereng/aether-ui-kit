<script setup lang="ts">
/* THIS FILE IS THE EXAMPLE: rendered as the demo and sliced for the Template/Script tabs. */
import AnimatedFigure from '@aether/ui-kit/controls/animated-figure'

/* A four-second loop: the pointer comes to the roller, takes it, drags it along the beam and lets it go, and the
   span's dimension line grows with it. The picture is an inline SVG, coloured from the theme's tokens and moved
   by the CSS below. Under reduced motion it holds the moment 1.8 s in, with the roller halfway along. */
</script>

<template>
  <AnimatedFigure
    class="figure-demo"
    caption="Drag a support along the beam to change the span."
    :still-at="1.8"
  >
    <svg class="drag-demo" viewBox="0 0 320 150" aria-hidden="true">
      <rect class="drag-demo__beam" x="36" y="64" width="248" height="8" rx="2" />
      <path class="drag-demo__support" d="M60 72 L50 90 H70 Z M44 95 H76" />
      <line class="drag-demo__span-end" x1="60" y1="110" x2="60" y2="122" />
      <g class="drag-demo__moving">
        <line class="drag-demo__span" x1="60" y1="116" x2="150" y2="116" />
        <g class="drag-demo__roller">
          <circle class="drag-demo__ring" cx="0" cy="10" r="15" />
          <path class="drag-demo__support drag-demo__support--taken" d="M0 0 L-10 18 H10 Z" />
          <circle class="drag-demo__wheel" cx="-5" cy="21.5" r="2.5" />
          <circle class="drag-demo__wheel" cx="5" cy="21.5" r="2.5" />
          <line class="drag-demo__span-end" x1="0" y1="36" x2="0" y2="48" />
        </g>
      </g>
      <path class="drag-demo__pointer" d="M0 0 V16 L4.5 12 L7.5 19 L10 18 L7 11 H13 Z" />
    </svg>
  </AnimatedFigure>
</template>

<style scoped>
.figure-demo {
  max-width: 420px;
}
.drag-demo__beam {
  fill: var(--aether-ink-soft);
}
.drag-demo__support {
  fill: none;
  stroke: var(--aether-ink-soft);
  stroke-width: 2;
  stroke-linejoin: round;
  stroke-linecap: round;
}
.drag-demo__wheel {
  fill: var(--aether-ink-soft);
}
.drag-demo__span,
.drag-demo__span-end {
  stroke: var(--aether-faint);
  stroke-width: 1.5;
}
.drag-demo__ring {
  fill: var(--aether-cool-wash);
  stroke: var(--aether-cool-soft);
  opacity: 0;
}
.drag-demo__pointer {
  fill: var(--aether-ink);
  stroke: var(--aether-surface);
  stroke-width: 1.2;
  stroke-linejoin: round;
}

/* One loop of 4 s for every piece, so they stay in step. */
.drag-demo__moving,
.drag-demo__roller,
.drag-demo__span,
.drag-demo__ring,
.drag-demo__support--taken,
.drag-demo__pointer {
  animation-duration: 4s;
  animation-iteration-count: infinite;
  animation-timing-function: ease-in-out;
}
.drag-demo__roller {
  transform: translate(150px, 72px);
  animation-name: drag-demo-roller;
}
.drag-demo__span {
  transform-origin: 60px 0;
  animation-name: drag-demo-span;
}
.drag-demo__ring {
  animation-name: drag-demo-held;
}
.drag-demo__support--taken {
  animation-name: drag-demo-taken;
}
.drag-demo__pointer {
  transform: translate(268px, 132px);
  animation-name: drag-demo-pointer;
}
.drag-demo__moving {
  animation-name: drag-demo-back;
}

@keyframes drag-demo-pointer {
  0%,
  6% {
    transform: translate(268px, 132px);
  }
  24%,
  30% {
    transform: translate(150px, 82px);
  }
  64%,
  68% {
    transform: translate(240px, 82px);
  }
  86%,
  100% {
    transform: translate(268px, 132px);
  }
}
@keyframes drag-demo-roller {
  0%,
  30% {
    transform: translate(150px, 72px);
  }
  64%,
  92% {
    transform: translate(240px, 72px);
  }
  93%,
  100% {
    transform: translate(150px, 72px);
  }
}
@keyframes drag-demo-span {
  0%,
  30% {
    transform: scaleX(1);
  }
  64%,
  92% {
    transform: scaleX(2);
  }
  93%,
  100% {
    transform: scaleX(1);
  }
}
@keyframes drag-demo-held {
  0%,
  24%,
  68%,
  100% {
    opacity: 0;
  }
  30%,
  64% {
    opacity: 1;
  }
}
@keyframes drag-demo-taken {
  0%,
  24%,
  68%,
  100% {
    stroke: var(--aether-ink-soft);
  }
  30%,
  64% {
    stroke: var(--aether-cool);
  }
}
@keyframes drag-demo-back {
  0%,
  84%,
  100% {
    opacity: 1;
  }
  90%,
  94% {
    opacity: 0;
  }
}
</style>
