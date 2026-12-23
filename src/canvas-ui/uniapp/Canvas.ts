import {
    defineComponent,
    getCurrentInstance,
    h,
    nextTick,
    onBeforeUnmount,
    onMounted,
    onUpdated,
    ref,
    watch,
    type PropType,
    type VNode as VueVNode,
} from 'vue';
import { CanvasEngine } from '../engine';
import { createWebTouch } from '../web/touch';
import { DEFAULT_FONT_FAMILY, setCanvasThemeColors } from '../components/draw-utils';
import NativeDatePicker from './NativeDatePicker.uvue';
import NativeTextControl from './NativeTextControl.uvue';
import NativeVideo from './NativeVideo.uvue';
import type {
    AccessibleControl,
    CanvasEventTarget,
    CanvasFrameHandler,
    CanvasPointerEvent,
    CanvasUIEvent,
    WebInputBridge,
    TextControlProps,
} from '../types';
import { compileVueChildren } from './compile';
import { overlayTextStyle } from '../input-bridge';
import { inputClearBounds } from '../components/Input/size';
import {
    createUniDateEvents,
    createUniNativeInputEvents,
    uniWebInputAlignment,
    type UniNativeInputEvent,
} from './input-events';
import { registerCanvasImageProvider } from '../image-assets';
import { UniAppImageProvider } from './image-assets';
import { nodeTransform } from '../engine/transform';
import { createHitSnapshot, type ComponentGuideSnapshotEntry } from '../engine/hit-test';
import { renderUniAppGuides } from './guides';
import { reuseVirtualGrids } from '../engine/vnodes';
import { createUniCarouselBindings } from './carousel-bindings';
import { resolveUniThemePalette, subscribeUniThemeChange } from './theme';
import { createUniVideoEvents } from './video-events';
import type { VNode } from '../types';
import type { SceneNode } from '../scene';
import {
    getTouchPoint,
    getUniPixelRatio,
    isUniMiniProgram,
    isUniNativeTextPlatform,
    touchCoordinates,
    UniInputBridge,
    type CanvasContext,
    type UniAppRuntime,
    type UniInputEntry,
    type UniCanvasElement,
    type UniAppFile,
    type UniTouchEvent,
} from './runtime';
import {
    closeUniAppMessage,
    registerUniAppMessageHost,
    setUniAppMessageHostCapacity,
    subscribeUniAppMessages,
    uniAppMessages,
} from './message';

declare const uni: UniAppRuntime;
declare const process: { env: { NODE_ENV?: string } };

let nextCanvasId = 1;

function messageLimit(height: number): number {
    return Math.max(1, Math.floor((height - 24) / 52));
}

function equivalentValue(left: unknown, right: unknown, ignoreGridCacheToken = false): boolean {
    if (left === right) return true;
    if (typeof left === 'function' && typeof right === 'function') return true;
    if (Array.isArray(left) && Array.isArray(right)) {
        return (
            left.length === right.length &&
            left.every((value, index) => equivalentValue(value, right[index]))
        );
    }
    if (
        left !== null &&
        right !== null &&
        typeof left === 'object' &&
        typeof right === 'object' &&
        Object.getPrototypeOf(left) === Object.prototype &&
        Object.getPrototypeOf(right) === Object.prototype
    ) {
        const leftKeys = Object.keys(left).filter(
            (key) => !ignoreGridCacheToken || key !== '_gridCacheToken',
        );
        const rightKeys = Object.keys(right).filter(
            (key) => !ignoreGridCacheToken || key !== '_gridCacheToken',
        );
        return (
            leftKeys.length === rightKeys.length &&
            leftKeys.every(
                (key) =>
                    Object.hasOwn(right, key) &&
                    equivalentValue(
                        (left as Record<string, unknown>)[key],
                        (right as Record<string, unknown>)[key],
                    ),
            )
        );
    }
    return false;
}

function equivalentTree(left: readonly VNode[], right: readonly VNode[]): boolean {
    return (
        left.length === right.length &&
        left.every((node, index) => {
            const previous = right[index];
            if (node === previous) return true;
            return (
                node.type === previous?.type &&
                node.key === previous.key &&
                // The token may change when an otherwise identical virtual grid is recompiled.
                equivalentValue(node.props, previous.props, node.type === 'grid') &&
                equivalentTree(node.children, previous.children)
            );
        })
    );
}

export interface UniAppCanvasProps {
    width: number;
    height: number;
    class?: string;
    style?: object | string;
    ariaLabel?: string;
    accessibility?: boolean;
    staticCache?: boolean;
    touchEnabled?: boolean;
    showGridGuides?: boolean;
    showComponentBounds?: boolean;
    inputBridge?: WebInputBridge<UniAppFile>;
    onReady?: () => void;
    onFrame?: CanvasFrameHandler;
    onEvent?: (event: CanvasUIEvent) => void;
}

export interface UniAppCanvasHandle {
    getContext(): CanvasRenderingContext2D | null;
    requestRender(): void;
}

export const Canvas = defineComponent({
    name: 'UniAppCanvas',
    props: {
        width: { type: Number, required: true },
        height: { type: Number, required: true },
        class: { type: String, default: undefined },
        style: { type: [Object, String] as PropType<object | string>, default: undefined },
        ariaLabel: { type: String, default: 'Canvas' },
        accessibility: { type: Boolean, default: false },
        staticCache: { type: Boolean, default: false },
        touchEnabled: { type: Boolean, default: false },
        showGridGuides: { type: Boolean, default: false },
        showComponentBounds: { type: Boolean, default: false },
        inputBridge: {
            type: Object as PropType<WebInputBridge<UniAppFile>>,
            default: undefined,
        },
        onReady: { type: Function as PropType<() => void>, default: undefined },
        onFrame: { type: Function as PropType<CanvasFrameHandler>, default: undefined },
        onEvent: { type: Function as PropType<(event: CanvasUIEvent) => void>, default: undefined },
    },
    setup(props, { slots, expose }) {
        const instance = getCurrentInstance();
        const webCanvas = typeof window !== 'undefined' && typeof document !== 'undefined';
        const canvasRef = ref<unknown>(null);
        let stopWebScroll: (() => void) | undefined;
        let stopThemeWatch: (() => void) | undefined;
        const miniProgramCanvas = isUniMiniProgram();
        const nativeTextControls = isUniNativeTextPlatform();
        const canvasId = `web-canvas-ui-${++nextCanvasId}`;
        const activePointers = new Set<number>();
        const inputRevision = ref(0);
        const componentGuides = ref<ComponentGuideSnapshotEntry[]>([]);
        let guideRevision = -1;
        const messageRevision = ref(0);
        const pressedControl = ref<string | null>(null);
        let activePressedControl: AccessibleControl | null = null;
        const releasePressed = (id: string) => {
            if (activePressedControl?.id !== id) return;
            activePressedControl.setPressed?.(false);
            activePressedControl = null;
            pressedControl.value = null;
        };
        const startPressed = (control: AccessibleControl) => {
            if (control.disabled || (!control.pressedFeedback && !control.setPressed)) return;
            if (activePressedControl?.id === control.id) return;
            if (activePressedControl) releasePressed(activePressedControl.id);
            activePressedControl = control;
            pressedControl.value = control.id;
            control.setPressed?.(true);
        };
        let canvasBounds = { left: 0, top: 0, width: props.width, height: props.height };
        let context: CanvasRenderingContext2D | null = null;
        let engine: CanvasEngine | null = null;
        let webTouch: ReturnType<typeof createWebTouch> | null = null;
        const gesturePointers = new Set<number>();
        let unregisterImageProvider: (() => void) | undefined;
        let mounted = false;
        let renderedTree: ReturnType<typeof compileVueChildren> = [];
        let pixelRatio = 1;
        let ownedBridge: WebInputBridge<UniAppFile> | null = null;
        let defaultInputBridge: UniInputBridge | null = null;
        const carouselBindings = createUniCarouselBindings(canvasId, () => engine);
        let engineTree: ReturnType<typeof compileVueChildren> = [];
        const nativeEvents = createUniNativeInputEvents(() => defaultInputBridge);
        const dateEvents = createUniDateEvents(() => defaultInputBridge);
        const videoEvents = createUniVideoEvents(() => engine?.requestRender());
        let pendingTouchEvents: Array<() => void> | null = null;
        let unregisterMessageHost: (() => void) | undefined;
        const unsubscribeMessages = subscribeUniAppMessages(() => messageRevision.value++);
        let touchBoundsReady = false;
        type Callback = (...args: unknown[]) => unknown;
        type CallbackSlot = { current: Callback; invoke: Callback };
        let callbacks = new Map<string, CallbackSlot>();
        const callbackFreeNodes = new WeakSet<VNode>();
        let callbackDrawChanged = false;

        const stabilizeCallbacks = (nodes: VNode[]): VNode[] => {
            const nextCallbacks = new Map<string, CallbackSlot>();
            const visit = (children: VNode[], parent: string): VNode[] =>
                children.map((node, index) => {
                    if (callbackFreeNodes.has(node)) return node;
                    const path = `${parent}/${index}:${node.type}:${JSON.stringify(node.key)}`;
                    let nextProps = node.props;
                    for (const [name, value] of Object.entries(node.props)) {
                        if (typeof value !== 'function') continue;
                        const key = `${path}:${name}`;
                        let slot = callbacks.get(key);
                        if (!slot) {
                            slot = {
                                current: value as Callback,
                                invoke: (...args) => Reflect.apply(slot!.current, undefined, args),
                            };
                        } else if (slot.current !== value) {
                            slot.current = value as Callback;
                            if (!/^on[A-Z]/.test(name)) callbackDrawChanged = true;
                        }
                        nextCallbacks.set(key, slot);
                        if (nextProps === node.props) nextProps = { ...node.props };
                        nextProps[name] = slot.invoke;
                    }
                    const nextChildren = visit(node.children, path);
                    if (
                        nextProps === node.props &&
                        nextChildren.every(
                            (child, childIndex) => child === node.children[childIndex],
                        )
                    ) {
                        callbackFreeNodes.add(node);
                        return node;
                    }
                    return { ...node, props: nextProps, children: nextChildren };
                });
            const result = visit(nodes, 'root');
            callbacks = nextCallbacks;
            return result;
        };

        const target: CanvasEventTarget = {
            get width() {
                return Math.round(props.width * pixelRatio);
            },
            get height() {
                return Math.round(props.height * pixelRatio);
            },
            getBoundingClientRect: () => ({
                ...canvasBounds,
            }),
            setPointerCapture: (pointerId) => activePointers.add(pointerId),
            hasPointerCapture: (pointerId) => activePointers.has(pointerId),
            releasePointerCapture: (pointerId) => activePointers.delete(pointerId),
        };

        const pointerEvent = (
            event: UniTouchEvent,
            pointerType: 'touch' | 'mouse' = 'touch',
            ended = false,
            overlay = false,
        ): CanvasPointerEvent | null => {
            const point = getTouchPoint(event);
            if (!point) return null;
            const element = canvasRef.value as UniCanvasElement | null;
            const bounds =
                element?.getBoundingClientRect?.() ??
                uni.getElementById?.(canvasId)?.getBoundingClientRect?.() ??
                (overlay ? undefined : event.currentTarget?.getBoundingClientRect?.());
            if (bounds)
                canvasBounds = {
                    left: bounds.left,
                    top: bounds.top,
                    width: bounds.width ?? canvasBounds.width,
                    height: bounds.height ?? canvasBounds.height,
                };
            if (bounds) touchBoundsReady = true;
            const coordinates = touchCoordinates(point);
            return {
                currentTarget: target,
                clientX: coordinates.x,
                clientY: coordinates.y,
                pointerId: point.identifier ?? 1,
                pointerType,
                pressure: point.force ?? (ended ? 0 : 0.5),
                isPrimary: true,
                button: 0,
                buttons: ended ? 0 : 1,
                preventDefault: () => event.preventDefault?.(),
            };
        };
        const touchStart = (event: UniTouchEvent, overlay = false) => {
            const normalized = pointerEvent(event, 'touch', false, overlay);
            if (!normalized) return;
            const enabled = props.touchEnabled;
            const down = () => {
                if (!engine) return;
                if (webCanvas) normalized.touchDragEnabled = enabled;
                else normalized.touchMenuDragEnabled = enabled;
                if (enabled) {
                    webTouch ??= createWebTouch(engine);
                    gesturePointers.add(normalized.pointerId);
                    webTouch.down(normalized);
                } else engine.pointerDown(normalized);
            };
            if (pendingTouchEvents) {
                pendingTouchEvents.push(down);
                return;
            }
            if (touchBoundsReady) {
                down();
                return;
            }
            const query = uni.createSelectorQuery?.();
            if (!query) {
                console.error(
                    '[canvas-ui/uniapp] Cannot determine canvas bounds for touch events.',
                );
                return;
            }
            pendingTouchEvents = [down];
            const scopedQuery = instance?.proxy ? query.in(instance.proxy) : query;
            scopedQuery
                .select(`#${canvasId}`)
                .boundingClientRect((bounds) => {
                    const events = pendingTouchEvents;
                    pendingTouchEvents = null;
                    if (!mounted || !events) return;
                    if (!bounds || !bounds.width || !bounds.height) {
                        console.error('[canvas-ui/uniapp] Failed to measure canvas bounds.');
                        return;
                    }
                    canvasBounds = bounds;
                    touchBoundsReady = true;
                    events.forEach((dispatch) => dispatch());
                })
                .exec();
        };
        const touchMove = (event: UniTouchEvent, overlay = false) => {
            const normalized = pointerEvent(event, 'touch', false, overlay);
            if (!normalized) return;
            const move = () => {
                if (webCanvas)
                    normalized.touchDragEnabled = gesturePointers.has(normalized.pointerId);
                else normalized.touchMenuDragEnabled = gesturePointers.has(normalized.pointerId);
                if (gesturePointers.has(normalized.pointerId)) webTouch?.move(normalized);
                else engine?.pointerMove(normalized);
            };
            if (pendingTouchEvents) pendingTouchEvents.push(move);
            else if (touchBoundsReady) move();
        };
        const touchEnd = (event: UniTouchEvent, overlay = false) => {
            const normalized = pointerEvent(event, 'touch', true, overlay);
            const end = () => {
                if (normalized) {
                    if (webCanvas)
                        normalized.touchDragEnabled = gesturePointers.has(normalized.pointerId);
                    else
                        normalized.touchMenuDragEnabled = gesturePointers.has(normalized.pointerId);
                    if (gesturePointers.delete(normalized.pointerId)) webTouch?.up(normalized);
                    else engine?.pointerUp(normalized);
                } else {
                    webTouch?.clear();
                    gesturePointers.clear();
                }
                activePointers.clear();
                touchBoundsReady = false;
            };
            if (pendingTouchEvents) pendingTouchEvents.push(end);
            else end();
        };
        const touchCancel = (event: UniTouchEvent, overlay = false) => {
            const normalized = pointerEvent(event, 'touch', true, overlay);
            const cancel = () => {
                if (normalized) {
                    if (webCanvas)
                        normalized.touchDragEnabled = gesturePointers.has(normalized.pointerId);
                    else
                        normalized.touchMenuDragEnabled = gesturePointers.has(normalized.pointerId);
                    if (gesturePointers.delete(normalized.pointerId))
                        webTouch?.up(normalized, true);
                    else engine?.pointerUp(normalized, true);
                } else {
                    webTouch?.clear();
                    gesturePointers.clear();
                }
                activePointers.clear();
                touchBoundsReady = false;
            };
            if (pendingTouchEvents) pendingTouchEvents.push(cancel);
            else cancel();
        };
        const mousePointerEvent = (event: PointerEvent, overlay = false): CanvasPointerEvent => {
            const bounds =
                (canvasRef.value as UniCanvasElement | null)?.getBoundingClientRect?.() ??
                uni.getElementById?.(canvasId)?.getBoundingClientRect?.() ??
                (overlay
                    ? undefined
                    : (event.currentTarget as Element | null)?.getBoundingClientRect());
            if (bounds)
                canvasBounds = {
                    left: bounds.left,
                    top: bounds.top,
                    width: bounds.width,
                    height: bounds.height,
                };
            return {
                currentTarget: target,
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
        };
        const pointerDown = (event: PointerEvent, overlay = false) => {
            if (event.pointerType === 'touch') return;
            if (event.button === 0)
                (event.currentTarget as Element | null)?.setPointerCapture?.(event.pointerId);
            engine?.pointerDown(mousePointerEvent(event, overlay));
        };
        const pointerMove = (event: PointerEvent, overlay = false) => {
            if (event.pointerType !== 'touch')
                engine?.pointerMove(mousePointerEvent(event, overlay));
        };
        const pointerUp = (event: PointerEvent, overlay = false) => {
            if (event.pointerType !== 'touch') engine?.pointerUp(mousePointerEvent(event, overlay));
        };
        const pointerCancel = (event: PointerEvent, overlay = false) => {
            if (event.pointerType !== 'touch')
                engine?.pointerUp(mousePointerEvent(event, overlay), true);
        };
        const pointerLeave = (event: PointerEvent) => {
            if (event.pointerType !== 'touch') engine?.pointerLeave(event.pointerType);
        };
        const wheel = (event: WheelEvent, overlay = false) => {
            const bounds =
                (canvasRef.value as UniCanvasElement | null)?.getBoundingClientRect?.() ??
                uni.getElementById?.(canvasId)?.getBoundingClientRect?.() ??
                (overlay
                    ? undefined
                    : (event.currentTarget as Element | null)?.getBoundingClientRect());
            if (bounds)
                canvasBounds = {
                    left: bounds.left,
                    top: bounds.top,
                    width: bounds.width,
                    height: bounds.height,
                };
            engine?.wheel({
                currentTarget: target,
                clientX: event.clientX,
                clientY: event.clientY,
                deltaY: event.deltaY,
                preventDefault: () => event.preventDefault(),
            });
        };

        const destroyEngine = () => {
            webTouch?.clear();
            webTouch = null;
            gesturePointers.clear();
            if (context) setCanvasThemeColors(context.canvas, null);
            engine?.destroy();
            engine = null;
            unregisterImageProvider?.();
            unregisterImageProvider = undefined;
            carouselBindings.destroy();
            ownedBridge?.destroy();
            ownedBridge = null;
            defaultInputBridge = null;
            context = null;
        };
        const resizeCanvas = () => {
            if (!context || !engine) return;
            const canvas = context.canvas as unknown as UniCanvasElement;
            const ratio = getUniPixelRatio();
            pixelRatio = ratio;
            canvasBounds = {
                ...canvasBounds,
                width: props.width,
                height: props.height,
            };
            canvas.width = Math.round(props.width * ratio);
            canvas.height = Math.round(props.height * ratio);
            context.scale(ratio, ratio);
            engine.setPixelRatio(ratio);
            engine.requestRender();
        };

        const requestFrame =
            (canvasContext: CanvasContext | null) =>
            (callback: FrameRequestCallback): number => {
                if (canvasContext?.requestAnimationFrame)
                    return canvasContext.requestAnimationFrame(callback);
                if (typeof globalThis.requestAnimationFrame === 'function')
                    return globalThis.requestAnimationFrame(callback);
                return globalThis.setTimeout(() => callback(Date.now()), 16);
            };
        const cancelFrame =
            (canvasContext: CanvasContext | null) =>
            (handle: number): void => {
                if (canvasContext?.cancelAnimationFrame) {
                    canvasContext.cancelAnimationFrame(handle);
                    return;
                }
                if (typeof globalThis.cancelAnimationFrame === 'function')
                    globalThis.cancelAnimationFrame(handle);
                else globalThis.clearTimeout(handle);
            };
        const resolveCanvasContext = (): CanvasContext | null => {
            const direct =
                canvasRef.value ??
                uni.getElementById?.(canvasId) ??
                uni.getElementById?.(`uni-${canvasId}`);
            if (!direct || typeof direct !== 'object' || !('getContext' in direct)) return null;
            return direct as CanvasContext;
        };
        const initializeCanvas = (resolvedContext: CanvasContext | null) => {
            if (!mounted) return;
            const canvasContext = resolvedContext ?? resolveCanvasContext();
            if (!canvasContext) return;
            const nextContext = canvasContext.getContext('2d');
            if (!nextContext) {
                console.error('[canvas-ui/uniapp] Canvas 2D context is unavailable.', {
                    id: canvasId,
                });
                return;
            }
            if (engine && context === nextContext) return;
            destroyEngine();
            context = nextContext as unknown as CanvasRenderingContext2D;
            if (canvasContext.createImage)
                unregisterImageProvider = registerCanvasImageProvider(
                    context,
                    new UniAppImageProvider(() => canvasContext.createImage!()),
                );
            defaultInputBridge = props.inputBridge
                ? null
                : new UniInputBridge(() => inputRevision.value++, instance?.proxy);
            ownedBridge = defaultInputBridge;
            const ratio = getUniPixelRatio();
            pixelRatio = ratio;
            const canvas = nextContext.canvas;
            canvasBounds = {
                ...canvasBounds,
                width: props.width,
                height: props.height,
            };
            canvas.width = Math.round(props.width * ratio);
            canvas.height = Math.round(props.height * ratio);
            nextContext.scale(ratio, ratio);
            engine = new CanvasEngine(
                context,
                props.inputBridge ?? defaultInputBridge!,
                (time, frameContext) => props.onFrame?.(time, frameContext),
                ratio,
                (event) => props.onEvent?.(event),
                props.accessibility,
                {
                    requestAnimationFrame: requestFrame(canvasContext),
                    cancelAnimationFrame: cancelFrame(canvasContext),
                },
            );
            engine.setStaticCacheEnabled(props.staticCache);
            setCanvasThemeColors(canvas, resolveUniThemePalette(props.class));
            engine.update(renderedTree);
            engineTree = renderedTree;
            carouselBindings.sync(renderedTree);
            engine.start(() => {
                if (
                    process.env.NODE_ENV !== 'development' ||
                    !props.showComponentBounds ||
                    !engine ||
                    engine.scene.hitRevision === guideRevision
                )
                    return;
                const snapshot = createHitSnapshot(engine.scene, true);
                guideRevision = snapshot.revision;
                componentGuides.value = snapshot.componentGuides ?? [];
            });
            props.onReady?.();
        };

        const initialize = () => {
            if (typeof uni.createCanvasContextAsync !== 'function') {
                initializeCanvas(resolveCanvasContext());
                return;
            }
            uni.createCanvasContextAsync({
                id: canvasId,
                component: instance?.proxy,
                success: initializeCanvas,
                fail: (error) => {
                    console.error('[canvas-ui/uniapp] Failed to initialize Canvas.', error);
                    initializeCanvas(resolveCanvasContext());
                },
            });
        };
        expose({
            getContext: () => context,
            requestRender: () => engine?.requestRender(),
        } satisfies UniAppCanvasHandle);

        const syncTheme = () => {
            if (nativeTextControls) inputRevision.value++;
            if (!context) return;
            setCanvasThemeColors(context.canvas, resolveUniThemePalette(props.class));
            engine?.requestRender();
        };

        onMounted(() => {
            stopWebScroll = nativeEvents.observeWebScroll(instance?.proxy?.$el);
            stopThemeWatch = subscribeUniThemeChange(syncTheme);
            mounted = true;
            if (miniProgramCanvas) {
                console.error(
                    '[canvas-ui/uniapp] Canvas is not supported on mini programs. Use WCanvas.uvue instead.',
                );
                return;
            }
            unregisterMessageHost = registerUniAppMessageHost(canvasId, messageLimit(props.height));
            void nextTick(() => {
                const canvasContext = resolveCanvasContext();
                if (canvasContext) initializeCanvas(canvasContext);
                else initialize();
            });
        });
        onUpdated(() => {
            if (!equivalentTree(renderedTree, engineTree)) {
                engine?.update(renderedTree);
                engineTree = renderedTree;
            } else if (callbackDrawChanged) engine?.requestRender();
            callbackDrawChanged = false;
            carouselBindings.sync(renderedTree);
        });
        watch(
            () => [props.width, props.height] as const,
            () => {
                if (mounted) {
                    setUniAppMessageHostCapacity(canvasId, messageLimit(props.height));
                    resizeCanvas();
                }
            },
            { flush: 'post' },
        );
        watch(
            () => props.class,
            () => syncTheme(),
            { flush: 'post' },
        );
        watch(
            () => props.staticCache,
            (enabled) => engine?.setStaticCacheEnabled(enabled),
            { flush: 'post' },
        );
        watch(
            () => props.accessibility,
            (enabled) => engine?.setAccessibilityEnabled(enabled),
            { flush: 'post' },
        );
        watch(
            () => props.showComponentBounds,
            (enabled) => {
                guideRevision = -1;
                if (enabled && process.env.NODE_ENV === 'development') engine?.requestRender();
                else componentGuides.value = [];
            },
            { flush: 'post' },
        );
        onBeforeUnmount(() => {
            stopWebScroll?.();
            stopThemeWatch?.();
            stopThemeWatch = undefined;
            mounted = false;
            unregisterMessageHost?.();
            unregisterMessageHost = undefined;
            unsubscribeMessages();
            pendingTouchEvents = null;
            activePointers.clear();
            if (activePressedControl) releasePressed(activePressedControl.id);
            destroyEngine();
        });

        return (): VueVNode => {
            if (miniProgramCanvas) return h('view');
            const messageEntries = uniAppMessages(canvasId);
            const messageWidth = Math.min(320, Math.max(1, props.width - 32));
            const visibleMessages = messageEntries.slice(-messageLimit(props.height));
            const messageNodes: VNode[] = visibleMessages.map((entry, index) => ({
                type: 'alert',
                key: entry.id,
                props: {
                    x: (props.width - messageWidth) / 2,
                    y: 16 + index * 52,
                    width: messageWidth,
                    height: 44,
                    type: entry.type,
                    title: entry.content,
                    closable: entry.closable,
                    closeLabel: entry.closeLabel,
                    onClose: () => closeUniAppMessage(entry.id),
                },
                children: [],
            }));
            renderedTree = reuseVirtualGrids(
                stabilizeCallbacks([
                    ...compileVueChildren(slots.default?.() ?? []),
                    ...messageNodes,
                ]),
                renderedTree,
            );
            const nativeInputs = defaultInputBridge
                ?.entries()
                .map((entry) => renderNativeInput(entry));
            const accessibilityControls = defaultInputBridge
                ?.accessibilitySnapshot()
                .controls.map((control) =>
                    control.kind === 'search'
                        ? h('input', {
                              key: control.id,
                              value: String(control.value ?? ''),
                              placeholder: control.label,
                              'aria-label': props.accessibility ? control.label : undefined,
                              disabled: control.disabled,
                              focus: true,
                              autofocus: true,
                              onFocus: control.focus,
                              onBlur: control.blur,
                              onInput: (event: {
                                  detail?: { value?: string };
                                  target?: { value?: string };
                              }) => {
                                  const value = event.detail?.value ?? event.target?.value;
                                  if (typeof value !== 'string') {
                                      console.error(
                                          '[canvas-ui/uniapp] Invalid dropdown search value.',
                                          event,
                                      );
                                      return;
                                  }
                                  control.change?.(value);
                              },
                              onKeydown: (event: KeyboardEvent) => {
                                  if (event.isComposing) return;
                                  if (event.key === 'Escape' && control.close) {
                                      event.preventDefault();
                                      event.stopPropagation();
                                      control.close();
                                  } else if (
                                      event.key === 'ArrowDown' ||
                                      event.key === 'ArrowUp' ||
                                      event.key === 'Enter'
                                  ) {
                                      event.preventDefault();
                                      event.stopPropagation();
                                      control.keyDown?.(event.key);
                                  }
                              },
                              style: {
                                  position: 'absolute',
                                  left: '0',
                                  top: '0',
                                  width: `${control.layout.width}px`,
                                  height: `${control.layout.height}px`,
                                  transform: `matrix(${control.layout.transform.join(',')})`,
                                  transformOrigin: '0 0',
                                  display: control.layout.visible ? 'block' : 'none',
                                  margin: '0',
                                  padding: '0 8px',
                                  border: '0',
                                  outline: 'none',
                                  backgroundColor: '#fff',
                                  color: '#333',
                                  fontSize: '14px',
                                  fontFamily: DEFAULT_FONT_FAMILY,
                                  boxShadow: 'inset 0 -1px #e3e7ed',
                                  boxSizing: 'border-box',
                                  zIndex: (control.layout.popupLayer ?? 0) + 1,
                              },
                          })
                        : h(props.accessibility ? 'button' : 'view', {
                              key: control.id,
                              'aria-label': props.accessibility ? control.label : undefined,
                              'aria-checked':
                                  !props.accessibility || control.checked === undefined
                                      ? undefined
                                      : String(control.checked),
                              'aria-disabled':
                                  props.accessibility && control.disabled ? 'true' : undefined,
                              'aria-valuemin':
                                  props.accessibility && control.kind === 'slider'
                                      ? control.min
                                      : undefined,
                              'aria-valuemax':
                                  props.accessibility && control.kind === 'slider'
                                      ? control.max
                                      : undefined,
                              'aria-valuenow':
                                  props.accessibility && control.kind === 'slider'
                                      ? control.value
                                      : undefined,
                              'aria-orientation':
                                  props.accessibility && control.vertical ? 'vertical' : undefined,
                              role: props.accessibility
                                  ? control.kind === 'switch'
                                      ? 'switch'
                                      : control.kind === 'radio'
                                        ? 'radio'
                                        : control.kind === 'slider'
                                          ? 'slider'
                                          : undefined
                                  : undefined,
                              disabled: props.accessibility ? control.disabled : undefined,
                              onClick: control.disabled ? undefined : control.activate,
                              onFocus: control.focus,
                              onBlur: () => {
                                  releasePressed(control.id);
                                  control.blur?.();
                              },
                              onPointerdown:
                                  (control.pressedFeedback || control.setPressed) &&
                                  !control.disabled
                                      ? () => startPressed(control)
                                      : undefined,
                              onTouchstart:
                                  (control.pressedFeedback || control.setPressed) &&
                                  !control.disabled
                                      ? () => startPressed(control)
                                      : undefined,
                              onPointerup:
                                  control.pressedFeedback || control.setPressed
                                      ? () => releasePressed(control.id)
                                      : undefined,
                              onPointercancel:
                                  control.pressedFeedback || control.setPressed
                                      ? () => releasePressed(control.id)
                                      : undefined,
                              onPointermove: (event: PointerEvent) => pointerMove(event, true),
                              onPointerleave: (event: PointerEvent) => {
                                  releasePressed(control.id);
                                  pointerLeave(event);
                              },
                              onTouchend:
                                  control.pressedFeedback || control.setPressed
                                      ? () => releasePressed(control.id)
                                      : undefined,
                              onTouchcancel:
                                  control.pressedFeedback || control.setPressed
                                      ? () => releasePressed(control.id)
                                      : undefined,
                              onKeydown: (event: KeyboardEvent) => {
                                  const key = event.key;
                                  if (key === 'Enter' || key === ' ') startPressed(control);
                                  if (
                                      control.kind === 'slider' &&
                                      !control.disabled &&
                                      !control.keyDown
                                  ) {
                                      const min = control.min ?? 0;
                                      const max = control.max ?? 100;
                                      const step = control.step ?? 1;
                                      const value = Number(control.value ?? min);
                                      let next: number;
                                      if (key === 'Home') next = min;
                                      else if (key === 'End') next = max;
                                      else if (key === 'ArrowRight' || key === 'ArrowUp')
                                          next =
                                              min + (Math.round((value - min) / step) + 1) * step;
                                      else if (key === 'ArrowLeft' || key === 'ArrowDown')
                                          next =
                                              min + (Math.round((value - min) / step) - 1) * step;
                                      else return;
                                      event.preventDefault();
                                      control.change?.(String(Math.max(min, Math.min(max, next))));
                                      return;
                                  }
                                  if (key === 'ArrowDown' || key === 'ArrowUp' || key === 'Enter')
                                      control.keyDown?.(key);
                              },
                              onKeyup: (event: KeyboardEvent) => {
                                  if (event.key === 'Enter' || event.key === ' ')
                                      releasePressed(control.id);
                              },
                              style: {
                                  position: 'absolute',
                                  left: '0',
                                  top: '0',
                                  width: `${control.layout.width}px`,
                                  height: `${control.layout.height}px`,
                                  transform: `matrix(${control.layout.transform.join(',')})`,
                                  transformOrigin: '0 0',
                                  display: control.layout.visible ? 'block' : 'none',
                                  opacity:
                                      control.pressedFeedback &&
                                      !control.disabled &&
                                      pressedControl.value === control.id
                                          ? '1'
                                          : '0.001',
                                  padding: '0',
                                  border: '0',
                                  margin: '0',
                                  background:
                                      control.pressedFeedback &&
                                      !control.disabled &&
                                      pressedControl.value === control.id
                                          ? 'rgba(22, 119, 255, 0.18)'
                                          : 'transparent',
                                  zIndex: control.layout.popupLayer ?? 1,
                                  pointerEvents:
                                      control.kind === 'slider' ||
                                      control.kind === 'select' ||
                                      control.pointerInteractive === false
                                          ? 'none'
                                          : undefined,
                              },
                          }),
                );
            const dropdownPopups = defaultInputBridge
                ?.accessibilitySnapshot()
                .dropdownPopups?.map(({ id, layout }) =>
                    h('view', {
                        key: `${id}:popup`,
                        'aria-hidden': props.accessibility ? 'true' : undefined,
                        style: {
                            position: 'absolute',
                            left: '0',
                            top: '0',
                            width: `${layout.width}px`,
                            height: `${layout.height}px`,
                            transform: `matrix(${layout.transform.join(',')})`,
                            transformOrigin: '0 0',
                            clipPath: layout.clipPath ?? '',
                            zIndex: (layout.popupLayer ?? 0) + 1,
                        },
                        onTouchstart: (event: UniTouchEvent) => touchStart(event, true),
                        onTouchmove: (event: UniTouchEvent) => touchMove(event, true),
                        onTouchend: (event: UniTouchEvent) => touchEnd(event, true),
                        onTouchcancel: (event: UniTouchEvent) => touchCancel(event, true),
                        onPointerdown: (event: PointerEvent) => pointerDown(event, true),
                        onPointermove: (event: PointerEvent) => pointerMove(event, true),
                        onPointerup: (event: PointerEvent) => pointerUp(event, true),
                        onPointercancel: (event: PointerEvent) => pointerCancel(event, true),
                        onPointerleave: pointerLeave,
                        onWheel: (event: WheelEvent) => wheel(event, true),
                    }),
                );
            const nativeVideos =
                defaultInputBridge?.videoEntries().map((entry) => {
                    let node: SceneNode | undefined;
                    engine?.scene.traverse((candidate) => {
                        if (candidate.props._workerVideoId === entry.id) node = candidate;
                    });
                    if (!node) return null;
                    const props = node.props;
                    const videoWidth = Number(props.width ?? 300);
                    const videoHeight = Number(props.height ?? 150);
                    const video = {
                        entry,
                        layout: { width: videoWidth, height: videoHeight },
                        onPausedChange:
                            typeof props.onPausedChange === 'function'
                                ? (props.onPausedChange as (paused: boolean) => void)
                                : undefined,
                    };
                    return h(NativeVideo, {
                        key: entry.id,
                        id: entry.id,
                        src: entry.src,
                        controls: props.controls === true,
                        autoplay: props.paused === false || props.autoplay === true,
                        muted: typeof props.muted === 'boolean' ? props.muted : true,
                        loop: props.loop === true,
                        objectFit:
                            typeof props.objectFit === 'string' ? props.objectFit : 'contain',
                        overlayStyle: {
                            position: 'absolute',
                            left: '0',
                            top: '0',
                            width: `${videoWidth}px`,
                            height: `${videoHeight}px`,
                            transform: `matrix(${nodeTransform(node).join(',')})`,
                            transformOrigin: '0 0',
                            zIndex: 2,
                            background: '#000',
                        },
                        onPlay: () => videoEvents.playback(video, false),
                        onPause: () => videoEvents.playback(video, true),
                        onEnded: () => videoEvents.ended(video),
                        onTimeupdate: (event: {
                            detail?: { currentTime?: number; duration?: number };
                        }) => videoEvents.time(video, event),
                        onLoadedmetadata: (event: {
                            detail?: { width?: number; height?: number; duration?: number };
                        }) => videoEvents.metadata(video, event),
                        onProgress: () => videoEvents.progress(video),
                        onError: (event: { detail?: { errMsg?: string } }) =>
                            videoEvents.error(video, event),
                    });
                }) ?? [];
            void inputRevision.value;
            void messageRevision.value;
            const canvas = h('canvas', {
                ref: canvasRef,
                id: canvasId,
                'canvas-id': canvasId,
                type: '2d',
                'aria-label': props.accessibility ? props.ariaLabel : undefined,
                style: {
                    display: 'block',
                    width: `${props.width}px`,
                    height: `${props.height}px`,
                    touchAction: props.touchEnabled ? 'none' : undefined,
                },
                onTouchstart: touchStart,
                onTouchmove: touchMove,
                onTouchend: touchEnd,
                onTouchcancel: touchCancel,
                onPointerdown: pointerDown,
                onPointermove: pointerMove,
                onPointerup: pointerUp,
                onPointercancel: pointerCancel,
                onPointerleave: pointerLeave,
                onWheel: wheel,
                onReady: () => initializeCanvas(resolveCanvasContext()),
            });
            return h(
                'view',
                {
                    class: props.class,
                    style: {
                        ...(typeof props.style === 'object' && props.style ? props.style : {}),
                        position: 'relative',
                        width: `${props.width}px`,
                        height: `${props.height}px`,
                    },
                },
                [
                    canvas,
                    ...(nativeInputs ?? []),
                    ...nativeVideos.filter(Boolean),
                    ...(dropdownPopups ?? []),
                    ...(accessibilityControls ?? []),
                    ...(process.env.NODE_ENV === 'development' &&
                    (props.showGridGuides || props.showComponentBounds)
                        ? [
                              renderUniAppGuides(
                                  props.width,
                                  props.height,
                                  props.showGridGuides,
                                  props.showComponentBounds ? componentGuides.value : [],
                              ),
                          ].filter((guide): guide is VueVNode => guide !== null)
                        : []),
                ],
            );
        };

        function renderNativeInput(entry: UniInputEntry): VueVNode {
            if (entry.id.startsWith('datePicker:')) {
                return h(NativeDatePicker, {
                    key: entry.id,
                    value: entry.props.value ?? entry.props.defaultValue ?? '',
                    start: 'minDate' in entry.props ? entry.props.minDate : undefined,
                    end: 'maxDate' in entry.props ? entry.props.maxDate : undefined,
                    disabled: entry.props.disabled ?? false,
                    height: entry.layout.height,
                    'aria-label': props.accessibility
                        ? entry.props.ariaLabel || entry.props.placeholder || 'Select date'
                        : undefined,
                    onOpen: () => dateEvents.open(entry.id),
                    onChange: (event: { detail?: { value?: unknown } }) =>
                        dateEvents.change(entry.id, event),
                    onCancel: () => dateEvents.cancel(entry.id),
                    style: {
                        position: 'absolute',
                        left: '0',
                        top: '0',
                        display: entry.layout.visible ? 'block' : 'none',
                        width: `${entry.layout.width}px`,
                        height: `${entry.layout.height}px`,
                        transform: `matrix(${entry.layout.transform.join(',')})`,
                        transformOrigin: '0 0',
                        zIndex: 100 + (entry.layout.popupLayer ?? 0),
                    },
                });
            }
            const multiline = entry.id.startsWith('textarea:');
            const controlProps = entry.props as TextControlProps & {
                cursorPos?: number;
                _selectionEnd?: number;
                readOnly?: boolean;
            };
            const palette = nativeTextControls ? resolveUniThemePalette(props.class) : undefined;
            const textColor = nativeTextControls
                ? (entry.props.color ?? palette?.['--canvas-ui-input-color'] ?? '#333')
                : 'transparent';
            return h(NativeTextControl, {
                key: entry.id,
                entry,
                multiline,
                accessibility: props.accessibility,
                disabled: entry.props.disabled || controlProps.readOnly === true,
                ...(nativeTextControls
                    ? {
                          cursorColor:
                              entry.props.color ?? palette?.['--canvas-ui-input-color'] ?? '#333',
                          placeholderStyle: `color: ${palette?.['--canvas-ui-input-placeholder-color'] ?? '#999'}`,
                      }
                    : {}),
                overlayStyle: {
                    // Keep this reset before overlayTextStyle; its inline padding is the
                    // Canvas measurement contract described by overlayTextStyle.
                    padding: '0',
                    ...overlayTextStyle(entry.props, multiline),
                    position: 'absolute',
                    left: '0',
                    top: '0',
                    display: entry.layout.visible ? 'block' : 'none',
                    ...(entry.layout.visible ? uniWebInputAlignment(multiline, entry.props) : {}),
                    width: `${entry.layout.width}px`,
                    height: `${entry.layout.height}px`,
                    transform: `matrix(${entry.layout.transform.join(',')})`,
                    transformOrigin: '0 0',
                    margin: '0',
                    border: '0',
                    outline: 'none',
                    backgroundColor: 'transparent',
                    color: textColor,
                    caretColor: entry.props.color ?? 'var(--canvas-ui-input-color, #333)',
                    textFillColor: textColor,
                    opacity: '1',
                    zIndex: entry.layout.popupLayer ?? 1,
                    pointerEvents: 'auto',
                    boxSizing: 'border-box',
                    ...('clearable' in entry.props &&
                    entry.props.clearable &&
                    entry.props.value &&
                    !entry.props.disabled &&
                    !controlProps.readOnly
                        ? {
                              paddingRight: `${
                                  entry.layout.width - inputClearBounds(entry.layout.width).x
                              }px`,
                          }
                        : {}),
                },
                onInput: (event: UniNativeInputEvent) => nativeEvents.input(entry.id, event),
                onFocus: (event: UniNativeInputEvent) => nativeEvents.focus(entry.id, event),
                onBlur: () => nativeEvents.blur(entry.id),
                onCompositionstart: () => nativeEvents.compositionStart(entry.id),
                onCompositionend: (event: UniNativeInputEvent) =>
                    nativeEvents.compositionEnd(entry.id, event),
                onClick: (event: UniNativeInputEvent) => nativeEvents.selection(entry.id, event),
                onKeyup: (event: UniNativeInputEvent) => nativeEvents.selection(entry.id, event),
                onSelect: (event: UniNativeInputEvent) => nativeEvents.selection(entry.id, event),
                onScroll: (event: UniNativeInputEvent) => nativeEvents.scroll(entry.id, event),
            });
        }
    },
});
