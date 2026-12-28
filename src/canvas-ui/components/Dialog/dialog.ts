import type { TransformProps } from '../../types';
import { canvasFont, roundRectPath, fitText, number, string, themeColor } from '../draw-utils';
import { createComponent } from '../shared';

export interface DialogProps extends TransformProps {
    open: boolean;
    width?: number;
    height?: number;
    backgroundColor?: string;
    borderColor?: string;
    footer?: null;
    hideCancelButton?: boolean;
    title?: string | null;
    confirmText?: string;
    cancelText?: string;
    closeOnBackdrop?: boolean;
    children?: unknown;
    onConfirm?: () => void;
    onCancel?: () => void;
}

export const Dialog = createComponent<DialogProps>('dialog');

/** Public props plus the engine-injected viewport size consumed by the draw layer. */
export type DialogDrawProps = DialogProps & { _viewportWidth?: number; _viewportHeight?: number };

export function drawDialog(context: CanvasRenderingContext2D, props: DialogDrawProps): void {
    const viewportWidth = number(props._viewportWidth, context.canvas.width);
    const viewportHeight = number(props._viewportHeight, context.canvas.height);
    const width = number(props.width, 420);
    const height = number(props.height, 240);
    const x = (viewportWidth - width) / 2;
    const y = (viewportHeight - height) / 2;
    context.fillStyle = themeColor(context, '--canvas-ui-dialog-mask', 'rgba(0, 0, 0, 0.45)');
    context.fillRect(0, 0, viewportWidth, viewportHeight);
    context.fillStyle = string(
        props.backgroundColor,
        themeColor(context, '--canvas-ui-dialog-background', '#fff'),
    );
    context.beginPath();
    roundRectPath(context, x, y, width, height, 8);
    context.fill();
    context.strokeStyle = string(
        props.borderColor,
        themeColor(context, '--canvas-ui-dialog-border', '#f0f0f0'),
    );
    context.lineWidth = 1;
    context.beginPath();
    roundRectPath(context, x + 0.5, y + 0.5, Math.max(0, width - 1), Math.max(0, height - 1), 8);
    context.stroke();
    const headerHeight = props.title == null ? 0 : 56;
    if (props.title !== null && props.title !== undefined) {
        context.fillStyle = themeColor(context, '--canvas-ui-dialog-title-color', '#1f1f1f');
        context.font = canvasFont(16, undefined, 600);
        context.textBaseline = 'middle';
        context.fillText(fitText(context, props.title, Math.max(0, width - 48)), x + 24, y + 28);
    }
    context.strokeStyle = string(
        props.borderColor,
        themeColor(context, '--canvas-ui-dialog-border', '#f0f0f0'),
    );
    context.beginPath();
    if (headerHeight > 0) {
        context.moveTo(x, y + headerHeight);
        context.lineTo(x + width, y + headerHeight);
    }
    if (props.footer !== null) {
        context.moveTo(x, y + height - 56);
        context.lineTo(x + width, y + height - 56);
    }
    context.stroke();
    if (props.footer === null) return;
    if (props.hideCancelButton !== true) {
        drawDialogButton(
            context,
            x + width - 196,
            y + height - 44,
            80,
            32,
            String(props.cancelText ?? 'Cancel'),
            false,
        );
    }
    drawDialogButton(
        context,
        x + width - 104,
        y + height - 44,
        80,
        32,
        String(props.confirmText ?? 'OK'),
        true,
    );
}

function drawDialogButton(
    context: CanvasRenderingContext2D,
    x: number,
    y: number,
    width: number,
    height: number,
    label: string,
    primary: boolean,
): void {
    context.beginPath();
    roundRectPath(context, x, y, width, height, 6);
    context.fillStyle = primary
        ? themeColor(context, '--canvas-ui-dialog-confirm-background', '#1677ff')
        : themeColor(context, '--canvas-ui-dialog-cancel-background', '#fff');
    context.fill();
    context.strokeStyle = primary
        ? themeColor(context, '--canvas-ui-dialog-confirm-background', '#1677ff')
        : themeColor(context, '--canvas-ui-dialog-border', '#d9d9d9');
    context.stroke();
    context.fillStyle = primary
        ? themeColor(context, '--canvas-ui-dialog-confirm-color', '#fff')
        : themeColor(context, '--canvas-ui-dialog-cancel-color', '#333');
    context.font = canvasFont(14);
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(
        fitText(context, label, Math.max(0, width - 16)),
        x + width / 2,
        y + height / 2,
    );
    context.textAlign = 'left';
}
