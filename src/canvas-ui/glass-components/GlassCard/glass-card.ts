import type { TransformProps } from '../../types';
import { createComponent } from '../../components/shared';
import { roundRectPath, number } from '../../components/draw-utils';
import { prepareGlassSurface, refractBackdrop } from '../GlassButton/logic';

export interface GlassCardProps extends TransformProps {
    width?: number;
    height?: number;
    borderRadius?: number;
    children?: unknown;
}

export const GlassCard = createComponent<GlassCardProps>('glassCard');

export function drawGlassCard(context: CanvasRenderingContext2D, props: GlassCardProps): void {
    const width = number(props.width, 300);
    const height = number(props.height, 180);
    const backdrop = refractBackdrop(context, width, height, false);
    if (width === 0 || height === 0) return;
    const radius = Math.max(0, Math.min(number(props.borderRadius, 18), width / 2, height / 2));

    context.save();
    context.shadowColor = 'rgba(15, 23, 42, 0.14)';
    context.shadowBlur = 18;
    context.shadowOffsetY = 8;
    context.beginPath();
    roundRectPath(context, 0, 0, width, height, radius);
    context.fillStyle = 'rgba(255, 255, 255, 0.18)';
    context.fill();
    context.restore();

    const layer = prepareGlassSurface(context, width, height);
    const surface = layer.context;
    surface.save();
    surface.beginPath();
    roundRectPath(surface, 0, 0, width, height, radius);
    surface.clip();
    if (backdrop) {
        surface.save();
        surface.filter = 'blur(10px)';
        surface.drawImage(
            backdrop.canvas,
            0,
            0,
            backdrop.width,
            backdrop.height,
            0,
            0,
            width,
            height,
        );
        surface.restore();
    }
    surface.fillStyle = 'rgba(255, 255, 255, 0.32)';
    surface.fillRect(0, 0, width, height);
    const highlight = surface.createLinearGradient(0, 0, 0, height);
    highlight.addColorStop(0, 'rgba(255, 255, 255, 0.28)');
    highlight.addColorStop(1, 'rgba(255, 255, 255, 0.05)');
    surface.fillStyle = highlight;
    surface.fillRect(0, 0, width, height);
    surface.beginPath();
    roundRectPath(
        surface,
        0.5,
        0.5,
        Math.max(0, width - 1),
        Math.max(0, height - 1),
        Math.max(0, radius - 0.5),
    );
    surface.lineWidth = 1;
    surface.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    surface.stroke();
    surface.restore();

    context.save();
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';
    context.drawImage(layer.canvas, 0, 0, layer.width, layer.height, 0, 0, width, height);
    context.restore();
}
