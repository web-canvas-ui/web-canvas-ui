import type { TransformProps } from '../../types';
import { createComponent } from '../../components/shared';
import { number } from '../../components/draw-utils';
import { drawGlassButton } from '../GlassButton';
import type { GlassSurfaceProps } from '../glass-options';

export interface GlassCardProps extends TransformProps, GlassSurfaceProps {
    width?: number;
    height?: number;
    borderRadius?: number;
    children?: unknown;
}

export const GlassCard = createComponent<GlassCardProps>('glassCard');

export function drawGlassCard(context: CanvasRenderingContext2D, props: GlassCardProps): void {
    drawGlassButton(context, {
        width: number(props.width, 300),
        height: number(props.height, 180),
        borderRadius: number(props.borderRadius, 18),
        frosted: props.frosted,
        gradient: props.gradient,
        _externalHoverTransform: true,
    });
}
