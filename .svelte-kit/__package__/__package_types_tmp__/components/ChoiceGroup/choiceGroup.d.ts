import type { TransformProps } from '../../types';
import type { FormControlProps } from '../Form/form';
export interface ChoiceOption {
    label: string;
    value: string;
    disabled?: boolean;
}
export interface ChoiceGroupProps extends TransformProps, FormControlProps {
    size?: {
        width?: number;
        height?: number;
    };
    width?: number;
    height?: number;
    options: Array<string | ChoiceOption>;
    value?: string | string[];
    defaultValue?: string | string[];
    disabled?: boolean;
    direction?: 'horizontal' | 'vertical';
    gap?: number;
    optionHeight?: number;
    fontSize?: number;
    color?: string;
    activeColor?: string;
    disabledColor?: string;
    borderColor?: string;
}
export declare function choiceOptions(value: unknown): ChoiceOption[];
export declare function choiceGroupSize(props: Record<string, unknown>): {
    width: number;
    height: number;
};
export declare function drawChoiceGroup(context: CanvasRenderingContext2D, props: ChoiceGroupProps, kind: 'radio' | 'checkbox'): void;
export declare function choiceAt(props: Record<string, unknown>, x: number, y: number): ChoiceOption | undefined;
/**
 * The horizontal footprint an option occupies (control + label + trailing padding).
 * Uses the shared real `measureText` so draw, hit-test and layout never diverge.
 */
export declare function optionLayoutWidth(label: string, fontSize: number): number;
