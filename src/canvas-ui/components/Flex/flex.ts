import type { TransformProps } from '../../types';
import { createComponent } from '../shared';

export interface FlexProps extends TransformProps {
    direction?: 'horizontal' | 'vertical';
    width?: number;
    height?: number;
    gap?: number;
    align?: 'start' | 'center' | 'end';
    wrap?: boolean;
    children?: unknown;
}

export const Flex = createComponent<FlexProps>('flex');
