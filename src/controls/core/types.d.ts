import type { SheetHeight } from './sidePane';
export type RadioOption<V extends string = string> = {
    value: V;
    label: string;
    disabled?: boolean;
    /** Words the kit's Tooltip shows while the pointer rests on the option or the keyboard focuses it:
     *  what choosing it means. A tap chooses and opens no tip, so what a user needs in order to choose
     *  belongs in `label`. */
    hint?: string;
    /** The tiles look only: a second line under the label, smaller and quieter, saying what the option
     *  holds. It is read after the label in the option's accessible name. */
    line?: string;
    /** The tiles look only: an SVG path on a 24 by 24 grid, drawn above the label. Any option with one, or a `drawing`
     *  slot, draws the group's tiles as figures: a drawing over a short label, centred, with no mark in the corner. */
    icon?: string;
    /** One of the kit's tones, in which the option is drawn when it is chosen, in place of the selection colour: a standing
     *  whose options each carry a meaning of their own. Its text keeps the ink where the tone on its wash would fall under
     *  the contrast text needs. */
    tone?: 'info' | 'success' | 'warning' | 'danger';
    /** The dots and bars looks only: the option was visited already, a step seen. Its dot or bar is drawn
     *  in the cool ink; the chosen option keeps the chosen look. */
    seen?: boolean;
};
export interface RadioGroupProps<V extends string = string> {
    options: RadioOption<V>[];
    /** `null` means NO option is chosen, which a preset selector over continuous or derived state
     *  needs: "the current value matches none of these". The alternative, a synthetic "Custom"
     *  option standing in for nothing chosen, lies about the option set AND becomes choosable, so
     *  it needs its own guard against being chosen. This does not. */
    modelValue: V | null;
    /** The group's accessible name. A radiogroup with no name announces only its options. */
    ariaLabel?: string;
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
    variant?: 'separate' | 'joined' | 'dots' | 'tiles' | 'bars';
    /** Whether an arrow past the last option goes on to the first, and back past the first to the last.
     *  Default true. False stops at the ends, for options in an order: steps, pages. */
    wrap?: boolean;
    /** The separate and tiles looks: the options in a grid of this many equal columns, in their order,
     *  row after row; a picker whose options have places (a section's nine cardinal points). Without it
     *  the separate options wrap in a row and the tiles take a column each. The arrows keep the options'
     *  order. */
    columns?: number;
    /** Where an option's `hint` opens. Default 'top'. */
    hintPlacement?: 'top' | 'bottom' | 'left' | 'right';
    /** The joined look: 'tool' draws the strip at the tool size, --aether-button-height-tool, level with an
     *  .aether-button-group--tool beside it over a drawing. Without it the strip is at the button height.
     *  The tiles look: 'compact' draws each option as a square at the tool size holding its drawing alone, at
     *  --aether-icon-size-tool, in one row that wraps where it runs out of room, as a row of tools; the option's
     *  label is its accessible name and its Tooltip, followed there by its `hint`. An option with no drawing
     *  shows its label. */
    size?: 'tool' | 'compact';
    /** The joined look only: the strip floats over a drawing, with the deeper shadow --aether-shadow-float, as an
     *  .aether-button-group--float beside it does. Without it the strip keeps --aether-shadow. Default false. */
    float?: boolean;
}
/** One step of a StepControl: `id` is the control's value, `label` names the step's dot. */
export type StepItem<I extends string = string> = {
    id: I;
    label: string;
};
export interface StepControlProps<I extends string = string> {
    steps: StepItem<I>[];
    /** The id of the step shown. */
    modelValue: I;
    /** The words on the button to the step before. The kit never knows words. */
    backLabel: string;
    /** The words on the button to the step after. */
    nextLabel: string;
    /** The count between the dots and Next, from the step's place (1 for the first) and the number of
     *  steps. Default "n of N". */
    countLabel?: (n: number, total: number) => string;
    /** The dots' accessible name, given to their radiogroup. Required, as the buttons' words are: the
     *  kit has no words of its own to fall back on, and a group of radios with no name is read out as
     *  a list of step names with nothing saying what they choose. */
    ariaLabel: string;
    disabled?: boolean;
    /** The ids of the steps already seen. Each one's dot draws a seen mark in the cool ink; the step
     *  shown keeps the chosen look. The caller keeps the list, as it keeps the step. */
    seen?: I[];
    /** Draws Next in the primary tone: the way on through a lesson. */
    nextPrimary?: boolean;
    /** 'round' (default) draws a dot per step. 'bars' draws a bar per step, the bars sharing the row's
     *  width, so the row reads as a progress line. */
    dots?: 'round' | 'bars';
    /** 'row' (default) draws Back, the dots, the count and Next on one line. 'apart' draws the dots and
     *  the count on top, the default slot under them (the step itself), and Back and Next at the foot,
     *  at its two ends. */
    layout?: 'row' | 'apart';
}
/** A value in a FigureLine: a number, drawn by the line's `format`; or a number with the text drawn
 *  for it, which `format` leaves alone. */
export type FigureValue = number | {
    value: number;
    text: string;
};
export interface FigureLineProps {
    /** The line's words, each value named in braces where it goes: "Peak {t} °C after {s} s". A name
     *  is a letter or underscore followed by letters, digits or underscores. */
    template: string;
    /** The values by name. A name the template uses and this does not hold shows `pending`; a value
     *  the template does not name draws nothing. */
    values: Record<string, FigureValue>;
    /** Turns a plain number into its text. Default `String(value)`. */
    format?: (value: number) => string;
    /** What a value not there yet shows. Default an ellipsis. */
    pending?: string;
}
export type ChipOption<V extends string = string> = {
    value: V;
    label: string;
    count?: number;
    /** Leading dot. Omit for none. */
    dotColor?: string;
    /** A raw CSS declaration list for the leading swatch, e.g. 'background:#c33' or
     *  'border:1.5px dashed #c33'. Where dotColor gives an 8px colour dot, this gives a wider
     *  block that can carry the SAME encoding as the thing being filtered: a dashed border for
     *  "planned", a faded fill for "done". That is what lets a set of chips replace a legend.
     *  Takes precedence over dotColor. */
    swatch?: string;
    /** Accent for the chip's own text and active border. Distinct from dotColor because
     *  the two encode different things and surfaces use them independently: a rail may
     *  colour the dot by category while leaving the label neutral, or colour the label to
     *  carry the encoding with no dot at all. */
    color?: string;
    /** De-emphasise without disabling. The canonical filter behaviour dims an option whose count
     *  is zero but keeps it clickable, so a user can still see the axis exists. Distinct from
     *  `disabled`, which removes the interaction entirely. */
    muted?: boolean;
    /** Refuses a press. A disabled chip with a `hint` stays a tab stop, `aria-disabled`, so its hint still opens on
     *  keyboard focus; one without a hint is a disabled button, out of the tab order. */
    disabled?: boolean;
    /** The kit's tone of what the chip counts or filters. At rest the chip is edged in it and its count drawn in it; on, it
     *  takes a wash of the tone too, the words staying in the ink. A command chip shows it at rest. */
    tone?: 'info' | 'success' | 'warning' | 'danger';
    /** Per-option explanatory text, rendered as the native `title` attribute.
     *
     *  KNOWN TRADEOFF: native `title` has no touch equivalent. On a phone or
     *  tablet this text is simply unreachable, and nothing errors -- it fails silently. Fine for a
     *  label restatement or a hint; NOT fine if the text is load-bearing content a user needs to
     *  make the choice. A chip carrying real explanatory content needs a different affordance:
     *  visible helper text, or a disclosure. */
    title?: string;
    /** Words the kit's Tooltip shows while the pointer rests on the chip or the keyboard focuses it,
     *  which `title` cannot do for the keyboard: a finding's own words behind its chip, what a kind of
     *  row stands for. A tap toggles the chip and opens no tip, so the tradeoff above still holds for
     *  touch. */
    hint?: string;
    /** The id of the element the chip opens: a panel, a popover, a drawer. The chip then carries
     *  `aria-controls` with it and `aria-expanded` in place of `aria-pressed`, so it is read as a button
     *  that shows and hides that element. Open is the chip's on state unless `expanded` says otherwise. */
    controls?: string;
    /** With `controls`: whether the element it opens is shown, where that is not the chip's on state, as for
     *  a command chip. */
    expanded?: boolean;
};
export interface ChipProps<V extends string = string> {
    options: ChipOption<V>[];
    /** The chip that is on, or a Set of those on. Not needed by `command` chips. */
    modelValue?: V | Set<V>;
    ariaLabel?: string;
    /** The chips are commands, not toggles: no `aria-pressed` and no on look, and a press emits `toggle` with the
     *  chip's value for the caller to act on. */
    command?: boolean;
    /** 'pill' is the bordered inline chip of a filter bar; 'row' is the borderless full-width list
     *  row of a sidebar rail, with its count aligned right. Both exist in the surfaces this came
     *  from, and a rail rendered as wrapping pills reads as the wrong control.
     *
     *  Declared HERE as well as on the component: index.ts tells consumers to type their own state
     *  against this interface, so a prop the component accepts and the interface omits is a prop they
     *  cannot pass without an error. A part since merged into RadioGroup shipped exactly this defect, and
     *  the fix there was the same: take props from the exported type rather than an inline literal. */
    variant?: 'pill' | 'row';
    /** Where a chip's `hint` opens. Default 'top'. */
    hintPlacement?: 'top' | 'bottom' | 'left' | 'right';
    /** Draws each chip's count before its label, as a count chip reads ("3 errors"), grouped in the reader's locale.
     *  Each chip's button carries its option's value as `data-value`, a hook for the caller's own tests and styles. */
    countFirst?: boolean;
}
export interface ButtonProps {
    label: string;
    /** The button's colour; none draws the neutral button.
     *  'primary': the main action on a surface, filled.
     *  'warning': an action on things that need a look, in the warm edge and ink.
     *  'danger': a destructive action (delete, discard), or one on things that failed, in the rose edge and ink. */
    tone?: 'primary' | 'warning' | 'danger';
    /** A number drawn before the label in strong figures: how many things the press acts on. A zero is drawn. The accessible
     *  name reads it before the label. */
    count?: number;
    disabled?: boolean;
    title?: string;
    /** Render only the `#icon` slot, keeping `label` as the accessible name. Without an icon
     *  slot this would produce an empty button, so it is ignored unless one is supplied. */
    labelHidden?: boolean;
    /** 'submit' makes the button its form's default, so Enter in a field of the form presses it. */
    type?: 'button' | 'submit';
    /** Draws the button ON: what it opens or names is on (a diagram drawn, a layer shown). A look only:
     *  an opener says whether its panel is open with the `aria-expanded` and `aria-controls` the caller
     *  puts on it, which reach the button. */
    on?: boolean;
    /** Fills the width it is given, its content spread from the start edge to the end edge: a summary
     *  bar over a panel, a row in a list. */
    block?: boolean;
    /** 'small' draws it at `--aether-button-height-small` with tighter padding: an action in a dense pane or beside a line
     *  of text. Its touch tap area stays 44px.
     *  'touch' draws it at `--aether-touch`, 16px each side: an action a finger presses on a phone, as an Add floating over
     *  a list. */
    size?: 'small' | 'touch';
    /** 'quiet' draws it without its border, background and shadow, a wash on hover and when `on`: a close button in a
     *  panel's head, and with `block` a frameless row in a list. A tone keeps its ink; a primary button keeps its fill.
     *  'link' draws it as a link in a line of text: no box, the primary tone's ink, 2px each side, underlined on hover, as
     *  "Stations in the table" under a member's diagrams. It stays a button to a screen reader unless it has an `href`.
     *  'filled' draws the neutral button on a raised ground (`--aether-button-fill`), its edge the soft line and its words
     *  in the ink at the medium weight: the actions of an app's bar. A tone keeps its own look. */
    variant?: 'quiet' | 'link' | 'filled';
    /** Renders a link (`<a href>`) in the button's look, for an action that goes somewhere; `type` does not apply. The
     *  caller's `target` and `rel` reach it. Disabled, it has no `href` and is `aria-disabled`. */
    href?: string;
    /** A grey line after the label, for a row in a list of records: the label is drawn as the record's id, in the ink and
     *  the strong weight, and the summary is cut to one line. Both are the accessible name. Ignored with the default slot. */
    summary?: string;
}
export interface FileDropProps {
    /** The opener's words, and the input's accessible name. */
    label: string;
    /** The kinds of file the chooser offers, as the input's `accept`: '.json,application/json'. A hint to the
     *  chooser only: a dropped file is not filtered by it, so the caller checks what it is given. */
    accept?: string;
    /** Several files at once. Without it a choice or a drop gives the first file only. */
    multiple?: boolean;
    /** Words in the zone beside the opener: 'or drop a file here'. */
    dropText?: string;
    /** Out of the tab order; a drop gives nothing and the zone draws no drag-over look. */
    disabled?: boolean;
}
export interface TabItem {
    id: string;
    label: string;
    /** A number drawn after the label, in a pip: the messages waiting behind an Agent tab. Read after the label. */
    count?: number;
    /** Skipped by the arrows and refused by a press. */
    disabled?: boolean;
}
export interface TabsProps {
    tabs: TabItem[];
    /** The id of the chosen tab (v-model). */
    modelValue: string;
    /** The strip's accessible name: 'Detail'. */
    label: string;
    /** The tabs share the strip's width equally, where they take their words' width. */
    fill?: boolean;
}
export interface SidePaneProps {
    /** The pane's accessible name, as a landmark: 'Inspector'. */
    label: string;
    /** The edge it stands at, which sets its rule and where a panel slides from. Default 'end'. */
    side?: 'start' | 'end';
    /** Whether the panel is out, at panel width (v-model:open). A column always shows, and a sheet always shows its peek. */
    open?: boolean;
    /** The sheet's height, at sheet width (v-model:height). Default 'peek'. */
    height?: SheetHeight;
    /** The name of each height, as the handle reads it out: { peek: 'Peek', half: 'Half', full: 'Full' } by default. */
    heightNames?: Readonly<Record<SheetHeight, string>>;
    /** The handle's accessible name. Default: the label and the word "height", as "Inspector height". */
    handleLabel?: string;
}
export interface AnimatedFigureProps {
    /** One line under the picture saying what it shows. It also names the figure for a screen reader. */
    caption: string;
    /** The moment of the loop the picture holds under reduced motion, in seconds from its start. Default 0, the first frame. */
    stillAt?: number;
}
export interface CheckboxProps {
    modelValue: boolean;
    /** A group partly on. It wins over `modelValue`, and a press asks for all of it on. */
    mixed?: boolean;
    disabled?: boolean;
    /** The accessible name of a key with no words in its slot. */
    label?: string;
    /** How the box is drawn. `key`: a well that stands up and lights, with a dot. `round` and `square`: a flat ring, a
     *  circle or a square, that fills with the same light and draws a check. All three draw partly on with a bar. */
    variant?: 'key' | 'round' | 'square';
}
export interface DisclosureProps {
    /** Header text, and the toggle's accessible name. */
    label: string;
    /** Whether the region is revealed. The caller owns it. */
    open?: boolean;
    /** Quieter second line under `label`: a filename, a count, what is inside. */
    meta?: string;
    /** Disable the toggle. The region stays in whatever state `open` says. */
    disabled?: boolean;
    /** 'panel' (default) draws the card. 'quiet' draws no card, border or fill: the toggle is a line of
     *  small words in the faint ink, as wide as its words, and the region opens under it in the text's
     *  flow. */
    variant?: 'panel' | 'quiet';
    /** Draws a `<details>` and its `<summary>`, which open and close with no script: a page saved as
     *  HTML, or drawn before its script runs, still opens. With script the summary asks the caller, as
     *  the button does. A `<summary>` can hold no control and what follows it is hidden while closed,
     *  so `#aside` is not drawn here. */
    native?: boolean;
    /** Where the chevron stands in the toggle: 'start' (default) before the label, 'end' after the label and meta (or
     *  the `#head` content), for a line of words with its caret after them. Its size is
     *  `--aether-disclosure-chevron-size`, the triangle's height, 8px by default. */
    chevron?: 'start' | 'end';
}
export interface SelectOption {
    value: string;
    label: string;
    subtitle?: string;
    disabled?: boolean;
}
export interface SelectGroup {
    label: string;
    options: SelectOption[];
}
export interface ListboxProps {
    /** The chosen option's value, or null where none is. */
    modelValue: string | null;
    /** Rows with no heading, drawn before the groups. */
    options?: SelectOption[];
    /** Rows under a heading each. */
    groups?: SelectGroup[];
    /** The list's accessible name. A listbox with no name announces only its rows. */
    ariaLabel?: string;
    /** Takes the list out of the tab order and refuses every choice. */
    disabled?: boolean;
    /** How many rows show before the list scrolls. Default 8. */
    rows?: number;
}
export interface SliderTick {
    value: number;
    label?: string;
}
export interface FilterGroup<V extends string = string> {
    key: string;
    label: string;
    options: ChipOption<V>[];
    selected: Set<V>;
}
export interface PlayerLabels {
    play: string;
    pause: string;
    replay: string;
    /** The seek line. */
    seek: string;
    /** The speed button, or the group of speed presets. */
    speed: string;
    stop: string;
    /** The captions toggle, drawn when `captions` is bound. */
    captions: string;
    /** The step buttons, drawn when `stepped`. */
    previous: string;
    next: string;
    /** The two buttons before the compute, with `phase: 'estimate'`. */
    start: string;
    cancel: string;
    /** The live mark's words, drawn when `live`. */
    live: string;
}
export interface MovablePointProps {
    /** Where the point is across, in the drawing's user units. Controlled: the part never moves itself. */
    x: number;
    /** Where the point is down, in the drawing's user units. Controlled, as `x`. */
    y: number;
    /** The accessible name, in the caller's words, carrying the value: "Load at 2.4 m". */
    label: string;
    /** What a screen reader calls the point (aria-roledescription). Default 'movable point'. */
    roledescription?: string;
    /** User units per arrow key press. Default 1. */
    step?: number;
    /** User units per Shift+arrow press, smaller for finer or larger for coarser. Unset, Shift changes nothing. */
    shiftStep?: number;
    /** Applied to every proposed position, from the pointer and the keys, before it is emitted; `from` is the
     *  point as it is now. Default: the proposed position as it stands. */
    constrain?: (x: number, y: number, from: {
        x: number;
        y: number;
    }) => {
        x: number;
        y: number;
    };
    /** The drawn dot's radius, in user units. Default 7. */
    r?: number;
    /** The radius of the invisible circle that catches the pointer, in user units. Default 22. */
    hit?: number;
    /** Out of the tab order, deaf to pointer and keys, and drawn dimmed. */
    disabled?: boolean;
}
export type { ChatMessage } from './chat';
