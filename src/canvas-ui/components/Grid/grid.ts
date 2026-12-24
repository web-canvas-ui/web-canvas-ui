import type { TransformProps } from '../../types';
import { createComponent } from '../shared';
import type { ScrollbarProps } from '../Scrollbar';

export interface GridProps extends TransformProps, ScrollbarProps {
    columns: number;
    width?: number;
    height?: number;
    cellWidth?: number;
    cellHeight?: number;
    gap?: number;
    /** Render only items near the viewport. Requires height; offscreen items are unmounted. */
    virtual?: boolean;
    children?: unknown;
    onScroll?: (scrollTop: number) => void;
}

export const Grid = createComponent<GridProps>('grid');
