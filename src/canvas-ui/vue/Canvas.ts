import {
    defineComponent,
    h,
    onBeforeUnmount,
    onMounted,
    onUpdated,
    ref,
    watch,
    type PropType,
    type VNode as VueVNode,
} from 'vue';
import {
    createExportCanvas,
    exportCanvasBlob,
    exportCanvasDataURL,
    getDevicePixelRatio,
    normalizeExportOptions,
} from '../canvas-handle';
import type { CanvasExportOptions, CanvasHandle } from '../canvas-handle';
import { WorkerCanvasEngine } from '../worker/client';
import { compileVueChildren } from './compile';
import { reuseVirtualGrids } from '../engine/vnodes';
import type { CanvasFrameHandler, CanvasUIEvent } from '../types';

export interface VueCanvasProps {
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
    onReady?: () => void;
    onFrame?: CanvasFrameHandler;
    onEvent?: (event: CanvasUIEvent) => void;
}

export const Canvas = defineComponent({
    name: 'VueCanvas',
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
        onReady: { type: Function as PropType<() => void>, default: undefined },
        onFrame: { type: Function as PropType<CanvasFrameHandler>, default: undefined },
        onEvent: { type: Function as PropType<(event: CanvasUIEvent) => void>, default: undefined },
    },
    setup(props, { slots, expose }) {
        const canvasRef = ref<HTMLCanvasElement | null>(null);
        const overlayRef = ref<HTMLDivElement | null>(null);
        let engine: WorkerCanvasEngine | null = null;
        let pixelRatio = 1;
        let mounted = false;
        let wheelTarget: HTMLElement | null = null;
        let renderedTree: ReturnType<typeof compileVueChildren> = [];

        const renderTree = () => compileVueChildren(slots.default?.() ?? []);
        const disposeEngine = () => {
            engine?.destroy();
            engine = null;
        };
        const initializeEngine = () => {
            const canvas = canvasRef.value;
            const overlay = overlayRef.value;
            if (!canvas || !overlay) return;

            const ratio = getDevicePixelRatio();
            if (engine) {
                pixelRatio = ratio;
                engine.resize(props.width, props.height, ratio);
                return;
            }
            pixelRatio = ratio;
            canvas.width = Math.round(props.width * pixelRatio);
            canvas.height = Math.round(props.height * pixelRatio);
            engine = new WorkerCanvasEngine({
                canvas,
                overlay,
                width: props.width,
                height: props.height,
                pixelRatio,
                accessibility: props.accessibility,
                touchEnabled: props.touchEnabled,
                showGridGuides: props.showGridGuides,
                showComponentBounds: props.showComponentBounds,
                onReady: () => props.onReady?.(),
                onFrame: (time, frameContext) => props.onFrame?.(time, frameContext),
                onEvent: (event) => props.onEvent?.(event),
            });
            engine.setStaticCacheEnabled(props.staticCache);
            engine.update(renderedTree);
            engine.start();
        };
        const pointerEvent = (event: PointerEvent) => {
            const currentTarget = canvasRef.value;
            if (!currentTarget) return null;
            return {
                currentTarget,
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
            const normalized = pointerEvent(event);
            if (normalized) engine?.pointerDown(normalized);
        };
        const pointerMove = (event: PointerEvent) => {
            const normalized = pointerEvent(event);
            if (normalized) engine?.pointerMove(normalized);
        };
        const pointerLeave = (event: PointerEvent) => engine?.pointerLeave(event.pointerType);
        const pointerUp = (event: PointerEvent) => {
            const normalized = pointerEvent(event);
            if (normalized) engine?.pointerUp(normalized);
        };
        const pointerCancel = (event: PointerEvent) => {
            const normalized = pointerEvent(event);
            if (normalized) engine?.pointerUp(normalized, true);
        };
        const wheel = (event: WheelEvent) => {
            const currentTarget = canvasRef.value;
            if (!currentTarget) return;
            engine?.wheel({
                currentTarget,
                clientX: event.clientX,
                clientY: event.clientY,
                deltaY: event.deltaY,
                preventDefault: () => event.preventDefault(),
            });
        };

        const handle: CanvasHandle = {
            getCanvas: () => canvasRef.value,
            requestRender: () => engine?.requestRender(),
            toDataURL: (optionsOrType: CanvasExportOptions | string = {}, quality) => {
                const canvas = canvasRef.value;
                if (!canvas) throw new Error('Canvas is not mounted.');
                const options = normalizeExportOptions(optionsOrType, quality);
                return exportCanvasDataURL(
                    createExportCanvas(canvas, engine, options, pixelRatio),
                    options.type,
                    options.quality,
                );
            },
            toBlob: (optionsOrType: CanvasExportOptions | string = {}, quality) =>
                new Promise((resolve, reject) => {
                    const canvas = canvasRef.value;
                    if (!canvas) {
                        reject(new Error('Canvas is not mounted.'));
                        return;
                    }
                    const options = normalizeExportOptions(optionsOrType, quality);
                    exportCanvasBlob(
                        createExportCanvas(canvas, engine, options, pixelRatio),
                        options.type,
                        options.quality,
                    ).then(resolve, reject);
                }),
        };
        expose(handle);

        onMounted(() => {
            mounted = true;
            initializeEngine();
            const canvas = canvasRef.value;
            wheelTarget = canvas?.parentElement ?? null;
            canvas?.addEventListener('pointerdown', pointerDown);
            canvas?.addEventListener('pointermove', pointerMove);
            canvas?.addEventListener('pointerleave', pointerLeave);
            canvas?.addEventListener('pointerup', pointerUp);
            canvas?.addEventListener('pointercancel', pointerCancel);
            wheelTarget?.addEventListener('wheel', wheel, { passive: false });
        });
        onUpdated(() => engine?.update(renderedTree));
        watch(
            () => [props.width, props.height] as const,
            () => {
                if (mounted) initializeEngine();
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
        watch(
            () => props.touchEnabled,
            (enabled) => engine?.setTouchEnabled(enabled),
            { flush: 'post' },
        );
        watch(
            () => props.showGridGuides,
            (enabled) => engine?.setGridGuides(enabled),
            { flush: 'post' },
        );
        watch(
            () => props.showComponentBounds,
            (enabled) => engine?.setComponentBounds(enabled),
            { flush: 'post' },
        );
        onBeforeUnmount(() => {
            const canvas = canvasRef.value;
            canvas?.removeEventListener('pointerdown', pointerDown);
            canvas?.removeEventListener('pointermove', pointerMove);
            canvas?.removeEventListener('pointerleave', pointerLeave);
            canvas?.removeEventListener('pointerup', pointerUp);
            canvas?.removeEventListener('pointercancel', pointerCancel);
            wheelTarget?.removeEventListener('wheel', wheel);
            wheelTarget = null;
            mounted = false;
            disposeEngine();
        });

        return (): VueVNode => {
            renderedTree = reuseVirtualGrids(renderTree(), renderedTree);
            return h(
                'div',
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
                        'aria-label': props.ariaLabel,
                        style: { display: 'block', width: '100%', height: '100%' },
                    }),
                    h('div', {
                        ref: overlayRef,
                        style: {
                            position: 'absolute',
                            inset: '0',
                            overflow: 'hidden',
                            pointerEvents: 'none',
                        },
                    }),
                ],
            );
        };
    },
});
