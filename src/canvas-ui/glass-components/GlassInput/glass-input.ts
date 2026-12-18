import { drawInput, textInputHeight } from '../../components/Input';
import type { InputProps, InputDrawProps } from '../../components/Input';
import { number } from '../../components/draw-utils';
import { createComponent } from '../../components/shared';
import { drawGlassButton } from '../GlassButton';
import type { GlassSurfaceProps } from '../glass-options';

export type GlassInputProps = Omit<InputProps, 'bgColor'> & GlassSurfaceProps;
export type GlassInputDrawProps = Omit<InputDrawProps, 'bgColor'> & GlassSurfaceProps;

export const GlassInput = createComponent<GlassInputProps>('glassInput');

export function drawGlassInput(
    context: CanvasRenderingContext2D,
    props: GlassInputDrawProps,
): void {
    const width = number(props.width, 200);
    const height = textInputHeight(props, false);
    if (width <= 0 || height <= 0) return;
    drawGlassButton(context, {
        width,
        height,
        borderRadius: number(props.borderRadius, 4),
        text: '',
        disabled: props.disabled,
        frosted: props.frosted,
        gradient: props.gradient,
    });
    drawInput(context, {
        ...props,
        borderColor: props.borderColor ?? 'rgba(255, 255, 255, 0.65)',
        focusBorderColor: props.focusBorderColor ?? 'rgba(255, 255, 255, 0.85)',
        _transparentSurface: true,
    });
}
