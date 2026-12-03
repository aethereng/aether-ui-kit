import type { LegendRow } from '../core/plot';
type __VLS_Props = {
    /** The field's name. */
    label: string;
    /** Its unit, drawn apart from the name. */
    unit?: string;
    /** The ramp's colour stops, as CSS: `#00f 0%, #fff 50%, #f00 100%`. Required unless `rows` are given. */
    stops?: string;
    /** Line samples with their labels, under the ramp where there is one. */
    rows?: readonly LegendRow[];
    /** The numbers under the ramp, spread from its left end to its right end. */
    ticks?: readonly string[];
    /** `ramp`, or why there is none. */
    state?: 'ramp' | 'zero' | 'nonfinite';
    /** The sentence for `zero` and `nonfinite`. Without one the legend names the field and stops. */
    note?: string;
    /** The colour the drawing gives a value the ramp cannot place, shown as a swatch. */
    noValueColor?: string;
    /** The words beside that swatch under a ramp. */
    noValueKey?: string;
};
declare const _default: import("vue").DefineComponent<__VLS_Props, {}, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {}, string, import("vue").PublicProps, Readonly<__VLS_Props> & Readonly<{}>, {
    unit: string;
    rows: readonly LegendRow[];
    note: string;
    state: "ramp" | "zero" | "nonfinite";
    ticks: readonly string[];
    stops: string;
    noValueColor: string;
    noValueKey: string;
}, {}, {}, {}, string, import("vue").ComponentProvideOptions, false, {}, any>;
export default _default;
