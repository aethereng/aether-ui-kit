<script setup lang="ts">
/* THIS FILE IS THE EXAMPLE: rendered as the demo and sliced for the Template/Script tabs. */
import { ref } from 'vue'
import SidePane from '@aether/ui-kit/controls/side-pane'
import Tabs from '@aether/ui-kit/controls/tabs'
import Button from '@aether/ui-kit/controls/button'
import FigureLine from '@aether/ui-kit/controls/figure-line'
import type { SheetHeight, SidePaneForm } from '@aether/ui-kit/controls/core'

/* The scene and the pane share one row, and the row is positioned, so the sheet stands over the scene's foot.
   The panel comes out from the results bar, which the scene draws only at panel width; the column always
   shows, and the sheet always shows its peek. Resize the window to see each form. */
const form = ref<SidePaneForm>('column')
const open = ref(false)
const height = ref<SheetHeight>('peek')
const tab = ref('results')
const peak = { u: 19.4 }
const one = (v: number) => v.toFixed(1)

/* Each force's line along the member, as fractions of its box: illustrative. */
const forces = [
  { name: 'N', unit: 'kN', line: 'M0 18 L100 19', fill: 'M0 10 L100 10 L100 19 L0 18 Z' },
  { name: 'V', unit: 'kN', line: 'M0 12 L100 10', fill: 'M0 12 L100 10 L100 20 L0 20 Z' },
  { name: 'M', unit: 'kN·m', line: 'M0 26 L100 6', fill: 'M50 16 L100 6 L100 16 Z' },
]
</script>

<template>
  <div class="g-ex g-ex--full">
    <span class="g-variant">a column from 1280 px, a panel that pushes the scene from 768 px, a sheet below</span>
    <div class="side-pane-example">
      <div class="side-pane-example__scene">
        <svg class="side-pane-example__frame" viewBox="0 0 300 200" role="img" aria-label="A portal frame, its beam deflected">
          <path d="M60 180 L64 40 Q150 70 236 52 L232 180" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" />
          <path d="M56 186 h16 M224 186 h16" stroke="currentColor" stroke-width="3" />
        </svg>
        <div v-if="form === 'panel'" class="side-pane-example__bar">
          <FigureLine class="side-pane-example__line" template="Deflection |u| {u} mm at beam" :values="peak" :format="one" />
          <Button
            label="Results"
            variant="quiet"
            size="small"
            aria-controls="side-pane-example-inspector"
            :aria-expanded="open"
            @click="open = !open"
          />
        </div>
      </div>
      <SidePane
        id="side-pane-example-inspector"
        v-model:open="open"
        v-model:height="height"
        label="Inspector"
        @form="form = $event"
      >
        <template #peek>
          <FigureLine class="side-pane-example__line" template="Deflection |u| {u} mm at beam" :values="peak" :format="one" />
        </template>
        <template #default="{ form: shown, close }">
          <Tabs
            v-model="tab"
            label="Inspector"
            :tabs="[
              { id: 'results', label: 'Results' },
              { id: 'inputs', label: 'Inputs' },
            ]"
          >
            <div v-if="tab === 'results'" class="side-pane-example__body">
              <h3>Member beam</h3>
              <figure v-for="f in forces" :key="f.name" class="side-pane-example__force">
                <figcaption><b>{{ f.name }}</b><span>{{ f.unit }}</span></figcaption>
                <svg viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true">
                  <path :d="f.fill" class="side-pane-example__fill" />
                  <path :d="f.line" fill="none" stroke="currentColor" stroke-width="1.2" vector-effect="non-scaling-stroke" />
                </svg>
                <span class="side-pane-example__note">illustrative</span>
              </figure>
              <p class="side-pane-example__peak">
                <span>Deflection |u|</span>
                <strong>19.4 <small>mm</small></strong>
                <span>at station 8 of 33</span>
              </p>
            </div>
            <p v-else class="side-pane-example__body">The member's ends, section and material.</p>
            <template v-if="shown === 'panel'" #end>
              <Button label="Close" variant="quiet" size="small" @click="close" />
            </template>
          </Tabs>
        </template>
      </SidePane>
    </div>
    <code class="g-ex-state">form = {{ form }}, open = {{ open }}, height = {{ height }}</code>
  </div>
</template>

<style scoped>
.side-pane-example {
  position: relative;
  display: flex;
  align-self: stretch;
  height: 460px;
  overflow: hidden;
  border: 1px solid var(--aether-line);
  border-radius: var(--aether-radius-surface);
  background: var(--aether-panel);
}
.side-pane-example__scene {
  position: relative;
  flex: 1 1 auto;
  min-width: 0;
  display: grid;
  place-items: center;
  color: var(--aether-cool);
}
.side-pane-example__frame {
  width: min(80%, 420px);
}
.side-pane-example__bar {
  position: absolute;
  inset-inline: 0;
  bottom: 0;
  display: flex;
  align-items: center;
  gap: 8px;
  height: 40px;
  padding: 0 8px 0 14px;
  border-top: 1px solid var(--aether-line);
  background: var(--aether-surface);
  color: var(--aether-ink);
}
.side-pane-example__line {
  flex: 1;
  font-size: var(--aether-control-font-size);
  color: var(--aether-ink-soft);
}
.side-pane-example__body {
  margin: 0;
  padding: 16px;
  font-size: var(--aether-control-font-size);
}
.side-pane-example__body h3 {
  margin: 0 0 10px;
  font-size: 15px;
}
.side-pane-example__force {
  margin: 0 0 10px;
}
.side-pane-example__force figcaption {
  display: flex;
  justify-content: space-between;
  margin-bottom: 4px;
  color: var(--aether-ink-soft);
}
.side-pane-example__force svg {
  display: block;
  width: 100%;
  height: 44px;
  border: 1px solid var(--aether-line);
  border-radius: var(--aether-radius);
  color: var(--aether-ink);
}
.side-pane-example__fill {
  fill: var(--aether-cool-wash);
}
.side-pane-example__note {
  font-size: var(--aether-text-sm);
  font-style: italic;
  color: var(--aether-faint);
}
.side-pane-example__peak {
  display: grid;
  gap: 2px;
  margin: 16px 0 0;
  color: var(--aether-ink-soft);
}
.side-pane-example__peak strong {
  font-family: var(--g-mono);
  font-size: 22px;
  font-weight: 500;
  color: var(--aether-cool);
}
.side-pane-example__peak small {
  font-size: 13px;
}
</style>
