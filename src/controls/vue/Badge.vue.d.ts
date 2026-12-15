type __VLS_Props = {
    /** neutral is the default and the quiet one; the three semantic tones are meant to be seen. */
    tone?: 'neutral' | 'success' | 'warning' | 'danger';
    /** A leading dot that pulses, for a state that is running now, such as playing. It is drawn and not read: the
     *  badge's words say what is live. With reduced motion the dot stands still. */
    live?: boolean;
    /** No ground and no edge: the words stand on the page in the tone's colour, drawn toward the ink so they read on the
     *  surface and the panel. Neutral words are the ink-soft; with `live` they and the dot are the info tone. */
    bare?: boolean;
    /** A leading dot that stands still, in the colour `live` gives its dot, with no ring: a state that holds, such as a
     *  finding beside a record. It is drawn and not read, as the live dot is. `live` takes its place where both are set. */
    dot?: boolean;
    /** The dot's own tone, live or still, where it differs from the badge's: a warning dot on a neutral badge. Unset, a
     *  neutral badge's dot is the info tone and a toned badge's dot its words' colour. The words keep the badge's tone. */
    dotTone?: 'info' | 'success' | 'warning' | 'danger';
    /** Lets the words break onto more lines where the badge's box is narrower than they are; by default they keep to one. */
    wrap?: boolean;
    /** The tone drawn as an edge round words in the ink, on the tone's wash, where a fill would be too loud: a refusal
     *  beside the box it refuses. Neutral keeps its own edge and ground, its words in the ink. `bare` takes its place
     *  where both are set. */
    edged?: boolean;
};
declare var __VLS_1: {};
type __VLS_Slots = {} & {
    default?: (props: typeof __VLS_1) => any;
};
declare const __VLS_component: import("vue").DefineComponent<__VLS_Props, {}, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {}, string, import("vue").PublicProps, Readonly<__VLS_Props> & Readonly<{}>, {
    tone: "neutral" | "success" | "warning" | "danger";
    live: boolean;
    bare: boolean;
    dot: boolean;
    dotTone: "info" | "success" | "warning" | "danger";
    wrap: boolean;
    edged: boolean;
}, {}, {}, {}, string, import("vue").ComponentProvideOptions, false, {}, any>;
declare const _default: __VLS_WithSlots<typeof __VLS_component, __VLS_Slots>;
export default _default;
type __VLS_WithSlots<T, S> = T & {
    new (): {
        $slots: S;
    };
};
