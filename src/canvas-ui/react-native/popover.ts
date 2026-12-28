import type { PopupPlacement, PopoverTrigger } from '../components/Popup/popup';
import type { NativeCanvasNode } from './scene';
import { nativeTriggerBounds, type NativeTooltip } from './tooltip';

export interface NativePopover {
    key: string;
    node: NativeCanvasNode;
    bounds: NonNullable<NativeTooltip['bounds']>;
    width: number;
    height: number;
    backgroundColor?: string;
    borderColor?: string;
    placement: PopupPlacement;
    trigger: PopoverTrigger;
    open?: boolean;
    defaultOpen: boolean;
    disabled: boolean;
    onOpenChange?: (open: boolean) => void;
}

export function nativePopovers(nodes: NativeCanvasNode[]): NativePopover[] {
    const bounds = nativeTriggerBounds(nodes, 'popoverKeys');
    return nodes.flatMap((node) => {
        if (node.type !== 'popover' || node.hidden || node.props.visible === false) return [];
        const key = node.stateKey ?? node.key;
        const anchor = bounds.get(key);
        const {
            placement,
            trigger,
            open,
            defaultOpen,
            disabled,
            onOpenChange,
            contentWidth,
            contentHeight,
        } = node.props;
        if (
            placement !== undefined &&
            placement !== 'top' &&
            placement !== 'bottom' &&
            placement !== 'left' &&
            placement !== 'right'
        )
            throw new TypeError('Popup placement must be top, bottom, left, or right.');
        if (trigger !== undefined && trigger !== 'click' && trigger !== 'hover')
            throw new TypeError('Popover trigger must be click or hover.');
        if (open !== undefined && typeof open !== 'boolean')
            throw new TypeError('Popover open must be a boolean.');
        if (defaultOpen !== undefined && typeof defaultOpen !== 'boolean')
            throw new TypeError('Popover defaultOpen must be a boolean.');
        if (disabled !== undefined && typeof disabled !== 'boolean')
            throw new TypeError('Popover disabled must be a boolean.');
        if (onOpenChange !== undefined && typeof onOpenChange !== 'function')
            throw new TypeError('Popover onOpenChange must be a function.');
        if (
            typeof contentWidth !== 'number' ||
            !Number.isFinite(contentWidth) ||
            contentWidth <= 0 ||
            typeof contentHeight !== 'number' ||
            !Number.isFinite(contentHeight) ||
            contentHeight <= 0
        )
            throw new TypeError('PopoverContent requires positive finite width and height.');
        if (!anchor) return [];
        return [
            {
                key,
                node,
                bounds: anchor,
                width: contentWidth,
                height: contentHeight,
                backgroundColor:
                    typeof node.props.contentBackgroundColor === 'string'
                        ? node.props.contentBackgroundColor
                        : undefined,
                borderColor:
                    typeof node.props.contentBorderColor === 'string'
                        ? node.props.contentBorderColor
                        : undefined,
                placement: placement ?? 'bottom',
                trigger: trigger ?? 'click',
                open,
                defaultOpen: defaultOpen === true,
                disabled: disabled === true,
                onOpenChange:
                    typeof onOpenChange === 'function'
                        ? (value: boolean) => onOpenChange(value)
                        : undefined,
            },
        ];
    });
}
