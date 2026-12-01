import type { TransformProps } from '../../types';
export interface RectProps extends TransformProps {
    width?: number;
    height?: number;
    color?: string;
    radius?: number;
    stroke?: string;
    strokeWidth?: number;
}
export declare const Rect: import("../shared").MarkedComponent<RectProps>;
export declare function drawRect(context: CanvasRenderingContext2D, props: RectProps): void;
