import { SWITCH_HEIGHT, SWITCH_WIDTH, type SwitchProps } from '../../components/Switch';
import { roundRectPath, number, themeColor } from '../../components/draw-utils';
import { createComponent } from '../../components/shared';
import { drawGlassButton } from '../GlassButton';
import { GLASS_ACTIVE_TRACK_OPACITY } from '../glass-theme';

export type GlassSwitchProps = Omit<SwitchProps, 'onColor' | 'offColor' | 'thumbColor'>;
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
    context.save();
    context.beginPath();
    roundRectPath(context, 0, 0, width, height, radius);
    context.fillStyle = props.checked
        ? themeColor(context, '--canvas-ui-switch-on', '#1677ff')
        : 'rgba(80, 90, 105, 0.22)';
    context.save();
    if (props.checked) context.globalAlpha *= GLASS_ACTIVE_TRACK_OPACITY;
    context.fill();
    context.restore();
    context.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    context.lineWidth = 1;
    context.stroke();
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
        _reduceRefractionQuality:
            position > 0.001 && position < 0.999 && position !== (props.checked ? 1 : 0),
    });
    context.restore();
}
