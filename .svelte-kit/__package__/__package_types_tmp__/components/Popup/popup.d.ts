import type { TransformProps } from '../../types';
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
}
export interface PopoverProps extends PopupProps {
    trigger?: PopoverTrigger;
}
export interface PopoverContentProps {
    width: number;
    height: number;
    children?: unknown;
}
export declare const Tooltip: import("../shared").MarkedComponent<TooltipProps>;
export declare const Popover: import("../shared").MarkedComponent<PopoverProps>;
export declare const PopoverContent: import("../shared").MarkedComponent<PopoverContentProps>;
export type PopupContentDrawProps = PopoverContentProps & {
    _tooltipLines?: string[];
};
export declare function drawPopupContent(context: CanvasRenderingContext2D, props: PopupContentDrawProps): void;
export {};
