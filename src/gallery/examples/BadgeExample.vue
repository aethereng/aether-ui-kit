<script setup lang="ts">
/* THIS FILE IS THE EXAMPLE: rendered as the demo and sliced for the Template/Script tabs. */
import Badge from '@aether/ui-kit/controls/badge'

/* A row of badges has no shared state and no active member, so there is nothing to model and no
   group component; the row is a flex container the caller owns. The kit maps a tone to pixels;
   which tone a count deserves is the caller's choice, made here. */
const counts = [
  { label: 'Samples 4 812', tone: 'neutral' as const },
  { label: 'Readings 9 240', tone: 'neutral' as const },
  { label: 'Channels 12', tone: 'neutral' as const },
  { label: 'Unassigned 3', tone: 'warning' as const },
]
</script>

<template>
  <div class="g-ex">
    <span class="g-variant">tone</span>
    <div class="g-ex-row">
      <Badge>neutral</Badge>
      <Badge tone="success">success</Badge>
      <Badge tone="warning">warning</Badge>
      <Badge tone="danger">danger</Badge>
    </div>

    <!-- A row is why neutral is the quiet one: filled pills all the way across read as a wall of
         alarms, and the exception stops standing out. -->
    <span class="g-variant">a row of counts, one that needs a look</span>
    <div class="g-ex-row">
      <Badge v-for="c in counts" :key="c.label" :tone="c.tone">{{ c.label }}</Badge>
    </div>

    <!-- live draws a dot that pulses; its words say what is running. With reduced motion the dot stands still. -->
    <span class="g-variant">live: a state that is running now</span>
    <div class="g-ex-row">
      <Badge live>Live</Badge>
      <Badge live tone="success">Running</Badge>
      <Badge live tone="warning">Retrying</Badge>
    </div>

    <!-- dot is the live dot standing still, with no ring: a state that holds. Alone, with no words, it marks a row
         whose words say the rest. -->
    <span class="g-variant">dot: a state that holds</span>
    <div class="g-ex-row" data-g-badge-dot>
      <Badge dot tone="danger">Refused</Badge>
      <Badge dot bare tone="danger">Refused</Badge>
      <Badge dot bare tone="danger" />
      <Badge dot tone="success">Signed</Badge>
      <Badge dot dot-tone="warning">2 held</Badge>
      <Badge dot bare dot-tone="warning">2 held</Badge>
    </div>

    <!-- edged draws the tone as the edge and its wash as the ground, the words in the ink: a refusal beside the box it
         refuses, as RecordTable draws one, without the weight of a fill. -->
    <span class="g-variant">edged: the tone as an edge, the words in the ink</span>
    <div class="g-ex-row" data-g-badge-edged>
      <Badge edged tone="danger">Refused for B2: A depth is more than 0</Badge>
      <Badge edged tone="warning">2 held</Badge>
      <Badge edged tone="success">Signed</Badge>
    </div>

    <!-- bare drops the pill: the words stand on the page in the tone, beside the dot. -->
    <span class="g-variant">bare: the words and the dot with no pill</span>
    <div class="g-ex-row">
      <Badge live bare>Live</Badge>
      <Badge live bare tone="success">Running</Badge>
      <Badge bare tone="danger">Refused</Badge>
    </div>
  </div>
</template>

