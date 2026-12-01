import type { TransformProps } from '../../types';
import type { FormControlProps } from '../Form/form';
export interface DatePickerProps extends TransformProps, FormControlProps {
    width?: number;
    height?: number;
    value?: string;
    defaultValue?: string;
    placeholder?: string;
    minDate?: string;
    maxDate?: string;
    fontSize?: number;
    color?: string;
    bgColor?: string;
    borderColor?: string;
    focusBorderColor?: string;
    borderRadius?: number;
    disabled?: boolean;
    onChange?: (value: string) => void;
    onFocus?: () => void;
    onBlur?: () => void;
}
export declare const DatePicker: import("../shared").MarkedComponent<DatePickerProps>;
/** Public props plus the engine-injected focus state consumed by the draw layer. */
export type DatePickerDrawProps = DatePickerProps & {
    focused?: boolean;
};
export declare function drawDatePicker(context: CanvasRenderingContext2D, props: DatePickerDrawProps): void;
