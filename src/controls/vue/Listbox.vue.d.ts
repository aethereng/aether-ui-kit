import type { ListboxProps, SelectOption } from '../core/types';
/** Moves the focus into the list, onto the row that takes Tab; for a filter above the list whose
 *  Down arrow goes into it. */
declare function focus(): void;
declare const _default: import("vue").DefineComponent<ListboxProps, {
    focus: typeof focus;
}, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {
    "update:modelValue": (value: string) => any;
}, string, import("vue").PublicProps, Readonly<ListboxProps> & Readonly<{
    "onUpdate:modelValue"?: ((value: string) => any) | undefined;
}>, {
    disabled: boolean;
    options: SelectOption[];
    rows: number;
    groups: import("../core").SelectGroup[];
    ariaLabel: string;
}, {}, {}, {}, string, import("vue").ComponentProvideOptions, false, {}, any>;
export default _default;
