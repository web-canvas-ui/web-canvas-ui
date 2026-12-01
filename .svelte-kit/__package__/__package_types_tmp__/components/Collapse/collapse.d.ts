import type { TransformProps } from '../../types';
export interface CollapseProps extends TransformProps {
    width: number;
    activeKeys?: string[];
    defaultActiveKeys?: string[];
    accordion?: boolean;
    headerHeight?: number;
    backgroundColor?: string;
    textColor?: string;
    borderColor?: string;
    children?: unknown;
    onChange?: (keys: string[]) => void;
}
export interface CollapseItemProps extends TransformProps {
    id: string;
    title: string;
    height?: number;
    disabled?: boolean;
    backgroundColor?: string;
    textColor?: string;
    borderColor?: string;
    children?: unknown;
}
export declare const Collapse: import("../shared").MarkedComponent<CollapseProps>;
export declare const CollapseItem: import("../shared").MarkedComponent<CollapseItemProps>;
/** Public props plus the engine-injected layout/expand state consumed by the draw layer. */
export type CollapseItemDrawProps = CollapseItemProps & {
    _collapseWidth?: number;
    _collapseHeaderHeight?: number;
    _expanded?: boolean;
};
export declare function drawCollapseItem(context: CanvasRenderingContext2D, props: CollapseItemDrawProps): void;
