import type { SceneNode } from '../scene';
import type { CanvasRenderer } from '../renderer';
import type { CanvasFrameHandler, CanvasFrameNodeTransform, CanvasUIEvent, InputLayout, TextControlProps, WebInputBridge } from '../types';
import type { ManagedVideo } from '../video-assets';
import type { VirtualGridLayout } from './vnodes';
import type { FormState } from './forms';
/** A text input/date/textarea currently mirrored into the DOM overlay bridge. */
export interface MountedTextControl {
    node: SceneNode;
    dispose: () => void;
    layout: InputLayout;
    clear: () => void;
}
/** A text control discovered during the `prepare` pass, awaiting sync. */
export interface TextControlDescription {
    id: string;
    props: TextControlProps;
    layout: InputLayout;
}
export interface CarouselTransition {
    from: number;
    to: number;
    direction: -1 | 1;
    startedAt: number;
    duration: number;
}
export interface PointerSequence {
    target: SceneNode | null;
    x: number;
    y: number;
    eligible: boolean;
}
export interface GridScrollGesture {
    node: SceneNode;
    pointerY: number;
    scrollTop: number;
}
/** Per-video-node tracker of the last observed playback position, for dirty scheduling. */
export interface VideoFrameTracker {
    src: string;
    time: number;
    playing: boolean;
}
/**
 * Immutable services and configuration shared by every engine behaviour module:
 * the scene graph, renderer, canvas context, DOM input bridge and callbacks.
 * {@link CanvasEngine} owns exactly one of these for its lifetime.
 */
export interface EngineCore {
    readonly scene: SceneNode;
    readonly renderer: CanvasRenderer;
    readonly context: CanvasRenderingContext2D;
    readonly inputBridge: WebInputBridge;
    readonly pixelRatio: number;
    readonly onFrame?: CanvasFrameHandler;
    readonly onEvent?: (event: CanvasUIEvent) => void;
    readonly refreshVirtualGrids: () => void;
}
/**
 * All engine-mutable state that survives across frames and pointer events.
 * Extracted from the former {@link CanvasEngine} private fields so behaviour
 * modules can operate on it explicitly instead of via a God-class `this`.
 */
export declare class EngineState {
    readonly textControls: Map<string, MountedTextControl>;
    readonly inputValues: Map<string, string>;
    readonly imageSubscriptions: Map<string, () => void>;
    /** Dedicated video element per scene node, so same-src nodes stay independently controllable. */
    readonly videoElements: Map<SceneNode, ManagedVideo>;
    readonly videoFrames: Map<SceneNode, VideoFrameTracker>;
    /** Video nodes with a usable `src`, collected by the last `syncVideos` pass, so the
     * per-frame advance loop walks this cache instead of traversing the whole scene. */
    readonly videoNodes: SceneNode[];
    readonly tabSelections: Map<string, string>;
    readonly carouselSelections: Map<string, number>;
    readonly carouselFrameTimes: Map<string, number>;
    readonly carouselTransitions: Map<string, CarouselTransition>;
    readonly collapseSelections: Map<string, Set<string>>;
    readonly gridScrollPositions: Map<string, number>;
    readonly scrollViewPositions: Map<string, number>;
    readonly closedAlerts: Set<string>;
    readonly popupOpen: Map<string, boolean>;
    readonly activePopupKeys: Set<string>;
    readonly popupFocus: Set<string>;
    readonly popupCloseTimers: Map<string, number>;
    readonly hoveredPopups: Set<string>;
    restoringPopupFocus: boolean;
    readonly activeScrollViewKeys: Set<string>;
    readonly virtualGridLayouts: Map<string, VirtualGridLayout>;
    readonly activeVirtualGridKeys: Set<string>;
    readonly forms: Map<string, FormState>;
    readonly activeFormKeys: Set<string>;
    readonly keyedNodes: Map<string, SceneNode>;
    readonly nodeTransformOverrides: Map<SceneNode, CanvasFrameNodeTransform>;
    readonly pointerSequences: Map<number, PointerSequence>;
    activeSlider: SceneNode | null;
    activeButton: SceneNode | null;
    activeGridScroll: GridScrollGesture | null;
    activeDropdownScroll: {
        node: SceneNode;
        pointerId: number;
        pointerY: number;
        scrollTop: number;
        moved: boolean;
    } | null;
    /** The video node whose seek track is being scrubbed, mirroring the slider drag gesture. */
    activeVideo: SceneNode | null;
    hoveredVideo: SceneNode | null;
    currentFrameTime: number;
}
