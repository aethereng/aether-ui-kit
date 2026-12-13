<script setup lang="ts">
/* @aether/ui-kit gallery.
 *
 * This page is also the kit's own proof: it is a HOST APP. It defines the --aether-* tokens
 * itself (light + dark below) and the kit's components follow, which is exactly the contract
 * a consumer gets. The theme switch at the top is not a mock; it re-themes this page, and the
 * components re-theme with it because they read their colours from those tokens. */
import { ref, onMounted, onBeforeUnmount, computed } from 'vue'
import GSection from './GSection.vue'
import TokenScale from './TokenScale.vue'
/* The nav's two buttons are the kit's own Button. This page is the kit's proof, so its chrome
 * should be built from it: a hand-rolled <button> here would mean a Button regression could not
 * show up on the page that documents Button. It also makes the two the same height on every
 * pointer type by construction, including the dense coarse floor `.g-nav .aether-button` sets. */
import Button from '@aether/ui-kit/controls/button'
/* Same rule as Button above: the rail's groups are the kit's Disclosure. */
import Disclosure from '@aether/ui-kit/controls/disclosure'
import { COMPONENTS, GROUPS, byGroup, type Group } from './meta'
/* Examples live in their own files so the gallery can RENDER one and DISPLAY its source from the
 * same bytes -- see GSection's `source` prop. `?raw` is Vite giving us the file as a string. */
import ChipExample from './examples/ChipExample.vue'
import ChipExampleSrc from './examples/ChipExample.vue?raw'
import BadgeExample from './examples/BadgeExample.vue'
import CalloutExample from './examples/CalloutExample.vue'
import BadgeExampleSrc from './examples/BadgeExample.vue?raw'
import CalloutExampleSrc from './examples/CalloutExample.vue?raw'
import CardExample from './examples/CardExample.vue'
import CardExampleSrc from './examples/CardExample.vue?raw'
import DateFieldExample from './examples/DateFieldExample.vue'
import DateFieldExampleSrc from './examples/DateFieldExample.vue?raw'
import RadioGroupExample from './examples/RadioGroupExample.vue'
import RadioGroupExampleSrc from './examples/RadioGroupExample.vue?raw'
import TextFieldExample from './examples/TextFieldExample.vue'
import TextFieldExampleSrc from './examples/TextFieldExample.vue?raw'
import NumberFieldExample from './examples/NumberFieldExample.vue'
import NumberFieldExampleSrc from './examples/NumberFieldExample.vue?raw'
import SelectExample from './examples/SelectExample.vue'
import SelectExampleSrc from './examples/SelectExample.vue?raw'
import ListboxExample from './examples/ListboxExample.vue'
import ListboxExampleSrc from './examples/ListboxExample.vue?raw'
import SliderExample from './examples/SliderExample.vue'
import SliderExampleSrc from './examples/SliderExample.vue?raw'
import SpinnerExample from './examples/SpinnerExample.vue'
import SpinnerExampleSrc from './examples/SpinnerExample.vue?raw'
import SwitchExample from './examples/SwitchExample.vue'
import SwitchExampleSrc from './examples/SwitchExample.vue?raw'
import CheckboxExample from './examples/CheckboxExample.vue'
import CheckboxExampleSrc from './examples/CheckboxExample.vue?raw'
import CopyButtonExample from './examples/CopyButtonExample.vue'
import CopyButtonExampleSrc from './examples/CopyButtonExample.vue?raw'
import TooltipExample from './examples/TooltipExample.vue'
import TooltipExampleSrc from './examples/TooltipExample.vue?raw'
import MenuExample from './examples/MenuExample.vue'
import MenuExampleSrc from './examples/MenuExample.vue?raw'
import DialogExample from './examples/DialogExample.vue'
import DialogExampleSrc from './examples/DialogExample.vue?raw'
import ButtonExample from './examples/ButtonExample.vue'
import ButtonExampleSrc from './examples/ButtonExample.vue?raw'
import PartPages from './PartPages.vue'
import DisclosureExample from './examples/DisclosureExample.vue'
import DisclosureExampleSrc from './examples/DisclosureExample.vue?raw'
import SearchFieldExample from './examples/SearchFieldExample.vue'
import SearchFieldExampleSrc from './examples/SearchFieldExample.vue?raw'
import FilterRailExample from './examples/FilterRailExample.vue'
import FilterRailExampleSrc from './examples/FilterRailExample.vue?raw'
import ChatPanelExample from './examples/ChatPanelExample.vue'
import ChatPanelExampleSrc from './examples/ChatPanelExample.vue?raw'
import ChatRefChipExample from './examples/ChatRefChipExample.vue'
import ChatRefChipExampleSrc from './examples/ChatRefChipExample.vue?raw'
import ToastExample from './examples/ToastExample.vue'
import ToastExampleSrc from './examples/ToastExample.vue?raw'
import PlayerExample from './examples/PlayerExample.vue'
import PlayerExampleSrc from './examples/PlayerExample.vue?raw'
import PropertyEditorExample from './examples/PropertyEditorExample.vue'
import PropertyEditorExampleSrc from './examples/PropertyEditorExample.vue?raw'
import NetworkGraphExample from './examples/NetworkGraphExample.vue'
import NetworkGraphExampleSrc from './examples/NetworkGraphExample.vue?raw'
import GanttExample from './examples/GanttExample.vue'
import GanttExampleSrc from './examples/GanttExample.vue?raw'
import GalleryExample from './examples/GalleryExample.vue'
import GalleryExampleSrc from './examples/GalleryExample.vue?raw'
import ProgressOverlayExample from './examples/ProgressOverlayExample.vue'
import ProgressOverlayExampleSrc from './examples/ProgressOverlayExample.vue?raw'
import ScrimExample from './examples/ScrimExample.vue'
import ScrimExampleSrc from './examples/ScrimExample.vue?raw'
import LegendExample from './examples/LegendExample.vue'
import LegendExampleSrc from './examples/LegendExample.vue?raw'
import LinePlotExample from './examples/LinePlotExample.vue'
import LinePlotExampleSrc from './examples/LinePlotExample.vue?raw'
import IconExample from './examples/IconExample.vue'
import IconExampleSrc from './examples/IconExample.vue?raw'
import RecordFieldExample from './examples/RecordFieldExample.vue'
import RecordFieldExampleSrc from './examples/RecordFieldExample.vue?raw'
import RecordTableExample from './examples/RecordTableExample.vue'
import RecordTableExampleSrc from './examples/RecordTableExample.vue?raw'
import StepControlExample from './examples/StepControlExample.vue'
import StepControlExampleSrc from './examples/StepControlExample.vue?raw'
import FigureLineExample from './examples/FigureLineExample.vue'
import FigureLineExampleSrc from './examples/FigureLineExample.vue?raw'
// The gallery's own sheets, imported last so they land after every part's CSS in the bundle, where
// its <style> block used to land. Their order is the order their rules had there.
import './styles/theme.css'
import './styles/chrome.css'
import './styles/examples.css'



/* ── page theme: the kit's token contract, demonstrated ── */
const THEME_KEY = 'aether-theme'

function saved(): 'paper' | 'timber' {
  try {
    return localStorage.getItem(THEME_KEY) === 'timber' ? 'timber' : 'paper'
  } catch {
    return 'paper' /* private mode: the switch still works for this session */
  }
}

/* APPLIED AT SETUP, NOT onMounted, and that is a bug fix.
 *
 * Applied after mount, the page painted once in the light palette and then had the dark one
 * swapped underneath it; this starts a transition on every element whose background is a token.
 * Most settle. `.aether-chip--row.on` did not: measured on a clean load in the dark theme, its
 * background stayed at the light palette's panel colour indefinitely, giving light ink on a light
 * pill at 1.1:1 while `getAnimations()` reported nothing running. A transition that begins before
 * the element has settled can commit its start value and never finish.
 *
 * Setting the attribute during setup means the first paint is already in the right palette, so
 * there is no transition to lose. */
const theme = ref<'paper' | 'timber'>(saved())
document.documentElement.setAttribute('data-theme', theme.value)

/* A deliberate theme SWITCH is the other half: the palette changes under a rendered page, so the
 * same transitions fire for real. They are there to make a hover feel responsive, and a hover is
 * not what happened: suppressed for one frame so the swap is instant and nothing can latch. */
function applyTheme(t: 'paper' | 'timber') {
  const root = document.documentElement
  root.classList.add('g-no-transition')
  theme.value = t
  root.setAttribute('data-theme', t)
  /* Force the new palette to commit while transitions are off, then restore them; synchronously,
     in one turn. A requestAnimationFrame pair is the usual way to write this and it is wrong here:
     rAF is throttled in a background tab, so switching the theme and then leaving the tab would
     strand the class and disable every transition on the page until it was next foregrounded.
     Reading offsetHeight forces the reflow with no timer to miss. */
  void root.offsetHeight
  root.classList.remove('g-no-transition')
  try {
    localStorage.setItem(THEME_KEY, t)
  } catch {
    /* private mode */
  }
}

const KIT_VERSION = __KIT_VERSION__

/* ── stats: derived, never hand-counted, so they cannot go stale ── */
const stats = computed(() => ({
  components: COMPONENTS.length,
  cores: COMPONENTS.filter((c) => c.core).length,
  props: COMPONENTS.reduce((n, c) => n + c.props.length, 0),
}))

/* The component rail. Open state only matters below the dock breakpoint, where it is a
   sheet; above it the rail is permanently docked and this flag is inert. */
const railOpen = ref(false)
function onRailKey(e: KeyboardEvent) {
  if (e.key === 'Escape' && railOpen.value) railOpen.value = false
}
onMounted(() => window.addEventListener('keydown', onRailKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onRailKey))

const groupAnchor = (g: Group) => g.toLowerCase()

/* ── the rail's groups ──
   The rail listed every component flat: 26 rows plus 4 headings in a 260px column, which is past
   the fold on a laptop, so finding a component meant scrolling a list to find a list. The groups
   collapse now and the rail is four rows until asked for more.

   Built from the kit's own Disclosure, for the same reason the nav's buttons are Buttons: chrome this
   page hand-rolls is chrome that cannot fail when the component it imitates regresses. It also puts
   Disclosure under a shape its own demo does not: four controlled instances sharing one state, and
   the `aside` slot carrying a real control. */
const openGroups = ref(new Set<Group>())

/** The group holding whatever the URL points at: a component id (#slider) or a group anchor
 *  (#forms), because both are real targets on this page. */
function groupFromHash(hash: string): Group | undefined {
  const id = hash.replace(/^#/, '')
  if (!id) return undefined
  return COMPONENTS.find((c) => c.id === id)?.group ?? GROUPS.find((g) => groupAnchor(g) === id)
}

/* Exactly one group open on arrival: the one you were sent to, or the first. Opening none leaves
   four dead rows on first paint; opening all restores the wall this replaces. Set at setup rather
   than onMounted so the rail paints in its final state; the same first-paint rule the theme
   above follows, and for the same reason. */
openGroups.value.add(groupFromHash(location.hash) ?? GROUPS[0]!)

/* Independent, not an accordion. Collapsing a group the reader opened, because they opened another
   one, is the kind of tidiness that costs a comparison they were in the middle of. */
function setGroup(g: Group, open: boolean) {
  if (open) openGroups.value.add(g)
  else openGroups.value.delete(g)
}
</script>

<template>
  <a class="g-skip" href="#controls">Skip to components</a>

  <!-- The bar holds three things and only ever three: brand, the rail trigger, the theme
       switch. The component links used to live here too, and there is no width at which that
       works -- 10 components already overflowed a 1265px desktop by 89px, clipping NetworkGraph
       and Gantt behind a deliberately hidden scrollbar, and the list grows with every
       component added. They live in the rail below now. -->
  <nav class="g-nav">
    <div class="g-nav__in">
      <a class="g-nav__brand" href="#top">@aether/ui-kit</a>
      <Button
        class="g-nav__railtoggle"
        :label="railOpen ? 'Close' : 'Components'"
        :aria-expanded="railOpen"
        aria-controls="g-rail"
        @click="railOpen = !railOpen"
      />
      <span class="g-nav__spacer" />
      <!-- One button, not a two-option RadioGroup. A theme switch has exactly one thing to say, and it
           is not "which of these two are you" -- it is "press this to change". The label names the
           theme you will GET, so the button is its own affordance.
           Both nav buttons are the kit's Button, so they are the same height on every pointer type
           by construction -- including the dense coarse floor `.g-nav .aether-button` sets. -->
      <Button
        :label="theme === 'timber' ? 'Light' : 'Dark'"
        :title="theme === 'timber' ? 'Switch to the light theme' : 'Switch to the dark theme'"
        @click="applyTheme(theme === 'timber' ? 'paper' : 'timber')"
      />
    </div>
  </nav>

  <!-- Docked beside the content on a wide screen, a dismissible sheet below that. One source of
       truth for the order -- `byGroup` also drives the sections below, so the rail cannot list
       them in an order the page does not use. -->
  <aside id="g-rail" class="g-rail" :class="{ open: railOpen }" aria-label="Components">
    <Disclosure
      v-for="g in GROUPS"
      :key="g"
      :label="g"
      :meta="`${byGroup(g).length} components`"
      :open="openGroups.has(g)"
      @update:open="setGroup(g, $event)"
    >
      <!-- The group heading is still somewhere you can go, and the toggle no longer takes you
           there. `aside` is Disclosure's slot for precisely this: a control that stays reachable
           while the panel is COLLAPSED, rendered as a sibling of the toggle so it is its own tab
           stop rather than a link nested inside a button. -->
      <template #aside>
        <a
          class="g-rail__jump"
          :href="'#' + groupAnchor(g)"
          :aria-label="`Jump to ${g}`"
          :title="`Jump to ${g}`"
          @click="railOpen = false"
          >→</a
        >
      </template>
      <a
        v-for="c in byGroup(g)"
        :key="c.id"
        class="g-rail__item"
        :href="'#' + c.id"
        @click="railOpen = false"
        >{{ c.name }}</a
      >
    </Disclosure>
  </aside>
  <!-- A scrim is a mouse convenience, and it cannot carry the keyboard path the rule asks for: it
       is not focusable, so a keydown bound here would never fire. The keyboard equivalent already
       exists elsewhere and is what makes this dismissible without a pointer; `onRailKey` closes on
       Escape, and the toggle carries aria-expanded. The rule is disabled for that reason. -->
  <!-- eslint-disable-next-line vuejs-accessibility/click-events-have-key-events, vuejs-accessibility/no-static-element-interactions -->
  <div v-if="railOpen" class="g-rail__scrim" @click="railOpen = false"></div>

  <div id="top" class="gallery">
    <header class="g-hero">
      <h1>@aether/ui-kit</h1>
      <p class="g-hero__lede">
        Shared interface components for Aether's engineering surfaces: a framework-free core with a
        thin Vue wrapper, so the mechanics can outlive the framework.
      </p>
      <p class="g-hero__sub">
        The kit decides how a control
        <em>behaves</em>; what a category means, what a colour encodes, and what the data
        <em>is</em> stay with the caller.
      </p>
      <dl class="g-stats">
        <div><dt>Components</dt><dd>{{ stats.components }}</dd></div>
        <div><dt>Framework-free cores</dt><dd>{{ stats.cores }}</dd></div>
        <div><dt>Documented props</dt><dd>{{ stats.props }}</dd></div>
        <div><dt>Runtime dependencies</dt><dd>0</dd></div>
      </dl>
      <p class="g-hero__meta">
        <code>v{{ KIT_VERSION }}</code> · Apache-2.0 · Vue 3.5 peer dependency · no runtime dependencies of its
        own
      </p>
    </header>

    <section class="g-contract">
      <h2>The token contract</h2>
      <p>
        Components read their colours from <code>--aether-*</code> custom properties, apart from a
        few shadows, highlights and a scrim in near-black or white at low alpha, which sit over any
        theme. The kit ships a light fallback palette so it renders standalone, and a host app
        overrides those tokens to make the kit its own. <strong>This page is that host</strong>: the
        light/dark switch above rewrites the tokens and every component below follows, with no
        component code involved.
      </p>
      <pre><code>/* in your app, after importing '@aether/ui-kit/styles' */
:root {
  --aether-surface: var(--my-surface);
  --aether-ink:     var(--my-ink);
  --aether-cool:    var(--my-accent);
}</code></pre>
      <p class="g-contract__warn">
        Import order matters: load <code>@aether/ui-kit/styles</code> <em>before</em> your own
        tokens. Both define <code>:root</code>, so on equal specificity the last one wins.
      </p>
      <p>
        The corner and icon scales are tokens too, so an app's own parts can match the kit's without
        copying its numbers.
      </p>
      <TokenScale />
    </section>

    <template v-for="g in GROUPS" :key="g">
      <h2 :id="groupAnchor(g)" class="g-group">{{ g }}</h2>

      <template v-for="c in byGroup(g)" :key="c.id">
        <!-- Controls -->

        <GSection v-if="c.id === 'chip'" :meta="c" :source="ChipExampleSrc">
          <ChipExample />
        </GSection>

        <GSection v-else-if="c.id === 'date-field'" :meta="c" :source="DateFieldExampleSrc">
          <DateFieldExample />
        </GSection>

        <GSection v-else-if="c.id === 'radio-group'" :meta="c" :source="RadioGroupExampleSrc">
          <RadioGroupExample />
        </GSection>

        <GSection v-else-if="c.id === 'card'" :meta="c" :source="CardExampleSrc">
          <CardExample />
        </GSection>

        <GSection v-else-if="c.id === 'badge'" :meta="c" :source="BadgeExampleSrc">
          <BadgeExample />
        </GSection>

        <GSection v-else-if="c.id === 'callout'" :meta="c" :source="CalloutExampleSrc">
          <CalloutExample />
        </GSection>

        <GSection v-else-if="c.id === 'switch'" :meta="c" :source="SwitchExampleSrc">
          <SwitchExample />
        </GSection>

        <GSection v-else-if="c.id === 'checkbox'" :meta="c" :source="CheckboxExampleSrc">
          <CheckboxExample />
        </GSection>

        <GSection v-else-if="c.id === 'text-field'" :meta="c" :source="TextFieldExampleSrc">
          <TextFieldExample />
        </GSection>

        <GSection v-else-if="c.id === 'number-field'" :meta="c" :source="NumberFieldExampleSrc">
          <NumberFieldExample />
        </GSection>

        <GSection v-else-if="c.id === 'select'" :meta="c" :source="SelectExampleSrc">
          <SelectExample />
        </GSection>
        <GSection v-else-if="c.id === 'listbox'" :meta="c" :source="ListboxExampleSrc">
          <ListboxExample />
        </GSection>

        <GSection v-else-if="c.id === 'slider'" :meta="c" :source="SliderExampleSrc">
          <SliderExample />
        </GSection>

        <GSection v-else-if="c.id === 'spinner'" :meta="c" :source="SpinnerExampleSrc">
          <SpinnerExample />
        </GSection>

        <GSection v-else-if="c.id === 'tooltip'" :meta="c" :source="TooltipExampleSrc">
          <TooltipExample />
        </GSection>

        <GSection v-else-if="c.id === 'copy-button'" :meta="c" :source="CopyButtonExampleSrc">
          <CopyButtonExample />
        </GSection>

        <GSection v-else-if="c.id === 'menu'" :meta="c" :source="MenuExampleSrc">
          <MenuExample />
        </GSection>

        <GSection v-else-if="c.id === 'dialog'" :meta="c" :source="DialogExampleSrc">
          <DialogExample />
        </GSection>

        <GSection v-else-if="c.id === 'button'" :meta="c" :source="ButtonExampleSrc">
          <ButtonExample />
        </GSection>


        <GSection v-else-if="c.id === 'disclosure'" :meta="c" :source="DisclosureExampleSrc">
          <DisclosureExample />
        </GSection>

        <GSection v-else-if="c.id === 'filter-rail'" :meta="c" :source="FilterRailExampleSrc">
          <FilterRailExample />
        </GSection>

        <GSection v-else-if="c.id === 'search-field'" :meta="c" :source="SearchFieldExampleSrc">
          <SearchFieldExample />
        </GSection>

        <GSection v-else-if="c.id === 'player'" :meta="c" :source="PlayerExampleSrc">
          <PlayerExample />
        </GSection>

        <!-- Forms -->
        <GSection v-else-if="c.id === 'property-editor'" :meta="c" :source="PropertyEditorExampleSrc">
          <PropertyEditorExample />
        </GSection>

        <!-- Visualization -->
        <GSection v-else-if="c.id === 'network-graph'" :meta="c" :source="NetworkGraphExampleSrc">
          <NetworkGraphExample />
        </GSection>

        <GSection v-else-if="c.id === 'gantt'" :meta="c" :source="GanttExampleSrc">
          <GanttExample />
        </GSection>

        <GSection v-else-if="c.id === 'chat-panel'" :meta="c" :source="ChatPanelExampleSrc">
          <ChatPanelExample />
        </GSection>
        <GSection v-else-if="c.id === 'chat-ref-chip'" :meta="c" :source="ChatRefChipExampleSrc">
          <ChatRefChipExample />
        </GSection>

        <GSection v-else-if="c.id === 'toast'" :meta="c" :source="ToastExampleSrc">
          <ToastExample />
        </GSection>

        <GSection v-else-if="c.id === 'gallery'" :meta="c" :source="GalleryExampleSrc">
          <GalleryExample />
        </GSection>

        <GSection v-else-if="c.id === 'progress-overlay'" :meta="c" :source="ProgressOverlayExampleSrc">
          <ProgressOverlayExample />
        </GSection>
        <GSection v-else-if="c.id === 'scrim'" :meta="c" :source="ScrimExampleSrc">
          <ScrimExample />
        </GSection>

        <GSection v-else-if="c.id === 'legend'" :meta="c" :source="LegendExampleSrc">
          <LegendExample />
        </GSection>

        <GSection v-else-if="c.id === 'line-plot'" :meta="c" :source="LinePlotExampleSrc">
          <LinePlotExample />
        </GSection>

        <GSection v-else-if="c.id === 'icon'" :meta="c" :source="IconExampleSrc">
          <IconExample />
        </GSection>

        <GSection v-else-if="c.id === 'record-field'" :meta="c" :source="RecordFieldExampleSrc">
          <RecordFieldExample />
        </GSection>

        <GSection v-else-if="c.id === 'record-table'" :meta="c" :source="RecordTableExampleSrc">
          <RecordTableExample />
        </GSection>

        <GSection v-else-if="c.id === 'step-control'" :meta="c" :source="StepControlExampleSrc">
          <StepControlExample />
        </GSection>

        <GSection v-else-if="c.id === 'figure-line'" :meta="c" :source="FigureLineExampleSrc">
          <FigureLineExample />
        </GSection>
        <PartPages v-else :c="c" />
      </template>
    </template>

    <footer class="g-foot">
      <h2>Using the kit</h2>
      <pre><code>// once, at your app entry
import '@aether/ui-kit/styles'
import './your-tokens.css'   // after the kit (see the token contract above)

// then, per component
import RadioGroup from '@aether/ui-kit/controls/radio-group'</code></pre>
      <p>
        Each component exposes its own subpath, so a consumer pulls only what it uses. Components
        with a <span class="g-badge-inline">core</span> badge have a plain-TypeScript module
        underneath with no Vue import; that is the part designed to outlive this wrapper.
      </p>
    </footer>
  </div>
</template>
