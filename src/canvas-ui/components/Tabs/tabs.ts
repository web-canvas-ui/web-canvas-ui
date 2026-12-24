import type { TransformProps } from '../../types';
import { canvasFont, fitText, glyphCenteredY, number, string, themeColor } from '../draw-utils';
import { createComponent } from '../shared';
import { tabIconLayout, tabIconStart, tabIndicatorBounds } from './logic';
import { drawIcon, type IconName } from '../Icon';
import type { ComponentSize } from '../size';

export interface TabsProps extends TransformProps {
    width: number;
    height: number;
    activeKey?: string;
    defaultActiveKey?: string;
    headerHeight?: number;
    backgroundColor?: string;
    textColor?: string;
    activeColor?: string;
    indicatorColor?: string;
    indicatorWidth?: number;
    children?: unknown;
    onChange?: (key: string) => void;
}

export interface TabItemProps extends TransformProps {
    id: string;
    title: string;
    icon?: IconName;
    disabled?: boolean;
    size?: ComponentSize;
    children?: unknown;
}

export const Tabs = createComponent<TabsProps>('tabs');
export const TabItem = createComponent<TabItemProps>('tabItem');

/** A tab header entry injected by the engine for the draw layer. */
export interface TabItemView {
    title: string;
    icon?: IconName;
    disabled?: boolean;
    selected?: boolean;
}

/** Public props plus the engine-injected header model consumed by the draw layer. */
export type TabsDrawProps = TabsProps & { _tabItems?: TabItemView[] };

export function drawTabs(context: CanvasRenderingContext2D, props: TabsDrawProps): void {
    const width = number(props.width, 300);
    const headerHeight = number(props.headerHeight, 40);
    const items = props._tabItems ?? [];
    if (!items.length) return;
    const itemWidth = width / items.length;
    context.fillStyle = string(
        props.backgroundColor,
        themeColor(context, '--canvas-ui-tabs-background', '#fff'),
    );
    context.fillRect(0, 0, width, headerHeight);
    context.font = canvasFont(14);
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    items.forEach((item, index) => {
        const color = item.disabled
            ? themeColor(context, '--canvas-ui-tabs-disabled-color', '#bfbfbf')
            : item.selected
              ? string(
                    props.activeColor,
                    themeColor(context, '--canvas-ui-tabs-active-color', '#1677ff'),
                )
              : string(props.textColor, themeColor(context, '--canvas-ui-tabs-color', '#595959'));
        const icon = tabIconLayout(item.icon, itemWidth, headerHeight, 14, 'horizontal');
        const text = fitText(
            context,
            item.title,
            Math.max(0, itemWidth - 16 - (icon ? icon.size + 8 : 0)),
        );
        if (icon) {
            const textWidth = context.measureText(text).width;
            context.save();
            context.translate(
                itemWidth * index + tabIconStart(itemWidth, icon.size, textWidth),
                icon.y,
            );
            drawIcon(context, { name: icon.name, size: icon.size, color });
            context.restore();
        }
        context.fillStyle = color;
        context.fillText(
            text,
            itemWidth * (index + 0.5) + (icon?.textOffsetX ?? 0),
            glyphCenteredY(context, text, headerHeight / 2),
        );
        if (item.selected) {
            context.fillStyle = string(
                props.indicatorColor,
                themeColor(context, '--canvas-ui-tabs-indicator', '#1677ff'),
            );
            const indicator = tabIndicatorBounds(
                itemWidth * index,
                itemWidth,
                props.indicatorWidth,
            );
            context.fillRect(indicator.x, headerHeight - 2, indicator.width, 2);
        }
    });
    context.textAlign = 'left';
}
