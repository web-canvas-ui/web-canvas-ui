import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from 'react';
import { compileChildren } from './components';
import { reuseVirtualGrids } from '../engine/vnodes';
import { WorkerCanvasEngine } from '../worker/client';
import {
    createExportCanvas,
    exportCanvasBlob,
    exportCanvasDataURL,
    getDevicePixelRatio,
    normalizeExportOptions,
} from '../canvas-handle';
import type { CanvasExportOptions, CanvasHandle } from '../canvas-handle';
import type { CanvasProps } from '../types';
import type { VNode } from '../types';

export type { CanvasExportOptions, CanvasHandle } from '../canvas-handle';

export const Canvas = forwardRef<CanvasHandle, CanvasProps>(function Canvas(
    {
        width,
        height,
        style,
        className,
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
    },
    ref,
) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const overlayRef = useRef<HTMLDivElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const engineRef = useRef<WorkerCanvasEngine | null>(null);
    const cancelDestroyRef = useRef<(() => void) | null>(null);
    const pixelRatioRef = useRef(1);
    const committedTree = useRef<VNode[]>([]);
    const tree = useMemo(
        () => reuseVirtualGrids(compileChildren(children), committedTree.current),
        [children],
    );
    const onFrameRef = useRef(onFrame);
    onFrameRef.current = onFrame;
    const onReadyRef = useRef(onReady);
    onReadyRef.current = onReady;
    const onEventRef = useRef<CanvasProps['onEvent']>(undefined);
    onEventRef.current = onEvent;

    useImperativeHandle(
        ref,
        () => ({
            getCanvas: () => canvasRef.current,
            requestRender: () => engineRef.current?.requestRender(),
            toDataURL: (optionsOrType: CanvasExportOptions | string = {}, legacyQuality) => {
                const canvas = canvasRef.current;
                if (!canvas) throw new Error('Canvas is not mounted.');
                const options = normalizeExportOptions(optionsOrType, legacyQuality);
                return exportCanvasDataURL(
                    createExportCanvas(canvas, engineRef.current, options, pixelRatioRef.current),
                    options.type,
                    options.quality,
                );
            },
            toBlob: (optionsOrType: CanvasExportOptions | string = {}, legacyQuality) =>
                new Promise((resolve, reject) => {
                    const canvas = canvasRef.current;
                    if (!canvas) {
                        reject(new Error('Canvas is not mounted.'));
                        return;
                    }
                    const options = normalizeExportOptions(optionsOrType, legacyQuality);
                    exportCanvasBlob(
                        createExportCanvas(
                            canvas,
                            engineRef.current,
                            options,
                            pixelRatioRef.current,
                        ),
                        options.type,
                        options.quality,
                    ).then(resolve, reject);
                }),
        }),
        [],
    );

    useEffect(() => {
        const canvas = canvasRef.current;
        const overlay = overlayRef.current;
        const container = containerRef.current;
        if (!canvas || !overlay || !container) return;

        cancelDestroyRef.current?.();
        cancelDestroyRef.current = null;
        let engine = engineRef.current;
        if (!engine) {
            const ratio = getDevicePixelRatio();
            pixelRatioRef.current = ratio;
            canvas.width = Math.round(width * ratio);
            canvas.height = Math.round(height * ratio);
            engine = new WorkerCanvasEngine({
                canvas,
                overlay,
                width,
                height,
                pixelRatio: ratio,
                accessibility,
                touchEnabled,
                showGridGuides,
                showComponentBounds,
                onReady: () => onReadyRef.current?.(),
                onFrame: (time, frameContext) => onFrameRef.current?.(time, frameContext),
                onEvent: (event) => onEventRef.current?.(event),
            });
            engineRef.current = engine;
            engine.setStaticCacheEnabled(staticCache);
            engine.update(tree);
            engine.start();
        }
        const activeEngine = engine;
        const wheel = (event: WheelEvent) => {
            activeEngine.wheel({
                currentTarget: canvas,
                clientX: event.clientX,
                clientY: event.clientY,
                deltaY: event.deltaY,
                preventDefault: () => event.preventDefault(),
            });
        };
        container.addEventListener('wheel', wheel, { passive: false });

        return () => {
            container.removeEventListener('wheel', wheel);
            let cancelled = false;
            const cancel = () => {
                cancelled = true;
            };
            cancelDestroyRef.current = cancel;
            queueMicrotask(() => {
                if (cancelled) return;
                activeEngine.destroy();
                if (engineRef.current === activeEngine) engineRef.current = null;
                if (cancelDestroyRef.current === cancel) cancelDestroyRef.current = null;
            });
        };
    }, []);

    useEffect(() => {
        const ratio = getDevicePixelRatio();
        pixelRatioRef.current = ratio;
        engineRef.current?.resize(width, height, ratio);
    }, [width, height]);

    useEffect(() => {
        engineRef.current?.update(tree);
        committedTree.current = tree;
    }, [tree]);

    useEffect(() => {
        engineRef.current?.setStaticCacheEnabled(staticCache);
    }, [staticCache]);

    useEffect(() => {
        engineRef.current?.setAccessibilityEnabled(accessibility);
    }, [accessibility]);

    useEffect(() => {
        engineRef.current?.setTouchEnabled(touchEnabled);
    }, [touchEnabled]);

    useEffect(() => {
        engineRef.current?.setGridGuides(showGridGuides);
    }, [showGridGuides]);

    useEffect(() => {
        engineRef.current?.setComponentBounds(showComponentBounds);
    }, [showComponentBounds]);

    return (
        <div
            ref={containerRef}
            className={className}
            style={{ ...style, position: 'relative', width, height }}
        >
            <canvas
                ref={canvasRef}
                aria-label={ariaLabel}
                style={{ display: 'block', width: '100%', height: '100%' }}
                onPointerDown={(event) => engineRef.current?.pointerDown(event)}
                onPointerMove={(event) => engineRef.current?.pointerMove(event)}
                onPointerLeave={(event) => engineRef.current?.pointerLeave(event.pointerType)}
                onPointerUp={(event) => engineRef.current?.pointerUp(event)}
                onPointerCancel={(event) => engineRef.current?.pointerUp(event, true)}
            />
            <div
                ref={overlayRef}
                style={{
                    position: 'absolute',
                    inset: 0,
                    overflow: 'hidden',
                    pointerEvents: 'none',
                }}
            />
        </div>
    );
});
