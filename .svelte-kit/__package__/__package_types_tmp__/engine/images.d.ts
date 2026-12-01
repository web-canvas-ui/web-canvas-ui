import type { VNode } from '../types';
import type { EngineCore, EngineState } from './state';
/**
 * Subscribes the engine to the shared image cache for every `image` source in the
 * tree, tearing down subscriptions for sources that disappear. Load errors mark the
 * scene dirty and forward to each image node's `onError` callback.
 */
export declare function syncImages(core: EngineCore, state: EngineState, tree: VNode[]): void;
