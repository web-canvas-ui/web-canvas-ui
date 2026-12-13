import type { ButtonProps } from '../../components/Button';
import { roundRectPath, fitText, number, themeColor } from '../../components/draw-utils';
import { createComponent } from '../../components/shared';
import { prepareGlassSurface, refractBackdrop } from './logic';

export type GlassButtonProps = Omit<ButtonProps, 'backgroundColor' | 'fontColor' | 'borderColor'>;

export const GlassButton = createComponent<GlassButtonProps>('glassButton');

export type GlassButtonDrawProps = GlassButtonProps & {
    pressed?: boolean;
    _hoverProgress?: number;
    _hoverVelocity?: number;
    _externalHoverTransform?: boolean;
    _reduceRefractionQuality?: boolean;
};

export function drawGlassButton(
    destination: CanvasRenderingContext2D,
    props: GlassButtonDrawProps,
): void {
    const width = number(props.width, 120);
    const height = number(props.height, 40);
    const radius = Math.max(
        0,
        Math.min(number(props.borderRadius, height / 2), width / 2, height / 2),
    );
    const pressed = props.pressed === true;
    const hover =
        props.disabled === true ? 0 : Math.max(0, Math.min(1, number(props._hoverProgress, 0)));
    const velocity = Math.max(-1, Math.min(1, number(props._hoverVelocity, 0) / 8));
    const bevel = Math.min(pressed ? 2 : 3 + hover, width / 5, height / 5);
    const moving =
        props._reduceRefractionQuality === true ||
        pressed ||
        Math.abs(number(props._hoverVelocity, 0)) > 0.75;
    if (width === 0 || height === 0) return;
    if (width < 0 || height < 0)
        throw new RangeError('Glass surface dimensions must be non-negative.');

    destination.save();
    if (!props._externalHoverTransform) {
        const wobble = velocity * 0.008;
        const scaleY = pressed ? 0.975 : 1 + hover * 0.18 - wobble;
        const scaleX =
            width === height && radius === width / 2
                ? scaleY
                : pressed
                  ? 0.975
                  : 1 + hover * 0.08 + wobble;
        destination.translate(width / 2, height / 2 - hover + (pressed ? 1 : 0));
        destination.scale(scaleX, scaleY);
        destination.translate(-width / 2, -height / 2);
    }
    const backdrop = refractBackdrop(destination, width, height, pressed, hover, moving);
    const layer = prepareGlassSurface(destination, width, height);
    const context = layer.context;
    context.save();
    context.direction = destination.direction;
    context.fontKerning = destination.fontKerning;
    context.fontStretch = destination.fontStretch;
    context.fontVariantCaps = destination.fontVariantCaps;
    context.letterSpacing = destination.letterSpacing;
    context.wordSpacing = destination.wordSpacing;
    context.textRendering = destination.textRendering;
    context.beginPath();
    roundRectPath(context, 0, 0, width, height, radius);
    context.clip();
    if (backdrop) {
        context.save();
        context.globalAlpha = 1;
        context.globalCompositeOperation = 'copy';
        context.filter = `blur(${pressed ? 0.35 : 0.75 - hover * 0.25}px)`;
        context.drawImage(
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
        context.restore();
    }

    const surface = context.createLinearGradient(0, 0, 0, height);
    surface.addColorStop(0, `rgba(255, 255, 255, ${0.2 + hover * 0.08})`);
    const small = Math.min(width, height) <= 24;
    surface.addColorStop(0.26, small ? 'rgba(255, 255, 255, 0.32)' : 'rgba(255, 255, 255, 0.055)');
    surface.addColorStop(0.68, small ? 'rgba(255, 255, 255, 0.2)' : 'rgba(255, 255, 255, 0.025)');
    surface.addColorStop(1, 'rgba(255, 255, 255, 0.16)');
    context.fillStyle = surface;
    context.fillRect(0, 0, width, height);

    const glint = context.createRadialGradient(
        width * (0.18 + hover * 0.12),
        height * 0.2,
        0,
        width * (0.18 + hover * 0.12),
        height * 0.2,
        Math.max(1, Math.min(width, height) * 0.85),
    );
    glint.addColorStop(0, `rgba(255, 255, 255, ${pressed ? 0.06 : 0.14 + hover * 0.12})`);
    glint.addColorStop(1, 'rgba(255, 255, 255, 0)');
    context.fillStyle = glint;
    context.fillRect(0, 0, width, height);

    function strokeInset(inset: number, lineWidth: number, color: string | CanvasGradient): void {
        context.beginPath();
        roundRectPath(
            context,
            inset,
            inset,
            Math.max(0, width - inset * 2),
            Math.max(0, height - inset * 2),
            Math.max(0, radius - inset),
        );
        context.lineWidth = lineWidth;
        context.strokeStyle = color;
        context.stroke();
    }

    const edge = context.createLinearGradient(0, 0, 0, height);
    edge.addColorStop(0, 'rgba(15, 23, 42, 0.12)');
    edge.addColorStop(0.45, 'rgba(15, 23, 42, 0.045)');
    edge.addColorStop(1, 'rgba(255, 255, 255, 0.38)');
    strokeInset(bevel / 2, bevel, edge);

    const rim = context.createLinearGradient(0, 0, width, height);
    rim.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
    rim.addColorStop(0.32 + hover * 0.12, 'rgba(255, 255, 255, 0.62)');
    rim.addColorStop(0.64, 'rgba(30, 41, 59, 0.16)');
    rim.addColorStop(1, 'rgba(255, 255, 255, 0.96)');
    strokeInset(0.6, 1.2, rim);

    if (props.text !== undefined && props.text !== '') {
        context.font = `600 ${number(props.fontSize, 15)}px sans-serif`;
        context.textBaseline = 'middle';
        context.textAlign = 'center';
        context.fillStyle = themeColor(destination, '--canvas-ui-text-color', '#1e293b');
        context.shadowColor = 'rgba(255, 255, 255, 0.8)';
        context.shadowBlur = 1.5;
        context.shadowOffsetY = 1;
        context.fillText(
            fitText(context, String(props.text), Math.max(0, width - 16)),
            width / 2,
            height / 2 + (pressed ? 1 : 0),
        );
    }
    context.restore();
    const elevation = Math.min(1, height / 36);
    destination.shadowColor = 'rgba(15, 23, 42, 0.2)';
    destination.shadowBlur = (pressed ? 4 : 10 + hover * 5) * elevation;
    destination.shadowOffsetY = (pressed ? 1 : 3 + hover) * elevation;
    destination.shadowOffsetX = 0;
    destination.imageSmoothingEnabled = true;
    destination.imageSmoothingQuality = 'high';
    destination.drawImage(layer.canvas, 0, 0, layer.width, layer.height, 0, 0, width, height);
    destination.restore();
}
