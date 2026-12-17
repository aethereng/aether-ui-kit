/* Gallery metadata: the single source for section titles, import lines, API tables, and the
 * worked example shown under each demo.
 *
 * Every prop and emit below is transcribed from the component's own defineProps/defineEmits.
 * If a signature changes and this file does not, the gallery is lying; so treat this as part
 * of the component contract.
 *
 * This file holds NO example code. Each section's Template and Script tabs are sliced at runtime
 * out of the example file that renders its demo (src/gallery/examples/), so what is on screen is
 * always the code that ran. There used to be `template` and `script` strings here as a second
 * copy, and they had drifted in 8 of 10 sections before being deleted -- a hand-maintained twin
 * of a live demo is a stale twin. Do not reintroduce them.
 *
 * `core` names the framework-free module a component sits on, when it has one. That split is
 * the kit's whole architecture: mechanics in a plain-TS core, a thin wrapper per framework.
 *
 * This file holds the types and the helpers. The pages are in modules beside it, one per group
 * (metaForms.ts, metaControls.ts, metaOverlays.ts, metaVisualization.ts), and metaParts.ts holds
 * pages of every group; COMPONENTS spreads them all.
 */
import { FORM_PAGES } from './metaForms'
import { CONTROL_PAGES } from './metaControls'
import { OVERLAY_PAGES } from './metaOverlays'
import { VISUALIZATION_PAGES } from './metaVisualization'
import { PART_PAGES } from './metaParts'

export type Group = 'Controls' | 'Overlays' | 'Forms' | 'Visualization'

export interface ApiRow {
  name: string
  type: string
  note?: string
}

export interface CompMeta {
  id: string
  name: string
  /* ONE component per section, so this is always a real import specifier. There used to be an
     `imports` list here for sections documenting several at once; because those emitted
     `import A · B from 'x · y'`, which is not code, into a block with a copy button. The list
     fixed the symptom; one section per component removes the cause, and a reader looking for
     Select now finds a section called Select. */
  subpath: string
  group: Group
  /** One line: what it is. Shown under the heading. */
  blurb: string
  /** Optional second paragraph for the pieces that need the reasoning stated. */
  detail?: string
  /** Framework-free core module, when the component has one. */
  core?: string
  props: ApiRow[]
  /** Optional: a purely presentational component (Badge) reports nothing back. */
  emits?: ApiRow[]
  /* Slots were the gap: four components take one and the API tables documented none of them, so a
     reader could see every prop a component accepts and still not know it could hold an icon. */
  slots?: ApiRow[]
  /** Methods and refs reachable through a template ref, for the components that expose any. */
  exposed?: ApiRow[]
}

export const COMPONENTS: CompMeta[] = [
  ...FORM_PAGES,
  ...CONTROL_PAGES,
  ...OVERLAY_PAGES,
  ...VISUALIZATION_PAGES,
  ...PART_PAGES,
]

export const GROUPS: Group[] = ['Controls', 'Overlays', 'Forms', 'Visualization']

/* Alphabetical WITHIN a group, sorted here rather than by hand in the array above; so a new
 * component lands in the right place by being added anywhere, and the rail and the page cannot
 * drift, because both render this one function.
 *
 * Sorted by `name`, the label a reader actually scans, NOT by `id`. The two disagree wherever a
 * name is multi-word: `radio-group`/`RadioGroup`, `search-field`/`SearchField`, `network-graph`/`NetworkGraph`;
 * and sorting by id would put `chat-panel` before `chip` while showing `Chip` before `ChatPanel`,
 * which reads as no order at all.
 *
 * `.sort()` mutates its receiver, and the receiver here is the fresh array `filter()` just made;
 * never COMPONENTS itself. Sorting COMPONENTS in place would reorder the exported array under
 * every other consumer of it. */
export const byGroup = (g: Group) =>
  COMPONENTS.filter((c) => c.group === g).sort((a, b) => a.name.localeCompare(b.name))
export const metaOf = (id: string) => COMPONENTS.find((c) => c.id === id)!
