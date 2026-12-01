import type { TransformProps } from '../../types';
import type { FormControlProps } from '../Form/form';
export interface SliderProps extends TransformProps, FormControlProps {
    width?: number;
    height?: number;
    min?: number;
    max?: number;
    step?: number;
    value?: number;
    defaultValue?: number;
    disabled?: boolean;
    trackColor?: string;
    activeColor?: string;
    thumbColor?: string;
    onChange?: (value: number) => void;
}
export declare const Slider: import("../shared").MarkedComponent<SliderProps>;
export declare function drawSlider(context: CanvasRenderingContext2D, props: SliderProps): void;
