import type { TransformProps } from '../../types';
import { createComponent } from '../shared';

export interface StackProps extends TransformProps {
    direction?: 'horizontal' | 'vertical';
    gap?: number;
    align?: 'start' | 'center' | 'end';
    width?: number;
    height?: number;
    children?: unknown;
}

export const Stack = createComponent<StackProps>('stack');
