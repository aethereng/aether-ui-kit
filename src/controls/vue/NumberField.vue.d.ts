type __VLS_Props = {
    modelValue: number | undefined;
    min?: number;
    max?: number;
    step?: number;
    /** Decimal places, used to derive `step` when `step` is not given: 2 -> 0.01. */
    precision?: number;
    /** Rendered inside the box after the number. The kit renders a unit; it never knows one. */
    suffix?: string;
    placeholder?: string;
    disabled?: boolean;
    /** Shows a number that cannot be changed here: it takes no typing, the wheel and the arrow keys do
     *  not step it, and its arrows are drawn disabled. It still takes focus, so the number can be
     *  selected and copied, and a reader is told the field is read-only. */
    readonly?: boolean;
    /** When the number typed is given. 'leave' (the default): on Enter or on leaving the box, once,
     *  and only when it differs from the number held. 'typing': each complete number as it is typed,
     *  for a parent that acts on the number before the box is left (a button the number enables, a
     *  result drawn while it is typed). */
    commit?: 'leave' | 'typing';
    /** The numbers the field takes, in place of `min`, `max` and `step`: the arrows and the arrow keys
     *  move to the neighbouring member, and a number typed takes the nearest member when it is
     *  given. Read as its finite members in ascending order, each once; spacing plays no part. */
    values?: readonly number[];
};
declare const _default: import("vue").DefineComponent<__VLS_Props, {}, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {
    "update:modelValue": (value: number | undefined) => any;
}, string, import("vue").PublicProps, Readonly<__VLS_Props> & Readonly<{
    "onUpdate:modelValue"?: ((value: number | undefined) => any) | undefined;
}>, {
    values: readonly number[];
    max: number;
    min: number;
    disabled: boolean;
    readonly: boolean;
    step: number;
    precision: number;
    placeholder: string;
    suffix: string;
    commit: "leave" | "typing";
}, {}, {}, {}, string, import("vue").ComponentProvideOptions, false, {}, any>;
export default _default;
