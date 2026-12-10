import type { CanvasPaint, TransformProps } from '../../types';
import { createComponent } from '../shared';

export interface ScrollViewProps extends TransformProps {
    width: number;
    height: number;
    contentHeight?: number;
    showScrollbar?: boolean;
    scrollbarWidth?: number;
    scrollbarThumbMinHeight?: number;
    scrollbarTrackColor?: CanvasPaint;
    scrollbarThumbColor?: CanvasPaint;
    scrollbarRadius?: number;
    scrollbarThumbInset?: number;
    children?: unknown;
    onScroll?: (scrollTop: number) => void;
}

export const ScrollView = createComponent<ScrollViewProps>('scrollView');
