import type { TransformProps } from '../../types';
export interface ScrollViewProps extends TransformProps {
    width: number;
    height: number;
    contentHeight?: number;
    children?: unknown;
    onScroll?: (scrollTop: number) => void;
}
export declare const ScrollView: import("../shared").MarkedComponent<ScrollViewProps>;
