/* The gallery pages of the parts added after meta.ts neared 1,000 lines. meta.ts appends these to
 * COMPONENTS, so the rail, the pages and gallery-api.test read them as any other; the rail sorts by
 * name within a group, so where an entry sits here moves nothing on the page. */
import type { CompMeta } from './meta'

export const PART_PAGES: CompMeta[] = [
  {
    id: 'tabs',
    name: 'Tabs',
    subpath: '@aether/ui-kit/controls/tabs',
    group: 'Controls',
    blurb: 'A strip of tabs over one panel.',
    detail:
      'Each tab is a `role="tab"` button and the strip is one tab stop, on the chosen tab. The arrows choose as they move and wrap at the ends, Home and End reach the ends, and a disabled tab is skipped; a press chooses too. The chosen tab is `aria-selected` and drawn with an underline in the cool ink. A tab\'s `count` is drawn after its label in a pip, and read after it. The panel is the default slot, given the chosen tab\'s id, labelled by that tab; a pane that must stay mounted while another shows is drawn in the slot and hidden by the caller. `#end` draws after the tabs in the strip, outside the tablist: a close button.',
    props: [
      { name: 'tabs', type: 'TabItem[]', note: '{ id, label, count?, disabled? }' },
      { name: 'modelValue', type: 'string', note: "the chosen tab's id (v-model)" },
      { name: 'label', type: 'string', note: "the strip's accessible name" },
      { name: 'fill', type: 'boolean?', note: "default false; the tabs share the strip's width equally" },
    ],
    emits: [{ name: 'update:modelValue', type: '[id: string]', note: 'v-model; an arrow, Home, End or a press' }],
    slots: [
      { name: 'default', type: '{ tab: string }', note: "the panel, given the chosen tab's id; with no slot there is no panel" },
      { name: 'end', type: 'no props', note: 'after the tabs, in the strip and outside the tablist: a close button' },
    ],
  },
  {
    id: 'disclosure',
    name: 'Disclosure',
    subpath: '@aether/ui-kit/controls/disclosure',
    group: 'Controls',
    blurb: 'A collapsible panel whose header row can hold its own controls.',
    detail:
      'A panel that collapses. It draws its own card, so it is the surface rather than a header inside one. `open` belongs to the caller, and the `#aside` slot holds controls that stay reachable while it is closed. Find-in-page still reaches collapsed text. `variant: \'quiet\'` draws no card, for a line under a paragraph; `native` draws a `<details>`, which a page saved without its script still opens.',
    props: [
      { name: 'label', type: 'string', note: 'header text, and the toggle’s accessible name' },
      { name: 'open', type: 'boolean?', note: 'controlled by the caller; the panel never self-toggles' },
      { name: 'meta', type: 'string?', note: 'quieter second line: a filename, a count, what is inside' },
      { name: 'disabled', type: 'boolean?', note: 'the toggle emits nothing' },
      { name: 'variant', type: "'panel' | 'quiet'?", note: "default 'panel'; 'quiet' draws no card: a line of small faint words, the region in the text's flow under it" },
      { name: 'native', type: 'boolean?', note: 'a <details> and <summary>, which open with no script; #aside is not drawn' },
    ],
    emits: [{ name: 'update:open', type: '[boolean]', note: 'also fired by find-in-page reveal' }],
    slots: [
      { name: 'default', type: 'no props', note: 'the collapsible region' },
      { name: 'head', type: 'no props', note: 'drawn content in the toggle in place of label and meta; label stays its accessible name' },
      {
        name: 'aside',
        type: 'no props',
        note: 'header controls that stay reachable while COLLAPSED: a link, a menu, a badge. Rendered as a sibling of the toggle, never inside it, so each is its own tab stop',
      },
    ],
  },
]
