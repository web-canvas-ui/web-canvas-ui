import { CanvasEngine } from '../engine';
import { nodeTransform } from '../engine/transform';
import { createFormController } from '../components/Form/controller';
import type { FormController, FormValue } from '../components/Form/controller';
import { number, resolveMediaObjectPosition, setWorkerThemeColors } from '../components/draw-utils';
import { createHitSnapshot } from '../engine/hit-test';
import type { CanvasEventTarget, CanvasPointerEvent, CanvasWheelEvent, VNode } from '../types';
import { WorkerInputBridge } from './input-bridge';
import { getCanvasImageError } from '../image-assets';
import {
    activeDialog,
    hasVisibleAncestors,
    isDescendantOf,
    textControlLayout,
} from '../engine/nodes';
import { sceneNodesByType, type SceneNode } from '../scene';
import { createWebTouch } from '../web/touch';
import type {
    CustomHitDescriptor,
    WorkerCallbackReference,
    WorkerFormControllerReference,
    WorkerPointer,
    WorkerRequest,
    WorkerResponse,
    WorkerVNode,
    WorkerMediaLayout,
} from './protocol';

interface WorkerScope {
    onmessage: ((event: MessageEvent<WorkerRequest>) => void) | null;
    postMessage(message: WorkerResponse, transfer?: Transferable[]): void;
}

interface PendingCallback {
    resolve: (value: unknown) => void;
    reject: (error: Error) => void;
}

const scope = self as unknown as WorkerScope;
const pendingCallbacks = new Map<number, PendingCallback>();
const formControllers = new Map<string, FormController>();
const activeFormControllerIds = new Set<string>();
const virtualGridCache = new Map<number, VNode>();
const pointerCaptures = new Set<number>();
let captureGestureId: number | undefined;
const hitResults = new Map<number, boolean>();
const inputBridge = new WorkerInputBridge((message) => scope.postMessage(message));
let engine: CanvasEngine | null = null;
let touchEnabled = false;
let webTouch: ReturnType<typeof createWebTouch> | null = null;
const webTouchPointers = new Set<number>();
let surface: OffscreenCanvas | null = null;
let nextCallbackRequestId = 1;
let canvasTarget: CanvasEventTarget | null = null;
let canvasWidth = 0;
let canvasHeight = 0;
let pixelRatio = 1;
let postedHitSnapshotRevision = -1;
let componentGuidesEnabled = false;
const mediaIds = new WeakMap<SceneNode, string>();
const mediaNodes = new Map<string, SceneNode>();
let nextMediaId = 1;
let postedMediaLayout = '';

function sendError(error: unknown): void {
    scope.postMessage({
        type: 'error',
        message: error instanceof Error ? error.message : String(error),
    });
}

function callMain(callbackId: number, args: unknown[]): Promise<unknown> {
    const requestId = nextCallbackRequestId++;
    scope.postMessage({ type: 'callback', requestId, callbackId, args });
    return new Promise((resolve, reject) => {
        pendingCallbacks.set(requestId, { resolve, reject });
    });
}

function decodeValue(value: unknown): unknown {
    if (typeof value !== 'object' || value === null) return value;
    if (
        value instanceof Date ||
        value instanceof RegExp ||
        value instanceof Blob ||
        (typeof ImageBitmap !== 'undefined' && value instanceof ImageBitmap)
    )
        return value;
    if (Object.hasOwn(value, '__canvasWorkerPlainObject')) {
        const plain = (value as { __canvasWorkerPlainObject: Record<string, unknown> })
            .__canvasWorkerPlainObject;
        return Object.fromEntries(
            Object.entries(plain).map(([key, item]) => [key, decodeValue(item)]),
        );
    }
    if (Object.hasOwn(value, '__canvasWorkerFormController')) {
        const id = (value as WorkerFormControllerReference).__canvasWorkerFormController;
        activeFormControllerIds.add(id);
        let controller = formControllers.get(id);
        if (!controller) {
            controller = createFormController();
            formControllers.set(id, controller);
        }
        return controller;
    }
    if (Object.hasOwn(value, '__canvasWorkerCallback')) {
        const marker = value as WorkerCallbackReference;
        if (marker.kind === 'custom-hit-test') {
            return () => hitResults.get(marker.__canvasWorkerCallback) === true;
        }
        return (...args: unknown[]) => callMain(marker.__canvasWorkerCallback, args);
    }
    if (Array.isArray(value)) return value.map(decodeValue);
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, decodeValue(item)]));
}

function decodeTree(tree: WorkerVNode[]): VNode[] {
    activeFormControllerIds.clear();
    const nextGridCache = new Map<number, VNode>();
    const decodeNodes = (nodes: WorkerVNode[]): VNode[] =>
        nodes.map((node) => {
            if (node.type === 'grid-reference') {
                const cached = virtualGridCache.get(node.gridCacheId);
                if (!cached) throw new Error(`Unknown Worker Grid cache ${node.gridCacheId}.`);
                nextGridCache.set(node.gridCacheId, cached);
                return cached;
            }
            const decoded: VNode = {
                type: node.type,
                key: node.key,
                props: decodeValue(node.props) as Record<string, unknown>,
                children: decodeNodes(node.children),
            };
            if (node.gridCacheId !== undefined) nextGridCache.set(node.gridCacheId, decoded);
            return decoded;
        });
    const decoded = decodeNodes(tree);
    virtualGridCache.clear();
    for (const [id, grid] of nextGridCache) virtualGridCache.set(id, grid);
    for (const id of formControllers.keys()) {
        if (!activeFormControllerIds.has(id)) formControllers.delete(id);
    }
    return decoded;
}

function createCanvasTarget(width: number, height: number, ratio: number): CanvasEventTarget {
    const target: CanvasEventTarget = {
        width: Math.round(width * ratio),
        height: Math.round(height * ratio),
        getBoundingClientRect: () => ({ left: 0, top: 0, width, height }),
        setPointerCapture(pointerId) {
            pointerCaptures.add(pointerId);
            scope.postMessage({
                type: 'bridge',
                method: 'pointer-capture',
                pointerId,
                captureGestureId,
                captured: true,
            });
        },
        hasPointerCapture(pointerId) {
            return pointerCaptures.has(pointerId);
        },
        releasePointerCapture(pointerId) {
            pointerCaptures.delete(pointerId);
            scope.postMessage({
                type: 'bridge',
                method: 'pointer-capture',
                pointerId,
                captureGestureId,
                captured: false,
            });
        },
    };
    return target;
}

function pointerEvent(pointer: WorkerPointer, touchDragEnabled?: boolean): CanvasPointerEvent {
    if (!canvasTarget) throw new Error('Worker Canvas target is not initialized.');
    return {
        currentTarget: canvasTarget,
        clientX: pointer.x,
        clientY: pointer.y,
        pointerId: pointer.pointerId,
        pointerType: pointer.pointerType,
        touchDragEnabled,
        pressure: pointer.pressure,
        isPrimary: pointer.isPrimary,
        button: pointer.button,
        buttons: pointer.buttons,
        preventDefault: () => {},
    };
}

function updateHitResults(pointer: WorkerPointer): void {
    hitResults.clear();
    for (const [id, value] of Object.entries(pointer.customHitResults)) {
        hitResults.set(Number(id), value);
    }
}

function postHitDescriptors(): void {
    if (!engine) return;
    const descriptors: CustomHitDescriptor[] = [];
    const modal = activeDialog(engine.scene);
    let scrollId = -1;
    engine.scene.traverse((node) => {
        if (node.type === 'customDraw' && typeof node.props._workerHitTestId === 'number') {
            descriptors.push({
                callbackId: node.props._workerHitTestId,
                transform: nodeTransform(node),
                width: Number(node.props.width ?? 0),
                height: Number(node.props.height ?? 0),
            });
        }
        if (
            node.type === 'scrollView' ||
            (node.type === 'grid' && typeof node.props.height === 'number')
        ) {
            if (!hasVisibleAncestors(node) || (modal && !isDescendantOf(node, modal))) return;
            const clips: NonNullable<CustomHitDescriptor['clips']> = [];
            for (let parent = node.parent; parent; parent = parent.parent) {
                if (parent.type === 'dialog') {
                    if (parent !== modal || parent.props.open !== true) return;
                    break;
                }
                if (
                    parent.type === 'popoverContent' ||
                    parent.type === 'scrollView' ||
                    parent.type === 'carousel' ||
                    (parent.type === 'grid' && typeof parent.props.height === 'number')
                ) {
                    clips.push({
                        transform: nodeTransform(parent),
                        width:
                            parent.type === 'grid' || parent.type === 'scrollView'
                                ? number(parent.props._gridWidth, number(parent.props.width, 0))
                                : number(parent.props.width, parent.type === 'carousel' ? 300 : 0),
                        height: number(parent.props.height, parent.type === 'carousel' ? 180 : 0),
                    });
                    if (parent.type === 'popoverContent') break;
                }
            }
            descriptors.push({
                callbackId: scrollId--,
                transform: nodeTransform(node),
                width: Number(node.props._gridWidth ?? node.props.width ?? 0),
                height: Number(node.props.height ?? 0),
                clips,
                ...(node.type === 'scrollView'
                    ? {
                          scrollTop: number(node.props._scrollTop, 0),
                          maxScroll: Math.max(
                              0,
                              number(node.props._gridContentHeight, 0) -
                                  number(node.props.height, 0),
                          ),
                      }
                    : {}),
            });
        }
    });
    scope.postMessage({ type: 'custom-hit-descriptors', descriptors });
}

function postFormStates(): void {
    if (!engine) return;
    for (const id of activeFormControllerIds) {
        const controller = formControllers.get(id);
        if (!controller) continue;
        scope.postMessage({
            type: 'form-state',
            id,
            values: controller.getValues(),
        });
    }
}

function postHitSnapshot(): void {
    if (!engine || engine.scene.hitRevision === postedHitSnapshotRevision) return;
    const snapshot = createHitSnapshot(engine.scene, componentGuidesEnabled, touchEnabled);
    postedHitSnapshotRevision = snapshot.revision;
    scope.postMessage({ type: 'hit-snapshot', snapshot });
}

function postMediaLayout(): void {
    if (!engine) return;
    const items: WorkerMediaLayout[] = [];
    mediaNodes.clear();
    const modal = activeDialog(engine.scene);
    for (const node of sceneNodesByType(engine.scene, 'image', 'video')) {
        const src = node.props.src;
        if (typeof src !== 'string' || !src) continue;
        if (node.type !== 'video' && (node.type !== 'image' || !getCanvasImageError(src))) continue;
        let id = node.type === 'video' ? node.props._workerVideoId : mediaIds.get(node);
        if (node.type === 'image' && typeof id !== 'string') {
            const imageId = `canvas-ui-image-${nextMediaId++}`;
            mediaIds.set(node, imageId);
            id = imageId;
        }
        if (typeof id !== 'string') continue;
        const video = node.props._videoElement;
        const width = number(
            node.props.width,
            typeof video === 'object' && video !== null && 'videoWidth' in video
                ? number(video.videoWidth, 0)
                : 0,
        );
        const height = number(
            node.props.height,
            typeof video === 'object' && video !== null && 'videoHeight' in video
                ? number(video.videoHeight, 0)
                : 0,
        );
        const layout = textControlLayout(
            node,
            { width, height, transform: nodeTransform(node), visible: true },
            modal,
            true,
        );
        let opacity = 1;
        for (let ancestor: SceneNode | null = node; ancestor; ancestor = ancestor.parent) {
            if (ancestor.props.disabled === true) opacity *= 0.5;
        }
        const fit = node.props.objectFit;
        const objectFit =
            fit === 'cover' || fit === 'fill' || fit === 'none' || fit === 'scale-down'
                ? fit
                : 'contain';
        const carouselControls: NonNullable<WorkerMediaLayout['carouselControls']> = [];
        for (let ancestor = node.parent; ancestor; ancestor = ancestor.parent) {
            if (ancestor.type !== 'carousel') continue;
            const props = ancestor.props;
            carouselControls.push({
                transform: nodeTransform(ancestor),
                props: {
                    width: number(props.width, 300),
                    height: number(props.height, 180),
                    _activeIndex: number(props._activeIndex, 0),
                    _itemCount: number(props._itemCount, 0),
                    showArrows: props.showArrows !== false,
                    showDots: props.showDots !== false,
                    arrowColor: typeof props.arrowColor === 'string' ? props.arrowColor : undefined,
                    dotColor: typeof props.dotColor === 'string' ? props.dotColor : undefined,
                    activeDotColor:
                        typeof props.activeDotColor === 'string' ? props.activeDotColor : undefined,
                },
            });
        }
        items.push({
            id,
            type: node.type,
            src,
            layout,
            objectFit,
            objectPosition: resolveMediaObjectPosition(node.props.objectPosition),
            opacity,
            carouselControls,
            controlsVisible:
                node.type === 'video' &&
                node.props.controls === true &&
                (node.props.controlsOnHover !== true || node.props._videoControlsVisible === true),
        });
        mediaNodes.set(id, node);
    }
    const serialized = JSON.stringify(items);
    if (serialized !== postedMediaLayout) {
        postedMediaLayout = serialized;
        scope.postMessage({ type: 'media-layout', items });
    }
}

function initialize(request: Extract<WorkerRequest, { type: 'init' }>): void {
    touchEnabled = request.touchEnabled === true;
    canvasWidth = request.width;
    canvasHeight = request.height;
    pixelRatio = request.pixelRatio;
    componentGuidesEnabled = request.showComponentBounds === true;
    surface = request.canvas;
    const context = surface.getContext('2d', {
        alpha: true,
        desynchronized: true,
        willReadFrequently: false,
        colorSpace: 'srgb',
    });
    if (!context) throw new Error('Worker Canvas 2D context is not available.');
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    canvasTarget = createCanvasTarget(canvasWidth, canvasHeight, pixelRatio);
    engine = new CanvasEngine(
        context as unknown as CanvasRenderingContext2D,
        inputBridge,
        (time, frameContext) => {
            scope.postMessage({
                type: 'frame',
                time,
                deltaTime: frameContext.deltaTime,
                renderStats: frameContext.renderStats,
            });
        },
        pixelRatio,
        (event) => scope.postMessage({ type: 'event', event }),
        request.accessibility === true,
    );
    engine.setReducedMotion(request.reducedMotion === true);
    engine.update(decodeTree(request.tree));
    postHitDescriptors();
    postFormStates();
    postHitSnapshot();
    postMediaLayout();
    let readyPosted = false;
    engine.start(() => {
        if (!engine || !surface) return;
        inputBridge.afterRender();
        postHitDescriptors();
        postHitSnapshot();
        postMediaLayout();
        if (!readyPosted) {
            readyPosted = true;
            scope.postMessage({ type: 'ready' });
        }
    });
}

function handlePointer(
    action: 'down' | 'move' | 'up' | 'cancel' | 'leave',
    pointer: WorkerPointer,
): void {
    if (!engine) return;
    updateHitResults(pointer);
    const dragEnabled =
        pointer.pointerType === 'touch'
            ? action === 'down'
                ? touchEnabled
                : webTouchPointers.has(pointer.pointerId)
            : undefined;
    if (action === 'leave') engine.pointerLeave(pointer.pointerType ?? '');
    else if (
        pointer.pointerType === 'touch' &&
        ((action === 'down' && touchEnabled) || webTouchPointers.has(pointer.pointerId))
    ) {
        if (action === 'down') {
            webTouch ??= createWebTouch(engine);
            webTouchPointers.add(pointer.pointerId);
            webTouch.down(pointerEvent(pointer, dragEnabled));
        } else if (action === 'move') webTouch?.move(pointerEvent(pointer, dragEnabled));
        else {
            webTouch?.up(pointerEvent(pointer, dragEnabled), action === 'cancel');
            webTouchPointers.delete(pointer.pointerId);
        }
    } else if (action === 'down') engine.pointerDown(pointerEvent(pointer, dragEnabled));
    else if (action === 'move') engine.pointerMove(pointerEvent(pointer, dragEnabled));
    else engine.pointerUp(pointerEvent(pointer, dragEnabled), action === 'cancel');
}

function handlePopupEvent(
    action: 'down' | 'move' | 'leave' | 'outside-down' | 'escape',
    pointer?: WorkerPointer,
): void {
    if (!engine) return;
    if (action === 'escape') {
        engine.handlePopupKeyDown({
            key: 'Escape',
            preventDefault: () => {},
            stopPropagation: () => {},
        });
    } else if (action === 'outside-down') engine.handlePopupOutsideClick();
    else if (action === 'leave') engine.handlePopupPointerLeave();
    else if (pointer) {
        updateHitResults(pointer);
        const event = pointerEvent(pointer);
        if (action === 'down') engine.handlePopupPointerDown(event);
        else engine.handlePopupPointerMove(event);
    }
}

function dispose(): void {
    webTouch?.clear();
    webTouch = null;
    webTouchPointers.clear();
    touchEnabled = false;
    engine?.destroy();
    engine = null;
    inputBridge.destroy();
    pointerCaptures.clear();
    hitResults.clear();
    formControllers.clear();
    activeFormControllerIds.clear();
    virtualGridCache.clear();
    for (const callback of pendingCallbacks.values())
        callback.reject(new Error('Canvas Worker was disposed.'));
    pendingCallbacks.clear();
    surface = null;
    canvasTarget = null;
    mediaNodes.clear();
    postedMediaLayout = '';
}

scope.onmessage = ({ data }) => {
    try {
        if (data.type === 'init') initialize(data);
        else if (!engine && data.type !== 'dispose') return;
        else if (data.type === 'motion-preference') engine?.setReducedMotion(data.reduced);
        else if (data.type === 'set-accessibility') engine?.setAccessibilityEnabled(data.enabled);
        else if (data.type === 'set-touch-enabled') {
            if (touchEnabled !== data.enabled) {
                touchEnabled = data.enabled;
                postedHitSnapshotRevision = -1;
                postHitSnapshot();
            }
        } else if (data.type === 'resize') {
            if (!surface || !engine) return;
            canvasWidth = data.width;
            canvasHeight = data.height;
            pixelRatio = data.pixelRatio;
            surface.width = Math.round(canvasWidth * pixelRatio);
            surface.height = Math.round(canvasHeight * pixelRatio);
            const context = surface.getContext('2d');
            if (!context) throw new Error('Worker Canvas 2D context is not available.');
            context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
            canvasTarget = createCanvasTarget(canvasWidth, canvasHeight, pixelRatio);
            engine.setPixelRatio(pixelRatio);
            postedHitSnapshotRevision = -1;
            engine.requestRender();
        } else if (data.type === 'update') {
            try {
                engine?.update(decodeTree(data.tree));
                postHitDescriptors();
                postFormStates();
                postHitSnapshot();
                postMediaLayout();
            } finally {
                if (data.refreshId !== undefined)
                    scope.postMessage({ type: 'refresh-complete', id: data.refreshId });
            }
        } else if (data.type === 'pointer') {
            captureGestureId = data.event.captureGestureId;
            try {
                handlePointer(data.action, data.event);
            } finally {
                captureGestureId = undefined;
                if (data.gestureId !== undefined && data.action === 'down') {
                    scope.postMessage({
                        type: 'pointer-down-result',
                        gestureId: data.gestureId,
                        pointerId: data.event.pointerId,
                        coalescible:
                            webTouch?.hasPending(data.event.pointerId) === true ||
                            (engine?.isCoalesciblePointerDrag(data.event.pointerId) ?? false),
                    });
                } else if (data.gestureId !== undefined && data.action === 'move') {
                    const response: WorkerResponse = {
                        type: 'pointer-move-result',
                        gestureId: data.gestureId,
                        pointerId: data.event.pointerId,
                    };
                    if (engine?.isGlassTabsDragging(data.event.pointerId))
                        requestAnimationFrame(() => scope.postMessage(response));
                    else scope.postMessage(response);
                }
            }
        } else if (data.type === 'popup-event') handlePopupEvent(data.action, data.event);
        else if (data.type === 'wheel') {
            if (!engine || !canvasTarget) return;
            const event: CanvasWheelEvent = {
                currentTarget: canvasTarget,
                clientX: data.x,
                clientY: data.y,
                deltaY: data.deltaY,
                preventDefault: () => {},
            };
            engine.wheel(event);
            postHitDescriptors();
        } else if (data.type === 'callback-result') {
            const callback = pendingCallbacks.get(data.requestId);
            if (!callback) return;
            pendingCallbacks.delete(data.requestId);
            if (data.error) callback.reject(new Error(data.error));
            else callback.resolve(data.value);
            void Promise.resolve().then(postFormStates);
        } else if (data.type === 'bridge-event') {
            inputBridge.handleEvent(data.id, data.event, data.value, data.revision);
        } else if (data.type === 'file-result') {
            inputBridge.handleFileResult(data.requestId, data.files);
        } else if (data.type === 'video-state') {
            inputBridge.handleVideoState(data.id, data.state);
        } else if (data.type === 'video-frame') {
            inputBridge.handleVideoFrame(data.id, data.frame, data.state);
        } else if (data.type === 'image-fallback-error') {
            const node = mediaNodes.get(data.id);
            if (node?.type === 'image' && node.props.src === data.src) {
                const error = new Error(`Canvas image failed to load: ${data.src}`);
                if (typeof node.props.onError === 'function') node.props.onError(error);
                else console.error('[canvas-ui] Image failed to load:', error);
            }
        } else if (data.type === 'set-static-cache') engine?.setStaticCacheEnabled(data.enabled);
        else if (data.type === 'set-component-guides') {
            componentGuidesEnabled = data.enabled;
            postedHitSnapshotRevision = -1;
            postHitSnapshot();
        } else if (data.type === 'request-render') engine?.requestRender();
        else if (data.type === 'carousel-command')
            engine?.controlCarousel(data.id, data.action, data.index);
        else if (data.type === 'set-transform') engine?.setNodeTransform(data.key, data.transform);
        else if (data.type === 'set-transforms') engine?.setNodeTransforms(data.updates);
        else if (data.type === 'clear-transform') engine?.clearNodeTransform(data.key);
        else if (data.type === 'form-set-field') {
            const controller = formControllers.get(data.id);
            controller?.setFieldValue(data.name, data.value as FormValue);
        } else if (data.type === 'set-theme-colors') {
            setWorkerThemeColors(data.colors);
            engine?.requestRender();
        } else if (data.type === 'dispose') dispose();
        postFormStates();
    } catch (error) {
        sendError(error);
    }
};
