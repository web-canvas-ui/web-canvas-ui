import { roundRectPath } from '../components/draw-utils';
import type { GlassShadow } from '../glass-components/GlassButton/logic';
import { createUniOffscreenCanvas, type UniOffscreenCanvas } from './offscreen-canvas';

export function createUniGlassShadowRenderer(
    destination: CanvasRenderingContext2D,
): (shadow: GlassShadow) => void {
    let canvas: UniOffscreenCanvas | undefined;
    return ({ width, height, radius, color, blur, offsetY }) => {
        const transform = destination.getTransform();
        let scaleX = Math.hypot(transform.a, transform.b);
        let scaleY = Math.hypot(transform.c, transform.d);
        if (!scaleX || !scaleY) return;
        let padding = Math.ceil(blur * 2 + Math.abs(offsetY) + 2);
        const desiredWidth = width * scaleX + padding * 2;
        const desiredHeight = height * scaleY + padding * 2;
        const factor = Math.min(
            1,
            8190 / desiredWidth,
            8190 / desiredHeight,
            Math.sqrt(3_990_000 / (desiredWidth * desiredHeight)),
        );
        scaleX *= factor;
        scaleY *= factor;
        padding *= factor;
        const pixelWidth = Math.ceil(width * scaleX + padding * 2);
        const pixelHeight = Math.ceil(height * scaleY + padding * 2);
        if (!canvas) canvas = createUniOffscreenCanvas(pixelWidth, pixelHeight);
        if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
        if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
        const context = canvas.getContext('2d');
        if (!context)
            throw new Error('[canvas-ui/uniapp] Glass shadow Canvas 2D context is unavailable.');

        context.save();
        context.setTransform(1, 0, 0, 1, 0, 0);
        context.clearRect(0, 0, pixelWidth, pixelHeight);
        context.setTransform(scaleX, 0, 0, scaleY, padding, padding);
        context.beginPath();
        roundRectPath(context, 0, 0, width, height, radius);
        context.fillStyle = '#000';
        context.shadowColor = color;
        context.shadowBlur = blur * factor;
        context.shadowOffsetX = 0;
        context.shadowOffsetY = offsetY * factor;
        context.fill();
        // Keep only the rounded path's shadow; image shadows can use rectangular bounds on WeChat.
        context.shadowColor = 'rgba(0, 0, 0, 0)';
        context.shadowBlur = 0;
        context.globalCompositeOperation = 'destination-out';
        context.fill();
        context.restore();

        destination.shadowColor = 'rgba(0, 0, 0, 0)';
        destination.shadowBlur = 0;
        destination.drawImage(
            canvas,
            -padding / scaleX,
            -padding / scaleY,
            pixelWidth / scaleX,
            pixelHeight / scaleY,
        );
    };
}
