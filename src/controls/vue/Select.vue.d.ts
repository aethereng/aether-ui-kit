import type { SelectGroup, SelectOption } from '../core/types';
type __VLS_Props = {
    modelValue: string;
    /** Flat options, or groups. Groups render as <optgroup>, which the platform labels for us. */
    options?: SelectOption[];
    groups?: SelectGroup[];
    disabled?: boolean;
    /** `compact`: a button's height and text (--aether-button-height, --aether-control-font-size) and a button's
     *  corner, for a Select in a row of buttons or at the head of a dense pane; its list opens at the same size. Under
     *  a coarse pointer it is a field's touch size, as every field is. */
    size?: 'compact';
};
declare const _default: import("vue").DefineComponent<__VLS_Props, {}, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {
    "update:modelValue": (value: string) => any;
    repick: (value: string) => any;
}, string, import("vue").PublicProps, Readonly<__VLS_Props> & Readonly<{
    "onUpdate:modelValue"?: ((value: string) => any) | undefined;
    onRepick?: ((value: string) => any) | undefined;
}>, {
    disabled: boolean;
    size: "compact";
    options: SelectOption[];
    groups: SelectGroup[];
}, {}, {}, {}, string, import("vue").ComponentProvideOptions, false, {}, any>;
export default _default;
