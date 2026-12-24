import type { SceneNode } from '../../scene';
import { ICON_NAMES, type IconName } from '../Icon';

export function tabIconLayout(
    icon: unknown,
    width: number,
    height: number,
    fontSize: number,
    direction: 'horizontal' | 'vertical',
):
    | {
          name: IconName;
          size: number;
          x: number;
          y: number;
          textOffsetX: number;
          textOffsetY: number;
      }
    | undefined {
    const name = ICON_NAMES.find((candidate) => candidate === icon);
    const size =
        direction === 'vertical'
            ? Math.min(16, Math.max(0, width - 8), Math.max(0, height - fontSize - 2))
            : Math.min(16, Math.max(0, width - 16), Math.max(0, height - 4));
    if (!name || size <= 0) return undefined;
    return {
        name,
        size,
        x: direction === 'vertical' ? (width - size) / 2 : 8,
        y: direction === 'vertical' ? (height - size - 2 - fontSize) / 2 : (height - size) / 2,
        textOffsetX: direction === 'horizontal' ? (size + 8) / 2 : 0,
        textOffsetY: direction === 'vertical' ? (size + 2) / 2 : 0,
    };
}

export function tabIndicatorBounds(
    tabX: number,
    tabWidth: number,
    indicatorWidth?: number,
): { x: number; width: number } {
    const width =
        typeof indicatorWidth === 'number' && Number.isFinite(indicatorWidth)
            ? Math.min(tabWidth, Math.max(0, indicatorWidth))
            : tabWidth;
    return { x: tabX + (tabWidth - width) / 2, width };
}

export function tabIconStart(width: number, iconSize: number, textWidth: number): number {
    return (width - iconSize - 8 - textWidth) / 2;
}

export function tabKeyAt(
    items: readonly SceneNode[],
    x: number,
    y: number,
    width: number,
    headerHeight: number,
): string | undefined {
    if (y >= headerHeight || items.length === 0) return undefined;
    const item = items[Math.floor(x / (width / items.length))];
    if (!item || item.props.disabled || typeof item.props.id !== 'string') return undefined;
    return item.props.id;
}
