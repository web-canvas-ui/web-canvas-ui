import {
    captureReconcileState,
    descriptorKey,
    discardTransientReconcileChanges,
    SceneNode,
    sceneNodesByType,
} from './scene';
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
import {
    removeTextControls,
    syncTextControls,
    updateTextControlVisibility,
} from './engine/text-controls';
import { syncImages } from './engine/images';
import { advanceCharacters } from './engine/character';
import { advanceVideos, syncVideos } from './engine/videos';
import { prepare } from './engine/layout';
import { advanceCarousels } from './engine/carousel';
import { changeCarousel } from './engine/carousel';
import {
    advanceGlassButtonHover,
    advanceGlassTabs,
    advanceGlassSwitches,
    pointerDown,
    pointerLeave,
    pointerMove,
    pointerUp,
    refreshTableHover,
    scrollNodeAt,
    wheel,
} from './engine/interaction';
import { invalidateThemeColors, number } from './components/draw-utils';
import { accessibilityId, accessibilitySnapshot } from './engine/accessibility';
import { activeDialog, isDescendantOf } from './engine/nodes';
import { updateScrollViews } from './engine/scroll-view';
import { layoutStacks } from './engine/stack';
import {
    closePopups,
    popupPointerDown,
    popupPointerLeave,
    popupPointerMove,
    updatePopupPositions,
} from './engine/popup';
import { nodeTransform } from './engine/transform';
import {
    findCarouselControlHit,
    findGridScrollbarHit,
    findHit,
    localPoint,
} from './engine/hit-test';
import { DEFAULT_GRID_CELL_HEIGHT, visibleGridChildren } from './engine/vnodes';
import { paginationWidth } from './components/Pagination';
import { menuMetrics } from './components/Menu/logic';
import type { MenuDrawProps } from './components/Menu';
import type { TextControlDescription } from './engine/state';
import { EngineState } from './engine/state';
import { attachForm, disposeForm } from './engine/forms';
import type { EngineCore } from './engine/state';
import type { UploadFileInfo } from './components/Upload/upload';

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

function applyNodeTransform(node: SceneNode, patch: CanvasFrameNodeTransform): void {
    if (node.parent?.type === 'stack' || node.parent?.type === 'flex') {
        node.setProps({
            ...patch,
            ...(patch.x === undefined
                ? {}
                : { _stackUserX: patch.x, x: number(node.props._stackLayoutX, 0) + patch.x }),
            ...(patch.y === undefined
                ? {}
                : { _stackUserY: patch.y, y: number(node.props._stackLayoutY, 0) + patch.y }),
        });
    } else if (node.parent?.type === 'scrollView' && patch.y !== undefined) {
        node.setProps({
            ...patch,
            _gridBaseY: patch.y,
            y: patch.y - number(node.parent.props._scrollTop, 0),
        });
    } else node.setProps(patch);
}

function containsTextControl(node: SceneNode): boolean {
    return typeof node.props._canvasInputId === 'string' || node.children.some(containsTextControl);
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
    private scrollViewTransformsDirty = false;
    private listeningForPopups = false;
    private hadPopupOverlays = false;
    private hadNumberStepperControls = false;
    private accessibilityRevision = -1;
    private accessibilityEnabled: boolean;
    private staticCacheEnabled = false;
    private readonly requestFrame: (callback: FrameRequestCallback) => number;
    private readonly cancelFrame: (handle: number) => void;

    constructor(
        context: CanvasRenderingContext2D,
        inputBridge: WebInputBridge<File | UploadFileInfo>,
        onFrame?: CanvasFrameHandler,
        pixelRatio = 1,
        onEvent?: (event: CanvasUIEvent) => void,
        accessibilityEnabled = false,
        scheduler: {
            requestAnimationFrame?: (callback: FrameRequestCallback) => number;
            cancelAnimationFrame?: (handle: number) => void;
        } = {},
    ) {
        this.context = context;
        this.accessibilityEnabled = accessibilityEnabled;
        this.state.reducedMotion =
            context.canvas.ownerDocument?.defaultView?.matchMedia?.(
                '(prefers-reduced-motion: reduce)',
            ).matches === true;
        this.requestFrame =
            scheduler.requestAnimationFrame ??
            (typeof globalThis.requestAnimationFrame === 'function'
                ? (callback) => globalThis.requestAnimationFrame(callback)
                : (callback) => Number(globalThis.setTimeout(() => callback(Date.now()), 16)));
        this.cancelFrame =
            scheduler.cancelAnimationFrame ??
            (typeof globalThis.cancelAnimationFrame === 'function'
                ? (handle) => globalThis.cancelAnimationFrame(handle)
                : (handle) => globalThis.clearTimeout(handle));
        this.core = {
            scene: this.scene,
            renderer: this.renderer,
            context,
            inputBridge,
            pixelRatio,
            onFrame,
            onEvent,
            refreshVirtualGrids: () => this.reconcile(),
            refreshVirtualGrid: (node) => this.refreshVirtualGrid(node),
            refreshTableWindow: (node) => this.refreshTableWindow(node),
            refreshTableSelection: (path, selected, all) =>
                this.refreshTableSelection(path, selected, all),
            refreshPagination: (path) => this.refreshPagination(path),
        };
    }

    update(tree: VNode[]): void {
        this.tree = tree;
        if (this.state.closedAlerts.size) {
            const missing = new Set(this.state.closedAlerts);
            const collect = (nodes: VNode[], parent: string): void => {
                for (let index = 0; index < nodes.length && missing.size; index++) {
                    const node = nodes[index];
                    const path = descriptorKey(node, index, parent);
                    if (node.type === 'alert') missing.delete(path);
                    if ([...missing].some((key) => key.startsWith(`${path}/`)))
                        collect(node.children, path);
                }
            };
            collect(tree, 'root');
            for (const key of missing) this.state.closedAlerts.delete(key);
        }
        for (const [key, layout] of this.state.virtualGridLayouts) {
            if (layout.token === undefined) this.state.virtualGridLayouts.delete(key);
        }
        this.reconcile();
    }

    setPixelRatio(pixelRatio: number): void {
        this.core.pixelRatio = pixelRatio;
    }

    setReducedMotion(reduced: boolean): void {
        this.state.reducedMotion = reduced;
    }

    setAccessibilityEnabled(enabled: boolean): void {
        if (this.accessibilityEnabled === enabled) return;
        this.accessibilityEnabled = enabled;
        if (enabled) {
            const dialog = activeDialog(this.scene);
            this.core.inputBridge.prepareAccessibility?.(
                dialog ? accessibilityId(dialog) : undefined,
            );
            this.syncAccessibility();
        } else {
            this.core.inputBridge.prepareAccessibility?.(undefined);
            if (
                this.core.inputBridge.requiresFunctionalControls ||
                this.core.inputBridge.requiresNumberStepperControls
            ) {
                this.hadNumberStepperControls = true;
                this.syncAccessibility();
            } else this.core.inputBridge.syncAccessibility?.({ controls: [], order: [] });
        }
    }

    private reconcile(): void {
        const reconcileState = this.staticCacheEnabled ? captureReconcileState(this.scene) : null;
        const descriptions: TextControlDescription[] = [];
        this.state.activeVirtualGridKeys.clear();
        this.state.activeScrollViewKeys.clear();
        this.state.activeRequestedScrollKeys.clear();
        this.state.activeStackKeys.clear();
        this.state.activeFlexKeys.clear();
        this.state.activePopupKeys.clear();
        this.state.activeFormKeys.clear();
        this.state.activeTableKeys.clear();
        this.state.activePaginationKeys.clear();
        this.state.activeCounterKeys.clear();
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
        for (const key of this.state.scrollViewPositions.keys()) {
            if (!this.state.activeScrollViewKeys.has(key))
                this.state.scrollViewPositions.delete(key);
        }
        for (const key of this.state.requestedScrollPositions.keys()) {
            if (!this.state.activeRequestedScrollKeys.has(key)) {
                this.state.requestedScrollPositions.delete(key);
                this.state.scrollAnimations.delete(key);
            }
        }
        for (const key of this.state.tableSelections.keys()) {
            if (!this.state.activeTableKeys.has(key)) this.state.tableSelections.delete(key);
        }
        for (const key of this.state.tableWindows.keys()) {
            if (!this.state.activeTableKeys.has(key)) this.state.tableWindows.delete(key);
        }
        for (const key of this.state.paginationStates.keys()) {
            if (!this.state.activePaginationKeys.has(key)) this.state.paginationStates.delete(key);
        }
        for (const key of this.state.paginationWindows.keys()) {
            if (!this.state.activePaginationKeys.has(key)) this.state.paginationWindows.delete(key);
        }
        for (const key of this.state.counterValues.keys()) {
            if (!this.state.activeCounterKeys.has(key)) this.state.counterValues.delete(key);
        }
        for (const key of this.state.popupOpen.keys()) {
            if (!this.state.activePopupKeys.has(key)) {
                this.state.popupOpen.delete(key);
                const timer = this.state.popupCloseTimers.get(key);
                if (timer !== undefined) clearTimeout(timer);
                this.state.popupCloseTimers.delete(key);
                this.state.popupFocus.delete(key);
            }
            for (const [key, timer] of this.state.popupCloseTimers) {
                if (!this.state.activePopupKeys.has(key)) {
                    clearTimeout(timer);
                    this.state.popupCloseTimers.delete(key);
                    this.state.popupFocus.delete(key);
                }
                for (const key of this.state.popupFocus) {
                    if (!this.state.activePopupKeys.has(key)) this.state.popupFocus.delete(key);
                }
                for (const key of this.state.hoveredPopups) {
                    if (!this.state.activePopupKeys.has(key)) this.state.hoveredPopups.delete(key);
                }
                this.updatePopupListeners();
            }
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
        this.scene.syncChildren(normalized, (node) => this.removeSceneNode(node));
        this.rebuildKeyIndex();
        if (this.state.activeStackKeys.size || this.state.activeFlexKeys.size)
            layoutStacks(this.scene);
        if (this.state.activeScrollViewKeys.size) updateScrollViews(this.scene, this.state);
        if (this.state.activePopupKeys.size) updatePopupPositions(this.core);
        const dialog = activeDialog(this.scene);
        if (this.accessibilityEnabled)
            this.core.inputBridge.prepareAccessibility?.(
                dialog ? accessibilityId(dialog) : undefined,
            );
        syncTextControls(this.core, this.state, descriptions, () => this.syncAccessibility());
        syncImages(this.core, this.state, normalized);
        syncVideos(this.core, this.state);
        // Layout and resource synchronization can temporarily remove and reapply computed props.
        if (reconcileState) discardTransientReconcileChanges(this.scene, reconcileState);
        refreshTableHover(this.core, this.state);
        this.syncAccessibility();
    }

    private removeSceneNode(node: SceneNode): void {
        node.traverse((removed) => {
            this.state.characterAnimations.delete(removed);
            removeTextControls(this.state, removed);
            if (
                removed.parent?.type === 'pagination' &&
                this.state.nodeTransformOverrides.has(removed)
            )
                this.scene.markDirty();
            this.state.nodeTransformOverrides.delete(removed);
            if (this.state.activeGlassTabs?.node === removed) this.state.activeGlassTabs = null;
            if (this.state.glassTabsPointer?.node === removed) this.state.glassTabsPointer = null;
            if (this.state.hoveredGlassButton === removed) this.state.hoveredGlassButton = null;
            this.state.glassButtonHoverSprings.delete(removed);
            this.state.glassSliderDragSprings.delete(removed);
            if (this.state.activeGridScroll?.node === removed) this.state.activeGridScroll = null;
            if (this.state.activeMenuScroll?.node === removed) this.state.activeMenuScroll = null;
            if (this.state.activeSlider === removed) {
                this.state.activeSlider = null;
                this.state.activeSliderPointerId = null;
            }
        });
    }

    controlCarousel(
        controllerId: string,
        action: 'previous' | 'next' | 'go-to',
        index?: number,
    ): void {
        let target: SceneNode | undefined;
        this.scene.traverse((node) => {
            if (node.type === 'carousel' && node.props._workerCarouselControllerId === controllerId)
                target = node;
        });
        if (!target) throw new Error(`Carousel controller ${controllerId} is not mounted.`);
        const current = number(target.props._activeIndex, 0);
        if (action === 'go-to' && index !== undefined) {
            changeCarousel(this.core, this.state, target, index);
        } else if (action === 'previous') {
            changeCarousel(this.core, this.state, target, current - 1);
        } else if (action === 'next') {
            changeCarousel(this.core, this.state, target, current + 1);
        } else {
            throw new TypeError('Carousel go-to command requires an index.');
        }
    }

    private refreshTableWindow(body: SceneNode): void {
        const key = body.parent?.props._tableStateKey;
        const build = typeof key === 'string' ? this.state.tableWindows.get(key) : undefined;
        if (!build) throw new Error('Missing table window for scrollable table body.');
        const scrollTop = number(body.props._scrollTop, 0);
        const children = build(scrollTop).map((child) => ({
            ...child,
            props: {
                ...child.props,
                _gridBaseY: number(child.props.y, 0),
                y: number(child.props.y, 0) - scrollTop,
            },
        }));
        const descriptions: TextControlDescription[] = [];
        const normalized = prepare(
            this.core,
            this.state,
            children,
            nodeTransform(body),
            true,
            String(body.props._gridStateKey),
            descriptions,
        );
        body.syncChildren(normalized, (node) => this.removeSceneNode(node));
        this.rebuildKeyIndex();
    }

    private refreshTableSelection(path: string, selected: readonly string[], all: boolean): void {
        const table = sceneNodesByType(this.scene, 'table').find(
            (node) => node.props._tableStateKey === path,
        );
        if (!table) throw new Error('Missing table for selection update.');
        const [header, body] = table.children;
        const selectAll = header.children.find((child) => child.props._rawKey === 'select-all');
        selectAll?.setProps({
            value: all ? ['__select_all__'] : [],
            ariaLabel: all ? 'Deselect all rows' : 'Select all rows',
        });
        const keys = new Set(selected);
        for (const row of body.children) {
            const checkbox = row.children.find((child) => child.props._rawKey === 'selection');
            const key = row.props._rawKey;
            if (checkbox && typeof key === 'string') {
                checkbox.setProps({ value: keys.has(key) ? [key] : [] });
            }
        }
    }

    private refreshPagination(path: string): void {
        const node = sceneNodesByType(this.scene, 'pagination').find(
            (item) => item.props._paginationStateKey === path,
        );
        const build = this.state.paginationWindows.get(path);
        if (!node || !build) throw new Error('Missing pagination for state update.');
        const children = build();
        const normalized = prepare(
            this.core,
            this.state,
            children,
            nodeTransform(node),
            true,
            path,
            [],
        );
        node.setProps({ _paginationWidth: paginationWidth(children) });
        node.syncChildren(normalized, (removed) => this.removeSceneNode(removed));
        this.rebuildKeyIndex();
    }

    private refreshVirtualGrid(grid: SceneNode): boolean {
        const key = String(grid.props._gridStateKey);
        const layout = this.state.virtualGridLayouts.get(key);
        if (!layout?.simpleContent) return false;
        const children = visibleGridChildren(
            layout,
            number(grid.props._scrollTop, 0),
            number(grid.props.height, 0),
            number(grid.props.cellHeight, DEFAULT_GRID_CELL_HEIGHT) + number(grid.props.gap, 0),
        );
        const descriptions: TextControlDescription[] = [];
        const normalized = prepare(
            this.core,
            this.state,
            children,
            nodeTransform(grid),
            true,
            key,
            descriptions,
        );
        grid.syncChildren(normalized, (node) => this.removeSceneNode(node));
        this.rebuildKeyIndex();
        return true;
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
        applyNodeTransform(node, patch);
        if (this.state.activeScrollViewKeys.size && containsTextControl(node))
            this.scrollViewTransformsDirty = true;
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
            if (override) applyNodeTransform(node, override);
        });
    }

    createFrameContext(deltaTime: number): CanvasFrameContext {
        return {
            deltaTime,
            renderStats: this.renderer.getLastRenderStats(),
            getNode: (key) => this.getNode(key),
            setNodeTransform: (key, transform) => this.setNodeTransform(key, transform),
            setNodeTransforms: (updates) => this.setNodeTransforms(updates),
            clearNodeTransform: (key) => this.clearNodeTransform(key),
            requestRender: () => this.requestRender(),
        };
    }

    render(): void {
        const stackChanged = this.updateStacks();
        const force = this.scrollViewTransformsDirty;
        this.scrollViewTransformsDirty = false;
        if (this.updateScrollViews(force) || stackChanged) this.syncAccessibility();
        if (this.state.activePopupKeys.size && updatePopupPositions(this.core)) {
            for (const mounted of this.state.textControls.values())
                mounted.layout = { ...mounted.layout, transform: nodeTransform(mounted.node) };
            updateTextControlVisibility(this.core, this.state);
            this.syncAccessibility();
        }
        this.renderer.render(this.context, this.scene);
    }

    private syncAccessibility(): void {
        this.updateStacks();
        this.updateScrollViews();
        if (this.state.activePopupKeys.size && updatePopupPositions(this.core)) {
            for (const mounted of this.state.textControls.values())
                mounted.layout = { ...mounted.layout, transform: nodeTransform(mounted.node) };
            updateTextControlVisibility(this.core, this.state);
        }
        const numberSteppersOnly =
            !this.accessibilityEnabled &&
            !this.core.inputBridge.requiresFunctionalControls &&
            this.core.inputBridge.requiresNumberStepperControls === true;
        if (
            this.accessibilityEnabled ||
            this.core.inputBridge.requiresFunctionalControls ||
            (numberSteppersOnly &&
                (this.state.numberInputs.size > 0 || this.hadNumberStepperControls))
        ) {
            const snapshot = accessibilitySnapshot(
                this.core,
                this.state,
                () => this.syncAccessibility(),
                !this.accessibilityEnabled,
                numberSteppersOnly,
            );
            this.core.inputBridge.syncAccessibility?.(snapshot);
            this.hadNumberStepperControls = numberSteppersOnly && snapshot.controls.length > 0;
        }
        if (
            this.core.inputBridge.syncPopupOverlays &&
            (this.state.activePopupKeys.size || this.hadPopupOverlays)
        ) {
            const overlays: Array<{
                x: number;
                y: number;
                width: number;
                height: number;
                layer: number;
            }> = [];
            sceneNodesByType(this.scene, 'popoverContent').forEach((node) => {
                if (node.props.visible === false) return;
                let ancestor = node.parent;
                while (ancestor) {
                    if (ancestor.props.visible === false) return;
                    ancestor = ancestor.parent;
                }
                overlays.push({
                    x: number(node.props._popupX, 0),
                    y: number(node.props._popupY, 0),
                    width: number(node.props.width, 0),
                    height: number(node.props.height, 0),
                    layer: number(node.props._popupLayer, 0),
                });
            });
            this.core.inputBridge.syncPopupOverlays(overlays, (type, event) => {
                if (type === 'leave') {
                    popupPointerLeave(this.core, this.state);
                    return;
                }
                const normalized: CanvasPointerEvent = {
                    currentTarget: this.context.canvas,
                    clientX: event.clientX,
                    clientY: event.clientY,
                    pointerId: event.pointerId,
                    pointerType: event.pointerType,
                    pressure: event.pressure,
                    isPrimary: event.isPrimary,
                    button: event.button,
                    buttons: event.buttons,
                    preventDefault: () => event.preventDefault(),
                };
                if (type === 'down') this.pointerDown(normalized);
                else if (type === 'move') this.pointerMove(normalized);
                else this.pointerUp(normalized, type === 'cancel');
            });
            this.hadPopupOverlays = overlays.length > 0;
        }
        this.accessibilityRevision = this.scene.revision;
    }

    private updateScrollViews(force = false): boolean {
        if (!this.state.activeScrollViewKeys.size) return false;
        const changed = updateScrollViews(this.scene, this.state);
        if (!changed && !force) return false;
        for (const mounted of this.state.textControls.values())
            mounted.layout = { ...mounted.layout, transform: nodeTransform(mounted.node) };
        updateTextControlVisibility(this.core, this.state);
        return true;
    }

    private updateStacks(): boolean {
        if (
            (!this.state.activeStackKeys.size && !this.state.activeFlexKeys.size) ||
            !layoutStacks(this.scene)
        )
            return false;
        for (const mounted of this.state.textControls.values())
            mounted.layout = { ...mounted.layout, transform: nodeTransform(mounted.node) };
        updateTextControlVisibility(this.core, this.state);
        return true;
    }

    requestRender(): void {
        this.renderer.invalidateGridCache();
        this.scene.markDirty();
    }

    setStaticCacheEnabled(enabled: boolean): void {
        if (this.staticCacheEnabled === enabled) return;
        this.staticCacheEnabled = enabled;
        this.renderer.setStaticCacheEnabled(enabled);
        this.scene.markDirty();
    }

    renderTo(context: CanvasRenderingContext2D, scaleX: number, scaleY: number): void {
        const stackChanged = this.updateStacks();
        const force = this.scrollViewTransformsDirty;
        this.scrollViewTransformsDirty = false;
        if (this.updateScrollViews(force) || stackChanged) this.syncAccessibility();
        if (this.state.activePopupKeys.size && updatePopupPositions(this.core)) {
            updateTextControlVisibility(this.core, this.state);
            this.syncAccessibility();
        }
        context.save();
        context.scale(scaleX, scaleY);
        this.renderer.render(context, this.scene, false);
        context.restore();
    }

    private advanceScrollAnimations(deltaTime: number): void {
        if (!this.state.scrollAnimations.size) return;
        this.scene.traverse((node) => {
            let key: string;
            let positions: Map<string, number>;
            let path: string;
            let maxScroll: number;
            if (node.type === 'menu') {
                path = String(node.props._menuStateKey);
                key = String(node.props._menuScrollRequestKey);
                positions = this.state.menuScrollPositions;
                maxScroll = menuMetrics(node.props as unknown as MenuDrawProps).maxScroll;
            } else if (node.type === 'grid' || node.type === 'scrollView') {
                path = String(node.props._gridStateKey);
                key =
                    node.type === 'scrollView' && node.props._tableVirtual === true
                        ? `table:${String(node.parent?.props._tableStateKey)}`
                        : `${node.type}:${path}`;
                positions =
                    node.type === 'scrollView'
                        ? this.state.scrollViewPositions
                        : this.state.gridScrollPositions;
                maxScroll = Math.max(
                    0,
                    number(node.props._gridContentHeight, 0) - number(node.props.height, 0),
                );
            } else return;
            const animation = this.state.scrollAnimations.get(key);
            if (!animation) return;
            animation.elapsed = Math.min(animation.duration, animation.elapsed + deltaTime);
            const progress = animation.elapsed / animation.duration;
            const from = Math.min(maxScroll, animation.from);
            const to = Math.min(maxScroll, animation.to);
            positions.set(path, from + (to - from) * progress);
            if (progress === 1 || from === to) this.state.scrollAnimations.delete(key);
        });
        this.reconcile();
    }

    start(afterRender?: () => void): void {
        if (this.running) return;
        this.running = true;
        const Observer = this.context.canvas.ownerDocument?.defaultView?.MutationObserver;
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
            this.advanceScrollAnimations(rawDelta);
            advanceCharacters(this.scene, this.state, deltaTime);
            advanceGlassButtonHover(this.state, deltaTime);
            advanceGlassTabs(this.core, this.state, deltaTime);
            advanceGlassSwitches(this.core, this.state, deltaTime);
            if (advanceCarousels(this.core, this.state, time)) this.syncAccessibility();
            advanceVideos(this.core, this.state);
            this.core.onFrame?.(time, this.createFrameContext(deltaTime));
            if (this.scene.dirty) {
                this.render();
                afterRender?.();
            }
            if (this.running) this.animationFrame = this.requestFrame(frame);
        };
        this.animationFrame = this.requestFrame(frame);
    }

    pointerDown(event: CanvasPointerEvent): void {
        if (this.state.activePopupKeys.size)
            popupPointerDown(
                this.core,
                this.state,
                event.currentTarget,
                event.clientX,
                event.clientY,
            );
        pointerDown(this.core, this.state, event);
        if (this.scene.revision !== this.accessibilityRevision) this.syncAccessibility();
    }

    isScrollbarDragging(pointerId: number): boolean {
        return this.state.activeGridScroll?.pointerId === pointerId;
    }

    isCoalesciblePointerDrag(pointerId: number): boolean {
        return (
            this.isScrollbarDragging(pointerId) ||
            this.isSliderDragging(pointerId) ||
            this.isGlassTabsDragging(pointerId)
        );
    }

    isSliderDragging(pointerId: number): boolean {
        return this.state.activeSlider !== null && this.state.activeSliderPointerId === pointerId;
    }

    isGlassTabsDragging(pointerId: number): boolean {
        return this.state.activeGlassTabs?.pointerId === pointerId;
    }

    pointerMove(event: CanvasPointerEvent): void {
        if (this.state.activePopupKeys.size && event.pointerType !== 'touch')
            popupPointerMove(
                this.core,
                this.state,
                event.currentTarget,
                event.clientX,
                event.clientY,
            );
        pointerMove(this.core, this.state, event);
        if (
            this.scene.revision !== this.accessibilityRevision &&
            (this.state.activeSlider ||
                this.state.activeGridScroll ||
                this.state.activeDropdownScroll)
        )
            this.syncAccessibility();
    }

    pointerLeave(pointerType: string): void {
        if (this.state.activePopupKeys.size && pointerType !== 'touch')
            popupPointerLeave(this.core, this.state);
        pointerLeave(this.state, pointerType);
    }

    handlePopupPointerDown(event: CanvasPointerEvent): void {
        if (!this.state.activePopupKeys.size) return;
        popupPointerDown(this.core, this.state, event.currentTarget, event.clientX, event.clientY);
        if (this.scene.revision !== this.accessibilityRevision) this.syncAccessibility();
    }

    handlePopupPointerMove(event: CanvasPointerEvent): void {
        if (!this.state.activePopupKeys.size || event.pointerType === 'touch') return;
        popupPointerMove(this.core, this.state, event.currentTarget, event.clientX, event.clientY);
        if (this.scene.revision !== this.accessibilityRevision) this.syncAccessibility();
    }

    handlePopupPointerLeave(): void {
        if (this.state.activePopupKeys.size) popupPointerLeave(this.core, this.state);
    }

    handlePopupOutsideClick(): void {
        if (!this.state.activePopupKeys.size) return;
        closePopups(this.core, this.state);
        if (this.scene.revision !== this.accessibilityRevision) this.syncAccessibility();
    }

    handlePopupKeyDown(
        event: Pick<KeyboardEvent, 'key' | 'preventDefault' | 'stopPropagation'>,
    ): void {
        this.handleDocumentKeyDown(event);
    }

    pointerUp(event: CanvasPointerEvent, cancelled = false): void {
        pointerUp(this.core, this.state, event, cancelled);
        if (this.scene.revision !== this.accessibilityRevision) this.syncAccessibility();
    }

    wheel(event: CanvasWheelEvent): void {
        wheel(this.core, this.state, event);
        if (this.scene.revision !== this.accessibilityRevision) this.syncAccessibility();
    }

    pointerHitTest(event: CanvasPointerEvent) {
        return findHit(this.core, event.currentTarget, event.clientX, event.clientY);
    }

    pointerHitsControl(event: CanvasPointerEvent): boolean {
        return Boolean(
            findGridScrollbarHit(this.core, event.currentTarget, event.clientX, event.clientY) ||
            findCarouselControlHit(this.core, event.currentTarget, event.clientX, event.clientY),
        );
    }

    pointerLocalPoint(event: CanvasPointerEvent, node: SceneNode) {
        return localPoint(this.core, event.currentTarget, event.clientX, event.clientY, node);
    }

    scrollNodeAt(event: CanvasWheelEvent, target: SceneNode): void {
        scrollNodeAt(this.core, this.state, event, target);
        if (this.scene.revision !== this.accessibilityRevision) this.syncAccessibility();
    }

    stepCarousel(node: SceneNode, direction: -1 | 1): void {
        if (node.type !== 'carousel' || !isDescendantOf(node, this.scene))
            throw new Error('Carousel is not mounted in this engine.');
        changeCarousel(this.core, this.state, node, number(node.props._activeIndex, 0) + direction);
        if (this.scene.revision !== this.accessibilityRevision) this.syncAccessibility();
    }

    destroy(): void {
        this.running = false;
        if (this.animationFrame !== null) this.cancelFrame(this.animationFrame);
        this.animationFrame = null;
        this.themeObserver?.disconnect();
        this.themeObserver = null;
        this.setPopupListeners(false);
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
        this.state.scrollViewPositions.clear();
        this.state.requestedScrollPositions.clear();
        this.state.scrollAnimations.clear();
        this.state.activeRequestedScrollKeys.clear();
        this.state.tableSelections.clear();
        this.state.tableWindows.clear();
        this.state.activeTableKeys.clear();
        this.state.paginationStates.clear();
        this.state.paginationWindows.clear();
        this.state.activePaginationKeys.clear();
        this.state.counterValues.clear();
        this.state.activeCounterKeys.clear();
        this.state.activeScrollViewKeys.clear();
        this.state.activeStackKeys.clear();
        this.state.activeFlexKeys.clear();
        this.state.popupOpen.clear();
        this.state.activePopupKeys.clear();
        this.state.popupCloseTimers.forEach((timer) => clearTimeout(timer));
        this.state.popupCloseTimers.clear();
        this.state.popupFocus.clear();
        this.state.hoveredPopups.clear();
        this.state.virtualGridLayouts.clear();
        this.state.activeVirtualGridKeys.clear();
        this.state.forms.forEach(disposeForm);
        this.state.forms.clear();
        this.state.keyedNodes.clear();
        this.state.nodeTransformOverrides.clear();
        this.tree = [];
        this.scrollViewTransformsDirty = false;
        this.state.pointerSequences.clear();
        this.state.activeSlider = null;
        this.state.activeButton = null;
        this.state.activeGridScroll = null;
        this.state.activeMenuScroll = null;
        this.state.activeDropdownScroll = null;
        this.state.hoveredDropdown = null;
        this.state.activeVideo = null;
        this.state.hoveredVideo = null;
        this.core.inputBridge.destroy();
    }

    private readonly handleDocumentPointerDown = (event: PointerEvent): void => {
        if (!this.state.activePopupKeys.size) return;
        const canvas = this.context.canvas;
        if (event.target === canvas) return;
        if (event.target instanceof Element && event.target.closest('[data-canvas-ui-popup-cover]'))
            return;
        if (event.target instanceof Node && canvas.parentElement?.contains(event.target))
            popupPointerDown(this.core, this.state, canvas, event.clientX, event.clientY);
        else closePopups(this.core, this.state);
    };

    private updatePopupListeners(): void {
        this.setPopupListeners(this.state.activePopupKeys.size > 0);
    }

    private setPopupListeners(enabled: boolean): void {
        if (this.listeningForPopups === enabled) return;
        const document = this.context.canvas.ownerDocument;
        if (document) {
            if (enabled) {
                document.addEventListener?.('pointerdown', this.handleDocumentPointerDown, true);
                document.addEventListener?.('pointermove', this.handleDocumentPointerMove, true);
                document.addEventListener?.('keydown', this.handleDocumentKeyDown, true);
            } else {
                document.removeEventListener?.('pointerdown', this.handleDocumentPointerDown, true);
                document.removeEventListener?.('pointermove', this.handleDocumentPointerMove, true);
                document.removeEventListener?.('keydown', this.handleDocumentKeyDown, true);
            }
        }
        this.listeningForPopups = enabled;
    }

    private readonly handleDocumentPointerMove = (event: PointerEvent): void => {
        if (!this.state.activePopupKeys.size || event.pointerType === 'touch') return;
        const canvas = this.context.canvas;
        if (event.target === canvas) return;
        if (event.target instanceof Element && event.target.closest('[data-canvas-ui-popup-cover]'))
            return;
        if (event.target instanceof Node && canvas.parentElement?.contains(event.target))
            popupPointerMove(this.core, this.state, canvas, event.clientX, event.clientY);
        else popupPointerLeave(this.core, this.state);
    };

    private readonly handleDocumentKeyDown = (
        event: Pick<KeyboardEvent, 'key' | 'preventDefault' | 'stopPropagation'>,
    ): void => {
        if (event.key !== 'Escape' || !this.state.activePopupKeys.size) return;
        const focusedLayer = this.core.inputBridge.focusedPopupLayer?.();
        let trigger: SceneNode | null = null;
        if (focusedLayer !== undefined) {
            this.scene.traverse((node) => {
                if (node.type === 'popoverContent' && node.props._popupLayer === focusedLayer)
                    trigger = node.parent?.children[0] ?? null;
            });
        }
        if (!closePopups(this.core, this.state)) return;
        event.preventDefault();
        event.stopPropagation();
        if (trigger && this.core.inputBridge.focusControl) {
            const candidates: SceneNode[] = [];
            (trigger as SceneNode).traverse((node) => candidates.push(node));
            this.state.restoringPopupFocus = true;
            try {
                for (const candidate of candidates) {
                    const inputId = candidate.props._canvasInputId;
                    const id = typeof inputId === 'string' ? inputId : accessibilityId(candidate);
                    if (this.core.inputBridge.focusControl(id)) break;
                }
            } finally {
                this.state.restoringPopupFocus = false;
            }
        }
    };
}
