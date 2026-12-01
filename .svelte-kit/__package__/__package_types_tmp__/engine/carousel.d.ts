import type { SceneNode } from '../scene';
import type { CarouselTransition, EngineCore, EngineState } from './state';
/**
 * The carousel state machine: autoplay timing, index transitions and the
 * per-frame easing that slides items. Driven by {@link advanceCarousels} from the
 * render loop and {@link changeCarousel} from pointer interaction.
 */
export declare function transitionProgress(transition: CarouselTransition, time: number): number;
export declare function changeCarousel(core: EngineCore, state: EngineState, node: SceneNode, requestedIndex: number): void;
export declare function advanceCarousels(core: EngineCore, state: EngineState, time: number): boolean;
