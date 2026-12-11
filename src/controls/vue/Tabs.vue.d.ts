import type { TabsProps } from '../core/types';
type __VLS_Slots = {
    /** The chosen tab's panel. */
    default?: (props: {
        tab: string;
    }) => unknown;
    /** After the tabs, in the strip and outside the tablist: a close button. */
    end?: () => unknown;
};
declare const __VLS_component: import("vue").DefineComponent<TabsProps, {}, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {
    "update:modelValue": (id: string) => any;
}, string, import("vue").PublicProps, Readonly<TabsProps> & Readonly<{
    "onUpdate:modelValue"?: ((id: string) => any) | undefined;
}>, {
    fill: boolean;
}, {}, {}, {}, string, import("vue").ComponentProvideOptions, false, {}, any>;
declare const _default: __VLS_WithSlots<typeof __VLS_component, __VLS_Slots>;
export default _default;
type __VLS_WithSlots<T, S> = T & {
    new (): {
        $slots: S;
    };
};
