import { sceneNodeBox } from '../engine/scroll-view';
import { SceneNode } from '../scene';
import type { PopoverTrigger, PopupPlacement } from '../components/Popup/popup';
import type { NativeCanvasNode } from './scene';
import { nativePoint } from './transform';

export interface NativeTooltip {
    key: string;
    text: string;
    placement: PopupPlacement;
    trigger: PopoverTrigger;
    open?: boolean;
    defaultOpen: boolean;
    disabled: boolean;
    onOpenChange?: (open: boolean) => void;
    bounds?: { left: number; top: number; right: number; bottom: number };
}

export function nativeTriggerBounds(
    nodes: NativeCanvasNode[],
    keyProperty: 'tooltipKeys' | 'popoverKeys',
): Map<string, NonNullable<NativeTooltip['bounds']>> {
    const bounds = new Map<string, NonNullable<NativeTooltip['bounds']>>();
    for (const node of nodes) {
        const keys = node[keyProperty];
        if (!keys?.length || node.hidden || node.props.visible === false) continue;
        const props = {
            ...node.props,
            _textWidth:
                typeof node.props._availableWidth === 'number' ? node.props._availableWidth : 100,
            _textHeight:
                typeof node.props._availableHeight === 'number' ? node.props._availableHeight : 40,
        };
        const box = sceneNodeBox(new SceneNode(node.type, props));
        if (!box || box.width <= 0 || box.height <= 0) continue;
        const x = typeof node.props.x === 'number' ? node.props.x : 0;
        const y = typeof node.props.y === 'number' ? node.props.y : 0;
        const x1 = x + box.x;
        const y1 = y + box.y;
        const points = [
            { x: x1, y: y1 },
            { x: x1 + box.width, y: y1 },
            { x: x1 + box.width, y: y1 + box.height },
            { x: x1, y: y1 + box.height },
        ].map((point) => (node.transform ? nativePoint(point.x, point.y, node.transform) : point));
        const left = Math.min(...points.map((point) => point.x));
        const top = Math.min(...points.map((point) => point.y));
        const right = Math.max(...points.map((point) => point.x));
        const bottom = Math.max(...points.map((point) => point.y));
        for (const key of keys) {
            const previous = bounds.get(key);
            bounds.set(
                key,
                previous
                    ? {
                          left: Math.min(left, previous.left),
                          top: Math.min(top, previous.top),
                          right: Math.max(right, previous.right),
                          bottom: Math.max(bottom, previous.bottom),
                      }
                    : { left, top, right, bottom },
            );
        }
    }
    return bounds;
}

export function nativeTooltips(nodes: NativeCanvasNode[]): NativeTooltip[] {
    const tooltips = new Map<string, NativeTooltip>();
    const bounds = nativeTriggerBounds(nodes, 'tooltipKeys');
    for (const node of nodes) {
        if (node.type !== 'tooltip' || node.hidden || node.props.visible === false) continue;
        const { text, placement, trigger, open, defaultOpen, disabled, onOpenChange } = node.props;
        if (typeof text !== 'string') throw new TypeError('Tooltip text must be a string.');
        if (
            placement !== undefined &&
            placement !== 'top' &&
            placement !== 'bottom' &&
            placement !== 'left' &&
            placement !== 'right'
        )
            throw new TypeError('Popup placement must be top, bottom, left, or right.');
        if (trigger !== undefined && trigger !== 'click' && trigger !== 'hover')
            throw new TypeError('Tooltip trigger must be click or hover.');
        if (open !== undefined && typeof open !== 'boolean')
            throw new TypeError('Tooltip open must be a boolean.');
        if (defaultOpen !== undefined && typeof defaultOpen !== 'boolean')
            throw new TypeError('Tooltip defaultOpen must be a boolean.');
        if (disabled !== undefined && typeof disabled !== 'boolean')
            throw new TypeError('Tooltip disabled must be a boolean.');
        if (onOpenChange !== undefined && typeof onOpenChange !== 'function')
            throw new TypeError('Tooltip onOpenChange must be a function.');
        const key = node.stateKey ?? node.key;
        tooltips.set(key, {
            key,
            text,
            placement: placement ?? 'top',
            trigger: trigger ?? 'hover',
            open,
            defaultOpen: defaultOpen === true,
            disabled: disabled === true,
            onOpenChange:
                typeof onOpenChange === 'function' ? (value) => onOpenChange(value) : undefined,
            bounds: bounds.get(key),
        });
    }
    return [...tooltips.values()];
}
