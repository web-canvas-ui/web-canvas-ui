import { drawInput, textInputHeight } from '../../components/Input';
import type { InputProps, InputDrawProps } from '../../components/Input';
import { number } from '../../components/draw-utils';
import { createComponent } from '../../components/shared';
import { drawGlassButton } from '../GlassButton';

export type GlassInputProps = Omit<InputProps, 'bgColor'>;
export type GlassInputDrawProps = Omit<InputDrawProps, 'bgColor'>;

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
    });
    drawInput(context, {
        ...props,
        borderColor: props.borderColor ?? 'rgba(255, 255, 255, 0.65)',
        focusBorderColor: props.focusBorderColor ?? 'rgba(100, 116, 139, 0.85)',
        _transparentSurface: true,
    });
}
