import type { TransformProps } from '../../types';
import type { FormControlProps } from '../Form/form';
import {
    canvasFont,
    roundRectPath,
    fitText,
    glyphCenteredMetricsY,
    number,
    string,
    themeColor,
} from '../draw-utils';
import { drawIcon, type IconName } from '../Icon';
import { createComponent } from '../shared';

export interface UploadFileInfo {
    name: string;
    path: string;
    size: number;
    type: string;
}

export interface UploadProps<TFile extends File | UploadFileInfo = File>
    extends TransformProps, FormControlProps {
    width?: number;
    height?: number;
    text?: string;
    icon?: IconName;
    iconSize?: number;
    accept?: string;
    multiple?: boolean;
    value?: TFile[];
    defaultValue?: TFile[];
    maxSize?: number;
    disabled?: boolean;
    backgroundColor?: string;
    textColor?: string;
    borderColor?: string;
    borderRadius?: number;
    fontSize?: number;
    onChange?: (files: TFile[]) => void;
    onReject?: (files: UploadRejection<TFile>[]) => void;
}

export interface UploadRejection<TFile extends File | UploadFileInfo = File> {
    file: TFile;
    reason: 'type' | 'size';
}

export const UPLOAD_ROW_HEIGHT = 28;

export function uploadHeight(props: Record<string, unknown>): number {
    const files = Array.isArray(props.value) ? props.value : [];
    return number(props.height, 40) + files.length * UPLOAD_ROW_HEIGHT;
}

export const Upload = createComponent<UploadProps>('upload');

export function drawUpload(context: CanvasRenderingContext2D, props: UploadProps): void {
    const width = number(props.width, 120);
    const height = number(props.height, 40);
    const radius = number(props.borderRadius, 6);
    context.beginPath();
    roundRectPath(context, 0, 0, width, height, radius);
    context.fillStyle = string(
        props.backgroundColor,
        themeColor(context, '--canvas-ui-button-background', '#1677ff'),
    );
    context.fill();
    if (props.borderColor) {
        context.strokeStyle = string(props.borderColor, '#1677ff');
        context.stroke();
    }

    const error = (props as UploadProps & { _uploadError?: string })._uploadError;
    const label = error ? 'Invalid file' : string(props.text, 'Choose File');
    const color = string(props.textColor, themeColor(context, '--canvas-ui-button-color', '#fff'));
    const fontSize = number(props.fontSize, 15);
    const iconSize = number(props.iconSize, Math.round(fontSize * 1.1));
    const gap = 6;

    context.font = canvasFont(fontSize);
    context.textBaseline = 'middle';
    context.textAlign = 'left';
    const fittedLabel = fitText(context, label, Math.max(0, width - 12 - iconSize - gap));
    // A built-in glyph (defaults to the "upload" arrow; pass `icon` to customise) plus the
    // label, kept as one centred group that never spills outside the button box.
    const textMetrics = fittedLabel ? context.measureText(fittedLabel) : undefined;
    const textWidth = textMetrics?.width ?? 0;
    const contentWidth = iconSize + (fittedLabel ? gap : 0) + textWidth;
    let cursorX = (width - contentWidth) / 2;
    const centerY = height / 2;

    context.save();
    context.translate(cursorX, centerY - iconSize / 2);
    drawIcon(context, { name: props.icon ?? 'upload', size: iconSize, color });
    context.restore();
    cursorX += iconSize + (fittedLabel ? gap : 0);

    context.fillStyle = color;
    context.fillText(
        fittedLabel,
        cursorX,
        textMetrics ? glyphCenteredMetricsY(textMetrics, centerY) : centerY,
    );

    const files = props.value ?? [];
    context.font = canvasFont(13);
    context.textAlign = 'left';
    for (const [index, file] of files.entries()) {
        const rowY = height + index * UPLOAD_ROW_HEIGHT;
        context.fillStyle = themeColor(context, '--canvas-ui-input-color', '#333');
        context.fillText(
            fitText(context, file.name, Math.max(0, width - 32)),
            4,
            rowY + UPLOAD_ROW_HEIGHT / 2,
        );
        context.textAlign = 'center';
        context.fillText('×', width - 12, rowY + UPLOAD_ROW_HEIGHT / 2);
        context.textAlign = 'left';
    }
}
