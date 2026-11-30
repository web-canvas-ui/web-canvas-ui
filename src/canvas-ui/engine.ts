import { SceneNode } from './scene';
import { CanvasRenderer } from './renderer';
import type {
    CanvasFrameContext,
    CanvasFrameHandler,
    CanvasFrameNodeTransform,
    CanvasPointerEvent,
    CanvasUIEvent,
    CanvasWheelEvent,
    VNode,
    WebInputBridge,
} from './types';
import { IDENTITY_TRANSFORM } from './types';
import { removeTextControls, syncTextControls } from './engine/text-controls';
import { syncImages } from './engine/images';
import { advanceVideos, syncVideos } from './engine/videos';
import { prepare } from './engine/layout';
import { advanceCarousels } from './engine/carousel';
import { pointerDown, pointerLeave, pointerMove, pointerUp, wheel } from './engine/interaction';
import { invalidateThemeColors } from './components/draw-utils';
import { accessibilityId, accessibilitySnapshot } from './engine/accessibility';
import { activeDialog } from './engine/nodes';
import type { TextControlDescription } from './engine/state';
import { EngineState } from './engine/state';
import { attachForm, disposeForm } from './engine/forms';
import type { EngineCore } from './engine/state';

function pickDefinedTransform(transform: CanvasFrameNodeTransform): CanvasFrameNodeTransform {
    const result: CanvasFrameNodeTransform = {};
    if (transform.x !== undefined) result.x = transform.x;
    if (transform.y !== undefined) result.y = transform.y;
    if (transform.rotation !== undefined) result.rotation = transform.rotation;
    if (transform.scaleX !== undefined) result.scaleX = transform.scaleX;
    if (transform.scaleY !== undefined) result.scaleY = transform.scaleY;
    if (transform.visible !== undefined) result.visible = transform.visible;
    return result;
}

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
export class CanvasEngine {
    readonly scene = new SceneNode('root');
    readonly renderer = new CanvasRenderer();
    private readonly state = new EngineState();
    private readonly context: CanvasRenderingContext2D;
    private readonly core: EngineCore;
    private animationFrame: number | null = null;
    private themeObserver: MutationObserver | null = null;
    private running = false;
    private tree: VNode[] = [];

    constructor(
        context: CanvasRenderingContext2D,
        inputBridge: WebInputBridge,
        onFrame?: CanvasFrameHandler,
        pixelRatio = 1,
        onEvent?: (event: CanvasUIEvent) => void,
    ) {
        this.context = context;
        this.core = {
            scene: this.scene,
            renderer: this.renderer,
            context,
            inputBridge,
            pixelRatio,
            onFrame,
            onEvent,
            refreshVirtualGrids: () => this.reconcile(),
        };
    }

    update(tree: VNode[]): void {
        this.tree = tree;
        for (const [key, layout] of this.state.virtualGridLayouts) {
            if (layout.token === undefined) this.state.virtualGridLayouts.delete(key);
        }
        this.reconcile();
    }

    private reconcile(): void {
        const descriptions: TextControlDescription[] = [];
        this.state.activeVirtualGridKeys.clear();
        this.state.activeFormKeys.clear();
        const normalized = prepare(
            this.core,
            this.state,
            this.tree,
            IDENTITY_TRANSFORM,
            true,
            'root',
            descriptions,
        );
        for (const key of this.state.virtualGridLayouts.keys()) {
            if (!this.state.activeVirtualGridKeys.has(key))
                this.state.virtualGridLayouts.delete(key);
        }
        for (const key of this.state.forms.keys()) {
            if (!this.state.activeFormKeys.has(key)) {
                const form = this.state.forms.get(key);
                if (form) disposeForm(form);
                this.state.forms.delete(key);
            }
        }
        for (const form of this.state.forms.values()) {
            if (form.attachedController !== form.controller) disposeForm(form);
        }
        this.state.forms.forEach(attachForm);
        this.scene.syncChildren(normalized, (node) => {
            node.traverse((removed) => {
                removeTextControls(this.state, removed);
                this.state.nodeTransformOverrides.delete(removed);
            });
        });
        this.rebuildKeyIndex();
        const dialog = activeDialog(this.scene);
        this.core.inputBridge.prepareAccessibility?.(dialog ? accessibilityId(dialog) : undefined);
        syncTextControls(this.core, this.state, descriptions, () => this.syncAccessibility());
        syncImages(this.core, this.state, normalized);
        syncVideos(this.core, this.state);
        this.syncAccessibility();
    }

    getNode(key: string): SceneNode | undefined {
        return this.state.keyedNodes.get(key);
    }

    setNodeTransform(key: string, transform: Partial<CanvasFrameNodeTransform>): boolean {
        const node = this.state.keyedNodes.get(key);
        if (!node) return false;
        const patch = pickDefinedTransform(transform);
        if (Object.keys(patch).length === 0) return true;
        const nextOverride = { ...this.state.nodeTransformOverrides.get(node), ...patch };
        this.state.nodeTransformOverrides.set(node, nextOverride);
        node.setProps(patch);
        return true;
    }

    setNodeTransforms(updates: Readonly<Record<string, Partial<CanvasFrameNodeTransform>>>): void {
        for (const [key, transform] of Object.entries(updates)) {
            this.setNodeTransform(key, transform);
        }
    }

    clearNodeTransform(key: string): boolean {
        const node = this.state.keyedNodes.get(key);
        if (!node) return false;
        if (!this.state.nodeTransformOverrides.delete(node)) return true;
        this.reconcile();
        return true;
    }

    private rebuildKeyIndex(): void {
        this.state.keyedNodes.clear();
        this.scene.traverse((node) => {
            const rawKey = node.props._rawKey;
            if (typeof rawKey === 'string' && rawKey.length > 0) {
                this.state.keyedNodes.set(rawKey, node);
            }
            const override = this.state.nodeTransformOverrides.get(node);
            if (override) node.setProps(override);
        });
    }

    createFrameContext(deltaTime: number): CanvasFrameContext {
        return {
            deltaTime,
            getNode: (key) => this.getNode(key),
            setNodeTransform: (key, transform) => this.setNodeTransform(key, transform),
            setNodeTransforms: (updates) => this.setNodeTransforms(updates),
            clearNodeTransform: (key) => this.clearNodeTransform(key),
            requestRender: () => this.requestRender(),
        };
    }

    render(): void {
        this.renderer.render(this.context, this.scene);
    }

    private syncAccessibility(): void {
        this.core.inputBridge.syncAccessibility?.(
            accessibilitySnapshot(this.core, this.state, () => this.syncAccessibility()),
        );
    }

    requestRender(): void {
        this.renderer.invalidateGridCache();
        this.scene.markDirty();
    }

    renderTo(context: CanvasRenderingContext2D, scaleX: number, scaleY: number): void {
        context.save();
        context.scale(scaleX, scaleY);
        this.renderer.render(context, this.scene, false);
        context.restore();
    }

    start(): void {
        if (this.running) return;
        this.running = true;
        const Observer = this.context.canvas.ownerDocument.defaultView?.MutationObserver;
        if (Observer) {
            this.themeObserver = new Observer(() => {
                // A class/style change may flip any CSS custom property, so drop the memoised
                // theme colours before repainting; the next draw recomputes them once per token.
                invalidateThemeColors();
                this.renderer.invalidateGridCache();
                this.scene.markDirty();
            });
            let element: Element | null = this.context.canvas;
            while (element) {
                this.themeObserver.observe(element, {
                    attributes: true,
                    attributeFilter: ['class', 'style', 'data-theme'],
                });
                element = element.parentElement;
            }
        }
        let lastFrameTime: number | undefined;
        const frame = (time: number) => {
            if (!this.running) return;
            const rawDelta = lastFrameTime === undefined ? 0 : Math.max(0, time - lastFrameTime);
            const deltaTime = Math.min(rawDelta, 100);
            lastFrameTime = time;
            if (advanceCarousels(this.core, this.state, time)) this.syncAccessibility();
            advanceVideos(this.core, this.state);
            this.core.onFrame?.(time, this.createFrameContext(deltaTime));
            if (this.scene.dirty) this.render();
            if (this.running) this.animationFrame = requestAnimationFrame(frame);
        };
        this.animationFrame = requestAnimationFrame(frame);
    }

    pointerDown(event: CanvasPointerEvent): void {
        pointerDown(this.core, this.state, event);
        this.syncAccessibility();
    }

    pointerMove(event: CanvasPointerEvent): void {
        pointerMove(this.core, this.state, event);
        if (
            this.state.activeSlider ||
            this.state.activeGridScroll ||
            this.state.activeDropdownScroll
        )
            this.syncAccessibility();
    }

    pointerLeave(pointerType: string): void {
        pointerLeave(this.state, pointerType);
    }

    pointerUp(event: CanvasPointerEvent, cancelled = false): void {
        pointerUp(this.core, this.state, event, cancelled);
        this.syncAccessibility();
    }

    wheel(event: CanvasWheelEvent): void {
        wheel(this.core, this.state, event);
        this.syncAccessibility();
    }

    destroy(): void {
        this.running = false;
        if (this.animationFrame !== null) cancelAnimationFrame(this.animationFrame);
        this.animationFrame = null;
        this.themeObserver?.disconnect();
        this.themeObserver = null;
        for (const mounted of this.state.textControls.values()) mounted.dispose();
        this.state.textControls.clear();
        this.state.inputValues.clear();
        this.state.imageSubscriptions.forEach((dispose) => dispose());
        this.state.imageSubscriptions.clear();
        // Disposing a dedicated video element also unloads its source.
        this.state.videoElements.forEach((managed) => managed.dispose());
        this.state.videoElements.clear();
        this.state.videoFrames.clear();
        this.state.videoNodes.length = 0;
        this.state.tabSelections.clear();
        this.state.carouselSelections.clear();
        this.state.carouselFrameTimes.clear();
        this.state.carouselTransitions.clear();
        this.state.collapseSelections.clear();
        this.state.gridScrollPositions.clear();
        this.state.virtualGridLayouts.clear();
        this.state.activeVirtualGridKeys.clear();
        this.state.forms.forEach(disposeForm);
        this.state.forms.clear();
        this.state.keyedNodes.clear();
        this.state.nodeTransformOverrides.clear();
        this.tree = [];
        this.state.pointerSequences.clear();
        this.state.activeSlider = null;
        this.state.activeButton = null;
        this.state.activeGridScroll = null;
        this.state.activeDropdownScroll = null;
        this.state.activeVideo = null;
        this.state.hoveredVideo = null;
        this.core.inputBridge.destroy();
    }
}
