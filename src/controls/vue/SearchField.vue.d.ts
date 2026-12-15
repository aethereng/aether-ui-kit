type __VLS_Props = {
    modelValue: string;
    /** Also the input's accessible name, unless the caller passes `aria-label` or `aria-labelledby`. */
    placeholder?: string;
};
type __VLS_Slots = {
    /** A leading icon inside the box before the text, the caller's own markup (the kit's Icon, an inline
     *  SVG, a font glyph), drawn at --aether-icon-size in the soft ink. It is decoration and aria-hidden:
     *  the input keeps its own name. It lies over the input and lets a press through to it, so a press on
     *  it puts the focus in the field. The kit draws none by default. */
    icon?: () => unknown;
};
declare const __VLS_component: import("vue").DefineComponent<__VLS_Props, {
    focus: () => void | undefined;
}, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {
    "update:modelValue": (value: string) => any;
}, string, import("vue").PublicProps, Readonly<__VLS_Props> & Readonly<{
    "onUpdate:modelValue"?: ((value: string) => any) | undefined;
}>, {
    placeholder: string;
}, {}, {}, {}, string, import("vue").ComponentProvideOptions, false, {}, any>;
declare const _default: __VLS_WithSlots<typeof __VLS_component, __VLS_Slots>;
export default _default;
type __VLS_WithSlots<T, S> = T & {
    new (): {
        $slots: S;
    };
};
