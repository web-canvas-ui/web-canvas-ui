<script lang="ts">
    import { setContext, untrack, type Snippet } from 'svelte';
    import { createExportCanvas, getDevicePixelRatio, normalizeExportOptions } from '../canvas-handle';
    import type { CanvasExportOptions } from '../canvas-handle';
    import { WorkerCanvasEngine } from '../worker/client';
    import type { CanvasFrameHandler, CanvasPointerEvent, CanvasUIEvent, VNode } from '../types';
    import { reuseVirtualGrids } from '../engine/vnodes';
    import { buildTree, canvasScopeKey, createBatchedRootScope } from './registry';

    interface Props {
        width: number;
        height: number;
        class?: string;
        className?: string;
        style?: string | Record<string, string | number | undefined>;
        ariaLabel?: string;
        accessibility?: boolean;
        staticCache?: boolean;
        touchEnabled?: boolean;
        showGridGuides?: boolean;
        showComponentBounds?: boolean;
        onReady?: () => void;
        onFrame?: CanvasFrameHandler;
        onEvent?: (event: CanvasUIEvent) => void;
        children?: Snippet;
    }

    let {
        width,
        height,
        class: classNameProp,
        className,
        style,
        ariaLabel = 'Canvas',
        accessibility = false,
        staticCache = false,
        touchEnabled = false,
        showGridGuides = false,
        showComponentBounds = false,
        onReady,
        onFrame,
        onEvent,
        children,
    }: Props = $props();

    let canvasElement: HTMLCanvasElement;
    let containerElement: HTMLDivElement;
    let overlayElement: HTMLDivElement;
    let engine: WorkerCanvasEngine | null = null;
    let actualPixelRatio = 1;
    let renderedTree: VNode[] = [];
    const scope = createBatchedRootScope(() => engine?.update(buildScene()));
    function buildScene(): VNode[] {
        renderedTree = reuseVirtualGrids(buildTree(scope), renderedTree);
        return renderedTree;
    }
    setContext(canvasScopeKey, scope);

    const canvasStyle = $derived([
        typeof style === 'string' ? style : objectStyle(style),
        `position:relative;width:${width}px;height:${height}px`,
    ].filter(Boolean).join(';'));

    function objectStyle(value: Props['style']): string {
        if (!value || typeof value !== 'object') return '';
        const unitless = new Set([
            'animationIterationCount', 'borderImageOutset', 'borderImageSlice', 'borderImageWidth',
            'boxFlex', 'columnCount', 'flex', 'flexGrow', 'flexShrink', 'fontWeight', 'gridArea',
            'gridColumn', 'gridColumnEnd', 'gridColumnStart', 'gridRow', 'gridRowEnd', 'gridRowStart',
            'lineHeight', 'opacity', 'order', 'orphans', 'scale', 'tabSize', 'widows', 'zIndex', 'zoom',
        ]);
        return Object.entries(value)
            .filter((entry): entry is [string, string | number] => entry[1] !== undefined)
            .map(([name, item]) => {
                const cssName = name.startsWith('--')
                    ? name
                    : name.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`);
                const cssValue = typeof item === 'number' && item !== 0 && !unitless.has(name)
                    ? `${item}px`
                    : item;
                return `${cssName}:${cssValue}`;
            })
            .join(';');
    }

    function normalizePointer(event: PointerEvent): CanvasPointerEvent {
        return {
            currentTarget: canvasElement,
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
    }

    function normalizeWheel(event: WheelEvent) {
        return {
            currentTarget: canvasElement,
            clientX: event.clientX,
            clientY: event.clientY,
            deltaY: event.deltaY,
            preventDefault: () => event.preventDefault(),
        };
    }

    function initialize(): void {
        const ratio = getDevicePixelRatio();
        if (engine) {
            actualPixelRatio = ratio;
            engine.resize(width, height, ratio);
            return;
        }
        actualPixelRatio = ratio;
        canvasElement.width = Math.round(width * actualPixelRatio);
        canvasElement.height = Math.round(height * actualPixelRatio);
        engine = new WorkerCanvasEngine({
            canvas: canvasElement,
            overlay: overlayElement,
            width,
            height,
            pixelRatio: actualPixelRatio,
            accessibility,
            touchEnabled,
            showGridGuides,
            showComponentBounds,
            onReady: () => onReady?.(),
            onFrame: (time, frameContext) => onFrame?.(time, frameContext),
            onEvent: event => onEvent?.(event),
        });
        engine.setStaticCacheEnabled(untrack(() => staticCache));
        engine.update(buildScene());
        engine.start();
    }

    export function getCanvas(): HTMLCanvasElement | null {
        return canvasElement ?? null;
    }

    export function requestRender(): void {
        engine?.requestRender();
    }

    export function toDataURL(optionsOrType: CanvasExportOptions | string = {}, quality?: number): string {
        if (!canvasElement) throw new Error('Canvas is not mounted.');
        const options = normalizeExportOptions(optionsOrType, quality);
        return createExportCanvas(canvasElement, engine, options, actualPixelRatio)
            .toDataURL(options.type, options.quality);
    }

    export function toBlob(
        optionsOrType: CanvasExportOptions | string = {},
        quality?: number,
    ): Promise<Blob> {
        return new Promise((resolve, reject) => {
            if (!canvasElement) {
                reject(new Error('Canvas is not mounted.'));
                return;
            }
            const options = normalizeExportOptions(optionsOrType, quality);
            createExportCanvas(canvasElement, engine, options, actualPixelRatio).toBlob(blob => {
                if (blob) resolve(blob);
                else reject(new Error('Canvas image export failed.'));
            }, options.type, options.quality);
        });
    }

    $effect(() => {
        engine?.setStaticCacheEnabled(staticCache);
    });

    $effect(() => {
        engine?.setAccessibilityEnabled(accessibility);
    });

    $effect(() => {
        const enabled = touchEnabled;
        engine?.setTouchEnabled(enabled);
    });

    $effect(() => {
        const enabled = showGridGuides;
        engine?.setGridGuides(enabled);
    });

    $effect(() => {
        const enabled = showComponentBounds;
        engine?.setComponentBounds(enabled);
    });

    $effect(() => {
        if (!canvasElement || !overlayElement) return;
        untrack(() => initialize());
        return () => {
            engine?.destroy();
            engine = null;
        };
    });

    $effect(() => {
        width;
        height;
        if (engine) initialize();
    });

    $effect(() => {
        if (!containerElement) return;
        const wheel = (event: WheelEvent) => engine?.wheel(normalizeWheel(event));
        containerElement.addEventListener('wheel', wheel, { passive: false });
        return () => containerElement.removeEventListener('wheel', wheel);
    });
</script>

<div
    bind:this={containerElement}
    class={classNameProp ?? className}
    style={canvasStyle}
>
    <canvas
        bind:this={canvasElement}
        aria-label={ariaLabel}
        style="display:block;width:100%;height:100%"
        onpointerdown={event => engine?.pointerDown(normalizePointer(event))}
        onpointermove={event => engine?.pointerMove(normalizePointer(event))}
        onpointerleave={event => engine?.pointerLeave(event.pointerType)}
        onpointerup={event => engine?.pointerUp(normalizePointer(event))}
        onpointercancel={event => engine?.pointerUp(normalizePointer(event), true)}
    ></canvas>
    <div
        bind:this={overlayElement}
        style="position:absolute;inset:0;overflow:hidden;pointer-events:none"
    ></div>
    {@render children?.()}
</div>
