import type { TransformProps } from '../../types';
export type CanvasViewFit = 'contain' | 'cover' | 'fill';
export interface CanvasViewPointerEvent {
    readonly type: 'pointerdown' | 'pointermove' | 'pointerup' | 'pointercancel' | 'click';
    readonly source: HTMLCanvasElement;
    readonly x: number;
    readonly y: number;
    readonly sourceX: number;
    readonly sourceY: number;
    readonly sourceWidth: number;
    readonly sourceHeight: number;
    readonly pointerId: number;
    readonly pointerType?: string;
    readonly pressure?: number;
    readonly isPrimary?: boolean;
    readonly button?: number;
    readonly buttons?: number;
}
export type CanvasViewPointerEventHandler = (event: CanvasViewPointerEvent) => void;
export interface CanvasViewProps extends TransformProps {
    source: HTMLCanvasElement;
    width: number;
    height: number;
    fit?: CanvasViewFit;
    onPointerEvent?: CanvasViewPointerEventHandler;
}
export declare const CanvasView: import("../shared").MarkedComponent<CanvasViewProps>;
export declare function drawCanvasView(context: CanvasRenderingContext2D, props: CanvasViewProps): void;
