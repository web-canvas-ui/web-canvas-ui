import type { TransformProps } from '../../types';
export interface ButtonProps extends TransformProps {
    children?: string | number;
    text?: string;
    width?: number;
    height?: number;
    disabled?: boolean;
    /** Submit or reset the nearest Form. */
    formAction?: 'submit' | 'reset';
    backgroundColor?: string;
    fontColor?: string;
    borderColor?: string;
    borderRadius?: number;
    fontSize?: number;
    onClick?: () => void;
}
export declare const Button: import("../shared").MarkedComponent<ButtonProps>;
/** Public props plus the engine-injected press state consumed by the draw layer. */
export type ButtonDrawProps = ButtonProps & {
    pressed?: boolean;
};
export declare function drawButton(context: CanvasRenderingContext2D, props: ButtonDrawProps): void;
