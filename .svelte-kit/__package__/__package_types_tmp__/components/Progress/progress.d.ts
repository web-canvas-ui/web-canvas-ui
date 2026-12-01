import type { TransformProps } from '../../types';
export interface ProgressProps extends TransformProps {
    value: number;
    min?: number;
    max?: number;
    width?: number;
    height?: number;
    color?: string;
    trackColor?: string;
    textColor?: string;
    borderRadius?: number;
    showText?: boolean;
}
export declare const Progress: import("../shared").MarkedComponent<ProgressProps>;
export declare function drawProgress(context: CanvasRenderingContext2D, props: ProgressProps): void;
