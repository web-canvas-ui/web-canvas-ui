import type { TransformProps } from '../../types';
export interface GridProps extends TransformProps {
    columns: number;
    width?: number;
    height?: number;
    cellWidth?: number;
    cellHeight: number;
    gap?: number;
    /** Render only items near the viewport. Requires height; offscreen items are unmounted. */
    virtual?: boolean;
    children?: unknown;
    onScroll?: (scrollTop: number) => void;
}
export declare const Grid: import("../shared").MarkedComponent<GridProps>;
