import type { TransformProps } from '../../types';
export interface GridItemProps extends TransformProps {
    columnSpan?: number;
    rowSpan?: number;
    backgroundColor?: string;
    children?: unknown;
}
export declare const GridItem: import("../shared").MarkedComponent<GridItemProps>;
