import type { PlayerLabels } from '../core/types';
type __VLS_Props = {
    current: number;
    duration: number;
    playing: boolean;
    speed?: number;
    speeds?: number[];
    phase?: 'play' | 'precompute' | 'estimate';
    precomputePct?: number;
    /** How long the compute has left, in the caller's words, such as "about 2 min left": with `phase: 'precompute'`,
     *  after the percent beside the bar, in the place of the playing bar's time; ProgressOverlay's `timeLeft`. */
    timeLeft?: string;
    /** How long the compute will take, in the caller's words, such as "about 6 min": with `phase: 'estimate'`, under
     *  `computeLabel` and above Start and Cancel. */
    estimate?: string;
    /** The result comes in whole steps, such as load steps: `current` is the step shown, from 1 to `duration`, the number
     *  of steps. The bar draws Previous and Next around play, its seek line moves a whole step at a time, and the count
     *  reads `countLabel(current, duration)`. */
    stepped?: boolean;
    /** The count beside a stepped seek line. Defaults to `3 of 10`. */
    countLabel?: (n: number, total: number) => string;
    format?: (t: number) => string;
    /** 'cycle' is one button that steps through `speeds`; 'presets' lays them all out as a
     *  row of toggles. Both real consumers exist: the editor diagnostic cycles, the viewer
     *  shows the ladder; so this is the interaction axis they differ on, and one component draws
     *  both. */
    speedMode?: 'cycle' | 'presets' | 'none';
    /** Label a speed. Defaults to `1×`; a host wanting `½×` supplies its own. */
    speedLabel?: (s: number) => string;
    /** Render the dismiss button. The editor diagnostic has no stop affordance of its own;
     *  it is left via the surrounding UI; so the button has to be omittable. */
    stoppable?: boolean;
    /** What is computed: beside the progress bar during `phase: 'precompute'`, and the card's title with
     *  `phase: 'estimate'`. */
    computeLabel?: string;
    /** Not focusable, no events from any button or the scrubber, and dimmed as the kit's other disabled
     *  controls are. A drag already under way still ends with `scrub-end`, so a caller that paused on
     *  `scrub-start` is never left paused. */
    disabled?: boolean;
    /** The accessible names of the controls, in the caller's words. Any left out keep the kit's English. */
    labels?: Partial<PlayerLabels>;
    /** Captions on or off, for `v-model:captions`. Bound, the bar draws a captions toggle, pressed while on; left out, it
     *  draws none. The caller draws the captions. */
    captions?: boolean;
    /** The starts of the parts of the timeline, such as a spoken text's sentences. Given, the seek line's arrow keys go from
     *  one to the next (see `stepToMark`), and Home and End go to 0 and the end. */
    marks?: number[];
    /** How far into a part the playhead must be for a back arrow to go to its start rather than to the part before, in the
     *  caller's units. */
    markGrace?: number;
    /** The seek line's value as read out, such as "0:12 of 1:00". Left out, a screen reader reads the number. */
    valueText?: (current: number, duration: number) => string;
    /** What plays is still arriving, such as the steps of a compute that runs on: the playing bar draws a live mark before
     *  its first button, a pulsing dot and `labels.live`. */
    live?: boolean;
};
type __VLS_Slots = {
    play?: (props: {
        playing: boolean;
        atEnd: boolean;
    }) => unknown;
    stop?: () => unknown;
    captions?: () => unknown;
    previous?: () => unknown;
    next?: () => unknown;
};
declare const __VLS_component: import("vue").DefineComponent<__VLS_Props, {}, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {
    start: () => any;
    toggle: () => any;
    stop: () => any;
    seek: (t: number) => any;
    "set-speed": (s: number) => any;
    "scrub-start": () => any;
    "scrub-end": () => any;
    "update:captions": (on: boolean) => any;
}, string, import("vue").PublicProps, Readonly<__VLS_Props> & Readonly<{
    onStart?: (() => any) | undefined;
    onToggle?: (() => any) | undefined;
    onStop?: (() => any) | undefined;
    onSeek?: ((t: number) => any) | undefined;
    "onSet-speed"?: ((s: number) => any) | undefined;
    "onScrub-start"?: (() => any) | undefined;
    "onScrub-end"?: (() => any) | undefined;
    "onUpdate:captions"?: ((on: boolean) => any) | undefined;
}>, {
    disabled: boolean;
    live: boolean;
    marks: number[];
    format: (t: number) => string;
    estimate: string;
    speed: number;
    speeds: number[];
    phase: "play" | "precompute" | "estimate";
    precomputePct: number;
    timeLeft: string;
    stepped: boolean;
    countLabel: (n: number, total: number) => string;
    speedMode: "cycle" | "presets" | "none";
    speedLabel: (s: number) => string;
    stoppable: boolean;
    computeLabel: string;
    labels: Partial<PlayerLabels>;
    captions: boolean;
    markGrace: number;
    valueText: (current: number, duration: number) => string;
}, {}, {}, {}, string, import("vue").ComponentProvideOptions, false, {}, any>;
declare const _default: __VLS_WithSlots<typeof __VLS_component, __VLS_Slots>;
export default _default;
type __VLS_WithSlots<T, S> = T & {
    new (): {
        $slots: S;
    };
};
