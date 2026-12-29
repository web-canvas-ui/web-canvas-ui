import { SWITCH_HEIGHT, SWITCH_WIDTH, type SwitchProps } from '../../components/Switch';
import { number } from '../../components/draw-utils';
import { createComponent } from '../../components/shared';
import { drawGlassButton } from '../GlassButton';
import { glassThemeGradient, type GlassSurfaceProps } from '../glass-options';

export type GlassSwitchProps = Omit<
    SwitchProps,
    'onColor' | 'offColor' | 'thumbColor' | 'onText' | 'offText' | 'onIcon' | 'offIcon'
> &
    GlassSurfaceProps;
export type GlassSwitchDrawProps = GlassSwitchProps & {
    _glassPosition?: number;
    _hoverProgress?: number;
    _hoverVelocity?: number;
};

export const GlassSwitch = createComponent<GlassSwitchProps>('glassSwitch');

export function drawGlassSwitch(
    context: CanvasRenderingContext2D,
    props: GlassSwitchDrawProps,
): void {
    const width = number(props.width, SWITCH_WIDTH);
    const height = number(props.height, SWITCH_HEIGHT);
    const radius = Math.min(width, height) / 2;
    const inset = Math.min(3, radius / 2);
    const thumbRadius = radius - inset;
    const position = Math.max(0, Math.min(1, number(props._glassPosition, props.checked ? 1 : 0)));
    const moving = position > 0.001 && position < 0.999 && position !== (props.checked ? 1 : 0);
    const trackGradient = props.checked
        ? (props.gradient ?? glassThemeGradient(context, '--canvas-ui-switch-on', '#1677ff'))
        : undefined;
    context.save();
    drawGlassButton(context, {
        width,
        height,
        borderRadius: radius,
        text: '',
        disabled: props.disabled,
        frosted: props.frosted,
        gradient: trackGradient,
        _externalHoverTransform: true,
        _reduceRefractionQuality: moving,
    });
    context.translate(radius + position * Math.max(0, width - radius * 2), height / 2);
    const transitionScale = 1 + 0.75 * 4 * position * (1 - position);
    context.scale(transitionScale, transitionScale);
    context.translate(-thumbRadius, -thumbRadius);
    drawGlassButton(context, {
        width: thumbRadius * 2,
        height: thumbRadius * 2,
        borderRadius: thumbRadius,
        text: '',
        disabled: props.disabled,
        _hoverProgress: props._hoverProgress,
        _hoverVelocity: props._hoverVelocity,
        _reduceRefractionQuality: moving,
    });
    context.restore();
}
