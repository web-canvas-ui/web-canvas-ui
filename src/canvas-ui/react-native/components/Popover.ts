import { createComponent } from './shared';
import type { PopoverProps, PopoverContentProps } from './types';
export const Popover = createComponent<PopoverProps>('popover');
export const PopoverContent = createComponent<PopoverContentProps>('popoverContent');
