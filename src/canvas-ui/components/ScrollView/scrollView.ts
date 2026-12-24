import type { TransformProps } from '../../types';
import { createComponent } from '../shared';
import type { ScrollbarProps } from '../Scrollbar';

export interface ScrollViewProps extends TransformProps, ScrollbarProps {
    width: number;
    height: number;
    contentHeight?: number;
    children?: unknown;
    onScroll?: (scrollTop: number) => void;
}

export const ScrollView = createComponent<ScrollViewProps>('scrollView');
