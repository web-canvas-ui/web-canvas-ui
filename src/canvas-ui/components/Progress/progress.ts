import type { TransformProps } from '../../types';
import { roundRectPath, number, string, themeColor } from '../draw-utils';
import { createComponent } from '../shared';
import { circleProgressGeometry, progressRatio } from './logic';

export interface ProgressProps extends TransformProps {
    value: number;
    min?: number;
    max?: number;
    type?: 'line' | 'circle';
    width?: number;
    height?: number;
    strokeWidth?: number;
    color?: string;
    trackColor?: string;
    textColor?: string;
    borderRadius?: number;
    showText?: boolean;
}

export const Progress = createComponent<ProgressProps>('progress');

export function drawProgress(context: CanvasRenderingContext2D, props: ProgressProps): void {
    if (props.type !== undefined && props.type !== 'line' && props.type !== 'circle')
        throw new TypeError(`Unknown Progress type: ${String(props.type)}.`);
    const ratio = progressRatio(props.value, props.min, props.max);
    if (props.type === 'circle') {
        const { width, height, diameter, x, y, strokeWidth, capRadius, fontSize } =
            circleProgressGeometry(props);
        if (diameter <= 0) return;
        const radius = (diameter - strokeWidth) / 2;
        const centerX = x + diameter / 2;
        const centerY = y + diameter / 2;
        context.lineWidth = strokeWidth;
        context.lineCap = 'round';
        context.beginPath();
        context.arc(centerX, centerY, radius, 0, Math.PI * 2);
        context.strokeStyle = string(
            props.trackColor,
            themeColor(context, '--canvas-ui-progress-track', '#f0f0f0'),
        );
        context.stroke();
        if (ratio > 0) {
            const color = string(
                props.color,
                themeColor(context, '--canvas-ui-progress-active', '#1677ff'),
            );
            if (ratio === 1 || capRadius === 0 || capRadius === strokeWidth / 2) {
                context.beginPath();
                context.arc(
                    centerX,
                    centerY,
                    radius,
                    ratio === 1 ? 0 : -Math.PI / 2,
                    ratio === 1 ? Math.PI * 2 : -Math.PI / 2 + ratio * Math.PI * 2,
                );
                context.lineCap = capRadius === 0 ? 'butt' : 'round';
                context.strokeStyle = color;
                context.stroke();
            } else {
                const start = -Math.PI / 2;
                const end = start + ratio * Math.PI * 2;
                const outerRadius = radius + strokeWidth / 2;
                const innerRadius = radius - strokeWidth / 2;
                const point = (angle: number, radial: number, tangent = 0) => ({
                    x: centerX + radial * Math.cos(angle) - tangent * Math.sin(angle),
                    y: centerY + radial * Math.sin(angle) + tangent * Math.cos(angle),
                });
                const endOuterControl = point(end, outerRadius, capRadius);
                const endOuter = point(end, outerRadius - capRadius, capRadius);
                const endInner = point(end, innerRadius + capRadius, capRadius);
                const endInnerControl = point(end, innerRadius, capRadius);
                const endInnerEdge = point(end, innerRadius);
                const startInnerControl = point(start, innerRadius, -capRadius);
                const startInner = point(start, innerRadius + capRadius, -capRadius);
                const startOuter = point(start, outerRadius - capRadius, -capRadius);
                const startOuterControl = point(start, outerRadius, -capRadius);
                const startOuterEdge = point(start, outerRadius);
                context.beginPath();
                context.arc(centerX, centerY, outerRadius, start, end);
                context.quadraticCurveTo(
                    endOuterControl.x,
                    endOuterControl.y,
                    endOuter.x,
                    endOuter.y,
                );
                context.lineTo(endInner.x, endInner.y);
                context.quadraticCurveTo(
                    endInnerControl.x,
                    endInnerControl.y,
                    endInnerEdge.x,
                    endInnerEdge.y,
                );
                context.arc(centerX, centerY, innerRadius, end, start, true);
                context.quadraticCurveTo(
                    startInnerControl.x,
                    startInnerControl.y,
                    startInner.x,
                    startInner.y,
                );
                context.lineTo(startOuter.x, startOuter.y);
                context.quadraticCurveTo(
                    startOuterControl.x,
                    startOuterControl.y,
                    startOuterEdge.x,
                    startOuterEdge.y,
                );
                context.closePath();
                context.fillStyle = color;
                context.fill();
            }
        }
        if (props.showText) {
            context.font = `${fontSize}px sans-serif`;
            context.textAlign = 'center';
            context.textBaseline = 'middle';
            context.fillStyle = string(
                props.textColor,
                themeColor(context, '--canvas-ui-progress-text', '#333'),
            );
            context.fillText(`${Math.round(ratio * 100)}%`, width / 2, height / 2);
        }
        return;
    }
    const width = number(props.width, 200);
    const height = number(props.height, 12);
    const radius = Math.max(
        0,
        Math.min(number(props.borderRadius, height / 2), height / 2, width / 2),
    );
    context.beginPath();
    roundRectPath(context, 0, 0, width, height, radius);
    context.fillStyle = string(
        props.trackColor,
        themeColor(context, '--canvas-ui-progress-track', '#f0f0f0'),
    );
    context.fill();
    if (ratio > 0) {
        context.save();
        context.beginPath();
        roundRectPath(context, 0, 0, width, height, radius);
        context.clip();
        context.fillStyle = string(
            props.color,
            themeColor(context, '--canvas-ui-progress-active', '#1677ff'),
        );
        context.fillRect(0, 0, width * ratio, height);
        context.restore();
    }
    if (props.showText) {
        context.font = `${Math.max(10, height)}px sans-serif`;
        context.textBaseline = 'middle';
        context.fillStyle = string(
            props.textColor,
            themeColor(context, '--canvas-ui-progress-text', '#333'),
        );
        context.fillText(`${Math.round(ratio * 100)}%`, width + 8, height / 2);
    }
}
