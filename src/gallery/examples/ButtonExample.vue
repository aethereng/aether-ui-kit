<script setup lang="ts">
/* THIS FILE IS THE EXAMPLE: rendered as the demo and sliced for the Template/Script tabs. */
import { ref } from 'vue'
import Button from '@aether/ui-kit/controls/button'
import RadioGroup from '@aether/ui-kit/controls/radio-group'
/* Material Design Icons as PATH STRINGS. `@mdi/js` is tree-shaken, so only the icons named here
   are bundled, and each one drops straight into the #icon slot as an inline <svg>. That is how you
   keep a familiar icon set without the kit gaining an icon dependency -- the kit never learns what
   mdi is. */
import { mdiContentSave, mdiDelete, mdiFitToScreenOutline, mdiLayersOutline, mdiMagnifyPlusOutline, mdiTable } from '@mdi/js'

const clicks = ref(0)
const viewKind = ref('scene')
const toolView = ref('scene')
const barOpen = ref(false)
const openCase = ref('Dead load')
const records = [
  { id: 'M12', summary: 'beam, IPE 300, 6.0 m', refused: false },
  { id: 'M13', summary: 'column, HEB 240, 3.5 m', refused: true },
  { id: 'M14', summary: 'brace, CHS 114.3, 4.2 m', refused: false },
]
const openRecord = ref('M12')
const listOpen = ref(false)
const stationsOpen = ref(false)
const picked = ref('')

/* A closed tone set: one `tone`, so two cannot be asked for at once.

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
    <span class="g-variant">tone, then disabled</span>
    <div class="g-ex-row">
      <Button v-for="t in TONES" :key="t ?? 'none'" :label="t ?? 'neutral'" :tone="t" @click="clicks++" />
    </div>
    <div class="g-ex-row">
      <Button v-for="t in TONES" :key="t ?? 'none'" :label="t ?? 'neutral'" :tone="t" disabled @click="clicks++" />
    </div>
  </div>

  <div class="g-ex g-ex--tile-wide" data-g-button-filled>
    <span class="g-variant">variant="filled", a bar's actions; size="touch"</span>
    <div class="g-ex-row">
      <Button variant="filled" label="Portal frame" @click="clicks++">
        <template #trailing>
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4.5 6.5l3.5 3.5 3.5-3.5" /></svg>
        </template>
      </Button>
      <Button variant="filled" label="Share" @click="clicks++">
        <template #icon>
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M8 10V2.5M5 5.5l3-3 3 3M3 9v4.5h10V9" /></svg>
        </template>
      </Button>
      <Button variant="filled" label="More" label-hidden @click="clicks++">
        <template #icon>
          <svg viewBox="0 0 16 16" fill="currentColor"><circle cx="3.5" cy="8" r="1.3" /><circle cx="8" cy="8" r="1.3" /><circle cx="12.5" cy="8" r="1.3" /></svg>
        </template>
      </Button>
      <Button size="touch" label="Add" @click="clicks++">
        <template #icon>
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M8 3v10M3 8h10" /></svg>
        </template>
      </Button>
    </div>
  </div>

  <div class="g-ex g-ex--tile-wide" data-g-button-small>
    <span class="g-variant">size="small": the actions at the foot of a detail pane</span>
    <div class="g-ex-row">
      <Button size="small" label="Open" @click="clicks++" />
      <Button size="small" label="Edit" :on="true" @click="clicks++" />
      <Button size="small" label="Save" tone="primary" @click="clicks++" />
      <Button size="small" label="Delete" tone="danger" @click="clicks++" />
      <Button size="small" label="Close" label-hidden @click="clicks++">
        <template #icon>
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 4l8 8M12 4l-8 8" /></svg>
        </template>
      </Button>
    </div>
  </div>

  <div class="g-ex g-ex--tile-wide" data-g-button-quiet>
    <span class="g-variant">variant="quiet": a close button, and rows of a list with block</span>
    <div class="g-ex-row">
      <Button variant="quiet" label="Close" label-hidden @click="clicks++">
        <template #icon>
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 4l8 8M12 4l-8 8" /></svg>
        </template>
      </Button>
      <Button variant="quiet" label="Clear" tone="danger" @click="clicks++" />
    </div>
    <div style="display: grid; gap: 2px; max-width: 320px; align-self: stretch">
      <Button v-for="c in ['Dead load', 'Imposed load', 'Wind']" :key="c" variant="quiet" block :label="c" :on="openCase === c" :aria-expanded="openCase === c" @click="openCase = openCase === c ? '' : c" />
    </div>
  </div>

  <div class="g-ex g-ex--tile-wide" data-g-button-link-look>
    <span class="g-variant">variant="link": an action in a line of text, a button unless it has an href</span>
    <div style="align-self: stretch" data-g-button-stations>
      <div>Deflection 19.4 mm, at station 8 of 33</div>
      <Button variant="link" size="small" label="Stations in the table" :aria-expanded="stationsOpen" @click="stationsOpen = !stationsOpen">
        <template #icon>
          <svg viewBox="0 0 24 24" fill="currentColor"><path :d="mdiTable" /></svg>
        </template>
      </Button>
    </div>
    <div class="g-ex-row">
      <Button variant="link" href="#button" label="Read the notes" />
      <Button variant="link" label="Not yet" disabled />
    </div>
  </div>

  <div class="g-ex g-ex--tile-wide" data-g-button-links>
    <span class="g-variant">href: a link in the button's look</span>
    <div class="g-ex-row">
      <Button href="#button" label="Read the notes" />
      <Button href="https://github.com/aethereng/aether-ui-kit" target="_blank" rel="noopener" label="Source" tone="primary" />
      <Button href="#button" label="Not yet" disabled />
    </div>
  </div>

  <div class="g-ex g-ex--tile-wide" data-g-button-link-list>
    <span class="g-variant">href with variant="quiet" and block: a list of links, the current page on and aria-current</span>
    <nav aria-label="Model" style="display: grid; gap: 2px; max-width: 320px; align-self: stretch">
      <Button
        v-for="p in ['Loads', 'Members', 'Checks']"
        :key="p"
        href="#button"
        variant="quiet"
        block
        :label="p"
        :on="p === 'Members'"
        :aria-current="p === 'Members' ? 'page' : undefined"
      />
    </nav>
  </div>

  <div class="g-ex g-ex--tile-wide" data-g-button-counts>
    <span class="g-variant">count: chips that select what they count</span>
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
  </div>

  <div class="g-ex g-ex--tile-wide" data-g-button-openers>
    <span class="g-variant">on: an opener, while what it opens is open</span>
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
    <span class="g-variant">#trailing: a caret after the label</span>
    <Button label="Sort" @click="clicks++">
      <template #trailing>
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6">
          <path d="M4 6.5 8 10.5 12 6.5" />
        </svg>
      </template>
    </Button>
  </div>

  <div class="g-ex g-ex--tile-wide">
    <span class="g-variant">block: a summary bar of rich content</span>
    <Button label="Stress, von Mises, up to 120 MPa" block :aria-expanded="barOpen" @click="barOpen = !barOpen">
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

  <!-- A list of records is a column of block buttons, each with its id as the label and a grey summary: the open one is
       `on` and carries aria-current, and a refused record says so in its summary and with a dot at its end. -->
  <div class="g-ex g-ex--tile-wide">
    <span class="g-variant">block, summary and on: a list of records, the open one current</span>
    <ul class="g-records">
      <li v-for="r in records" :key="r.id">
        <Button
          :label="r.id"
          :summary="r.refused ? `${r.summary}, refused` : r.summary"
          block
          :on="r.id === openRecord"
          :aria-current="r.id === openRecord ? 'true' : undefined"
          @click="openRecord = r.id"
        >
          <template v-if="r.refused" #trailing><span class="g-record-refused"></span></template>
        </Button>
      </li>
    </ul>
  </div>

  <!-- Two tiles wide: the buttons below are a .g-ex-row and must stay side by side, which a
       single-column tile is too narrow to allow. -->
  <div class="g-ex g-ex--tile-wide">
    <!-- #icon is a SLOT, not an `icon` prop: a prop would imply an icon vocabulary, and zero
         runtime dependencies is load-bearing for this kit. Bring your own SVG: drawn by hand, as
         on Fit view, or a path from @mdi/js, as on Save and Delete. mdi paths are drawn on a 24x24
         grid, so the viewBox is "0 0 24 24", and `fill="currentColor"` makes the glyph take the
         button's colour in every tone. -->
    <span class="g-variant">#icon: an SVG of your own, or a path from @mdi/js</span>
    <div class="g-ex-row">
      <Button label="Fit view" @click="clicks++">
        <template #icon>
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6">
            <path d="M2 6V2h4M14 10v4h-4M14 6V2h-4M2 10v4h4" />
          </svg>
        </template>
      </Button>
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
    <span class="g-variant">labelHidden: icon only, still named, as tall as a labelled one beside it</span>
    <div class="g-ex-row">
      <Button label="Zoom to selection" label-hidden title="Zoom to selection" @click="clicks++">
        <template #icon>
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6">
            <circle cx="7" cy="7" r="4.5" />
            <path d="M10.5 10.5 14 14" />
          </svg>
        </template>
      </Button>
      <Button label="Fit" @click="clicks++" />
    </div>
  </div>

  <div class="g-ex g-ex--tile-wide" data-g-button-joined>
    <!-- A joined row of commands is Buttons inside an element of class aether-button-group: no part
         of its own, and nothing in it is chosen. It is drawn as the joined RadioGroup beside it is,
         and an icon alone in it is drawn at the tool group's size. -->
    <span class="g-variant">aether-button-group: a joined row of icon Buttons, beside a joined RadioGroup</span>
    <div class="g-ex-row">
      <span class="aether-button-group" role="group" aria-label="View">
        <Button label="Fit view" label-hidden title="Fit view" @click="clicks++">
          <template #icon><svg viewBox="0 0 24 24" fill="currentColor"><path :d="mdiFitToScreenOutline" /></svg></template>
        </Button>
        <Button label="Layers" label-hidden title="Layers" @click="clicks++">
          <template #icon><svg viewBox="0 0 24 24" fill="currentColor"><path :d="mdiLayersOutline" /></svg></template>
        </Button>
        <Button label="Zoom in" label-hidden title="Zoom in" @click="clicks++">
          <template #icon><svg viewBox="0 0 24 24" fill="currentColor"><path :d="mdiMagnifyPlusOutline" /></svg></template>
        </Button>
      </span>
      <RadioGroup
        v-model="viewKind"
        variant="joined"
        :options="[
          { value: 'scene', label: 'Scene' },
          { value: 'table', label: 'Table' },
        ]"
        aria-label="View kind"
      />
    </div>
  </div>

  <div class="g-ex g-ex--tile-wide" data-g-button-tool>
    <!-- The tool size, for the tools that float over a drawing: the group takes the class
         aether-button-group--tool and the joined RadioGroup beside it size="tool". Both stand at
         --aether-button-height-tool, and an icon alone is a square of it. -->
    <span class="g-variant">aether-button-group--tool and a joined RadioGroup of size tool: the tools over a drawing</span>
    <div class="g-ex-row">
      <span class="aether-button-group aether-button-group--tool" role="group" aria-label="Drawing">
        <Button label="Fit view" label-hidden title="Fit view" @click="clicks++">
          <template #icon><svg viewBox="0 0 24 24" fill="currentColor"><path :d="mdiFitToScreenOutline" /></svg></template>
        </Button>
        <Button label="Layers" label-hidden title="Layers" @click="clicks++">
          <template #icon><svg viewBox="0 0 24 24" fill="currentColor"><path :d="mdiLayersOutline" /></svg></template>
        </Button>
      </span>
      <RadioGroup
        v-model="toolView"
        variant="joined"
        size="tool"
        :options="[
          { value: 'scene', label: 'Scene' },
          { value: 'table', label: 'Table' },
        ]"
        aria-label="Drawing kind"
      />
    </div>
  </div>

  <div class="g-ex g-ex--tile-wide" data-g-button-float>
    <!-- The same strip floating over a drawing: the group takes aether-button-group--float too and the
         RadioGroup `float`, so both lift off the drawing with --aether-shadow-float. -->
    <span class="g-variant">aether-button-group--float and a joined RadioGroup float: the strip lifts off the drawing</span>
    <div class="g-ex-row g-drawing">
      <span class="aether-button-group aether-button-group--tool aether-button-group--float" role="group" aria-label="Drawing, floating">
        <Button label="Fit view" label-hidden title="Fit view" @click="clicks++">
          <template #icon><svg viewBox="0 0 24 24" fill="currentColor"><path :d="mdiFitToScreenOutline" /></svg></template>
        </Button>
        <Button label="Layers" label-hidden title="Layers" @click="clicks++">
          <template #icon><svg viewBox="0 0 24 24" fill="currentColor"><path :d="mdiLayersOutline" /></svg></template>
        </Button>
      </span>
      <RadioGroup
        v-model="toolView"
        variant="joined"
        size="tool"
        float
        :options="[
          { value: 'scene', label: 'Scene' },
          { value: 'table', label: 'Table' },
        ]"
        aria-label="Drawing kind, floating"
      />
    </div>
  </div>

  <code class="g-ex-state">clicks = {{ clicks }}</code>
</template>

<style scoped>
/* The list is the caller's: no bullets, the rows 4px apart. */
.g-records {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 4px;
}
/* The refused record's dot, at the row's end: the summary carries the word. */
.g-record-refused {
  display: block;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--aether-tone-danger);
}
/* A stand-in for the drawing a floating strip stands over, with room for its shadow. */
.g-drawing {
  padding: 16px 16px 24px;
  border-radius: var(--aether-radius-surface);
  background: var(--aether-panel);
}
/* A colour ramp, as a field legend draws one beside its name. */
.g-ramp {
  display: inline-block;
  width: 48px;
  height: 8px;
  border-radius: 2px;
  background: linear-gradient(90deg, #2c7bb6, #ffffbf, #d7191c);
}
</style>
