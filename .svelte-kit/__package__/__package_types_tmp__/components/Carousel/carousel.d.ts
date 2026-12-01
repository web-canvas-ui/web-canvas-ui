import type { TransformProps } from '../../types';
export interface CarouselProps extends TransformProps {
    width: number;
    height: number;
    activeIndex?: number;
    defaultActiveIndex?: number;
    autoplay?: boolean;
    interval?: number;
    transitionDuration?: number;
    loop?: boolean;
    showArrows?: boolean;
    showDots?: boolean;
    backgroundColor?: string;
    arrowColor?: string;
    dotColor?: string;
    activeDotColor?: string;
    children?: unknown;
    onChange?: (index: number) => void;
}
export interface CarouselItemProps extends TransformProps {
    children?: unknown;
}
export declare const Carousel: import("../shared").MarkedComponent<CarouselProps>;
export declare const CarouselItem: import("../shared").MarkedComponent<CarouselItemProps>;
/** Public props plus the engine-injected item/active index consumed by the draw layer. */
export type CarouselDrawProps = CarouselProps & {
    _activeIndex?: number;
    _itemCount?: number;
};
export declare function drawCarousel(context: CanvasRenderingContext2D, props: CarouselDrawProps): void;
export declare function drawCarouselControls(context: CanvasRenderingContext2D, props: CarouselDrawProps): void;
