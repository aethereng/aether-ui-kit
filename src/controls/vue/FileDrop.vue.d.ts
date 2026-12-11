import type { FileDropProps } from '../core/types';
/** Opens the chooser, for a menu item or a button elsewhere on the page. It must run inside the user's press: a browser
 *  opens no chooser outside one. */
declare function open(): void;
declare const _default: import("vue").DefineComponent<FileDropProps, {
    open: typeof open;
}, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {
    choose: (files: File[]) => any;
}, string, import("vue").PublicProps, Readonly<FileDropProps> & Readonly<{
    onChoose?: ((files: File[]) => any) | undefined;
}>, {
    disabled: boolean;
    accept: string;
    multiple: boolean;
    dropText: string;
}, {}, {}, {}, string, import("vue").ComponentProvideOptions, false, {}, any>;
export default _default;
