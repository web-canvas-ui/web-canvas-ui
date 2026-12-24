import { number } from '../draw-utils';
import { scrollbarGeometry, type ScrollbarProps } from '../Scrollbar';
import type { MenuItemData, MenuProps } from './menu';

export interface MenuRow {
    item: MenuItemData;
    depth: number;
    hasChildren: boolean;
}

export interface MenuMetrics {
    rows: MenuRow[];
    width: number;
    height: number;
    itemHeight: number;
    indent: number;
    contentHeight: number;
    scrollTop: number;
    maxScroll: number;
}

export interface MenuScrollbarMetrics {
    width: number;
    thumbHeight: number;
    thumbTop: number;
    trackRange: number;
}

type MenuMetricProps = Pick<
    MenuProps,
    'items' | 'width' | 'height' | 'itemHeight' | 'indent' | 'expandedKeys' | 'defaultExpandedKeys'
> & {
    _menuExpandedKeys?: readonly string[];
    _menuScrollTop?: number;
};

export function validateMenuProps(
    props: Record<string, unknown>,
): asserts props is Record<string, unknown> & MenuProps {
    const items = props.items;
    if (!Array.isArray(items)) throw new TypeError('Menu items must be an array.');

    const keys = new Set<string>();
    const visit = (entries: readonly unknown[]): void => {
        for (const entry of entries) {
            if (typeof entry !== 'object' || entry === null || Array.isArray(entry))
                throw new TypeError('Each Menu item must be an object.');
            const item = entry as Record<string, unknown>;
            if (typeof item.key !== 'string' || item.key.length === 0)
                throw new TypeError('Each Menu item must have a non-empty string key.');
            if (keys.has(item.key)) throw new Error(`Duplicate Menu item key "${item.key}".`);
            keys.add(item.key);
            if (typeof item.label !== 'string')
                throw new TypeError(`Menu item "${item.key}" must have a string label.`);
            if (item.disabled !== undefined && typeof item.disabled !== 'boolean')
                throw new TypeError(`Menu item "${item.key}" disabled must be a boolean.`);
            if (item.children !== undefined) {
                if (!Array.isArray(item.children))
                    throw new TypeError(`Menu item "${item.key}" children must be an array.`);
                visit(item.children);
            }
        }
    };
    visit(items);

    for (const key of ['width', 'height', 'itemHeight', 'fontSize'] as const) {
        const value = props[key];
        if (
            value !== undefined &&
            (typeof value !== 'number' || !Number.isFinite(value) || value <= 0)
        )
            throw new RangeError(`Menu ${key} must be a positive finite number.`);
    }
    const indent = props.indent;
    if (
        indent !== undefined &&
        (typeof indent !== 'number' || !Number.isFinite(indent) || indent < 0)
    )
        throw new RangeError('Menu indent must be a non-negative finite number.');
    for (const key of ['expandedKeys', 'defaultExpandedKeys'] as const) {
        const value = props[key];
        if (
            value !== undefined &&
            (!Array.isArray(value) || value.some((entry) => typeof entry !== 'string'))
        )
            throw new TypeError(`Menu ${key} must be an array of strings.`);
    }
    for (const key of ['selectedKey', 'defaultSelectedKey'] as const) {
        const value = props[key];
        if (value !== undefined && typeof value !== 'string')
            throw new TypeError(`Menu ${key} must be a string.`);
    }
    if (props.disabled !== undefined && typeof props.disabled !== 'boolean')
        throw new TypeError('Menu disabled must be a boolean.');
    for (const key of ['onSelect', 'onExpandedChange'] as const) {
        const value = props[key];
        if (value !== undefined && typeof value !== 'function')
            throw new TypeError(`Menu ${key} must be a function.`);
    }
}

export function menuMetrics(props: MenuMetricProps): MenuMetrics {
    const rows: MenuRow[] = [];
    const expandedKeys = new Set(
        props._menuExpandedKeys ?? props.expandedKeys ?? props.defaultExpandedKeys ?? [],
    );
    const visit = (items: readonly MenuItemData[], depth: number): void => {
        for (const item of items) {
            const hasChildren = Boolean(item.children?.length);
            rows.push({ item, depth, hasChildren });
            if (hasChildren && expandedKeys.has(item.key)) visit(item.children ?? [], depth + 1);
        }
    };
    visit(props.items, 0);

    const width = number(props.width, 240);
    const height = number(props.height, 320);
    const itemHeight = number(props.itemHeight, 36);
    const contentHeight = rows.length * itemHeight;
    const maxScroll = Math.max(0, contentHeight - height);
    const scrollTop = Math.max(0, Math.min(maxScroll, number(props._menuScrollTop, 0)));
    return {
        rows,
        width,
        height,
        itemHeight,
        indent: number(props.indent, 16),
        contentHeight,
        scrollTop,
        maxScroll,
    };
}

export function menuScrollbarMetrics(
    metrics: Pick<MenuMetrics, 'width' | 'height' | 'contentHeight' | 'maxScroll' | 'scrollTop'>,
    props: ScrollbarProps = {},
): MenuScrollbarMetrics | undefined {
    const geometry = scrollbarGeometry(
        metrics.width,
        metrics.height,
        metrics.contentHeight,
        metrics.scrollTop,
        props,
    );
    if (geometry.maxScroll <= 0) return undefined;
    return {
        width: geometry.trackWidth,
        thumbHeight: geometry.thumbHeight,
        thumbTop: geometry.thumbY,
        trackRange: geometry.trackRange,
    };
}

export function menuItemAt(props: MenuMetricProps, x: number, y: number): MenuRow | undefined {
    const metrics = menuMetrics(props);
    if (x < 0 || x >= metrics.width || y < 0 || y >= metrics.height) return undefined;
    return metrics.rows[Math.floor((y + metrics.scrollTop) / metrics.itemHeight)];
}

export function menuSelectedKeys(
    items: readonly MenuItemData[],
    selectedKey?: string,
): Set<string> {
    const selected = new Set<string>();
    if (selectedKey === undefined) return selected;

    const visit = (entries: readonly MenuItemData[]): boolean => {
        for (const item of entries) {
            if (item.key === selectedKey || (item.children?.length && visit(item.children))) {
                selected.add(item.key);
                return true;
            }
        }
        return false;
    };
    visit(items);
    return selected;
}

export function toggleMenuKeys(current: readonly string[], key: string): string[] {
    const next = new Set(current);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    return [...next];
}
