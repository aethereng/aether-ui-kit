type __VLS_Props = {
    modelValue: boolean;
    disabled?: boolean;
    /** The state is shown and cannot be changed here: a press or Space moves nothing, the switch keeps its focus, and a
     *  reader is told it is read-only. Drawn as a read-only field is (below). */
    readonly?: boolean;
};
declare const _default: import("vue").DefineComponent<__VLS_Props, {}, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {
    "update:modelValue": (value: boolean) => any;
}, string, import("vue").PublicProps, Readonly<__VLS_Props> & Readonly<{
    "onUpdate:modelValue"?: ((value: boolean) => any) | undefined;
}>, {}, {}, {}, {}, string, import("vue").ComponentProvideOptions, false, {}, any>;
export default _default;
