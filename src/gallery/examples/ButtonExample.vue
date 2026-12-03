<script setup lang="ts">
/* THIS FILE IS THE EXAMPLE: rendered as the demo and sliced for the Template/Script tabs. */
import { ref } from 'vue'
import Button from '@aether/ui-kit/controls/button'
/* Material Design Icons as PATH STRINGS, not a font and not a component library. `@mdi/js` is
   tree-shaken, so only the icons named here are bundled, and each one drops straight into the
   #icon slot as an inline <svg>. That is how you keep a familiar icon set without the kit gaining
   an icon dependency -- the kit never learns what mdi is. */
import { mdiContentSave, mdiDelete } from '@mdi/js'

const clicks = ref(0)
const panelOn = ref(false)
const listOpen = ref(false)
const picked = ref('')

/* A closed tone set rather than an open style hook: one `tone`, so two cannot be asked for at once.

   There is deliberately NO active/pressed state: Button is a stateless command, which is the line
   between it and RadioGroup. A row where several things can be on at once is Chip's contract. */
const TONES = [undefined, 'primary', 'warning', 'danger'] as const
/* A chip row: each chip selects what it counts, in the tone of what it counts. One with nothing to select is disabled. */
const chips = [
  { key: 'ok', label: 'members passed', count: 1208, tone: undefined },
  { key: 'warn', label: 'warnings', count: 3, tone: 'warning' },
  { key: 'fail', label: 'failed', count: 2, tone: 'danger' },
  { key: 'gone', label: 'no longer in the model', count: 0, tone: 'danger' },
] as const
</script>

<template>
  <div class="g-ex g-ex--tile-wide" data-g-button-tones>
    <span class="g-variant">tone: none (neutral), primary (the main action), warning, danger (destructive); then disabled</span>
    <div class="g-ex-row">
      <Button v-for="t in TONES" :key="t ?? 'none'" :label="t ?? 'neutral'" :tone="t" @click="clicks++" />
    </div>
    <div class="g-ex-row">
      <Button v-for="t in TONES" :key="t ?? 'none'" :label="t ?? 'neutral'" :tone="t" disabled @click="clicks++" />
    </div>
  </div>

  <div class="g-ex g-ex--tile-wide" data-g-button-counts>
    <span class="g-variant">count: a chip row; each selects what it counts, on while it is picked; a zero is drawn, and disabled</span>
    <div class="g-ex-row">
      <Button
        v-for="c in chips"
        :key="c.key"
        :label="c.label"
        :count="c.count"
        :tone="c.tone"
        :on="picked === c.key"
        :disabled="c.count === 0"
        @click="picked = picked === c.key ? '' : c.key"
      />
    </div>
    <span class="g-variant">a count in each tone: at rest, on, and disabled</span>
    <div class="g-ex-row">
      <Button v-for="t in TONES" :key="t ?? 'none'" :label="t ?? 'neutral'" :count="3" :tone="t" @click="clicks++" />
    </div>
    <div class="g-ex-row">
      <Button v-for="t in TONES" :key="t ?? 'none'" :label="t ?? 'neutral'" :count="3" :tone="t" on @click="clicks++" />
    </div>
    <div class="g-ex-row">
      <Button v-for="t in TONES" :key="t ?? 'none'" :label="t ?? 'neutral'" :count="3" :tone="t" disabled />
    </div>
  </div>

  <div class="g-ex g-ex--tile-wide" data-g-button-openers>
    <span class="g-variant">an opener at a chip row's end, in each tone, and disabled: aria-expanded is the caller's</span>
    <div class="g-ex-row">
      <Button
        v-for="t in TONES"
        :key="t ?? 'none'"
        :label="listOpen ? 'Hide the list' : 'Show the list'"
        :tone="t"
        :on="listOpen"
        :aria-expanded="listOpen"
        @click="listOpen = !listOpen"
      />
      <Button label="Show the list" disabled :aria-expanded="false" />
    </div>
  </div>

  <div class="g-ex g-ex--tile">
    <!-- #icon is a SLOT, not an `icon` prop: a prop would imply an icon vocabulary, and zero
         runtime dependencies is load-bearing for this kit. Bring your own SVG. -->
    <span class="g-variant">#icon slot, with a label: a hand-written SVG</span>
    <Button label="Fit view" @click="clicks++">
      <template #icon>
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6">
          <path d="M2 6V2h4M14 10v4h-4M14 6V2h-4M2 10v4h4" />
        </svg>
      </template>
    </Button>
  </div>

  <div class="g-ex g-ex--tile">
    <span class="g-variant">#trailing: an affordance after the label, not a second icon</span>
    <Button label="Sort" @click="clicks++">
      <template #trailing>
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6">
          <path d="M4 6.5 8 10.5 12 6.5" />
        </svg>
      </template>
    </Button>
  </div>

  <div class="g-ex g-ex--tile">
    <span class="g-variant">on, as an opener: aria-expanded is the caller's</span>
    <Button label="Diagram" :on="panelOn" :aria-expanded="panelOn" aria-controls="g-button-panel" @click="panelOn = !panelOn" />
    <code id="g-button-panel" class="g-ex-state">{{ panelOn ? 'panel open' : 'panel closed' }}</code>
  </div>

  <div class="g-ex g-ex--tile-wide">
    <span class="g-variant">block, with rich content: a summary bar, the label as its name</span>
    <Button label="Stress, von Mises, up to 120 MPa" block :aria-expanded="panelOn" @click="panelOn = !panelOn">
      <strong>Stress</strong>
      <span class="g-ramp" aria-hidden="true"></span>
      <span>up to 120 MPa</span>
      <template #trailing>
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6">
          <path d="M4 6.5 8 10.5 12 6.5" />
        </svg>
      </template>
    </Button>
  </div>

  <!-- Two tiles wide: the two buttons below are a .g-ex-row and must stay side by side, which a
       single-column tile is too narrow to allow. -->
  <div class="g-ex g-ex--tile-wide">
    <!-- The same slot, fed from @mdi/js. mdi paths are drawn on a 24x24 grid, so the viewBox is
         "0 0 24 24" and `fill="currentColor"` makes the glyph inherit the button's colour -- every
         tone included, without the icon knowing which it is in. -->
    <span class="g-variant">#icon slot, fed from @mdi/js: path strings, tree-shaken, no font</span>
    <div class="g-ex-row">
      <Button label="Save" tone="primary" @click="clicks++">
        <template #icon>
          <svg viewBox="0 0 24 24" fill="currentColor"><path :d="mdiContentSave" /></svg>
        </template>
      </Button>
      <Button label="Delete" tone="danger" @click="clicks++">
        <template #icon>
          <svg viewBox="0 0 24 24" fill="currentColor"><path :d="mdiDelete" /></svg>
        </template>
      </Button>
    </div>
  </div>

  <div class="g-ex g-ex--tile">
    <!-- labelHidden keeps `label` as the ACCESSIBLE NAME via aria-label, so an icon-only button
         is never unlabelled to a screen reader. -->
    <span class="g-variant">labelHidden: icon only, still named for screen readers</span>
    <Button label="Zoom to selection" label-hidden title="Zoom to selection" @click="clicks++">
      <template #icon>
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6">
          <circle cx="7" cy="7" r="4.5" />
          <path d="M10.5 10.5 14 14" />
        </svg>
      </template>
    </Button>
  </div>

  <code class="g-ex-state">clicks = {{ clicks }}</code>
</template>

<style scoped>
/* A colour ramp, as a field legend draws one beside its name. */
.g-ramp {
  display: inline-block;
  width: 48px;
  height: 8px;
  border-radius: 2px;
  background: linear-gradient(90deg, #2c7bb6, #ffffbf, #d7191c);
}
</style>
