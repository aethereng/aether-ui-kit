// Framework-free types for the shared control primitives.
// Per the packaging decision: core/ has zero Vue imports, unit-testable without a DOM.
// The mechanical contract (active state, emit) lives here; domain semantics
// (which option is active, what a dot color means) stay with the caller.
import type { SheetHeight } from './sidePane'

/* One option in a RadioGroup. Structurally the same row as PropertyEditor's EnumOption, which is
   what lets a `FieldDescriptor.options` array pass straight through when the form composes this
   control; the form's type is not re-declared here, and neither is converted at the boundary. */
export type RadioOption<V extends string = string> = {
  value: V
  label: string
  disabled?: boolean
  /** Words the kit's Tooltip shows while the pointer rests on the option or the keyboard focuses it:
   *  what choosing it means. A tap chooses and opens no tip, so what a user needs in order to choose
   *  belongs in `label`. */
  hint?: string
  /** The tiles look only: a second line under the label, smaller and quieter, saying what the option
   *  holds. It is read after the label in the option's accessible name. */
  line?: string
  /** The tiles look only: an SVG path on a 24 by 24 grid, drawn above the label. Any option with one, or a `drawing`
   *  slot, draws the group's tiles as figures: a drawing over a short label, centred, with no mark in the corner. */
  icon?: string
  /** One of the kit's tones, in which the option is drawn when it is chosen, in place of the selection colour: a standing
   *  whose options each carry a meaning of their own. Its text keeps the ink where the tone on its wash would fall under
   *  the contrast text needs. */
  tone?: 'info' | 'success' | 'warning' | 'danger'
  /** The dots and bars looks only: the option was visited already, a step seen. Its dot or bar is drawn
   *  in the cool ink; the chosen option keeps the chosen look. */
  seen?: boolean
}

export interface RadioGroupProps<V extends string = string> {
  options: RadioOption<V>[]
  /** `null` means NO option is chosen, which a preset selector over continuous or derived state
   *  needs: "the current value matches none of these". The alternative, a synthetic "Custom"
   *  option standing in for nothing chosen, lies about the option set AND becomes choosable, so
   *  it needs its own guard against being chosen. This does not. */
  modelValue: V | null
  /** The group's accessible name. A radiogroup with no name announces only its options. */
  ariaLabel?: string
  /** 'separate': each option its own bordered button, the chosen one in the selection wash.
   *  'joined':   the options as one bordered strip, the chosen one in the panel grey.
   *  'dots':     a dot per option, the chosen one filled; each option's label is its dot's accessible name.
   *  'tiles':    each option a card: its label as a title, its `line` under it and a mark in the corner,
   *              the chosen one in the selection colour with its mark filled; in equal columns, one per
   *              option unless `columns` sets their count. With an option's `icon` or the `drawing` slot,
   *              each card is a figure: the drawing over the label, the chosen one edged and washed in
   *              the selection colour.
   *  'bars':     the dots drawn as a bar per option, the bars sharing the row's width: a progress line
   *              of steps. Roles, names and keys are the dots'. */
  variant?: 'separate' | 'joined' | 'dots' | 'tiles' | 'bars'
  /** Whether an arrow past the last option goes on to the first, and back past the first to the last.
   *  Default true. False stops at the ends, for options in an order: steps, pages. */
  wrap?: boolean
  /** The separate and tiles looks: the options in a grid of this many equal columns, in their order,
   *  row after row; a picker whose options have places (a section's nine cardinal points). Without it
   *  the separate options wrap in a row and the tiles take a column each. The arrows keep the options'
   *  order. */
  columns?: number
  /** Where an option's `hint` opens. Default 'top'. */
  hintPlacement?: 'top' | 'bottom' | 'left' | 'right'
  /** The joined look: 'tool' draws the strip at the tool size, --aether-button-height-tool, level with an
   *  .aether-button-group--tool beside it over a drawing. Without it the strip is at the button height.
   *  The tiles look: 'compact' draws each option as a square at the tool size holding its drawing alone, at
   *  --aether-icon-size-tool, in one row that wraps where it runs out of room, as a row of tools; the option's
   *  label is its accessible name and its Tooltip, followed there by its `hint`. An option with no drawing
   *  shows its label. */
  size?: 'tool' | 'compact'
  /** The joined look only: the strip floats over a drawing, with the deeper shadow --aether-shadow-float, as an
   *  .aether-button-group--float beside it does. Without it the strip keeps --aether-shadow. Default false. */
  float?: boolean
}

/** One step of a StepControl: `id` is the control's value, `label` names the step's dot. */
export type StepItem<I extends string = string> = {
  id: I
  label: string
}

export interface StepControlProps<I extends string = string> {
  steps: StepItem<I>[]
  /** The id of the step shown. */
  modelValue: I
  /** The words on the button to the step before. The kit never knows words. */
  backLabel: string
  /** The words on the button to the step after. */
  nextLabel: string
  /** The count between the dots and Next, from the step's place (1 for the first) and the number of
   *  steps. Default "n of N". */
  countLabel?: (n: number, total: number) => string
  /** The dots' accessible name, given to their radiogroup. Required, as the buttons' words are: the
   *  kit has no words of its own to fall back on, and a group of radios with no name is read out as
   *  a list of step names with nothing saying what they choose. */
  ariaLabel: string
  disabled?: boolean
  /** The ids of the steps already seen. Each one's dot draws a seen mark in the cool ink; the step
   *  shown keeps the chosen look. The caller keeps the list, as it keeps the step. */
  seen?: I[]
  /** Draws Next in the primary tone: the way on through a lesson. */
  nextPrimary?: boolean
  /** 'round' (default) draws a dot per step. 'bars' draws a bar per step, the bars sharing the row's
   *  width, so the row reads as a progress line. */
  dots?: 'round' | 'bars'
  /** 'row' (default) draws Back, the dots, the count and Next on one line. 'apart' draws the dots and
   *  the count on top, the default slot under them (the step itself), and Back and Next at the foot,
   *  at its two ends. */
  layout?: 'row' | 'apart'
}

/** A value in a FigureLine: a number, drawn by the line's `format`; or a number with the text drawn
 *  for it, which `format` leaves alone. */
export type FigureValue = number | { value: number; text: string }

export interface FigureLineProps {
  /** The line's words, each value named in braces where it goes: "Peak {t} °C after {s} s". A name
   *  is a letter or underscore followed by letters, digits or underscores. */
  template: string
  /** The values by name. A name the template uses and this does not hold shows `pending`; a value
   *  the template does not name draws nothing. */
  values: Record<string, FigureValue>
  /** Turns a plain number into its text. Default `String(value)`. */
  format?: (value: number) => string
  /** What a value not there yet shows. Default an ellipsis. */
  pending?: string
}

export type ChipOption<V extends string = string> = {
  value: V
  label: string
  count?: number
  /** Leading dot. Omit for none. */
  dotColor?: string
  /** A raw CSS declaration list for the leading swatch, e.g. 'background:#c33' or
   *  'border:1.5px dashed #c33'. Where dotColor gives an 8px colour dot, this gives a wider
   *  block that can carry the SAME encoding as the thing being filtered: a dashed border for
   *  "planned", a faded fill for "done". That is what lets a set of chips replace a legend.
   *  Takes precedence over dotColor. */
  swatch?: string
  /** Accent for the chip's own text and active border. Distinct from dotColor because
   *  the two encode different things and surfaces use them independently: a rail may
   *  colour the dot by category while leaving the label neutral, or colour the label to
   *  carry the encoding with no dot at all. */
  color?: string
  /** De-emphasise without disabling. The canonical filter behaviour dims an option whose count
   *  is zero but keeps it clickable, so a user can still see the axis exists. Distinct from
   *  `disabled`, which removes the interaction entirely. */
  muted?: boolean
  /** Refuses a press. A disabled chip with a `hint` stays a tab stop, `aria-disabled`, so its hint still opens on
   *  keyboard focus; one without a hint is a disabled button, out of the tab order. */
  disabled?: boolean
  /** The kit's tone of what the chip counts or filters. At rest the chip is edged in it and its count drawn in it; on, it
   *  takes a wash of the tone too, the words staying in the ink. A command chip shows it at rest. */
  tone?: 'info' | 'success' | 'warning' | 'danger'
  /** Per-option explanatory text, rendered as the native `title` attribute.
   *
   *  KNOWN TRADEOFF: native `title` has no touch equivalent. On a phone or
   *  tablet this text is simply unreachable, and nothing errors -- it fails silently. Fine for a
   *  label restatement or a hint; NOT fine if the text is load-bearing content a user needs to
   *  make the choice. A chip carrying real explanatory content needs a different affordance:
   *  visible helper text, or a disclosure. */
  title?: string
  /** Words the kit's Tooltip shows while the pointer rests on the chip or the keyboard focuses it,
   *  which `title` cannot do for the keyboard: a finding's own words behind its chip, what a kind of
   *  row stands for. A tap toggles the chip and opens no tip, so the tradeoff above still holds for
   *  touch. */
  hint?: string
  /** The id of the element the chip opens: a panel, a popover, a drawer. The chip then carries
   *  `aria-controls` with it and `aria-expanded` in place of `aria-pressed`, so it is read as a button
   *  that shows and hides that element. Open is the chip's on state unless `expanded` says otherwise. */
  controls?: string
  /** With `controls`: whether the element it opens is shown, where that is not the chip's on state, as for
   *  a command chip. */
  expanded?: boolean
}

export interface ChipProps<V extends string = string> {
  options: ChipOption<V>[]
  /** The chip that is on, or a Set of those on. Not needed by `command` chips. */
  modelValue?: V | Set<V>
  ariaLabel?: string
  /** The chips are commands, not toggles: no `aria-pressed` and no on look, and a press emits `toggle` with the
   *  chip's value for the caller to act on. */
  command?: boolean
  /** 'pill' is the bordered inline chip of a filter bar; 'row' is the borderless full-width list
   *  row of a sidebar rail, with its count aligned right. Both exist in the surfaces this came
   *  from, and a rail rendered as wrapping pills reads as the wrong control.
   *
   *  Declared HERE as well as on the component: index.ts tells consumers to type their own state
   *  against this interface, so a prop the component accepts and the interface omits is a prop they
   *  cannot pass without an error. A part since merged into RadioGroup shipped exactly this defect, and
   *  the fix there was the same: take props from the exported type rather than an inline literal. */
  variant?: 'pill' | 'row'
  /** Where a chip's `hint` opens. Default 'top'. */
  hintPlacement?: 'top' | 'bottom' | 'left' | 'right'
  /** Draws each chip's count before its label, as a count chip reads ("3 errors"), grouped in the reader's locale.
   *  Each chip's button carries its option's value as `data-value`, a hook for the caller's own tests and styles. */
  countFirst?: boolean
}

export interface ButtonProps {
  label: string
  /** The button's colour; none draws the neutral button.
   *  'primary': the main action on a surface, filled.
   *  'warning': an action on things that need a look, in the warm edge and ink.
   *  'danger': a destructive action (delete, discard), or one on things that failed, in the rose edge and ink. */
  tone?: 'primary' | 'warning' | 'danger'
  /** A number drawn before the label in strong figures: how many things the press acts on. A zero is drawn. The accessible
   *  name reads it before the label. */
  count?: number
  disabled?: boolean
  title?: string
  /** Render only the `#icon` slot, keeping `label` as the accessible name. Without an icon
   *  slot this would produce an empty button, so it is ignored unless one is supplied. */
  labelHidden?: boolean
  /** 'submit' makes the button its form's default, so Enter in a field of the form presses it. */
  type?: 'button' | 'submit'
  /** Draws the button ON: what it opens or names is on (a diagram drawn, a layer shown). A look only:
   *  an opener says whether its panel is open with the `aria-expanded` and `aria-controls` the caller
   *  puts on it, which reach the button. */
  on?: boolean
  /** Fills the width it is given, its content spread from the start edge to the end edge: a summary
   *  bar over a panel, a row in a list. */
  block?: boolean
  /** 'small' draws it at `--aether-button-height-small` with tighter padding: an action in a dense pane or beside a line
   *  of text. Its touch tap area stays 44px.
   *  'touch' draws it at `--aether-touch`, 16px each side: an action a finger presses on a phone, as an Add floating over
   *  a list. */
  size?: 'small' | 'touch'
  /** 'quiet' draws it without its border, background and shadow, a wash on hover and when `on`: a close button in a
   *  panel's head, and with `block` a frameless row in a list. A tone keeps its ink; a primary button keeps its fill.
   *  'link' draws it as a link in a line of text: no box, the primary tone's ink, 2px each side, underlined on hover, as
   *  "Stations in the table" under a member's diagrams. It stays a button to a screen reader unless it has an `href`.
   *  'filled' draws the neutral button on a raised ground (`--aether-button-fill`), its edge the soft line and its words
   *  in the ink at the medium weight: the actions of an app's bar. A tone keeps its own look. */
  variant?: 'quiet' | 'link' | 'filled'
  /** Renders a link (`<a href>`) in the button's look, for an action that goes somewhere; `type` does not apply. The
   *  caller's `target` and `rel` reach it. Disabled, it has no `href` and is `aria-disabled`. */
  href?: string
  /** A grey line after the label, for a row in a list of records: the label is drawn as the record's id, in the ink and
   *  the strong weight, and the summary is cut to one line. Both are the accessible name. Ignored with the default slot. */
  summary?: string
}

/* A file chooser with a zone that takes dropped files. The control is a real <input type="file">: Tab
   reaches it, Enter and Space open the chooser, and a label in the button look opens it by pointer. */
export interface FileDropProps {
  /** The opener's words, and the input's accessible name. */
  label: string
  /** The kinds of file the chooser offers, as the input's `accept`: '.json,application/json'. A hint to the
   *  chooser only: a dropped file is not filtered by it, so the caller checks what it is given. */
  accept?: string
  /** Several files at once. Without it a choice or a drop gives the first file only. */
  multiple?: boolean
  /** Words in the zone beside the opener: 'or drop a file here'. */
  dropText?: string
  /** Out of the tab order; a drop gives nothing and the zone draws no drag-over look. */
  disabled?: boolean
}

/* One tab of a Tabs strip. `id` is the value the strip's v-model holds while this tab is chosen. */
export interface TabItem {
  id: string
  label: string
  /** A number drawn after the label, in a pip: the messages waiting behind an Agent tab. Read after the label. */
  count?: number
  /** Skipped by the arrows and refused by a press. */
  disabled?: boolean
}

/* A strip of tabs over one panel. The arrows choose as they move, Home and End reach the ends, and the strip
   is one tab stop. The panel is the default slot, given the chosen tab's id. */
export interface TabsProps {
  tabs: TabItem[]
  /** The id of the chosen tab (v-model). */
  modelValue: string
  /** The strip's accessible name: 'Detail'. */
  label: string
  /** The tabs share the strip's width equally, where they take their words' width. */
  fill?: boolean
}

/* A pane beside the main area that changes form with the window: a column from 1280 px, a panel that pushes
   its neighbour from 768 px, and a sheet with three heights over the holder's foot below that. */
export interface SidePaneProps {
  /** The pane's accessible name, as a landmark: 'Inspector'. */
  label: string
  /** The edge it stands at, which sets its rule and where a panel slides from. Default 'end'. */
  side?: 'start' | 'end'
  /** Whether the panel is out, at panel width (v-model:open). A column always shows, and a sheet always shows its peek. */
  open?: boolean
  /** The sheet's height, at sheet width (v-model:height). Default 'peek'. */
  height?: SheetHeight
  /** The name of each height, as the handle reads it out: { peek: 'Peek', half: 'Half', full: 'Full' } by default. */
  heightNames?: Readonly<Record<SheetHeight, string>>
  /** The handle's accessible name. Default: the label and the word "height", as "Inspector height". */
  handleLabel?: string
}

/* A short looping picture under a one-line caption: an inline SVG animated by CSS that pauses while a pointer is
   over it or focus is in it, and holds one frame under reduced motion. */
export interface AnimatedFigureProps {
  /** One line under the picture saying what it shows. It also names the figure for a screen reader. */
  caption: string
  /** The moment of the loop the picture holds under reduced motion, in seconds from its start. Default 0, the first frame. */
  stillAt?: number
}

/* One choice in a list, on or off, or a group some of whose members are on. The caller owns the value
   and works out `mixed` from its rows; the control draws them and says what a press asks for. */
export interface CheckboxProps {
  modelValue: boolean
  /** A group partly on. It wins over `modelValue`, and a press asks for all of it on. */
  mixed?: boolean
  disabled?: boolean
  /** The accessible name of a key with no words in its slot. */
  label?: string
  /** How the box is drawn. `key`: a well that stands up and lights, with a dot. `round` and `square`: a flat ring, a
   *  circle or a square, that fills with the same light and draws a check. All three draw partly on with a bar. */
  variant?: 'key' | 'round' | 'square'
}

/* A collapsible panel: a header row that stays visible, and a region below it that does not.
 *
 * CONTROLLED, like NetworkGraph/Gantt/Player -- the caller owns `open` and the component emits
 * `update:open`, so `v-model:open` works. It never toggles itself. Deliberate: both app consumers
 * key open-state by row (a filename, a group id), which a self-managing panel cannot express.
 *
 * Why this is NOT a <details>/<summary>, which would give the whole keyboard and screen-reader
 * contract for free: everything after a <summary> is hidden while the panel is closed -- verified:
 * `checkVisibility()` returns false and the element does not hit-test -- so a header
 * control that must stay reachable when collapsed cannot live there. Putting it INSIDE the summary
 * instead flattens it in the accessibility tree: the exact defect a consuming app shipped, where a
 * link inside the click target needed an inline stopPropagation to work at all, and the header took
 * no keyboard focus. A header row the component owns can hold both; a <summary> cannot.
 * The one thing <details> gave that had to be rebuilt is find-in-page reaching collapsed text --
 * see `hidden="until-found"` in Disclosure.vue.
 *
 * `meta` is a prop rather than a slot so the toggle's accessible name stays deterministic;
 * `#aside` is for header controls and renders OUTSIDE the button, never nested in it. */
export interface DisclosureProps {
  /** Header text, and the toggle's accessible name. */
  label: string
  /** Whether the region is revealed. The caller owns it. */
  open?: boolean
  /** Quieter second line under `label`: a filename, a count, what is inside. */
  meta?: string
  /** Disable the toggle. The region stays in whatever state `open` says. */
  disabled?: boolean
  /** 'panel' (default) draws the card. 'quiet' draws no card, border or fill: the toggle is a line of
   *  small words in the faint ink, as wide as its words, and the region opens under it in the text's
   *  flow. */
  variant?: 'panel' | 'quiet'
  /** Draws a `<details>` and its `<summary>`, which open and close with no script: a page saved as
   *  HTML, or drawn before its script runs, still opens. With script the summary asks the caller, as
   *  the button does. A `<summary>` can hold no control and what follows it is hidden while closed,
   *  so `#aside` is not drawn here. */
  native?: boolean
  /** Where the chevron stands in the toggle: 'start' (default) before the label, 'end' after the label and meta (or
   *  the `#head` content), for a line of words with its caret after them. Its size is
   *  `--aether-disclosure-chevron-size`, the triangle's height, 8px by default. */
  chevron?: 'start' | 'end'
}

/* One row in a Select. `subtitle` is a quieter second line: a consumer's ULS combination carries
   its factored formula there ("1.35·G + 1.5·Q"), which is what makes two similarly-named rows
   distinguishable. */
export interface SelectOption {
  value: string
  label: string
  subtitle?: string
  disabled?: boolean
}

/* A labelled group of Select rows, rendered as an <optgroup>. Grouping is structure:
   a picker listing load cases AND combinations flattened into one list loses the distinction
   between two kinds of thing, which in a structural model is a correctness problem. */
export interface SelectGroup {
  label: string
  options: SelectOption[]
}

/* A Listbox: one choice out of a long list that stays open, its rows the Select's options and groups.
   A group's label is the heading over its rows. */
export interface ListboxProps {
  /** The chosen option's value, or null where none is. */
  modelValue: string | null
  /** Rows with no heading, drawn before the groups. */
  options?: SelectOption[]
  /** Rows under a heading each. */
  groups?: SelectGroup[]
  /** The list's accessible name. A listbox with no name announces only its rows. */
  ariaLabel?: string
  /** Takes the list out of the tab order and refuses every choice. */
  disabled?: boolean
  /** How many rows show before the list scrolls. Default 8. */
  rows?: number
}

/* One mark on a Slider's track, at a value the scale itself does not make obvious.
 *
 * NOT decoration, and the case that asked for it says why: a consumer's deform scale is ×1 at
 * position 25 of 100 (deliberately LEFT of centre, because exaggerating a deflection is the
 * common need and shrinking it is rare) and a drag that lands near 25 SNAPS onto it. Without a
 * mark, neither fact is visible: the neutral point is somewhere unmarked in the left quarter, and
 * the snap reads as the control jumping on its own.
 *
 * `label` is optional because a mark can be a plain notch on a scale, but it is the reason the
 * type exists. An unlabelled tick says "something is here"; "×1" says what. */
export interface SliderTick {
  value: number
  label?: string
}

// A named group of toggles inside a FilterRail. `options` are ChipOption rows;
// `selected` is the active Set for this group. Grouping + selection are data:
// the rail renders one Chip row per group and wires toggle/clear mechanically.
export interface FilterGroup<V extends string = string> {
  key: string
  label: string
  options: ChipOption<V>[]
  selected: Set<V>
}

/* The words a Player says, each the accessible name of one of its controls or the words of its live mark. The caller
   gives them in its own language; any it leaves out keep the kit's English. */
export interface PlayerLabels {
  play: string
  pause: string
  replay: string
  /** The seek line. */
  seek: string
  /** The speed button, or the group of speed presets. */
  speed: string
  stop: string
  /** The captions toggle, drawn when `captions` is bound. */
  captions: string
  /** The step buttons, drawn when `stepped`. */
  previous: string
  next: string
  /** The two buttons before the compute, with `phase: 'estimate'`. */
  start: string
  cancel: string
  /** The live mark's words, drawn when `live`. */
  live: string
}

/* A MovablePoint: a point in the caller's own SVG drawing that a person moves by pointer and by the
   arrow keys. The caller owns the point and its constraint; the part proposes, the caller places. */
export interface MovablePointProps {
  /** Where the point is across, in the drawing's user units. Controlled: the part never moves itself. */
  x: number
  /** Where the point is down, in the drawing's user units. Controlled, as `x`. */
  y: number
  /** The accessible name, in the caller's words, carrying the value: "Load at 2.4 m". */
  label: string
  /** What a screen reader calls the point (aria-roledescription). Default 'movable point'. */
  roledescription?: string
  /** User units per arrow key press. Default 1. */
  step?: number
  /** User units per Shift+arrow press, smaller for finer or larger for coarser. Unset, Shift changes nothing. */
  shiftStep?: number
  /** Applied to every proposed position, from the pointer and the keys, before it is emitted; `from` is the
   *  point as it is now. Default: the proposed position as it stands. */
  constrain?: (x: number, y: number, from: { x: number; y: number }) => { x: number; y: number }
  /** The drawn dot's radius, in user units. Default 7. */
  r?: number
  /** The radius of the invisible circle that catches the pointer, in user units. Default 22. */
  hit?: number
  /** Out of the tab order, deaf to pointer and keys, and drawn dimmed. */
  disabled?: boolean
}

// ChatMessage is defined in ./chat, beside the rest of the message union, and re-exported here so
// that imports through this module resolve.
export type { ChatMessage } from './chat'
