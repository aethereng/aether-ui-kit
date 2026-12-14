import { type SheetHeight, type SidePaneForm } from '../core/sidePane';
import type { SidePaneProps } from '../core/types';
type __VLS_Slots = {
    /** The pane's content: in the column, the panel, and the sheet at half and full. */
    default?: (props: {
        form: SidePaneForm;
        height: SheetHeight;
        close: () => void;
    }) => unknown;
    /** One line under the sheet's handle, shown at every height: the selection and its peak. */
    peek?: () => unknown;
};
declare const __VLS_component: import("vue").DefineComponent<SidePaneProps, {}, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {
    form: (form: SidePaneForm) => any;
    "update:open": (open: boolean) => any;
    "update:height": (height: SheetHeight) => any;
}, string, import("vue").PublicProps, Readonly<SidePaneProps> & Readonly<{
    onForm?: ((form: SidePaneForm) => any) | undefined;
    "onUpdate:open"?: ((open: boolean) => any) | undefined;
    "onUpdate:height"?: ((height: SheetHeight) => any) | undefined;
}>, {
    open: boolean;
    height: SheetHeight;
    side: "start" | "end";
    heightNames: Readonly<Record<SheetHeight, string>>;
    handleLabel: string;
}, {}, {}, {}, string, import("vue").ComponentProvideOptions, false, {}, any>;
declare const _default: __VLS_WithSlots<typeof __VLS_component, __VLS_Slots>;
export default _default;
type __VLS_WithSlots<T, S> = T & {
    new (): {
        $slots: S;
    };
};
