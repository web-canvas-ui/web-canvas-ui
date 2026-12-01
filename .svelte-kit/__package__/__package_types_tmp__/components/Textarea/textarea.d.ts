import type { InputProps, InputDrawProps } from '../Input';
export interface TextareaProps extends Omit<InputProps, 'type' | 'readOnly' | 'clearable'> {
    rows?: number;
}
export declare const Textarea: import("../shared").MarkedComponent<TextareaProps>;
/** Public props plus the engine-injected caret/scroll state consumed by the draw layer. */
export type TextareaDrawProps = Omit<InputDrawProps, 'type' | 'readOnly' | 'clearable'> & {
    rows?: number;
};
export declare function drawTextarea(context: CanvasRenderingContext2D, props: TextareaDrawProps): void;
