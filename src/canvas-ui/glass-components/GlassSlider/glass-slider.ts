import type { SliderProps } from '../../components/Slider';
import { number, roundRectPath } from '../../components/draw-utils';
import { createComponent } from '../../components/shared';
import { drawGlassButton } from '../GlassButton';
import { glassGradient, glassThemeGradient, type GlassSurfaceProps } from '../glass-options';

export type GlassSliderProps = Omit<SliderProps, 'trackColor' | 'activeColor' | 'thumbColor'> &
    GlassSurfaceProps;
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
    const trackGradient = glassGradient(
        props.gradient ?? glassThemeGradient(context, '--canvas-ui-slider-active', '#1677ff'),
    );
    context.save();
    context.save();
    context.translate(radius, y - trackHeight / 2);
    drawGlassButton(context, {
        width: trackWidth,
        height: trackHeight,
        borderRadius: trackHeight / 2,
        text: '',
        disabled: props.disabled,
        frosted: props.frosted,
        _subtleSurface: true,
        _reduceRefractionQuality: props._dragProgress !== undefined && props._dragProgress > 0,
    });
    context.restore();
    if (x > radius && trackGradient) {
        const trackY = y - trackHeight / 2;
        const progressGradient = context.createLinearGradient(
            radius,
            trackY,
            radius + trackWidth,
            trackY,
        );
        progressGradient.addColorStop(0, trackGradient.from);
        progressGradient.addColorStop(1, trackGradient.to);
        context.save();
        context.beginPath();
        roundRectPath(context, radius, trackY, x - radius, trackHeight, trackHeight / 2);
        context.clip();
        context.fillStyle = progressGradient;
        context.fillRect(radius, trackY, trackWidth, trackHeight);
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
