import { CanvasEngine } from '../engine';
import { nodeTransform } from '../engine/transform';
import { createFormController } from '../components/Form/form';
import type { FormController, FormValue } from '../components/Form/form';
import { setWorkerThemeColors } from '../components/draw-utils';
import { createHitSnapshot } from '../engine/hit-test';
import type { CanvasEventTarget, CanvasPointerEvent, CanvasWheelEvent, VNode } from '../types';
import { WorkerInputBridge } from './input-bridge';
import type {
    CustomHitDescriptor,
    WorkerCallbackReference,
    WorkerFormControllerReference,
    WorkerPointer,
    WorkerRequest,
    WorkerResponse,
    WorkerVNode,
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
const pointerCaptures = new Set<number>();
const hitResults = new Map<number, boolean>();
const inputBridge = new WorkerInputBridge((message) => scope.postMessage(message));
let engine: CanvasEngine | null = null;
let surface: OffscreenCanvas | null = null;
let nextCallbackRequestId = 1;
let canvasTarget: CanvasEventTarget | null = null;
let canvasWidth = 0;
let canvasHeight = 0;
let pixelRatio = 1;
let postedHitSnapshotRevision = -1;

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
    if ('__canvasWorkerFormController' in value) {
        const id = (value as WorkerFormControllerReference).__canvasWorkerFormController;
        activeFormControllerIds.add(id);
        let controller = formControllers.get(id);
        if (!controller) {
            controller = createFormController();
            formControllers.set(id, controller);
        }
        return controller;
    }
    if ('__canvasWorkerCallback' in value) {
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
    const decodeNodes = (nodes: WorkerVNode[]): VNode[] =>
        nodes.map((node) => ({
            type: node.type,
            key: node.key,
            props: decodeValue(node.props) as Record<string, unknown>,
            children: decodeNodes(node.children),
        }));
    const decoded = decodeNodes(tree);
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
                captured: false,
            });
        },
    };
    return target;
}

function pointerEvent(pointer: WorkerPointer): CanvasPointerEvent {
    if (!canvasTarget) throw new Error('Worker Canvas target is not initialized.');
    return {
        currentTarget: canvasTarget,
        clientX: pointer.x,
        clientY: pointer.y,
        pointerId: pointer.pointerId,
        pointerType: pointer.pointerType,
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
    let scrollId = -1;
    engine.scene.traverse((node) => {
        const transform = nodeTransform(node);
        if (node.type === 'customDraw' && typeof node.props._workerHitTestId === 'number') {
            descriptors.push({
                callbackId: node.props._workerHitTestId,
                transform,
                width: Number(node.props.width ?? 0),
                height: Number(node.props.height ?? 0),
            });
        }
        if (
            node.type === 'scrollView' ||
            (node.type === 'grid' && typeof node.props.height === 'number')
        ) {
            descriptors.push({
                callbackId: scrollId--,
                transform,
                width: Number(node.props._gridWidth ?? node.props.width ?? 0),
                height: Number(node.props.height ?? 0),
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
    const snapshot = createHitSnapshot(engine.scene);
    postedHitSnapshotRevision = snapshot.revision;
    scope.postMessage({ type: 'hit-snapshot', snapshot });
}

function initialize(request: Extract<WorkerRequest, { type: 'init' }>): void {
    if (typeof OffscreenCanvas === 'undefined')
        throw new Error('OffscreenCanvas is not supported in this browser.');
    canvasWidth = request.width;
    canvasHeight = request.height;
    pixelRatio = request.pixelRatio;
    surface = new OffscreenCanvas(
        Math.round(canvasWidth * pixelRatio),
        Math.round(canvasHeight * pixelRatio),
    );
    const context = surface.getContext('2d');
    if (!context) throw new Error('Worker Canvas 2D context is not available.');
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    canvasTarget = createCanvasTarget(canvasWidth, canvasHeight, pixelRatio);
    engine = new CanvasEngine(
        context as unknown as CanvasRenderingContext2D,
        inputBridge,
        (time, frameContext) => {
            scope.postMessage({ type: 'frame', time, deltaTime: frameContext.deltaTime });
        },
        pixelRatio,
        (event) => scope.postMessage({ type: 'event', event }),
    );
    engine.update(decodeTree(request.tree));
    postHitDescriptors();
    postFormStates();
    postHitSnapshot();
    engine.start(() => {
        if (!engine || !surface) return;
        inputBridge.afterRender();
        const bitmap = surface.transferToImageBitmap();
        scope.postMessage({ type: 'bitmap', bitmap }, [bitmap]);
        postHitDescriptors();
        postHitSnapshot();
    });
}

function handlePointer(
    action: 'down' | 'move' | 'up' | 'cancel' | 'leave',
    pointer: WorkerPointer,
): void {
    if (!engine) return;
    updateHitResults(pointer);
    if (action === 'leave') engine.pointerLeave(pointer.pointerType ?? '');
    else if (action === 'down') engine.pointerDown(pointerEvent(pointer));
    else if (action === 'move') engine.pointerMove(pointerEvent(pointer));
    else engine.pointerUp(pointerEvent(pointer), action === 'cancel');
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
    engine?.destroy();
    engine = null;
    inputBridge.destroy();
    pointerCaptures.clear();
    hitResults.clear();
    formControllers.clear();
    activeFormControllerIds.clear();
    for (const callback of pendingCallbacks.values())
        callback.reject(new Error('Canvas Worker was disposed.'));
    pendingCallbacks.clear();
    surface = null;
    canvasTarget = null;
}

scope.onmessage = ({ data }) => {
    try {
        if (data.type === 'init') initialize(data);
        else if (!engine && data.type !== 'dispose') return;
        else if (data.type === 'update') {
            engine?.update(decodeTree(data.tree));
            postHitDescriptors();
            postFormStates();
            postHitSnapshot();
        } else if (data.type === 'pointer') handlePointer(data.action, data.event);
        else if (data.type === 'popup-event') handlePopupEvent(data.action, data.event);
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
        } else if (data.type === 'callback-result') {
            const callback = pendingCallbacks.get(data.requestId);
            if (!callback) return;
            pendingCallbacks.delete(data.requestId);
            if (data.error) callback.reject(new Error(data.error));
            else callback.resolve(data.value);
            void Promise.resolve().then(postFormStates);
        } else if (data.type === 'bridge-event') {
            inputBridge.handleEvent(data.id, data.event, data.value);
        } else if (data.type === 'file-result') {
            inputBridge.handleFileResult(data.requestId, data.files);
        } else if (data.type === 'video-state') {
            inputBridge.handleVideoState(data.id, data.state);
        } else if (data.type === 'video-frame') {
            inputBridge.handleVideoFrame(data.id, data.frame, data.state);
        } else if (data.type === 'set-static-cache') engine?.setStaticCacheEnabled(data.enabled);
        else if (data.type === 'request-render') engine?.requestRender();
        else if (data.type === 'set-transform') engine?.setNodeTransform(data.key, data.transform);
        else if (data.type === 'set-transforms') engine?.setNodeTransforms(data.updates);
        else if (data.type === 'clear-transform') engine?.clearNodeTransform(data.key);
        else if (data.type === 'form-set-field') {
            const controller = formControllers.get(data.id);
            controller?.setFieldValue(data.name, data.value as FormValue);
        } else if (data.type === 'set-theme-colors') setWorkerThemeColors(data.colors);
        else if (data.type === 'dispose') dispose();
        postFormStates();
    } catch (error) {
        sendError(error);
    }
};
