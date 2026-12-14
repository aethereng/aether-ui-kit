import { type GalleryFamily, type GalleryItem } from '../core/gallery';
type __VLS_Props = {
    /** The sections, in their order. A family with no items is left out. */
    families: readonly GalleryFamily[];
    items: readonly GalleryItem[];
};
type __VLS_Slots = {
    /** A compact tile's drawing, for an item with no `icon`: the app's own small SVG, drawn on the tile's ground. */
    drawing?: (props: {
        item: GalleryItem;
    }) => unknown;
};
declare const __VLS_component: import("vue").DefineComponent<__VLS_Props, {}, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {
    open: (id: string) => any;
    chip: (id: string, chip: string) => any;
}, string, import("vue").PublicProps, Readonly<__VLS_Props> & Readonly<{
    onOpen?: ((id: string) => any) | undefined;
    onChip?: ((id: string, chip: string) => any) | undefined;
}>, {}, {}, {}, {}, string, import("vue").ComponentProvideOptions, false, {}, any>;
declare const _default: __VLS_WithSlots<typeof __VLS_component, __VLS_Slots>;
export default _default;
type __VLS_WithSlots<T, S> = T & {
    new (): {
        $slots: S;
    };
};
