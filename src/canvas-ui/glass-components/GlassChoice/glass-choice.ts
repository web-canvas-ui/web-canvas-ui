import type { RadioProps } from '../../components/Radio';
import type { CheckboxProps } from '../../components/Checkbox';
import { choiceOptions, optionLayoutWidth } from '../../components/ChoiceGroup';
import {
    canvasFont,
    glyphCenteredY,
    number,
    string,
    themeColor,
} from '../../components/draw-utils';
import { createComponent } from '../../components/shared';
import { drawGlassButton } from '../GlassButton';
import type { GlassSurfaceProps } from '../glass-options';

export type GlassRadioProps = Omit<RadioProps, 'activeColor' | 'borderColor'> & GlassSurfaceProps;
export type GlassCheckboxProps = Omit<CheckboxProps, 'activeColor' | 'borderColor'> &
    GlassSurfaceProps;
type HoverProps = { _glassHoverIndex?: number; _hoverProgress?: number; _hoverVelocity?: number };
export type GlassRadioDrawProps = GlassRadioProps & HoverProps;
export type GlassCheckboxDrawProps = GlassCheckboxProps & HoverProps;

export const GlassRadio = createComponent<GlassRadioProps>('glassRadio');
export const GlassCheckbox = createComponent<GlassCheckboxProps>('glassCheckbox');

function drawGlassChoice(
    context: CanvasRenderingContext2D,
    props: GlassRadioDrawProps | GlassCheckboxDrawProps,
    kind: 'radio' | 'checkbox',
): void {
    const options = choiceOptions(props.options);
    const horizontal = props.direction !== 'vertical';
    const gap = number(props.gap, 12);
    const fontSize = number(props.fontSize, 14);
    const optionHeight = number(props.optionHeight, 28);
    let offsetX = 0;
    let offsetY = 0;
    context.save();
    context.font = canvasFont(fontSize);
    context.textBaseline = 'middle';
    options.forEach((option, index) => {
        const selected = Array.isArray(props.value)
            ? props.value.includes(option.value)
            : props.value === option.value;
        const centerY = offsetY + optionHeight / 2;
        const hovered = index === props._glassHoverIndex && !props.disabled && !option.disabled;
        const hover = hovered ? Math.max(0, Math.min(1, number(props._hoverProgress, 0))) : 0;
        const velocity = hovered ? number(props._hoverVelocity, 0) : 0;
        const scale = 1 + hover * 0.18;
        context.save();
        context.translate(offsetX + 9, centerY);
        context.scale(scale, scale);
        context.translate(-8, -8);
        drawGlassButton(context, {
            width: 16,
            height: 16,
            borderRadius: kind === 'radio' ? 8 : 3,
            text: '',
            disabled: props.disabled || option.disabled,
            frosted: props.frosted,
            gradient: props.gradient,
            _hoverProgress: hover,
            _hoverVelocity: velocity,
            _externalHoverTransform: true,
        });
        if (selected) {
            const active =
                props.disabled || option.disabled
                    ? string(
                          props.disabledColor,
                          themeColor(context, '--canvas-ui-choice-disabled', '#bfbfbf'),
                      )
                    : themeColor(context, '--canvas-ui-choice-active', '#1677ff');
            context.beginPath();
            if (kind === 'radio') {
                context.arc(8, 8, 4, 0, Math.PI * 2);
                context.fillStyle = active;
                context.fill();
            } else {
                context.strokeStyle = active;
                context.lineWidth = 2;
                context.moveTo(4, 8);
                context.lineTo(7, 11);
                context.lineTo(12, 4);
                context.stroke();
            }
        }
        context.restore();
        context.fillStyle = option.disabled
            ? string(
                  props.disabledColor,
                  themeColor(context, '--canvas-ui-choice-disabled', '#bfbfbf'),
              )
            : string(props.color, themeColor(context, '--canvas-ui-choice-color', '#333'));
        context.fillText(
            option.label,
            offsetX + 23,
            glyphCenteredY(context, option.label, centerY),
        );
        if (horizontal) offsetX += optionLayoutWidth(option.label, fontSize) + gap;
        else offsetY += optionHeight + gap;
    });
    context.restore();
}

export function drawGlassRadio(
    context: CanvasRenderingContext2D,
    props: GlassRadioDrawProps,
): void {
    drawGlassChoice(context, props, 'radio');
}

export function drawGlassCheckbox(
    context: CanvasRenderingContext2D,
    props: GlassCheckboxDrawProps,
): void {
    drawGlassChoice(context, props, 'checkbox');
}
