import { createComponent } from './shared';
import type { CollapseProps, CollapseItemProps } from './types';
export const Collapse = createComponent<CollapseProps>('collapse');
export const CollapseItem = createComponent<CollapseItemProps>('collapseItem');
