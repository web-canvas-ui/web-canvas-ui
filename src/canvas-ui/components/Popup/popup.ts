import type { TransformProps } from '../../types';
import { canvasFont, roundRectPath, number, string, themeColor } from '../draw-utils';
import { createComponent } from '../shared';

export type PopupPlacement = 'top' | 'bottom' | 'left' | 'right';
export type PopoverTrigger = 'click' | 'hover';

interface PopupProps extends TransformProps {
    placement?: PopupPlacement;
    open?: boolean;
    defaultOpen?: boolean;
    disabled?: boolean;
    onOpenChange?: (open: boolean) => void;
    children?: unknown;
}

export interface TooltipProps extends PopupProps {
    text: string;
    trigger?: PopoverTrigger;
}

export interface PopoverProps extends PopupProps {
    trigger?: PopoverTrigger;
}

export interface PopoverContentProps {
    width: number;
    height: number;
    backgroundColor?: string;
    borderColor?: string;
    children?: unknown;
}

export const Tooltip = createComponent<TooltipProps>('tooltip');
export const Popover = createComponent<PopoverProps>('popover');
export const PopoverContent = createComponent<PopoverContentProps>('popoverContent');

export type PopupContentDrawProps = PopoverContentProps & { _tooltipLines?: string[] };

export function drawPopupContent(
    context: CanvasRenderingContext2D,
    props: PopupContentDrawProps,
): void {
    const width = number(props.width, 0);
    const height = number(props.height, 0);
    const tooltip = Array.isArray(props._tooltipLines);
    context.beginPath();
    roundRectPath(context, 0, 0, width, height, 6);
    context.fillStyle = tooltip
        ? themeColor(context, '--canvas-ui-tooltip-background', '#262626')
        : string(
              props.backgroundColor,
              themeColor(context, '--canvas-ui-popover-background', '#fff'),
          );
    context.fill();
    if (tooltip) {
        context.fillStyle = themeColor(context, '--canvas-ui-tooltip-color', '#fff');
        context.font = canvasFont(14);
        context.textBaseline = 'middle';
        props._tooltipLines?.forEach((line, index) => {
            context.fillText(line, 8, 17 + index * 18);
        });
    } else {
        context.strokeStyle = string(
            props.borderColor,
            themeColor(context, '--canvas-ui-popover-border', '#d9d9d9'),
        );
        context.lineWidth = 1;
        context.stroke();
    }
}
