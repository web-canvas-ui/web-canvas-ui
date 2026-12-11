import type { DefineComponent } from 'vue';

declare const NativeDatePicker: DefineComponent<{
    value: string;
    start?: string;
    end?: string;
    disabled: boolean;
}>;

export default NativeDatePicker;
