type __VLS_Props = {
    /** The message. Empty string = hidden. */
    modelValue: string;
    /** The label of an action drawn after the message, such as Undo. A press emits `action` and clears the toast. */
    action?: string;
};
type __VLS_Slots = {
    /** The action's leading icon: the caller's own markup, drawn in the action button's #icon slot. */
    icon?: () => unknown;
};
declare const __VLS_component: import("vue").DefineComponent<__VLS_Props, {}, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {
    "update:modelValue": (value: string) => any;
    action: () => any;
}, string, import("vue").PublicProps, Readonly<__VLS_Props> & Readonly<{
    "onUpdate:modelValue"?: ((value: string) => any) | undefined;
    onAction?: (() => any) | undefined;
}>, {
    action: string;
}, {}, {}, {}, string, import("vue").ComponentProvideOptions, false, {}, any>;
declare const _default: __VLS_WithSlots<typeof __VLS_component, __VLS_Slots>;
export default _default;
type __VLS_WithSlots<T, S> = T & {
    new (): {
        $slots: S;
    };
};
