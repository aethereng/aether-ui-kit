import type { DisclosureProps } from '../core/types';
type __VLS_Slots = {
    /** The collapsible content. */
    default?: () => unknown;
    /** Rich content drawn in the toggle in place of the label and meta: a name, a colour ramp, a value. The
     *  head stays one button, the chevron first, so the slot holds drawn content and no control (a control
     *  goes in `aside`). `label` stays the toggle's accessible name (aria-label), so what the slot draws
     *  must say what `label` says. */
    head?: () => unknown;
    /** Header controls that must stay reachable while COLLAPSED: a link, a menu, a status badge.
     *  Renders as a SIBLING of the toggle, never inside it, so it is its own tab stop. */
    aside?: () => unknown;
};
declare const __VLS_component: import("vue").DefineComponent<DisclosureProps, {}, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {
    "update:open": (args_0: boolean) => any;
}, string, import("vue").PublicProps, Readonly<DisclosureProps> & Readonly<{
    "onUpdate:open"?: ((args_0: boolean) => any) | undefined;
}>, {
    disabled: boolean;
    meta: string;
    variant: "panel" | "quiet";
    open: boolean;
    native: boolean;
    chevron: "start" | "end";
}, {}, {}, {}, string, import("vue").ComponentProvideOptions, false, {}, any>;
declare const _default: __VLS_WithSlots<typeof __VLS_component, __VLS_Slots>;
export default _default;
type __VLS_WithSlots<T, S> = T & {
    new (): {
        $slots: S;
    };
};
