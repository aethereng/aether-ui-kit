import type { FieldDescriptor, FieldValues } from '../core/types';
type __VLS_Props = {
    fields: FieldDescriptor[];
    modelValue: FieldValues;
    labelPlacement?: 'above' | 'inside';
};
declare const _default: import("vue").DefineComponent<__VLS_Props, {
    isValid: () => boolean;
    getValues: () => Readonly<FieldValues>;
}, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {
    change: (key: string, value: unknown) => any;
    "update:modelValue": (values: FieldValues) => any;
}, string, import("vue").PublicProps, Readonly<__VLS_Props> & Readonly<{
    onChange?: ((key: string, value: unknown) => any) | undefined;
    "onUpdate:modelValue"?: ((values: FieldValues) => any) | undefined;
}>, {}, {}, {}, {}, string, import("vue").ComponentProvideOptions, false, {}, any>;
export default _default;
