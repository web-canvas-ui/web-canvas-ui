import type { SceneNode } from '../../scene';
import type { TransformProps } from '../../types';
import { roundRectPath, fitText, measureLines, number, themeColor } from '../draw-utils';
import { drawIcon } from '../Icon';
import { createComponent } from '../shared';

export type AlertType = 'info' | 'success' | 'warning' | 'error';

export interface AlertProps extends TransformProps {
    title: string;
    description?: string;
    type?: AlertType;
    width?: number;
    height?: number;
    closable?: boolean;
    closeLabel?: string;
    onClose?: () => void;
}

export const Alert = createComponent<AlertProps>('alert');

export function alertSize(props: { width?: unknown; height?: unknown; description?: unknown }): {
    width: number;
    height: number;
} {
    return {
        width: number(props.width, 320),
        height: number(props.height, props.description ? 72 : 44),
    };
}

export function alertCloseBounds(props: {
    width?: unknown;
    height?: unknown;
    description?: unknown;
}) {
    const { width, height } = alertSize(props);
    const size = Math.min(32, width, height);
    return { x: width - size, y: 0, width: size, height: size };
}

export function closeAlert(node: SceneNode, closedAlerts: Set<string>, refresh: () => void): void {
    if (node.type !== 'alert' || node.props.closable !== true || node.props._alertClosed === true)
        return;
    const key = node.props._alertStateKey;
    if (typeof key !== 'string') throw new Error('Alert is missing its state key.');
    const callback = node.props.onClose;
    closedAlerts.add(key);
    node.setProps({ _alertClosed: true, _userVisible: false, visible: false });
    let needsLayout = node.children.length > 0;
    for (let ancestor = node.parent; ancestor; ancestor = ancestor.parent) {
        if (ancestor.type !== 'group' && ancestor.type !== 'root') needsLayout = true;
    }
    if (needsLayout) refresh();
    if (typeof callback === 'function') callback();
}

const colors: Record<AlertType, { background: string; border: string; icon: string }> = {
    info: { background: '#e6f4ff', border: '#91caff', icon: '#1677ff' },
    success: { background: '#f6ffed', border: '#b7eb8f', icon: '#389e0d' },
    warning: { background: '#fffbe6', border: '#ffe58f', icon: '#d48806' },
    error: { background: '#fff2f0', border: '#ffccc7', icon: '#cf1322' },
};

export function drawAlert(context: CanvasRenderingContext2D, props: AlertProps): void {
    const { width, height } = alertSize(props);
    const type = props.type ?? 'info';
    const palette = colors[type];
    context.save();
    context.beginPath();
    roundRectPath(context, 0, 0, width, height, Math.min(6, width / 2, height / 2));
    context.fillStyle = themeColor(
        context,
        `--canvas-ui-alert-${type}-background`,
        palette.background,
    );
    context.fill();
    context.strokeStyle = themeColor(context, `--canvas-ui-alert-${type}-border`, palette.border);
    context.stroke();
    context.clip();
    const iconColor = themeColor(context, `--canvas-ui-alert-${type}-icon`, palette.icon);
    context.save();
    context.translate(12, 12);
    drawIcon(context, {
        name:
            type === 'success'
                ? 'check'
                : type === 'error'
                  ? 'close'
                  : type === 'warning'
                    ? 'warning'
                    : 'info',
        size: 20,
        color: iconColor,
    });
    context.restore();
    const textWidth = Math.max(0, width - 48 - (props.closable ? 32 : 12));
    context.fillStyle = themeColor(context, '--canvas-ui-alert-color', '#333333');
    context.textBaseline = 'top';
    context.textAlign = 'left';
    context.font = '600 14px sans-serif';
    if (textWidth > 0) context.fillText(fitText(context, props.title, textWidth), 40, 13);
    if (props.description && textWidth > 0) {
        context.font = '13px sans-serif';
        const lines = Math.floor(Math.max(0, height - 38) / 17);
        if (lines > 0) {
            measureLines(
                (text) => context.measureText(text).width,
                props.description,
                textWidth,
                lines,
            ).forEach((line, index) => context.fillText(line, 40, 36 + index * 17));
        }
    }
    if (props.closable) {
        const bounds = alertCloseBounds(props);
        context.save();
        context.translate(bounds.x + (bounds.width - 14) / 2, bounds.y + (bounds.height - 14) / 2);
        drawIcon(context, { name: 'close', size: 14, color: iconColor });
        context.restore();
    }
    context.restore();
}
