<script setup lang="ts">
/* A strip of tabs over one panel: the tablist pattern. Each tab is a <button role="tab"> and the strip is
 * one tab stop, on the chosen tab. The arrows choose as they move (automatic activation: the panel is
 * the caller's and already drawn, so there is nothing to wait for), wrap at the ends and skip a disabled
 * tab; Home and End reach the ends. A press chooses too. The chosen tab is aria-selected and draws an
 * underline in the cool ink.
 *
 * ONE PANEL, the default slot, given the chosen tab's id. A slot per tab would need a slot name bound
 * from the data, which the gallery's API rows cannot name; and a caller that must keep a pane mounted
 * while another shows (a chat holding its scroll) draws both in the slot and hides one. The panel is
 * labelled by the chosen tab and that tab controls it. With no default slot the strip draws no panel,
 * for a caller whose panes sit elsewhere.
 *
 * `#end` draws after the tabs in the same strip and outside the tablist: a close button for a pane that
 * is an overlay on a phone. */
import { computed, nextTick, ref, useId } from 'vue'
import type { TabItem, TabsProps } from '../core/types'

const props = withDefaults(defineProps<TabsProps>(), { fill: false })
const emit = defineEmits<{ 'update:modelValue': [id: string] }>()
defineSlots<{
  /** The chosen tab's panel. */
  default?: (props: { tab: string }) => unknown
  /** After the tabs, in the strip and outside the tablist: a close button. */
  end?: () => unknown
}>()

const base = `aether-tabs-${useId()}`
const tabId = (t: TabItem) => `${base}-tab-${props.tabs.indexOf(t)}`
const panelId = `${base}-panel`
const strip = ref<HTMLElement | null>(null)
const chosen = computed(() => props.tabs.find((t) => t.id === props.modelValue && !t.disabled))
/** The one tab stop: the chosen tab, or the first that can be chosen when none is. */
const stop = computed(() => chosen.value ?? props.tabs.find((t) => !t.disabled))

function choose(t: TabItem) {
  if (t.disabled || t.id === props.modelValue) return
  emit('update:modelValue', t.id)
}

function onKey(e: KeyboardEvent) {
  const open = props.tabs.filter((t) => !t.disabled)
  if (open.length === 0) return
  const at = open.indexOf(stop.value!)
  const last = open.length - 1
  let next: number
  if (e.key === 'ArrowRight') next = at < last ? at + 1 : 0
  else if (e.key === 'ArrowLeft') next = at > 0 ? at - 1 : last
  else if (e.key === 'Home') next = 0
  else if (e.key === 'End') next = last
  else return
  e.preventDefault()
  const t = open[next]!
  choose(t)
  /* Focus follows the tab stop once the parent has answered: an accepted tab is the chosen one, and one
     the parent refused leaves the stop where it was, so focus stays there. Scoped to this strip. */
  nextTick(() => {
    const i = props.tabs.indexOf(stop.value ?? t)
    strip.value?.querySelectorAll<HTMLElement>('[role="tab"]')[i]?.focus()
  })
}

const countText = (n: number) => n.toLocaleString()
</script>

<template>
  <div class="aether-tabs" :class="{ 'aether-tabs--fill': fill }">
    <div class="aether-tabs__strip">
      <div ref="strip" class="aether-tabs__list" role="tablist" :aria-label="label" @keydown="onKey">
        <button
          v-for="t in tabs"
          :id="tabId(t)"
          :key="t.id"
          type="button"
          role="tab"
          class="aether-tabs__tab"
          :class="{ 'aether-tabs__tab--on': t === chosen }"
          :aria-selected="t === chosen ? 'true' : 'false'"
          :aria-controls="t === chosen && $slots.default ? panelId : undefined"
          :tabindex="t === stop ? 0 : -1"
          :disabled="t.disabled"
          @click="choose(t)"
        >
          <span>{{ t.label }}</span>
          <!-- A space, so the tab's name reads "Agent 3" where the two boxes would run together. -->
          <template v-if="t.count !== undefined">{{ ' ' }}<span class="aether-tabs__count">{{ countText(t.count) }}</span></template>
        </button>
      </div>
      <div v-if="$slots.end" class="aether-tabs__end"><slot name="end" /></div>
    </div>
    <div
      v-if="$slots.default"
      :id="panelId"
      class="aether-tabs__panel"
      role="tabpanel"
      tabindex="0"
      :aria-labelledby="chosen ? tabId(chosen) : undefined"
    >
      <slot :tab="modelValue" />
    </div>
  </div>
</template>

<style scoped>
.aether-tabs {
  display: flex;
  flex-direction: column;
  min-height: 0;
}
.aether-tabs__strip {
  display: flex;
  align-items: center;
  border-bottom: 1px solid var(--aether-line);
}
.aether-tabs__list {
  display: flex;
  min-width: 0;
  overflow-x: auto;
}
.aether-tabs--fill .aether-tabs__list {
  flex: 1;
}
.aether-tabs__tab {
  flex: 0 0 auto;
  margin: 0;
  padding: 10px 12px;
  border: 0;
  background: transparent;
  color: var(--aether-faint);
  font: inherit;
  font-size: var(--aether-control-font-size);
  font-weight: var(--aether-weight-strong);
  white-space: nowrap;
  cursor: pointer;
  /* The underline is drawn inside the tab, so the chosen tab does not grow taller than the rest. */
  box-shadow: inset 0 -2px 0 transparent;
}
.aether-tabs--fill .aether-tabs__tab {
  flex: 1 1 0;
}
@media (hover: hover) {
  .aether-tabs__tab:hover:not(:disabled):not(.aether-tabs__tab--on) {
    color: var(--aether-ink-soft);
  }
}
.aether-tabs__tab--on {
  color: var(--aether-cool);
  box-shadow: inset 0 -2px 0 var(--aether-cool);
}
.aether-tabs__tab:disabled {
  opacity: 0.5;
  cursor: default;
}
.aether-tabs__tab:focus-visible {
  outline: 2px solid var(--aether-cool);
  outline-offset: -2px;
  border-radius: 2px;
}
.aether-tabs__count {
  display: inline-block;
  min-width: 1.4em;
  margin-left: 2px;
  padding: 1px 5px;
  border-radius: 999px;
  background: var(--aether-selected-wash);
  color: var(--aether-ink);
  font-size: var(--aether-text-sm);
  line-height: 1.3;
  text-align: center;
}
.aether-tabs__end {
  flex: 0 0 auto;
  margin-left: auto;
  padding: 0 4px;
}
.aether-tabs__panel {
  flex: 1 1 auto;
  min-height: 0;
}
.aether-tabs__panel:focus-visible {
  outline: 2px solid var(--aether-cool);
  outline-offset: -2px;
}
@media (pointer: coarse) {
  .aether-tabs__tab {
    min-height: var(--aether-touch);
  }
}
</style>
