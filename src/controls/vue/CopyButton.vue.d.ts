type __VLS_Props = {
    /** What a press puts on the clipboard. */
    words: string;
    /** What the control copies, said at rest: its tooltip and its accessible name. */
    label: string;
    /** Draws the label beside the icon, for a copy action in a row of labelled actions ("Copy path"). The words then say
     *  the outcome where they stand, so there is no tooltip. */
    labelShown?: boolean;
};
declare const _default: import("vue").DefineComponent<__VLS_Props, {}, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {}, string, import("vue").PublicProps, Readonly<__VLS_Props> & Readonly<{}>, {}, {}, {}, {}, string, import("vue").ComponentProvideOptions, false, {}, any>;
export default _default;
