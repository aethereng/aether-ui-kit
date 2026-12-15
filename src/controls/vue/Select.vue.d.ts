import type { SelectGroup, SelectOption } from '../core/types';
type __VLS_Props = {
    modelValue: string;
    /** Flat options, or groups. Groups render as <optgroup>, which the platform labels for us. */
    options?: SelectOption[];
    groups?: SelectGroup[];
    disabled?: boolean;
    /** The value is shown and cannot be changed here: the list does not open and no key moves the value, while the
     *  field keeps its focus and its role, and a reader is told it is read-only. Drawn as a read-only TextField is. */
    readonly?: boolean;
    /** `compact`: a button's height and text (--aether-button-height, --aether-control-font-size) and a button's
     *  corner, for a Select in a row of buttons or at the head of a dense pane; its list opens at the same size. Under
     *  a coarse pointer it is a field's touch size, as every field is. */
    size?: 'compact';
    /** `filled`: drawn as a filled Button is, for a choice in an app's bar beside filled buttons: the filled ground
     *  (--aether-button-fill), the soft line for its edge, the filled shadow (--aether-button-filled-shadow) and the
     *  chosen words at the medium weight. Its open list is drawn as any Select's. */
    variant?: 'filled';
};
declare const _default: import("vue").DefineComponent<__VLS_Props, {}, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {
    "update:modelValue": (value: string) => any;
    repick: (value: string) => any;
}, string, import("vue").PublicProps, Readonly<__VLS_Props> & Readonly<{
    "onUpdate:modelValue"?: ((value: string) => any) | undefined;
    onRepick?: ((value: string) => any) | undefined;
}>, {
    disabled: boolean;
    readonly: boolean;
    size: "compact";
    options: SelectOption[];
    variant: "filled";
    groups: SelectGroup[];
}, {}, {}, {}, string, import("vue").ComponentProvideOptions, false, {}, any>;
export default _default;
