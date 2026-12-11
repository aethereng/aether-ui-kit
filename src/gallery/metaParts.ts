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
]
