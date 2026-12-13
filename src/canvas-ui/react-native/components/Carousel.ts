import { createComponent } from './shared';
import type { CarouselProps, CarouselItemProps } from './types';
export const Carousel = createComponent<CarouselProps>('carousel');
export const CarouselItem = createComponent<CarouselItemProps>('carouselItem');
