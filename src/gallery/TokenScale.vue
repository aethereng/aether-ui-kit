<script setup lang="ts">
/* The kit's corner and icon scales, drawn from the tokens themselves: each box reads its token and
   each caption prints the value the page resolves for it, so what is drawn is what an app gets. */
import { onMounted, ref } from 'vue'
import Icon from '@aether/ui-kit/controls/icon'
import { mdiLayersOutline } from '@mdi/js'

const RADII = [
  { token: '--aether-radius-small', use: 'a tooltip, a read-out', step: 'small' },
  { token: '--aether-radius', use: 'a control', step: 'control' },
  { token: '--aether-radius-surface', use: 'a card, a panel', step: 'surface' },
  { token: '--aether-radius-pill', use: 'a pill', step: 'pill' },
]
const ICONS = [
  { token: '--aether-icon-size', use: 'in a control, in text', step: 'control' },
  { token: '--aether-icon-size-tool', use: 'in a tool group', step: 'tool' },
]
const values = ref<Record<string, string>>({})
onMounted(() => {
  const root = getComputedStyle(document.documentElement)
  values.value = Object.fromEntries(
    [...RADII, ...ICONS].map(({ token }) => [token, root.getPropertyValue(token).trim()]),
  )
})
</script>

<template>
  <div id="token-scale" class="g-scale">
    <div class="g-demo g-scale__demo">
      <div class="g-scale__row" role="list" aria-label="Corner radii">
        <figure v-for="r in RADII" :key="r.token" class="g-scale__item" role="listitem">
          <span :class="['g-scale__box', `g-scale__box--${r.step}`]"></span>
          <figcaption>
            <code>{{ r.token }}</code> {{ values[r.token] }}: {{ r.use }}
          </figcaption>
        </figure>
      </div>
      <div class="g-scale__row" role="list" aria-label="Icon sizes">
        <figure v-for="i in ICONS" :key="i.token" class="g-scale__item" role="listitem">
          <span :class="['g-scale__icon', `g-scale__icon--${i.step}`]"
            ><Icon :path="mdiLayersOutline" size="100%"
          /></span>
          <figcaption>
            <code>{{ i.token }}</code> {{ values[i.token] }}: {{ i.use }}
          </figcaption>
        </figure>
      </div>
    </div>
  </div>
</template>

<style scoped>
.g-scale__demo {
  display: grid;
  gap: 16px;
  margin-top: 16px;
}
.g-scale__row {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
}
.g-scale__item {
  margin: 0;
  display: grid;
  justify-items: start;
  gap: 6px;
  width: 176px;
  font-size: var(--aether-text-sm);
  color: var(--aether-ink-soft);
}
.g-scale__item code {
  display: block;
  color: var(--aether-ink);
}
.g-scale__box {
  box-sizing: border-box;
  width: 96px;
  height: 56px;
  border: 1px solid var(--aether-line-strong);
  background: var(--aether-surface);
}
.g-scale__box--small {
  border-radius: var(--aether-radius-small);
}
.g-scale__box--control {
  border-radius: var(--aether-radius);
}
.g-scale__box--surface {
  border-radius: var(--aether-radius-surface);
}
.g-scale__box--pill {
  border-radius: var(--aether-radius-pill);
}
.g-scale__icon {
  display: inline-flex;
  color: var(--aether-ink);
  outline: 1px dashed var(--aether-line-strong);
}
.g-scale__icon--control {
  width: var(--aether-icon-size);
  height: var(--aether-icon-size);
}
.g-scale__icon--tool {
  width: var(--aether-icon-size-tool);
  height: var(--aether-icon-size-tool);
}
</style>
