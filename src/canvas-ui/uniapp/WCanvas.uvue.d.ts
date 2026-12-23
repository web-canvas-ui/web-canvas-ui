import type { DefineComponent } from 'vue';
import type { CanvasFrameContext, CanvasUIEvent, VNode } from '../types';

declare const WCanvas: DefineComponent<{
    width: number;
    height: number;
    nodes: VNode[];
    canvasId?: string;
    ariaLabel?: string;
    staticCache?: boolean;
    touchEnabled?: boolean;
    accessibility?: boolean;
    onReady?: () => void;
    onFrame?: (time: number, context: CanvasFrameContext) => void;
    onEvent?: (event: CanvasUIEvent) => void;
}>;

export default WCanvas;
