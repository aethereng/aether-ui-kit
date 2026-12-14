<script setup lang="ts">
/* THIS FILE IS THE EXAMPLE: rendered as the demo and sliced for the Template/Script tabs. */
import { ref } from 'vue'
import Gallery from '@aether/ui-kit/controls/gallery'
import type { GalleryFamily, GalleryItem } from '@aether/ui-kit/controls/core'
import { mdiCheckCircleOutline, mdiFolderUploadOutline } from '@mdi/js'

/* An app gives `picture` as a file's address, the one for the theme in force. These are drawn here
   only so the example carries no files. */
const drawn = (from: string, to: string) =>
  'data:image/svg+xml,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs><rect width="800" height="500" fill="url(#g)"/></svg>`,
  )

/* The last family is `compact`: its items are starting points, drawn as small tiles. */
const families: GalleryFamily[] = [
  { id: 'maps', title: 'Maps', line: 'Each opens with its data loaded.' },
  { id: 'charts', title: 'Charts' },
  { id: 'start', title: 'Start your own', compact: true },
]

const items: GalleryItem[] = [
  {
    id: 'coast',
    family: 'maps',
    title: 'Coastline',
    line: 'Elevation along 40 km of shore.',
    picture: drawn('#2f6f6b', '#e5dfd2'),
    foot: '1,284 samples',
    // Each chip opens the map on one of its layers; a press on the card opens it as it was saved.
    chips: [
      { value: 'elevation', label: 'Elevation' },
      { value: 'slope', label: 'Slope' },
      { value: 'tide', label: 'Tide line' },
    ],
  },
  {
    id: 'valley',
    family: 'maps',
    title: 'River valley',
    line: 'Rainfall by month.',
    picture: drawn('#5fa4a0', '#a9591b'),
    foot: 'Checked against a survey',
    footIcon: mdiCheckCircleOutline,
    chips: [
      { value: 'rainfall', label: 'Rainfall' },
      { value: 'runoff', label: 'Runoff' },
    ],
  },
  {
    id: 'ridge',
    family: 'maps',
    title: 'Ridge walk',
    line: 'A day on foot, with the climb and the shade along it.',
    picture: drawn('#6c7a3f', '#2f6f6b'),
    chips: [
      { value: 'climb', label: 'Climb' },
      { value: 'shade', label: 'Shade' },
      { value: 'route', label: 'Route' },
    ],
  },
  {
    id: 'seasons',
    family: 'charts',
    title: 'Seasons',
    line: 'Four years of readings, side by side.',
    picture: drawn('#a9591b', '#a33b52'),
    note: { label: 'Credit', text: 'Readings from a public archive, which a reader can select and copy.' },
  },
  { id: 'blank', family: 'start', title: 'Blank map' },
  { id: 'shore', family: 'start', title: 'Shoreline' },
  { id: 'basin', family: 'start', title: 'Basin' },
  { id: 'contours', family: 'start', title: 'Contours' },
  { id: 'route', family: 'start', title: 'Route' },
  { id: 'file', family: 'start', title: 'Open a file', icon: mdiFolderUploadOutline },
]

/* A tile with no `icon` takes its drawing from the slot: the app's own SVG, in the ink and the accent of
   the theme in force. */
const DRAWINGS: Record<string, { d: string; look?: 'accent' | 'dashed' }[]> = {
  blank: [{ d: 'M10 6h28a3 3 0 0 1 3 3v18a3 3 0 0 1-3 3H10a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3z', look: 'dashed' }, { d: 'M24 13v10M19 18h10' }],
  shore: [{ d: 'M5 9c6 0 7 6 12 6s6 8 12 8 7 5 14 5' }, { d: 'M30 10h10M34 15h8', look: 'accent' }],
  basin: [{ d: 'M4 8l13 15h14L44 8' }, { d: 'M17 23c3 4 11 4 14 0', look: 'accent' }],
  contours: [{ d: 'M8 18c0-8 9-12 17-11s15 5 14 12-9 10-17 9S8 25 8 18z' }, { d: 'M17 18c0-4 4-6 8-5s7 3 6 6-5 4-8 4-6-2-6-5z', look: 'accent' }],
  route: [{ d: 'M8 28c6-14 14 2 20-10s8-8 12-10', look: 'dashed' }, { d: 'M8 28h.01M40 8h.01', look: 'accent' }],
}

const opened = ref<string | null>(null)
const chip = ref<string | null>(null)
</script>

<template>
  <div class="g-ex g-fill g-gal">
    <!-- The page around it stays the app's: its head, how it scrolls and what closes it. -->
    <!-- first-chip-opens: a press on a card opens its first chip, and the card's hover fills that chip. -->
    <Gallery first-chip-opens :families="families" :items="items" @open="opened = $event" @chip="(id, value) => (chip = `${id} / ${value}`)">
      <template #drawing="{ item }">
        <svg class="g-gal-drawing" viewBox="0 0 48 36" width="48" height="36" aria-hidden="true">
          <path v-for="p in DRAWINGS[item.id]" :key="p.d" :d="p.d" :class="p.look && `g-gal-drawing--${p.look}`" />
        </svg>
      </template>
    </Gallery>
    <code class="g-ex-state">opened = {{ opened ?? 'nothing yet' }} · chip = {{ chip ?? 'none yet' }}</code>
  </div>
</template>

<style scoped>
/* The sections take the example's width. */
.g-gal {
  align-items: stretch;
}
.g-gal-drawing {
  fill: none;
  stroke: currentColor;
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.g-gal-drawing--accent {
  stroke: var(--aether-cool);
  stroke-width: 2.2;
}
.g-gal-drawing--dashed {
  stroke: var(--aether-faint);
  stroke-dasharray: 3 3;
}
</style>
