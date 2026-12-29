import { invertPoint } from '../engine/transform';
import { skipNullishNode } from '../engine/nullish-props';
import { bindFormController, unbindFormController } from '../components/Form/controller';
import type { FormController, FormValues } from '../components/Form/controller';
import { createCanvasVideo } from '../video-assets';
import type { ManagedVideo } from '../video-assets';
import { WebInputBridge } from '../input-bridge';
import { videoControlsLayout } from '../components/Video/logic';
import { drawCarouselControls } from '../components/Carousel';
import { materializeTableRenderers } from '../components/Table/table';
import {
    bindCarouselController,
    isCarouselController,
    unbindCarouselController,
} from '../components/Carousel/controller';
import type { CarouselController } from '../components/Carousel/controller';
import {
    getMediaFitGeometry,
    invalidateThemeColors,
    setThemeCanvasSource,
    DEFAULT_FONT_FAMILY,
} from '../components/draw-utils';
import type {
    AccessibilitySnapshot,
    CanvasFrameContext,
    CanvasFrameHandler,
    CanvasFrameNode,
    CanvasPointerEvent,
    CanvasUIEvent,
    CanvasWheelEvent,
    InputEvents,
    InputLayout,
    TextControlProps,
    VNode,
} from '../types';
import type {
    CustomHitDescriptor,
    WorkerCallbackReference,
    WorkerPointer,
    WorkerRequest,
    WorkerResponse,
    WorkerFormControllerReference,
    WorkerCarouselControllerReference,
    WorkerVNode,
    WorkerVideoState,
    WorkerMediaLayout,
} from './protocol';
import type {
    ComponentGuideSnapshotEntry,
    HitSnapshot,
    HitSnapshotEntry,
} from '../engine/hit-test';

declare const process: { env: { NODE_ENV?: string } };

interface WorkerCanvasOptions {
    canvas: HTMLCanvasElement;
    overlay: HTMLDivElement;
    width: number;
    height: number;
    pixelRatio: number;
    accessibility?: boolean;
    development?: boolean;
    showGridGuides?: boolean;
    showComponentBounds?: boolean;
    touchEnabled?: boolean;
    onReady?: () => void;
    onFrame?: CanvasFrameHandler;
    onEvent?: (event: CanvasUIEvent) => void;
}

interface RegisteredCallback {
    callback: (...args: unknown[]) => unknown;
    restoreArgs?: (args: unknown[]) => unknown[];
}

type SerializableCallback = (...args: never[]) => unknown;
const HIT_BUCKET_SIZE = 128;
const MAX_HIT_BUCKETS_PER_ENTRY = 64;
const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';
const GRID_LABEL_SPACING = 100;
let nextAlignmentGuideId = 1;

function formatGuideDimension(value: number): string {
    const rounded = Math.round(value * 10) / 10;
    return String(rounded);
}

interface HostVideo {
    managed: ManagedVideo;
    video: HTMLVideoElement;
    framePending: boolean;
    frameHandle: number | null;
    usesVideoFrameCallback: boolean;
    fallback: boolean;
    loadFailed: boolean;
    fullscreenCleanup?: () => void;
    detach: () => void;
}

interface HostMedia {
    src: string;
    type: 'image' | 'video';
    wrapper: HTMLDivElement;
    element: HTMLImageElement | HTMLVideoElement;
    carouselCanvas?: HTMLCanvasElement;
}

interface GridCacheCandidate {
    id: number;
    cacheable: boolean;
}

type PointerRequest = Extract<WorkerRequest, { type: 'pointer' }>;

interface PointerGesture {
    id: number;
    status: 'pending' | 'coalescing';
    buffered: PointerRequest[];
    inFlight: boolean;
    latest: PointerRequest | null;
}

export class WorkerCanvasEngine {
    private readonly worker: Worker;
    private readonly inputBridge: WebInputBridge;
    private readonly callbacks = new Map<number, RegisteredCallback>();
    private readonly callbackIds = new WeakMap<SerializableCallback, number>();
    private readonly callbackOccurrences = new WeakMap<
        SerializableCallback,
        WeakMap<VNode, Map<string, number>>
    >();
    private readonly inputUnmounts = new Map<string, () => void>();
    private readonly inputRevisions = new Map<string, { revision: number; value: string }>();
    private readonly videos = new Map<string, HostVideo>();
    private readonly media = new Map<string, HostMedia>();
    private mediaLayouts: WorkerMediaLayout[] = [];
    private readonly formControllerIds = new WeakMap<object, string>();
    private readonly formControllers = new Map<string, FormController>();
    private readonly formValues = new Map<string, FormValues>();
    private readonly carouselControllerIds = new WeakMap<object, string>();
    private readonly carouselControllers = new Map<string, CarouselController>();
    private readonly treeNodes = new Map<string, VNode>();
    private readonly virtualGridIds = new WeakMap<VNode, number>();
    private activeVirtualGridIds = new Set<number>();
    private nextVirtualGridId = 1;
    private customHitDescriptors: CustomHitDescriptor[] = [];
    private nextCallbackId = 1;
    private nextFormControllerId = 1;
    private nextCarouselControllerId = 1;
    private updateQueue = Promise.resolve();
    private nextRefreshId = 1;
    private activeRefreshId: number | null = null;
    private refreshPending = false;
    private currentTree: VNode[] = [];
    private disposed = false;
    private readyNotified = false;
    private readonly options: WorkerCanvasOptions;
    private themeObserver: MutationObserver | null = null;
    private lastThemeColors: Record<string, string> | null = null;
    private popupListenerDocument: Document | null = null;
    private readonly feedbackElement: HTMLDivElement;
    private readonly guidesAvailable: boolean;
    private alignmentGuidesEnabled: boolean;
    private componentGuidesEnabled: boolean;
    private alignmentGuidesSvg: SVGSVGElement | null = null;
    private gridLabelsSvg: SVGSVGElement | null = null;
    private readonly alignmentGuideId = `canvas-ui-guides-${nextAlignmentGuideId++}`;
    private readonly originalCursor: string;
    private readonly originalTouchAction: string;
    private touchEnabled: boolean;
    private hitSnapshot: HitSnapshot = { revision: -1, entries: [] };
    private hitBuckets = new Map<number, HitSnapshotEntry[]>();
    private largeHitEntries: HitSnapshotEntry[] = [];
    private hitRowCount = 1;
    private lastPointer: { x: number; y: number } | null = null;
    private hoveredHit: HitSnapshotEntry | null = null;
    private pressedHit: HitSnapshotEntry | null = null;
    private pressedPointerId: number | null = null;
    private nextGestureId = 1;
    private readonly pointerGestures = new Map<number, PointerGesture>();
    private readonly activePointers = new Map<number, { id: number; event: WorkerPointer }>();
    private readonly capturedPointers = new Map<number, number>();
    private readonly motionPreference: MediaQueryList | undefined;
    private readonly onMotionPreferenceChange = (event: MediaQueryListEvent): void => {
        this.post({ type: 'motion-preference', reduced: event.matches });
    };

    constructor(options: WorkerCanvasOptions) {
        this.options = options;
        this.originalTouchAction = options.canvas.style.touchAction;
        this.touchEnabled = options.touchEnabled === true;
        if (this.touchEnabled) options.canvas.style.touchAction = 'none';
        this.guidesAvailable = options.development ?? process.env.NODE_ENV === 'development';
        this.alignmentGuidesEnabled = this.guidesAvailable && options.showGridGuides === true;
        this.componentGuidesEnabled = this.guidesAvailable && options.showComponentBounds === true;
        options.overlay.classList.toggle('canvas-ui-alignment-guides', this.alignmentGuidesEnabled);
        if (this.alignmentGuidesEnabled) this.renderGridLabels();
        if (this.componentGuidesEnabled) this.ensureAlignmentGuidesSvg();
        this.motionPreference = options.canvas.ownerDocument.defaultView?.matchMedia?.(
            '(prefers-reduced-motion: reduce)',
        );
        const surface = options.canvas.transferControlToOffscreen();
        this.inputBridge = new WebInputBridge(options.overlay);
        this.feedbackElement = options.overlay.ownerDocument.createElement('div');
        Object.assign(this.feedbackElement.style, {
            position: 'absolute',
            display: 'none',
            pointerEvents: 'none',
            boxSizing: 'border-box',
            border: '2px solid rgba(22, 119, 255, 0.72)',
            borderRadius: '3px',
            background: 'rgba(22, 119, 255, 0.08)',
            zIndex: '2147483000',
            transition: 'none',
        });
        options.overlay.appendChild(this.feedbackElement);
        this.originalCursor = options.canvas.style.cursor;
        this.worker = new Worker(new URL('./runtime.ts', import.meta.url), { type: 'module' });
        this.worker.addEventListener('message', this.handleMessage);
        this.worker.addEventListener('error', this.handleError);
        if (this.touchEnabled)
            options.canvas.addEventListener('touchstart', this.handleTouchStart, {
                passive: false,
            });
        this.post(
            {
                type: 'init',
                width: options.width,
                height: options.height,
                pixelRatio: options.pixelRatio,
                accessibility: options.accessibility ?? false,
                reducedMotion: this.motionPreference?.matches === true,
                showComponentBounds: this.componentGuidesEnabled,
                touchEnabled: this.touchEnabled,
                canvas: surface,
                tree: [],
            },
            [surface],
        );
        this.motionPreference?.addEventListener('change', this.onMotionPreferenceChange);
        this.syncThemeColors();
        this.observeThemeChanges();
    }

    update(tree: VNode[]): void {
        this.enqueueUpdate(tree, false);
    }

    setGridGuides(enabled: boolean): void {
        enabled = this.guidesAvailable && enabled;
        if (this.alignmentGuidesEnabled === enabled) return;
        this.alignmentGuidesEnabled = enabled;
        this.options.overlay.classList.toggle('canvas-ui-alignment-guides', enabled);
        if (enabled) this.renderGridLabels();
        else {
            this.gridLabelsSvg?.remove();
            this.gridLabelsSvg = null;
        }
    }

    setComponentBounds(enabled: boolean): void {
        enabled = this.guidesAvailable && enabled;
        if (this.componentGuidesEnabled === enabled) return;
        this.componentGuidesEnabled = enabled;
        if (enabled) this.ensureAlignmentGuidesSvg();
        else {
            this.alignmentGuidesSvg?.remove();
            this.alignmentGuidesSvg = null;
        }
        this.post({ type: 'set-component-guides', enabled });
    }

    private enqueueUpdate(tree: VNode[], force: boolean, refreshId?: number): void {
        this.currentTree = tree;
        this.rebuildNodeIndex(tree);
        this.updateQueue = this.updateQueue
            .then(async () => {
                if (this.disposed) return;
                const transfer: Transferable[] = [];
                const { workerTree, activeGridIds } = await this.serializeTree(
                    tree,
                    transfer,
                    force,
                );
                if (this.disposed) {
                    transfer.forEach((item) => {
                        if (item instanceof ImageBitmap) item.close();
                    });
                    return;
                }
                if (
                    this.post(
                        {
                            type: 'update',
                            tree: workerTree,
                            ...(refreshId === undefined ? {} : { refreshId }),
                        },
                        transfer,
                    )
                ) {
                    this.activeVirtualGridIds = activeGridIds;
                } else if (refreshId !== undefined) {
                    this.finishRefresh(refreshId);
                }
            })
            .catch((error: unknown) => {
                this.reportError(error);
                if (refreshId !== undefined) this.finishRefresh(refreshId);
            });
    }

    start(): void {
        // The Worker runtime owns its frame loop and starts it after initialization.
    }

    resize(width: number, height: number, pixelRatio: number): void {
        if (
            this.options.width === width &&
            this.options.height === height &&
            this.options.pixelRatio === pixelRatio
        )
            return;
        this.options.width = width;
        this.options.height = height;
        this.options.pixelRatio = pixelRatio;
        if (this.alignmentGuidesEnabled) this.renderGridLabels();
        this.syncMedia();
        this.post({ type: 'resize', width, height, pixelRatio });
        this.enqueueUpdate(this.currentTree, true);
    }

    requestRender(): void {
        if (this.activeRefreshId !== null) this.refreshPending = true;
        else this.startRefresh();
    }

    private startRefresh(): void {
        const id = this.nextRefreshId++;
        this.activeRefreshId = id;
        this.enqueueUpdate(this.currentTree, true, id);
        this.post({ type: 'request-render' });
    }

    private finishRefresh(id: number): void {
        if (this.activeRefreshId !== id) return;
        this.activeRefreshId = null;
        if (this.refreshPending && !this.disposed) {
            this.refreshPending = false;
            this.startRefresh();
        }
    }

    setStaticCacheEnabled(enabled: boolean): void {
        this.post({ type: 'set-static-cache', enabled });
    }

    setAccessibilityEnabled(enabled: boolean): void {
        this.post({ type: 'set-accessibility', enabled });
    }

    setTouchEnabled(enabled: boolean): void {
        if (this.touchEnabled === enabled) return;
        this.touchEnabled = enabled;
        this.options.canvas.style.touchAction = enabled ? 'none' : this.originalTouchAction;
        if (enabled)
            this.options.canvas.addEventListener('touchstart', this.handleTouchStart, {
                passive: false,
            });
        else this.options.canvas.removeEventListener('touchstart', this.handleTouchStart);
        this.post({ type: 'set-touch-enabled', enabled });
    }

    pointerDown(event: CanvasPointerEvent): void {
        this.sendPointer('down', event);
    }

    pointerMove(event: CanvasPointerEvent): void {
        this.sendPointer('move', event);
    }

    pointerLeave(pointerType: string): void {
        this.lastPointer = null;
        this.hoveredHit = null;
        this.updateInstantFeedback();
        this.post({
            type: 'pointer',
            action: 'leave',
            event: { ...this.emptyPointer(), pointerType },
        });
    }

    pointerUp(event: CanvasPointerEvent, cancelled = false): void {
        this.sendPointer(cancelled ? 'cancel' : 'up', event);
    }

    wheel(event: CanvasWheelEvent): void {
        const point = this.canvasPoint(event.clientX, event.clientY);
        if (!point) return;
        const dropdownScroll = this.hitSnapshot.scrollRegions?.some(
            ([left, top, right, bottom]) =>
                point.x >= left && point.x <= right && point.y >= top && point.y <= bottom,
        );
        if (this.scrollViewConsumesWheel(point.x, point.y, event.deltaY) || dropdownScroll)
            event.preventDefault();
        this.post({ type: 'wheel', ...point, deltaY: event.deltaY });
    }

    renderTo(context: CanvasRenderingContext2D, scaleX: number, scaleY: number): void {
        const { canvas, pixelRatio } = this.options;
        context.drawImage(
            canvas,
            0,
            0,
            (canvas.width / pixelRatio) * scaleX,
            (canvas.height / pixelRatio) * scaleY,
        );
    }

    destroy(): void {
        if (this.disposed) return;
        this.disposed = true;
        this.motionPreference?.removeEventListener('change', this.onMotionPreferenceChange);
        this.post({ type: 'dispose' });
        this.worker.removeEventListener('message', this.handleMessage);
        this.worker.removeEventListener('error', this.handleError);
        this.options.canvas.removeEventListener('touchstart', this.handleTouchStart);
        this.themeObserver?.disconnect();
        this.themeObserver = null;
        this.syncPopupListeners(false);
        this.worker.terminate();
        this.inputBridge.destroy();
        this.inputRevisions.clear();
        this.feedbackElement.remove();
        this.alignmentGuidesSvg?.remove();
        this.gridLabelsSvg?.remove();
        this.options.overlay.classList.remove('canvas-ui-alignment-guides');
        this.options.canvas.style.cursor = this.originalCursor;
        if (this.touchEnabled) this.options.canvas.style.touchAction = this.originalTouchAction;
        for (const id of this.videos.keys()) this.disposeVideo(id);
        for (const media of this.media.values()) media.wrapper.remove();
        this.media.clear();
        for (const [id, controller] of this.formControllers) {
            unbindFormController(controller, this);
            this.formValues.delete(id);
        }
        this.formControllers.clear();
        for (const [id, controller] of this.carouselControllers) {
            unbindCarouselController(controller, id);
        }
        this.carouselControllers.clear();
        this.callbacks.clear();
        this.treeNodes.clear();
        this.activeVirtualGridIds.clear();
        this.pointerGestures.clear();
        this.activePointers.clear();
        this.capturedPointers.clear();
    }

    private readonly handleTouchStart = (event: TouchEvent): void => {
        if (!event.cancelable) return;
        const touch = event.changedTouches[0];
        if (!touch) return;
        const point = this.canvasPoint(touch.clientX, touch.clientY);
        if (!point) return;
        if (
            this.hitSnapshot.touchSliderRegions?.some(
                ([left, top, right, bottom]) =>
                    point.x >= left && point.x <= right && point.y >= top && point.y <= bottom,
            )
        ) {
            event.preventDefault();
        }
    };

    private sendPointer(
        action: 'down' | 'move' | 'up' | 'cancel',
        event: CanvasPointerEvent,
    ): void {
        const point = this.canvasPoint(event.clientX, event.clientY);
        if (!point) return;
        if (event.pointerType === 'touch' && event.preventDefault) event.preventDefault();
        const customHitResults = this.getCustomHitResults(point.x, point.y);
        const hit = this.hitSnapshotAt(point.x, point.y, customHitResults);
        this.lastPointer = point;
        if (action === 'down') {
            this.pressedHit = hit;
            this.pressedPointerId = event.pointerId;
        } else if (action === 'up' || action === 'cancel') {
            if (this.pressedPointerId === event.pointerId) {
                this.pressedHit = null;
                this.pressedPointerId = null;
            }
        }
        this.hoveredHit = hit;
        this.updateInstantFeedback();
        const request: PointerRequest = {
            type: 'pointer',
            action,
            event: {
                ...point,
                pointerId: event.pointerId,
                pointerType: event.pointerType,
                pressure: event.pressure,
                isPrimary: event.isPrimary,
                button: event.button,
                buttons: event.buttons,
                hitSnapshotRevision: this.hitSnapshot.revision,
                ...(hit ? { hitTargetKey: hit.key } : {}),
                customHitResults,
            },
        };
        this.postPointer(request);
    }

    private postPointer(request: PointerRequest): void {
        const pointerId = request.event.pointerId;
        if (request.action === 'down') {
            const previous = this.pointerGestures.get(pointerId);
            if (previous) {
                for (const buffered of previous.buffered) this.post(buffered);
                if (previous.latest) this.post(previous.latest);
            }
            const gesture: PointerGesture = {
                id: this.nextGestureId++,
                status: 'pending',
                buffered: [],
                inFlight: false,
                latest: null,
            };
            this.pointerGestures.set(pointerId, gesture);
            const event = { ...request.event, captureGestureId: gesture.id };
            this.activePointers.set(pointerId, { id: gesture.id, event });
            this.post({ ...request, event, gestureId: gesture.id });
            return;
        }
        const active = this.activePointers.get(pointerId);
        if (active) {
            request = {
                ...request,
                event: { ...request.event, captureGestureId: active.id },
            };
            active.event = request.event;
            if (request.action === 'up' || request.action === 'cancel')
                this.activePointers.delete(pointerId);
        }
        const gesture = this.pointerGestures.get(pointerId);
        if (!gesture) {
            this.post(request);
        } else if (gesture.status === 'pending') {
            gesture.buffered.push(request);
        } else if (request.action === 'move') {
            if (gesture.inFlight) gesture.latest = request;
            else this.postCoalescedMove(gesture, request);
        } else {
            if (gesture.latest) this.post(gesture.latest);
            this.post(request);
            this.pointerGestures.delete(pointerId);
        }
    }

    private postCoalescedMove(gesture: PointerGesture, request: PointerRequest): void {
        gesture.inFlight = true;
        this.post({ ...request, gestureId: gesture.id });
    }

    private handlePointerDownResult(
        message: Extract<WorkerResponse, { type: 'pointer-down-result' }>,
    ): void {
        const gesture = this.pointerGestures.get(message.pointerId);
        if (!gesture || gesture.id !== message.gestureId || gesture.status !== 'pending') return;
        if (!message.coalescible) {
            this.pointerGestures.delete(message.pointerId);
            for (const request of gesture.buffered) this.post(request);
            return;
        }
        gesture.status = 'coalescing';
        const buffered = gesture.buffered;
        gesture.buffered = [];
        for (const request of buffered) {
            if (request.action === 'move') gesture.latest = request;
            else {
                if (gesture.latest) this.post(gesture.latest);
                this.post(request);
                this.pointerGestures.delete(message.pointerId);
                const remaining = buffered.slice(buffered.indexOf(request) + 1);
                for (const next of remaining) this.post(next);
                return;
            }
        }
        if (gesture.latest) {
            const latest = gesture.latest;
            gesture.latest = null;
            this.postCoalescedMove(gesture, latest);
        }
    }

    private handlePointerMoveResult(
        message: Extract<WorkerResponse, { type: 'pointer-move-result' }>,
    ): void {
        const gesture = this.pointerGestures.get(message.pointerId);
        if (!gesture || gesture.id !== message.gestureId || gesture.status !== 'coalescing') return;
        gesture.inFlight = false;
        if (gesture.latest) {
            const latest = gesture.latest;
            gesture.latest = null;
            this.postCoalescedMove(gesture, latest);
        }
    }

    private setHitSnapshot(snapshot: HitSnapshot): void {
        if (snapshot.revision < this.hitSnapshot.revision) return;
        this.hitSnapshot = snapshot;
        this.hitBuckets = new Map();
        this.largeHitEntries = [];
        this.hitRowCount = Math.max(1, Math.ceil(this.options.height / HIT_BUCKET_SIZE) + 1);
        for (const entry of snapshot.entries) {
            const [left, top, right, bottom] = entry.bounds;
            if (right < 0 || bottom < 0 || left > this.options.width || top > this.options.height)
                continue;
            const minColumn = Math.floor(Math.max(0, left) / HIT_BUCKET_SIZE);
            const maxColumn = Math.floor(Math.min(this.options.width, right) / HIT_BUCKET_SIZE);
            const minRow = Math.floor(Math.max(0, top) / HIT_BUCKET_SIZE);
            const maxRow = Math.floor(Math.min(this.options.height, bottom) / HIT_BUCKET_SIZE);
            const bucketCount = (maxColumn - minColumn + 1) * (maxRow - minRow + 1);
            if (bucketCount > MAX_HIT_BUCKETS_PER_ENTRY) {
                this.largeHitEntries.push(entry);
                continue;
            }
            for (let column = minColumn; column <= maxColumn; column++) {
                for (let row = minRow; row <= maxRow; row++) {
                    const index = column * this.hitRowCount + row;
                    const bucket = this.hitBuckets.get(index);
                    if (bucket) bucket.push(entry);
                    else this.hitBuckets.set(index, [entry]);
                }
            }
        }
        for (const bucket of this.hitBuckets.values()) bucket.sort((a, b) => b.order - a.order);
        this.largeHitEntries.sort((a, b) => b.order - a.order);
        this.hoveredHit = this.lastPointer
            ? this.hitSnapshotAt(this.lastPointer.x, this.lastPointer.y)
            : null;
        if (
            this.pressedHit &&
            !snapshot.entries.some((entry) => entry.key === this.pressedHit?.key)
        ) {
            this.pressedHit = null;
            this.pressedPointerId = null;
        }
        this.updateInstantFeedback();
        this.renderAlignmentGuides(snapshot.componentGuides ?? []);
    }

    private ensureAlignmentGuidesSvg(): SVGSVGElement {
        if (this.alignmentGuidesSvg) return this.alignmentGuidesSvg;
        const svg = this.options.overlay.ownerDocument.createElementNS(SVG_NAMESPACE, 'svg');
        svg.setAttribute('aria-hidden', 'true');
        Object.assign(svg.style, {
            position: 'absolute',
            inset: '0',
            width: '100%',
            height: '100%',
            pointerEvents: 'none',
            zIndex: '1',
        });
        this.options.overlay.appendChild(svg);
        this.alignmentGuidesSvg = svg;
        return svg;
    }

    private renderGridLabels(): void {
        const document = this.options.overlay.ownerDocument;
        let svg = this.gridLabelsSvg;
        if (!svg) {
            svg = document.createElementNS(SVG_NAMESPACE, 'svg');
            svg.setAttribute('aria-hidden', 'true');
            svg.setAttribute('data-canvas-grid-labels', '');
            Object.assign(svg.style, {
                position: 'absolute',
                inset: '0',
                width: '100%',
                height: '100%',
                pointerEvents: 'none',
                zIndex: '1',
            });
            this.options.overlay.appendChild(svg);
            this.gridLabelsSvg = svg;
        }
        svg.setAttribute('viewBox', `0 0 ${this.options.width} ${this.options.height}`);
        svg.setAttribute('preserveAspectRatio', 'none');
        svg.replaceChildren();
        const label = (value: number, x: number, y: number) => {
            const text = document.createElementNS(SVG_NAMESPACE, 'text');
            text.setAttribute('x', String(x));
            text.setAttribute('y', String(y));
            text.setAttribute('font-family', DEFAULT_FONT_FAMILY);
            text.setAttribute('font-size', '10');
            text.setAttribute('fill', '#334155');
            text.setAttribute('stroke', 'rgba(255, 255, 255, 0.9)');
            text.setAttribute('stroke-width', '3');
            text.setAttribute('paint-order', 'stroke');
            text.textContent = String(value);
            svg.appendChild(text);
        };
        label(0, 3, 12);
        for (let x = GRID_LABEL_SPACING; x < this.options.width; x += GRID_LABEL_SPACING)
            label(x, x + 3, 12);
        for (let y = GRID_LABEL_SPACING; y < this.options.height; y += GRID_LABEL_SPACING)
            label(y, 3, y + 12);
    }

    private renderAlignmentGuides(entries: ComponentGuideSnapshotEntry[]): void {
        if (!this.componentGuidesEnabled) return;
        const svg = this.ensureAlignmentGuidesSvg();
        svg.setAttribute('viewBox', `0 0 ${this.options.width} ${this.options.height}`);
        svg.setAttribute('preserveAspectRatio', 'none');
        svg.replaceChildren();
        const document = svg.ownerDocument;
        const defs = document.createElementNS(SVG_NAMESPACE, 'defs');

        for (const entry of entries) {
            const clipId = `${this.alignmentGuideId}-clip-${entry.id}`;
            const clipPath = document.createElementNS(SVG_NAMESPACE, 'clipPath');
            clipPath.setAttribute('id', clipId);
            clipPath.setAttribute('clipPathUnits', 'userSpaceOnUse');
            const clipRect = document.createElementNS(SVG_NAMESPACE, 'rect');
            clipRect.setAttribute('x', String(entry.clipBounds[0]));
            clipRect.setAttribute('y', String(entry.clipBounds[1]));
            clipRect.setAttribute(
                'width',
                String(Math.max(0, entry.clipBounds[2] - entry.clipBounds[0])),
            );
            clipRect.setAttribute(
                'height',
                String(Math.max(0, entry.clipBounds[3] - entry.clipBounds[1])),
            );
            clipPath.appendChild(clipRect);
            defs.appendChild(clipPath);

            const clippedGroup = document.createElementNS(SVG_NAMESPACE, 'g');
            clippedGroup.setAttribute('clip-path', `url(#${clipId})`);
            const componentGroup = document.createElementNS(SVG_NAMESPACE, 'g');
            componentGroup.setAttribute('transform', `matrix(${entry.transform.join(' ')})`);
            const rect = document.createElementNS(SVG_NAMESPACE, 'rect');
            rect.setAttribute('x', String(entry.x));
            rect.setAttribute('y', String(entry.y));
            rect.setAttribute('width', String(entry.width));
            rect.setAttribute('height', String(entry.height));
            rect.setAttribute('fill', 'none');
            rect.setAttribute('stroke', 'rgba(225, 29, 72, 0.78)');
            rect.setAttribute('stroke-width', '1');
            rect.setAttribute('vector-effect', 'non-scaling-stroke');
            componentGroup.appendChild(rect);
            clippedGroup.appendChild(componentGroup);

            const label = document.createElementNS(SVG_NAMESPACE, 'text');
            label.setAttribute('x', String(entry.clipBounds[0] + 3));
            label.setAttribute('y', String(entry.clipBounds[1] + 12));
            label.setAttribute('font-family', DEFAULT_FONT_FAMILY);
            label.setAttribute('font-size', '10');
            label.setAttribute('fill', '#9f1239');
            label.setAttribute('stroke', 'rgba(255, 255, 255, 0.9)');
            label.setAttribute('stroke-width', '3');
            label.setAttribute('paint-order', 'stroke');
            label.textContent = `${formatGuideDimension(entry.width)} × ${formatGuideDimension(entry.height)}`;
            clippedGroup.appendChild(label);
            svg.appendChild(clippedGroup);
        }
        svg.prepend(defs);
    }

    private hitSnapshotAt(
        x: number,
        y: number,
        customHitResults?: Record<number, boolean>,
    ): HitSnapshotEntry | null {
        if (x < 0 || y < 0 || x > this.options.width || y > this.options.height) return null;
        const column = Math.floor(x / HIT_BUCKET_SIZE);
        const row = Math.floor(y / HIT_BUCKET_SIZE);
        const bucket = this.hitBuckets.get(column * this.hitRowCount + row) ?? [];
        const hitIn = (entries: HitSnapshotEntry[]): HitSnapshotEntry | null => {
            for (const entry of entries) {
                const [left, top, right, bottom] = entry.bounds;
                if (x < left || x > right || y < top || y > bottom) continue;
                if (entry.hitTestId !== undefined && customHitResults?.[entry.hitTestId] !== true)
                    continue;
                return entry;
            }
            return null;
        };
        const bucketHit = hitIn(bucket);
        const largeHit = hitIn(this.largeHitEntries);
        if (!bucketHit) return largeHit;
        if (!largeHit) return bucketHit;
        return bucketHit.order >= largeHit.order ? bucketHit : largeHit;
    }

    private updateInstantFeedback(): void {
        const canvas = this.options.canvas;
        const cursorEntry = this.hoveredHit;
        canvas.style.cursor = cursorEntry?.cursor ?? this.originalCursor;
        const isCustomDrawOrCanvasView = (entry: HitSnapshotEntry | null) =>
            entry?.kind === 'customDraw' || entry?.kind === 'canvasView';
        const feedback =
            this.pressedHit &&
            this.lastPointer &&
            this.pressedPointerId !== null &&
            this.hoveredHit?.key === this.pressedHit.key &&
            this.pressedHit.feedback &&
            !isCustomDrawOrCanvasView(this.pressedHit)
                ? this.pressedHit
                : this.hoveredHit?.feedback
                  ? this.hoveredHit
                  : null;
        if (!feedback || !this.lastPointer) {
            this.feedbackElement.style.display = 'none';
            return;
        }
        const rect = canvas.getBoundingClientRect();
        const overlayRect = this.options.overlay.getBoundingClientRect();
        const scaleX = rect.width / this.options.width;
        const scaleY = rect.height / this.options.height;
        const [left, top, right, bottom] = feedback.bounds;
        Object.assign(this.feedbackElement.style, {
            display: 'block',
            left: `${rect.left - overlayRect.left + left * scaleX}px`,
            top: `${rect.top - overlayRect.top + top * scaleY}px`,
            width: `${Math.max(0, (right - left) * scaleX)}px`,
            height: `${Math.max(0, (bottom - top) * scaleY)}px`,
            background:
                feedback === this.pressedHit
                    ? 'rgba(22, 119, 255, 0.16)'
                    : 'rgba(22, 119, 255, 0.06)',
        });
    }

    private readonly handlePopupDocumentPointerDown = (event: PointerEvent): void => {
        const canvas = this.options.canvas;
        const target = event.target;
        if (target === canvas || this.isPopupCover(target)) return;
        if (target instanceof Node && canvas.parentElement?.contains(target)) {
            const point = this.canvasPoint(event.clientX, event.clientY);
            if (!point) return;
            this.post({
                type: 'popup-event',
                action: 'down',
                event: {
                    ...point,
                    pointerId: event.pointerId,
                    pointerType: event.pointerType,
                    pressure: event.pressure,
                    isPrimary: event.isPrimary,
                    button: event.button,
                    buttons: event.buttons,
                    customHitResults: this.getCustomHitResults(point.x, point.y),
                },
            });
        } else this.post({ type: 'popup-event', action: 'outside-down' });
    };

    private readonly handlePopupDocumentPointerMove = (event: PointerEvent): void => {
        const canvas = this.options.canvas;
        const target = event.target;
        if (target === canvas || this.isPopupCover(target)) return;
        if (target instanceof Node && canvas.parentElement?.contains(target)) {
            const point = this.canvasPoint(event.clientX, event.clientY);
            if (!point) return;
            this.post({
                type: 'popup-event',
                action: 'move',
                event: {
                    ...point,
                    pointerId: event.pointerId,
                    pointerType: event.pointerType,
                    pressure: event.pressure,
                    isPrimary: event.isPrimary,
                    button: event.button,
                    buttons: event.buttons,
                    customHitResults: this.getCustomHitResults(point.x, point.y),
                },
            });
        } else this.post({ type: 'popup-event', action: 'leave' });
    };

    private readonly handlePopupDocumentKeyDown = (event: KeyboardEvent): void => {
        if (event.key !== 'Escape') return;
        event.preventDefault();
        event.stopPropagation();
        this.post({ type: 'popup-event', action: 'escape' });
    };

    private isPopupCover(target: EventTarget | null): boolean {
        return target instanceof Element && target.closest('[data-canvas-ui-popup-cover]') !== null;
    }

    private syncPopupListeners(enabled: boolean): void {
        if (enabled === (this.popupListenerDocument !== null)) return;
        if (enabled) {
            const document = this.options.canvas.ownerDocument;
            document.addEventListener('pointerdown', this.handlePopupDocumentPointerDown, true);
            document.addEventListener('pointermove', this.handlePopupDocumentPointerMove, true);
            document.addEventListener('keydown', this.handlePopupDocumentKeyDown, true);
            this.popupListenerDocument = document;
        } else if (this.popupListenerDocument) {
            this.popupListenerDocument.removeEventListener(
                'pointerdown',
                this.handlePopupDocumentPointerDown,
                true,
            );
            this.popupListenerDocument.removeEventListener(
                'pointermove',
                this.handlePopupDocumentPointerMove,
                true,
            );
            this.popupListenerDocument.removeEventListener(
                'keydown',
                this.handlePopupDocumentKeyDown,
                true,
            );
            this.popupListenerDocument = null;
        }
    }

    private syncThemeColors = (): void => {
        invalidateThemeColors();
        const colors = collectWorkerThemeColors(this.options.canvas);
        const previous = this.lastThemeColors;
        if (
            !previous ||
            Object.keys(colors).length !== Object.keys(previous).length ||
            Object.keys(colors).some((key) => colors[key] !== previous[key])
        ) {
            if (this.post({ type: 'set-theme-colors', colors })) this.lastThemeColors = colors;
        }
        this.syncMedia();
    };

    private observeThemeChanges(): void {
        const canvas = this.options.canvas;
        const Observer = canvas.ownerDocument.defaultView?.MutationObserver;
        if (!Observer) return;
        this.themeObserver = new Observer(this.syncThemeColors);
        let element: Element | null = canvas;
        while (element) {
            this.themeObserver.observe(element, {
                attributes: true,
                attributeFilter: ['class', 'style', 'data-theme'],
            });
            element = element.parentElement;
        }
    }

    private canvasPoint(clientX: number, clientY: number): { x: number; y: number } | null {
        const rect = this.options.canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return null;
        return {
            x: ((clientX - rect.left) * this.options.width) / rect.width,
            y: ((clientY - rect.top) * this.options.height) / rect.height,
        };
    }

    private emptyPointer(): WorkerPointer {
        return {
            x: 0,
            y: 0,
            pointerId: 0,
            customHitResults: {},
        };
    }

    private getCustomHitResults(x: number, y: number): Record<number, boolean> {
        const results: Record<number, boolean> = {};
        for (const descriptor of this.customHitDescriptors) {
            const callback = this.callbacks.get(descriptor.callbackId)?.callback;
            if (!callback) continue;
            const point = invertPoint(x, y, descriptor.transform);
            if (!point) {
                results[descriptor.callbackId] = false;
                continue;
            }
            if (
                point.x < 0 ||
                point.x > descriptor.width ||
                point.y < 0 ||
                point.y > descriptor.height
            ) {
                results[descriptor.callbackId] = false;
                continue;
            }
            try {
                results[descriptor.callbackId] =
                    callback(point.x, point.y, {
                        width: descriptor.width,
                        height: descriptor.height,
                    }) === true;
            } catch (error) {
                this.reportError(error);
                results[descriptor.callbackId] = false;
            }
        }
        return results;
    }

    private scrollViewConsumesWheel(x: number, y: number, deltaY: number): boolean {
        // Wheel default handling is synchronous on the DOM side; the Worker hit test is not.
        // Scroll regions are mirrored as custom-hit descriptors with a reserved callback id.
        return this.customHitDescriptors.some((descriptor) => {
            if (descriptor.callbackId >= 0) return false;
            const point = invertPoint(x, y, descriptor.transform);
            if (
                !point ||
                point.x < 0 ||
                point.x > descriptor.width ||
                point.y < 0 ||
                point.y > descriptor.height
            )
                return false;
            if (
                descriptor.clips?.some((clip) => {
                    const local = invertPoint(x, y, clip.transform);
                    return (
                        !local ||
                        local.x < 0 ||
                        local.x > clip.width ||
                        local.y < 0 ||
                        local.y > clip.height
                    );
                })
            )
                return false;
            if (descriptor.scrollTop === undefined || descriptor.maxScroll === undefined)
                return true;
            const [a, b, c, d] = descriptor.transform;
            const localDelta = (deltaY * a) / (a * d - b * c);
            return (
                (localDelta > 0 && descriptor.scrollTop < descriptor.maxScroll) ||
                (localDelta < 0 && descriptor.scrollTop > 0)
            );
        });
    }

    private async serializeTree(
        tree: VNode[],
        transfer: Transferable[],
        force: boolean,
    ): Promise<{ workerTree: WorkerVNode[]; activeGridIds: Set<number> }> {
        tree = materializeTableRenderers(tree);
        const activeFormControllerIds = new Set<string>();
        const activeCarouselControllerIds = new Set<string>();
        const activeGridIds = new Set<number>();
        const encodeValue = async (
            value: unknown,
            path: string,
            owner?: VNode,
            property?: string,
            ancestors = new Set<object>(),
            gridCandidates: GridCacheCandidate[] = [],
        ): Promise<unknown> => {
            if (typeof value === 'function') {
                const kind =
                    owner?.type === 'customDraw' && property === 'hitTest'
                        ? 'custom-hit-test'
                        : undefined;
                const unique =
                    kind === 'custom-hit-test' ||
                    (owner?.type === 'canvasView' && property === 'onPointerEvent');
                const id = this.registerCallback(
                    value as SerializableCallback,
                    owner,
                    property,
                    unique,
                );
                return {
                    __canvasWorkerCallback: id,
                    ...(kind ? { kind } : {}),
                } satisfies WorkerCallbackReference;
            }
            if (
                value === null ||
                typeof value === 'string' ||
                typeof value === 'number' ||
                typeof value === 'boolean' ||
                typeof value === 'undefined'
            )
                return value;
            if (typeof value !== 'object') {
                throw new TypeError(`Canvas Worker cannot serialize ${path}.`);
            }
            if (value instanceof ImageBitmap) {
                for (const candidate of gridCandidates) candidate.cacheable = false;
                transfer.push(value);
                return value;
            }
            if (
                value instanceof Date ||
                value instanceof RegExp ||
                value instanceof File ||
                value instanceof Blob
            )
                return value;
            if (ancestors.has(value)) {
                throw new TypeError(`Canvas Worker cannot serialize cyclic data at ${path}.`);
            }
            ancestors.add(value);
            if (Array.isArray(value)) {
                const result = await Promise.all(
                    value.map((item, index) =>
                        encodeValue(
                            item,
                            `${path}[${index}]`,
                            owner,
                            property,
                            new Set(ancestors),
                            gridCandidates,
                        ),
                    ),
                );
                ancestors.delete(value);
                return result;
            }
            if (owner?.type === 'canvasView' && property === 'source' && isHTMLCanvas(value)) {
                const bitmap = await createImageBitmap(value);
                transfer.push(bitmap);
                ancestors.delete(value);
                return bitmap;
            }
            const prototype = Object.getPrototypeOf(value);
            if (prototype !== Object.prototype && prototype !== null) {
                throw new TypeError(`Canvas Worker cannot serialize non-plain object at ${path}.`);
            }
            const result: Record<string, unknown> = Object.create(null);
            for (const [key, item] of Object.entries(value)) {
                result[key] = await encodeValue(
                    item,
                    `${path}.${key}`,
                    owner,
                    key,
                    ancestors,
                    gridCandidates,
                );
            }
            ancestors.delete(value);
            return escapeWorkerObject(result);
        };

        const encodeNode = async (
            node: VNode,
            path: string,
            parentCandidates: GridCacheCandidate[] = [],
        ): Promise<WorkerVNode> => {
            if (node.type === 'customDraw') node = skipNullishNode(node);
            let candidate: GridCacheCandidate | undefined;
            if (
                node.type === 'grid' &&
                node.props.virtual === true &&
                typeof node.props._gridCacheToken === 'number'
            ) {
                let id = this.virtualGridIds.get(node);
                if (id === undefined) {
                    id = this.nextVirtualGridId++;
                    this.virtualGridIds.set(node, id);
                }
                if (!force && this.activeVirtualGridIds.has(id)) {
                    activeGridIds.add(id);
                    return { type: 'grid-reference', gridCacheId: id };
                }
                candidate = { id, cacheable: true };
            }
            const gridCandidates = candidate ? [...parentCandidates, candidate] : parentCandidates;
            if (node.type === 'form' || node.type === 'customDraw' || node.type === 'canvasView') {
                for (const ancestor of gridCandidates) ancestor.cacheable = false;
            }
            const props = { ...node.props };
            let controllerReference: WorkerFormControllerReference | undefined;
            if (node.type === 'form' && isFormController(props.controller)) {
                const controllerId = this.registerFormController(
                    props.controller,
                    isFormValues(props.initialValues) ? props.initialValues : {},
                );
                activeFormControllerIds.add(controllerId);
                controllerReference = {
                    __canvasWorkerFormController: controllerId,
                };
                props.controller = controllerReference;
                props._workerFormControllerId = controllerId;
            }
            let carouselControllerReference: WorkerCarouselControllerReference | undefined;
            if (node.type === 'carousel' && isCarouselController(props.controller)) {
                const controllerId = this.registerCarouselController(props.controller);
                if (activeCarouselControllerIds.has(controllerId))
                    throw new Error('A Carousel controller can only be attached to one Carousel.');
                activeCarouselControllerIds.add(controllerId);
                carouselControllerReference = {
                    __canvasWorkerCarouselController: controllerId,
                };
                props.controller = carouselControllerReference;
                props._workerCarouselControllerId = controllerId;
            }
            if (node.type === 'customDraw') {
                const draw = props.draw;
                if (typeof draw !== 'function') {
                    throw new TypeError('<CustomDraw> requires a draw(context, size) function.');
                }
                const width = finiteDimension(props.width, `${path}.width`);
                const height = finiteDimension(props.height, `${path}.height`);
                const drawCanvas = document.createElement('canvas');
                drawCanvas.width = Math.max(1, Math.ceil(width));
                drawCanvas.height = Math.max(1, Math.ceil(height));
                const drawContext = drawCanvas.getContext('2d');
                if (!drawContext) throw new Error('CustomDraw Canvas 2D context is unavailable.');
                (
                    draw as (
                        context: CanvasRenderingContext2D,
                        size: { width: number; height: number },
                    ) => void
                )(drawContext, { width, height });
                const bitmap = await createImageBitmap(drawCanvas);
                props._workerDrawBitmap = bitmap;
                delete props.draw;
                if (typeof props.hitTest === 'function') {
                    props._workerHitTestId = this.registerCallback(
                        props.hitTest as SerializableCallback,
                        node,
                        'hitTest',
                        true,
                    );
                }
            }
            if (node.type === 'canvasView' && isHTMLCanvas(props.source)) {
                props.source = await createImageBitmap(props.source);
            }
            const encodedProps: Record<string, unknown> = {};
            for (const [key, value] of Object.entries(props)) {
                encodedProps[key] =
                    key === 'controller' && (controllerReference ?? carouselControllerReference)
                        ? (controllerReference ?? carouselControllerReference)
                        : await encodeValue(
                              value,
                              `${path}.${key}`,
                              node,
                              key,
                              new Set<object>(),
                              gridCandidates,
                          );
            }
            const children = await Promise.all(
                node.children.map((child, index) =>
                    encodeNode(child, `${path}.${index}`, gridCandidates),
                ),
            );
            if (candidate?.cacheable) activeGridIds.add(candidate.id);
            return {
                type: node.type,
                key: node.key,
                props: escapeWorkerObject(encodedProps),
                children,
                ...(candidate?.cacheable ? { gridCacheId: candidate.id } : {}),
            };
        };

        const workerTree = await Promise.all(
            tree.map((node, index) => encodeNode(node, `root.${index}`)),
        );
        for (const [id, controller] of this.formControllers) {
            if (activeFormControllerIds.has(id)) continue;
            unbindFormController(controller, this);
            this.formControllers.delete(id);
            this.formValues.delete(id);
        }
        for (const [id, controller] of this.carouselControllers) {
            if (activeCarouselControllerIds.has(id)) continue;
            unbindCarouselController(controller, id);
            this.carouselControllers.delete(id);
        }
        return { workerTree, activeGridIds };
    }

    private registerCarouselController(controller: CarouselController): string {
        let id = this.carouselControllerIds.get(controller);
        if (!id) {
            id = `carousel-${this.nextCarouselControllerId++}`;
            this.carouselControllerIds.set(controller, id);
            this.carouselControllers.set(id, controller);
        }
        bindCarouselController(controller, {
            owner: id,
            previous: () =>
                this.worker.postMessage({ type: 'carousel-command', id, action: 'previous' }),
            next: () => this.worker.postMessage({ type: 'carousel-command', id, action: 'next' }),
            goTo: (index) =>
                this.worker.postMessage({ type: 'carousel-command', id, action: 'go-to', index }),
        });
        return id;
    }

    private registerCallback(
        callback: SerializableCallback,
        owner?: VNode,
        property?: string,
        unique = false,
    ): number {
        if (unique && owner && property) {
            let owners = this.callbackOccurrences.get(callback);
            if (!owners) {
                owners = new WeakMap();
                this.callbackOccurrences.set(callback, owners);
            }

            let properties = owners.get(owner);
            if (!properties) {
                properties = new Map();
                owners.set(owner, properties);
            }
            const existing = properties.get(property);
            if (existing !== undefined) return existing;
        } else {
            const existing = this.callbackIds.get(callback);
            if (existing !== undefined) return existing;
        }
        const id = this.nextCallbackId++;
        const restoreArgs =
            owner?.type === 'canvasView' &&
            property === 'onPointerEvent' &&
            isHTMLCanvas(owner.props.source)
                ? (args: unknown[]) => {
                      const event = args[0];
                      if (typeof event !== 'object' || event === null) return args;
                      return [{ ...event, source: owner.props.source }];
                  }
                : undefined;
        if (unique && owner && property) {
            this.callbackOccurrences.get(callback)?.get(owner)?.set(property, id);
        } else {
            this.callbackIds.set(callback, id);
        }
        this.callbacks.set(id, {
            callback: callback as (...args: unknown[]) => unknown,
            restoreArgs,
        });
        return id;
    }

    private registerFormController(controller: FormController, initialValues: FormValues): string {
        let id = this.formControllerIds.get(controller);
        if (!id) {
            id = `form-${this.nextFormControllerId++}`;
            this.formControllerIds.set(controller, id);
            this.formControllers.set(id, controller);
        }
        if (!this.formValues.has(id)) this.formValues.set(id, { ...initialValues });
        bindFormController(controller, {
            owner: this,
            getValues: () => ({ ...(this.formValues.get(id) ?? {}) }),
            getFieldValue: (name) => this.formValues.get(id)?.[name] ?? null,
            setFieldValue: (name, value) => {
                void this.updateQueue
                    .then(() => this.post({ type: 'form-set-field', id, name, value }))
                    .catch((error: unknown) => this.reportError(error));
            },
        });
        return id;
    }

    private rebuildNodeIndex(nodes: VNode[]): void {
        this.treeNodes.clear();
        const visit = (items: VNode[]) => {
            for (const node of items) {
                if (node.key !== null) this.treeNodes.set(node.key, node);
                visit(node.children);
            }
        };
        visit(nodes);
    }

    private readonly handleMessage = (event: MessageEvent<WorkerResponse>): void => {
        const message = event.data;
        if (message.type === 'refresh-complete') {
            this.finishRefresh(message.id);
            return;
        }
        if (message.type === 'pointer-down-result') {
            this.handlePointerDownResult(message);
            return;
        }
        if (message.type === 'pointer-move-result') {
            this.handlePointerMoveResult(message);
            return;
        }
        if (message.type === 'hit-snapshot') {
            this.setHitSnapshot(message.snapshot);
            return;
        }
        if (message.type === 'media-layout') {
            this.mediaLayouts = message.items;
            this.syncMedia();
            return;
        }
        if (message.type === 'error') {
            this.reportError(new Error(message.message));
            return;
        }
        if (message.type === 'ready') {
            if (this.readyNotified) return;
            this.readyNotified = true;
            this.options.onReady?.();
            return;
        }
        if (message.type === 'custom-hit-descriptors') {
            this.customHitDescriptors = message.descriptors;
            return;
        }
        if (message.type === 'form-state') {
            this.formValues.set(message.id, message.values as FormValues);
            return;
        }
        if (message.type === 'callback') {
            void this.invokeCallback(message.requestId, message.callbackId, message.args);
            return;
        }
        if (message.type === 'frame') {
            this.options.onFrame?.(
                message.time,
                this.createFrameContext(message.deltaTime, message.renderStats),
            );
            return;
        }
        if (message.type === 'event') {
            this.options.onEvent?.(message.event as CanvasUIEvent);
            return;
        }
        if (message.type === 'bridge') this.handleBridge(message);
    };

    private async invokeCallback(
        requestId: number,
        callbackId: number,
        args: unknown[],
    ): Promise<void> {
        const registered = this.callbacks.get(callbackId);
        if (!registered) {
            this.post({
                type: 'callback-result',
                requestId,
                error: `Canvas Worker callback ${callbackId} is no longer available.`,
            });
            return;
        }
        try {
            await registered.callback(...(registered.restoreArgs?.(args) ?? args));
            this.post({ type: 'callback-result', requestId });
        } catch (error) {
            this.post({
                type: 'callback-result',
                requestId,
                error: error instanceof Error ? error.message : String(error),
            });
        }
    }

    private handleBridge(message: Extract<WorkerResponse, { type: 'bridge' }>): void {
        if (message.method === 'pointer-capture') {
            const { pointerId, captureGestureId } = message;
            if (captureGestureId === undefined) return;
            if (message.captured) {
                const active = this.activePointers.get(pointerId);
                if (!active || active.id !== captureGestureId) return;
                try {
                    this.options.canvas.setPointerCapture(pointerId);
                    this.capturedPointers.set(pointerId, captureGestureId);
                } catch (error) {
                    if (!(error instanceof DOMException) || error.name !== 'NotFoundError')
                        throw error;
                    this.activePointers.delete(pointerId);
                    if (this.pointerGestures.get(pointerId)?.id === captureGestureId)
                        this.pointerGestures.delete(pointerId);
                    if (this.pressedPointerId === pointerId) {
                        this.pressedHit = null;
                        this.pressedPointerId = null;
                        this.updateInstantFeedback();
                    }
                    this.post({
                        type: 'pointer',
                        action: 'cancel',
                        event: { ...active.event, buttons: 0, pressure: 0 },
                    });
                }
            } else if (this.capturedPointers.get(pointerId) === captureGestureId) {
                this.capturedPointers.delete(pointerId);
                const active = this.activePointers.get(pointerId);
                if (active && active.id !== captureGestureId) return;
                try {
                    if (this.options.canvas.hasPointerCapture(pointerId))
                        this.options.canvas.releasePointerCapture(pointerId);
                } catch (error) {
                    if (!(error instanceof DOMException) || error.name !== 'NotFoundError')
                        throw error;
                }
            }
            return;
        }
        const id = 'id' in message ? message.id : '';
        if (message.method === 'mount') {
            this.inputRevisions.delete(id);
            const props = message.props as TextControlProps;
            const layout = message.layout as InputLayout;
            const events: InputEvents = {
                input: (value, cursor) => {
                    const revision = (this.inputRevisions.get(id)?.revision ?? 0) + 1;
                    this.inputRevisions.set(id, { revision, value });
                    this.post({
                        type: 'bridge-event',
                        id,
                        event: 'input',
                        value: { value, cursor },
                        revision,
                    });
                },
                selection: (cursor, selectionEnd) =>
                    this.sendBridgeEvent(id, 'selection', { cursor, selectionEnd }),
                focus: () => this.sendBridgeEvent(id, 'focus'),
                blur: () => this.sendBridgeEvent(id, 'blur'),
                keyDown: (key) => this.sendBridgeEvent(id, 'keyDown', key),
                nativeCaret: (enabled) => this.sendBridgeEvent(id, 'nativeCaret', enabled),
                horizontalScroll: (scrollLeft) =>
                    this.sendBridgeEvent(id, 'horizontalScroll', scrollLeft),
                textareaLayout: (snapshot) => this.sendBridgeEvent(id, 'textareaLayout', snapshot),
                scroll: (scrollTop, scrollHeight, clientHeight, clientWidth) =>
                    this.sendBridgeEvent(id, 'scroll', {
                        scrollTop,
                        scrollHeight,
                        clientHeight,
                        clientWidth,
                    }),
            };
            this.inputUnmounts.get(id)?.();
            this.inputUnmounts.set(id, this.inputBridge.mount(id, props, layout, events));
        } else if (message.method === 'update') {
            const latest = this.inputRevisions.get(id);
            const props =
                latest && (message.inputRevision ?? 0) < latest.revision
                    ? { ...message.props, value: latest.value }
                    : message.props;
            this.inputBridge.update(id, props, message.layout as InputLayout);
        } else if (message.method === 'unmount') {
            this.inputUnmounts.get(id)?.();
            this.inputUnmounts.delete(id);
            this.inputRevisions.delete(id);
        } else if (message.method === 'focus') {
            this.inputBridge.focus?.(id);
        } else if (message.method === 'pick-files') {
            const requestId = Number(message.requestId);
            this.inputBridge.pickFiles(
                message.accept as string | undefined,
                message.multiple === true,
                (files) => this.post({ type: 'file-result', requestId, files }),
            );
        } else if (message.method === 'overlay-visible') {
            this.inputBridge.setOverlayVisible(message.visible === true);
        } else if (message.method === 'prepare-accessibility') {
            this.inputBridge.prepareAccessibility?.(message.dialogId as string | undefined);
        } else if (message.method === 'sync-accessibility') {
            this.inputBridge.syncAccessibility?.(
                this.restoreAccessibility(message.snapshot as AccessibilitySnapshot),
            );
        } else if (message.method === 'sync-popup-overlays') {
            const overlays = message.overlays as Array<{
                x: number;
                y: number;
                width: number;
                height: number;
                layer: number;
            }>;
            this.inputBridge.syncPopupOverlays?.(overlays, (type, event) => {
                if (type !== 'leave')
                    this.sendPointer(type, event as unknown as CanvasPointerEvent);
                else
                    this.post({
                        type: 'pointer',
                        action: 'leave',
                        event: { ...this.emptyPointer(), pointerType: event.pointerType },
                    });
            });
            this.syncPopupListeners(overlays.length > 0);
        } else if (message.method === 'mount-video') {
            this.mountVideo(message.id, message.src);
        } else if (message.method === 'video-command') {
            this.handleVideoCommand(message.id, message.command, message.value);
        } else if (message.method === 'unmount-video') {
            this.disposeVideo(message.id);
        }
    }

    private mountVideo(id: string, src: string): void {
        this.disposeVideo(id);
        const managed = createCanvasVideo(
            src,
            (error) => {
                const host = this.videos.get(id);
                if (host) {
                    host.loadFailed = Boolean(error);
                    this.syncMedia();
                }
                this.sendVideoState(id, error, Boolean(error));
            },
            () => this.sendVideoState(id),
            () => this.captureVideoFrame(id),
            true,
            () => {
                const host = this.videos.get(id);
                if (!host) return;
                host.fallback = true;
                this.syncMedia();
            },
        );
        const video = managed.nativeElement;
        if (!video) {
            managed.dispose();
            throw new Error('Canvas Worker video bridge did not create an HTMLVideoElement.');
        }
        const host: HostVideo = {
            managed,
            video,
            framePending: false,
            frameHandle: null,
            usesVideoFrameCallback: false,
            fallback: false,
            loadFailed: false,
            detach: () => {},
        };
        const onPlay = () => {
            this.sendVideoState(id);
            this.scheduleVideoFrame(id);
        };
        const onPause = () => this.sendVideoState(id);
        const onLoadedData = () => {
            this.sendVideoState(id);
            this.captureVideoFrame(id);
        };
        const onTimeUpdate = () => this.sendVideoState(id);
        const onVolumeChange = () => this.sendVideoState(id);
        const onEnterPictureInPicture = () => {
            this.cancelVideoFrame(id);
            managed.pictureInPicture = true;
            managed.pictureInPicturePaused = video.paused;
            this.sendVideoState(id);
        };
        const onLeavePictureInPicture = () => {
            managed.pictureInPicture = false;
            managed.pictureInPicturePaused = undefined;
            this.sendVideoState(id);
            this.captureVideoFrame(id);
            this.scheduleVideoFrame(id);
        };
        video.addEventListener('play', onPlay);
        video.addEventListener('pause', onPause);
        video.addEventListener('loadeddata', onLoadedData);
        video.addEventListener('timeupdate', onTimeUpdate);
        video.addEventListener('volumechange', onVolumeChange);
        video.addEventListener('enterpictureinpicture', onEnterPictureInPicture);
        video.addEventListener('leavepictureinpicture', onLeavePictureInPicture);
        host.detach = () => {
            video.removeEventListener('play', onPlay);
            video.removeEventListener('pause', onPause);
            video.removeEventListener('loadeddata', onLoadedData);
            video.removeEventListener('timeupdate', onTimeUpdate);
            video.removeEventListener('volumechange', onVolumeChange);
            video.removeEventListener('enterpictureinpicture', onEnterPictureInPicture);
            video.removeEventListener('leavepictureinpicture', onLeavePictureInPicture);
        };
        this.videos.set(id, host);
        this.sendVideoState(id);
    }

    private handleVideoCommand(
        id: string,
        command: Extract<WorkerResponse, { type: 'bridge'; method: 'video-command' }>['command'],
        value?: number | boolean,
    ): void {
        const host = this.videos.get(id);
        if (!host) return;
        const { video } = host;
        if (command === 'play') {
            void video.play().then(
                () => {
                    if (this.videos.get(id) === host) this.sendVideoState(id);
                },
                (error: unknown) => {
                    if (this.videos.get(id) === host) this.sendVideoState(id, error);
                },
            );
        } else if (command === 'pause') video.pause();
        else if (command === 'seek' && typeof value === 'number' && Number.isFinite(value))
            video.currentTime = Math.max(0, value);
        else if (command === 'muted' && typeof value === 'boolean') video.muted = value;
        else if (command === 'loop' && typeof value === 'boolean') video.loop = value;
        else if (command === 'capture') this.captureVideoFrame(id);
        else if (command === 'fullscreen') this.setVideoFullscreen(id, value === true);
    }

    private scheduleVideoFrame(id: string): void {
        const host = this.videos.get(id);
        if (
            !host ||
            host.fallback ||
            host.managed.pictureInPicture ||
            host.video.paused ||
            host.frameHandle !== null
        )
            return;
        const requestVideoFrame = host.video.requestVideoFrameCallback;
        if (typeof requestVideoFrame === 'function') {
            host.usesVideoFrameCallback = true;
            host.frameHandle = requestVideoFrame.call(host.video, () => {
                host.frameHandle = null;
                this.captureVideoFrame(id);
                this.scheduleVideoFrame(id);
            });
        } else {
            host.usesVideoFrameCallback = false;
            host.frameHandle = requestAnimationFrame(() => {
                host.frameHandle = null;
                this.captureVideoFrame(id);
                this.scheduleVideoFrame(id);
            });
        }
    }

    private cancelVideoFrame(id: string): void {
        const host = this.videos.get(id);
        if (!host || host.frameHandle === null) return;
        if (host.usesVideoFrameCallback && host.video.cancelVideoFrameCallback)
            host.video.cancelVideoFrameCallback(host.frameHandle);
        else cancelAnimationFrame(host.frameHandle);
        host.frameHandle = null;
    }

    private captureVideoFrame(id: string): void {
        const host = this.videos.get(id);
        if (
            !host ||
            host.fallback ||
            host.managed.pictureInPicture ||
            host.framePending ||
            host.video.readyState < 2
        )
            return;
        host.framePending = true;
        void createImageBitmap(host.video).then(
            (frame) => {
                host.framePending = false;
                if (
                    this.disposed ||
                    this.videos.get(id) !== host ||
                    host.fallback ||
                    host.managed.pictureInPicture
                ) {
                    frame.close();
                    return;
                }
                this.post(
                    {
                        type: 'video-frame',
                        id,
                        frame,
                        state: this.readVideoState(
                            host.video,
                            Boolean(host.fullscreenCleanup),
                            false,
                        ),
                    },
                    [frame],
                );
            },
            (error: unknown) => {
                host.framePending = false;
                this.reportError(error);
            },
        );
    }

    private sendVideoState(id: string, error?: unknown, loadFailed?: boolean): void {
        const host = this.videos.get(id);
        if (!host) return;
        const state = this.readVideoState(
            host.video,
            Boolean(host.fullscreenCleanup),
            host.managed.pictureInPicture === true,
        );
        if (error !== undefined && error !== null)
            state.error = error instanceof Error ? error.message : String(error);
        if (loadFailed !== undefined) state.loadFailed = loadFailed;
        this.post({ type: 'video-state', id, state });
    }

    private readVideoState(
        video: HTMLVideoElement,
        fullscreen: boolean,
        pictureInPicture: boolean,
    ): WorkerVideoState {
        return {
            readyState: video.readyState,
            seeking: video.seeking,
            videoWidth: video.videoWidth,
            videoHeight: video.videoHeight,
            currentTime: video.currentTime,
            duration: Number.isFinite(video.duration) ? video.duration : 0,
            paused: video.paused,
            ended: video.ended,
            muted: video.muted,
            loop: video.loop,
            fullscreen,
            pictureInPicture,
        };
    }

    private setVideoFullscreen(id: string, enabled: boolean): void {
        const host = this.videos.get(id);
        if (!host) return;
        const { video } = host;
        if (!enabled) {
            host.fullscreenCleanup?.();
            return;
        }
        if (host.fullscreenCleanup) return;
        const document = video.ownerDocument;
        if (!document.body) {
            this.sendVideoState(id, new Error('Video fullscreen requires a document body.'));
            return;
        }
        const previousStyle = video.getAttribute('style');
        const previousControls = video.controls;
        const cleanup = () => {
            document.removeEventListener('fullscreenchange', handleFullscreenChange);
            video.controls = previousControls;
            if (previousStyle === null) video.removeAttribute('style');
            else video.setAttribute('style', previousStyle);
            video.remove();
            host.fullscreenCleanup = undefined;
            host.managed.fullscreenCleanup = undefined;
            this.syncMedia();
            this.sendVideoState(id);
        };
        const handleFullscreenChange = () => {
            if (document.fullscreenElement !== video) cleanup();
        };
        host.fullscreenCleanup = cleanup;
        host.managed.fullscreenCleanup = cleanup;
        document.addEventListener('fullscreenchange', handleFullscreenChange);
        video.controls = true;
        video.style.cssText =
            'position:fixed;inset:0;width:100%;height:100%;object-fit:contain;background:#000;z-index:2147483647';
        document.body.appendChild(video);
        this.sendVideoState(id);
        if (typeof video.requestFullscreen === 'function') {
            void video.requestFullscreen().catch((error: unknown) => {
                cleanup();
                this.sendVideoState(id, error);
            });
        } else {
            cleanup();
            this.sendVideoState(
                id,
                new Error('Native video fullscreen is not supported by this browser.'),
            );
        }
    }

    private disposeVideo(id: string): void {
        const host = this.videos.get(id);
        if (!host) return;
        host.fullscreenCleanup?.();
        this.cancelVideoFrame(id);
        host.detach();
        host.managed.dispose();
        this.videos.delete(id);
        this.media.get(id)?.wrapper.remove();
        this.media.delete(id);
    }

    private syncMedia(): void {
        const active = new Set<string>();
        for (const item of this.mediaLayouts) {
            const host = item.type === 'video' ? this.videos.get(item.id) : undefined;
            if (
                item.type === 'video' &&
                (!host || !host.fallback || host.loadFailed || host.managed.src !== item.src)
            )
                continue;
            active.add(item.id);
            let media = this.media.get(item.id);
            if (media && (media.src !== item.src || media.type !== item.type)) {
                media.wrapper.remove();
                this.media.delete(item.id);
                media = undefined;
            }
            if (!media) {
                const document = this.options.overlay.ownerDocument;
                const wrapper = document.createElement('div');
                const image = item.type === 'image' ? document.createElement('img') : undefined;
                const element = image ?? host?.video;
                if (!element) throw new Error('Canvas Worker media element is unavailable.');
                media = { src: item.src, type: item.type, wrapper, element };
                const created = media;
                wrapper.setAttribute('aria-hidden', 'true');
                wrapper.dataset.canvasUiMedia = item.type;
                Object.assign(wrapper.style, {
                    position: 'absolute',
                    left: '0',
                    top: '0',
                    transformOrigin: '0 0',
                    overflow: 'hidden',
                    pointerEvents: 'none',
                });
                Object.assign(element.style, {
                    display: 'block',
                    width: '100%',
                    height: '100%',
                    pointerEvents: 'none',
                });
                if (image) {
                    image.onload = () => {
                        if (this.media.get(item.id) !== created) return;
                        this.syncMedia();
                    };
                    image.onerror = () => {
                        if (this.media.get(item.id) !== created) return;
                        this.post({ type: 'image-fallback-error', id: item.id, src: item.src });
                    };
                    image.src = item.src;
                }
                wrapper.appendChild(element);
                this.options.overlay.appendChild(wrapper);
                this.media.set(item.id, media);
            }
            const { layout } = item;
            Object.assign(media.wrapper.style, {
                display: layout.visible ? 'block' : 'none',
                width: `${layout.width}px`,
                height: `${layout.height}px`,
                transform: `matrix(${layout.transform.join(',')})`,
                clipPath: layout.clipPath ?? '',
                zIndex: String(layout.popupLayer ?? 0),
                opacity: String(item.opacity),
            });
            if (!host?.fullscreenCleanup) {
                if (media.element.parentElement !== media.wrapper) {
                    media.wrapper.appendChild(media.element);
                    if (media.carouselCanvas) media.wrapper.appendChild(media.carouselCanvas);
                }
                media.element.style.objectFit = item.objectFit;
                const sourceWidth =
                    media.type === 'image'
                        ? (media.element as HTMLImageElement).naturalWidth
                        : (media.element as HTMLVideoElement).videoWidth;
                const sourceHeight =
                    media.type === 'image'
                        ? (media.element as HTMLImageElement).naturalHeight
                        : (media.element as HTMLVideoElement).videoHeight;
                const position =
                    sourceWidth > 0 && sourceHeight > 0 && layout.width > 0 && layout.height > 0
                        ? getMediaFitGeometry(
                              sourceWidth,
                              sourceHeight,
                              layout.width,
                              layout.height,
                              item.objectFit,
                              item.objectPosition,
                          )
                        : { alignmentX: 0.5, alignmentY: 0.5 };
                media.element.style.objectPosition = `${position.alignmentX * 100}% ${position.alignmentY * 100}%`;
                const barHeight = item.controlsVisible
                    ? videoControlsLayout(layout.width, layout.height, 0).bar.height
                    : 0;
                media.element.style.clipPath = barHeight ? `inset(0 0 ${barHeight}px 0)` : '';
            }
            this.syncMediaCarouselControls(media, item);
        }
        for (const [id, media] of this.media) {
            if (active.has(id)) continue;
            media.wrapper.remove();
            this.media.delete(id);
        }
    }

    private syncMediaCarouselControls(media: HostMedia, item: WorkerMediaLayout): void {
        const controls = item.carouselControls;
        const { layout } = item;
        if (!controls?.length || !layout.visible || layout.width <= 0 || layout.height <= 0) {
            media.carouselCanvas?.remove();
            media.carouselCanvas = undefined;
            return;
        }
        const [a, b, c, d, e, f] = layout.transform;
        const determinant = a * d - b * c;
        if (!Number.isFinite(determinant) || determinant === 0) {
            media.carouselCanvas?.remove();
            media.carouselCanvas = undefined;
            return;
        }
        let canvas = media.carouselCanvas;
        if (!canvas) {
            canvas = this.options.overlay.ownerDocument.createElement('canvas');
            Object.assign(canvas.style, {
                position: 'absolute',
                left: '0',
                top: '0',
                width: '100%',
                height: '100%',
                pointerEvents: 'none',
            });
            setThemeCanvasSource(canvas, this.options.canvas);
            media.wrapper.appendChild(canvas);
            media.carouselCanvas = canvas;
        }
        const ratio = this.options.pixelRatio;
        canvas.width = Math.ceil(layout.width * ratio);
        canvas.height = Math.ceil(layout.height * ratio);
        const context = canvas.getContext('2d');
        if (!context) throw new Error('Canvas Worker carousel overlay context is unavailable.');
        context.setTransform(ratio, 0, 0, ratio, 0, 0);
        context.transform(
            d / determinant,
            -b / determinant,
            -c / determinant,
            a / determinant,
            (c * f - d * e) / determinant,
            (b * e - a * f) / determinant,
        );
        for (const control of controls) {
            context.save();
            context.transform(...control.transform);
            drawCarouselControls(context, control.props);
            context.restore();
        }
    }

    private restoreAccessibility(snapshot: AccessibilitySnapshot): AccessibilitySnapshot {
        const restoreAction = (value: unknown): unknown => {
            if (typeof value !== 'object' || value === null) return value;
            if ('__canvasWorkerCallback' in value) {
                const callbackId = Number(value.__canvasWorkerCallback);
                return (...args: unknown[]) =>
                    this.post({
                        type: 'bridge-event',
                        id: 'accessibility',
                        event: String(callbackId),
                        value: args,
                    });
            }
            if (Array.isArray(value)) return value.map(restoreAction);
            return Object.fromEntries(
                Object.entries(value).map(([key, item]) => [key, restoreAction(item)]),
            );
        };
        return restoreAction(snapshot) as AccessibilitySnapshot;
    }

    private sendBridgeEvent(id: string, event: string, value?: unknown): void {
        this.post({ type: 'bridge-event', id, event, value });
    }

    private createFrameContext(
        deltaTime: number,
        renderStats: CanvasFrameContext['renderStats'],
    ): CanvasFrameContext {
        return {
            deltaTime,
            renderStats,
            getNode: (key): CanvasFrameNode | undefined => this.treeNodes.get(key),
            setNodeTransform: (key, transform) => {
                if (!this.treeNodes.has(key)) return false;
                this.post({ type: 'set-transform', key, transform: { ...transform } });
                return true;
            },
            setNodeTransforms: (updates) => {
                this.post({
                    type: 'set-transforms',
                    updates: Object.fromEntries(
                        Object.entries(updates).map(([key, transform]) => [key, { ...transform }]),
                    ),
                });
            },
            clearNodeTransform: (key) => {
                if (!this.treeNodes.has(key)) return false;
                this.post({ type: 'clear-transform', key });
                return true;
            },
            requestRender: () => this.requestRender(),
        };
    }

    private post(request: WorkerRequest, transfer: Transferable[] = []): boolean {
        if (this.disposed) return false;
        try {
            this.worker.postMessage(request, transfer);
            return true;
        } catch (error) {
            this.reportError(error);
            return false;
        }
    }

    private readonly handleError = (event: ErrorEvent): void => {
        this.reportError(event.error ?? new Error(event.message));
    };

    private reportError(error: unknown): void {
        console.error('[canvas-ui] Worker renderer failed:', error);
    }
}

function escapeWorkerObject(value: Record<string, unknown>): Record<string, unknown> {
    if (
        Object.hasOwn(value, '__canvasWorkerCallback') ||
        Object.hasOwn(value, '__canvasWorkerFormController') ||
        Object.hasOwn(value, '__canvasWorkerPlainObject')
    ) {
        return { __canvasWorkerPlainObject: value };
    }
    return value;
}

function isHTMLCanvas(value: unknown): value is HTMLCanvasElement {
    return (
        typeof value === 'object' &&
        value !== null &&
        'nodeName' in value &&
        value.nodeName === 'CANVAS' &&
        'width' in value &&
        'height' in value &&
        typeof value.width === 'number' &&
        typeof value.height === 'number' &&
        'getContext' in value &&
        typeof value.getContext === 'function'
    );
}

function collectCustomProperties(style: CSSStyleDeclaration, tokens: Set<string>): void {
    for (let index = 0; index < style.length; index++) {
        const token = style.item(index);
        if (token.startsWith('--canvas-ui-')) tokens.add(token);
    }
}

function collectRuleProperties(rules: CSSRuleList, tokens: Set<string>): void {
    for (const rule of Array.from(rules)) {
        if ('style' in rule) collectCustomProperties((rule as CSSStyleRule).style, tokens);
        if ('cssRules' in rule) collectRuleProperties((rule as CSSGroupingRule).cssRules, tokens);
    }
}

function collectWorkerThemeColors(canvas: HTMLCanvasElement): Record<string, string> {
    const document = canvas.ownerDocument;
    const view = document.defaultView;
    if (!view) return {};
    const tokens = new Set<string>();
    for (let element: Element | null = canvas; element; element = element.parentElement) {
        if ('style' in element) collectCustomProperties((element as HTMLElement).style, tokens);
    }
    for (const sheet of Array.from(document.styleSheets)) {
        if (sheet.href) {
            try {
                if (new URL(sheet.href, document.baseURI).origin !== document.location.origin)
                    continue;
            } catch {
                continue;
            }
        }
        try {
            collectRuleProperties(sheet.cssRules, tokens);
        } catch {
            // Cross-origin or inaccessible stylesheet; skip.
        }
    }
    const computed = view.getComputedStyle(canvas);
    const colors: Record<string, string> = {};
    for (const token of tokens) {
        const value = computed.getPropertyValue(token).trim();
        if (value) colors[token] = value;
    }
    return colors;
}

function finiteDimension(value: unknown, name: string): number {
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
        throw new RangeError(`<CustomDraw> ${name} must be a non-negative finite number.`);
    }
    return value;
}

function isFormController(value: unknown): value is FormController {
    return (
        typeof value === 'object' &&
        value !== null &&
        'getValues' in value &&
        typeof value.getValues === 'function' &&
        'getFieldValue' in value &&
        typeof value.getFieldValue === 'function' &&
        'setFieldValue' in value &&
        typeof value.setFieldValue === 'function'
    );
}

function isFormValues(value: unknown): value is FormValues {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}
