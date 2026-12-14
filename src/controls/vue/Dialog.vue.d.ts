type __VLS_Props = {
    open: boolean;
    /** Accessible name for the dialog. Rendered as the heading unless the #title slot replaces it. */
    title?: string;
    /** Matches the widest call site seen in the wild; a caller with different content overrides it. */
    maxWidth?: string;
    /** Escape and backdrop clicks close it. Set false for a dialog with unsaved work in it, and
     *  give the user an explicit way out: a dialog with no exit is worse than a dismissible one. */
    dismissible?: boolean;
    /** Where it stands. 'center' (the default) in the middle of the window; 'top-end' in the window's top end
     *  corner, under a header, as a small sheet beside what opened it: a list of keyboard shortcuts. It is
     *  modal in both: the page behind is inert and dimmed, and Escape and a press outside close it. */
    placement?: 'center' | 'top-end';
    /** The window width, in CSS pixels, below which it is a sheet on the window's foot at any placement: the full
     *  width, its top corners rounded and its footer last. The default is PANEL_FROM, the width below which
     *  SidePane is a sheet; 0 keeps it a dialog at every width. */
    sheetBelow?: number;
};
declare var __VLS_11: {}, __VLS_13: {}, __VLS_15: {};
type __VLS_Slots = {} & {
    title?: (props: typeof __VLS_11) => any;
} & {
    default?: (props: typeof __VLS_13) => any;
} & {
    footer?: (props: typeof __VLS_15) => any;
};
declare const __VLS_component: import("vue").DefineComponent<__VLS_Props, {}, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {
    "update:open": (value: boolean) => any;
}, string, import("vue").PublicProps, Readonly<__VLS_Props> & Readonly<{
    "onUpdate:open"?: ((value: boolean) => any) | undefined;
}>, {
    title: string;
    placement: "center" | "top-end";
    maxWidth: string;
    dismissible: boolean;
    sheetBelow: number;
}, {}, {}, {}, string, import("vue").ComponentProvideOptions, false, {}, any>;
declare const _default: __VLS_WithSlots<typeof __VLS_component, __VLS_Slots>;
export default _default;
type __VLS_WithSlots<T, S> = T & {
    new (): {
        $slots: S;
    };
};
