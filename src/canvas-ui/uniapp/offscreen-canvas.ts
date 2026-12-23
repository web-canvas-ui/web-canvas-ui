import type { UniAppRuntime } from './runtime';

declare const uni: UniAppRuntime;

export type UniOffscreenCanvas = HTMLCanvasElement | OffscreenCanvas;

export function isUniOffscreenCanvasSupported(): boolean {
    // Other mini-programs need their own verified canvas creation and compatibility handling.
    return (
        typeof uni !== 'undefined' &&
        uni.getSystemInfoSync?.().uniPlatform === 'mp-weixin' &&
        typeof uni.createOffscreenCanvas === 'function'
    );
}

export function createUniOffscreenCanvas(width: number, height: number): UniOffscreenCanvas {
    if (!isUniOffscreenCanvasSupported() || typeof uni.createOffscreenCanvas !== 'function')
        throw new Error('[canvas-ui/uniapp] Offscreen Canvas is unavailable on this platform.');

    const canvas = uni.createOffscreenCanvas({ type: '2d', width, height });
    if (uni.getSystemInfoSync?.().platform !== 'devtools') return canvas;

    // DevTools wraps the offscreen canvas; its visible canvas accepts the 2D context's
    // underlying canvas in drawImage, but rejects the wrapper as a different canvas type.
    const context = canvas.getContext('2d');
    if (!context) throw new Error('[canvas-ui/uniapp] Offscreen Canvas 2D context is unavailable.');
    return context.canvas;
}
