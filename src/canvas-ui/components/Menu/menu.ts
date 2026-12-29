import type { TransformProps } from '../../types';
import { canvasFont, fitText, glyphCenteredY, number, string, themeColor } from '../draw-utils';
import { drawIcon, ICON_NAMES, type IconName } from '../Icon';
import { createComponent } from '../shared';
import { drawVerticalScrollbar, scrollbarGeometry, type ScrollbarProps } from '../Scrollbar';
import { menuMetrics, menuScrollbarMetrics, menuSelectedKeys } from './logic';

export interface MenuItemData {
    key: string;
    label: string;
    icon?: IconName | (string & {});
    children?: readonly MenuItemData[];
    disabled?: boolean;
}

export interface MenuProps extends TransformProps, ScrollbarProps {
    items: readonly MenuItemData[];
    width?: number;
    height?: number;
    itemHeight?: number;
    indent?: number;
    selectedKey?: string;
    defaultSelectedKey?: string;
    expandedKeys?: readonly string[];
    defaultExpandedKeys?: readonly string[];
    disabled?: boolean;
    backgroundColor?: string;
    textColor?: string;
    hoverBackgroundColor?: string;
    selectedColor?: string;
    selectedBackgroundColor?: string;
    disabledColor?: string;
    borderColor?: string;
    scrollbarColor?: string;
    fontSize?: number;
    onSelect?: (key: string, item: MenuItemData) => void;
    onExpandedChange?: (keys: string[]) => void;
}

export type MenuDrawProps = MenuProps & {
    _menuStateKey?: string;
    _menuExpandedKeys?: string[];
    _menuHoveredKey?: string;
    _menuSelectedKey?: string;
    _menuScrollTop?: number;
    _scrollbarDragProgress?: number;
};

export const Menu = createComponent<MenuProps>('menu');

function isMenuIconName(value: unknown): value is IconName {
    return typeof value === 'string' && (ICON_NAMES as readonly string[]).includes(value);
}

export function drawMenu(context: CanvasRenderingContext2D, props: MenuDrawProps): void {
    const metrics = menuMetrics(props);
    const selectedKey = props._menuSelectedKey ?? props.selectedKey ?? props.defaultSelectedKey;
    const selectedKeys = menuSelectedKeys(props.items, selectedKey);
    const fontSize = number(props.fontSize, 14);
    const scrollbar = menuScrollbarMetrics(metrics, props);
    const scrollbarWidth = scrollbar?.width ?? 0;

    context.fillStyle = string(
        props.backgroundColor,
        themeColor(context, '--canvas-ui-menu-background', '#fff'),
    );
    context.fillRect(0, 0, metrics.width, metrics.height);
    context.save();
    context.beginPath();
    context.rect(0, 0, metrics.width, metrics.height);
    context.clip();
    context.font = canvasFont(fontSize);
    context.textBaseline = 'middle';

    const first = Math.max(0, Math.floor(metrics.scrollTop / metrics.itemHeight));
    const last = Math.min(
        metrics.rows.length,
        Math.ceil((metrics.scrollTop + metrics.height) / metrics.itemHeight),
    );
    for (let index = first; index < last; index++) {
        const row = metrics.rows[index];
        const y = index * metrics.itemHeight - metrics.scrollTop;
        const selected = selectedKeys.has(row.item.key);
        const selectedLeaf = selected && !row.hasChildren && row.item.key === selectedKey;
        const hovered =
            !props.disabled && !row.item.disabled && row.item.key === props._menuHoveredKey;
        if (selectedLeaf || hovered) {
            context.fillStyle = string(
                selectedLeaf ? props.selectedBackgroundColor : props.hoverBackgroundColor,
                themeColor(
                    context,
                    selectedLeaf
                        ? '--canvas-ui-menu-selected-background'
                        : '--canvas-ui-menu-hover-background',
                    selectedLeaf ? '#e6f4ff' : '#f5f5f5',
                ),
            );
            context.fillRect(0, y, metrics.width - scrollbarWidth, metrics.itemHeight);
        }

        const color =
            props.disabled || row.item.disabled
                ? string(
                      props.disabledColor,
                      themeColor(context, '--canvas-ui-menu-disabled', '#bfbfbf'),
                  )
                : selected
                  ? string(
                        props.selectedColor,
                        themeColor(context, '--canvas-ui-menu-selected', '#1677ff'),
                    )
                  : string(props.textColor, themeColor(context, '--canvas-ui-menu-color', '#333'));
        const textX = 12 + row.depth * metrics.indent;
        if (row.hasChildren) {
            const expanded = (
                props._menuExpandedKeys ??
                props.expandedKeys ??
                props.defaultExpandedKeys ??
                []
            ).includes(row.item.key);
            context.fillStyle = color;
            context.beginPath();
            const markerX = metrics.width - scrollbarWidth - 12;
            if (expanded) {
                context.moveTo(markerX - 3, y + metrics.itemHeight / 2 - 1);
                context.lineTo(markerX + 3, y + metrics.itemHeight / 2 - 1);
                context.lineTo(markerX, y + metrics.itemHeight / 2 + 3);
            } else {
                context.moveTo(markerX - 2, y + metrics.itemHeight / 2 - 3);
                context.lineTo(markerX + 2, y + metrics.itemHeight / 2);
                context.lineTo(markerX - 2, y + metrics.itemHeight / 2 + 3);
            }
            context.closePath();
            context.fill();
        }
        context.fillStyle = color;
        const iconName = row.item.icon;
        const hasIcon = isMenuIconName(iconName);
        const labelX = textX + (hasIcon ? 24 : 0);
        if (hasIcon) {
            context.save();
            context.translate(textX, y + (metrics.itemHeight - 16) / 2);
            drawIcon(context, { name: iconName, size: 16, color });
            context.restore();
        }
        const label = fitText(
            context,
            row.item.label,
            Math.max(0, metrics.width - labelX - (row.hasChildren ? 28 : 12) - scrollbarWidth),
        );
        context.fillText(
            label,
            labelX,
            glyphCenteredY(context, label, y + metrics.itemHeight / 2 + (hasIcon ? 1 : 0)),
        );
    }

    context.restore();

    if (scrollbar) {
        drawVerticalScrollbar(
            context,
            {
                ...props,
                scrollbarThumbColor: props.scrollbarThumbColor ?? props.scrollbarColor,
            },
            scrollbarGeometry(
                metrics.width,
                metrics.height,
                metrics.contentHeight,
                metrics.scrollTop,
                props,
            ),
            'rgba(0, 0, 0, 0.08)',
            themeColor(context, '--canvas-ui-menu-scrollbar', 'rgba(0, 0, 0, 0.3)'),
            '--canvas-ui-scrollbar-track',
            '--canvas-ui-menu-scrollbar',
            props._scrollbarDragProgress,
        );
    }
    context.strokeStyle = string(
        props.borderColor,
        themeColor(context, '--canvas-ui-menu-border', '#e3e7ed'),
    );
    context.strokeRect(0.5, 0.5, metrics.width - 1, metrics.height - 1);
}
