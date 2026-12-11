import type { ButtonProps } from '../../components/Button';
import { roundRectPath, fitText, number } from '../../components/draw-utils';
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
    const bevel = Math.min(pressed ? 1.8 : 2.4 + hover * 0.6, width / 4, height / 4);
    const moving =
        props._reduceRefractionQuality === true ||
        pressed ||
        Math.abs(number(props._hoverVelocity, 0)) > 0.75;
    const backdrop = refractBackdrop(destination, width, height, pressed, hover, moving);
    if (width === 0 || height === 0) return;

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
    destination.shadowColor = 'rgba(15, 23, 42, 0.22)';
    destination.shadowBlur = pressed ? 5 : 12 + hover * 6;
    destination.shadowOffsetY = pressed ? 1 : 6 - hover;
    destination.shadowOffsetX = 0;
    destination.beginPath();
    roundRectPath(destination, 0, 0, width, height, radius);
    destination.fillStyle = 'rgba(255, 255, 255, 0.06)';
    destination.fill();
    destination.shadowColor = 'transparent';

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
        context.filter = `blur(${pressed ? 0.35 : 0.9 - hover * 0.35}px)`;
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
        context.fillStyle = 'rgba(255, 255, 255, 0.045)';
        context.fill();
    }

    const surface = context.createLinearGradient(0, 0, 0, height);
    surface.addColorStop(0, `rgba(15, 23, 42, ${pressed ? 0.2 : 0.13 - hover * 0.03})`);
    surface.addColorStop(0.18, 'rgba(255, 255, 255, 0.16)');
    surface.addColorStop(0.5, 'rgba(255, 255, 255, 0.015)');
    surface.addColorStop(0.82, `rgba(255, 255, 255, ${0.12 + hover * 0.06})`);
    surface.addColorStop(1, pressed ? 'rgba(255, 255, 255, 0.18)' : 'rgba(255, 255, 255, 0.3)');
    context.fillStyle = surface;
    context.fillRect(0, 0, width, height);

    const glint = context.createRadialGradient(
        width * (0.18 + hover * 0.12),
        height * 0.2,
        0,
        width * (0.18 + hover * 0.12),
        height * 0.2,
        Math.max(1, height * 1.5),
    );
    glint.addColorStop(0, `rgba(255, 255, 255, ${pressed ? 0.08 : 0.24 + hover * 0.1})`);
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

    const edge = context.createLinearGradient(0, 0, width * 0.15, height);
    edge.addColorStop(0, 'rgba(255, 255, 255, 0.78)');
    edge.addColorStop(0.22, 'rgba(255, 255, 255, 0.2)');
    edge.addColorStop(0.55, 'rgba(15, 23, 42, 0.1)');
    edge.addColorStop(1, 'rgba(255, 255, 255, 0.66)');
    strokeInset(bevel / 2, bevel, edge);

    const innerEdge = context.createLinearGradient(0, bevel, 0, height - bevel);
    innerEdge.addColorStop(0, 'rgba(15, 23, 42, 0.15)');
    innerEdge.addColorStop(0.3, 'rgba(15, 23, 42, 0.015)');
    innerEdge.addColorStop(0.7, 'rgba(255, 255, 255, 0.02)');
    innerEdge.addColorStop(1, 'rgba(255, 255, 255, 0.34)');
    strokeInset(bevel, 1, innerEdge);

    const rim = context.createLinearGradient(0, 0, 0, height);
    rim.addColorStop(0, 'rgba(255, 255, 255, 0.82)');
    rim.addColorStop(0.25, 'rgba(255, 255, 255, 0.3)');
    rim.addColorStop(0.55, 'rgba(15, 23, 42, 0.14)');
    rim.addColorStop(1, 'rgba(255, 255, 255, 0.76)');
    strokeInset(0.65, 1.1, rim);

    context.font = `600 ${number(props.fontSize, 15)}px sans-serif`;
    context.textBaseline = 'middle';
    context.textAlign = 'center';
    context.fillStyle = '#1e293b';
    context.shadowColor = 'rgba(255, 255, 255, 0.8)';
    context.shadowBlur = 1.5;
    context.shadowOffsetY = 1;
    context.fillText(
        fitText(context, String(props.text ?? ''), Math.max(0, width - 16)),
        width / 2,
        height / 2 + (pressed ? 1 : 0),
    );
    context.restore();
    destination.imageSmoothingEnabled = true;
    destination.imageSmoothingQuality = 'high';
    destination.drawImage(layer.canvas, 0, 0, layer.width, layer.height, 0, 0, width, height);
    destination.restore();
}
