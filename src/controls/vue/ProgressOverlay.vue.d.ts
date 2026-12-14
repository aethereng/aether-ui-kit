type __VLS_Props = {
    /** The work is running. Shown through the deferred flag. */
    open: boolean;
    /** Takes the card away at once while true, without waiting out its minimum time. */
    aside?: boolean;
    /** What it covers: 'page' (the default) the window, fixed; 'container' its nearest positioned
     *  ancestor, a pane, with the card sized to it. */
    cover?: 'page' | 'container';
    /** The title, and the bar's accessible name. */
    label: string;
    /** What is being worked on, under the title. */
    subject?: string;
    /** A line of detail under the bar. */
    detail?: string;
    /** How far along, from 0 to 1. Without it the bar sweeps. */
    progress?: number | null;
    /** How long the work has left, in the caller's words, such as "about 2 min left": beside the bar, and in the bar's
     *  value as a reader hears it. */
    timeLeft?: string;
    /** Shows the stop button. */
    stoppable?: boolean;
    stopLabel?: string;
    /** Draws the stop button in the danger tone. */
    stopDanger?: boolean;
};
declare var __VLS_1: {};
type __VLS_Slots = {} & {
    mark?: (props: typeof __VLS_1) => any;
};
declare const __VLS_component: import("vue").DefineComponent<__VLS_Props, {}, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {
    stop: () => any;
}, string, import("vue").PublicProps, Readonly<__VLS_Props> & Readonly<{
    onStop?: (() => any) | undefined;
}>, {
    progress: number | null;
    detail: string;
    aside: boolean;
    timeLeft: string;
    stoppable: boolean;
    cover: "page" | "container";
    subject: string;
    stopLabel: string;
    stopDanger: boolean;
}, {}, {}, {}, string, import("vue").ComponentProvideOptions, false, {}, any>;
declare const _default: __VLS_WithSlots<typeof __VLS_component, __VLS_Slots>;
export default _default;
type __VLS_WithSlots<T, S> = T & {
    new (): {
        $slots: S;
    };
};
