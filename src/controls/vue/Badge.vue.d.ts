type __VLS_Props = {
    /** neutral is the default and the quiet one; the three semantic tones are meant to be seen. */
    tone?: 'neutral' | 'success' | 'warning' | 'danger';
    /** A leading dot that pulses, for a state that is running now, such as playing. It is drawn and not read: the
     *  badge's words say what is live. With reduced motion the dot stands still. */
    live?: boolean;
};
declare var __VLS_1: {};
type __VLS_Slots = {} & {
    default?: (props: typeof __VLS_1) => any;
};
declare const __VLS_component: import("vue").DefineComponent<__VLS_Props, {}, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {}, string, import("vue").PublicProps, Readonly<__VLS_Props> & Readonly<{}>, {
    tone: "neutral" | "success" | "warning" | "danger";
    live: boolean;
}, {}, {}, {}, string, import("vue").ComponentProvideOptions, false, {}, any>;
declare const _default: __VLS_WithSlots<typeof __VLS_component, __VLS_Slots>;
export default _default;
type __VLS_WithSlots<T, S> = T & {
    new (): {
        $slots: S;
    };
};
