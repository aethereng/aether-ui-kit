type __VLS_Props = {
    modelValue: string;
    multiline?: boolean;
    /** Visible rows when multiline. Ignored otherwise, and ignored once `autogrow` takes over:
     *  kept only as the height the very first paint uses, before JS has measured anything. */
    rows?: number;
    placeholder?: string;
    disabled?: boolean;
    /** Shows text that cannot be changed here, in full ink with a legible edge and no typing caret. It
     *  still takes focus, so the text can be selected and copied. */
    readonly?: boolean;
    /** Multiline only. Height tracks content instead of a fixed `rows`, growing and shrinking
     *  live: both on typing and when `modelValue` changes from OUTSIDE (a caller reassigning
     *  the field's value). Also switches `resize` off: once
     *  height is no longer something to drag, the browser's own corner-triangle glyph is
     *  leftover affordance for a gesture that no longer does anything. No min-height here for
     *  the same reason the multiline rule above has none; that is the caller's layout to set. */
    autogrow?: boolean;
    /** One line only. Words drawn inside the box after the text, a unit or an extension, in
     *  NumberField's suffix look. Not part of the value and not a tab stop; the kit never reads it. */
    suffix?: string;
};
type __VLS_Slots = {
    /** One line only; a multiline field takes none. A leading icon inside the box before the text, the
     *  caller's own markup (the kit's Icon, an inline SVG, a font glyph), drawn at --aether-icon-size in
     *  the soft ink. It is decoration and aria-hidden: the field's own label names it. A press on it
     *  puts the focus in the input. */
    icon?: () => unknown;
};
declare const __VLS_component: import("vue").DefineComponent<__VLS_Props, {}, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {
    "update:modelValue": (value: string) => any;
}, string, import("vue").PublicProps, Readonly<__VLS_Props> & Readonly<{
    "onUpdate:modelValue"?: ((value: string) => any) | undefined;
}>, {
    disabled: boolean;
    readonly: boolean;
    placeholder: string;
    suffix: string;
    autogrow: boolean;
    rows: number;
    multiline: boolean;
}, {}, {}, {}, string, import("vue").ComponentProvideOptions, false, {}, any>;
declare const _default: __VLS_WithSlots<typeof __VLS_component, __VLS_Slots>;
export default _default;
type __VLS_WithSlots<T, S> = T & {
    new (): {
        $slots: S;
    };
};
