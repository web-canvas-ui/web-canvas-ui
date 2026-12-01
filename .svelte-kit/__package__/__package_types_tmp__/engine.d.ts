import { SceneNode } from './scene';
import { CanvasRenderer } from './renderer';
import type { CanvasFrameContext, CanvasFrameHandler, CanvasFrameNodeTransform, CanvasPointerEvent, CanvasUIEvent, CanvasWheelEvent, VNode, WebInputBridge } from './types';
/**
 * Public entry point of the canvas rendering engine.
 *
 * <p>{@code CanvasEngine} is intentionally a thin orchestrator: it owns the
 * {@link EngineCore} services and the {@link EngineState} container, wires them into
 * a render loop, and delegates every concrete behaviour to a cohesive module under
 * {@code ./engine} (layout normalization, hit-testing, interaction, carousel,
 * text controls, images, videos, events). The public surface is unchanged from when this
 * was a single God class.</p>
 */
export declare class CanvasEngine {
    readonly scene: SceneNode;
    readonly renderer: CanvasRenderer;
    private readonly state;
    private readonly context;
    private readonly core;
    private animationFrame;
    private themeObserver;
    private running;
    private tree;
    private scrollViewTransformsDirty;
    private listeningForPopups;
    private hadPopupOverlays;
    constructor(context: CanvasRenderingContext2D, inputBridge: WebInputBridge, onFrame?: CanvasFrameHandler, pixelRatio?: number, onEvent?: (event: CanvasUIEvent) => void);
    update(tree: VNode[]): void;
    private reconcile;
    getNode(key: string): SceneNode | undefined;
    setNodeTransform(key: string, transform: Partial<CanvasFrameNodeTransform>): boolean;
    setNodeTransforms(updates: Readonly<Record<string, Partial<CanvasFrameNodeTransform>>>): void;
    clearNodeTransform(key: string): boolean;
    private rebuildKeyIndex;
    createFrameContext(deltaTime: number): CanvasFrameContext;
    render(): void;
    private syncAccessibility;
    private updateScrollViews;
    requestRender(): void;
    renderTo(context: CanvasRenderingContext2D, scaleX: number, scaleY: number): void;
    start(): void;
    pointerDown(event: CanvasPointerEvent): void;
    pointerMove(event: CanvasPointerEvent): void;
    pointerLeave(pointerType: string): void;
    pointerUp(event: CanvasPointerEvent, cancelled?: boolean): void;
    wheel(event: CanvasWheelEvent): void;
    destroy(): void;
    private readonly handleDocumentPointerDown;
    private updatePopupListeners;
    private setPopupListeners;
    private readonly handleDocumentPointerMove;
    private readonly handleDocumentKeyDown;
}
