import type { TransformProps } from '../../types';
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
    children?: unknown;
    onChange?: (key: string) => void;
}
export interface TabItemProps extends TransformProps {
    id: string;
    title: string;
    disabled?: boolean;
    size?: ComponentSize;
    children?: unknown;
}
export declare const Tabs: import("../shared").MarkedComponent<TabsProps>;
export declare const TabItem: import("../shared").MarkedComponent<TabItemProps>;
/** A tab header entry injected by the engine for the draw layer. */
export interface TabItemView {
    title: string;
    disabled?: boolean;
    selected?: boolean;
}
/** Public props plus the engine-injected header model consumed by the draw layer. */
export type TabsDrawProps = TabsProps & {
    _tabItems?: TabItemView[];
};
export declare function drawTabs(context: CanvasRenderingContext2D, props: TabsDrawProps): void;
