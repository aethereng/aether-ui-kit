import type { ButtonProps } from '../core/types';
type __VLS_Slots = {
    /** Rich content drawn in the label's place: a name beside a colour ramp and a value, a count before
     *  its words. `label` stays the accessible name (aria-label), so what the slot draws must say what
     *  `label` says. */
    default?: () => unknown;
    /** Leading icon. The caller's own markup -- an inline SVG, a font glyph, anything. */
    icon?: () => unknown;
    /** Trailing affordance, after the label: a dropdown caret, a disclosure chevron.
     *
     *  DECORATIVE, and rendered aria-hidden like `#icon`. The button's accessible name stays exactly
     *  `label`, so a caret cannot leak into it and a trailing slot cannot quietly become the thing a
     *  screen reader reads. Anything that carries meaning belongs in `label`, or in the aria-* the
     *  caller puts on the button -- a menu trigger's `aria-expanded` is the caller's to own, because
     *  only the caller knows what is open. */
    trailing?: () => unknown;
};
declare const __VLS_component: import("vue").DefineComponent<ButtonProps, {}, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {
    click: () => any;
}, string, import("vue").PublicProps, Readonly<ButtonProps> & Readonly<{
    onClick?: (() => any) | undefined;
}>, {
    count: number;
    on: boolean;
    summary: string;
    title: string;
    type: "button" | "submit";
    size: "small" | "touch";
    variant: "quiet" | "link" | "filled";
    tone: "primary" | "warning" | "danger";
    labelHidden: boolean;
    block: boolean;
    href: string;
}, {}, {}, {}, string, import("vue").ComponentProvideOptions, false, {}, any>;
declare const _default: __VLS_WithSlots<typeof __VLS_component, __VLS_Slots>;
export default _default;
type __VLS_WithSlots<T, S> = T & {
    new (): {
        $slots: S;
    };
};
