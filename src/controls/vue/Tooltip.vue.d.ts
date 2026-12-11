type __VLS_Props = {
    /** The tooltip text. Plain string on purpose: rich content in a tooltip is unreachable by
     *  keyboard and awkward to reach by touch. Anything interactive belongs in a Menu or a Dialog. */
    text: string;
    placement?: 'top' | 'bottom' | 'left' | 'right';
    /** The slot is a term in running text rather than a control: the tooltip draws it as an inline
     *  span the keyboard reaches (tabindex 0, no role), with a dotted underline and the kit's focus
     *  ring, and the caller's attributes go to that span. */
    term?: boolean;
};
declare function show(): void;
declare function hide(): void;
declare var __VLS_1: {}, __VLS_3: {};
type __VLS_Slots = {} & {
    default?: (props: typeof __VLS_1) => any;
} & {
    default?: (props: typeof __VLS_3) => any;
};
declare const __VLS_component: import("vue").DefineComponent<__VLS_Props, {
    show: typeof show;
    hide: typeof hide;
}, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {}, string, import("vue").PublicProps, Readonly<__VLS_Props> & Readonly<{}>, {
    placement: "top" | "bottom" | "left" | "right";
    term: boolean;
}, {}, {}, {}, string, import("vue").ComponentProvideOptions, false, {}, any>;
declare const _default: __VLS_WithSlots<typeof __VLS_component, __VLS_Slots>;
export default _default;
type __VLS_WithSlots<T, S> = T & {
    new (): {
        $slots: S;
    };
};
