import type { CanvasPaint, TransformProps } from '../../types';
import { roundRectPath, number, paint, string, themeColor } from '../draw-utils';
import { createComponent } from '../shared';

export interface RectProps extends TransformProps {
    width?: number;
    height?: number;
    color?: CanvasPaint;
    radius?: number;
    stroke?: string;
    strokeWidth?: number;
}

type RectDrawProps = RectProps & {
    _tablePart?: 'header' | 'border' | 'hover';
};

export const Rect = createComponent<RectProps>('rect');

export function drawRect(context: CanvasRenderingContext2D, props: RectDrawProps): void {
    if (props._tablePart === 'hover' && props.color === 'transparent') return;
    const width = number(props.width, 100);
    const height = number(props.height, 40);
    const radius = Math.max(0, Math.min(number(props.radius, 0), width / 2, height / 2));
    context.beginPath();
    roundRectPath(context, 0, 0, width, height, radius);
    const fill =
        props._tablePart === 'header'
            ? themeColor(context, '--canvas-ui-table-header-background', '#f5f5f5')
            : props._tablePart === 'hover'
              ? themeColor(context, '--canvas-ui-table-row-hover-background', '#f5f5f5')
              : props._tablePart === 'border'
                ? themeColor(context, '--canvas-ui-table-border', '#e5e7eb')
                : themeColor(context, '--canvas-ui-rect-background', 'transparent');
    context.fillStyle = paint(context, props.color, 0, 0, width, height, fill);
    context.fill();
    if (props.stroke) {
        context.strokeStyle = string(
            props.stroke,
            themeColor(context, '--canvas-ui-rect-border', '#000'),
        );
        context.lineWidth = number(props.strokeWidth, 1);
        context.stroke();
    }
}
