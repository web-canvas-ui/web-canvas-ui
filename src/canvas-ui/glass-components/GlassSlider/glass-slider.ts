import type { SliderProps } from '../../components/Slider';
import { roundRectPath, number, themeColor } from '../../components/draw-utils';
import { createComponent } from '../../components/shared';
import { drawGlassButton } from '../GlassButton';
import { GLASS_ACTIVE_TRACK_OPACITY } from '../glass-theme';

export type GlassSliderProps = Omit<SliderProps, 'trackColor' | 'activeColor' | 'thumbColor'>;
export type GlassSliderDrawProps = GlassSliderProps & {
    _hoverProgress?: number;
    _hoverVelocity?: number;
    _dragProgress?: number;
};

export const GlassSlider = createComponent<GlassSliderProps>('glassSlider');

export function glassSliderThumb(props: {
    width?: unknown;
    height?: unknown;
    min?: unknown;
    max?: unknown;
    value?: unknown;
}): {
    x: number;
    y: number;
    radius: number;
} {
    const width = number(props.width, 160);
    const height = number(props.height, 32);
    const min = number(props.min, 0);
    const max = number(props.max, 100);
    const value = Math.max(min, Math.min(max, number(props.value, min)));
    const ratio = max <= min ? 0 : (value - min) / (max - min);
    const radius = Math.max(0, Math.min(8, height / 3));
    return { x: radius + ratio * Math.max(0, width - radius * 2), y: height / 2, radius };
}

export function glassSliderThumbContains(
    nodeProps: Record<string, unknown>,
    x: number,
    y: number,
): boolean {
    const thumb = glassSliderThumb(nodeProps);
    return Math.hypot(x - thumb.x, y - thumb.y) <= thumb.radius;
}

export function drawGlassSlider(
    context: CanvasRenderingContext2D,
    props: GlassSliderDrawProps,
): void {
    const width = number(props.width, 160);
    const height = number(props.height, 32);
    if (width <= 0 || height <= 0) return;
    const { x, y, radius } = glassSliderThumb(props);
    if (!radius) return;
    const trackHeight = Math.min(10, height / 2);
    const trackWidth = Math.max(0, width - radius * 2);
    context.save();
    context.beginPath();
    roundRectPath(context, radius, y - trackHeight / 2, trackWidth, trackHeight, trackHeight / 2);
    context.fillStyle = 'rgba(80, 90, 105, 0.22)';
    context.fill();
    context.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    context.lineWidth = 1;
    context.stroke();
    if (x > radius) {
        context.beginPath();
        roundRectPath(
            context,
            radius,
            y - trackHeight / 2,
            x - radius,
            trackHeight,
            trackHeight / 2,
        );
        context.fillStyle = themeColor(context, '--canvas-ui-slider-active', '#1677ff');
        context.save();
        context.globalAlpha *= GLASS_ACTIVE_TRACK_OPACITY;
        context.fill();
        context.restore();
    }
    context.translate(x, y);
    const dragScale = 1 + 0.75 * Math.max(0, Math.min(1, number(props._dragProgress, 0)));
    context.scale(dragScale, dragScale);
    context.translate(-radius, -radius);
    drawGlassButton(context, {
        width: radius * 2,
        height: radius * 2,
        borderRadius: radius,
        text: '',
        disabled: props.disabled,
        _hoverProgress: props._hoverProgress,
        _hoverVelocity: props._hoverVelocity,
        _reduceRefractionQuality: props._dragProgress !== undefined && props._dragProgress > 0,
    });
    context.restore();
}
