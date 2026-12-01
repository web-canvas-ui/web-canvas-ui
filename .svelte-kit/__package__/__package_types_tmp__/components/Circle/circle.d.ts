import type { TransformProps } from '../../types';
export interface CircleProps extends TransformProps {
    radius?: number;
    color?: string;
    stroke?: string;
    strokeWidth?: number;
}
export declare const Circle: import("../shared").MarkedComponent<CircleProps>;
export declare function drawCircle(context: CanvasRenderingContext2D, props: CircleProps): void;
