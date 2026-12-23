import type { DefineComponent, StyleValue } from 'vue';
import type { UniInputEntry } from './runtime';
import type { UniNativeInputEvent } from './input-events';

type OverlayStyle = StyleValue | Record<string, string | number | undefined>;

type Props = {
    entry: UniInputEntry;
    multiline: boolean;
    disabled: boolean;
    accessibility?: boolean;
    cursorColor?: string;
    type?: string;
    overlayStyle?: OverlayStyle;
};

type Emits = {
    input: [event: UniNativeInputEvent];
    focus: [event: UniNativeInputEvent];
    blur: [];
    compositionstart: [];
    compositionend: [event: UniNativeInputEvent];
    select: [event: UniNativeInputEvent];
    keyup: [event: UniNativeInputEvent];
    click: [event: UniNativeInputEvent];
    scroll: [event: UniNativeInputEvent];
};

declare const NativeTextControl: DefineComponent<Props, {}, {}, {}, {}, {}, {}, Emits>;

export default NativeTextControl;
