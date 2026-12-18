import type { SceneNode } from '../../scene';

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
