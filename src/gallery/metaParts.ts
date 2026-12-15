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
      { name: 'chevron', type: "'start' | 'end'?", note: "default 'start'; 'end' draws the chevron after the label; its size is --aether-disclosure-chevron-size" },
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
  {
    id: 'step-control',
    name: 'StepControl',
    subpath: '@aether/ui-kit/controls/step-control',
    group: 'Controls',
    core: '@aether/ui-kit/controls/core',
    blurb: 'Steps in order, one at a time: Back, a dot per step, the count, Next.',
    detail:
      'Steps in order, one at a time. Built on RadioGroup\'s dots and on Button: Back is disabled on the first step and Next on the last, and the dots\' arrows stop at the ends. It takes no key outside its own focus; a page that turns its steps on keys of its own does so itself. In a narrow holder the dots wrap onto further lines and the buttons and the count keep their size.',
    props: [
      { name: 'steps', type: 'StepItem<I>[]', note: '{ id, label }; the label names the step\'s dot' },
      { name: 'modelValue', type: 'I', note: 'the id of the step shown; v-model' },
      { name: 'backLabel', type: 'string', note: 'the words on Back' },
      { name: 'nextLabel', type: 'string', note: 'the words on Next' },
      { name: 'countLabel', type: '(n: number, total: number) => string?', note: 'the count; default "n of N"' },
      { name: 'ariaLabel', type: 'string', note: 'the dots\' accessible name; required, so the group always has one' },
      { name: 'disabled', type: 'boolean?', note: 'Back, the dots and Next' },
      { name: 'seen', type: 'I[]?', note: 'the ids of the steps already seen; each one\'s dot draws a seen mark in the cool ink' },
      { name: 'nextPrimary', type: 'boolean?', note: 'Next in the primary tone' },
      { name: 'dots', type: "'round' | 'bars'?", note: "default 'round'; 'bars' draws a bar per step, the bars sharing the row's width" },
      { name: 'layout', type: "'row' | 'apart'?", note: "default 'row'; 'apart' draws the dots and count on top, the slot under them, Back and Next at the foot's two ends" },
    ],
    emits: [{ name: 'update:modelValue', type: '[id: I]', note: 'v-model, and the only event it emits' }],
    slots: [{ name: 'default', type: 'no props', note: "the step itself, between the dots and the buttons; drawn with layout 'apart'" }],
  },
  {
    id: 'movable-point',
    name: 'MovablePoint',
    subpath: '@aether/ui-kit/controls/movable-point',
    group: 'Controls',
    blurb: 'A point in your own SVG drawing that a person moves with the pointer or the arrow keys.',
    detail:
      'It draws a `<g>`, placed inside the caller\'s `<svg>`, in that drawing\'s user units. `x` and `y` are the caller\'s: a drag or an arrow key proposes a position, `constrain` shapes it (a box, one axis, a grid, an arc), and `move` carries the result; the point moves when the caller moves it. It is one tab stop, a `role="button"` named by `label`, which should carry the value. ArrowUp moves the point up on screen, also in a drawing whose y runs up. A drag reads the drawing\'s screen matrix once, at the press, and keeps the offset from the point to the pointer, so the point does not jump to the pointer. The focus ring is drawn in the cool ink; the dot takes the colour of its `color`, the ink by default.',
    props: [
      { name: 'x / y', type: 'number', note: "the point, in the drawing's user units; controlled" },
      { name: 'label', type: 'string', note: 'the accessible name, with the value in it: "Load at 2.4 m"' },
      { name: 'roledescription', type: 'string?', note: "default 'movable point'; what a screen reader calls it" },
      { name: 'step', type: 'number?', note: 'default 1; user units per arrow key press' },
      { name: 'shiftStep', type: 'number?', note: 'user units per Shift+arrow press, finer or coarser; unset, Shift changes nothing' },
      { name: 'constrain', type: '(x, y, from) => { x, y }?', note: 'shapes every proposed position, from the pointer and the keys; `from` is the point now' },
      { name: 'r', type: 'number?', note: "default 7; the dot's radius, in user units" },
      { name: 'hit', type: 'number?', note: 'default 22; the radius of the circle that catches the pointer, drawn clear' },
      { name: 'disabled', type: 'boolean?', note: 'out of the tab order, takes no pointer or key, drawn dimmed' },
    ],
    emits: [{ name: 'move', type: '[x: number, y: number]', note: 'a drag or an arrow key; already constrained, and only when the point would move' }],
  },
  {
    id: 'side-pane',
    name: 'SidePane',
    subpath: '@aether/ui-kit/controls/side-pane',
    group: 'Overlays',
    core: '@aether/ui-kit/controls/core',
    blurb: 'A pane beside the main area: a column on a wide window, a panel that pushes on a tablet, a sheet on a phone.',
    detail:
      'From 1280 px it is a column beside the main area; from 768 px a panel that pushes its neighbour aside while `open`; narrower, a sheet over the holder\'s foot at one of three heights: `peek` (the `peek` slot, one line), `half` and `full`. It takes room as a flex item, so the host puts it beside its main area in a flex row, made `position: relative` for the sheet. The sheet\'s handle is a focusable separator (the window splitter) whose value is the height, read out by its name in `heightNames`: Up and Down, Home and End, Enter and Space move it, a drag settles at the nearest height and a tap steps up. Escape in a panel asks to close it and gives focus back to what opened it; Escape in a sheet that is up brings it to its peek. `--aether-side-pane-width` (340px) sets the column and the panel, `--aether-side-pane-peek` (56px) the strip.',
    props: [
      { name: 'label', type: 'string', note: "the pane's accessible name, as a landmark: 'Inspector'" },
      { name: 'side', type: "'start' | 'end'?", note: "default 'end'; the edge it stands at, its rule and where a panel slides from" },
      { name: 'open', type: 'boolean?', note: 'v-model:open; whether the panel is out, at panel width. A column always shows' },
      { name: 'height', type: "'peek' | 'half' | 'full'?", note: "v-model:height; the sheet's height, default 'peek'" },
      { name: 'heightNames', type: 'Record<SheetHeight, string>?', note: "each height's name as the handle reads it; default Peek, Half, Full" },
      { name: 'handleLabel', type: 'string?', note: "the handle's accessible name; default the label and \"height\"" },
    ],
    emits: [
      { name: 'update:open', type: '[open: boolean]', note: 'v-model:open; Escape in the panel, or the slot\'s `close`' },
      { name: 'update:height', type: '[height: SheetHeight]', note: 'v-model:height; a key, a drag or a tap on the handle, or Escape' },
      { name: 'form', type: "[form: 'column' | 'panel' | 'sheet']", note: 'at mount and whenever the window crosses 768 or 1280 px' },
    ],
    slots: [
      { name: 'default', type: '{ form; height; close }', note: 'the content; `close` asks a panel to go in' },
      { name: 'peek', type: 'no props', note: "one line under the sheet's handle, shown at every height" },
    ],
  },
  {
    id: 'animated-figure',
    name: 'AnimatedFigure',
    subpath: '@aether/ui-kit/controls/animated-figure',
    group: 'Controls',
    core: '@aether/ui-kit/controls/core',
    blurb: 'A short looping picture under a one-line caption, to show a gesture or a flow.',
    detail:
      'The picture is the default slot: an inline SVG the host animates with CSS and colours from the theme\'s tokens. It pauses while a pointer that can hover is over it and while focus is in it; the figure is one tab stop, named by its caption, and a small mark in its corner shows while it is paused. Under reduced motion nothing plays and no mark shows: every animation holds the frame `stillAt` seconds into the loop, each with its own delay counted (`holdFrame` in `controls/core`). Player drives a result the host computes, and Card holds content that does not move, so neither plays a picture by itself.',
    props: [
      { name: 'caption', type: 'string', note: 'one line under the picture saying what it shows; it names the figure' },
      { name: 'stillAt', type: 'number?', note: 'the moment held under reduced motion, in seconds from the loop\'s start; default 0' },
    ],
    slots: [{ name: 'default', type: 'no props', note: 'the picture: an inline SVG animated by CSS' }],
  },
]
