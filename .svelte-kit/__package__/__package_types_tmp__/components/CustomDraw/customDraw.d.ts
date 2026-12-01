import type { TransformProps } from '../../types';
export interface CustomDrawSize {
    readonly width: number;
    readonly height: number;
}
export interface CustomDrawClickEvent extends CustomDrawSize {
    readonly x: number;
    readonly y: number;
    readonly canvasX: number;
    readonly canvasY: number;
    readonly pointerId: number;
}
export type CustomDrawHitTest = (x: number, y: number, size: CustomDrawSize) => boolean;
export interface CustomDrawProps extends TransformProps {
    width: number;
    height: number;
    draw: (context: CanvasRenderingContext2D, size: CustomDrawSize) => void;
    onClick?: (event: CustomDrawClickEvent) => void;
    hitTest?: CustomDrawHitTest;
}
export declare const CustomDraw: import("../shared").MarkedComponent<CustomDrawProps>;
export declare function drawCustomDraw(context: CanvasRenderingContext2D, props: CustomDrawProps): void;
