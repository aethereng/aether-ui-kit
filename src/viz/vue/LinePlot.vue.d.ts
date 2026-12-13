import type { LinePlotProps, LineSeries, PlotPlace, PlotPoint } from '../core/plot';
type __VLS_Slots = {
    /** The box beside the point read. `x` and `y` are its numbers as text, with their units. */
    tip?(props: {
        series: LineSeries;
        index: number;
        point: PlotPoint;
        x: string;
        y: string;
    }): unknown;
};
declare const __VLS_component: import("vue").DefineComponent<LinePlotProps, {}, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {
    pick: (place: PlotPlace) => any;
    read: (place: PlotPlace | null) => any;
    "update:playhead": (position: number) => any;
}, string, import("vue").PublicProps, Readonly<LinePlotProps> & Readonly<{
    onPick?: ((place: PlotPlace) => any) | undefined;
    onRead?: ((place: PlotPlace | null) => any) | undefined;
    "onUpdate:playhead"?: ((position: number) => any) | undefined;
}>, {
    values: boolean;
    at: PlotPlace | null;
    variant: "line" | "diagram";
    height: number;
    marks: readonly import("../core/plot").PlotMark[];
    ariaLabel: string;
    format: (value: number) => string;
    references: readonly import("../core/plot").PlotReference[];
    aspect: number;
    playhead: number | null;
    playheadSeries: string;
    noValue: string;
}, {}, {}, {}, string, import("vue").ComponentProvideOptions, false, {}, any>;
declare const _default: __VLS_WithSlots<typeof __VLS_component, __VLS_Slots>;
export default _default;
type __VLS_WithSlots<T, S> = T & {
    new (): {
        $slots: S;
    };
};
