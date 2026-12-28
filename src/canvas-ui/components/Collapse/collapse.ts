import type { TransformProps } from '../../types';
import {
    canvasFont,
    fitText,
    glyphCenteredY,
    number,
    roundRectPath,
    string,
    themeColor,
} from '../draw-utils';
import { createComponent } from '../shared';
import { collapseHeaderLayout } from './logic';

export interface CollapseProps extends TransformProps {
    width: number;
    activeKeys?: string[];
    defaultActiveKeys?: string[];
    accordion?: boolean;
    headerHeight?: number;
    borderRadius?: number;
    backgroundColor?: string;
    textColor?: string;
    borderColor?: string;
    children?: unknown;
    onChange?: (keys: string[]) => void;
}

export interface CollapseItemProps extends TransformProps {
    id: string;
    title: string;
    height?: number;
    disabled?: boolean;
    backgroundColor?: string;
    textColor?: string;
    borderColor?: string;
    children?: unknown;
}

export const Collapse = createComponent<CollapseProps>('collapse');
export const CollapseItem = createComponent<CollapseItemProps>('collapseItem');

/** Public props plus the engine-injected layout/expand state consumed by the draw layer. */
export type CollapseItemDrawProps = CollapseItemProps & {
    _collapseWidth?: number;
    _collapseHeaderHeight?: number;
    _collapseBorderRadius?: number;
    _expanded?: boolean;
};

export function drawCollapseItem(
    context: CanvasRenderingContext2D,
    props: CollapseItemDrawProps,
): void {
    const width = number(props._collapseWidth, 300);
    const headerHeight = number(props._collapseHeaderHeight, 40);
    const borderRadius = Math.max(0, number(props._collapseBorderRadius, 8));
    const { showIndicator, textX, textWidth } = collapseHeaderLayout(width, headerHeight);
    const color = props.disabled
        ? themeColor(context, '--canvas-ui-collapse-disabled-color', '#bfbfbf')
        : string(props.textColor, themeColor(context, '--canvas-ui-collapse-color', '#262626'));

    context.save();
    context.beginPath();
    roundRectPath(
        context,
        0.5,
        0.5,
        Math.max(0, width - 1),
        Math.max(0, headerHeight - 1),
        borderRadius,
    );
    context.fillStyle = string(
        props.backgroundColor,
        themeColor(context, '--canvas-ui-collapse-header-background', '#eff4fd'),
    );
    context.fill();
    context.strokeStyle = string(
        props.borderColor,
        themeColor(context, '--canvas-ui-collapse-border', '#d7e5f9'),
    );
    context.lineWidth = 1;
    context.stroke();
    context.font = canvasFont(14);
    context.textAlign = 'left';
    context.textBaseline = 'middle';
    context.fillStyle = color;
    if (textWidth > 0) {
        const text = fitText(context, String(props.title ?? ''), textWidth);
        context.fillText(text, textX, glyphCenteredY(context, text, headerHeight / 2));
    }

    if (showIndicator) {
        const x = width - 20;
        const y = headerHeight / 2;
        context.beginPath();
        if (props._expanded) {
            context.moveTo(x - 4, y - 2);
            context.lineTo(x, y + 2);
            context.lineTo(x + 4, y - 2);
        } else {
            context.moveTo(x - 2, y - 4);
            context.lineTo(x + 2, y);
            context.lineTo(x - 2, y + 4);
        }
        context.strokeStyle = color;
        context.lineWidth = 1.75;
        context.lineCap = 'round';
        context.lineJoin = 'round';
        context.stroke();
    }
    context.restore();
}
