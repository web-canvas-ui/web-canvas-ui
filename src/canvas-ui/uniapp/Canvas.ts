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
import type {
    CanvasEventTarget,
    CanvasFrameHandler,
    CanvasPointerEvent,
    CanvasUIEvent,
    WebInputBridge,
    TextControlProps,
} from '../types';
import { compileVueChildren } from './compile';
import { overlayTextStyle } from '../input-bridge';
import { measureTextareaLayout } from '../components/Input/textarea-layout';
import { nodeTransform } from '../engine/transform';
import {
    bindCarouselController,
    isCarouselController,
    unbindCarouselController,
    type CarouselController,
} from '../components/Carousel/controller';
import type { VNode } from '../types';
import type { SceneNode } from '../scene';
import {
    getTouchPoint,
    getUniRuntime,
    touchCoordinates,
    UniInputBridge,
    type CanvasContext,
    type UniInputEntry,
    type UniCanvasElement,
    type UniTouchEvent,
} from './runtime';

let nextCanvasId = 1;

function equivalentValue(left: unknown, right: unknown): boolean {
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
        const leftKeys = Object.keys(left);
        const rightKeys = Object.keys(right);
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
                equivalentValue(node.props, previous.props) &&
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
    inputBridge?: WebInputBridge;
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
        inputBridge: {
            type: Object as PropType<WebInputBridge>,
            default: undefined,
        },
        onReady: { type: Function as PropType<() => void>, default: undefined },
        onFrame: { type: Function as PropType<CanvasFrameHandler>, default: undefined },
        onEvent: { type: Function as PropType<(event: CanvasUIEvent) => void>, default: undefined },
    },
    setup(props, { slots, expose }) {
        const instance = getCurrentInstance();
        const canvasRef = ref<unknown>(null);
        const canvasId = `web-canvas-ui-${++nextCanvasId}`;
        const activePointers = new Set<number>();
        const inputRevision = ref(0);
        let canvasBounds = { left: 0, top: 0, width: props.width, height: props.height };
        let context: CanvasRenderingContext2D | null = null;
        let engine: CanvasEngine | null = null;
        let mounted = false;
        let renderedTree: ReturnType<typeof compileVueChildren> = [];
        let pixelRatio = 1;
        let ownedBridge: WebInputBridge | null = null;
        let defaultInputBridge: UniInputBridge | null = null;
        let nativeInputRenderPending = false;
        let carouselBindings = new Map<string, CarouselController>();
        let engineTree: ReturnType<typeof compileVueChildren> = [];
        const composingInputs = new Set<string>();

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
        ): CanvasPointerEvent | null => {
            const point = getTouchPoint(event);
            if (!point) return null;
            const bounds = event.currentTarget?.getBoundingClientRect?.();
            if (bounds)
                canvasBounds = {
                    left: bounds.left,
                    top: bounds.top,
                    width: bounds.width ?? canvasBounds.width,
                    height: bounds.height ?? canvasBounds.height,
                };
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
        const touchStart = (event: UniTouchEvent) => {
            const normalized = pointerEvent(event);
            if (normalized) engine?.pointerDown(normalized);
        };
        const touchMove = (event: UniTouchEvent) => {
            const normalized = pointerEvent(event);
            if (normalized) engine?.pointerMove(normalized);
        };
        const touchEnd = (event: UniTouchEvent) => {
            const normalized = pointerEvent(event, 'touch', true);
            if (normalized) engine?.pointerUp(normalized);
            activePointers.clear();
        };
        const touchCancel = (event: UniTouchEvent) => {
            const normalized = pointerEvent(event, 'touch', true);
            if (normalized) engine?.pointerUp(normalized, true);
            activePointers.clear();
        };
        const mousePointerEvent = (event: PointerEvent): CanvasPointerEvent => {
            const bounds = (event.currentTarget as Element | null)?.getBoundingClientRect();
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
        const pointerDown = (event: PointerEvent) => {
            if (event.pointerType === 'touch') return;
            if (event.button === 0)
                (event.currentTarget as Element | null)?.setPointerCapture?.(event.pointerId);
            engine?.pointerDown(mousePointerEvent(event));
        };
        const pointerMove = (event: PointerEvent) => {
            if (event.pointerType !== 'touch') engine?.pointerMove(mousePointerEvent(event));
        };
        const pointerUp = (event: PointerEvent) => {
            if (event.pointerType !== 'touch') engine?.pointerUp(mousePointerEvent(event));
        };
        const pointerCancel = (event: PointerEvent) => {
            if (event.pointerType !== 'touch') engine?.pointerUp(mousePointerEvent(event), true);
        };
        const pointerLeave = (event: PointerEvent) => {
            if (event.pointerType !== 'touch') engine?.pointerLeave(event.pointerType);
        };
        const wheel = (event: WheelEvent) => {
            engine?.wheel({
                currentTarget: target,
                clientX: event.clientX,
                clientY: event.clientY,
                deltaY: event.deltaY,
                preventDefault: () => event.preventDefault(),
            });
        };

        const destroyEngine = () => {
            engine?.destroy();
            engine = null;
            for (const [owner, controller] of carouselBindings)
                unbindCarouselController(controller, owner);
            carouselBindings = new Map();
            ownedBridge?.destroy();
            ownedBridge = null;
            defaultInputBridge = null;
            context = null;
        };
        const syncCarouselControllers = (nodes: readonly VNode[]) => {
            const nextBindings = new Map<string, CarouselController>();
            const sceneCarousels: SceneNode[] = [];
            engine?.scene.traverse((node) => {
                if (node.type === 'carousel') sceneCarousels.push(node);
            });
            let carouselIndexInScene = 0;
            const visit = (children: readonly VNode[], path: string) => {
                children.forEach((node, index) => {
                    const nodePath = `${path}/${index}`;
                    if (node.type === 'carousel' && isCarouselController(node.props.controller)) {
                        const controller = node.props.controller;
                        const owner = `${canvasId}:${nodePath}`;
                        const carousel = sceneCarousels[carouselIndexInScene];
                        carousel?.setProps({ _workerCarouselControllerId: owner });
                        bindCarouselController(controller, {
                            owner,
                            previous: () => engine?.controlCarousel(owner, 'previous'),
                            next: () => engine?.controlCarousel(owner, 'next'),
                            goTo: (index) => engine?.controlCarousel(owner, 'go-to', index),
                        });
                        nextBindings.set(owner, controller);
                    }
                    if (node.type === 'carousel') carouselIndexInScene++;
                    visit(node.children, nodePath);
                });
            };
            visit(nodes, 'root');
            for (const [owner, controller] of carouselBindings) {
                if (nextBindings.get(owner) !== controller)
                    unbindCarouselController(controller, owner);
            }
            carouselBindings = nextBindings;
        };
        const resizeCanvas = () => {
            if (!context || !engine) return;
            const canvas = context.canvas as unknown as UniCanvasElement;
            const ratio = getUniRuntime().getDeviceInfo().devicePixelRatio ?? 1;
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
            const runtime = getUniRuntime();
            const direct =
                canvasRef.value ??
                runtime.getElementById?.(canvasId) ??
                runtime.getElementById?.(`uni-${canvasId}`);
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
            defaultInputBridge = props.inputBridge
                ? null
                : new UniInputBridge(() => {
                      nativeInputRenderPending = true;
                      inputRevision.value++;
                  });
            ownedBridge = defaultInputBridge;
            const ratio = getUniRuntime().getDeviceInfo().devicePixelRatio ?? 1;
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
            engine.update(renderedTree);
            engineTree = renderedTree;
            syncCarouselControllers(renderedTree);
            engine.start();
            props.onReady?.();
        };

        const initialize = () => {
            getUniRuntime().createCanvasContextAsync({
                id: canvasId,
                component: instance?.proxy,
                success: initializeCanvas,
                fail: (error) => {
                    console.error('[canvas-ui/uniapp] Failed to initialize Canvas.', error);
                },
            });
        };

        expose({
            getContext: () => context,
            requestRender: () => engine?.requestRender(),
        } satisfies UniAppCanvasHandle);

        onMounted(() => {
            mounted = true;
            void nextTick(() => {
                const canvasContext = resolveCanvasContext();
                if (canvasContext) initializeCanvas(canvasContext);
                else initialize();
            });
        });
        onUpdated(() => {
            if (nativeInputRenderPending) {
                nativeInputRenderPending = false;
                return;
            }
            if (!equivalentTree(renderedTree, engineTree)) {
                engine?.update(renderedTree);
                engineTree = renderedTree;
            }
            syncCarouselControllers(renderedTree);
        });
        watch(
            () => [props.width, props.height] as const,
            () => {
                if (mounted) resizeCanvas();
            },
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
        onBeforeUnmount(() => {
            mounted = false;
            activePointers.clear();
            destroyEngine();
        });

        return (): VueVNode => {
            renderedTree = compileVueChildren(slots.default?.() ?? []);
            const nativeInputs = defaultInputBridge
                ?.entries()
                .map((entry) => renderNativeInput(entry));
            const accessibilityControls = defaultInputBridge
                ?.accessibilitySnapshot()
                .controls.map((control) =>
                    h('button', {
                        key: control.id,
                        'aria-label': control.label,
                        'aria-checked':
                            control.checked === undefined ? undefined : String(control.checked),
                        'aria-disabled':
                            control.disabled ? 'true' : undefined,
                        role:
                            control.kind === 'switch'
                                ? 'switch'
                                : control.kind === 'radio'
                                  ? 'radio'
                                  : undefined,
                        disabled: control.disabled,
                        onClick: control.activate,
                        onFocus: control.focus,
                        onBlur: control.blur,
                        onKeydown: (event: KeyboardEvent) => {
                            const key = event.key;
                            if (key === 'ArrowDown' || key === 'ArrowUp' || key === 'Enter')
                                control.keyDown?.(key);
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
                            opacity: '0.001',
                            padding: '0',
                            border: '0',
                            margin: '0',
                            background: 'transparent',
                            zIndex: control.layout.popupLayer ?? 1,
                        },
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
                    const update = (
                        state: Partial<{
                            currentTime: number;
                            duration: number;
                            paused: boolean;
                            ended: boolean;
                            readyState: number;
                            videoWidth: number;
                            videoHeight: number;
                        }>,
                    ) => {
                        entry.state.update(state);
                        engine?.requestRender();
                    };
                    return h('video', {
                        key: entry.id,
                        id: entry.id,
                        src: entry.src,
                        controls: props.controls === true,
                        autoplay: props.paused === false || props.autoplay === true,
                        muted: props.muted === true,
                        loop: props.loop === true,
                        'object-fit': props.objectFit ?? 'contain',
                        style: {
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
                        onPlay: () => {
                            update({ paused: false, ended: false, readyState: 4 });
                            entry.onLoad(null);
                        },
                        onPause: () => update({ paused: true }),
                        onEnded: () => update({ paused: true, ended: true }),
                        onTimeupdate: (event: {
                            detail?: { currentTime?: number; duration?: number };
                        }) => {
                            const currentTime = Number(event.detail?.currentTime ?? 0);
                            const duration = Number(event.detail?.duration ?? 0);
                            update({
                                currentTime,
                                duration,
                                readyState: duration > 0 ? 4 : 2,
                                videoWidth,
                                videoHeight,
                            });
                            entry.onTime(currentTime, duration);
                        },
                        onProgress: () =>
                            update({
                                readyState: 2,
                                videoWidth,
                                videoHeight,
                            }),
                        onError: (event: { detail?: { errMsg?: string } }) => {
                            entry.onLoad(
                                new Error(
                                    event.detail?.errMsg ?? 'UniApp video playback failed.',
                                ),
                                true,
                            );
                        },
                    });
                }) ?? [];
            void inputRevision.value;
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
                    h('canvas', {
                        ref: canvasRef,
                        id: canvasId,
                        'canvas-id': canvasId,
                        type: '2d',
                        'aria-label': props.ariaLabel,
                        style: {
                            display: 'block',
                            width: `${props.width}px`,
                            height: `${props.height}px`,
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
                    }),
                    ...(nativeInputs ?? []),
                    ...nativeVideos.filter(Boolean),
                    ...(accessibilityControls ?? []),
                ],
            );
        };

        function renderNativeInput(entry: UniInputEntry): VueVNode {
            const multiline = entry.id.startsWith('textarea:');
            const controlProps = entry.props as TextControlProps & {
                cursorPos?: number;
                _selectionEnd?: number;
                readOnly?: boolean;
            };
            const cursor = controlProps.cursorPos ?? -1;
            const syncSelection = (event: {
                target?: {
                    value?: string;
                    selectionStart?: number | null;
                    selectionEnd?: number | null;
                };
            }) => {
                const target = event.target;
                if (!target) return;
                const cursor =
                    target.selectionStart ?? String(target.value ?? entry.props.value ?? '').length;
                const selectionEnd = target.selectionEnd ?? cursor;
                defaultInputBridge?.selection(entry.id, cursor, selectionEnd);
            };
            const eventProps = {
                value: entry.props.value ?? entry.props.defaultValue ?? '',
                disabled: entry.props.disabled ?? false,
                focus: entry.focus,
                cursor,
                selectionStart: cursor,
                selectionEnd: controlProps._selectionEnd ?? cursor,
                maxlength: 'maxLength' in entry.props ? entry.props.maxLength : -1,
                password: 'type' in entry.props ? entry.props.type === 'password' : false,
                'aria-label': entry.props.ariaLabel || entry.props.placeholder || 'Canvas input',
                placeholder: entry.props.placeholder ?? '',
                placeholderStyle: 'color: transparent',
                onInput: (event: {
                    detail?: { value?: string; cursor?: number };
                    target?: {
                        value?: string;
                        selectionStart?: number | null;
                        selectionEnd?: number | null;
                        setSelectionRange?(start: number, end: number): void;
                    };
                }) => {
                    if (composingInputs.has(entry.id)) return;
                    const value = event.detail?.value ?? event.target?.value ?? '';
                    const cursor =
                        event.detail?.cursor ?? event.target?.selectionStart ?? value.length;
                    const selectionEnd =
                        event.target?.selectionEnd === null
                            ? cursor
                            : (event.target?.selectionEnd ?? cursor);
                    defaultInputBridge?.input(entry.id, value, cursor);
                    defaultInputBridge?.selection(entry.id, cursor, selectionEnd);
                    const target = event.target;
                    if (target?.setSelectionRange) {
                        void nextTick(() => {
                            void nextTick(() => {
                                target.setSelectionRange?.(cursor, selectionEnd);
                            });
                        });
                    }
                },
                onFocus: () => defaultInputBridge?.didFocus(entry.id),
                onBlur: () => defaultInputBridge?.didBlur(entry.id),
                onCompositionstart: () => composingInputs.add(entry.id),
                onCompositionend: (event: {
                    target?: {
                        value?: string;
                        selectionStart?: number | null;
                        selectionEnd?: number | null;
                        setSelectionRange?(start: number, end: number): void;
                    };
                }) => {
                    composingInputs.delete(entry.id);
                    const target = event.target;
                    const value = target?.value ?? '';
                    const cursor = target?.selectionStart ?? value.length;
                    const selectionEnd = target?.selectionEnd ?? cursor;
                    defaultInputBridge?.input(entry.id, value, cursor);
                    defaultInputBridge?.selection(entry.id, cursor, selectionEnd);
                    void nextTick(() =>
                        target?.setSelectionRange?.(cursor, selectionEnd),
                    );
                },
                onClick: syncSelection,
                onKeyup: syncSelection,
                onSelect: syncSelection,
                onScroll: (event: {
                    detail?: { scrollTop?: number; scrollHeight?: number };
                    target?: {
                        scrollLeft?: number;
                        scrollTop?: number;
                        scrollHeight?: number;
                        clientHeight?: number;
                        clientWidth?: number;
                        value?: string;
                    };
                }) => {
                    if (!multiline) {
                        defaultInputBridge?.scroll(
                            entry.id,
                            event.target?.scrollTop ?? 0,
                            event.target?.scrollHeight ?? entry.layout.height,
                            event.target?.clientHeight ?? entry.layout.height,
                            event.target?.clientWidth ?? entry.layout.width,
                            event.target?.scrollLeft,
                        );
                        return;
                    }
                    const target = event.target;
                    const scrollTop = event.detail?.scrollTop ?? target?.scrollTop ?? 0;
                    const scrollHeight =
                        event.detail?.scrollHeight ?? target?.scrollHeight ?? entry.layout.height;
                    const clientHeight = target?.clientHeight ?? entry.layout.height;
                    const clientWidth = target?.clientWidth ?? entry.layout.width;
                    const props = defaultInputBridge?.entry(entry.id)?.props ?? entry.props;
                    const value = String(target?.value ?? props.value ?? props.defaultValue ?? '');
                    const fontSize =
                        'fontSize' in props && typeof props.fontSize === 'number'
                            ? props.fontSize
                            : 14;
                    const fontFamily =
                        'fontFamily' in props && typeof props.fontFamily === 'string'
                            ? props.fontFamily
                            : 'sans-serif';
                    const padding =
                        'padding' in props && typeof props.padding === 'number' ? props.padding : 8;
                    const layout = measureTextareaLayout(
                        value || props.placeholder || '',
                        `${fontSize}px ${fontFamily}`,
                        Math.max(1, clientWidth - padding * 2),
                        props.cursorPos ?? value.length,
                    );
                    defaultInputBridge?.scroll(
                        entry.id,
                        scrollTop,
                        scrollHeight,
                        clientHeight,
                        clientWidth,
                    );
                    if (layout)
                        defaultInputBridge?.textareaLayout(entry.id, {
                            text: value || props.placeholder || '',
                            font: `${fontSize}px ${fontFamily}`,
                            width: Math.max(1, clientWidth - padding * 2),
                            cursor: props.cursorPos ?? value.length,
                            layout,
                        });
                },
            };
            return h(multiline ? 'textarea' : 'input', {
                key: entry.id,
                ...eventProps,
                disabled: entry.props.disabled || controlProps.readOnly === true,
                'adjust-position': true,
                style: {
                    // Keep this reset before overlayTextStyle; its inline padding is the
                    // Canvas measurement contract described by overlayTextStyle.
                    padding: '0',
                    ...overlayTextStyle(entry.props, multiline),
                    position: 'absolute',
                    left: '0',
                    top: '0',
                    display: entry.layout.visible ? 'block' : 'none',
                    width: `${entry.layout.width}px`,
                    height: `${entry.layout.height}px`,
                    transform: `matrix(${entry.layout.transform.join(',')})`,
                    transformOrigin: '0 0',
                    margin: '0',
                    border: '0',
                    outline: 'none',
                    backgroundColor: 'transparent',
                    color: 'transparent',
                    caretColor: entry.props.color ?? 'var(--canvas-ui-input-color, #333)',
                    textFillColor: 'transparent',
                    opacity: '1',
                    zIndex: entry.layout.popupLayer ?? 1,
                    pointerEvents: 'auto',
                    boxSizing: 'border-box',
                    ...(entry.props.clearable &&
                    entry.props.value &&
                    !entry.props.disabled &&
                    !controlProps.readOnly
                        ? { paddingRight: '24px' }
                        : {}),
                },
            });
        }
    },
});
