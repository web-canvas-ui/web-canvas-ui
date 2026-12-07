import type { ButtonProps } from '../../components/Button';
import { fitText, number } from '../../components/draw-utils';
import { createComponent } from '../../components/shared';
import { refractBackdrop } from './logic';

export type GlassButtonProps = Omit<ButtonProps, 'backgroundColor' | 'fontColor' | 'borderColor'>;

export const GlassButton = createComponent<GlassButtonProps>('glassButton');

export type GlassButtonDrawProps = GlassButtonProps & { pressed?: boolean };

export function drawGlassButton(
    context: CanvasRenderingContext2D,
    props: GlassButtonDrawProps,
): void {
    const width = number(props.width, 120);
    const height = number(props.height, 40);
    const radius = Math.max(
        0,
        Math.min(number(props.borderRadius, height / 2), width / 2, height / 2),
    );
    const pressed = props.pressed === true;
    const bevel = Math.min(pressed ? 2.5 : 5, width / 4, height / 4);
    const backdrop = refractBackdrop(context, width, height, pressed);

    context.save();
    context.shadowColor = 'rgba(15, 23, 42, 0.28)';
    context.shadowBlur = pressed ? 5 : 14;
    context.shadowOffsetY = pressed ? 1 : 7;
    context.shadowOffsetX = 0;
    context.beginPath();
    context.roundRect(0, 0, width, height, radius);
    context.fillStyle = 'rgba(255, 255, 255, 0.14)';
    context.fill();
    context.shadowColor = 'transparent';
    context.clip();
    if (backdrop) {
        context.save();
        context.globalAlpha = 1;
        context.globalCompositeOperation = 'copy';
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
        context.fillStyle = 'rgba(255, 255, 255, 0.08)';
        context.fill();
    }

    const surface = context.createLinearGradient(0, 0, 0, height);
    surface.addColorStop(0, pressed ? 'rgba(15, 23, 42, 0.24)' : 'rgba(15, 23, 42, 0.16)');
    surface.addColorStop(0.3, 'rgba(15, 23, 42, 0.04)');
    surface.addColorStop(0.55, 'rgba(255, 255, 255, 0.03)');
    surface.addColorStop(0.82, pressed ? 'rgba(255, 255, 255, 0.08)' : 'rgba(255, 255, 255, 0.22)');
    surface.addColorStop(1, pressed ? 'rgba(255, 255, 255, 0.16)' : 'rgba(255, 255, 255, 0.48)');
    context.fillStyle = surface;
    context.fillRect(0, 0, width, height);

    const glint = context.createRadialGradient(
        width * 0.18,
        height * 0.25,
        0,
        width * 0.18,
        height * 0.25,
        Math.max(1, height * 1.4),
    );
    glint.addColorStop(0, pressed ? 'rgba(255, 255, 255, 0.08)' : 'rgba(255, 255, 255, 0.3)');
    glint.addColorStop(1, 'rgba(255, 255, 255, 0)');
    context.fillStyle = glint;
    context.fillRect(0, 0, width, height);

    function strokeInset(inset: number, lineWidth: number, color: string | CanvasGradient): void {
        context.beginPath();
        context.roundRect(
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
    edge.addColorStop(0, 'rgba(15, 23, 42, 0.18)');
    edge.addColorStop(0.35, 'rgba(255, 255, 255, 0.2)');
    edge.addColorStop(0.65, 'rgba(255, 255, 255, 0.08)');
    edge.addColorStop(1, 'rgba(255, 255, 255, 0.66)');
    strokeInset(bevel / 2, bevel, edge);

    const innerEdge = context.createLinearGradient(0, bevel, 0, height - bevel);
    innerEdge.addColorStop(0, 'rgba(15, 23, 42, 0.22)');
    innerEdge.addColorStop(0.25, 'rgba(15, 23, 42, 0.03)');
    innerEdge.addColorStop(0.65, 'rgba(255, 255, 255, 0)');
    innerEdge.addColorStop(1, 'rgba(255, 255, 255, 0.5)');
    strokeInset(bevel, 1, innerEdge);

    const rim = context.createLinearGradient(0, 0, width * 0.08, height);
    rim.addColorStop(0, 'rgba(255, 255, 255, 0.48)');
    rim.addColorStop(0.2, 'rgba(15, 23, 42, 0.18)');
    rim.addColorStop(0.5, 'rgba(255, 255, 255, 0.5)');
    rim.addColorStop(1, 'rgba(255, 255, 255, 0.98)');
    strokeInset(0.65, 1.3, rim);

    context.font = `${number(props.fontSize, 15)}px sans-serif`;
    context.textBaseline = 'middle';
    context.textAlign = 'center';
    context.fillStyle = '#1e293b';
    context.shadowColor = 'rgba(255, 255, 255, 0.72)';
    context.shadowBlur = 1;
    context.shadowOffsetY = 1;
    context.fillText(
        fitText(context, String(props.text ?? ''), Math.max(0, width - 16)),
        width / 2,
        height / 2 + (pressed ? 1 : 0),
    );
    context.restore();
}
