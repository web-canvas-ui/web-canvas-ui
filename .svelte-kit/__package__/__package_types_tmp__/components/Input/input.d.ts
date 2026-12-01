import type { TransformProps } from '../../types';
import type { FormControlProps } from '../Form/form';
export interface InputProps extends TransformProps, FormControlProps {
    width?: number;
    value?: string;
    defaultValue?: string;
    placeholder?: string;
    fontSize?: number;
    fontFamily?: string;
    color?: string;
    bgColor?: string;
    borderColor?: string;
    focusBorderColor?: string;
    borderRadius?: number;
    padding?: number;
    disabled?: boolean;
    readOnly?: boolean;
    clearable?: boolean;
    maxLength?: number;
    type?: 'text' | 'password' | 'number' | 'email' | 'tel' | 'url' | 'search';
    onChange?: (value: string) => void;
    onFocus?: () => void;
    onBlur?: () => void;
}
export declare const Input: import("../shared").MarkedComponent<InputProps>;
/** Public props plus the engine-injected caret/scroll state consumed by the draw layer. */
export type InputDrawProps = InputProps & {
    focused?: boolean;
    cursorPos?: number;
    _scrollLeft?: number;
    _nativeEmailCaret?: boolean;
    _nativeCaret?: boolean;
    _selectionActive?: boolean;
    _scrollTop?: number;
    _scrollHeight?: number;
    _scrollClientWidth?: number;
    rows?: number;
};
export declare function drawInput(context: CanvasRenderingContext2D, props: InputDrawProps, multiline?: boolean): void;
