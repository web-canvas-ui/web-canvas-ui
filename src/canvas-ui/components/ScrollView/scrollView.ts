import type { TransformProps } from '../../types';
import { createComponent } from '../shared';

export interface ScrollViewProps extends TransformProps {
    width: number;
    height: number;
    contentHeight?: number;
    children?: unknown;
    onScroll?: (scrollTop: number) => void;
}

export const ScrollView = createComponent<ScrollViewProps>('scrollView');
